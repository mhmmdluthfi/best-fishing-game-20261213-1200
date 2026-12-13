// main.js — Tideglass Pier game state and loop.
// Cast → wait → bite → strike → fight → catch → log → shop, from dawn to
// dusk. Deterministic from ?seed=N; ?shot=leap|cast|fight|log stages a
// frozen, photogenic frame for the dossier screenshots.

import { W, H, WATER_Y, DAY_START, DAY_END, DAY_SECONDS, clamp, lerp } from './config.js';
import { Rng, seedFromUrl, shotFromUrl } from './rng.js';
import { SoundBank } from './audio.js';
import { Particles } from './particles.js';
import { SPECIES, speciesById, rollCatch, UPGRADES } from './species.js';
import { makeDecor, drawSky, drawWater, drawPier, weatherAt } from './scene.js';
import { drawFisher, drawRod, rodGeometry, drawLine, drawBobber } from './fisher.js';
import { drawFish } from './fish-draw.js';
import {
  drawTopHud, drawPrompt, drawControlsHint, drawPowerMeter, drawFightHud,
  drawBitePrompt, drawCatchBanner, drawToast, drawLogPanel, drawShopPanel,
  drawTitle, drawDayEnd,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const seed = seedFromUrl();
const shot = shotFromUrl();
const rng = new Rng(seed);
const decor = makeDecor(new Rng(seed * 31 + 7));
const particles = new Particles(new Rng(seed * 17 + 3));
const sound = new SoundBank();

const state = {
  mode: 'title',           // title|aim|charging|flying|waiting|bite|fight|caught|dayend
  overlay: null,           // null|'log'|'shop'|'logshop'
  paused: false,
  hour: DAY_START + 0.4,
  time: 0,
  catches: 0,
  coins: 40,
  earned: 0,
  basketValue: 0,
  basketCount: 0,
  log: {},                 // speciesId -> {count,bestKg,totalValue}
  upgrades: { rod: 0, bait: 0, line: 0 },
  bestCatch: null,
  streak: 0,               // consecutive catches; each adds +10% value (cap +50%)
  bestStreak: 0,
  weather: null,           // null|'rain'|'rainbow' — afternoon shower, then the arc
  angle: -0.72,
  power: 0,
  chargeDir: 1,
  castAnim: 0,
  bobber: { x: 0, y: 0, vx: 0, vy: 0, landedX: 0 },
  wait: null,              // {fish, phase, t, biteAt, approach}
  fight: null,
  caught: null,
  caughtT: 0,
  toast: '',
  toastT: 99,
  buttons: [],
  shopButtons: [],
  held: false,
  reelClickT: 0,
};

function announce(msg) { if (statusEl) statusEl.textContent = msg; }
function toast(msg) { state.toast = msg; state.toastT = 0; announce(msg); }

// ---------------------------------------------------------------- input
const keys = new Set();
let pointer = { x: W / 2, y: H / 2, down: false };

function toStage(ev) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * scale) / 2;
  const oy = (r.height - H * scale) / 2;
  return { x: (ev.clientX - r.left - ox) / scale, y: (ev.clientY - r.top - oy) / scale };
}

function pressStart() {
  sound.wake();
  drawToast(ctx, state.toast, state.toastT);
  if (state.paused) { state.paused = false; return; }
  if (state.overlay) return;
  if (state.mode === 'title') { startDay(); return; }
  if (state.mode === 'dayend') { startDay(); return; }
  if (state.mode === 'aim') {
    state.mode = 'charging';
    state.power = 0.08;
    state.chargeDir = 1;
  } else if (state.mode === 'bite') {
    strike();
  } else if (state.mode === 'waiting') {
    // Striking at a nibble scares the fish off.
    if (state.wait && state.wait.phase === 'nibble') {
      toast('Too soon — it was only nibbling!');
      scareFish();
    }
  } else if (state.mode === 'caught' && state.caughtT > 0.7) {
    state.mode = 'aim';
    state.caught = null;
  }
  state.held = true;
}

