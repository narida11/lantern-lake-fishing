// Lantern Lake simulation: the fisher, the fish, the cast, the bite, the
// fight on the line, the day's earnings and the shop economy. Rendering and
// input live elsewhere; this module only advances state and queues events
// (sound names) for main.js to play.

import {
  BAITS, CAST_MAX_X, CAST_MIN_X, DAY_END_HOUR, DAY_START_HOUR, FIRST_DAY_HOUR,
  FISHER, GEAR, LAKEBED_Y, ROD_HANDLE, RODS, SPECIES, SURFACE_Y,
  baitById, fishValue, rodById, speciesById,
} from './config.js';
import { clamp, lerp, makeRng, pickWeighted } from './rng.js';

const SAVE_KEY = 'lantern-lake-save-v1';
const HOUR_SECONDS = 48; // one in-game hour of daylight fishing

export const G = {
  rng: makeRng(20261213),
  mode: 'title',            // 'title' | 'play'
  panel: null,              // null | 'shop' | 'log' | 'help' | 'dayend' | 'pause'
  phase: 'idle',            // idle | charging | casting | waiting | fighting | caught
  time: 0,
  day: 1,
  hour: FIRST_DAY_HOUR,
  coins: 60,
  target: 120,
  targetReward: 50,
  targetPaid: false,
  earnedToday: 0,
  caughtToday: 0,
  catchesToday: [],
  totalCaught: 0,
  totalEarned: 0,
  log: {},                  // speciesId -> { count, bestKg }
  baitCounts: { worm: 6, shrimp: 0, glow: 0, corn: 0 },
  baitId: 'worm',
  rodId: 'bamboo',
  ownedRods: ['bamboo'],
  gear: [],
  aim: 0,                   // -1..1, nudges the cast arc
  power: 0,
  powerDir: 1,
  bobber: { x: 0, y: 0, vx: 0, vy: 0, dip: 0, visible: false },
  visitor: null,            // the fish coming to inspect the bait
  biteState: 'none',        // none | approach | nibble | bite
  biteTimer: 0,
  nibblesLeft: 0,
  waitTimer: 0,
  fight: null,              // { species, kg, dist, maxDist, tension, struggling, phaseT, y, jumpT }
  lastCatch: null,
  fishes: [],
  particles: [],
  ripples: [],
  floaters: [],
  events: [],
  message: '',
  messageUntil: 0,
  daySummary: null,
  hasSave: false,
  shotMode: false,
  reelHeld: false,
  castDistance: 0,
};

function emit(name) { G.events.push(name); }

export function say(text, seconds = 2.6) {
  G.message = text;
  G.messageUntil = G.time + seconds;
}

export function currentBait() { return baitById(G.baitId); }
export function currentRod() { return rodById(G.rodId); }
export function hasGear(id) { return G.gear.includes(id); }
export function baitStock(id) { return id === 'bread' ? Infinity : (G.baitCounts[id] || 0); }

export function rodTip() {
  // The rod bends toward the water as tension climbs; render.js draws the
  // same curve, so both agree on where the line leaves the tip.
  const tension = G.fight ? G.fight.tension / 100 : 0;
  const charge = G.phase === 'charging' ? G.power / 100 : 0;
  const bend = tension * 46 + charge * 18;
  const lift = G.phase === 'idle' || G.phase === 'charging' ? Math.sin(G.time * 1.4) * 3 : 0;
  return {
    x: ROD_HANDLE.x + 118 - bend * 0.55 + G.aim * 10,
    y: ROD_HANDLE.y - 96 + bend + lift,
  };
}

// ---------- species rolling ----------

function timeAffinity(species) {
  const h = G.hour;
  const band = h < 8 ? 'dawn' : h < 17 ? 'day' : h < 20 ? 'dusk' : 'night';
  if (species.hours === 'any') return 1;
  if (species.hours === band) return 2.6;
  if ((species.hours === 'dusk' && band === 'night') ||
      (species.hours === 'night' && band === 'dusk') ||
      (species.hours === 'dawn' && band === 'day')) return 0.8;
  return 0.22;
}

