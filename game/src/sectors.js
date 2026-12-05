// EMBERLINE DRIFT — the deep sector gate. The Hollow Deep only opens after
// the pilot has surveyed 5 worlds and pays 40 survey data at the gate ring.
// Opening it changes the map: 4 richer, mostly crystal worlds appear, the
// chart's palette turns ember, and the late game is new ground — not the
// same 7 worlds again.
import { ECONOMY } from './config.js';
import { logFind, showBanner } from './scan.js';
import { nearGate } from './world.js';

/** Can the gate be opened right now? Returns a reason when not. */
export function gateState(game) {
  if (game.world.deepOpen) return { ok: false, why: 'OPEN' };
  if (game.world.surveyedCount < ECONOMY.gateSurveysNeeded) {
    return { ok: false, why: `NEED ${ECONOMY.gateSurveysNeeded - game.world.surveyedCount} MORE SURVEYS` };
  }
  if (game.discovery.data < ECONOMY.gateDataCost) {
    return { ok: false, why: `NEED ${ECONOMY.gateDataCost} DATA` };
  }
  if (!nearGate(game.world, game.ship.x, game.ship.y)) {
    return { ok: false, why: 'FLY TO THE GATE RING' };
  }
  return { ok: true, why: `OPEN — ${ECONOMY.gateDataCost} DATA` };
}

/** Open the Hollow Deep. Returns true when the gate swings open. */
export function openDeepSector(game) {
  const state = gateState(game);
  if (!state.ok) return false;
  game.discovery.data -= ECONOMY.gateDataCost;
  game.world.deepOpen = true;
  game.world.gate.open = true;
  logFind(game.discovery, `DEEP SECTOR OPEN — The Hollow Deep is charted: 4 new worlds, crystal spires, richer data. ${game.discovery.data} DATA left.`);
  showBanner(game.discovery, 'THE HOLLOW DEEP OPENS', '4 new worlds beyond the gate — survey data pays double out here', 5);
  return true;
}