function pressEnd() {
  state.held = false;
  if (state.mode === 'charging') releaseCast();
}

canvas.addEventListener('pointerdown', (ev) => {
  pointer = { ...toStage(ev), down: true };
  sound.wake();
  if (handleButtonClick(pointer.x, pointer.y)) return;
  pressStart();
});
canvas.addEventListener('pointerup', () => { pointer.down = false; pressEnd(); });
canvas.addEventListener('pointermove', (ev) => {
  const p = toStage(ev);
  pointer.x = p.x; pointer.y = p.y;
  if (state.mode === 'aim' || state.mode === 'charging') {
    // Mouse height trims the cast angle.
    state.angle = clamp(-1.15 + (p.y / H) * 0.75, -1.15, -0.38);
  }
});

window.addEventListener('keydown', (ev) => {
  if (ev.repeat) return;
  const k = ev.key.toLowerCase();
  keys.add(k);
  sound.wake();
  if (k === ' ' || k === 'enter') {
    ev.preventDefault();
    if (!state.overlay) pressStart();
  }
  if (k === 'arrowup' || k === 'w') state.angle = clamp(state.angle - 0.06, -1.15, -0.38);
  if (k === 'arrowdown' || k === 's' && !state.overlay) state.angle = clamp(state.angle + 0.06, -1.15, -0.38);
  if (k === 'l') toggleOverlay('log');
  if (k === 'b') toggleOverlay('shop');
  if (k === 'escape') { state.overlay = null; state.paused = false; }
  if (k === 'p') state.paused = !state.paused;
  if (k === 'm') toast(sound.toggleMute() ? 'Sound off' : 'Sound on');
  if (state.overlay === 'shop' || state.overlay === 'logshop') {
    if (k === 's') sellBasket();
    if (k === '1') buyUpgrade('rod');
    if (k === '2') buyUpgrade('bait');
    if (k === '3') buyUpgrade('line');
  }
});
window.addEventListener('keyup', (ev) => {
  const k = ev.key.toLowerCase();
  keys.delete(k);
  if (k === ' ') pressEnd();
});

function toggleOverlay(name) {
  if (state.mode === 'title' || state.mode === 'dayend') return;
  state.overlay = state.overlay === name ? null : name;
}

function handleButtonClick(x, y) {
  for (const b of state.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.id === 'pause') state.paused = !state.paused;
      else toggleOverlay(b.id);
      return true;
    }
  }
  if (state.overlay === 'shop' || state.overlay === 'logshop') {
    for (const b of state.shopButtons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.id === 'sell') sellBasket();
        else buyUpgrade(b.id.replace('buy-', ''));
        return true;
      }
    }
  }
  return false;
}

// ---------------------------------------------------------------- economy
function sellBasket() {
  if (state.basketValue <= 0) { sound.denied(); toast('The basket is empty'); return; }
  const amount = state.basketValue;
  state.coins += amount;
  state.earned += amount;
  state.basketValue = 0;
  state.basketCount = 0;
  sound.buy();
  particles.coins(W - 240, 190, 16);
  toast(`Sold the basket for ${amount}c`);
}

function buyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  const level = state.upgrades[id];
  if (level >= up.max) { sound.denied(); toast(`${up.name} is already the finest`); return; }
  const price = up.prices[level];
  if (state.coins < price) {
    sound.denied();
    toast(`Need ${price}c for ${up.name} — sell the basket first`);
    return;
  }
  state.coins -= price;
  state.upgrades[id] += 1;
  sound.buy();
  particles.sparkles(900, 300, 18);
  toast(`${up.name} upgraded to level ${state.upgrades[id]}`);
}

