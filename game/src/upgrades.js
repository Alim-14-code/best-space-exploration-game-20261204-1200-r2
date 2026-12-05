// EMBERLINE DRIFT — the upgrade shop and station refuel. Survey data is
// spent only at stations: upgrades are bought once each, fuel is bought by
// the 10-unit block, and the shop is the reason survey data matters —
// a surveyed world is not just a log line, it is the next engine.
import { UPGRADES, ECONOMY } from './config.js';
import { logFind, showBanner } from './scan.js';

/** Can the pilot buy this upgrade right now? Returns a reason when not. */
export function upgradeState(game, up) {
  if (game.ship.upgrades[up.id]) return { ok: false, why: 'OWNED' };
  if (game.discovery.data < up.cost) return { ok: false, why: `NEED ${up.cost} DATA` };
  return { ok: true, why: `${up.cost} DATA` };
}

/** Buy an upgrade at a station. Returns true when the purchase lands. */
export function buyUpgrade(game, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return false;
  const state = upgradeState(game, up);
  if (!state.ok) return false;
  game.discovery.data -= up.cost;
  game.ship.upgrades[id] = true;
  if (id === 'tank') {
    game.ship.fuelMax += 50;
    game.ship.fuel = Math.min(game.ship.fuelMax, game.ship.fuel + 50);
  }
  if (id === 'hull') {
    game.ship.hullMax += 30;
    game.ship.hull = Math.min(game.ship.hullMax, game.ship.hull + 30);
  }
  logFind(game.discovery, `UPGRADE — ${up.name} installed at ${game.dockedStation?.name ?? 'station'}. ${up.desc}.`);
  showBanner(game.discovery, up.name.toUpperCase(), `${up.desc} — ${game.discovery.data} DATA left`);
  return true;
}

/**
 * Refuel at a docked station: 2 DATA per 10 fuel, up to full. Returns the
 * fuel actually bought (0 when the pilot cannot pay or the tank is full).
 */
export function refuelAtStation(game) {
  const ship = game.ship;
  const missing = Math.ceil(ship.fuelMax - ship.fuel);
  if (missing <= 0) return 0;
  const blocks = Math.ceil(missing / 10);
  const affordable = Math.floor(game.discovery.data / ECONOMY.refuelDataPer10Fuel);
  const buy = Math.min(blocks, affordable);
  if (buy <= 0) return 0;
  const fuel = Math.min(missing, buy * 10);
  const cost = buy * ECONOMY.refuelDataPer10Fuel;
  game.discovery.data -= cost;
  ship.fuel = Math.min(ship.fuelMax, ship.fuel + fuel);
  logFind(game.discovery, `REFUEL — +${fuel} fuel at ${game.dockedStation?.name ?? 'station'} for ${cost} DATA. Tank ${Math.round(ship.fuel)}/${ship.fuelMax}.`);
  return fuel;
}

/** The shop's rows for the HUD: id, name, cost, description, buyable state. */
export function shopRows(game) {
  return UPGRADES.map((up) => ({ ...up, ...upgradeState(game, up) }));
}
