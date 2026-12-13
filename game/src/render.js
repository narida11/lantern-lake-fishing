// Lantern Lake scene painting: layered dusk sky, mountains and pine shore,
// a cross-section lake so the fish are always visible, the dock and fisher,
// rod, line and bobber. Panels and HUD live in ui.js.

import { DOCK, FISHER, LAKEBED_Y, ROD_HANDLE, SKY_KEYS, SURFACE_Y, VIEW } from './config.js';
import { drawBobber, drawFish } from './fishart.js';
import { clamp, lerp, makeRng, mixHex, rgba } from './rng.js';
import { G, currentBait, fightFishX, rodTip } from './world.js';

const sceneryRng = makeRng(987654);
const STARS = Array.from({ length: 130 }, () => ({
  x: sceneryRng() * VIEW.w, y: sceneryRng() * 270, r: 0.6 + sceneryRng() * 1.5,
  tw: sceneryRng() * 7,
}));
const CLOUDS = Array.from({ length: 6 }, (_, i) => ({
  x: sceneryRng() * VIEW.w, y: 30 + sceneryRng() * 96,
  s: 0.55 + sceneryRng() * 0.8, speed: 3 + sceneryRng() * 5, seed: i * 13.7,
}));
const PLANTS = Array.from({ length: 46 }, () => ({
  x: 330 + sceneryRng() * 930, h: 42 + sceneryRng() * 130,
  lean: sceneryRng() * 7, w: 3 + sceneryRng() * 5,
}));
const ROCKS = Array.from({ length: 16 }, () => ({
  x: 340 + sceneryRng() * 910, w: 26 + sceneryRng() * 74, h: 12 + sceneryRng() * 30,
}));
const PLANKTON = Array.from({ length: 90 }, () => ({
  x: sceneryRng() * VIEW.w, y: SURFACE_Y + 20 + sceneryRng() * 300,
  r: 0.7 + sceneryRng() * 1.6, ph: sceneryRng() * 7,
}));
const FIREFLIES = Array.from({ length: 26 }, () => ({
  x: 60 + sceneryRng() * 1150, y: 210 + sceneryRng() * 150, ph: sceneryRng() * 7,
}));

export function paletteAt(hour) {
  const keys = SKY_KEYS;
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (hour >= keys[i].hour && hour <= keys[i + 1].hour) { a = keys[i]; b = keys[i + 1]; break; }
  }
  if (hour < keys[0].hour) { a = keys[keys.length - 1]; b = keys[0]; }
  const span = (b.hour - a.hour + 24) % 24 || 1;
  const t = clamp(((hour - a.hour + 24) % 24) / span, 0, 1);
  const out = {};
  for (const k of ['top', 'horizon', 'sun', 'far', 'near', 'waterTop', 'waterDeep']) {
    out[k] = mixHex(a[k], b[k], t);
  }
  for (const k of ['sunY', 'dark', 'stars', 'glow']) out[k] = lerp(a[k], b[k], t);
  return out;
}

