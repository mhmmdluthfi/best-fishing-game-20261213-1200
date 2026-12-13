// scene.js — the painted bay: sky, sun, clouds, hills, pier, water and
// the underwater world beneath it. Everything is vector-painted each frame
// from the seeded decor, so dawn melts into dusk as the clock runs.

import { W, H, WATER_Y, PIER_END, DECK_Y, skyAt, sunAt, lerp, clamp } from './config.js';
import { drawFish } from './fish-draw.js';
import { SPECIES } from './species.js';

/** Seeded set dressing, dealt once per day. */
export function makeDecor(rng) {
  const clouds = Array.from({ length: 9 }, (_, i) => ({
    x: rng.float(-100, W), y: rng.float(36, 210), s: rng.float(0.55, 1.5),
    speed: rng.float(4, 11), puffs: Array.from({ length: 5 }, () => ({
      dx: rng.float(-70, 70), dy: rng.float(-14, 14), r: rng.float(22, 46),
    })), layer: i % 2,
  }));
  const birds = Array.from({ length: 7 }, () => ({
    x: rng.float(0, W), y: rng.float(70, 240), speed: rng.float(18, 34),
    phase: rng.float(0, 6.28), s: rng.float(0.7, 1.25),
  }));
  const plants = Array.from({ length: 46 }, () => ({
    x: rng.float(24, W - 20), h: rng.float(46, 150), sway: rng.float(0, 6.28),
    hue: rng.pick(['#2e7d5b', '#3f9e6e', '#256b4e', '#57b47e']), blades: rng.int(3, 6),
  }));
  const rocks = Array.from({ length: 16 }, () => ({
    x: rng.float(10, W - 10), w: rng.float(40, 130), h: rng.float(16, 44),
    tone: rng.pick(['#5d7268', '#4c6359', '#6d8478']),
  }));
  const sparkles = Array.from({ length: 90 }, () => ({
    x: rng.float(0, W), y: rng.float(WATER_Y + 8, WATER_Y + 120),
    phase: rng.float(0, 6.28), r: rng.float(1.2, 3.2),
  }));
  const motes = Array.from({ length: 70 }, () => ({
    x: rng.float(0, W), y: rng.float(WATER_Y + 20, H - 30),
    phase: rng.float(0, 6.28), r: rng.float(1, 2.6),
  }));
  const ambientFish = Array.from({ length: 9 }, (_, i) => ({
    species: SPECIES[i % 6], x: rng.float(80, W - 80), y: rng.float(WATER_Y + 70, H - 90),
    dir: rng.sign(), speed: rng.float(16, 42), phase: rng.float(0, 6.28),
    scale: rng.float(0.55, 0.95),
  }));
  const stars = Array.from({ length: 60 }, () => ({
    x: rng.float(0, W), y: rng.float(10, 300), r: rng.float(0.8, 2), phase: rng.float(0, 6.28),
  }));
  return { clouds, birds, plants, rocks, sparkles, motes, ambientFish, stars };
}