// ---------------------------------------------------------------- flow
function startDay() {
  state.mode = 'aim';
  state.overlay = null;
  state.hour = DAY_START + 0.15;
  state.catches = 0;
  state.coins = 40;
  state.earned = 0;
  state.basketValue = 0;
  state.basketCount = 0;
  state.log = {};
  state.upgrades = { rod: 0, bait: 0, line: 0 };
  state.bestCatch = null;
  state.streak = 0;
  state.bestStreak = 0;
  state.weather = null;
  state.fight = null;
  state.wait = null;
  state.caught = null;
  toast('Dawn on Tideglass Pier — hold to cast!');
  announce('A new fishing day begins.');
}

function releaseCast() {
  const geo = rodGeometry('charging', { charge: state.power });
  const speed = 430 + state.power * 620 + state.upgrades.rod * 40;
  state.bobber = {
    x: geo.tip.x, y: geo.tip.y,
    vx: Math.cos(state.angle) * speed,
    vy: Math.sin(state.angle) * speed,
    landedX: 0,
  };
  state.mode = 'flying';
  state.castAnim = 0;
  sound.castWhoosh();
}

function landBobber() {
  state.bobber.y = WATER_Y;
  state.bobber.landedX = state.bobber.x;
  state.mode = 'waiting';
  const depth01 = clamp((state.bobber.x - 560) / 620, 0, 1);
  const rolled = rollCatch(rng, state.upgrades.bait, depth01);
  const biteDelay = rng.float(3.2, 7.5) / (1 + state.upgrades.bait * 0.4);
  state.wait = {
    rolled, phase: 'approach', t: 0, biteAt: biteDelay, depth01,
    fishX: state.bobber.x + rng.sign() * rng.float(260, 380),
    fishY: WATER_Y + rng.float(90, 170),
    nibbles: 0,
  };
  sound.splash(false);
  particles.splash(state.bobber.x, WATER_Y, 0.8);
  particles.bubbles(state.bobber.x, WATER_Y + 26, 7);
}

function breakStreak() {
  if (state.streak >= 3) toast(`Streak of ${state.streak} broken!`);
  state.streak = 0;
}

function scareFish() {
  breakStreak();
  if (state.wait) {
    particles.bubbles(state.wait.fishX, state.wait.fishY, 10);
    state.wait = null;
  }
  state.mode = 'aim';
}

function strike() {
  if (!state.wait) return;
  const rolled = state.wait.rolled;
  sound.strike();
  sound.splash(true);
  particles.splash(state.bobber.x, WATER_Y, 1.3);
  state.fight = {
    species: rolled.species, kg: rolled.kg, value: rolled.value,
    distance: clamp((state.bobber.x - 470) / 640, 0.25, 1),
    tension: 0.35, stamina: 1, surging: false, surgeT: rng.float(1.2, 2.4),
    surgeDur: 0, reeling: false, leapT: 0, x: state.bobber.x, y: WATER_Y + 60,
    snapWarn: 0, slackWarn: 0,
  };
  state.wait = null;
  state.mode = 'fight';
  toast(`Hooked a ${rolled.species.name}!`);
}

function landCatch() {
  const f = state.fight;
  const sp = f.species;
  const isNew = !state.log[sp.id];
  if (isNew) state.log[sp.id] = { count: 0, bestKg: 0, totalValue: 0 };
  const rec = state.log[sp.id];
  // Streak bonus: consecutive catches without losing one pay +10% each,
  // capped at +50% — greed versus the snap risk of a long fight.
  const bonus = Math.round(f.value * Math.min(state.streak, 5) * 0.1);
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  rec.count += 1;
  rec.bestKg = Math.max(rec.bestKg, f.kg);
  rec.totalValue += f.value + bonus;
  state.catches += 1;
  state.basketValue += f.value + bonus;
  state.basketCount += 1;
  if (!state.bestCatch || f.value + bonus > state.bestCatch.value) {
    state.bestCatch = { speciesId: sp.id, kg: f.kg, value: f.value + bonus };
  }
  state.caught = { species: sp, kg: f.kg, value: f.value, bonus, streak: state.streak, isNew };
  state.caughtT = 0;
  state.fight = null;
  state.mode = 'caught';
  sound.catchJingle(sp.rarity === 'legendary' ? 5 : sp.rarity === 'epic' ? 4 : 2);
  particles.splash(486, WATER_Y, 1.5);
  particles.sparkles(500, 300, 22);
  particles.coins(500, 320, 8);
  announce(`Caught a ${sp.name}, ${f.kg.toFixed(2)} kilograms, worth ${f.value} coins. Catch number ${state.catches}.`);
}