function speciesWeight(species, forBite) {
  const bait = currentBait();
  let w = [0, 100, 55, 26, 11, 3.2][species.rarity];
  w *= timeAffinity(species);
  if (forBite) {
    if (species.rarity >= 3) w *= 1 + bait.rare * (species.rarity - 2);
    if (bait.id === 'glow' && (species.hours === 'night' || species.hours === 'dusk')) w *= 2.2;
    if (bait.id === 'corn' && species.rarity >= 4) w *= 2.4;
    if (hasGear('lantern') && G.hour >= 18 && species.rarity >= 3) w *= 1.8;
    // A long cast reaches the deep, shy water.
    const reach = clamp((G.bobber.x - CAST_MIN_X) / (CAST_MAX_X - CAST_MIN_X), 0, 1);
    w *= 0.55 + reach * (0.5 + species.depth);
  }
  return w;
}

export function rollSpecies(forBite) {
  return pickWeighted(G.rng, SPECIES, (s) => speciesWeight(s, forBite));
}

function rollKg(species) {
  const [lo, hi] = species.kg;
  const t = Math.pow(G.rng(), 1.35); // most fish are modest, a few are trophies
  return lo + (hi - lo) * t;
}

export function depthY(species) {
  const top = SURFACE_Y + 46;
  const bottom = LAKEBED_Y - 34;
  return lerp(top, bottom, species.depth);
}

// ---------- ambient fish ----------

function spawnAmbientFish(anywhere = false) {
  const species = rollSpecies(false);
  const dir = G.rng() < 0.5 ? 1 : -1;
  return {
    species,
    x: anywhere ? 430 + G.rng() * 760 : (dir > 0 ? 410 : 1230),
    y: depthY(species) + (G.rng() - 0.5) * 56,
    dir,
    speed: species.speed * (0.55 + G.rng() * 0.5),
    wag: G.rng() * 7,
    bobPhase: G.rng() * 7,
    scale: 0.52 + G.rng() * 0.38,
    flee: 0,
  };
}

function maintainAmbient(dt) {
  while (G.fishes.length < 13) G.fishes.push(spawnAmbientFish(G.fishes.length < 8));
  for (const f of G.fishes) {
    f.wag += dt * (5 + f.speed * 0.06) * (f.flee > 0 ? 2.2 : 1);
    f.bobPhase += dt * 1.7;
    const speed = f.speed * (f.flee > 0 ? 3.2 : 1);
    f.x += f.dir * speed * dt;
    f.y += Math.sin(f.bobPhase) * 6 * dt;
    f.y = clamp(f.y, SURFACE_Y + 30, LAKEBED_Y - 16);
    if (f.flee > 0) f.flee -= dt;
    if (f.x < 405 && f.dir < 0) { f.dir = 1; }
    if (f.x > 1235 && f.dir > 0) { f.dir = -1; }
    // Fish shy away from a splashing fight nearby.
    if (G.fight && Math.abs(f.x - fightFishX()) < 130 && Math.abs(f.y - G.fight.y) < 90) {
      f.dir = f.x < fightFishX() ? -1 : 1;
      f.flee = Math.max(f.flee, 0.7);
    }
  }
}

// ---------- particles & feedback ----------

export function splash(x, y, count = 16, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (G.rng() - 0.5) * 1.5;
    const v = (60 + G.rng() * 150) * power;
    G.particles.push({
      type: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0, maxLife: 0.45 + G.rng() * 0.4, size: 1.6 + G.rng() * 2.6,
      color: 'rgba(220,242,250,0.9)',
    });
  }
  G.ripples.push({ x, y: SURFACE_Y + 3, r: 6, alpha: 0.55, speed: 46 * power });
  G.ripples.push({ x, y: SURFACE_Y + 5, r: 2, alpha: 0.4, speed: 30 * power });
}

