// fisher.js — the angler on the pier and the rod in their hands.
// Poses: idle (rod low), charging (rod drawn back), casting (the sweep),
// waiting (tip high, patient), fighting (leaning into the bend), and the
// triumphant hold-up when a catch comes over the rail.

import { DECK_Y, FISHER_X, clamp, lerp } from './config.js';

export const ROD_LENGTH = 238;

/**
 * Rod tip for a pose. bend 0..1 pulls the tip toward the fish; angle is
 * the cast aim. Returns {tip, butt, grip, bendPoint} in stage coords.
 */
export function rodGeometry(pose, { angle = -0.72, bend = 0, time = 0, charge = 0 } = {}) {
  const handX = FISHER_X + 34;
  const handY = DECK_Y - 92;
  let rodAngle = angle;
  if (pose === 'idle') rodAngle = -0.5 + Math.sin(time * 1.3) * 0.03;
  if (pose === 'charging') rodAngle = lerp(-0.5, -1.95, charge);
  if (pose === 'casting') rodAngle = angle;
  if (pose === 'waiting') rodAngle = -0.86 + Math.sin(time * 1.7) * 0.025;
  if (pose === 'fighting') rodAngle = -0.98 + bend * 0.34;
  if (pose === 'caught') rodAngle = -1.25;
  const tip = {
    x: handX + Math.cos(rodAngle) * ROD_LENGTH - bend * 66,
    y: handY + Math.sin(rodAngle) * ROD_LENGTH + bend * 58,
  };
  return {
    butt: { x: handX - Math.cos(rodAngle) * 42, y: handY - Math.sin(rodAngle) * 42 },
    grip: { x: handX, y: handY },
    tip,
    angle: rodAngle,
  };
}

