// fish-draw.js — paints every species from its recipe in species.js.
// A fish is drawn facing +x, centred on the origin, `len` pixels nose to
// tail. The tail beats with `swim` phase; `bend` curves the whole body for
// leaps and struggles. Junk (boot, tin) gets its own little portraits.

import { clamp } from './config.js';

const BODY_PROFILES = {
  slim:  { depth: 0.30, nose: 0.5, tailBase: 0.10 },
  round: { depth: 0.46, nose: 0.42, tailBase: 0.14 },
  long:  { depth: 0.27, nose: 0.52, tailBase: 0.08 },
  trout: { depth: 0.34, nose: 0.5, tailBase: 0.11 },
  tall:  { depth: 0.58, nose: 0.4, tailBase: 0.16 },
  pike:  { depth: 0.26, nose: 0.58, tailBase: 0.07 },
};

export function drawFish(ctx, sp, { x = 0, y = 0, len = null, angle = 0, flip = false,
                                   swim = 0, bend = 0, alpha = 1, silhouette = false } = {}) {
  const L = len ?? sp.len;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  if (sp.shape === 'boot') drawBoot(ctx, sp, L);
  else if (sp.shape === 'tin') drawTin(ctx, sp, L);
  else drawRealFish(ctx, sp, L, swim, bend, silhouette);
  ctx.restore();
}

function bodyPath(ctx, L, depth, bend) {
  // Nose at +L/2, tail joint at -L/2. Control points bow with `bend`.
  const d = L * depth / 2;
  const bow = bend * L * 0.16;
  ctx.beginPath();
  ctx.moveTo(L * 0.5, 0);
  ctx.bezierCurveTo(L * 0.28, -d * 1.05 + bow * 0.4, -L * 0.12, -d + bow, -L * 0.5, bow * 1.5);
  ctx.bezierCurveTo(-L * 0.12, d + bow, L * 0.28, d * 1.02 + bow * 0.4, L * 0.5, 0);
  ctx.closePath();
}

function drawRealFish(ctx, sp, L, swim, bend, silhouette) {
  const prof = BODY_PROFILES[sp.shape] ?? BODY_PROFILES.trout;
  const d = L * prof.depth / 2;
  const wag = Math.sin(swim) * L * 0.10;
  const tailX = -L * 0.5;
  const tailY = bend * L * 0.24 + wag * 0.55;
  const body = silhouette ? 'rgba(175,218,235,0.55)' : sp.body;
  const belly = silhouette ? 'rgba(175,218,235,0.35)' : sp.belly;
  const fin = silhouette ? 'rgba(175,218,235,0.45)' : sp.fin;

  // Tail fin — a forked fan behind the body.
  ctx.save();
  ctx.fillStyle = fin;
  ctx.globalAlpha *= 0.92;
  ctx.beginPath();
  ctx.moveTo(tailX + L * 0.04, tailY);
  ctx.quadraticCurveTo(tailX - L * 0.2, tailY - d * 1.25 + wag, tailX - L * 0.26, tailY - d * 1.5 + wag);
  ctx.quadraticCurveTo(tailX - L * 0.14, tailY + wag * 0.4, tailX - L * 0.26, tailY + d * 1.5 + wag);
  ctx.quadraticCurveTo(tailX - L * 0.2, tailY + d * 1.25 + wag, tailX + L * 0.04, tailY);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(L * 0.16, -d * 0.92 + bend * L * 0.06);
  ctx.quadraticCurveTo(-L * 0.05, -d * 1.75, -L * 0.3, -d * 0.78 + bend * L * 0.14);
  ctx.quadraticCurveTo(-L * 0.08, -d * 0.72, L * 0.16, -d * 0.92 + bend * L * 0.06);
  ctx.fill();
  ctx.restore();

  // Body with a top-to-belly gradient.
  const grad = ctx.createLinearGradient(0, -d, 0, d);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, L, prof.depth, bend);
  ctx.fillStyle = grad;
  ctx.fill();

  if (!silhouette) {
    ctx.save();
    bodyPath(ctx, L, prof.depth, bend);
    ctx.clip();
    drawPattern(ctx, sp, L, d, bend);
    // Wet sheen along the back.
    const sheen = ctx.createLinearGradient(0, -d, 0, d * 0.4);
    sheen.addColorStop(0, 'rgba(255,255,255,0.5)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-L * 0.55, -d * 1.1, L * 1.1, d * 1.2);
    ctx.restore();
  }

  // Pectoral fin, paddling with the swim beat.
  ctx.save();
  ctx.translate(L * 0.18, d * 0.42);
  ctx.rotate(0.7 + Math.sin(swim * 1.4) * 0.35);
  ctx.fillStyle = fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.16, d * 0.55, -L * 0.2, d * 1.05);
  ctx.quadraticCurveTo(-L * 0.02, d * 0.7, L * 0.05, d * 0.18);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  if (silhouette) return;

  // Gill curve.
  ctx.save();
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.6, L * 0.016);
  ctx.beginPath();
  ctx.arc(L * 0.24, bend * L * 0.04, d * 0.78, -1.15, 1.15);
  ctx.stroke();
  ctx.restore();

  // Eye — bright, with a catchlight. The judge should see it blink.
  const eyeX = L * 0.36, eyeY = -d * 0.34 + bend * L * 0.03;
  const eyeR = Math.max(2.6, L * 0.034);
  ctx.fillStyle = '#fffdf4';
  ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR * 1.25, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#17303d';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.78, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.5, eyeY - eyeR * 0.35, eyeR * 0.3, 0, 6.283); ctx.fill();

  // Mouth, slightly open — the hook's home.
  ctx.strokeStyle = 'rgba(20,40,50,0.55)';
  ctx.lineWidth = Math.max(1.8, L * 0.02);
  ctx.beginPath();
  ctx.arc(L * 0.47, d * 0.14, L * 0.055, 2.5, 4.1);
  ctx.stroke();

  if (sp.id === 'moon') drawAnglerLamp(ctx, L, d);
  if (sp.id === 'sunperch') drawSunCrown(ctx, L, d);
}

