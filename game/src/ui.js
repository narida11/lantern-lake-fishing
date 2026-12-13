// Lantern Lake interface: HUD, title screen, dock shop, catch log, help,
// catch card and day summary. Buttons are rebuilt every frame into a list
// that input.js hit-tests, so what is drawn is exactly what is clickable.

import {
  BAITS, GEAR, RARITY, RODS, SPECIES, SURFACE_Y, VIEW, speciesById,
} from './config.js';
import { drawCoin, drawFish } from './fishart.js';
import { clamp } from './rng.js';
import {
  G, baitStock, buyBait, buyGear, buyRod, currentBait, currentRod,
  dismissCatch, hasGear, nextDay, selectBait, startPlaying,
} from './world.js';

export const buttons = [];
const CREAM = '#f6ecd8';
const AMBER = '#f6c453';
const PANEL = 'rgba(12,32,46,0.94)';
const PANEL_EDGE = 'rgba(246,196,83,0.55)';

function addButton(id, x, y, w, h, action) {
  buttons.push({ id, x, y, w, h, action });
}

export function hitButton(x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,16,26,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 18);
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = CREAM, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawButton(ctx, id, x, y, w, h, label, action, opts = {}) {
  const hover = G.mouse && G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.primary
    ? (hover ? '#ffc95e' : AMBER)
    : (hover ? 'rgba(246,196,83,0.28)' : 'rgba(20,48,66,0.88)');
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#a8731a' : PANEL_EDGE;
  ctx.lineWidth = 1.4;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 17,
    opts.primary ? '#3a2a10' : CREAM, 'center', 800);
  addButton(id, x, y, w, h, action);
}

