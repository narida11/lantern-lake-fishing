// Lantern Lake bootstrap: canvas sizing with letterboxing, the frame loop,
// sound-event draining and ambient wildlife calls. All game logic lives in
// world.js; all painting in render.js and ui.js.

import { setMuted, sfx } from './audio.js';
import { VIEW } from './config.js';
import { attachInput } from './input.js';
import { drawScene } from './render.js';
import { setupShot } from './shots.js';
import { drawUI } from './ui.js';
import { G, loadSave, update } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  G.view = {
    scale: scale / dpr, // pointer events arrive in CSS pixels
    ox: (window.innerWidth - VIEW.w * (scale / dpr)) / 2,
    oy: (window.innerHeight - VIEW.h * (scale / dpr)) / 2,
    deviceScale: scale,
    deviceOx: (canvas.width - VIEW.w * scale) / 2,
    deviceOy: (canvas.height - VIEW.h * scale) / 2,
  };
}
window.addEventListener('resize', resize);
resize();

G.muted = localStorage.getItem('lantern-lake-muted') === '1';
setMuted(G.muted);
G.toggleMute = () => {
  G.muted = !G.muted;
  setMuted(G.muted);
  try { localStorage.setItem('lantern-lake-muted', G.muted ? '1' : '0'); } catch { /* ignore */ }
};

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  setupShot(shot, Number(params.get('seed') || 7));
} else if (!loadSave()) {
  G.hour = 18.55; // the title screen opens at lantern-lighting time
}
attachInput(canvas);

let ambientTimer = 4;
let lastStatus = '';
function drainEvents(dt) {
  for (const name of G.events) {
    if (name === 'catchJingle') sfx.catchJingle(G.lastCatch ? G.lastCatch.species.rarity : 1);
    else if (name === 'splash') sfx.splash(false);
    else if (sfx[name]) sfx[name]();
  }
  G.events.length = 0;
  ambientTimer -= dt;
  if (ambientTimer <= 0 && G.mode === 'play') {
    ambientTimer = 3.5 + Math.random() * 6;
    if (G.hour < 17.5) sfx.bird();
    else if (G.hour >= 19.5) { sfx.cricket(); if (Math.random() < 0.4) sfx.frog(); }
    else if (Math.random() < 0.5) sfx.bird();
  }
  const label = G.mode === 'title'
    ? 'Lantern Lake title screen'
    : `Day ${G.day}, ${G.coins} coins, ${G.caughtToday} fish caught today, phase ${G.phase}`;
  if (label !== lastStatus) {
    lastStatus = label;
    status.textContent = label;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drainEvents(dt);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1626';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(G.view.deviceScale, 0, 0, G.view.deviceScale, G.view.deviceOx, G.view.deviceOy);
  drawScene(ctx);
  drawUI(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for automated play-tests and screenshot tooling.
window.__lanternLake = { G };