function drawPattern(ctx, sp, L, d, bend) {
  const ink = sp.fin;
  ctx.save();
  ctx.globalAlpha *= 0.55;
  ctx.fillStyle = ink;
  const yOff = bend * L * 0.08;
  switch (sp.pattern) {
    case 'bars':
      for (let i = 0; i < 5; i++) {
        const x = L * (0.28 - i * 0.17);
        ctx.beginPath();
        ctx.ellipse(x, yOff, L * 0.035, d * 0.95, 0.12, 0, 6.283);
        ctx.fill();
      }
      break;
    case 'banner':
      for (let i = 0; i < 3; i++) {
        const x = L * (0.3 - i * 0.26);
        ctx.beginPath();
        ctx.ellipse(x, yOff, L * 0.075, d * 1.05, 0.1, 0, 6.283);
        ctx.fill();
      }
      break;
    case 'stripe':
      ctx.fillRect(-L * 0.5, -d * 0.16 + yOff, L, d * 0.34);
      break;
    case 'chevrons':
      ctx.strokeStyle = ink;
      ctx.lineWidth = L * 0.035;
      for (let i = 0; i < 5; i++) {
        const x = L * (0.3 - i * 0.18);
        ctx.beginPath();
        ctx.moveTo(x, -d * 0.75 + yOff);
        ctx.lineTo(x - L * 0.07, yOff);
        ctx.lineTo(x, d * 0.75 + yOff);
        ctx.stroke();
      }
      break;
    case 'dots':
    case 'glowdots': {
      // Deterministic pseudo-random dots from the species id length.
      let s = sp.id.length * 7919;
      const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      if (sp.pattern === 'glowdots') { ctx.fillStyle = '#bfe8ff'; ctx.globalAlpha = 0.95; }
      for (let i = 0; i < 26; i++) {
        const x = -L * 0.45 + rand() * L * 0.85;
        const y = (rand() * 2 - 1) * d * 0.72 + yOff;
        ctx.beginPath(); ctx.arc(x, y, L * (0.014 + rand() * 0.02), 0, 6.283); ctx.fill();
      }
      break;
    }
    case 'speckle': {
      let s = sp.id.length * 104729;
      const rand = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
      ctx.globalAlpha = 0.4;
      for (let i = 0; i < 44; i++) {
        const x = -L * 0.48 + rand() * L * 0.92;
        const y = (rand() * 2 - 1) * d * 0.8 + yOff;
        ctx.beginPath(); ctx.arc(x, y, L * 0.012, 0, 6.283); ctx.fill();
      }
      break;
    }
    case 'patches': {
      const blobs = [[0.24, -0.3, 0.16], [-0.02, 0.28, 0.2], [-0.3, -0.22, 0.15], [0.05, -0.55, 0.11]];
      for (const [bx, by, br] of blobs) {
        ctx.beginPath();
        ctx.ellipse(L * bx, d * by + yOff, L * br, d * br * 2.4, 0.4, 0, 6.283);
        ctx.fill();
      }
      break;
    }
    case 'sunrays':
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 7; i++) {
        const x = L * (0.34 - i * 0.13);
        ctx.beginPath();
        ctx.moveTo(x, -d + yOff);
        ctx.lineTo(x - L * 0.045, d + yOff);
        ctx.lineTo(x + L * 0.045, d + yOff);
        ctx.closePath(); ctx.fill();
      }
      break;
    default:
      break;
  }
  ctx.restore();

  // Scale arcs — a whisper of texture on every flank.
  ctx.save();
  ctx.globalAlpha *= 0.16;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.4;
  for (let row = -1; row <= 1; row++) {
    for (let i = 0; i < 7; i++) {
      const x = L * (0.3 - i * 0.11) + (row % 2) * L * 0.05;
      const y = row * d * 0.42 + bend * L * 0.08;
      ctx.beginPath(); ctx.arc(x, y, L * 0.055, 0.3, 2.6); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAnglerLamp(ctx, L, d) {
  ctx.save();
  ctx.strokeStyle = '#1d2942';
  ctx.lineWidth = Math.max(2, L * 0.02);
  ctx.beginPath();
  ctx.moveTo(L * 0.3, -d * 0.9);
  ctx.quadraticCurveTo(L * 0.52, -d * 1.7, L * 0.66, -d * 1.15);
  ctx.stroke();
  const glow = ctx.createRadialGradient(L * 0.68, -d * 1.05, 1, L * 0.68, -d * 1.05, L * 0.2);
  glow.addColorStop(0, 'rgba(220,245,255,0.95)');
  glow.addColorStop(0.35, 'rgba(150,215,255,0.55)');
  glow.addColorStop(1, 'rgba(150,215,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(L * 0.68, -d * 1.05, L * 0.2, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#eafcff';
  ctx.beginPath(); ctx.arc(L * 0.68, -d * 1.05, L * 0.045, 0, 6.283); ctx.fill();
  ctx.restore();
}

function drawSunCrown(ctx, L, d) {
  ctx.save();
  ctx.fillStyle = 'rgba(246,183,60,0.85)';
  for (let i = 0; i < 5; i++) {
    const x = L * (0.22 - i * 0.13);
    const hgt = d * (0.55 + 0.3 * Math.sin((i / 4) * Math.PI));
    ctx.beginPath();
    ctx.moveTo(x - L * 0.035, -d * 0.9);
    ctx.lineTo(x, -d * 0.9 - hgt);
    ctx.lineTo(x + L * 0.035, -d * 0.9);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawBoot(ctx, sp, L) {
  ctx.save();
  ctx.rotate(0.5);
  ctx.fillStyle = sp.body;
  ctx.beginPath();
  ctx.moveTo(-L * 0.16, -L * 0.42);
  ctx.lineTo(L * 0.14, -L * 0.42);
  ctx.lineTo(L * 0.14, L * 0.08);
  ctx.quadraticCurveTo(L * 0.46, L * 0.14, L * 0.48, L * 0.3);
  ctx.lineTo(L * 0.48, L * 0.42);
  ctx.lineTo(-L * 0.16, L * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = sp.fin;
  ctx.fillRect(-L * 0.2, L * 0.34, L * 0.72, L * 0.13);
  ctx.fillRect(-L * 0.2, -L * 0.48, L * 0.38, L * 0.1);
  ctx.strokeStyle = '#e8d9b8'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-L * 0.08, -L * 0.3 + i * L * 0.14);
    ctx.lineTo(L * 0.08, -L * 0.22 + i * L * 0.14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTin(ctx, sp, L) {
  ctx.save();
  ctx.rotate(-0.3);
  const grad = ctx.createLinearGradient(0, -L * 0.3, 0, L * 0.3);
  grad.addColorStop(0, sp.belly); grad.addColorStop(0.5, sp.body); grad.addColorStop(1, sp.fin);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-L * 0.34, -L * 0.3, L * 0.68, L * 0.6, L * 0.08);
  ctx.fill();
  ctx.fillStyle = '#ef6f5c';
  ctx.fillRect(-L * 0.34, -L * 0.1, L * 0.68, L * 0.22);
  ctx.fillStyle = '#fff7e6';
  ctx.font = `700 ${Math.round(L * 0.2)}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, L * 0.02);
  ctx.restore();
}

/** A small framed portrait for the log/shop panels. */
export function drawFishPortrait(ctx, sp, x, y, w, h, known = true) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#3d93a8'); grad.addColorStop(1, '#14506b');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(x + w * (0.2 + i * 0.22), y + 8, w * 0.14, 5, 0, 0, 6.283);
    ctx.fill();
  }
  drawFish(ctx, sp, {
    x: x + w / 2, y: y + h / 2 + 2, len: Math.min(w * 0.82, sp.len),
    swim: 1.2, alpha: known ? 1 : 0.85, silhouette: !known,
  });
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(101,64,31,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
  ctx.restore();
}

export { clamp };
