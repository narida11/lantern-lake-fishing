// Deterministic showcase scenes for the entry screenshots (?shot=fight etc).
// Each one puts the real game into a rich, honest mid-play state — a koi on
// the line at dusk, a fresh catch card, the log, the shop — and renders it
// with exactly the code players run. Nothing here is reachable in normal play.

import { SURFACE_Y, speciesById } from './config.js';
import { makeRng } from './rng.js';
import { G } from './world.js';

function richProgress() {
  G.day = 3;
  G.coins = 486;
  G.target = 260;
  G.targetReward = 70;
  G.targetPaid = false;
  G.earnedToday = 187;
  G.caughtToday = 7;
  G.totalCaught = 31;
  G.totalEarned = 1148;
  G.baitCounts = { worm: 8, shrimp: 5, glow: 4, corn: 2 };
  G.baitId = 'shrimp';
  G.rodId = 'willow';
  G.ownedRods = ['bamboo', 'willow'];
  G.gear = ['lantern'];
  G.log = {
    minnow: { count: 6, bestKg: 0.24 },
    perch: { count: 8, bestKg: 0.94 },
    carp: { count: 5, bestKg: 2.9 },
    trout: { count: 4, bestKg: 1.5 },
    discus: { count: 2, bestKg: 0.7 },
    catfish: { count: 3, bestKg: 4.2 },
    pike: { count: 2, bestKg: 3.6 },
    salmon: { count: 1, bestKg: 3.1 },
    koi: { count: 1, bestKg: 2.41 },
  };
  G.catchesToday = [
    { speciesId: 'perch', kg: 0.62, value: 7 },
    { speciesId: 'carp', kg: 2.14, value: 21 },
    { speciesId: 'trout', kg: 1.08, value: 20 },
    { speciesId: 'perch', kg: 0.88, value: 9 },
    { speciesId: 'catfish', kg: 3.42, value: 70 },
    { speciesId: 'discus', kg: 0.54, value: 26 },
    { speciesId: 'pike', kg: 1.72, value: 47 },
  ];
  G.earnedToday = G.catchesToday.reduce((sum, c) => sum + c.value, 0);
  G.caughtToday = G.catchesToday.length;
}

export function setupShot(name, seed = 7) {
  G.shotMode = true;
  G.rng = makeRng(seed * 7919 + 13);
  G.mode = 'play';
  G.panel = null;
  G.phase = 'idle';
  G.fishes = [];
  G.particles = [];
  G.ripples = [];
  G.floaters = [];
  G.message = '';
  G.messageUntil = 0;
  richProgress();

  if (name === 'fight') {
    G.hour = 18.85; // the amber minute the lantern takes over
    G.phase = 'fighting';
    G.reelHeld = true;
    const koi = speciesById('koi');
    G.fight = {
      species: koi, kg: 2.41, dist: 438, maxDist: 640, tension: 64,
      struggling: true, phaseT: 99, stamina: 0.9,
      y: SURFACE_Y + 118, wag: 1.2, jumpT: 0, creakT: 9, tickT: 9,
    };
    G.bobber.visible = false;
  } else if (name === 'catch') {
    G.hour = 19.35;
    G.phase = 'caught';
    const koi = speciesById('koi');
    G.lastCatch = { species: koi, kg: 2.41, value: 222, isNew: true, isBest: true, lengthCm: 47 };
    G.catchesToday.push({ speciesId: 'koi', kg: 2.41, value: 222 });
    G.earnedToday += 222;
    G.caughtToday += 1;
    G.coins += 222;
    G.targetPaid = true;
  } else if (name === 'log') {
    G.hour = 18.2;
    G.panel = 'log';
  } else if (name === 'shop') {
    G.hour = 17.55;
    G.coins = 642;
    G.panel = 'shop';
  } else {
    // 'scene': bobber out at dusk, a trout coming to look.
    G.hour = 18.7;
    G.phase = 'waiting';
    G.bobber = { x: 838, y: SURFACE_Y, dip: 3, visible: true, vx: 0, vy: 0 };
    G.biteState = 'approach';
    G.visitor = {
      species: speciesById('trout'), x: 742, y: SURFACE_Y + 62, dir: 1,
      wag: 2.1, scale: 1.05, state: 'approach',
    };
  }
  window.__shotReady = name;
}
