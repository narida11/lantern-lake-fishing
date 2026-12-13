// Mouse and keyboard for Lantern Lake. One press does the contextual thing:
// charge a cast, set the hook, or reel — buttons always win over the lake.

import { ensureAudio } from './audio.js';
import { BAITS } from './config.js';
import { hitButton } from './ui.js';
import {
  G, beginCharge, cycleBait, dismissCatch, nextDay, reelIn, releaseCast,
  selectBait, startPlaying, tryHook,
} from './world.js';

function toGame(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const view = G.view || { scale: 1, ox: 0, oy: 0 };
  return {
    x: (event.clientX - rect.left - view.ox) / view.scale,
    y: (event.clientY - rect.top - view.oy) / view.scale,
  };
}

function press() {
  ensureAudio();
  if (G.mode !== 'play' || G.panel) return;
  if (G.phase === 'idle') beginCharge();
  else if (G.phase === 'waiting') tryHook();
  else if (G.phase === 'fighting') G.reelHeld = true;
}

function release() {
  if (G.phase === 'charging') releaseCast();
  G.reelHeld = false;
}

export function attachInput(canvas) {
  G.mouse = { x: -100, y: -100 };
  canvas.addEventListener('pointermove', (event) => {
    G.mouse = toGame(canvas, event);
    if (G.phase === 'idle' || G.phase === 'charging') {
      // Aim follows the mouse height a little: higher mouse, loftier cast.
      G.aim = Math.max(-1, Math.min(1, (330 - G.mouse.y) / 260));
    }
  });
  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = toGame(canvas, event);
    G.mouse = p;
    const button = hitButton(p.x, p.y);
    if (button) {
      button.action();
      return;
    }
    press();
  });
  window.addEventListener('pointerup', () => release());
  canvas.addEventListener('pointerleave', () => { G.mouse = { x: -100, y: -100 }; });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    ensureAudio();
    if (key === ' ') {
      if (G.phase === 'caught' && !G.panel) { dismissCatch(); return; }
      press();
    } else if (key === 'enter') {
      if (G.mode === 'title' && !G.panel) startPlaying(!G.hasSave);
      else if (G.panel === 'dayend') nextDay();
      else if (G.phase === 'caught') dismissCatch();
    } else if (key === 'b' && G.mode === 'play') {
      G.panel = G.panel === 'shop' ? null : 'shop';
    } else if (key === 'l' && G.mode === 'play') {
      G.panel = G.panel === 'log' ? null : 'log';
    } else if (key === 'h') {
      G.panel = G.panel === 'help' ? null : 'help';
    } else if (key === 'm') {
      if (G.toggleMute) G.toggleMute();
    } else if (key === 'q' && G.mode === 'play' && !G.panel) {
      cycleBait();
    } else if (key === 'r' && G.mode === 'play' && !G.panel) {
      reelIn();
    } else if (key === 'p' && G.mode === 'play') {
      G.panel = G.panel === 'pause' ? null : 'pause';
    } else if (key === 'escape') {
      if (G.panel && G.panel !== 'dayend') G.panel = null;
      else if (G.mode === 'play') G.panel = 'pause';
    } else if (key >= '1' && key <= '5' && G.mode === 'play' && !G.panel) {
      selectBait(BAITS[Number(key) - 1].id);
    } else if (key === 'arrowleft' || key === 'arrowdown') {
      G.aim = Math.max(-1, G.aim - 0.16);
    } else if (key === 'arrowright' || key === 'arrowup') {
      G.aim = Math.min(1, G.aim + 0.16);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') release();
  });
}