function loseFish(reason) {
  breakStreak();
  sound.snap();
  if (state.fight) particles.splash(state.fight.x, WATER_Y, 1.1);
  toast(reason);
  state.fight = null;
  state.mode = 'aim';
}

// ---------------------------------------------------------------- update
function update(dt) {
  state.time += dt;
  state.toastT += dt;
  particles.update(dt);
  if (state.paused || state.overlay) return;

  if (state.mode !== 'title' && state.mode !== 'dayend') {
    state.hour += dt * (DAY_END - DAY_START) / DAY_SECONDS;
    const w = weatherAt(state.hour);
    if (w !== state.weather) {
      state.weather = w;
      if (w === 'rain') toast('A shower rolls over the bay…');
      if (w === 'rainbow') toast('The shower passes — a rainbow over the lighthouse!');
    }
    if (state.hour >= DAY_END) {
      state.hour = DAY_END;
      state.mode = 'dayend';
      state.fight = null; state.wait = null;
      sound.dayEnd();
      announce('Dusk. The fishing day is over.');
      return;
    }
  }

  switch (state.mode) {
    case 'charging': {
      state.power += state.chargeDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
      if (state.power <= 0.05) { state.power = 0.05; state.chargeDir = 1; }
      break;
    }
    case 'flying': {
      const b = state.bobber;
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      state.castAnim += dt;
      if (b.y >= WATER_Y && b.vy > 0) {
        b.x = clamp(b.x, 520, 1210);
        landBobber();
      }
      break;
    }
    case 'waiting': {
      const w = state.wait;
      if (!w) break;
      w.t += dt;
      // The fish glides in under the bobber, visible the whole way.
      const targetX = state.bobber.x + Math.sin(state.time * 1.4) * 26;
      const targetY = WATER_Y + 74 + Math.sin(state.time * 2.1) * 12;
      const ease = clamp(dt * (0.5 + w.t / w.biteAt), 0, 1);
      w.fishX = lerp(w.fishX, targetX, ease);
      w.fishY = lerp(w.fishY, targetY, ease);
      if (w.t > w.biteAt - 1.5 && w.phase === 'approach') {
        w.phase = 'nibble';
        w.nibbleT = 0;
      }
      if (w.phase === 'nibble') {
        w.nibbleT += dt;
        if (w.nibbleT > 0.55) {
          w.nibbleT = 0;
          w.nibbles += 1;
          sound.plip();
          particles.ripple(state.bobber.x, WATER_Y, 0.55);
          if (w.nibbles >= 3) {
            state.mode = 'bite';
            w.biteWindow = 0.95 + state.upgrades.bait * 0.12;
            sound.bite();
            particles.splash(state.bobber.x, WATER_Y, 0.7);
          }
        }
      }
      break;
    }
    case 'bite': {
      const w = state.wait;
      if (!w) { state.mode = 'aim'; break; }
      w.biteWindow -= dt;
      w.fishX = state.bobber.x;
      w.fishY = WATER_Y + 52;
      if (w.biteWindow <= 0) {
        toast('It spat the hook — strike faster next time!');
        scareFish();
      }
      break;
    }
    case 'fight': updateFight(dt); break;
    case 'caught': {
      state.caughtT += dt;
      if (state.caughtT > 3.4) { state.mode = 'aim'; state.caught = null; }
      break;
    }
    default: break;
  }
}

