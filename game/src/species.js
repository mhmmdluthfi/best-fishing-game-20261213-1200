// species.js — the twelve original fish of Tideglass Bay, plus the junk.
// Each species carries its own silhouette recipe (body, tail, fin, pattern)
// so the painted fish in fish-draw.js are all recognisably different.

export const RARITY = {
  common:    { label: 'Common',    color: '#7a8b93', stars: 1 },
  uncommon:  { label: 'Uncommon',  color: '#4d8f5a', stars: 2 },
  rare:      { label: 'Rare',      color: '#2b7fc1', stars: 3 },
  epic:      { label: 'Epic',      color: '#8b5cc7', stars: 4 },
  legendary: { label: 'Legendary', color: '#d98a1f', stars: 5 },
};

// weight: spawn weight · kg: [min,max] · value: coins per kg-ish · fight: 0..1
// shape: body recipe for the painter · pattern: markings recipe
export const SPECIES = [
  { id: 'mote', name: 'Mote Minnow', rarity: 'common', weight: 30, kg: [0.08, 0.3], value: 6, fight: 0.08,
    len: 52, body: '#b9d6dd', belly: '#eef7f2', fin: '#7fb3bd', pattern: 'speckle', shape: 'slim',
    blurb: 'A silver flicker that schools under the pier.' },
  { id: 'pebble', name: 'Pebble Perch', rarity: 'common', weight: 26, kg: [0.3, 0.9], value: 10, fight: 0.16,
    len: 72, body: '#8fae7c', belly: '#e8efc8', fin: '#5d7f4c', pattern: 'bars', shape: 'round',
    blurb: 'Round, patient, and always near the posts.' },
  { id: 'ember', name: 'Ember Tetra', rarity: 'common', weight: 22, kg: [0.1, 0.4], value: 12, fight: 0.12,
    len: 58, body: '#f2a65a', belly: '#ffe3b3', fin: '#d96f32', pattern: 'stripe', shape: 'slim',
    blurb: 'Glows like a coal when the sun hits the shallows.' },
  { id: 'kelp', name: 'Kelp Darter', rarity: 'uncommon', weight: 17, kg: [0.5, 1.4], value: 18, fight: 0.3,
    len: 92, body: '#3f8f6e', belly: '#cfe8b8', fin: '#256b4e', pattern: 'chevrons', shape: 'long',
    blurb: 'Threads the weed beds and bolts at a shadow.' },
  { id: 'lantern', name: 'Lantern Goby', rarity: 'uncommon', weight: 14, kg: [0.4, 1.1], value: 22, fight: 0.26,
    len: 80, body: '#5b7fc4', belly: '#d7e6ff', fin: '#f6b73c', pattern: 'dots', shape: 'round',
    blurb: 'Carries a little lamp of gold along its flank.' },
  { id: 'brine', name: 'Brine Trout', rarity: 'uncommon', weight: 13, kg: [0.8, 2.2], value: 26, fight: 0.42,
    len: 112, body: '#6fa8b8', belly: '#f2e8d8', fin: '#c96f5a', pattern: 'speckle', shape: 'trout',
    blurb: 'A sea-run trout with coral fins and opinions.' },
  { id: 'coral', name: 'Coral Bannerfish', rarity: 'rare', weight: 9, kg: [0.6, 1.8], value: 44, fight: 0.4,
    len: 96, body: '#f6e3c8', belly: '#fff7e6', fin: '#ef6f5c', pattern: 'banner', shape: 'tall',
    blurb: 'Sails a coral banner over the reef edge.' },
  { id: 'violet', name: 'Violet Rayfin', rarity: 'rare', weight: 7, kg: [1.2, 3.4], value: 58, fight: 0.55,
    len: 128, body: '#7d5fc0', belly: '#d9ccff', fin: '#4c3485', pattern: 'dots', shape: 'long',
    blurb: 'Dusk-purple, with fins like folded silk.' },
  { id: 'saffron', name: 'Saffron Koi', rarity: 'rare', weight: 6, kg: [1.5, 4.2], value: 72, fight: 0.5,
    len: 132, body: '#f8f1de', belly: '#fffaf0', fin: '#e8853d', pattern: 'patches', shape: 'trout',
    blurb: 'Escaped from a garden pond long ago; thrives.' },
  { id: 'storm', name: 'Stormjaw Pike', rarity: 'epic', weight: 4, kg: [2.5, 6.5], value: 110, fight: 0.78,
    len: 168, body: '#46606e', belly: '#c8d8dc', fin: '#22363f', pattern: 'chevrons', shape: 'pike',
    blurb: 'All jaw and temper. Keep the line singing.' },
  { id: 'moon', name: 'Moonmoth Angler', rarity: 'epic', weight: 3, kg: [1.8, 4.8], value: 140, fight: 0.66,
    len: 120, body: '#33415e', belly: '#8fa3c8', fin: '#1d2942', pattern: 'glowdots', shape: 'round',
    blurb: 'Fishes back at you with its own small moon.' },
  { id: 'sunperch', name: 'Gilded Sunperch', rarity: 'legendary', weight: 1.6, kg: [3.2, 7.8], value: 260, fight: 0.9,
    len: 176, body: '#f6b73c', belly: '#fff0c0', fin: '#d96f32', pattern: 'sunrays', shape: 'tall',
    blurb: 'The bay’s old coin of a fish. One a season, if that.' },
];

