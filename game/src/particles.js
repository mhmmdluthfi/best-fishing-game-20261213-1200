// particles.js — splashes, ripples, bubbles, sparkles and drifting motes.
// One small pool with typed particles; emitters are named for the moment
// they serve so the game code reads like the scene it paints.

export class Particles {
  constructor(rng) {
    this.rng = rng;
    this.items = [];
  }

  add(p) { if (this.items.length < 900) this.items.push(p); }

  splash(x, y, strength = 1) {
    const n = Math.round(26 * strength);
    for (let i = 0; i < n; i++) {
      const a = this.rng.float(-Math.PI * 0.82, -Math.PI * 0.18);
      const sp = this.rng.float(60, 300) * strength;
      this.add({
        kind: 'drop', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0, ttl: this.rng.float(0.45, 0.95), r: this.rng.float(1.6, 4.2),
      });
    }
    this.ripple(x, y, strength);
  }

  ripple(x, y, strength = 1) {
    this.add({ kind: 'ripple', x, y, life: 0, ttl: 1.5, r: 6, max: 74 * strength });
    this.add({ kind: 'ripple', x, y, life: -0.22, ttl: 1.5, r: 4, max: 52 * strength });
  }

  bubbles(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.add({
        kind: 'bubble', x: x + this.rng.float(-16, 16), y: y + this.rng.float(-6, 10),
        vx: this.rng.float(-8, 8), vy: this.rng.float(-46, -22),
        life: 0, ttl: this.rng.float(0.8, 1.8), r: this.rng.float(1.5, 4.5),
      });
    }
  }

  sparkles(x, y, n = 14, color = '#ffe98a') {
    for (let i = 0; i < n; i++) {
      const a = this.rng.float(0, Math.PI * 2);
      const sp = this.rng.float(24, 130);
      this.add({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0, ttl: this.rng.float(0.5, 1.1), r: this.rng.float(2, 4.6), color,
      });
    }
  }

  coins(x, y, n = 10) {
    for (let i = 0; i < n; i++) {
      this.add({
        kind: 'coin', x, y, vx: this.rng.float(-90, 90), vy: this.rng.float(-260, -120),
        life: 0, ttl: this.rng.float(0.8, 1.3), r: this.rng.float(5, 8),
        spin: this.rng.float(0, 6.28),
      });
    }
  }

  update(dt) {
    for (const p of this.items) {
      p.life += dt;
      if (p.life < 0) continue;
      if (p.kind === 'drop' || p.kind === 'coin') p.vy += 760 * dt;
      if (p.kind === 'spark') { p.vy += 150 * dt; p.vx *= 0.985; }
      if (p.kind === 'bubble') p.x += Math.sin((p.life + p.y) * 6) * 14 * dt;
      if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; }
    }
    this.items = this.items.filter((p) => p.life < p.ttl);
  }

  draw(ctx) {
    for (const p of this.items) {
      if (p.life < 0) continue;
      const t = p.life / p.ttl;
      const alpha = 1 - t;
      ctx.save();
      if (p.kind === 'drop') {
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = '#eafcff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      } else if (p.kind === 'ripple') {
        const r = p.r + (p.max - p.r) * (1 - Math.pow(1 - t, 2));
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = '#eafcff';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.24, 0, 0, 6.283); ctx.stroke();
      } else if (p.kind === 'bubble') {
        ctx.globalAlpha = alpha * 0.75;
        ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.28, 0, 6.283); ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        drawStar(ctx, p.x, p.y, p.r * 2.1, p.life * 4);
      } else if (p.kind === 'coin') {
        ctx.globalAlpha = Math.min(1, alpha * 2);
        const squish = Math.abs(Math.cos(p.spin + p.life * 9));
        ctx.translate(p.x, p.y); ctx.scale(Math.max(0.18, squish), 1);
        ctx.fillStyle = '#f6b73c';
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.283); ctx.fill();
        ctx.strokeStyle = '#d98a1f'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff0c0';
        ctx.beginPath(); ctx.arc(-p.r * 0.3, -p.r * 0.3, p.r * 0.32, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }
  }
}

export function drawStar(ctx, x, y, r, rot = 0) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.38;
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
