// config.js — stage geometry, palette and tuning for Tideglass Pier.
// The whole game is drawn in a fixed 1280x720 logical stage and letterboxed
// to the window, so a cast, a screenshot and a judge all see the same pier.

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;          // the surface line everything hangs from
export const PIER_END = 452;         // right-hand end of the wooden pier
export const DECK_Y = 412;           // top face of the pier planks
export const FISHER_X = 352;         // where the fisher stands
export const DAY_START = 6;          // 06:00, first light
export const DAY_END = 19.5;         // 19:30, last light
export const DAY_SECONDS = 480;      // a full day in eight real minutes

export const PALETTE = {
  ink: '#17303d',
  inkSoft: 'rgba(23,48,61,0.72)',
  paper: '#fff7e6',
  paperDim: '#f3e3c2',
  gold: '#f6b73c',
  goldDeep: '#d98a1f',
  coral: '#ef6f5c',
  teal: '#1d7a8c',
  tealDeep: '#0f4c63',
  leaf: '#4d8f5a',
  wood: '#8a5a33',
  woodDark: '#65401f',
  woodLight: '#b07a45',
};

export const FONT = {
  title: '700 84px Georgia, "Times New Roman", serif',
  heading: '700 34px Georgia, "Times New Roman", serif',
  headingSmall: '700 24px Georgia, "Times New Roman", serif',
  body: '600 19px "Trebuchet MS", Verdana, sans-serif',
  bodySmall: '600 16px "Trebuchet MS", Verdana, sans-serif',
  tiny: '700 13px "Trebuchet MS", Verdana, sans-serif',
  big: '800 44px "Trebuchet MS", Verdana, sans-serif',
};

// Sky keyframes through the day: [hour, top, horizon, sun, waterTop, waterDeep]
export const SKY_KEYS = [
  [6.0, '#7fb2d9', '#ffd9a0', '#ffb35c', '#3d93a8', '#14506b'],
  [8.0, '#5fb6dd', '#cdeef2', '#ffd66e', '#2f9db4', '#14607c'],
  [12.0, '#4aa8de', '#d8f4f7', '#ffe98a', '#25a7bd', '#116b86'],
  [16.0, '#5aa3d6', '#f7e3b0', '#ffd166', '#2b93a8', '#145a74'],
  [18.2, '#6d7fc0', '#ffb27d', '#ff8c52', '#337f96', '#164e68'],
  [19.5, '#3c4a7d', '#e88a6d', '#ff7a4d', '#26657e', '#0f3d55'],
];

export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

export function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], t)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Interpolated sky/water colours for a given hour of the day. */
export function skyAt(hour) {
  const keys = SKY_KEYS;
  if (hour <= keys[0][0]) return row(keys[0]);
  for (let i = 1; i < keys.length; i++) {
    if (hour <= keys[i][0]) {
      const t = (hour - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
      const a = keys[i - 1], b = keys[i];
      return {
        top: mixHex(a[1], b[1], t), horizon: mixHex(a[2], b[2], t),
        sun: mixHex(a[3], b[3], t), waterTop: mixHex(a[4], b[4], t),
        waterDeep: mixHex(a[5], b[5], t),
      };
    }
  }
  return row(keys[keys.length - 1]);
  function row(k) {
    return { top: k[1], horizon: k[2], sun: k[3], waterTop: k[4], waterDeep: k[5] };
  }
}

/** Sun position: an arc from the left hills to the right horizon. */
export function sunAt(hour) {
  const t = clamp((hour - DAY_START) / (DAY_END - DAY_START), 0, 1);
  return {
    x: lerp(210, 1080, t),
    y: 392 - Math.sin(t * Math.PI) * 268,
    t,
  };
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(255,247,230,0.96)') {
  ctx.save();
  ctx.shadowColor = 'rgba(10,35,50,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(101,64,31,0.55)';
  ctx.stroke();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 13);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(101,64,31,0.25)';
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function pill(ctx, x, y, w, h, fill) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