export function bubbles(x, y, count = 5) {
  for (let i = 0; i < count; i++) {
    G.particles.push({
      type: 'bubble', x: x + (G.rng() - 0.5) * 26, y: y + (G.rng() - 0.5) * 12,
      vx: (G.rng() - 0.5) * 8, vy: -22 - G.rng() * 30,
      life: 0, maxLife: 1.4 + G.rng(), size: 1.4 + G.rng() * 3,
      color: 'rgba(210,240,250,0.75)',
    });
  }
}

export function sparkle(x, y, count = 22, color = '#ffd97a') {
  for (let i = 0; i < count; i++) {
    const a = G.rng() * Math.PI * 2;
    const v = 26 + G.rng() * 110;
    G.particles.push({
      type: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: 0, maxLife: 0.6 + G.rng() * 0.7, size: 1.8 + G.rng() * 2.6, color,
    });
  }
}

export function floater(x, y, text, color = '#ffe9a8', size = 24) {
  G.floaters.push({ x, y, text, color, size, life: 0, maxLife: 1.7 });
}

function updateParticles(dt) {
  for (const p of G.particles) {
    p.life += dt;
    if (p.type === 'drop' || p.type === 'spark') p.vy += 520 * dt;
    if (p.type === 'bubble') { p.vy -= 26 * dt; p.x += Math.sin((p.life + p.size) * 9) * 14 * dt; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.type === 'bubble' && p.y < SURFACE_Y + 6) p.life = p.maxLife;
  }
  G.particles = G.particles.filter((p) => p.life < p.maxLife);
  for (const r of G.ripples) { r.r += r.speed * dt; r.alpha -= dt * 0.42; }
  G.ripples = G.ripples.filter((r) => r.alpha > 0.02);
  for (const f of G.floaters) { f.life += dt; f.y -= 34 * dt; }
  G.floaters = G.floaters.filter((f) => f.life < f.maxLife);
}

// ---------- casting, biting, fighting ----------

export function beginCharge() {
  if (G.phase !== 'idle' || G.panel) return;
  G.message = '';
  G.phase = 'charging';
  G.power = 0;
  G.powerDir = 1;
}

export function releaseCast() {
  if (G.phase !== 'charging') return;
  const rod = currentRod();
  const reach = CAST_MIN_X + (G.power / 100) * Math.min(rod.cast, CAST_MAX_X - CAST_MIN_X + 130);
  const targetX = clamp(reach + G.aim * 36, CAST_MIN_X - 30, CAST_MAX_X);
  const tip = rodTip();
  const flight = 0.68 + (targetX - tip.x) / 1150;
  G.bobber = {
    x: tip.x, y: tip.y,
    vx: (targetX - tip.x) / flight,
    vy: (SURFACE_Y - tip.y) / flight - 0.5 * 900 * flight,
    dip: 0, visible: true,
  };
  G.castDistance = Math.round((targetX - FISHER.x) / 9);
  G.phase = 'casting';
  emit('cast');
}

function landBobber() {
  G.bobber.y = SURFACE_Y;
  G.bobber.vx = 0; G.bobber.vy = 0;
  G.phase = 'waiting';
  G.biteState = 'none';
  G.visitor = null;
  G.waitTimer = (2.2 + G.rng() * 3.6) / currentBait().bite;
  splash(G.bobber.x, SURFACE_Y, 18, 1);
  emit('splash');
  advanceClock(0.1);
}

function startApproach() {
  const species = rollSpecies(true);
  const fromLeft = G.rng() < 0.5;
  G.visitor = {
    species,
    x: clamp(G.bobber.x + (fromLeft ? -1 : 1) * (190 + G.rng() * 160), 350, 1240),
    y: depthY(species),
    dir: fromLeft ? 1 : -1,
    wag: G.rng() * 7,
    scale: 0.9 + G.rng() * 0.35,
    state: 'approach',
  };
  G.biteState = 'approach';
}

function startNibble() {
  G.biteState = 'nibble';
  G.nibblesLeft = 1 + Math.floor(G.rng() * 3);
  G.biteTimer = 0.65 + G.rng() * 0.8;
}