function updateFight(dt) {
  const f = state.fight;
  const rod = state.upgrades.rod;
  const line = state.upgrades.line;
  f.reeling = state.held || keys.has(' ');

  // Surge cycle: telegraphed runs where reeling spikes the tension.
  f.surgeT -= dt;
  if (!f.surging && f.surgeT <= 0) {
    f.surging = true;
    f.surgeDur = rng.float(0.9, 1.7) * (0.6 + f.species.fight);
    sound.splash(false);
    particles.bubbles(f.x, f.y, 8);
  }
  if (f.surging) {
    f.surgeDur -= dt;
    if (f.surgeDur <= 0) {
      f.surging = false;
      f.surgeT = rng.float(1.4, 2.8) / (0.5 + f.species.fight);
      f.stamina = clamp(f.stamina - 0.16, 0.08, 1);
    }
  }

  const fightPower = f.species.fight * f.stamina;
  if (f.reeling) {
    const gain = (f.surging ? 0.62 : 0.3) * (0.55 + fightPower) / (1 + rod * 0.32);
    f.tension = clamp(f.tension + gain * dt, 0, 1.15);
    if (!f.surging) f.distance -= dt * (0.16 + rod * 0.02) * (1.25 - fightPower * 0.7);
    state.reelClickT -= dt;
    if (state.reelClickT <= 0) { sound.reelClick(); state.reelClickT = 0.09; }
  } else {
    f.tension = clamp(f.tension - dt * (f.surging ? 0.34 : 0.52), 0, 1.15);
    f.distance += dt * (f.surging ? 0.075 * (0.5 + fightPower) : 0.012);
  }
  if (f.surging && !f.reeling) f.distance += dt * 0.02;
  f.distance = clamp(f.distance, 0, 1.12);

  if (f.tension > 0.82) {
    f.snapWarn += dt;
    sound.tensionCreak(f.tension);
    if (f.snapWarn > 0.55 + line * 0.45) {
      loseFish('The line snapped! Ease off during surges.');
      return;
    }
  } else f.snapWarn = Math.max(0, f.snapWarn - dt * 2);

  if (f.tension < 0.06 && f.distance > 0.3) {
    f.slackWarn += dt;
    if (f.slackWarn > 2.6) {
      loseFish('Too much slack — it shook the hook free.');
      return;
    }
  } else f.slackWarn = 0;

  // Fish position: drawn in toward the pier, leaping when close & lively.
  const targetX = lerp(500, 1120, f.distance);
  f.x = lerp(f.x, targetX, clamp(dt * 3.2, 0, 1));
  f.leapT += dt;
  const leapCycle = 2.6;
  const lt = (f.leapT % leapCycle) / leapCycle;
  const leaping = f.distance < 0.62 && lt < 0.34;
  if (leaping) {
    const p = lt / 0.34;
    f.y = WATER_Y + 30 - Math.sin(p * Math.PI) * 150;
    if (p < 0.06 || p > 0.94) particles.splash(f.x, WATER_Y, 0.8);
  } else {
    f.y = WATER_Y + 66 + Math.sin(state.time * 3.1) * 16 + f.distance * 60;
  }
  f.leaping = leaping;
  f.leapP = leaping ? lt / 0.34 : 0;
  if (rng.chance(dt * 2.2)) particles.bubbles(f.x, f.y, 3);

  if (f.distance <= 0.015) landCatch();
  else if (f.distance >= 1.1) loseFish('It ran to deep water and was gone.');
}

// ---------------------------------------------------------------- draw
function currentPose() {
  switch (state.mode) {
    case 'charging': return 'charging';
    case 'flying': return 'casting';
    case 'waiting': case 'bite': return 'waiting';
    case 'fight': return 'fighting';
    case 'caught': return 'caught';
    default: return 'idle';
  }
}

