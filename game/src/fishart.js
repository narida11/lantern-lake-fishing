// Hand-drawn vector fish for Lantern Lake. One parametric body is dressed
// per species pattern (stripes, patches, glow, whiskers, plates...) so all
// twelve species read clearly at screenshot size, underwater or on a card.

import { clamp, rgba } from './rng.js';

// Body proportions per pattern family: height as a share of length.
function bodyHeight(species) {
  if (species.pattern === 'disc') return 0.78;
  if (species.pattern === 'eel') return 0.2;
  if (species.id === 'pike' || species.id === 'sturgeon') return 0.3;
  if (species.id === 'catfish') return 0.4;
  return 0.42;
}

function bodyPath(ctx, len, h, bend) {
  // Nose at (+len/2, 0), tail root at (-len/2, bend). `bend` is the swim
  // undulation offset so the whole fish flexes as it moves.
  const noseX = len * 0.5, tailX = -len * 0.42;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.05, -h * 0.58, tailX, -h * 0.16 + bend);
  ctx.lineTo(tailX, h * 0.16 + bend);
  ctx.bezierCurveTo(-len * 0.05, h * 0.58, len * 0.28, h * 0.62, noseX, 0);
  ctx.closePath();
}

function tailPath(ctx, len, h, wag) {
  const tailX = -len * 0.42;
  const spread = h * 0.37; // wag arrives as a pixel offset, not a phase
  const reach = len * 0.17;
  ctx.beginPath();
  ctx.moveTo(tailX + 2, wag * 0.4);
  ctx.quadraticCurveTo(tailX - reach * 0.7, -spread * 0.8 + wag, tailX - reach, -spread + wag);
  ctx.quadraticCurveTo(tailX - reach * 0.55, wag, tailX - reach, spread + wag);
  ctx.quadraticCurveTo(tailX - reach * 0.7, spread * 0.8 + wag, tailX + 2, wag * 0.4);
  ctx.closePath();
}