function startBite() {
  G.biteState = 'bite';
  G.biteTimer = 1.0;
  G.bobber.dip = 13;
  splash(G.bobber.x, SURFACE_Y, 10, 0.7);
  emit('bite');
}

export function tryHook() {
  if (G.phase !== 'waiting') return false;
  if (G.biteState === 'bite') { hookFish(); return true; }
  if (G.biteState === 'nibble') {
    if (G.rng() < 0.3) { hookFish(); return true; }
    scareVisitor('Too soon — it felt the tug and bolted.');
    return true;
  }
  if (G.biteState === 'approach') {
    scareVisitor('You pulled before it took the bait.');
    return true;
  }
  // A gentle tug on an empty line.
  G.bobber.dip = 5;
  emit('plip');
  return true;
}

function scareVisitor(text) {
  if (G.visitor) { G.visitor.state = 'flee'; G.visitor.dir = G.visitor.x < G.bobber.x ? -1 : 1; }
  G.biteState = 'none';
  G.waitTimer = (2.6 + G.rng() * 3.4) / currentBait().bite;
  say(text);
  emit('escape');
}

export function reelIn() {
  if (G.phase !== 'waiting') return;
  G.phase = 'idle';
  G.bobber.visible = false;
  G.visitor = null;
  G.biteState = 'none';
  say('Reeled in. Cast again when ready.');
  emit('click');
}

function consumeBait() {
  if (G.baitId !== 'bread') {
    G.baitCounts[G.baitId] = Math.max(0, (G.baitCounts[G.baitId] || 0) - 1);
    if (G.baitCounts[G.baitId] === 0) {
      say(`Out of ${currentBait().name} — back to bread crumbs.`, 3.2);
      G.baitId = 'bread';
    }
  }
}

function hookFish() {
  const species = G.visitor ? G.visitor.species : rollSpecies(true);
  const kg = rollKg(species);
  consumeBait();
  G.fight = {
    species, kg,
    dist: Math.max(120, G.bobber.x - 300),
    maxDist: Math.max(160, G.bobber.x - 300 + 130),
    tension: 34,
    struggling: false,
    phaseT: 0.9,
    stamina: 1,
    y: G.visitor ? G.visitor.y : depthY(species),
    wag: 0,
    jumpT: 0,
    creakT: 0,
    tickT: 0,
  };
  G.visitor = null;
  G.biteState = 'none';
  G.bobber.visible = false;
  G.phase = 'fighting';
  splash(fightFishX(), SURFACE_Y, 14, 0.9);
  emit('hook');
  say(`Hooked a ${species.name}! Hold to reel — ease off when it surges.`, 3);
}

export function fightFishX() {
  return G.fight ? 300 + G.fight.dist : 0;
}

