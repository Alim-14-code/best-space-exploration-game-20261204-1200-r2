// EMBERLINE DRIFT — scan, survey and the discovery log. A scan answers with
// a visible pulse ring and a log line; a survey banks survey data, the
// currency that buys upgrades, fuel and the deep sector. The log is always
// on screen: it is the record of what was found.
import { SCAN, SURVEY } from './config.js';
import { BIOMES } from './names.js';

export function makeDiscovery() {
  return {
    data: 0,           // survey data: the currency
    log: [],           // newest first, capped
    banner: null,      // { title, sub, age, ttl }
    scanPulse: null,   // { x, y, radius, age }
    scanCooldown: 0,
    surveyProgress: 0, // 0..1 hold-to-survey progress on the nearest world
  };
}

export function logFind(discovery, line) {
  discovery.log.unshift(line);
  if (discovery.log.length > 7) discovery.log.length = 7;
}

export function showBanner(discovery, title, sub, ttl = 4) {
  discovery.banner = { title, sub, age: 0, ttl };
}

/** Fire a scan pulse: costs fuel, reveals worlds in range, logs what it finds. */
export function fireScan(game) {
  const d = game.discovery;
  if (d.scanCooldown > 0 || game.ship.fuel < SCAN.cost) return false;
  const range = SCAN.radius * (game.ship.upgrades.scanner ? 1.6 : 1);
  game.ship.fuel -= SCAN.cost;
  d.scanCooldown = SCAN.cooldown;
  d.scanPulse = { x: game.ship.x, y: game.ship.y, radius: 0, maxRadius: range, age: 0 };
  const found = game.world.planets.filter((p) => !p.scanned && (!p.deep || game.world.deepOpen)
    && Math.hypot(p.x - game.ship.x, p.y - game.ship.y) < range + p.radius);
  for (const p of found) {
    p.scanned = true;
    const b = BIOMES[p.biome];
    logFind(d, `SCAN — ${p.name}: ${b.label} world, ${b.note}. ${b.hazard}.`);
  }
  if (found.length === 0) logFind(d, 'SCAN — Nothing new in range. Push further out.');
  return true;
}

/** Nearest unscanned-in-range world the ship can survey right now. */
export function surveyTarget(game) {
  const range = SURVEY.range * (game.ship.upgrades.scanner ? 1.4 : 1);
  let best = null; let bestD = Infinity;
  for (const p of game.world.planets) {
    if (p.surveyed || (p.deep && !game.world.deepOpen)) continue;
    const d = Math.hypot(p.x - game.ship.x, p.y - game.ship.y) - p.radius;
    if (d < range && d < bestD) { best = p; bestD = d; }
  }
  return best;
}

/**
 * Hold-to-survey: call every frame while E is held near a world. Fills
 * surveyProgress; at 1 the survey lands, banks data and changes the next
 * move — data buys upgrades, fuel and the deep gate.
 */
export function stepSurvey(game, holding, dt) {
  const d = game.discovery;
  const target = surveyTarget(game);
  if (!holding || !target) { d.surveyProgress = 0; return null; }
  d.surveyProgress = Math.min(1, d.surveyProgress + dt / 1.6);
  if (d.surveyProgress < 1) return null;
  d.surveyProgress = 0;
  target.surveyed = true;
  target.scanned = true;
  game.world.surveyedCount += 1;
  d.data += target.amount;
  const b = BIOMES[target.biome];
  logFind(d, `SURVEYED ${target.name} — +${target.amount} DATA. ${b.label} world charted. Atlas ${game.world.surveyedCount}/${game.world.atlasSize}.`);
  showBanner(d, `${target.name.toUpperCase()} SURVEYED`, `+${target.amount} survey data — ${game.world.atlasSize - game.world.surveyedCount} worlds left in the Atlas`);
  return target;
}

export function stepDiscovery(game, dt) {
  const d = game.discovery;
  d.scanCooldown = Math.max(0, d.scanCooldown - dt);
  // Staged screenshot scenes freeze the pulse + banner so the frame the
  // camera takes is the frame that was staged, not one that aged out.
  if (game.freezePulse) return;
  if (d.scanPulse) {
    d.scanPulse.age += dt;
    d.scanPulse.radius = Math.min(d.scanPulse.maxRadius, d.scanPulse.age * 900);
    if (d.scanPulse.age > 1.2) d.scanPulse = null;
  }
  if (d.banner) {
    d.banner.age += dt;
    if (d.banner.age > d.banner.ttl) d.banner = null;
  }
}