function ridge(ctx, baseY, amp, seed, color, snow = false) {
  const rng = makeRng(seed);
  let x = -30;
  const points = [[-30, baseY]];
  const peaks = [];
  while (x < VIEW.w + 60) {
    const w = 150 + rng() * 210;
    const peakY = baseY - amp * (0.5 + rng() * 0.72);
    const peakX = x + w * (0.38 + rng() * 0.24);
    points.push([x + w * 0.18, baseY - amp * (0.16 + rng() * 0.2)]);
    points.push([peakX, peakY]);
    peaks.push([peakX, peakY]);
    points.push([x + w * 0.78, baseY - amp * (0.2 + rng() * 0.26)]);
    x += w;
  }
  points.push([VIEW.w + 30, baseY]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-30, SURFACE_Y + 4);
  for (const [px, py] of points) ctx.lineTo(px, py);
  ctx.lineTo(VIEW.w + 30, SURFACE_Y + 4);
  ctx.closePath();
  ctx.fill();
  if (snow) {
    ctx.fillStyle = 'rgba(246,240,232,0.85)';
    for (const [px, py] of peaks) {
      const capW = 17 + ((px * 7) % 13);
      ctx.beginPath();
      ctx.moveTo(px - capW, py + capW * 0.95);
      ctx.lineTo(px, py);
      ctx.lineTo(px + capW, py + capW * 0.95);
      ctx.lineTo(px + capW * 0.4, py + capW * 0.72);
      ctx.lineTo(px, py + capW * 1.05);
      ctx.lineTo(px - capW * 0.45, py + capW * 0.7);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function pineShore(ctx, pal) {
  ctx.fillStyle = pal.near;
  ctx.beginPath();
  ctx.moveTo(300, SURFACE_Y + 2);
  ctx.quadraticCurveTo(760, SURFACE_Y - 26, VIEW.w + 10, SURFACE_Y - 8);
  ctx.lineTo(VIEW.w + 10, SURFACE_Y + 4);
  ctx.lineTo(300, SURFACE_Y + 4);
  ctx.closePath();
  ctx.fill();
  const rng = makeRng(4242);
  ctx.fillStyle = pal.near;
  for (let x = 330; x < VIEW.w + 20; x += 11 + rng() * 13) {
    const shoreY = SURFACE_Y - 6 - Math.sin((x - 300) / 980 * Math.PI) * 15;
    const h = 22 + rng() * 40;
    const w = 8 + rng() * 8;
    ctx.beginPath();
    ctx.moveTo(x - w, shoreY);
    ctx.lineTo(x, shoreY - h);
    ctx.lineTo(x + w, shoreY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 1.6, shoreY - 4, 3.2, 6);
  }
}

function drawSky(ctx, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.72, pal.horizon);
  grad.addColorStop(1, pal.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, SURFACE_Y + 2);

  if (pal.stars > 0.02) {
    for (const s of STARS) {
      const tw = 0.55 + 0.45 * Math.sin(G.time * 1.8 + s.tw);
      ctx.fillStyle = `rgba(255,250,230,${(pal.stars * tw * 0.9).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    }
  }

  for (const cloud of CLOUDS) {
    const cx = ((cloud.x + G.time * cloud.speed) % (VIEW.w + 320)) - 160;
    ctx.fillStyle = rgba('#ffffff', 0.1 + 0.2 * (1 - pal.dark));
    for (let i = 0; i < 5; i++) {
      const ox = (i - 2) * 34 * cloud.s;
      const oy = Math.sin(cloud.seed + i * 1.7) * 7 * cloud.s;
      ctx.beginPath();
      ctx.ellipse(cx + ox, cloud.y + oy, (44 - Math.abs(i - 2) * 9) * cloud.s, 15 * cloud.s, 0, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = rgba('#f6a05c', 0.18 * pal.glow);
    ctx.beginPath();
    ctx.ellipse(cx, cloud.y + 13 * cloud.s, 74 * cloud.s, 8 * cloud.s, 0, 0, 7);
    ctx.fill();
  }

  ridge(ctx, SURFACE_Y - 62, 132, 777, pal.far, true);

  // Sun (or moon after dark) sinking between the two ridges.
  const sunX = 940;
  const sunY = lerp(52, SURFACE_Y - 30, clamp(pal.sunY, 0, 1.08));
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 200);
  halo.addColorStop(0, rgba('#ffb347', 0.55 * (1 - pal.dark)));
  halo.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 210, sunY - 210, 420, 420);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, pal.dark > 0.45 ? 24 : 33, 0, 7); ctx.fill();
  if (pal.dark > 0.45) {
    ctx.fillStyle = 'rgba(180,175,160,0.5)';
    ctx.beginPath(); ctx.arc(sunX - 8, sunY - 5, 5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(sunX + 9, sunY + 8, 4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(sunX + 4, sunY - 12, 3, 0, 7); ctx.fill();
  }

  ridge(ctx, SURFACE_Y - 24, 68, 31337, pal.near);
  pineShore(ctx, pal);

  // Birds heading home in the evening.
  if (pal.dark < 0.5) {
    ctx.strokeStyle = `rgba(30,42,60,${0.75 - pal.dark})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((G.time * (16 + i * 3) + i * 260) % (VIEW.w + 200)) - 100;
      const by = 92 + i * 21 + Math.sin(G.time * 0.9 + i * 2) * 8;
      const flap = Math.sin(G.time * 7 + i * 1.9) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3, bx + 10, by + flap);
      ctx.stroke();
    }
  }
}

function drawWater(ctx, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.h);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.45, mixHex('#1d5a74', '#0e2c40', pal.dark));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, VIEW.w, VIEW.h - SURFACE_Y);

  // Sun glitter path.
  const glitter = 0.5 * (1 - pal.dark) + 0.12;
  ctx.strokeStyle = rgba('#ffd9a0', glitter);
  ctx.lineWidth = 2;
  const rng = makeRng(555);
  for (let i = 0; i < 46; i++) {
    const y = SURFACE_Y + 8 + rng() * 120;
    const spread = 26 + (y - SURFACE_Y) * 0.85;
    const x = 905 + (rng() - 0.5) * 2 * spread + Math.sin(G.time * 1.6 + i * 2.4) * 7;
    const w = 9 + rng() * 26 * (1 - (y - SURFACE_Y) / 170);
    ctx.globalAlpha = 0.25 + rng() * 0.6;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Light rays slanting into the deep.
  if (pal.dark < 0.62) {
    ctx.fillStyle = rgba('#bfe8f2', 0.042 * (1 - pal.dark));
    for (let i = 0; i < 6; i++) {
      const x = 430 + i * 145 + Math.sin(G.time * 0.24 + i * 1.8) * 16;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y);
      ctx.lineTo(x + 52, SURFACE_Y);
      ctx.lineTo(x + 150, LAKEBED_Y);
      ctx.lineTo(x + 58, LAKEBED_Y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Drifting plankton motes.
  ctx.fillStyle = 'rgba(215,242,248,0.5)';
  for (const p of PLANKTON) {
    const x = p.x + Math.sin(G.time * 0.35 + p.ph) * 9;
    const y = p.y + Math.cos(G.time * 0.28 + p.ph) * 6;
    ctx.globalAlpha = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(G.time + p.ph));
    ctx.beginPath(); ctx.arc(x, y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Lakebed, rocks and weed.
  ctx.fillStyle = pal.dark > 0.4 ? '#2e3a42' : '#7d6f4c';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  ctx.lineTo(0, LAKEBED_Y + 18);
  for (let x = 0; x <= VIEW.w; x += 80) {
    ctx.quadraticCurveTo(x + 40, LAKEBED_Y - 6 + Math.sin(x * 0.011) * 9, x + 80, LAKEBED_Y + 12);
  }
  ctx.lineTo(VIEW.w, VIEW.h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.dark > 0.4 ? '#24313c' : '#5d6a72';
  for (const rock of ROCKS) {
    ctx.beginPath();
    ctx.ellipse(rock.x, LAKEBED_Y + 14, rock.w / 2, rock.h / 2, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = pal.dark > 0.4 ? '#2c3d4a' : '#71808a';
    ctx.beginPath();
    ctx.ellipse(rock.x - rock.w * 0.14, LAKEBED_Y + 14 - rock.h * 0.24, rock.w / 3.4, rock.h / 3.4, -0.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = pal.dark > 0.4 ? '#24313c' : '#5d6a72';
  }
  for (const plant of PLANTS) {
    const sway = Math.sin(G.time * 0.9 + plant.lean) * 9;
    ctx.strokeStyle = pal.dark > 0.4 ? 'rgba(38,84,66,0.9)' : 'rgba(52,128,92,0.9)';
    ctx.lineWidth = plant.w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(plant.x, LAKEBED_Y + 16);
    ctx.quadraticCurveTo(plant.x + sway * 0.4, LAKEBED_Y - plant.h * 0.55,
      plant.x + sway, LAKEBED_Y - plant.h);
    ctx.stroke();
    ctx.strokeStyle = pal.dark > 0.4 ? 'rgba(48,102,78,0.75)' : 'rgba(74,158,110,0.8)';
    ctx.lineWidth = plant.w * 0.6;
    ctx.beginPath();
    ctx.moveTo(plant.x + 7, LAKEBED_Y + 16);
    ctx.quadraticCurveTo(plant.x + 7 - sway * 0.3, LAKEBED_Y - plant.h * 0.4,
      plant.x + 7 - sway * 0.7, LAKEBED_Y - plant.h * 0.72);
    ctx.stroke();
  }

  // Surface skin: bright line plus travelling wavelets.
  ctx.fillStyle = rgba('#eaf7fa', 0.5);
  ctx.fillRect(0, SURFACE_Y - 1.5, VIEW.w, 3);
  ctx.strokeStyle = rgba('#dff3f8', 0.35);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const y = SURFACE_Y + 7 + (i % 5) * 9;
    const x = ((i * 173 + G.time * (14 + (i % 4) * 6)) % (VIEW.w + 90)) - 45;
    const w = 22 + (i % 4) * 11;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3, x + w, y);
    ctx.stroke();
  }
}

function drawDock(ctx, pal) {
  const wood = pal.dark > 0.4 ? '#4a3826' : '#7a5a38';
  const woodDark = pal.dark > 0.4 ? '#38291b' : '#5d4429';
  // Posts going into the water, with a lantern reflection below.
  ctx.fillStyle = woodDark;
  for (const px of [36, 138, 238, 302]) {
    ctx.fillRect(px, DOCK.topY, 13, 150);
    ctx.fillStyle = 'rgba(20,40,55,0.35)';
    ctx.fillRect(px, SURFACE_Y + 26, 13, 124);
    ctx.fillStyle = woodDark;
  }
  // Planks.
  for (let x = DOCK.x0; x < DOCK.x1; x += 34) {
    ctx.fillStyle = (x / 34) % 2 === 0 ? wood : woodDark;
    ctx.fillRect(x, DOCK.topY, 32, 13);
    ctx.fillStyle = 'rgba(255,230,190,0.16)';
    ctx.fillRect(x, DOCK.topY, 32, 3);
  }
  ctx.fillStyle = woodDark;
  ctx.fillRect(DOCK.x0, DOCK.topY + 13, DOCK.x1 - DOCK.x0, 7);

  // Lantern post with a warm halo — the namesake light.
  const glow = 0.35 + pal.glow * 0.65;
  ctx.fillStyle = woodDark;
  ctx.fillRect(66, 196, 8, DOCK.topY - 196);
  ctx.fillRect(66, 196, 44, 7);
  const lx = 104, ly = 226;
  ctx.strokeStyle = woodDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(lx, 203); ctx.lineTo(lx, ly - 17); ctx.stroke();
  const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, 155);
  halo.addColorStop(0, `rgba(255,196,92,${0.62 * glow})`);
  halo.addColorStop(1, 'rgba(255,196,92,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(lx - 160, ly - 160, 320, 320);
  ctx.fillStyle = '#2e2620';
  ctx.fillRect(lx - 13, ly - 19, 26, 6);
  ctx.fillRect(lx - 13, ly + 13, 26, 6);
  const flame = 0.85 + 0.15 * Math.sin(G.time * 9.3) * Math.sin(G.time * 3.7);
  const lampGrad = ctx.createRadialGradient(lx, ly, 2, lx, ly, 17);
  lampGrad.addColorStop(0, `rgba(255,240,200,${flame})`);
  lampGrad.addColorStop(0.55, `rgba(255,186,84,${0.95 * flame})`);
  lampGrad.addColorStop(1, 'rgba(230,120,40,0.9)');
  ctx.fillStyle = lampGrad;
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly - 13);
  ctx.lineTo(lx + 11, ly - 13);
  ctx.lineTo(lx + 8, ly + 13);
  ctx.lineTo(lx - 8, ly + 13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,38,32,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(lx, ly - 13); ctx.lineTo(lx, ly + 13); ctx.stroke();

  // Lantern light dancing on the water under the dock.
  ctx.strokeStyle = `rgba(255,196,92,${0.4 * glow})`;
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 12; i++) {
    const y = SURFACE_Y + 10 + i * 13;
    const w = 14 + i * 3.4 + Math.sin(G.time * 2.2 + i * 1.9) * 8;
    const x = lx + Math.sin(G.time * 1.4 + i) * 9;
    ctx.globalAlpha = 0.75 - i * 0.055;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Crate, bucket and tackle box: the day's working clutter.
  ctx.fillStyle = wood;
  ctx.fillRect(128, DOCK.topY - 34, 42, 34);
  ctx.strokeStyle = woodDark;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(128, DOCK.topY - 34, 42, 34);
  ctx.beginPath();
  ctx.moveTo(128, DOCK.topY - 34); ctx.lineTo(170, DOCK.topY);
  ctx.moveTo(170, DOCK.topY - 34); ctx.lineTo(128, DOCK.topY);
  ctx.stroke();
  ctx.fillStyle = '#8a97a3';
  ctx.beginPath();
  ctx.moveTo(182, DOCK.topY - 26);
  ctx.lineTo(208, DOCK.topY - 26);
  ctx.lineTo(204, DOCK.topY);
  ctx.lineTo(186, DOCK.topY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8c7cf';
  ctx.fillRect(182, DOCK.topY - 29, 26, 5);
  ctx.fillStyle = '#b84a32';
  ctx.fillRect(276, DOCK.topY - 20, 38, 20);
  ctx.fillStyle = '#93382a';
  ctx.fillRect(276, DOCK.topY - 24, 38, 6);
  ctx.strokeStyle = '#6e2a1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(295, DOCK.topY - 24, 9, Math.PI, 0);
  ctx.stroke();

  // Reeds at the dock edge.
  ctx.strokeStyle = pal.dark > 0.4 ? '#2c5240' : '#4a7d5a';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = 326 + i * 9;
    const h = 52 + ((i * 29) % 40);
    const sway = Math.sin(G.time * 1.1 + i * 1.3) * 5;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y + 22);
    ctx.quadraticCurveTo(x + sway * 0.4, SURFACE_Y - h * 0.5, x + sway, SURFACE_Y - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#6e4a2b';
      ctx.beginPath();
      ctx.ellipse(x + sway, SURFACE_Y - h - 7, 3.4, 10, sway * 0.02, 0, 7);
      ctx.fill();
    }
  }
}

function drawFisher(ctx, pal) {
  const bob = Math.sin(G.time * 1.6) * 1.6;
  const x = FISHER.x, feet = FISHER.feetY;
  const coat = pal.dark > 0.45 ? '#33506b' : '#3f6d8e';
  const coatDark = pal.dark > 0.45 ? '#27405a' : '#325a78';
  ctx.save();
  ctx.translate(x, feet + bob * 0.4);
  // Legs and boots.
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(-13, -46, 10, 42);
  ctx.fillRect(4, -46, 10, 42);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(-16, -7, 16, 7);
  ctx.fillRect(2, -7, 17, 7);
  // Coat with a warm scarf.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -44);
  ctx.quadraticCurveTo(-20, -88, -12, -104);
  ctx.lineTo(14, -104);
  ctx.quadraticCurveTo(21, -84, 18, -44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = coatDark;
  ctx.fillRect(-17, -52, 35, 7);
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.ellipse(1, -103, 13, 6.5, 0, 0, 7);
  ctx.fill();
  ctx.fillRect(7, -104, 8, 26);
  ctx.fillStyle = '#c94524';
  ctx.fillRect(7, -84, 8, 4);
  // Head, hat, beard.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(2, -118, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath(); ctx.arc(6, -110, 8, 0.2, 2.6); ctx.fill();
  ctx.fillStyle = '#5d7a43';
  ctx.beginPath(); ctx.ellipse(1, -128, 21, 5.5, -0.06, 0, 7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -128);
  ctx.quadraticCurveTo(-10, -144, 2, -145);
  ctx.quadraticCurveTo(15, -144, 14, -128);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.fillRect(-12, -132, 26, 4.5);
  // Arms reaching to the rod handle; the front arm pumps while reeling.
  const reelPump = G.phase === 'fighting' && G.reelHeld ? Math.sin(G.time * 11) * 4 : 0;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -96);
  ctx.quadraticCurveTo(24, -80, ROD_HANDLE.x - x - 6, ROD_HANDLE.y - feet + 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, -90);
  ctx.quadraticCurveTo(28, -72 + reelPump, ROD_HANDLE.x - x + 12, ROD_HANDLE.y - feet - 2 + reelPump);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ROD_HANDLE.x - x - 4, ROD_HANDLE.y - feet + 5, 5.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ROD_HANDLE.x - x + 13, ROD_HANDLE.y - feet - 2 + reelPump, 5.5, 0, 7); ctx.fill();
  ctx.restore();

  // Rim light from the lantern side.
  ctx.strokeStyle = `rgba(255,196,92,${0.35 * pal.glow})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 18, feet - 46);
  ctx.quadraticCurveTo(x - 21, feet - 88, x - 13, feet - 104);
  ctx.stroke();
}

function drawRodAndLine(ctx) {
  const tip = rodTip();
  const tension = G.fight ? G.fight.tension / 100 : 0;
  // Rod: butt below the hands, curving to the tip; bends under load.
  ctx.strokeStyle = '#6e4a2b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ROD_HANDLE.x - 26, ROD_HANDLE.y + 22);
  ctx.lineTo(ROD_HANDLE.x + 16, ROD_HANDLE.y - 8);
  ctx.stroke();
  ctx.strokeStyle = G.rodId === 'lantern' ? '#8a5a34' : '#7a5a38';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(ROD_HANDLE.x + 8, ROD_HANDLE.y - 4);
  ctx.quadraticCurveTo(
    ROD_HANDLE.x + 86, ROD_HANDLE.y - 74 + tension * 26,
    tip.x, tip.y,
  );
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#2e3a45';
  ctx.beginPath(); ctx.arc(ROD_HANDLE.x + 4, ROD_HANDLE.y + 9, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b8c7cf';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ROD_HANDLE.x + 4, ROD_HANDLE.y + 9, 5, 0, 7); ctx.stroke();
  if (G.rodId === 'lantern') {
    const halo = ctx.createRadialGradient(tip.x, tip.y, 2, tip.x, tip.y, 44);
    halo.addColorStop(0, 'rgba(255,214,120,0.75)');
    halo.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(tip.x, tip.y, 44, 0, 7); ctx.fill();
  }

  // Where does the line end?
  let end = null;
  let sag = 42;
  if (G.phase === 'casting' || G.phase === 'waiting') {
    end = { x: G.bobber.x, y: G.bobber.y - 8 };
    sag = G.phase === 'casting' ? 12 : 30;
  } else if (G.phase === 'fighting' && G.fight) {
    end = { x: fightFishX() - G.fight.species.len * 0.34, y: fightRenderY() - 4 };
    sag = lerp(52, 3, tension);
  } else if (G.phase === 'idle' || G.phase === 'charging') {
    const sway = Math.sin(G.time * 1.7) * 7;
    end = { x: tip.x + 16 + sway, y: tip.y + 108 };
    sag = 8;
  }
  if (end) {
    ctx.strokeStyle = tension > 0.78 ? 'rgba(255,150,120,0.95)' : 'rgba(240,248,250,0.85)';
    ctx.lineWidth = tension > 0.78 ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
    ctx.stroke();
    if (G.phase === 'idle' || G.phase === 'charging') {
      drawBobber(ctx, end.x, end.y + 8, 0, currentBait().id === 'glow');
    }
  }

  // Cast preview while charging: dotted arc and a target ring.
  if (G.phase === 'charging') {
    const rod = { cast: 560 + (G.power / 100) * 0 };
    void rod;
    const reach = 420 + (G.power / 100) * 700;
    const tx = clamp(reach + G.aim * 36, 390, 1190);
    for (let i = 1; i <= 14; i++) {
      const t = i / 15;
      const x = lerp(tip.x, tx, t);
      const y = lerp(tip.y, SURFACE_Y, t) - Math.sin(t * Math.PI) * (120 + G.power * 0.9);
      ctx.fillStyle = 'rgba(58,42,16,0.55)';
      ctx.beginPath(); ctx.arc(x, y + 1.5, 3.6, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.95)';
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,214,120,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(tx, SURFACE_Y + 4, 26 + Math.sin(G.time * 6) * 4, 7, 0, 0, 7);
    ctx.stroke();
  }
}

export function fightRenderY() {
  const f = G.fight;
  if (!f) return SURFACE_Y;
  if (f.jumpT > 0) {
    const p = 1 - f.jumpT / 0.62;
    return SURFACE_Y - Math.sin(p * Math.PI) * 78;
  }
  return f.y;
}

function drawFishLayer(ctx) {
  for (const f of G.fishes) {
    drawFish(ctx, f.species, f.x, f.y, f.species.len * f.scale, f.dir, f.wag,
      { time: G.time, alpha: 0.94 });
  }
  if (G.visitor) {
    const v = G.visitor;
    drawFish(ctx, v.species, v.x, v.y, v.species.len * v.scale, v.dir, v.wag,
      { time: G.time });
    if (G.biteState === 'nibble' || G.biteState === 'bite') {
      // The hook and bait right at its mouth.
      ctx.strokeStyle = 'rgba(240,248,250,0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(G.bobber.x, SURFACE_Y + 4);
      ctx.lineTo(v.x + v.dir * v.species.len * v.scale * 0.48, v.y - 2);
      ctx.stroke();
    }
  }
  if (G.phase === 'fighting' && G.fight) {
    const f = G.fight;
    const x = fightFishX();
    const y = fightRenderY();
    const tilt = f.jumpT > 0 ? -0.5 : (f.struggling ? Math.sin(G.time * 9) * 0.14 : 0.06);
    drawFish(ctx, f.species, x, y, f.species.len * 1.06, -1, f.wag,
      { time: G.time, tilt });
    if (f.struggling && f.jumpT <= 0) {
      ctx.strokeStyle = 'rgba(230,248,252,0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, SURFACE_Y + 4, f.species.len * 0.42, 8, 0, 0, 7);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx) {
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(225,246,250,${r.alpha.toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, 7);
    ctx.stroke();
  }
  for (const p of G.particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    if (p.type === 'bubble') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, p.size * 0.28, 0, 7); ctx.fill();
    } else if (p.type === 'spark') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 6);
      ctx.fillRect(-p.size, -p.size * 0.32, p.size * 2, p.size * 0.64);
      ctx.fillRect(-p.size * 0.32, -p.size, p.size * 0.64, p.size * 2);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx) {
  const pal = paletteAt(G.hour);
  drawSky(ctx, pal);
  drawWater(ctx, pal);
  drawFishLayer(ctx);
  drawDock(ctx, pal);
  drawFisher(ctx, pal);
  drawRodAndLine(ctx);

  if ((G.phase === 'waiting' || G.phase === 'casting') && G.bobber.visible) {
    drawBobber(ctx, G.bobber.x, G.bobber.y, G.bobber.dip, currentBait().id === 'glow');
    if (G.biteState === 'bite') {
      const pulse = 1 + Math.sin(G.time * 14) * 0.14;
      ctx.save();
      ctx.translate(G.bobber.x, SURFACE_Y - 52);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#e4572e';
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff7ea';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fff7ea';
      ctx.font = '900 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 1);
      ctx.restore();
    } else if (G.biteState === 'nibble') {
      ctx.fillStyle = 'rgba(255,247,234,0.92)';
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('…', G.bobber.x, SURFACE_Y - 34 + Math.sin(G.time * 5) * 2);
    }
  }

  drawParticles(ctx);

  // Fireflies once the lantern takes over from the sun.
  if (pal.glow > 0.45) {
    for (const fly of FIREFLIES) {
      const x = fly.x + Math.sin(G.time * 0.5 + fly.ph) * 26;
      const y = fly.y + Math.cos(G.time * 0.37 + fly.ph * 1.7) * 16;
      const a = (0.25 + 0.75 * Math.max(0, Math.sin(G.time * 1.3 + fly.ph * 3))) * pal.glow;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, 11);
      halo.addColorStop(0, `rgba(255,230,150,${a})`);
      halo.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill();
    }
  }

  // Gentle vignette to seat the scene.
  const vig = ctx.createRadialGradient(640, 350, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(6,14,24,0)');
  vig.addColorStop(1, 'rgba(6,14,24,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
