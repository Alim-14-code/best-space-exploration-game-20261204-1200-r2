// EMBERLINE DRIFT — procedural names and terrain. Every run rolls fresh
// planet names, biomes and surface detail from a seeded random stream, so no
// two charts look identical and no run is "the same survey again".
// All names are invented here; nothing is borrowed from a commercial game.

const FIRST = ['Vel', 'Kor', 'Ash', 'Thren', 'Oss', 'Lum', 'Vey', 'Dra', 'Sil', 'Mor', 'Kel', 'Zan', 'Ith', 'Bra', 'Nor', 'Pel'];
const MID = ['a', 'e', 'i', 'o', 'u', 'ae', 'ia', 'or', 'en', 'al'];
const LAST = ['dor', 'thia', 'mere', 'fall', 'garr', 'nox', 'vane', 'rith', 'holm', 'sara', 'keth', 'lune', 'bor', 'tide', 'wick', 'stone'];

// Three distinct biomes, each with its own palette, hazard and flavour text.
export const BIOMES = {
  verdant: {
    label: 'Verdant', ground: '#2e7d4f', light: '#7dff9a', dark: '#123f27',
    hazard: 'spore clouds scramble the scanner',
    note: 'broadleaf canopy, river deltas, breathable air',
  },
  ember: {
    label: 'Ember', ground: '#b34a1e', light: '#ff9a5c', dark: '#571d08',
    hazard: 'magma storms — hull burns near the surface',
    note: 'basalt plains, lava channels, ashfall',
  },
  frost: {
    label: 'Frost', ground: '#5f8fb0', light: '#bfe9ff', dark: '#1d3a52',
    hazard: 'whiteout winds freeze the thrusters',
    note: 'glacier fields, methane lakes, crystal caves',
  },
  crystal: {
    label: 'Crystal', ground: '#8a5fc0', light: '#d9b8ff', dark: '#33184f',
    hazard: 'resonant shards blind every sensor',
    note: 'singing crystal spires, light wells, hollow ground',
  },
};

/** Mulberry32 seeded random: deterministic per seed, fresh per run. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One invented planet name, e.g. "Veldor" or "Korthia". */
export function planetName(rng) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  return pick(FIRST) + pick(MID) + pick(LAST);
}

/** Pick a biome key; the deep sector skews to crystal. */
export function pickBiome(rng, deep) {
  if (deep) {
    const roll = rng();
    if (roll < 0.55) return 'crystal';
    if (roll < 0.8) return 'ember';
    return 'frost';
  }
  const roll = rng();
  if (roll < 0.4) return 'verdant';
  if (roll < 0.7) return 'ember';
  return 'frost';
}

/** Surface detail for a planet: crater count, ridge bands, ring or moons. */
export function makeTerrain(rng, biome) {
  return {
    biome,
    craters: 3 + Math.floor(rng() * 9),
    bands: 2 + Math.floor(rng() * 4),
    ring: rng() < 0.25,
    moons: rng() < 0.4 ? 1 + Math.floor(rng() * 2) : 0,
    seed: Math.floor(rng() * 1e9),
  };
}