function draw() {
  const r = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr);
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b2a3a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);

  const frozen = !!shot;
  drawSky(ctx, state.hour, state.time, decor);
  drawWater(ctx, state.hour, state.time, decor, frozen ? 0 : 1 / 60);

  const pose = currentPose();
  const bend = state.mode === 'fight' && state.fight ? clamp(state.fight.tension, 0, 1) : 0;
  const geo = rodGeometry(pose, {
    angle: state.mode === 'flying' ? -0.35 : state.angle,
    bend, time: state.time, charge: state.power,
  });

  drawPier(ctx, state.time, state.hour);
  drawFisher(ctx, {
    time: state.time, pose, charge: state.mode === 'charging' ? state.power : 0,
    lean: state.mode === 'fight' ? -0.5 - bend * 0.5 : state.mode === 'charging' ? -0.4 : 0.15,
  });
  drawRod(ctx, geo, bend);
  drawLineAndTackle(geo, bend);
  particles.draw(ctx);

  if (state.mode === 'title') {
    drawTitle(ctx, state.time);
    return;
  }
  state.buttons = drawTopHud(ctx, state);
  if (!state.overlay) {
    drawModeHud(geo);
    drawControlsHint(ctx);
  }

  if (state.overlay === 'log') drawLogPanel(ctx, state, W / 2 - 400, 100, 800, 528);
  if (state.overlay === 'shop') state.shopButtons = drawShopPanel(ctx, state, W / 2 - 400, 100, 800, 528);
  if (state.overlay === 'logshop') {
    drawLogPanel(ctx, state, 40, 100, 596, 528);
    state.shopButtons = drawShopPanel(ctx, state, 644, 100, 596, 528);
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(12,36,54,0.45)';
    ctx.fillRect(0, 0, W, H);
    drawPrompt(ctx, 'Paused — press P or click Resume', 'the tide waits for no one (except now)');
  }
  if (state.mode === 'dayend') drawDayEnd(ctx, state);
}

function drawLineAndTackle(geo, bend) {
  const mode = state.mode;
  if (mode === 'aim' || mode === 'charging' || mode === 'title') {
    // Bobber dangling from the tip, ready.
    const dangle = { x: geo.tip.x + Math.sin(state.time * 2.2) * 5, y: geo.tip.y + 64 };
    drawLine(ctx, geo.tip, dangle, { slack: 0.12 });
    drawBobber(ctx, dangle.x, dangle.y + 8, 0, state.time);
    if (mode === 'aim') drawAimArc(geo);
    return;
  }
  if (mode === 'flying') {
    drawLine(ctx, geo.tip, state.bobber, { slack: 0.3 });
    drawBobber(ctx, state.bobber.x, state.bobber.y, 0, state.time);
    return;
  }
  if (mode === 'waiting' || mode === 'bite') {
    const w = state.wait;
    // The approaching fish, drawn under the surface, nose to the bobber.
    if (w) {
      const sp = w.rolled.species;
      const flip = w.fishX > state.bobber.x;
      drawFish(ctx, sp, {
        x: w.fishX, y: w.fishY, flip,
        swim: state.time * 7, bend: Math.sin(state.time * 3) * 0.12,
      });
      // Hook and bait dangling below the bobber.
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(state.bobber.x, WATER_Y + 4);
      ctx.lineTo(state.bobber.x, WATER_Y + 44);
      ctx.stroke();
      ctx.fillStyle = '#f6b73c';
      ctx.beginPath(); ctx.arc(state.bobber.x, WATER_Y + 48, 5, 0, 6.283); ctx.fill();
      ctx.restore();
    }
    drawLine(ctx, geo.tip, { x: state.bobber.x, y: WATER_Y - 16 }, { slack: 0.55 });
    const dip = mode === 'bite' ? 9 : (w && w.phase === 'nibble' ? Math.sin(state.time * 14) * 3.5 : 0);
    drawBobber(ctx, state.bobber.x, WATER_Y, dip, state.time);
    if (mode === 'bite') drawBitePrompt(ctx, state.bobber.x, WATER_Y, state.time);
    return;
  }
  if (mode === 'fight' && state.fight) {
    const f = state.fight;
    const mouth = { x: f.x - f.species.len * 0.46, y: f.y };
    drawLine(ctx, geo.tip, mouth, { tension: clamp(f.tension, 0, 1), slack: 0.25 });
    drawFish(ctx, f.species, {
      x: f.x, y: f.y, flip: true,
      angle: f.leaping ? lerp(0.85, -0.75, f.leapP || 0) : Math.sin(state.time * 4) * 0.14,
      swim: state.time * 11,
      bend: Math.sin(state.time * 6.5) * (f.surging ? 0.55 : 0.3),
    });
    // Hook glint at the mouth.
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath(); ctx.arc(mouth.x, mouth.y, 3.4, 0, 6.283); ctx.fill();
    return;
  }
  if (mode === 'caught' && state.caught) {
    // The prize hangs from the line over the pier, dripping and gleaming.
    const hang = { x: 508, y: 300 + Math.sin(state.time * 2.6) * 6 };
    drawLine(ctx, geo.tip, { x: hang.x - state.caught.species.len * 0.4, y: hang.y - 6 }, { tension: 0.4, slack: 0.1 });
    drawFish(ctx, state.caught.species, {
      x: hang.x, y: hang.y, flip: true, angle: 0.5,
      swim: state.time * 9, bend: Math.sin(state.time * 7) * 0.35,
    });
  }
}