function updateFight(dt) {
  const f = G.fight;
  const rod = currentRod();
  f.wag += dt * (f.struggling ? 15 : 8);
  f.phaseT -= dt;
  f.stamina = Math.max(0.35, f.stamina - dt * 0.028);
  if (f.phaseT <= 0) {
    f.struggling = !f.struggling;
    const base = f.struggling ? 0.75 + G.rng() * 0.85 : 1.15 + G.rng() * 1.25;
    f.phaseT = base * (f.struggling ? f.species.strength * f.stamina + 0.45 : 1);
    if (f.struggling) {
      splash(fightFishX(), SURFACE_Y, 8, 0.7);
      bubbles(fightFishX(), f.y, 4);
    }
  }
  const strength = f.species.strength * f.stamina;
  if (G.reelHeld) {
    const pull = rod.reel * (f.struggling ? 0.32 : 1) * (1.12 - strength * 0.22);
    f.dist -= pull * dt;
    f.tension += (f.struggling ? 30 * strength / rod.line : -16) * dt;
    f.tickT -= dt;
    if (f.tickT <= 0) { emit('reelTick'); f.tickT = 0.09; }
  } else {
    f.tension -= 34 * dt;
    if (f.struggling) f.dist += 62 * strength * dt;
  }
  f.dist = clamp(f.dist, 0, f.maxDist);
  f.tension = clamp(f.tension, 0, 100);
  if (f.tension > 72) {
    f.creakT -= dt;
    if (f.creakT <= 0) { emit('creak'); f.creakT = 0.5; }
  }
  // The fish rises toward the dock and breaks the surface when close.
  const nearT = clamp(1 - f.dist / 520, 0, 1);
  const targetY = lerp(depthY(f.species), SURFACE_Y + 34, nearT * 0.85);
  f.y = lerp(f.y, targetY + Math.sin(G.time * 2.6) * 9, Math.min(1, dt * 2.4));
  if (f.dist < 300 && f.struggling && G.rng() < dt * 0.55) f.jumpT = 0.62;
  if (f.jumpT > 0) {
    const before = f.jumpT;
    f.jumpT -= dt;
    if (before > 0.31 && f.jumpT <= 0.31) { splash(fightFishX(), SURFACE_Y, 16, 1.1); emit('splash'); }
  }
  if (f.tension >= 100) {
    G.fight = null;
    G.phase = 'idle';
    say('The line snapped! Reel in bursts and let it run when it surges.', 3.4);
    emit('snap');
    advanceClock(0.08);
    save();
    return;
  }
  if (f.dist <= 38) landCatch();
}

function landCatch() {
  const f = G.fight;
  const species = f.species;
  let value = fishValue(species, f.kg);
  if (hasGear('charm')) value = Math.round(value * 1.15);
  const entry = G.log[species.id] || { count: 0, bestKg: 0 };
  const isNew = entry.count === 0;
  const isBest = f.kg > entry.bestKg;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, f.kg);
  G.log[species.id] = entry;
  G.coins += value;
  G.earnedToday += value;
  G.caughtToday += 1;
  G.totalCaught += 1;
  G.totalEarned += value;
  G.catchesToday.push({ speciesId: species.id, kg: f.kg, value });
  G.lastCatch = {
    species, kg: f.kg, value, isNew, isBest,
    lengthCm: Math.round(species.len * (0.72 + (f.kg / species.kg[1]) * 0.55)),
  };
  G.fight = null;
  G.phase = 'caught';
  sparkle(340, SURFACE_Y - 30, 26, species.rarity >= 4 ? '#c792ea' : '#ffd97a');
  splash(330, SURFACE_Y, 20, 1.15);
  floater(360, SURFACE_Y - 96, `+${value}`, '#ffe9a8', 30);
  emit('catchJingle');
  emit('coin');
  checkTarget();
  advanceClock(0.12);
  save();
}

export function dismissCatch() {
  if (G.phase !== 'caught') return;
  G.phase = 'idle';
  G.lastCatch = null;
  maybeDayEnd();
}

function checkTarget() {
  if (!G.targetPaid && G.earnedToday >= G.target) {
    G.targetPaid = true;
    const reward = G.targetReward * (hasGear('basket') ? 2 : 1);
    G.coins += reward;
    floater(640, 150, `Daily target met! +${reward} bonus`, '#a8e6a1', 28);
    say(`Daily target met — ${reward} coin bonus paid.`, 3.4);
    emit('buy');
  }
}

// ---------- clock & days ----------

export function advanceClock(hours) {
  G.hour += hours;
}

function maybeDayEnd() {
  if (G.hour >= DAY_END_HOUR && G.phase === 'idle' && !G.panel && !G.shotMode) {
    G.daySummary = {
      day: G.day,
      caught: G.caughtToday,
      earned: G.earnedToday,
      target: G.target,
      targetMet: G.targetPaid,
      best: G.catchesToday.reduce((a, c) => (!a || c.value > a.value ? c : a), null),
    };
    G.panel = 'dayend';
    emit('dayEnd');
  }
}

