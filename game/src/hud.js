// hud.js — the counted day: clock, catch counter, coins, prompts, meters,
// title, catch banner, the log book, the tackle shop and the day's worth.
// If the brief asks for it, this file makes sure it is on screen.

import { W, H, PALETTE, FONT, panel, text, pill, roundRect, clamp, clockLabel, lerp } from './config.js';
import { SPECIES, RARITY, UPGRADES, speciesById } from './species.js';
import { drawFish, drawFishPortrait } from './fish-draw.js';
import { drawStar } from './particles.js';

export function drawTopHud(ctx, state) {
  // Left cluster: clock dial + day progress.
  hudCard(ctx, 18, 16, 252, 64);
  drawClockDial(ctx, 52, 48, state.hour);
  text(ctx, clockLabel(state.hour), 88, 38, FONT.big, PALETTE.ink);
  const dayT = clamp((state.hour - 6) / 13.5, 0, 1);
  pill(ctx, 90, 57, 158, 8, 'rgba(23,48,61,0.14)');
  pill(ctx, 90, 57, Math.max(8, 158 * dayT), 8, PALETTE.gold);
  text(ctx, state.hour < 12 ? 'morning tide' : state.hour < 17 ? 'afternoon tide' : 'evening tide',
    90, 72, FONT.tiny, PALETTE.inkSoft);

  // Centre: the counted catch — big, unmissable.
  hudCard(ctx, W / 2 - 168, 16, 336, 64);
  drawFish(ctx, SPECIES[5], { x: W / 2 - 118, y: 48, len: 74, swim: 2 });
  text(ctx, `${state.catches}`, W / 2 - 52, 42, '800 40px "Trebuchet MS", Verdana, sans-serif', PALETTE.ink, 'center');
  text(ctx, state.catches === 1 ? 'CATCH' : 'CATCHES', W / 2 - 52, 68, FONT.tiny, PALETTE.inkSoft, 'center');
  ctx.fillStyle = 'rgba(101,64,31,0.3)';
  ctx.fillRect(W / 2 - 8, 28, 2, 40);
  drawCoin(ctx, W / 2 + 34, 42, 13);
  text(ctx, `${state.coins}`, W / 2 + 56, 42, '800 34px "Trebuchet MS", Verdana, sans-serif', PALETTE.ink);
  text(ctx, `basket ${state.basketValue}c`, W / 2 + 34, 68, FONT.tiny, PALETTE.inkSoft);

  // Streak ribbon under the counter: consecutive catches pay a bonus.
  if (state.streak >= 2 && !state.overlay) {
    const label = `STREAK ×${state.streak} · next catch +${Math.min(state.streak, 5) * 10}%`;
    const w = label.length * 8.6 + 52;
    const x = W / 2 - w / 2, y = 88;
    ctx.save();
    ctx.shadowColor = 'rgba(10,35,50,0.3)';
    ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    pill(ctx, x, y, w, 30, 'rgba(23,48,61,0.9)');
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(246,183,60,0.85)';
    roundRect(ctx, x, y, w, 30, 15); ctx.stroke();
    drawFlame(ctx, x + 24, y + 15, state.time || 0);
    text(ctx, label, x + 42, y + 16, FONT.tiny, '#ffe9bd');
    ctx.restore();
  }

  // Right: buttons (also clickable; rects returned for the input layer).
  const buttons = [];
  const defs = [
    ['log', 'Log  [L]'], ['shop', 'Shop  [B]'], ['pause', state.paused ? 'Resume' : 'Pause  [P]'],
  ];
  defs.forEach(([id, label], i) => {
    const x = W - 18 - (3 - i) * 118;
    hudCard(ctx, x, 16, 108, 64, state.overlay === id);
    text(ctx, label.split('  ')[0], x + 54, 40, FONT.headingSmall, PALETTE.ink, 'center');
    text(ctx, label.split('  ')[1] ?? '', x + 54, 64, FONT.tiny, PALETTE.inkSoft, 'center');
    buttons.push({ id, x, y: 16, w: 108, h: 64 });
  });
  return buttons;
}

