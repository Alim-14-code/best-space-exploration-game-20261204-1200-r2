// EMBERLINE DRIFT — demo staging for screenshots. Each ?shot= scene stages
// a readable moment of the real game (same world, same rules, same HUD):
// a scan mid-flight, the upgrade shop at a station, the deep sector open,
// and the completed Atlas. Screenshots are taken from these live frames.
import { SCREEN_PLAY, SCREEN_WIN } from './render.js';
import { logFind, showBanner, surveyTarget } from './scan.js';
import { ECONOMY } from './config.js';

function parkNear(game, planet, distance) {
  game.ship.x = planet.x - planet.radius - distance;
  game.ship.y = planet.y + 30;
  game.ship.vx = 40;
  game.ship.vy = -8;
  game.ship.angle = Math.atan2(planet.y - game.ship.y, planet.x - game.ship.x);
  game.ship.thrusting = true;
  return planet;
}

function surveyMany(game, planets) {
  for (const p of planets) {
    if (p.surveyed) continue;
    p.surveyed = true; p.scanned = true;
    game.discovery.data += p.amount;
    game.world.surveyedCount += 1;
    logFind(game.discovery, `SURVEYED ${p.name} — +${p.amount} DATA. Atlas ${game.world.surveyedCount}/${game.world.atlasSize}.`);
  }
}

/** Stage the named demo scene on a fresh game and return the screen to draw. */
export function stageShot(name, game) {
  game.screen = SCREEN_PLAY;
  const near = game.world.planets.filter((p) => !p.deep);
  const deep = game.world.planets.filter((p) => p.deep);
  if (name === 'upgrade') {
    // Docked at Anchorage: shop open, data banked, log full.
    surveyMany(game, near.slice(0, 3));
    const st = game.world.stations[0];
    // Park inside docking range (centre distance < station radius + 60)
    // so the frame loop keeps the ship docked and the shop stays open.
    game.ship.x = st.x + 70;
    game.ship.y = st.y + 30;
    game.ship.vx = 0; game.ship.vy = 0; game.ship.angle = Math.PI;
    game.ship.fuel = 52; game.ship.hull = 88;
    game.dockedStation = st;
    game.shopOpen = true;
    game.shopRows = game.shopRows || [];
    logFind(game.discovery, 'DOCKED — Anchorage Station. Refuel and upgrades available.');
    showBanner(game.discovery, 'ANCHORAGE STATION', 'Spend survey data — engine, tank, scanner, plating', 30);
    return SCREEN_PLAY;
  }
  if (name === 'deep') {
    // Gate open: ship beside a crystal deep world, scan ring out, log full.
    surveyMany(game, near.slice(0, 5));
    game.discovery.data = Math.max(game.discovery.data - ECONOMY.gateDataCost, 12);
    game.world.deepOpen = true;
    game.world.gate.open = true;
    const p = deep[0];
    p.scanned = true;
    parkNear(game, p, 300);
    game.freezePulse = true;
    game.discovery.scanPulse = { x: game.ship.x, y: game.ship.y, radius: 320, maxRadius: 800, age: 0.35 };
    game.ship.fuel = 64; game.ship.hull = 91;
    logFind(game.discovery, 'DEEP SECTOR OPEN — The Hollow Deep is charted: 4 new worlds, crystal spires.');
    logFind(game.discovery, `SCAN — ${p.name}: Crystal world, singing spires, resonant shards blind sensors.`);
    showBanner(game.discovery, 'THE HOLLOW DEEP', 'New worlds beyond the gate — survey data pays double out here', 30);
    game.discovery.banner.age = 0.8;
    return SCREEN_PLAY;
  }
  if (name === 'atlas') {
    // Victory: every world surveyed, Atlas complete, full log.
    surveyMany(game, near);
    game.world.deepOpen = true;
    game.world.gate.open = true;
    surveyMany(game, deep);
    game.ship.x = 2100; game.ship.y = 1300;
    game.ship.vx = 0; game.ship.vy = 0; game.ship.angle = -0.4;
    game.ship.thrusting = false;
    game.ship.fuel = 41; game.ship.hull = 76;
    game.sol = 6;
    game.screen = SCREEN_WIN;
    showBanner(game.discovery, 'ATLAS COMPLETE', 'All eleven worlds charted. The Emberline is yours, Captain.', 30);
    game.discovery.banner.age = 1;
    return SCREEN_WIN;
  }
  // scan (default / cover): ship mid-flight beside a distinctive planet,
  // scan rings active, log lines visible, fuel + data in the HUD.
  const p = near[0];
  p.scanned = true;
  parkNear(game, p, 330);
  game.freezePulse = true;
  game.discovery.scanPulse = { x: game.ship.x, y: game.ship.y, radius: 300, maxRadius: 800, age: 0.35 };
  game.ship.fuel = 81; game.ship.hull = 94;
  logFind(game.discovery, `SCAN — ${p.name}: deposit found, survey it with E to bank DATA.`);
  logFind(game.discovery, 'TIP — Survey data buys upgrades at stations and opens the deep gate.');
  return SCREEN_PLAY;
}
