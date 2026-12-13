// rng.js — deterministic seeded randomness (mulberry32).
// Every ripple, cloud and fish is dealt from one seed, so ?seed=N replays
// the exact same day and screenshots are reproducible frame for frame.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed = 7) {
    this.seed = seed;
    this.next = mulberry32(seed);
  }
  float(lo = 0, hi = 1) { return lo + this.next() * (hi - lo); }
  int(lo, hi) { return Math.floor(this.float(lo, hi + 1)); }
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  /** Weighted pick: items carry a numeric `weight`. */
  weighted(items) {
    let total = 0;
    for (const it of items) total += it.weight;
    let roll = this.next() * total;
    for (const it of items) {
      roll -= it.weight;
      if (roll <= 0) return it;
    }
    return items[items.length - 1];
  }
  sign() { return this.next() < 0.5 ? -1 : 1; }
}

export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const raw = parseInt(q.get('seed') ?? '7', 10);
  return Number.isFinite(raw) ? raw : 7;
}
export function shotFromUrl() {
  return new URLSearchParams(location.search).get('shot');
}