export function nextDay() {
  G.day += 1;
  G.hour = DAY_START_HOUR;
  G.earnedToday = 0;
  G.caughtToday = 0;
  G.catchesToday = [];
  G.target = 120 + (G.day - 1) * 70;
  G.targetReward = 40 + G.day * 10;
  G.targetPaid = false;
  G.panel = null;
  G.phase = 'idle';
  say(`Day ${G.day}. The lake is glassy and the fish are hungry.`, 3.4);
  save();
}

// ---------- shop ----------

export function buyBait(id) {
  const bait = baitById(id);
  if (bait.price === 0) { G.baitId = id; emit('click'); return true; }
  if (G.coins < bait.price) { emit('denied'); say('Not enough coins for that bait.'); return false; }
  G.coins -= bait.price;
  G.baitCounts[id] = (G.baitCounts[id] || 0) + bait.pack;
  G.baitId = id;
  emit('buy');
  say(`${bait.name} x${bait.pack} added and tied on.`);
  save();
  return true;
}

export function buyRod(id) {
  const rod = rodById(id);
  if (G.ownedRods.includes(id)) { G.rodId = id; emit('click'); save(); return true; }
  if (G.coins < rod.price) { emit('denied'); say('Not enough coins for that rod yet.'); return false; }
  G.coins -= rod.price;
  G.ownedRods.push(id);
  G.rodId = id;
  emit('buy');
  say(`${rod.name} in hand. It feels right.`);
  save();
  return true;
}

export function buyGear(id) {
  const gear = GEAR.find((g) => g.id === id);
  if (!gear || G.gear.includes(id)) { emit('click'); return true; }
  if (G.coins < gear.price) { emit('denied'); say('Not enough coins for that gear yet.'); return false; }
  G.coins -= gear.price;
  G.gear.push(id);
  emit('buy');
  say(`${gear.name} is yours.`);
  save();
  return true;
}

export function selectBait(id) {
  if (baitStock(id) <= 0) {
    say(`No ${baitById(id).name} left — buy more in the shop (B).`);
    emit('denied');
    return;
  }
  G.baitId = id;
  emit('click');
  save();
}

export function cycleBait() {
  const ids = BAITS.map((b) => b.id);
  let i = ids.indexOf(G.baitId);
  for (let n = 0; n < ids.length; n++) {
    i = (i + 1) % ids.length;
    if (baitStock(ids[i]) > 0) { selectBait(ids[i]); return; }
  }
}

// ---------- save / load ----------

export function save() {
  if (G.shotMode) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: G.day, hour: G.hour, coins: G.coins, log: G.log,
      baitCounts: G.baitCounts, baitId: G.baitId, rodId: G.rodId,
      ownedRods: G.ownedRods, gear: G.gear,
      totalCaught: G.totalCaught, totalEarned: G.totalEarned,
      earnedToday: G.earnedToday, caughtToday: G.caughtToday,
      catchesToday: G.catchesToday, target: G.target,
      targetReward: G.targetReward, targetPaid: G.targetPaid,
    }));
    G.hasSave = true;
  } catch { /* private mode: play on without saving */ }
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const s = JSON.parse(raw);
    Object.assign(G, {
      day: s.day ?? 1, hour: s.hour ?? FIRST_DAY_HOUR, coins: s.coins ?? 60,
      log: s.log ?? {}, baitCounts: s.baitCounts ?? { worm: 6 },
      baitId: s.baitId ?? 'worm', rodId: s.rodId ?? 'bamboo',
      ownedRods: s.ownedRods ?? ['bamboo'], gear: s.gear ?? [],
      totalCaught: s.totalCaught ?? 0, totalEarned: s.totalEarned ?? 0,
      earnedToday: s.earnedToday ?? 0, caughtToday: s.caughtToday ?? 0,
      catchesToday: s.catchesToday ?? [], target: s.target ?? 120,
      targetReward: s.targetReward ?? 50, targetPaid: s.targetPaid ?? false,
    });
    G.hasSave = true;
    return true;
  } catch {
    return false;
  }
}