/** Little two-tone flame for the streak ribbon. */
function drawFlame(ctx, x, y, time) {
  const flick = Math.sin(time * 11) * 1.6;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ef6f5c';
  ctx.beginPath();
  ctx.moveTo(0, -13 + flick);
  ctx.quadraticCurveTo(9, -3, 7, 5);
  ctx.quadraticCurveTo(5, 12, 0, 12);
  ctx.quadraticCurveTo(-5, 12, -7, 5);
  ctx.quadraticCurveTo(-9, -3, 0, -13 + flick);
  ctx.fill();
  ctx.fillStyle = '#f6b73c';
  ctx.beginPath();
  ctx.moveTo(0, -5 + flick * 0.6);
  ctx.quadraticCurveTo(5, 1, 4, 6);
  ctx.quadraticCurveTo(2, 10, 0, 10);
  ctx.quadraticCurveTo(-3, 10, -4, 6);
  ctx.quadraticCurveTo(-5, 1, 0, -5 + flick * 0.6);
  ctx.fill();
  ctx.restore();
}

function hudCard(ctx, x, y, w, h, active = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,35,50,0.3)';
  ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = active ? '#ffe9bd' : 'rgba(255,247,230,0.94)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = 'rgba(101,64,31,0.45)';
  ctx.stroke();
  ctx.restore();
}

function drawClockDial(ctx, x, y, hour) {
  ctx.save();
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath(); ctx.arc(x, y, 24, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(101,64,31,0.55)'; ctx.lineWidth = 2.6; ctx.stroke();
  // Sun arc inside the dial.
  const t = clamp((hour - 6) / 13.5, 0, 1);
  const a = Math.PI + t * Math.PI;
  ctx.strokeStyle = 'rgba(246,183,60,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y + 6, 15, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#f6b73c';
  ctx.beginPath(); ctx.arc(x + Math.cos(a) * 15, y + 6 + Math.sin(a) * 15, 5.5, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#1d7a8c';
  ctx.beginPath(); ctx.ellipse(x, y + 10, 17, 5, 0, 0, Math.PI); ctx.fill();
  ctx.restore();
}

export function drawCoin(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = '#f6b73c';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#d98a1f'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff0c0';
  ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.3, 0, 6.283); ctx.fill();
  text(ctx, 'c', x, y + 1, `800 ${Math.round(r * 1.15)}px Georgia, serif`, '#9a6210', 'center');
  ctx.restore();
}

/** Bottom-centre instruction ribbon; the game always says what to do next. */
export function drawPrompt(ctx, main, sub = '', urgent = false, time = 0) {
  const w = Math.min(1120, Math.max(430, main.length * (urgent ? 19.5 : 13.5) + 56));
  const x = W / 2 - w / 2;
  const y = H - 76;
  const bounce = urgent ? Math.sin(time * 10) * 3 : 0;
  ctx.save();
  ctx.shadowColor = 'rgba(10,35,50,0.35)';
  ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y + bounce, w, sub ? 58 : 46, 16);
  ctx.fillStyle = urgent ? '#ef6f5c' : 'rgba(23,48,61,0.88)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,247,230,0.5)';
  ctx.stroke();
  text(ctx, main, W / 2, y + bounce + (sub ? 20 : 23),
    urgent ? '800 30px "Trebuchet MS", Verdana, sans-serif' : FONT.body,
    '#fff7e6', 'center');
  if (sub) text(ctx, sub, W / 2, y + bounce + 44, FONT.bodySmall, 'rgba(255,247,230,0.82)', 'center');
  ctx.restore();
}

export function drawControlsHint(ctx) {
  text(ctx, 'Hold SPACE / mouse — cast · strike on “!” · hold to reel, ease off on surges · L log · B shop · M mute',
    W / 2, H - 10, FONT.tiny, 'rgba(255,247,230,0.75)', 'center');
}