function clockText() {
  const h = Math.floor(G.hour);
  const m = Math.floor((G.hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function star(ctx, x, y, r, filled, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (filled) { ctx.fillStyle = color; ctx.fill(); }
  else { ctx.strokeStyle = 'rgba(246,236,216,0.4)'; ctx.lineWidth = 1.2; ctx.stroke(); }
}

function rarityStars(ctx, species, x, y, r = 9) {
  const info = RARITY[species.rarity];
  for (let i = 0; i < 5; i++) star(ctx, x + i * (r * 2 + 3), y, r, i < info.stars, info.color);
  return info;
}

// ---------- HUD ----------

function drawHud(ctx) {
  // Coins, top left.
  ctx.fillStyle = 'rgba(10,28,40,0.78)';
  rr(ctx, 16, 14, 168, 44, 22); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1.3;
  rr(ctx, 16, 14, 168, 44, 22); ctx.stroke();
  drawCoin(ctx, 42, 36, 15);
  text(ctx, String(G.coins), 66, 37, 23, '#ffe9a8', 'left', 900);
  text(ctx, 'coins', 66 + ctx.measureText(String(G.coins)).width + 8, 39, 14, 'rgba(246,236,216,0.75)');

  // Day, clock and daily target, top centre.
  ctx.fillStyle = 'rgba(10,28,40,0.78)';
  rr(ctx, 424, 14, 432, 58, 16); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  rr(ctx, 424, 14, 432, 58, 16); ctx.stroke();
  text(ctx, `Day ${G.day}   ·   ${clockText()}`, 640, 33, 21, CREAM, 'center', 900);
  const t = clamp(G.earnedToday / G.target, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, 452, 50, 300, 11, 6); ctx.fill();
  ctx.fillStyle = G.targetPaid ? '#a8e6a1' : AMBER;
  if (t > 0) { rr(ctx, 452, 50, Math.max(11, 300 * t), 11, 6); ctx.fill(); }
  text(ctx, G.targetPaid ? 'Target met!' : `${G.earnedToday}/${G.target}`,
    766, 56, 15, G.targetPaid ? '#a8e6a1' : '#ffe9a8', 'left', 800);

  // Menu buttons, top right.
  const labels = [
    ['shop', 'Shop  B', () => { G.panel = G.panel === 'shop' ? null : 'shop'; }],
    ['log', 'Log  L', () => { G.panel = G.panel === 'log' ? null : 'log'; }],
    ['help', 'Help  H', () => { G.panel = G.panel === 'help' ? null : 'help'; }],
    ['sound', G.muted ? 'Sound off' : 'Sound on', () => { G.toggleMute && G.toggleMute(); }],
  ];
  labels.forEach(([id, label, action], i) => {
    drawButton(ctx, id, 888 + i * 96, 14, 90, 44, label, action, { size: 15 });
  });

  // Bait selector, bottom left.
  text(ctx, 'BAIT', 22, VIEW.h - 96, 12, 'rgba(246,236,216,0.85)', 'left', 900);
  BAITS.forEach((bait, i) => {
    const x = 16 + i * 86, y = VIEW.h - 84, w = 80, h = 68;
    const selected = G.baitId === bait.id;
    const stock = baitStock(bait.id);
    ctx.fillStyle = selected ? 'rgba(246,196,83,0.3)' : 'rgba(10,28,40,0.78)';
    rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = selected ? AMBER : 'rgba(246,236,216,0.35)';
    ctx.lineWidth = selected ? 2.4 : 1.2;
    rr(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.fillStyle = bait.color;
    ctx.beginPath(); ctx.arc(x + w / 2, y + 21, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x + w / 2 + 5, y + 27, 6, 0.4, 2.6); ctx.stroke();
    const short = { bread: 'Bread', worm: 'Worm', shrimp: 'Shrimp', glow: 'Glow', corn: 'Corn' }[bait.id];
    text(ctx, short, x + w / 2, y + 45, 13.5, CREAM, 'center', 800);
    text(ctx, stock === Infinity ? 'free' : `x${stock}`, x + w / 2, y + 60, 12.5,
      stock === 0 ? '#ff9a7a' : 'rgba(246,236,216,0.8)', 'center', 700);
    addButton(`bait-${bait.id}`, x, y, w, h, () => selectBait(bait.id));
  });

  // Today's basket, bottom right.
  ctx.fillStyle = 'rgba(10,28,40,0.78)';
  rr(ctx, 1002, VIEW.h - 84, 262, 68, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(246,236,216,0.35)'; ctx.lineWidth = 1.2;
  rr(ctx, 1002, VIEW.h - 84, 262, 68, 12); ctx.stroke();
  text(ctx, "TODAY'S CATCH", 1133, VIEW.h - 66, 12, 'rgba(246,236,216,0.85)', 'center', 900);
  text(ctx, `${G.caughtToday} fish  ·  ${G.earnedToday} coins`, 1133, VIEW.h - 40, 20, '#ffe9a8', 'center', 900);

  drawPrompt(ctx);
}

function promptText() {
  if (G.panel) return '';
  switch (G.phase) {
    case 'idle': return 'Hold mouse / Space to charge a cast — release to throw';
    case 'charging': return 'Release to cast!';
    case 'casting': return '';
    case 'waiting':
      if (G.biteState === 'bite') return 'NOW! Click / Space to set the hook!';
      if (G.biteState === 'nibble') return 'It is nibbling… wait for the plunge';
      if (G.biteState === 'approach') return 'Something is coming to look…';
      return 'Waiting…  (R reels in, Q changes bait)';
    case 'fighting': return G.fight && G.fight.struggling
      ? 'It surges! Ease off or the line will snap'
      : 'Hold mouse / Space to reel';
    default: return '';
  }
}

function drawPrompt(ctx) {
  const label = promptText();
  if (label) {
    ctx.font = '800 19px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 44;
    const x = (VIEW.w - w) / 2, y = VIEW.h - 58;
    ctx.fillStyle = G.biteState === 'bite' ? 'rgba(180,58,28,0.92)' : 'rgba(10,28,40,0.82)';
    rr(ctx, x, y, w, 42, 21); ctx.fill();
    ctx.strokeStyle = G.biteState === 'bite' ? '#ffb59a' : PANEL_EDGE;
    ctx.lineWidth = 1.4;
    rr(ctx, x, y, w, 42, 21); ctx.stroke();
    text(ctx, label, VIEW.w / 2, y + 22, 19, CREAM, 'center', 800);
  }
  if (G.message && G.time < G.messageUntil && !G.panel) {
    ctx.font = '700 17px system-ui, sans-serif';
    const w = ctx.measureText(G.message).width + 40;
    const x = (VIEW.w - w) / 2, y = 88;
    ctx.fillStyle = 'rgba(10,28,40,0.85)';
    rr(ctx, x, y, w, 38, 19); ctx.fill();
    ctx.strokeStyle = 'rgba(246,236,216,0.4)';
    rr(ctx, x, y, w, 38, 19); ctx.stroke();
    text(ctx, G.message, VIEW.w / 2, y + 20, 17, '#ffe9a8', 'center', 700);
  }
  if (G.phase === 'charging') drawPowerMeter(ctx);
  if (G.phase === 'fighting' && G.fight) drawTensionMeter(ctx);
}

function drawPowerMeter(ctx) {
  const x = 490, y = VIEW.h - 122, w = 300, h = 20;
  ctx.fillStyle = 'rgba(10,28,40,0.88)';
  rr(ctx, x - 14, y - 34, w + 28, 66, 14); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1.3;
  rr(ctx, x - 14, y - 34, w + 28, 66, 14); ctx.stroke();
  text(ctx, 'POWER', x, y - 14, 12, 'rgba(246,236,216,0.9)', 'left', 900);
  text(ctx, `${Math.round(G.power)}%`, x + w, y - 14, 14, '#ffe9a8', 'right', 900);
  ctx.fillStyle = 'rgba(10,28,40,0.85)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 12); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fc97f');
  grad.addColorStop(0.62, '#f6c453');
  grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = grad;
  if (G.power > 1) { rr(ctx, x, y, (w * G.power) / 100, h, 9); ctx.fill(); }
  ctx.strokeStyle = 'rgba(246,236,216,0.5)';
  rr(ctx, x, y, w, h, 9); ctx.stroke();
}

function drawTensionMeter(ctx) {
  const f = G.fight;
  const x = 440, y = VIEW.h - 126, w = 400, h = 22;
  ctx.fillStyle = 'rgba(10,28,40,0.88)';
  rr(ctx, x - 14, y - 34, w + 28, 74, 14); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1.3;
  rr(ctx, x - 14, y - 34, w + 28, 74, 14); ctx.stroke();
  text(ctx, `${f.species.name}  ·  ${f.kg.toFixed(2)} kg`, x, y - 18, 16, CREAM, 'left', 900);
  text(ctx, `${Math.max(0, Math.round(f.dist / 9))} m`, x + w, y - 18, 16, '#ffe9a8', 'right', 900);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  const t = f.tension / 100;
  ctx.fillStyle = t < 0.55 ? '#7fc97f' : t < 0.8 ? '#f6c453' : '#e4572e';
  if (t > 0.01) { rr(ctx, x, y, Math.max(12, w * t), h, 10); ctx.fill(); }
  ctx.strokeStyle = 'rgba(246,236,216,0.55)';
  rr(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, 'LINE TENSION', x + w / 2, y + h / 2 + 1, 12.5, 'rgba(20,30,20,0.85)', 'center', 900);
}

// ---------- title ----------

function drawTitle(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 760, 0);
  grad.addColorStop(0, 'rgba(8,20,34,0.78)');
  grad.addColorStop(1, 'rgba(8,20,34,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 820, VIEW.h);
  text(ctx, 'LANTERN', 84, 168, 84, '#ffe9a8', 'left', 900);
  text(ctx, 'LAKE', 84, 244, 84, CREAM, 'left', 900);
  ctx.fillStyle = AMBER;
  ctx.fillRect(88, 286, 210, 5);
  text(ctx, 'Cast into the dusk. Mind the line.', 88, 322, 23, 'rgba(246,236,216,0.95)', 'left', 700);
  text(ctx, 'Twelve species, one lantern, and a daily target to beat.', 88, 352, 17,
    'rgba(246,236,216,0.8)', 'left', 600);
  let y = 402;
  if (G.hasSave) {
    drawButton(ctx, 'continue', 88, y, 280, 56, `Continue — Day ${G.day}`, () => startPlaying(false),
      { primary: true, size: 20 });
    y += 70;
    drawButton(ctx, 'new', 88, y, 280, 50, 'New game', () => startPlaying(true), { size: 18 });
    y += 64;
  } else {
    drawButton(ctx, 'play', 88, y, 280, 58, 'Start fishing', () => startPlaying(true),
      { primary: true, size: 21 });
    y += 72;
  }
  drawButton(ctx, 'title-help', 88, y, 280, 50, 'How to play', () => { G.panel = 'help'; }, { size: 18 });
  text(ctx, 'Mouse + keyboard · sound on for plips and splashes', 88, VIEW.h - 34, 14,
    'rgba(246,236,216,0.65)', 'left', 600);
}

// ---------- shop ----------

function shopRow(ctx, x, y, w, opts) {
  const hover = G.mouse && G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + 74;
  ctx.fillStyle = hover ? 'rgba(246,196,83,0.14)' : 'rgba(255,255,255,0.05)';
  rr(ctx, x, y, w, 74, 12); ctx.fill();
  ctx.strokeStyle = opts.selected ? AMBER : 'rgba(246,236,216,0.22)';
  ctx.lineWidth = opts.selected ? 2.2 : 1.1;
  rr(ctx, x, y, w, 74, 12); ctx.stroke();
  opts.icon(ctx, x + 30, y + 37);
  text(ctx, opts.name, x + 62, y + 22, 17.5, CREAM, 'left', 900);
  // Wrap the blurb to the column width.
  ctx.font = '600 12.5px system-ui, sans-serif';
  const words = opts.blurb.split(' ');
  let line = '', ly = y + 43;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > w - 150 && line) {
      text(ctx, line, x + 62, ly, 12.5, 'rgba(246,236,216,0.72)', 'left', 600);
      line = word; ly += 15;
      if (ly > y + 66) break;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line && ly <= y + 66) text(ctx, line, x + 62, ly, 12.5, 'rgba(246,236,216,0.72)', 'left', 600);
  if (opts.price !== null && opts.price !== undefined) {
    drawCoin(ctx, x + w - 58, y + 24, 10);
    text(ctx, String(opts.price), x + w - 42, y + 25, 17,
      G.coins >= opts.price ? '#ffe9a8' : '#ff9a7a', 'left', 900);
  }
  if (opts.tag) {
    text(ctx, opts.tag, x + w - 14, y + 54, 13, opts.tagColor || '#a8e6a1', 'right', 900);
  }
  addButton(opts.id, x, y, w, 74, opts.action);
}

function drawShop(ctx) {
  addButton('scrim', 0, 0, VIEW.w, VIEW.h, () => { G.panel = null; });
  const x = 110, y = 66, w = 1060, h = 588;
  panelBox(ctx, x, y, w, h);
  text(ctx, 'Dock Shop', x + 36, y + 42, 34, '#ffe9a8', 'left', 900);
  text(ctx, 'Bait, rods and gear for the evening shift.', x + 36, y + 74, 15.5,
    'rgba(246,236,216,0.8)', 'left', 600);
  drawCoin(ctx, x + w - 150, y + 42, 14);
  text(ctx, String(G.coins), x + w - 128, y + 43, 24, '#ffe9a8', 'left', 900);
  drawButton(ctx, 'shop-close', x + w - 66, y + 22, 44, 40, '✕', () => { G.panel = null; }, { size: 18 });

  const colW = 330, colX = [x + 28, x + 372, x + 716];
  text(ctx, 'BAIT', colX[0] + 4, y + 112, 15, AMBER, 'left', 900);
  text(ctx, 'RODS', colX[1] + 4, y + 112, 15, AMBER, 'left', 900);
  text(ctx, 'GEAR', colX[2] + 4, y + 112, 15, AMBER, 'left', 900);

  BAITS.forEach((bait, i) => {
    const stock = baitStock(bait.id);
    shopRow(ctx, colX[0], y + 128 + i * 84, colW, {
      id: `buy-bait-${bait.id}`,
      name: bait.name,
      blurb: bait.blurb,
      price: bait.price || null,
      selected: G.baitId === bait.id,
      tag: G.baitId === bait.id ? 'ON THE HOOK' : (stock === Infinity ? 'FREE' : `owned x${stock}`),
      tagColor: G.baitId === bait.id ? '#a8e6a1' : 'rgba(246,236,216,0.7)',
      icon: (c, ix, iy) => {
        c.fillStyle = bait.color;
        c.beginPath(); c.arc(ix, iy, 13, 0, 7); c.fill();
        c.strokeStyle = 'rgba(230,240,245,0.9)'; c.lineWidth = 2;
        c.beginPath(); c.arc(ix + 7, iy + 8, 8, 0.4, 2.8); c.stroke();
        c.beginPath(); c.moveTo(ix + 7, iy); c.lineTo(ix + 7, iy - 16); c.stroke();
      },
      action: () => buyBait(bait.id),
    });
  });

  RODS.forEach((rod, i) => {
    const owned = G.ownedRods.includes(rod.id);
    shopRow(ctx, colX[1], y + 128 + i * 84, colW, {
      id: `buy-rod-${rod.id}`,
      name: rod.name,
      blurb: `${rod.blurb} Reach ${Math.round(rod.cast / 9)} m.`,
      price: owned ? null : rod.price,
      selected: G.rodId === rod.id,
      tag: G.rodId === rod.id ? 'IN HAND' : owned ? 'OWNED' : '',
      icon: (c, ix, iy) => {
        c.strokeStyle = rod.color; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(ix - 16, iy + 16);
        c.quadraticCurveTo(ix + 2, iy - 6, ix + 18, iy - 18); c.stroke();
        c.fillStyle = '#2e3a45';
        c.beginPath(); c.arc(ix - 9, iy + 12, 6, 0, 7); c.fill();
      },
      action: () => buyRod(rod.id),
    });
  });

  GEAR.forEach((gear, i) => {
    const owned = hasGear(gear.id);
    shopRow(ctx, colX[2], y + 128 + i * 84, colW, {
      id: `buy-gear-${gear.id}`,
      name: gear.name,
      blurb: gear.blurb,
      price: owned ? null : gear.price,
      selected: owned,
      tag: owned ? 'OWNED' : '',
      icon: (c, ix, iy) => drawGearIcon(c, gear.id, ix, iy),
      action: () => buyGear(gear.id),
    });
  });
  text(ctx, `Rod in hand: ${currentRod().name} · Bait on hook: ${currentBait().name}`,
    x + w / 2, y + h - 24, 15, 'rgba(246,236,216,0.85)', 'center', 700);
}

function drawGearIcon(ctx, id, ix, iy) {
  ctx.save();
  ctx.translate(ix, iy);
  if (id === 'lantern') {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    halo.addColorStop(0, 'rgba(255,196,92,0.8)');
    halo.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(-8, -11, 16, 22);
    ctx.fillStyle = '#2e2620';
    ctx.fillRect(-10, -15, 20, 5);
    ctx.fillRect(-10, 11, 20, 5);
  } else if (id === 'charm') {
    ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -6, 13, Math.PI * 0.15, Math.PI * 0.85, true); ctx.stroke();
    star(ctx, 0, 8, 11, true, '#f6c453');
  } else {
    ctx.fillStyle = '#9a7b4f';
    ctx.beginPath();
    ctx.moveTo(-16, -8); ctx.lineTo(16, -8); ctx.lineTo(12, 14); ctx.lineTo(-12, 14);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6e5636'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(15, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -8, 13, Math.PI, 0); ctx.stroke();
  }
  ctx.restore();
}

// ---------- catch log ----------

function drawLog(ctx) {
  addButton('scrim', 0, 0, VIEW.w, VIEW.h, () => { G.panel = null; });
  const x = 96, y = 60, w = 1088, h = 600;
  panelBox(ctx, x, y, w, h);
  const found = SPECIES.filter((s) => (G.log[s.id]?.count || 0) > 0).length;
  text(ctx, 'Catch Log', x + 36, y + 42, 34, '#ffe9a8', 'left', 900);
  text(ctx, `${found} of ${SPECIES.length} species found · ${G.totalCaught} fish landed all-time`,
    x + 36, y + 74, 15.5, 'rgba(246,236,216,0.8)', 'left', 600);
  drawButton(ctx, 'log-close', x + w - 66, y + 22, 44, 40, '✕', () => { G.panel = null; }, { size: 18 });

  const cardW = 238, cardH = 104;
  SPECIES.forEach((species, i) => {
    const cx = x + 28 + (i % 3) * (cardW + 14);
    const cy = y + 96 + Math.floor(i / 3) * (cardH + 12);
    const entry = G.log[species.id];
    const known = entry && entry.count > 0;
    ctx.fillStyle = known ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)';
    rr(ctx, cx, cy, cardW, cardH, 12); ctx.fill();
    ctx.strokeStyle = known ? RARITY[species.rarity].color : 'rgba(246,236,216,0.18)';
    ctx.lineWidth = known ? 1.8 : 1.1;
    rr(ctx, cx, cy, cardW, cardH, 12); ctx.stroke();
    drawFish(ctx, species, cx + cardW / 2, cy + 36, Math.min(150, species.len * 1.05), 1,
      G.time * 6 + i, { time: G.time, silhouette: !known, alpha: known ? 1 : 0.8 });
    text(ctx, known ? species.name : '???', cx + 14, cy + 76, 16.5,
      known ? CREAM : 'rgba(246,236,216,0.55)', 'left', 900);
    rarityStars(ctx, species, cx + 18, cy + 17, 6.5);
    text(ctx, known ? `x${entry.count} · best ${entry.bestKg.toFixed(2)} kg` : species.blurb,
      cx + 14, cy + 93, 12, 'rgba(246,236,216,0.72)', 'left', 600);
  });

  // Today's ledger: what the day was worth, fish by fish.
  const lx = x + 28 + 3 * (cardW + 14) + 6;
  const lw = x + w - lx - 28;
  ctx.fillStyle = 'rgba(246,196,83,0.1)';
  rr(ctx, lx, y + 96, lw, h - 128, 14); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 1.3;
  rr(ctx, lx, y + 96, lw, h - 128, 14); ctx.stroke();
  text(ctx, `Today — Day ${G.day}`, lx + lw / 2, y + 122, 19, '#ffe9a8', 'center', 900);
  const rows = G.catchesToday.slice(-9);
  if (rows.length === 0) {
    text(ctx, 'Nothing yet.', lx + lw / 2, y + 168, 15, 'rgba(246,236,216,0.75)', 'center', 600);
    text(ctx, 'The lake is waiting.', lx + lw / 2, y + 192, 15, 'rgba(246,236,216,0.75)', 'center', 600);
  }
  rows.forEach((c, i) => {
    const species = speciesById(c.speciesId);
    const ry = y + 152 + i * 34;
    ctx.fillStyle = species.colors.body;
    ctx.beginPath(); ctx.arc(lx + 22, ry, 7, 0, 7); ctx.fill();
    text(ctx, species.name, lx + 38, ry, 15, CREAM, 'left', 800);
    text(ctx, `${c.kg.toFixed(2)} kg`, lx + lw - 74, ry, 13.5, 'rgba(246,236,216,0.75)', 'right', 600);
    drawCoin(ctx, lx + lw - 58, ry, 8);
    text(ctx, String(c.value), lx + lw - 44, ry, 15.5, '#ffe9a8', 'left', 900);
  });
  const totalY = y + h - 96;
  ctx.strokeStyle = 'rgba(246,236,216,0.35)';
  ctx.beginPath(); ctx.moveTo(lx + 18, totalY - 20); ctx.lineTo(lx + lw - 18, totalY - 20); ctx.stroke();
  text(ctx, `${G.caughtToday} fish today`, lx + 20, totalY + 4, 15.5, CREAM, 'left', 800);
  drawCoin(ctx, lx + lw - 92, totalY + 4, 10);
  text(ctx, String(G.earnedToday), lx + lw - 74, totalY + 5, 21, '#ffe9a8', 'left', 900);
  text(ctx, G.targetPaid ? 'Daily target met — bonus paid'
    : `Target ${G.target} coins · bonus ${G.targetReward * (hasGear('basket') ? 2 : 1)}`,
  lx + lw / 2, totalY + 34, 13.5, G.targetPaid ? '#a8e6a1' : 'rgba(246,236,216,0.8)', 'center', 700);
}

// ---------- help / pause / day end / catch card ----------

function drawHelp(ctx) {
  addButton('scrim', 0, 0, VIEW.w, VIEW.h, () => { G.panel = null; });
  const x = 290, y = 78, w = 700, h = 564;
  panelBox(ctx, x, y, w, h);
  text(ctx, 'How to fish Lantern Lake', x + 40, y + 46, 30, '#ffe9a8', 'left', 900);
  drawButton(ctx, 'help-close', x + w - 66, y + 24, 44, 40, '✕', () => { G.panel = null; }, { size: 18 });
  const lines = [
    ['1 · Cast', 'Hold mouse or Space to charge power, release to throw.'],
    ['', 'Longer casts reach deeper, shyer, richer water. Arrow keys nudge aim.'],
    ['2 · Wait', 'Watch the bobber. Nibbles tease; the plunge and “!” mean bite.'],
    ['3 · Hook', 'Click or press Space the moment it plunges. Too early scares it off.'],
    ['4 · Fight', 'Hold to reel. When the fish surges, ease off — a full tension'],
    ['', 'bar snaps the line. Let it run, then reel it in tired.'],
    ['5 · Earn', 'Every catch pays coins. Beat the daily target for a bonus,'],
    ['', 'then spend at the Dock Shop (B) on bait, rods and gear.'],
    ['Keys', 'B shop · L log · H help · M mute · Q / 1–5 bait · R reel in · P pause'],
    ['Tips', 'Dawn trout, dusk koi, night eels: species keep their own hours.'],
    ['', 'Glow lures and a wide lantern shine after dark. Golden corn'],
    ['', 'is said to call the Golden Sturgeon up from the deep.'],
  ];
  lines.forEach(([head, body], i) => {
    const ly = y + 104 + i * 34;
    if (head) text(ctx, head, x + 40, ly, 17, AMBER, 'left', 900);
    text(ctx, body, x + 128, ly, 16.5, CREAM, 'left', 600);
  });
  drawButton(ctx, 'help-ok', x + w / 2 - 110, y + h - 74, 220, 50, 'Back to the lake',
    () => { G.panel = null; }, { primary: true, size: 18 });
}

function drawPause(ctx) {
  const x = 490, y = 210, w = 300, h = 300;
  panelBox(ctx, x, y, w, h);
  text(ctx, 'Paused', x + w / 2, y + 52, 32, '#ffe9a8', 'center', 900);
  drawButton(ctx, 'resume', x + 40, y + 92, w - 80, 52, 'Resume', () => { G.panel = null; },
    { primary: true, size: 19 });
  drawButton(ctx, 'pause-help', x + 40, y + 158, w - 80, 48, 'How to play',
    () => { G.panel = 'help'; }, { size: 17 });
  drawButton(ctx, 'pause-title', x + 40, y + 220, w - 80, 48, 'Title screen',
    () => { G.panel = null; G.mode = 'title'; }, { size: 17 });
}

function drawDayEnd(ctx) {
  const s = G.daySummary || { day: G.day, caught: 0, earned: 0, target: G.target, targetMet: false, best: null };
  const x = 390, y = 150, w = 500, h = 420;
  panelBox(ctx, x, y, w, h);
  text(ctx, `Day ${s.day} — lanterns out`, x + w / 2, y + 54, 32, '#ffe9a8', 'center', 900);
  const best = s.best ? speciesById(s.best.speciesId) : null;
  const rows = [
    ['Fish landed', String(s.caught)],
    ['Coins earned', String(s.earned)],
    ['Daily target', s.targetMet ? `${s.target} — met!` : `${s.target} — missed`],
    ['Best catch', best ? `${best.name} (${s.best.value} coins)` : '—'],
    ['Purse', `${G.coins} coins`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 118 + i * 44;
    text(ctx, k, x + 56, ry, 18, 'rgba(246,236,216,0.8)', 'left', 700);
    text(ctx, v, x + w - 56, ry, 19, CREAM, 'right', 900);
  });
  drawButton(ctx, 'next-day', x + w / 2 - 130, y + h - 84, 260, 56,
    `Start Day ${s.day + 1}`, () => nextDay(), { primary: true, size: 20 });
}

function drawCatchCard(ctx) {
  const c = G.lastCatch;
  if (!c) return;
  const x = 380, y = 102, w = 520, h = 506;
  panelBox(ctx, x, y, w, h);
  const info = RARITY[c.species.rarity];
  text(ctx, 'Caught!', x + w / 2, y + 44, 36, '#ffe9a8', 'center', 900);
  // Watery backdrop disc behind the fish.
  const disc = ctx.createRadialGradient(x + w / 2, y + 158, 20, x + w / 2, y + 158, 150);
  disc.addColorStop(0, 'rgba(63,157,184,0.55)');
  disc.addColorStop(1, 'rgba(23,80,107,0.12)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 158, 196, 92, 0, 0, 7); ctx.fill();
  const wag = Math.sin(G.time * 7) * 0.4;
  drawFish(ctx, c.species, x + w / 2, y + 158, Math.min(330, c.species.len * 2.1), 1,
    G.time * 7, { time: G.time, tilt: wag * 0.12 });
  text(ctx, c.species.name, x + w / 2, y + 282, 32, CREAM, 'center', 900);
  rarityStars(ctx, c.species, x + w / 2 - 62, y + 314, 10);
  text(ctx, info.label, x + w / 2 + 70, y + 315, 16, info.color, 'left', 900);
  text(ctx, `${c.kg.toFixed(2)} kg  ·  ${c.lengthCm} cm`, x + w / 2, y + 346, 19,
    'rgba(246,236,216,0.9)', 'center', 700);
  drawCoin(ctx, x + w / 2 - 52, y + 384, 14);
  text(ctx, `+${c.value} coins`, x + w / 2 - 30, y + 385, 25, '#ffe9a8', 'left', 900);
  const badges = [];
  if (c.isNew) badges.push('NEW SPECIES');
  if (c.isBest && !c.isNew) badges.push('PERSONAL BEST');
  badges.forEach((badge, i) => {
    const bx = x + 26, by = y + 84 + i * 38;
    ctx.fillStyle = '#e4572e';
    rr(ctx, bx, by, 148, 30, 15); ctx.fill();
    text(ctx, badge, bx + 74, by + 16, 13.5, '#fff7ea', 'center', 900);
  });
  text(ctx, `Today: ${G.caughtToday} fish · ${G.earnedToday} coins earned`,
    x + w / 2, y + 420, 15, 'rgba(246,236,216,0.85)', 'center', 700);
  drawButton(ctx, 'keep-fishing-btn', x + w / 2 - 130, y + h - 62, 260, 48,
    'Keep fishing', () => dismissCatch(), { primary: true, size: 19 });
}

function drawFloaters(ctx) {
  for (const f of G.floaters) {
    const a = 1 - f.life / f.maxLife;
    ctx.globalAlpha = a;
    ctx.font = `900 ${f.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(10,24,36,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export function drawUI(ctx) {
  buttons.length = 0;
  if (G.mode === 'title') {
    drawTitle(ctx);
    if (G.panel === 'help') drawHelp(ctx);
    drawFloaters(ctx);
    return;
  }
  drawHud(ctx);
  if (G.phase === 'caught') drawCatchCard(ctx);
  if (G.panel === 'shop') drawShop(ctx);
  else if (G.panel === 'log') drawLog(ctx);
  else if (G.panel === 'help') drawHelp(ctx);
  else if (G.panel === 'pause') drawPause(ctx);
  else if (G.panel === 'dayend') drawDayEnd(ctx);
  drawFloaters(ctx);
  void SURFACE_Y;
}