export function newGame() {
  Object.assign(G, {
    day: 1, hour: FIRST_DAY_HOUR, coins: 60, target: 120, targetReward: 50,
    targetPaid: false, earnedToday: 0, caughtToday: 0, catchesToday: [],
    totalCaught: 0, totalEarned: 0, log: {},
    baitCounts: { worm: 6, shrimp: 0, glow: 0, corn: 0 },
    baitId: 'worm', rodId: 'bamboo', ownedRods: ['bamboo'], gear: [],
    phase: 'idle', panel: null, fight: null, visitor: null, lastCatch: null,
  });
  G.bobber.visible = false;
  save();
}

export function startPlaying(fresh) {
  if (fresh) newGame();
  G.mode = 'play';
  G.panel = null;
  G.phase = 'idle';
  say('Hold mouse or Space to charge a cast, release to throw.', 4);
}

// ---------- main update ----------

export function update(dt) {
  G.time += dt;
  maintainAmbient(dt);
  updateParticles(dt);
  if (G.shotMode) return; // showcase scenes hold their pose; ambient life swims on
  if (G.mode !== 'play' || G.panel === 'pause') return;

  if (!G.panel && !G.shotMode && G.phase !== 'caught') {
    G.hour += dt / HOUR_SECONDS;
    if (G.hour >= DAY_END_HOUR) {
      G.hour = DAY_END_HOUR;
      maybeDayEnd();
    }
  }

  if (G.phase === 'charging') {
    G.power += G.powerDir * dt * 88;
    if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.phase === 'casting') {
    const b = G.bobber;
    b.vy += 900 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= SURFACE_Y && b.vy > 0) landBobber();
  } else if (G.phase === 'waiting') {
    updateWaiting(dt);
  } else if (G.phase === 'fighting') {
    updateFight(dt);
  }

  // A fleeing visitor swims off and is forgotten.
  if (G.visitor && G.visitor.state === 'flee') {
    G.visitor.x += G.visitor.dir * 260 * dt;
    G.visitor.wag += dt * 16;
    if (G.visitor.x < 320 || G.visitor.x > 1270) G.visitor = null;
  }
}

function updateWaiting(dt) {
  const b = G.bobber;
  b.dip = Math.max(0, b.dip - dt * 26);
  if (G.biteState === 'none') {
    G.waitTimer -= dt;
    if (G.waitTimer <= 0 && !G.visitor) startApproach();
    return;
  }
  const v = G.visitor;
  if (!v) { G.biteState = 'none'; G.waitTimer = 1.5; return; }
  v.wag += dt * 9;
  if (G.biteState === 'approach') {
    const tx = b.x - v.dir * (v.species.len * v.scale * 0.62);
    const ty = SURFACE_Y + 40 + v.species.depth * 60;
    const dx = tx - v.x, dy = ty - v.y;
    const d = Math.hypot(dx, dy);
    const speed = 120 + v.species.speed;
    if (d < 14) {
      startNibble();
    } else {
      v.x += (dx / d) * speed * dt;
      v.y += (dy / d) * speed * dt;
      v.dir = dx >= 0 ? 1 : -1;
    }
  } else if (G.biteState === 'nibble') {
    v.y = lerp(v.y, SURFACE_Y + 34, Math.min(1, dt * 3));
    G.biteTimer -= dt;
    if (G.biteTimer <= 0) {
      G.nibblesLeft -= 1;
      b.dip = 6;
      G.ripples.push({ x: b.x, y: SURFACE_Y + 3, r: 4, alpha: 0.5, speed: 34 });
      emit('nibble');
      if (G.nibblesLeft <= 0) startBite();
      else G.biteTimer = 0.6 + G.rng() * 0.9;
    }
  } else if (G.biteState === 'bite') {
    v.y = lerp(v.y, SURFACE_Y + 30, Math.min(1, dt * 5));
    G.biteTimer -= dt;
    if (G.biteTimer <= 0) {
      scareVisitor('It spat the hook and vanished. Watch for the plunge!');
    }
  }
}

export { speciesById, RODS, BAITS, GEAR };