/** Cast power arc beside the fisher while charging. */
export function drawPowerMeter(ctx, power, angle) {
  const x = 492, y = 300;
  ctx.save();
  hudCard(ctx, x, y, 44, 196);
  const innerH = 168;
  pill(ctx, x + 13, y + 14, 18, innerH, 'rgba(23,48,61,0.14)');
  const fillH = innerH * clamp(power, 0, 1);
  const grad = ctx.createLinearGradient(0, y + 14 + innerH, 0, y + 14);
  grad.addColorStop(0, '#4d8f5a'); grad.addColorStop(0.65, '#f6b73c'); grad.addColorStop(1, '#ef6f5c');
  ctx.save();
  roundRect(ctx, x + 13, y + 14 + innerH - fillH, 18, fillH, 9);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x + 13, y + 14, 18, innerH);
  ctx.restore();
  text(ctx, 'POWER', x + 22, y + 196 - 4, FONT.tiny, PALETTE.ink, 'center');
  ctx.restore();
  void angle;
}

/** The fight HUD: tension line, fish stamina and distance to the pier. */
export function drawFightHud(ctx, fight, time, streak = 0) {
  const x = W / 2 - 300, y = streak >= 2 ? 128 : 96, w = 600;
  hudCard(ctx, x, y, w, 104);
  text(ctx, fight.species.name.toUpperCase(), x + 24, y + 26, FONT.headingSmall, PALETTE.ink);
  drawStars(ctx, x + 24, y + 52, RARITY[fight.species.rarity].stars, 9);
  text(ctx, `${fight.kg.toFixed(2)} kg · ${fight.value}c`, x + w - 24, y + 26, FONT.body, PALETTE.inkSoft, 'right');

  // Tension bar with green / amber / snap zones.
  const bx = x + 24, bw = w - 48, by = y + 64;
  pill(ctx, bx, by, bw, 16, 'rgba(23,48,61,0.14)');
  ctx.save();
  roundRect(ctx, bx, by, bw, 16, 8); ctx.clip();
  ctx.fillStyle = '#4d8f5a'; ctx.fillRect(bx, by, bw * 0.55, 16);
  ctx.fillStyle = '#f6b73c'; ctx.fillRect(bx + bw * 0.55, by, bw * 0.27, 16);
  ctx.fillStyle = '#ef6f5c'; ctx.fillRect(bx + bw * 0.82, by, bw * 0.18, 16);
  ctx.restore();
  // Zone names inside the bar, so the stakes read at a glance.
  const zoneFont = '800 10.5px "Trebuchet MS", Verdana, sans-serif';
  text(ctx, 'SAFE', bx + bw * 0.275, by + 8, zoneFont, 'rgba(255,247,230,0.92)', 'center');
  text(ctx, 'CAREFUL', bx + bw * 0.685, by + 8, zoneFont, 'rgba(122,74,10,0.9)', 'center');
  text(ctx, 'SNAP!', bx + bw * 0.91, by + 8, zoneFont, '#fff7e6', 'center');
  const tx = bx + bw * clamp(fight.tension, 0, 1);
  ctx.fillStyle = '#17303d';
  ctx.beginPath();
  ctx.moveTo(tx, by - 7); ctx.lineTo(tx - 8, by - 19); ctx.lineTo(tx + 8, by - 19);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 2, by - 4, 4, 24);
  text(ctx, 'LINE TENSION', bx, by + 30, FONT.tiny, PALETTE.inkSoft);
  text(ctx, fight.surging ? 'SURGE — EASE OFF!' : fight.reeling ? 'REELING…' : 'HOLD TO REEL',
    bx + bw, by + 30, FONT.tiny, fight.surging ? '#c63c2a' : PALETTE.inkSoft, 'right');

  // Distance-to-pier ribbon under the card.
  const dy = y + 122;
  pill(ctx, x + 60, dy, w - 120, 10, 'rgba(23,48,61,0.25)');
  pill(ctx, x + 60, dy, (w - 120) * clamp(1 - fight.distance, 0, 1), 10, '#2f9db4');
  drawFish(ctx, fight.species, {
    x: x + 60 + (w - 120) * clamp(fight.distance, 0, 1), y: dy + 5,
    len: 52, flip: true, swim: time * 9,
  });
  pill(ctx, x + 2, dy - 7, 52, 24, 'rgba(23,48,61,0.82)');
  text(ctx, 'PIER', x + 28, dy + 5, FONT.tiny, '#ffe9bd', 'center');
  pill(ctx, x + w - 54, dy - 7, 52, 24, 'rgba(23,48,61,0.82)');
  text(ctx, 'DEEP', x + w - 28, dy + 5, FONT.tiny, '#cfe8f2', 'center');
}

