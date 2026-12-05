// EMBERLINE DRIFT — the world: two regions, stations, asteroids, the gate.
// The near Verge holds 7 procedurally named worlds and 2 refuel stations;
// the Hollow Deep holds 4 richer worlds behind a locked gate. Planets are
// generated per run (names.js), so the chart is never the same twice.
import { WORLD, ASTEROID, ATLAS_NEAR, ATLAS_DEEP, SURVEY } from './config.js';
import { makeRng, planetName, pickBiome, makeTerrain } from './names.js';

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const used = new Set();
  const uniqueName = () => {
    let n = planetName(rng);
    while (used.has(n)) n = planetName(rng);
    used.add(n);
    return n;
  };
  const scatter = (x0, x1, y0, y1, others, minGap) => {
    for (let tries = 0; tries < 200; tries++) {
      const x = x0 + rng() * (x1 - x0);
      const y = y0 + rng() * (y1 - y0);
      if (others.every((o) => Math.hypot(o.x - x, o.y - y) > minGap)) return { x, y };
    }
    return { x: x0 + rng() * (x1 - x0), y: y0 + rng() * (y1 - y0) };
  };

  const planets = [];
  // Near region: 7 worlds spread west of the gate.
  for (let i = 0; i < ATLAS_NEAR; i++) {
    const pos = scatter(220, WORLD.gateX - 260, 220, WORLD.height - 220, planets, 380);
    const deep = false;
    const biome = pickBiome(rng, deep);
    planets.push({
      id: `near-${i}`, name: uniqueName(), deep, biome,
      terrain: makeTerrain(rng, biome),
      x: pos.x, y: pos.y, radius: 52 + rng() * 34,
      amount: SURVEY.nearMin + Math.floor(rng() * (SURVEY.nearMax - SURVEY.nearMin + 1)),
      scanned: false, surveyed: false,
    });
  }
  // Deep region: 4 richer worlds east of the gate, mostly crystal biome.
  for (let i = 0; i < ATLAS_DEEP; i++) {
    const pos = scatter(WORLD.gateX + 220, WORLD.width - 220, 220, WORLD.height - 220, planets, 380);
    const biome = pickBiome(rng, true);
    planets.push({
      id: `deep-${i}`, name: uniqueName(), deep: true, biome,
      terrain: makeTerrain(rng, biome),
      x: pos.x, y: pos.y, radius: 56 + rng() * 36,
      amount: SURVEY.deepMin + Math.floor(rng() * (SURVEY.deepMax - SURVEY.deepMin + 1)),
      scanned: false, surveyed: false,
    });
  }

  // Two refuel stations in the near region; none in the Deep — the long
  // jump out there is a real fuel decision, and the way back costs fuel too.
  const stations = [
    { id: 'anchorage', name: 'Anchorage Station', x: 320, y: 420, radius: 46 },
    { id: 'waypoint', name: 'Waypoint Kess', x: 2350, y: 1980, radius: 46 },
  ];

  const asteroids = [];
  for (let i = 0; i < ASTEROID.count; i++) {
    asteroids.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height,
      radius: ASTEROID.minRadius + rng() * (ASTEROID.maxRadius - ASTEROID.minRadius),
      spin: rng() * Math.PI * 2, spinRate: (rng() - 0.5) * 1.2,
    });
  }

  // Starfield backdrop, fixed per run.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, r: 0.6 + rng() * 1.8, tw: rng() * Math.PI * 2 });
  }

  return {
    seed, width: WORLD.width, height: WORLD.height, planets, stations, asteroids, stars,
    surveyedCount: 0, atlasSize: ATLAS_NEAR + ATLAS_DEEP,
    deepOpen: false,
    // The gate: a locked jump ring on the chart's east edge.
    gate: { x: WORLD.gateX, y: WORLD.height / 2, radius: 90, open: false },
  };
}

/** Worlds the ship may currently reach: deep worlds stay hidden until the gate opens. */
export function reachablePlanets(world) {
  return world.planets.filter((p) => !p.deep || world.deepOpen);
}

/** Nearest station within docking range, or null. */
export function nearestStation(world, x, y, range) {
  let best = null; let bestD = Infinity;
  for (const s of world.stations) {
    const d = Math.hypot(s.x - x, s.y - y) - s.radius;
    if (d < range && d < bestD) { best = s; bestD = d; }
  }
  return best;
}

/** Is the ship close enough to the gate to open it? */
export function nearGate(world, x, y) {
  return Math.hypot(world.gate.x - x, world.gate.y - y) < world.gate.radius + 160;
}