export function drawSky(ctx, hour, time, decor) {
  const sky = skyAt(hour);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.72, sky.horizon);
  grad.addColorStop(1, sky.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars fade in as dusk falls.
  const dusk = clamp((hour - 18.1) / 1.2, 0, 1);
  if (dusk > 0) {
    ctx.save();
    for (const s of decor.stars) {
      ctx.globalAlpha = dusk * (0.45 + 0.55 * Math.abs(Math.sin(time * 1.4 + s.phase)));
      ctx.fillStyle = '#fffbe8';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }

  drawSun(ctx, hour, sky);
  drawRainbow(ctx, hour, time);
  drawClouds(ctx, time, decor, hour);
  drawHills(ctx, hour);
  drawBirds(ctx, time, decor);
  drawLighthouse(ctx, hour, time);
  drawRain(ctx, hour, time);
}

/** Afternoon weather: a brief shower, then a rainbow while it clears. */
export function weatherAt(hour) {
  if (hour >= 14.4 && hour < 15.15) return 'rain';
  if (hour >= 15.15 && hour < 16.1) return 'rainbow';
  return null;
}

function drawRainbow(ctx, hour, time) {
  if (weatherAt(hour) !== 'rainbow') return;
  // Fade in as the shower clears, out as the light moves on.
  const fade = clamp(Math.min((hour - 15.15) / 0.18, (16.1 - hour) / 0.3), 0, 1);
  const cx = 905, cy = WATER_Y + 26;
  const bands = ['#ef6f5c', '#f2a65a', '#f6d73c', '#57b47e', '#2f9db4', '#7a6fc9'];
  ctx.save();
  ctx.lineCap = 'round';
  bands.forEach((color, i) => {
    ctx.globalAlpha = 0.34 * fade;
    ctx.strokeStyle = color;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, 352 - i * 13, Math.PI * 1.02, Math.PI * 1.98);
    ctx.stroke();
  });
  // Golden-hour glints hanging in the cleared air.
  ctx.globalAlpha = 1;
  for (let i = 0; i < 26; i++) {
    const gx = 480 + ((i * 197) % 760);
    const gy = 120 + ((i * 89) % 280);
    const tw = Math.abs(Math.sin(time * 2.2 + i * 1.7));
    if (tw < 0.55) continue;
    const r = 3 + tw * 6;
    ctx.globalAlpha = fade * (tw - 0.4);
    ctx.strokeStyle = '#ffe98a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx - r, gy); ctx.lineTo(gx + r, gy);
    ctx.moveTo(gx, gy - r); ctx.lineTo(gx, gy + r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRain(ctx, hour, time) {
  if (weatherAt(hour) !== 'rain') return;
  const fade = clamp(Math.min((hour - 14.4) / 0.12, (15.15 - hour) / 0.12), 0, 1);
  ctx.save();
  // Grey veil over the bay while the shower passes.
  ctx.globalAlpha = 0.16 * fade;
  ctx.fillStyle = '#5d7a8c';
  ctx.fillRect(0, 0, W, WATER_Y + 30);
  ctx.strokeStyle = 'rgba(220,240,250,0.75)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.globalAlpha = fade;
  // Deterministic streaks: position is a pure function of index and time.
  for (let i = 0; i < 110; i++) {
    const speed = 620 + (i % 5) * 90;
    const x = ((i * 173) % (W + 160)) - 80 + Math.sin(i * 7.3) * 20;
    const y = ((i * 269 + time * speed) % (WATER_Y + 60)) - 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 26);
    ctx.stroke();
  }
  // Pockmark ripples where drops strike the surface.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 22; i++) {
    const x = (i * 211 + Math.floor(time * 3 + i) * 67) % W;
    const p = (time * 1.6 + i * 0.37) % 1;
    ctx.globalAlpha = fade * (1 - p) * 0.8;
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y + 6 + (i % 4) * 9, 4 + p * 15, 1.6 + p * 4, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSun(ctx, hour, sky) {
  const sun = sunAt(hour);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 230);
  glow.addColorStop(0, 'rgba(255,240,190,0.85)');
  glow.addColorStop(0.35, 'rgba(255,214,120,0.35)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 240, sun.y - 240, 480, 480);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 42, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,240,0.85)';
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, 6.283); ctx.fill();
}

function drawClouds(ctx, time, decor, hour) {
  const warm = clamp(1 - Math.abs(hour - 12.5) / 7, 0.25, 1);
  for (const c of decor.clouds) {
    const x = ((c.x + time * c.speed) % (W + 320)) - 160;
    ctx.save();
    ctx.translate(x, c.y);
    ctx.scale(c.s, c.s * 0.62);
    ctx.globalAlpha = c.layer ? 0.92 : 0.65;
    ctx.fillStyle = warm > 0.7 ? '#ffffff' : '#ffe4cf';
    for (const p of c.puffs) {
      ctx.beginPath(); ctx.arc(p.dx, p.dy, p.r, 0, 6.283); ctx.fill();
    }
    ctx.fillStyle = 'rgba(180,205,230,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 20, 88, 20, 0, 0, 6.283); ctx.fill();
    ctx.restore();
  }
}

function hillPath(ctx, baseY, amp, seedOff) {
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY
      - Math.sin((x + seedOff) * 0.0038) * amp
      - Math.sin((x + seedOff) * 0.011) * amp * 0.32;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y + 2);
  ctx.closePath();
}

function drawHills(ctx, hour) {
  const dusk = clamp((hour - 17.5) / 2, 0, 1);
  ctx.fillStyle = dusk > 0.4 ? '#5d6f96' : '#8fb8a8';
  ctx.globalAlpha = 0.75;
  hillPath(ctx, 392, 62, 400); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = dusk > 0.4 ? '#46587c' : '#5d9377';
  hillPath(ctx, 424, 44, 1150); ctx.fill();
  // Pine silhouettes on the near ridge, right side.
  ctx.fillStyle = dusk > 0.4 ? '#33456b' : '#3d7050';
  for (let i = 0; i < 26; i++) {
    const x = 880 + i * 16 + Math.sin(i * 37.7) * 6;
    const baseY = 424 - Math.sin((x + 1150) * 0.0038) * 44 - Math.sin((x + 1150) * 0.011) * 14;
    const h = 20 + ((i * 53) % 17);
    ctx.beginPath();
    ctx.moveTo(x - 7, baseY); ctx.lineTo(x, baseY - h); ctx.lineTo(x + 7, baseY);
    ctx.closePath(); ctx.fill();
  }
}

function drawLighthouse(ctx, hour, time) {
  const x = 1196, baseY = 430;
  ctx.save();
  // Rocky point.
  ctx.fillStyle = '#5d6e66';
  ctx.beginPath();
  ctx.moveTo(x - 64, baseY + 8);
  ctx.quadraticCurveTo(x - 30, baseY - 26, x + 4, baseY - 20);
  ctx.quadraticCurveTo(x + 44, baseY - 14, x + 70, baseY + 8);
  ctx.closePath(); ctx.fill();
  // Tower with coral bands.
  const topY = baseY - 118;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#ef6f5c' : '#fff7e6';
    const y0 = topY + i * 26, y1 = y0 + 26;
    const w0 = 15 - i * -1.2, w1 = w0 + 1.2;
    ctx.beginPath();
    ctx.moveTo(x - w0, y0); ctx.lineTo(x + w0, y0);
    ctx.lineTo(x + w1, y1); ctx.lineTo(x - w1, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#17303d';
  ctx.fillRect(x - 17, topY - 8, 34, 9);
  ctx.beginPath();
  ctx.moveTo(x - 14, topY - 8); ctx.lineTo(x, topY - 30); ctx.lineTo(x + 14, topY - 8);
  ctx.closePath(); ctx.fill();
  const lampOn = hour > 17.6 || hour < 7;
  ctx.fillStyle = lampOn ? '#ffe98a' : '#cfe8f2';
  ctx.fillRect(x - 9, topY - 4, 18, 14);
  if (lampOn) {
    const sweep = Math.sin(time * 0.7) * 0.5 - 0.25;
    const grad = ctx.createLinearGradient(x, topY, x - 340, topY + sweep * 300);
    grad.addColorStop(0, 'rgba(255,233,138,0.4)');
    grad.addColorStop(1, 'rgba(255,233,138,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 8, topY + 2);
    ctx.lineTo(x - 360, topY + sweep * 320 - 44);
    ctx.lineTo(x - 360, topY + sweep * 320 + 44);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawBirds(ctx, time, decor) {
  ctx.save();
  ctx.strokeStyle = 'rgba(23,48,61,0.72)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const b of decor.birds) {
    const x = ((b.x + time * b.speed) % (W + 160)) - 80;
    const y = b.y + Math.sin(time * 0.9 + b.phase) * 9;
    const flap = Math.sin(time * 7 + b.phase) * 6 * b.s;
    ctx.beginPath();
    ctx.moveTo(x - 13 * b.s, y + flap);
    ctx.quadraticCurveTo(x - 5 * b.s, y - 4 * b.s, x, y);
    ctx.quadraticCurveTo(x + 5 * b.s, y - 4 * b.s, x + 13 * b.s, y + flap);
    ctx.stroke();
  }
  ctx.restore();
}

/** Water body, surface waves, sun glitter and the underwater world. */
export function drawWater(ctx, hour, time, decor, dt) {
  const sky = skyAt(hour);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, sky.waterTop);
  grad.addColorStop(0.45, sky.waterDeep);
  grad.addColorStop(1, '#0a3448');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // God-rays slanting from the surface.
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#eafcff';
  for (let i = 0; i < 6; i++) {
    const x = 140 + i * 190 + Math.sin(time * 0.24 + i * 1.7) * 26;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 66, WATER_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  drawSeabed(ctx, decor);
  drawPlants(ctx, time, decor);
  drawAmbientFish(ctx, time, decor, dt);
  drawMotes(ctx, time, decor);
  drawSurface(ctx, hour, time, decor);
}

function drawSeabed(ctx, decor) {
  const grad = ctx.createLinearGradient(0, H - 74, 0, H);
  grad.addColorStop(0, '#c9b183');
  grad.addColorStop(1, '#8a744e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, H - 40 - Math.sin(x * 0.008 + 2) * 14 - Math.sin(x * 0.023) * 6);
  }
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  for (const r of decor.rocks) {
    ctx.fillStyle = r.tone;
    ctx.beginPath();
    ctx.ellipse(r.x, H - 34, r.w / 2, r.h / 2, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(r.x - r.w * 0.14, H - 34 - r.h * 0.28, r.w * 0.24, r.h * 0.2, -0.3, 0, 6.283);
    ctx.fill();
  }
  // Shells and a starfish or two on the sand.
  ctx.fillStyle = '#f2c9a0';
  for (const [x, y] of [[210, 694], [640, 702], [1020, 690]]) {
    ctx.beginPath(); ctx.ellipse(x, y, 11, 6, 0.4, 0, 6.283); ctx.fill();
  }
  drawStarfish(ctx, 470, 700, 15);
  drawStarfish(ctx, 1140, 704, 12);
}

function drawStarfish(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(0.5);
  ctx.fillStyle = '#ef8f5c';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd9b0';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, 6.283); ctx.fill();
  ctx.restore();
}

function drawPlants(ctx, time, decor) {
  for (const p of decor.plants) {
    ctx.save();
    ctx.strokeStyle = p.hue;
    ctx.lineCap = 'round';
    for (let b = 0; b < p.blades; b++) {
      const off = (b - p.blades / 2) * 7;
      const sway = Math.sin(time * 1.1 + p.sway + b * 0.7) * 12;
      ctx.lineWidth = 4.5 - b * 0.4;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(p.x + off, H - 30);
      ctx.quadraticCurveTo(
        p.x + off + sway * 0.4, H - 30 - p.h * 0.55,
        p.x + off + sway, H - 30 - p.h);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Coral fans on the right reef.
  for (const [x, s, color] of [[1085, 1, '#ef6f5c'], [1150, 0.7, '#f2a65a'], [1015, 0.55, '#c96f9e']]) {
    ctx.save();
    ctx.translate(x, H - 36);
    ctx.scale(s, s);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const [dx, dy] of [[-26, -46], [-10, -62], [8, -58], [24, -40], [0, -74]]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dx * 0.4, dy * 0.6, dx, dy);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(dx, dy, 6, 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }
}

function drawAmbientFish(ctx, time, decor, dt) {
  for (const f of decor.ambientFish) {
    if (dt > 0) {
      f.x += f.dir * f.speed * dt;
      if (f.x > W + 90) { f.x = -90; }
      if (f.x < -90) { f.x = W + 90; }
    }
    const y = f.y + Math.sin(time * 1.3 + f.phase) * 10;
    drawFish(ctx, f.species, {
      x: f.x, y, len: f.species.len * f.scale,
      flip: f.dir < 0, swim: time * 6 + f.phase, alpha: 0.82,
    });
  }
}

function drawMotes(ctx, time, decor) {
  ctx.save();
  ctx.fillStyle = 'rgba(234,252,255,0.5)';
  for (const m of decor.motes) {
    const y = m.y + Math.sin(time * 0.5 + m.phase) * 8;
    const x = m.x + Math.cos(time * 0.35 + m.phase) * 10;
    ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(time + m.phase));
    ctx.beginPath(); ctx.arc(x, y, m.r, 0, 6.283); ctx.fill();
  }
  ctx.restore();
}

function drawSurface(ctx, hour, time, decor) {
  const sun = sunAt(hour);
  // Sun glitter path.
  ctx.save();
  for (const s of decor.sparkles) {
    const near = clamp(1 - Math.abs(s.x - sun.x) / 430, 0, 1);
    const tw = Math.abs(Math.sin(time * 2.4 + s.phase));
    ctx.globalAlpha = (0.16 + near * 0.75) * tw;
    ctx.fillStyle = near > 0.45 ? '#ffe98a' : '#eafcff';
    ctx.beginPath();
    ctx.ellipse(s.x + Math.sin(time + s.phase) * 6, s.y, s.r * (2.6 + near * 3), s.r * 0.55, 0, 0, 6.283);
    ctx.fill();
  }
  ctx.restore();

  // Layered wave crests.
  for (let layer = 0; layer < 3; layer++) {
    ctx.save();
    ctx.strokeStyle = layer === 0 ? 'rgba(255,255,255,0.95)' : `rgba(234,252,255,${0.5 - layer * 0.14})`;
    ctx.lineWidth = layer === 0 ? 3.4 : 2.2;
    ctx.beginPath();
    const baseY = WATER_Y + layer * 13;
    for (let x = 0; x <= W; x += 16) {
      const y = baseY
        + Math.sin(x * 0.021 + time * (1.7 + layer * 0.5)) * 3.4
        + Math.sin(x * 0.007 - time * 1.1) * 2.4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

/** The wooden pier: planks, posts, rope rail, crates, bucket and lantern. */
export function drawPier(ctx, time, hour) {
  ctx.save();
  // Posts going down into the water (drawn over the water body).
  for (const px of [36, 150, 264, 378, 438]) {
    const grad = ctx.createLinearGradient(px, DECK_Y, px + 22, DECK_Y);
    grad.addColorStop(0, '#7a4e28'); grad.addColorStop(0.5, '#96683a'); grad.addColorStop(1, '#5d3a1a');
    ctx.fillStyle = grad;
    ctx.fillRect(px, DECK_Y + 8, 22, 190);
    ctx.fillStyle = 'rgba(20,80,95,0.35)';
    ctx.fillRect(px, WATER_Y + 6, 22, 192 - (WATER_Y - DECK_Y));
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px + 11, WATER_Y + 4 + Math.sin(time * 2 + px) * 1.6, 26, 6, 0, 0, 6.283);
    ctx.stroke();
  }
  // Cross braces.
  ctx.strokeStyle = 'rgba(93,58,26,0.8)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(58, DECK_Y + 60); ctx.lineTo(150, DECK_Y + 130);
  ctx.moveTo(286, DECK_Y + 60); ctx.lineTo(378, DECK_Y + 130);
  ctx.stroke();

  // Deck planks with grain and nail heads.
  for (let i = 0; i < 12; i++) {
    const x = i * 38;
    ctx.fillStyle = i % 2 ? '#a06a38' : '#b07a45';
    ctx.fillRect(x, DECK_Y, 36, 20);
    ctx.strokeStyle = 'rgba(80,48,20,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 4, DECK_Y + 7 + (i % 3) * 3);
    ctx.quadraticCurveTo(x + 18, DECK_Y + 5 + (i % 3) * 3, x + 32, DECK_Y + 8 + (i % 3) * 3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(60,38,18,0.8)';
    ctx.beginPath(); ctx.arc(x + 6, DECK_Y + 15, 1.8, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 30, DECK_Y + 15, 1.8, 0, 6.283); ctx.fill();
  }
  ctx.fillStyle = '#7a4e28';
  ctx.fillRect(0, DECK_Y + 20, PIER_END, 10);
  ctx.fillStyle = 'rgba(255,240,200,0.35)';
  ctx.fillRect(0, DECK_Y, PIER_END, 3);

  drawPierProps(ctx, time, hour);
  ctx.restore();
}

function drawPierProps(ctx, time, hour) {
  // Tackle crate with a spare rod leaning on it.
  ctx.save();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(58, DECK_Y - 46, 74, 46);
  ctx.fillStyle = '#a06a38';
  ctx.fillRect(58, DECK_Y - 46, 74, 12);
  ctx.strokeStyle = 'rgba(80,48,20,0.6)'; ctx.lineWidth = 2.4;
  ctx.strokeRect(58, DECK_Y - 46, 74, 46);
  ctx.beginPath();
  ctx.moveTo(58, DECK_Y - 46); ctx.lineTo(132, DECK_Y);
  ctx.moveTo(132, DECK_Y - 46); ctx.lineTo(58, DECK_Y);
  ctx.stroke();
  ctx.fillStyle = '#ef6f5c';
  ctx.beginPath(); ctx.arc(95, DECK_Y - 52, 10, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath(); ctx.arc(95, DECK_Y - 56, 10, Math.PI, 0); ctx.fill();
  ctx.restore();

  // Bucket with the day's keepers (tails flicking).
  ctx.save();
  ctx.translate(196, DECK_Y);
  ctx.fillStyle = '#c9563c';
  ctx.beginPath();
  ctx.moveTo(-24, -34); ctx.lineTo(24, -34); ctx.lineTo(18, 0); ctx.lineTo(-18, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8432c';
  ctx.fillRect(-25, -38, 50, 8);
  ctx.strokeStyle = '#7a3220'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -36, 22, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  const flick = Math.sin(time * 5.2) * 0.35;
  ctx.save();
  ctx.translate(6, -36); ctx.rotate(-0.7 + flick);
  ctx.fillStyle = '#8fae7c';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-16, -14); ctx.lineTo(-13, 2); ctx.lineTo(-17, 14);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();

  // Lantern post at the pier end — lit at dawn and dusk.
  const lx = 434;
  ctx.save();
  ctx.fillStyle = '#65401f';
  ctx.fillRect(lx - 4, DECK_Y - 96, 8, 96);
  ctx.fillRect(lx - 16, DECK_Y - 104, 32, 8);
  const lit = hour < 7.6 || hour > 17.4;
  if (lit) {
    const glow = ctx.createRadialGradient(lx, DECK_Y - 82, 4, lx, DECK_Y - 82, 92);
    glow.addColorStop(0, 'rgba(255,214,110,0.75)');
    glow.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 96, DECK_Y - 178, 192, 192);
  }
  ctx.fillStyle = '#17303d';
  ctx.fillRect(lx - 13, DECK_Y - 96, 26, 30);
  ctx.fillStyle = lit ? '#ffe98a' : '#cfe8f2';
  ctx.fillRect(lx - 9, DECK_Y - 92, 18, 22);
  ctx.fillStyle = '#17303d';
  ctx.beginPath();
  ctx.moveTo(lx - 16, DECK_Y - 96); ctx.lineTo(lx, DECK_Y - 112); ctx.lineTo(lx + 16, DECK_Y - 96);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Coiled rope and a gull keeping watch.
  ctx.save();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(286, DECK_Y - 4 - i * 4, 24 - i * 4, 7 - i, 0, 0, 6.283);
    ctx.stroke();
  }
  drawGull(ctx, 120, DECK_Y - 52, time);
  ctx.restore();
}

export function drawGull(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2.1) * 1.2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(0, 0, 19, 11, -0.15, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#d8e4ea';
  ctx.beginPath(); ctx.ellipse(-3, -2, 14, 7, -0.3, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(15, -9, 8, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#f2a65a';
  ctx.beginPath();
  ctx.moveTo(21, -10); ctx.lineTo(33, -7); ctx.lineTo(21, -5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#17303d';
  ctx.beginPath(); ctx.arc(17, -11, 1.9, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#f2a65a'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-2, 10); ctx.lineTo(-2, 17);
  ctx.moveTo(6, 10); ctx.lineTo(6, 17);
  ctx.stroke();
  ctx.restore();
}

export { lerp };