export function drawRod(ctx, geo, bend = 0) {
  ctx.save();
  ctx.lineCap = 'round';
  // Cork handle.
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(geo.butt.x, geo.butt.y);
  ctx.lineTo(geo.grip.x + Math.cos(geo.angle) * 26, geo.grip.y + Math.sin(geo.angle) * 26);
  ctx.stroke();
  // Blank, curving with the bend.
  const mid = {
    x: lerp(geo.grip.x, geo.tip.x, 0.52),
    y: lerp(geo.grip.y, geo.tip.y, 0.52) - (1 - bend) * 10 + bend * 16,
  };
  const grad = ctx.createLinearGradient(geo.grip.x, geo.grip.y, geo.tip.x, geo.tip.y);
  grad.addColorStop(0, '#7a4e28');
  grad.addColorStop(1, '#b07a45');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(geo.grip.x, geo.grip.y);
  ctx.quadraticCurveTo(mid.x, mid.y, geo.tip.x, geo.tip.y);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(lerp(geo.grip.x, geo.tip.x, 0.55), lerp(geo.grip.y, geo.tip.y, 0.55));
  ctx.quadraticCurveTo(lerp(mid.x, geo.tip.x, 0.5), lerp(mid.y, geo.tip.y, 0.5), geo.tip.x, geo.tip.y);
  ctx.stroke();
  // Guides.
  ctx.fillStyle = '#d8e4ea';
  for (const t of [0.32, 0.55, 0.76, 0.92]) {
    const x = quad(geo.grip.x, mid.x, geo.tip.x, t);
    const y = quad(geo.grip.y, mid.y, geo.tip.y, t);
    ctx.beginPath(); ctx.arc(x, y + 5, 4.2 - t * 1.6, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#5d7268'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // Reel.
  const rx = geo.grip.x + Math.cos(geo.angle) * 16;
  const ry = geo.grip.y + Math.sin(geo.angle) * 16 + 13;
  ctx.fillStyle = '#33566b';
  ctx.beginPath(); ctx.arc(rx, ry, 11, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#d8e4ea';
  ctx.beginPath(); ctx.arc(rx, ry, 6.5, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#f6b73c';
  ctx.beginPath(); ctx.arc(rx, ry, 2.8, 0, 6.283); ctx.fill();
  ctx.restore();
}

function quad(a, b, c, t) {
  const u = 1 - t;
  return u * u * a + 2 * u * t * b + t * t * c;
}

/** The angler. lean -1..1, armAngle aims the rod arm, celebrate raises both. */
export function drawFisher(ctx, { time = 0, lean = 0, pose = 'idle', charge = 0 } = {}) {
  const x = FISHER_X;
  const feetY = DECK_Y;
  const bob = Math.sin(time * 1.8) * 1.6;
  const hipY = feetY - 58 + bob;
  const shoulderY = hipY - 52;
  const leanX = lean * 16 - charge * 10;

  ctx.save();
  // Soft shadow on the planks.
  ctx.fillStyle = 'rgba(60,35,15,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 8, feetY + 6, 44, 8, 0, 0, 6.283); ctx.fill();

  // Legs in waders and boots.
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3d5a4c';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(x - 4 + leanX * 0.4, hipY);
  ctx.lineTo(x - 16, feetY - 26);
  ctx.lineTo(x - 18, feetY - 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 8 + leanX * 0.4, hipY);
  ctx.lineTo(x + 22, feetY - 28);
  ctx.lineTo(x + 30, feetY - 4);
  ctx.stroke();
  ctx.fillStyle = '#2c4238';
  boot(ctx, x - 18, feetY);
  boot(ctx, x + 30, feetY);

  // Torso — mustard raincoat with a teal vest.
  const shoulderX = x + 4 + leanX;
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(x - 20 + leanX * 0.5, hipY + 6);
  ctx.quadraticCurveTo(x - 26 + leanX, shoulderY + 18, shoulderX - 14, shoulderY - 4);
  ctx.lineTo(shoulderX + 20, shoulderY - 2);
  ctx.quadraticCurveTo(x + 30 + leanX, shoulderY + 26, x + 24 + leanX * 0.5, hipY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1d7a8c';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 12, shoulderY);
  ctx.lineTo(shoulderX + 18, shoulderY + 2);
  ctx.lineTo(x + 22 + leanX * 0.5, hipY + 4);
  ctx.lineTo(x - 16 + leanX * 0.5, hipY + 4);
  ctx.closePath(); ctx.fill();
  // Vest pockets and a dangling lure.
  ctx.fillStyle = '#14586b';
  ctx.fillRect(shoulderX - 8, shoulderY + 26, 16, 13);
  ctx.fillRect(shoulderX + 12, shoulderY + 26, 14, 13);
  ctx.fillStyle = '#ef6f5c';
  ctx.beginPath(); ctx.ellipse(shoulderX + 4, shoulderY + 18, 4, 7, 0.4, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath(); ctx.arc(shoulderX + 4, shoulderY + 13, 2.4, 0, 6.283); ctx.fill();

  // Scarf.
  ctx.strokeStyle = '#ef6f5c';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 6, shoulderY - 2);
  ctx.quadraticCurveTo(shoulderX + 12, shoulderY + 6, shoulderX + 20, shoulderY - 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY + 2);
  ctx.quadraticCurveTo(shoulderX - 22 - Math.sin(time * 2.4) * 4, shoulderY + 22, shoulderX - 16, shoulderY + 38);
  ctx.stroke();

  // Head, hair, hat.
  const headX = shoulderX + 6;
  const headY = shoulderY - 26;
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.arc(headX, headY, 19, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath(); ctx.arc(headX - 3, headY - 6, 18, Math.PI * 0.95, Math.PI * 1.95); ctx.fill();
  // Ear and a cheerful eye looking out to sea.
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.arc(headX - 4, headY + 2, 5, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#17303d';
  ctx.beginPath(); ctx.arc(headX + 10, headY - 1, 2.6, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,61,0.7)';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(headX + 9, headY + 6, 6, 0.25, 1.7); ctx.stroke();
  ctx.fillStyle = 'rgba(239,111,92,0.5)';
  ctx.beginPath(); ctx.arc(headX + 13, headY + 5, 4.6, 0, 6.283); ctx.fill();
  // Wide-brim hat.
  ctx.fillStyle = '#f2d492';
  ctx.beginPath(); ctx.ellipse(headX + 2, headY - 13, 34, 8, -0.06, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(headX, headY - 19, 19, 13, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#1d7a8c';
  ctx.fillRect(headX - 19, headY - 17, 38, 6);

  // Arms to the rod grip (or raised in celebration).
  const grip = { x: FISHER_X + 34, y: DECK_Y - 92 + bob * 0.4 };
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 13;
  if (pose === 'caught') {
    ctx.beginPath();
    ctx.moveTo(shoulderX + 10, shoulderY + 8);
    ctx.quadraticCurveTo(shoulderX + 42, shoulderY - 34, shoulderX + 52, shoulderY - 66);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(shoulderX - 8, shoulderY + 10);
    ctx.quadraticCurveTo(shoulderX - 40, shoulderY - 26, shoulderX - 46, shoulderY - 58);
    ctx.stroke();
    hand(ctx, shoulderX + 52, shoulderY - 68);
    hand(ctx, shoulderX - 46, shoulderY - 60);
  } else {
    ctx.beginPath();
    ctx.moveTo(shoulderX + 12, shoulderY + 10);
    ctx.quadraticCurveTo(shoulderX + 36, shoulderY + 22, grip.x, grip.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(shoulderX - 6, shoulderY + 12);
    ctx.quadraticCurveTo(shoulderX + 18, shoulderY + 34, grip.x - 20, grip.y + 16);
    ctx.stroke();
    hand(ctx, grip.x, grip.y);
    hand(ctx, grip.x - 20, grip.y + 16);
  }
  ctx.restore();
}

function boot(ctx, x, feetY) {
  ctx.beginPath();
  ctx.moveTo(x - 9, feetY - 14);
  ctx.lineTo(x + 8, feetY - 14);
  ctx.lineTo(x + 17, feetY - 2);
  ctx.lineTo(x + 17, feetY + 2);
  ctx.lineTo(x - 9, feetY + 2);
  ctx.closePath(); ctx.fill();
}
function hand(ctx, x, y) {
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.arc(x, y, 7.5, 0, 6.283); ctx.fill();
}

/** The line: a catenary-ish curve from rod tip to bobber or fish. */
export function drawLine(ctx, from, to, { tension = 0, slack = 0.5, color = 'rgba(255,255,255,0.92)' } = {}) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = tension > 0.75 ? 2.6 : 2;
  ctx.shadowColor = 'rgba(20,60,80,0.35)';
  ctx.shadowBlur = 2;
  const sag = clamp(slack, 0, 1) * 90 * (1 - tension * 0.85);
  const midX = (from.x + to.x) / 2;
  const midY = Math.max(from.y, to.y) + sag - Math.abs(to.x - from.x) * 0.04;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

export function drawBobber(ctx, x, y, dip = 0, time = 0) {
  ctx.save();
  ctx.translate(x, y + dip + Math.sin(time * 2.6 + x) * 1.8);
  ctx.rotate(Math.sin(time * 2.1 + x * 0.1) * 0.16);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 7 - dip * 0.4, 17, 4.5, 0, 0, 6.283); ctx.stroke();
  ctx.fillStyle = '#ef4b3c';
  ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(23,48,61,0.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, 6.283); ctx.stroke();
  ctx.strokeStyle = '#17303d'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -21); ctx.stroke();
  ctx.fillStyle = '#f6b73c';
  ctx.beginPath(); ctx.arc(0, -23, 4.4, 0, 6.283); ctx.fill();
  ctx.restore();
}