function drawPattern(ctx, species, len, h, t) {
  const c = species.colors;
  ctx.save();
  bodyPath(ctx, len, h, 0);
  ctx.clip();
  switch (species.pattern) {
    case 'stripes': {
      ctx.fillStyle = c.mark;
      for (let i = 0; i < 5; i++) {
        const x = len * (0.22 - i * 0.14);
        ctx.save();
        ctx.translate(x, 0);
        ctx.rotate(0.22);
        ctx.fillRect(-len * 0.028, -h * 0.7, len * 0.056, h * 1.4);
        ctx.restore();
      }
      break;
    }
    case 'band': {
      const grad = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, c.mark);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-len / 2, -h * 0.14, len, h * 0.3);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(40,60,55,0.5)';
      for (let i = 0; i < 14; i++) {
        const x = -len * 0.4 + (i % 7) * len * 0.13;
        const y = -h * 0.34 + Math.floor(i / 7) * h * 0.3;
        ctx.beginPath(); ctx.arc(x, y, Math.max(1.4, len * 0.014), 0, 7); ctx.fill();
      }
      break;
    }
    case 'spots': {
      ctx.fillStyle = c.mark;
      ctx.globalAlpha = 0.75;
      for (let i = 0; i < 22; i++) {
        const fx = ((i * 37) % 100) / 100, fy = ((i * 53) % 100) / 100;
        const x = len * (0.38 - fx * 0.78);
        const y = (fy - 0.5) * h * 0.95;
        ctx.beginPath();
        ctx.ellipse(x, y, len * 0.035, h * 0.09, 0.4, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'scales': {
      ctx.strokeStyle = c.mark;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = Math.max(1, len * 0.008);
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 9; i++) {
          const x = len * (0.34 - i * 0.09) + (row % 2) * len * 0.045;
          const y = -h * 0.36 + row * h * 0.24;
          ctx.beginPath();
          ctx.arc(x, y, len * 0.05, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'patches': {
      ctx.fillStyle = c.mark;
      const blobs = [[0.26, -0.12, 0.2], [0.02, 0.16, 0.24], [-0.24, -0.18, 0.18], [-0.05, -0.3, 0.13]];
      for (const [fx, fy, fr] of blobs) {
        ctx.beginPath();
        ctx.ellipse(len * fx, h * fy, len * fr * 0.62, h * fr * 1.15, 0.5, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#2b2b33';
      ctx.beginPath();
      ctx.ellipse(len * 0.12, h * 0.3, len * 0.05, h * 0.12, 0.4, 0, 7);
      ctx.fill();
      break;
    }
    case 'disc': {
      ctx.strokeStyle = c.mark;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(1.5, len * 0.02);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(len * 0.05, 0, h * (0.16 + i * 0.13), -1.25, 1.25);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'glow': {
      ctx.fillStyle = c.mark;
      const pulse = 0.75 + 0.25 * Math.sin(t * 4);
      ctx.globalAlpha = pulse;
      ctx.shadowColor = c.mark;
      ctx.shadowBlur = 12;
      ctx.fillRect(-len * 0.42, -h * 0.07, len * 0.86, h * 0.14);
      ctx.beginPath(); ctx.arc(len * 0.3, -h * 0.22, h * 0.1, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      break;
    }
    case 'eel': {
      ctx.strokeStyle = c.mark;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = Math.max(1.5, h * 0.1);
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const x = len * (0.44 - (i / 24) * 0.88);
        const y = Math.sin(i * 0.9 + t * 3) * h * 0.16;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }
    case 'plates': {
      ctx.fillStyle = c.mark;
      for (let i = 0; i < 6; i++) {
        const x = len * (0.3 - i * 0.13);
        ctx.beginPath();
        ctx.moveTo(x, -h * 0.34);
        ctx.lineTo(x - len * 0.045, -h * 0.05);
        ctx.lineTo(x + len * 0.045, -h * 0.05);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'whiskers':
    case 'plain':
    default:
      break;
  }
  // Belly light: a soft pale wash along the underside.
  const belly = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.55);
  belly.addColorStop(0, 'rgba(255,255,255,0)');
  belly.addColorStop(1, rgba(species.colors.belly.startsWith('#') ? species.colors.belly : '#ffffff', 0.75));
  ctx.fillStyle = belly;
  ctx.fillRect(-len / 2, -h * 0.6, len, h * 1.2);
  ctx.restore();
}

/**
 * Draw one fish centred at (x, y). `dir` is 1 facing right, -1 facing left.
 * `wag` is the swim phase in radians; `tilt` pitches the nose up/down.
 */
export function drawFish(ctx, species, x, y, len, dir, wag, opts = {}) {
  const h = len * bodyHeight(species);
  const c = species.colors;
  const silhouette = opts.silhouette === true;
  const body = silhouette ? '#22344a' : c.body;
  const fin = silhouette ? '#1a2a3e' : c.fin;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate((opts.tilt || 0) * dir);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const wagOffset = Math.sin(wag) * h * 0.22;
  const bend = Math.sin(wag - 0.7) * h * 0.1;

  // Tail fin behind the body.
  ctx.fillStyle = fin;
  ctx.globalAlpha = (opts.alpha ?? 1) * 0.92;
  tailPath(ctx, len, h, wagOffset);
  ctx.fill();
  ctx.globalAlpha = opts.alpha ?? 1;

  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.14, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.66, -len * 0.24, -h * 0.4 + bend);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.5, len * 0.14, -h * 0.44);
  ctx.closePath();
  ctx.fill();

  // Body with a top-lit gradient.
  const grad = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.55);
  grad.addColorStop(0, body);
  grad.addColorStop(0.58, body);
  grad.addColorStop(1, silhouette ? '#16233a' : c.belly);
  ctx.fillStyle = grad;
  bodyPath(ctx, len, h, bend);
  ctx.fill();
  if (!silhouette) drawPattern(ctx, species, len, h, opts.time || 0);

  // Pectoral fin, fanning with the swim stroke.
  ctx.save();
  ctx.translate(len * 0.16, h * 0.14);
  ctx.rotate(0.7 + Math.sin(wag * 1.4) * 0.35);
  ctx.fillStyle = fin;
  ctx.globalAlpha = (opts.alpha ?? 1) * 0.9;
  ctx.beginPath();
  ctx.ellipse(-len * 0.07, 0, len * 0.09, h * 0.13, 0, 0, 7);
  ctx.fill();
  ctx.restore();

  // Gill curve.
  ctx.strokeStyle = silhouette ? 'rgba(0,0,0,0.4)' : 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.2, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();

  // Mouth.
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.05, h * 0.09, 0.4, 2.4);
  ctx.stroke();

  if (species.pattern === 'whiskers' && !silhouette) {
    ctx.strokeStyle = 'rgba(230,238,248,0.85)';
    ctx.lineWidth = Math.max(1, len * 0.01);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.44, h * 0.1 * s);
      ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.7, h * 0.52 * s + Math.sin(wag + s) * 2);
      ctx.stroke();
    }
  }

  // Eye with a catch-light; a hooked fish gets a startled ring.
  const eyeX = len * 0.34, eyeY = -h * 0.14;
  const eyeR = clamp(len * 0.045, 1.8, 5.5);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR * 1.25, 0, 7); ctx.fill();
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.78, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.5, eyeY - eyeR * 0.35, eyeR * 0.3, 0, 7); ctx.fill();

  ctx.restore();
}

// The red-and-white bobber with its little antenna flag.
export function drawBobber(ctx, x, y, dip = 0, glow = false) {
  ctx.save();
  ctx.translate(x, y + dip);
  if (glow) {
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    halo.addColorStop(0, 'rgba(127,231,255,0.55)');
    halo.addColorStop(1, 'rgba(127,231,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -18); ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(11, -14.5); ctx.lineTo(0, -11);
  ctx.closePath(); ctx.fill();
  const grad = ctx.createLinearGradient(0, -8, 0, 8);
  grad.addColorStop(0, '#e4572e');
  grad.addColorStop(0.52, '#e4572e');
  grad.addColorStop(0.54, '#fff7ea');
  grad.addColorStop(1, '#e8dcc4');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,20,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-3, -3.5, 2.6, 1.6, -0.6, 0, 7); ctx.fill();
  ctx.restore();
}

// A gold coin with a fish stamped on it, used across the HUD and shop.
export function drawCoin(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.2, 0, 0, r);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.7, '#f6c453');
  grad.addColorStop(1, '#d99a26');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#a8731a';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, 7); ctx.stroke();
  ctx.fillStyle = '#a8731a';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.42, r * 0.24, 0, 0, 7);
  ctx.moveTo(-r * 0.38, 0);
  ctx.lineTo(-r * 0.62, -r * 0.26);
  ctx.lineTo(-r * 0.62, r * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