function drawAimArc(geo) {
  // Dotted preview of a medium cast, so aiming feels fair.
  ctx.save();
  ctx.fillStyle = 'rgba(255,247,230,0.75)';
  let x = geo.tip.x, y = geo.tip.y;
  let vx = Math.cos(state.angle) * 740, vy = Math.sin(state.angle) * 740;
  for (let i = 0; i < 26; i++) {
    const dt = 0.055;
    vy += 900 * dt; x += vx * dt; y += vy * dt;
    if (y > WATER_Y) break;
    if (i % 2 === 0) {
      ctx.globalAlpha = 0.75 - i * 0.024;
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 6.283); ctx.fill();
    }
  }
  ctx.restore();
}

function drawModeHud(geo) {
  switch (state.mode) {
    case 'aim':
      drawPrompt(ctx, 'Hold SPACE or mouse to cast', '↑ ↓ or mouse height trims the angle — farther water, grander fish');
      break;
    case 'charging':
      drawPowerMeter(ctx, state.power, state.angle);
      drawPrompt(ctx, 'Release to cast!', state.power > 0.85 ? 'full send — deep water!' : 'power is building…');
      break;
    case 'flying':
      drawPrompt(ctx, 'Away she goes…');
      break;
    case 'waiting': {
      const nibbling = state.wait && state.wait.phase === 'nibble';
      drawPrompt(ctx, nibbling ? 'Nibble… nibble… wait for the “!”' : 'Watch the water — something is coming',
        'strike too early and it spooks');
      break;
    }
    case 'bite':
      drawPrompt(ctx, 'STRIKE! Press SPACE / click NOW!', '', true, state.time);
      break;
    case 'fight':
      if (state.fight) drawFightHud(ctx, state.fight, state.time, state.streak);
      drawPrompt(ctx,
        state.fight && state.fight.surging ? 'It surges — EASE OFF the reel!' : 'Hold SPACE / mouse to reel it in',
        'keep tension out of the red, never let it go slack',
        !!(state.fight && state.fight.surging), state.time);
      break;
    case 'caught':
      if (state.caught) drawCatchBanner(ctx, state.caught, state.catches, state.caughtT);
      drawPrompt(ctx, 'Logged! Cast again, or press L / B', 'sell the basket at the shop before dusk');
      break;
    default:
      break;
  }
  void geo;
}