export function drawStars(ctx, x, y, n, r = 8) {
  ctx.save();
  ctx.fillStyle = '#f6b73c';
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = i < n ? 1 : 0.22;
    drawStar(ctx, x + i * (r * 2 + 3) + r, y, r, 0.3);
  }
  ctx.restore();
}

/** Big "!" over the bobber at the strike moment. */
export function drawBitePrompt(ctx, x, y, time) {
  const scale = 1 + Math.sin(time * 16) * 0.14;
  ctx.save();
  ctx.translate(x, y - 74);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ef6f5c';
  ctx.shadowColor = 'rgba(120,30,15,0.45)';
  ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.283); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 4; ctx.strokeStyle = '#fff7e6'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9, 24); ctx.lineTo(0, 44); ctx.lineTo(11, 24);
  ctx.closePath();
  ctx.fillStyle = '#ef6f5c'; ctx.fill();
  text(ctx, '!', 0, 2, '800 44px "Trebuchet MS", Verdana, sans-serif', '#fff7e6', 'center');
  ctx.restore();
  ctx.save();
  ctx.font = '800 27px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(160,45,28,0.9)';
  ctx.strokeText('STRIKE!', x, y - 124);
  ctx.fillStyle = '#fff7e6';
  ctx.fillText('STRIKE!', x, y - 124);
  ctx.restore();
}

/** Catch celebration card: portrait, name, weight, value, counted total. */
export function drawCatchBanner(ctx, caught, catches, t) {
  const slide = clamp(t / 0.35, 0, 1);
  const ease = 1 - Math.pow(1 - slide, 3);
  const w = 560, h = 218;
  const x = W / 2 - w / 2;
  const y = lerp(-h - 30, 118, ease);
  panel(ctx, x, y, w, h);
  const sp = caught.species;
  drawFishPortrait(ctx, sp, x + 22, y + 22, 196, 132, true);
  text(ctx, caught.isNew ? 'NEW SPECIES!' : 'CAUGHT!', x + 242, y + 40, FONT.tiny,
    caught.isNew ? '#c63c2a' : PALETTE.inkSoft);
  text(ctx, sp.name, x + 242, y + 72, FONT.heading, PALETTE.ink);
  drawStars(ctx, x + 242, y + 102, RARITY[sp.rarity].stars, 9);
  text(ctx, RARITY[sp.rarity].label, x + 242 + 5 * 21 + 8, y + 102, FONT.bodySmall, RARITY[sp.rarity].color);
  text(ctx, `${caught.kg.toFixed(2)} kg`, x + 242, y + 132, FONT.body, PALETTE.ink);
  drawCoin(ctx, x + 352, y + 132, 11);
  text(ctx, `worth ${caught.value}c`, x + 370, y + 132, FONT.body, PALETTE.ink);
  text(ctx, `Catch #${catches} of the day — logged ✓`, x + 242, y + 162, FONT.bodySmall, PALETTE.teal);
  // Size you can feel, plus the streak bonus if this catch earned one.
  const sizeNote = caught.kg < 0.5 ? 'palm-sized — a pocket fish'
    : caught.kg < 1.5 ? 'about as long as your forearm'
    : caught.kg < 3 ? 'as long as your whole arm'
    : 'longer than the bucket is tall!';
  text(ctx, sizeNote, x + 242, y + 186, 'italic 600 14.5px Georgia, serif', PALETTE.inkSoft);
  if (caught.bonus > 0) {
    drawFlame(ctx, x + w - 184, y + 40, 0);
    text(ctx, `streak ×${caught.streak}  +${caught.bonus}c bonus`,
      x + w - 24, y + 41, FONT.tiny, '#c63c2a', 'right');
  }
  text(ctx, `“${sp.blurb}”`, x + 22, y + h - 18, 'italic 600 15px Georgia, serif', PALETTE.inkSoft);
}