export const JUNK = [
  { id: 'boot', name: 'Old Boot', rarity: 'common', weight: 3, kg: [0.7, 0.7], value: 1, fight: 0.05,
    len: 70, body: '#6e5136', belly: '#8a6a44', fin: '#4c3822', pattern: 'none', shape: 'boot',
    blurb: 'Left foot. The bay keeps the right one.' },
  { id: 'tin', name: 'Brass Tin', rarity: 'common', weight: 2, kg: [0.3, 0.3], value: 3, fight: 0.04,
    len: 56, body: '#c9a24d', belly: '#e8cd8a', fin: '#9a7a30', pattern: 'none', shape: 'tin',
    blurb: 'Still sealed. Best not to ask.' },
];

export const ALL_CATCHABLE = [...SPECIES, ...JUNK];
export const speciesById = (id) => ALL_CATCHABLE.find((s) => s.id === id);

/**
 * Roll a catch. baitLevel shifts weight toward rarer fish; depth01 is how
 * far out the bobber landed (farther water, grander fish).
 */
export function rollCatch(rng, baitLevel = 0, depth01 = 0.5) {
  const pool = ALL_CATCHABLE.map((s) => {
    const tier = RARITY[s.rarity].stars;
    const boost = 1 + baitLevel * 0.35 * (tier - 1) + depth01 * 0.5 * (tier - 1);
    return { ...s, weight: s.weight * boost };
  });
  const sp = rng.weighted(pool);
  const kg = sp.kg[0] + Math.pow(rng.next(), 1.6) * (sp.kg[1] - sp.kg[0]);
  const value = Math.max(1, Math.round(sp.value * (0.55 + kg * 0.75)));
  return { species: sp, kg: Math.round(kg * 100) / 100, value };
}

export const UPGRADES = [
  { id: 'rod', name: 'Willow Rod', icon: 'rod', max: 3, prices: [60, 140, 300],
    desc: ['A sturdier blank: calmer tension, longer casts.',
           'Cork grip and guides: tension builds 30% slower.',
           'Split-cane masterwork: near-unbreakable feel.'] },
  { id: 'bait', name: 'Honey Bait', icon: 'bait', max: 3, prices: [45, 110, 240],
    desc: ['Fish find the hook sooner, and rarer ones visit.',
           'Glow-midge dressing: bites come faster still.',
           'The old keeper’s recipe. Legends take notice.'] },
  { id: 'line', name: 'Silk Line', icon: 'line', max: 3, prices: [50, 120, 260],
    desc: ['A stronger line forgives a hard surge.',
           'Braided silk: hold through longer runs.',
           'Harbourmaster’s line: almost never snaps.'] },
];