// ---------------------------------------------------------------- shots
// Staged frozen frames for the dossier: a plausible mid-day state with the
// catch counted, coins in hand and the brief's every element on screen.
function seedLog(entries) {
  state.log = {};
  state.catches = 0;
  state.basketValue = 0;
  state.basketCount = 0;
  for (const [id, count, bestKg] of entries) {
    const sp = speciesById(id);
    const total = Math.round(sp.value * count * (0.7 + bestKg * 0.5));
    state.log[id] = { count, bestKg, totalValue: total };
    state.catches += count;
    state.basketValue += total;
    state.basketCount += count;
  }
}

function stageShot(name) {
  state.time = 14.25;
  if (name === 'leap') {
    state.hour = 11.7;
    state.streak = 4; state.bestStreak = 4;
    state.coins = 184; state.earned = 260;
    seedLog([['pebble', 3, 0.82], ['ember', 2, 0.36], ['brine', 1, 1.9], ['lantern', 1, 0.95]]);
    state.mode = 'fight';
    const sp = speciesById('sunperch');
    state.fight = {
      species: sp, kg: 5.42, value: 412, distance: 0.34, tension: 0.68,
      stamina: 0.55, surging: true, surgeT: 9, surgeDur: 9, reeling: false,
      leapT: 0.4, x: 812, y: 292, leaping: true, leapP: 0.46, snapWarn: 0, slackWarn: 0,
    };
    particles.splash(812, WATER_Y, 1.6);
    particles.sparkles(812, 300, 16);
  } else if (name === 'cast') {
    state.hour = 7.35;
    state.streak = 2; state.bestStreak = 2;
    state.coins = 96; state.earned = 70;
    seedLog([['mote', 2, 0.24], ['pebble', 1, 0.61]]);
    state.mode = 'bite';
    state.bobber = { x: 902, y: WATER_Y, vx: 0, vy: 0, landedX: 902 };
    const sp = speciesById('coral');
    state.wait = {
      rolled: { species: sp, kg: 1.34, value: 71 }, phase: 'bite', t: 5,
      biteAt: 5, biteWindow: 0.8, fishX: 902, fishY: WATER_Y + 56, nibbles: 3,
    };
    particles.ripple(902, WATER_Y, 1.1);
    particles.bubbles(902, WATER_Y + 60, 8);
  } else if (name === 'fight') {
    state.hour = 15.6; // just after the shower: rainbow over the bay
    state.streak = 3; state.bestStreak = 3; state.weather = 'rainbow';
    state.coins = 231; state.earned = 340;
    seedLog([['kelp', 2, 1.18], ['brine', 2, 2.05], ['violet', 1, 2.7], ['ember', 1, 0.31]]);
    state.mode = 'fight';
    const sp = speciesById('storm');
    state.fight = {
      species: sp, kg: 4.86, value: 238, distance: 0.52, tension: 0.86,
      stamina: 0.62, surging: true, surgeT: 9, surgeDur: 9, reeling: true,
      leapT: 1.6, x: 884, y: WATER_Y + 108, leaping: false, leapP: 0, snapWarn: 0.2, slackWarn: 0,
    };
    particles.bubbles(884, WATER_Y + 108, 12);
    particles.splash(884, WATER_Y, 0.9);
  } else if (name === 'log') {
    state.hour = 18.05;
    state.streak = 5; state.bestStreak = 5;
    state.coins = 318; state.earned = 512;
    seedLog([
      ['mote', 3, 0.27], ['pebble', 2, 0.84], ['ember', 2, 0.38], ['kelp', 1, 1.22],
      ['lantern', 1, 1.02], ['brine', 2, 2.14], ['coral', 1, 1.47], ['saffron', 1, 3.36],
    ]);
    state.upgrades = { rod: 1, bait: 1, line: 0 };
    state.mode = 'aim';
    state.overlay = 'logshop';
  } else if (name === 'title') {
    state.hour = 8.2;
    state.mode = 'title';
  }
  // Settle particles into a photogenic arrangement.
  for (let i = 0; i < 14; i++) particles.update(1 / 30);
}

if (shot) stageShot(shot);

// ---------------------------------------------------------------- loop
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!shot) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

announce('Tideglass Pier. Press space or click to start the fishing day.');