/** Toast line for small events (missed bite, snapped line, sale...). */
export function drawToast(ctx, msg, t) {
  if (!msg) return;
  const alpha = clamp(Math.min(t / 0.2, (2.6 - t) / 0.5), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  const w = Math.max(340, msg.length * 11.5);
  roundRect(ctx, W / 2 - w / 2, 92, w, 44, 14);
  ctx.fillStyle = 'rgba(255,247,230,0.96)';
  ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(101,64,31,0.45)'; ctx.stroke();
  text(ctx, msg, W / 2, 114, FONT.body, PALETTE.ink, 'center');
  ctx.restore();
}

/** The log book: every species, counts, best weight, day's worth. */
export function drawLogPanel(ctx, state, x = 64, y = 104, w = 560, h = 512) {
  panel(ctx, x, y, w, h);
  text(ctx, 'Catch Log', x + 30, y + 40, FONT.heading, PALETTE.ink);
  text(ctx, `${state.catches} caught · basket worth ${state.basketValue}c`,
    x + w - 30, y + 40, FONT.body, PALETTE.teal, 'right');
  ctx.fillStyle = 'rgba(101,64,31,0.3)';
  ctx.fillRect(x + 30, y + 62, w - 60, 2);

  const rows = SPECIES.map((sp) => ({ sp, rec: state.log[sp.id] }));
  const colW = (w - 60) / 2;
  rows.forEach(({ sp, rec }, i) => {
    const cx = x + 30 + (i % 2) * colW;
    const cy = y + 80 + Math.floor(i / 2) * 66;
    drawFishPortrait(ctx, sp, cx, cy, 92, 52, !!rec);
    if (rec) {
      text(ctx, sp.name, cx + 104, cy + 13, '700 16.5px "Trebuchet MS", Verdana, sans-serif', PALETTE.ink);
      text(ctx, `×${rec.count} · best ${rec.bestKg.toFixed(2)} kg`, cx + 104, cy + 34, FONT.tiny, PALETTE.inkSoft);
      text(ctx, `${rec.totalValue}c`, cx + 104, cy + 50, FONT.tiny, PALETTE.goldDeep);
    } else {
      text(ctx, '· · · unknown · · ·', cx + 104, cy + 16, FONT.bodySmall, 'rgba(23,48,61,0.45)');
      text(ctx, RARITY[sp.rarity].label, cx + 104, cy + 38, FONT.tiny, RARITY[sp.rarity].color);
    }
  });

  const footY = y + h - 34;
  ctx.fillStyle = 'rgba(101,64,31,0.3)';
  ctx.fillRect(x + 30, footY - 22, w - 60, 2);
  const discovered = SPECIES.filter((s) => state.log[s.id]).length;
  text(ctx, `Species found ${discovered} / ${SPECIES.length}`, x + 30, footY, FONT.body, PALETTE.ink);
  text(ctx, `Day so far: ${state.catches} fish · ${state.earned + state.basketValue}c of worth`,
    x + w - 30, footY, FONT.body, PALETTE.teal, 'right');
}

/** The tackle shop: sell the basket, buy rod / bait / line upgrades. */
export function drawShopPanel(ctx, state, x = 656, y = 104, w = 560, h = 512) {
  panel(ctx, x, y, w, h);
  text(ctx, 'Tackle Shop', x + 30, y + 40, FONT.heading, PALETTE.ink);
  drawCoin(ctx, x + w - 150, y + 40, 13);
  text(ctx, `${state.coins}c`, x + w - 128, y + 40, FONT.headingSmall, PALETTE.ink);
  ctx.fillStyle = 'rgba(101,64,31,0.3)';
  ctx.fillRect(x + 30, y + 62, w - 60, 2);

  // Sell row.
  const sellY = y + 80;
  roundRect(ctx, x + 30, sellY, w - 60, 62, 14);
  ctx.fillStyle = state.basketValue > 0 ? '#e6f2df' : 'rgba(23,48,61,0.06)';
  ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(77,143,90,0.5)'; ctx.stroke();
  drawFish(ctx, SPECIES[2], { x: x + 94, y: sellY + 31, len: 66, swim: 1 });
  text(ctx, 'Sell the basket', x + 140, sellY + 22, FONT.body, PALETTE.ink);
  text(ctx, state.basketValue > 0
    ? `${state.basketCount} fish waiting · press S`
    : 'Basket is empty — go catch something', x + 140, sellY + 45, FONT.bodySmall, PALETTE.inkSoft);
  if (state.basketValue > 0) {
    pill(ctx, x + w - 158, sellY + 13, 108, 36, PALETTE.leaf);
    text(ctx, `+${state.basketValue}c`, x + w - 104, sellY + 31, FONT.body, '#fff7e6', 'center');
  }

  const buttons = [{ id: 'sell', x: x + 30, y: sellY, w: w - 60, h: 62 }];
  UPGRADES.forEach((up, i) => {
    const uy = y + 162 + i * 104;
    const level = state.upgrades[up.id];
    const maxed = level >= up.max;
    const price = maxed ? null : up.prices[level];
    const afford = !maxed && state.coins >= price;
    roundRect(ctx, x + 30, uy, w - 60, 92, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(101,64,31,0.3)'; ctx.stroke();
    drawUpgradeIcon(ctx, up.icon, x + 76, uy + 46);
    text(ctx, `${up.name}`, x + 128, uy + 24, FONT.body, PALETTE.ink);
    // Level pips.
    for (let p = 0; p < up.max; p++) {
      ctx.fillStyle = p < level ? PALETTE.gold : 'rgba(23,48,61,0.18)';
      ctx.beginPath(); ctx.arc(x + 128 + p * 20 + 7, uy + 48, 7, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(101,64,31,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    text(ctx, maxed ? 'Fully upgraded — the finest on the pier.' : up.desc[level],
      x + 128, uy + 72, FONT.bodySmall, PALETTE.inkSoft);
    if (maxed) {
      pill(ctx, x + w - 150, uy + 28, 100, 36, 'rgba(23,48,61,0.18)');
      text(ctx, 'MAX', x + w - 100, uy + 46, FONT.body, PALETTE.inkSoft, 'center');
    } else {
      pill(ctx, x + w - 150, uy + 28, 100, 36, afford ? PALETTE.gold : 'rgba(23,48,61,0.18)');
      text(ctx, `${price}c  [${i + 1}]`, x + w - 100, uy + 46, FONT.body,
        afford ? PALETTE.ink : PALETTE.inkSoft, 'center');
    }
    buttons.push({ id: `buy-${up.id}`, x: x + 30, y: uy, w: w - 60, h: 92 });
  });

  text(ctx, 'Keys 1–3 buy · S sells · B / Esc closes', x + w / 2, y + h - 24,
    FONT.bodySmall, PALETTE.inkSoft, 'center');
  return buttons;
}

function drawUpgradeIcon(ctx, icon, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#eaf4f2';
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(29,122,140,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  if (icon === 'rod') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-20, 22); ctx.quadraticCurveTo(2, -6, 24, -26); ctx.stroke();
    ctx.strokeStyle = 'rgba(23,48,61,0.6)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(24, -26); ctx.quadraticCurveTo(28, -2, 22, 12); ctx.stroke();
    ctx.fillStyle = '#ef6f5c';
    ctx.beginPath(); ctx.arc(22, 15, 5, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#33566b';
    ctx.beginPath(); ctx.arc(-12, 14, 7, 0, 6.283); ctx.fill();
  } else if (icon === 'bait') {
    ctx.fillStyle = '#f6b73c';
    ctx.beginPath(); ctx.ellipse(0, 2, 13, 20, 0.3, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#d98a1f'; ctx.lineWidth = 2.4;
    for (const dy of [-8, 0, 8]) {
      ctx.beginPath(); ctx.moveTo(-11, dy); ctx.quadraticCurveTo(0, dy + 5, 11, dy); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(-18, -12, 13, 7, -0.7, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, -12, 13, 7, 0.7, 0, 6.283); ctx.fill();
  } else {
    ctx.strokeStyle = '#1d7a8c'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const px = -24 + t * 48;
      const py = Math.sin(t * Math.PI * 3) * 13;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = '#9a6210'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(24, 8, 8, 0.4, 4.4); ctx.stroke();
  }
  ctx.restore();
}

/** Title screen over the living bay. */
export function drawTitle(ctx, time) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(15,50,70,0.28)');
  grad.addColorStop(0.55, 'rgba(15,50,70,0.05)');
  grad.addColorStop(1, 'rgba(15,50,70,0.32)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Sun badge behind the title.
  ctx.save();
  ctx.translate(W / 2, 196);
  ctx.fillStyle = 'rgba(246,183,60,0.9)';
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i / 12) * Math.PI * 2 + time * 0.05);
    ctx.beginPath();
    ctx.moveTo(-13, -96); ctx.lineTo(0, -138); ctx.lineTo(13, -96);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, 104, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(0, 0, 92, 0, 6.283); ctx.fill();
  ctx.restore();

  text(ctx, 'TIDEGLASS', W / 2, 168, '700 76px Georgia, "Times New Roman", serif', PALETTE.ink, 'center');
  text(ctx, 'P I E R', W / 2, 232, '700 54px Georgia, "Times New Roman", serif', PALETTE.tealDeep, 'center');
  text(ctx, 'one pier · one day · every fish counted', W / 2, 330,
    'italic 600 24px Georgia, serif', '#fff7e6', 'center');

  const steps = [
    ['1  CAST', 'Hold & release\nSPACE or mouse'],
    ['2  STRIKE', 'Hit it when\nthe “!” pops'],
    ['3  REEL', 'Hold to reel,\nease off surges'],
    ['4  LOG & SELL', 'L for the log,\nB for the shop'],
  ];
  steps.forEach(([head, body], i) => {
    const x = W / 2 - 432 + i * 222;
    panel(ctx, x, 372, 204, 118);
    text(ctx, head, x + 102, 402, FONT.headingSmall, PALETTE.tealDeep, 'center');
    body.split('\n').forEach((line, j) =>
      text(ctx, line, x + 102, 436 + j * 26, FONT.bodySmall, PALETTE.ink, 'center'));
  });

  const pulse = 1 + Math.sin(time * 3.2) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 566);
  ctx.scale(pulse, pulse);
  pill(ctx, -190, -32, 380, 64, PALETTE.coral);
  ctx.lineWidth = 3; ctx.strokeStyle = '#fff7e6';
  roundRect(ctx, -190, -32, 380, 64, 32); ctx.stroke();
  text(ctx, '▶  Start the day', 0, 2, '800 30px "Trebuchet MS", Verdana, sans-serif', '#fff7e6', 'center');
  ctx.restore();
  text(ctx, 'Dawn 06:00 → dusk 19:30 · twelve species · keyboard + mouse',
    W / 2, 626, FONT.bodySmall, 'rgba(255,247,230,0.9)', 'center');
  ctx.restore();
}

/** Day-end summary: what the day was worth. */
export function drawDayEnd(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,36,54,0.45)';
  ctx.fillRect(0, 0, W, H);
  const w = 680, h = 560, x = W / 2 - w / 2, y = 76;
  panel(ctx, x, y, w, h);
  text(ctx, 'The Day’s Worth', W / 2, y + 52, FONT.heading, PALETTE.ink, 'center');
  text(ctx, 'dusk settles over Tideglass Pier', W / 2, y + 88,
    'italic 600 19px Georgia, serif', PALETTE.inkSoft, 'center');

  const best = state.bestCatch;
  const discovered = SPECIES.filter((s) => state.log[s.id]).length;
  const rows = [
    ['Fish caught & counted', `${state.catches}`],
    ['Species discovered', `${discovered} / ${SPECIES.length}`],
    ['Coins earned', `${state.earned}c`],
    ['Basket still to sell', `${state.basketValue}c`],
    ['Total worth of the day', `${state.earned + state.basketValue}c`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 140 + i * 44;
    if (i === rows.length - 1) {
      roundRect(ctx, x + 56, ry - 22, w - 112, 44, 12);
      ctx.fillStyle = '#ffe9bd'; ctx.fill();
    }
    text(ctx, label, x + 76, ry, FONT.body, PALETTE.ink);
    text(ctx, value, x + w - 76, ry, FONT.headingSmall, PALETTE.ink, 'right');
  });

  if (best) {
    const sp = speciesById(best.speciesId);
    drawFishPortrait(ctx, sp, x + 76, y + 372, 190, 104, true);
    text(ctx, 'Best fish of the day', x + 292, y + 396, FONT.tiny, PALETTE.inkSoft);
    text(ctx, sp.name, x + 292, y + 428, FONT.headingSmall, PALETTE.ink);
    text(ctx, `${best.kg.toFixed(2)} kg · worth ${best.value}c`, x + 292, y + 458, FONT.body, PALETTE.teal);
  }
  if (state.bestStreak >= 2) {
    drawFlame(ctx, x + 88, y + 492, 0);
    text(ctx, `Best streak ×${state.bestStreak} — bonus coins banked`, x + 104, y + 493,
      FONT.bodySmall, '#c63c2a');
  }
  const grade = gradeFor(state);
  ctx.save();
  ctx.translate(x + w - 104, y + 424);
  ctx.rotate(-0.16);
  ctx.strokeStyle = PALETTE.coral; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, 6.283); ctx.stroke();
  text(ctx, grade, 0, -8, '800 52px Georgia, serif', PALETTE.coral, 'center');
  text(ctx, 'GRADE', 0, 30, FONT.tiny, PALETTE.coral, 'center');
  ctx.restore();
  // The grade as stars, for anyone who reads pictures faster than letters.
  const starCount = { S: 5, A: 4, B: 3, C: 2, D: 1 }[grade];
  drawStars(ctx, x + w - 104 - 52, y + 492, starCount, 10);

  pill(ctx, W / 2 - 170, y + h - 64, 340, 46, PALETTE.teal);
  text(ctx, 'Fish another day  [Enter]', W / 2, y + h - 40, FONT.body, '#fff7e6', 'center');
  ctx.restore();
}

export function gradeFor(state) {
  const worth = state.earned + state.basketValue;
  if (worth >= 900 || state.catches >= 16) return 'S';
  if (worth >= 550 || state.catches >= 12) return 'A';
  if (worth >= 320 || state.catches >= 8) return 'B';
  if (worth >= 150 || state.catches >= 5) return 'C';
  return 'D';
}
