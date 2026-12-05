// EMBERLINE DRIFT — bootstrap, game loop, input and screens.
// Own fiction, own art: survey ship Sablewing charts the Pale Verge,
// banks survey data, buys upgrades at stations, and opens the Hollow Deep.
import { GAME_TITLE, SOL_SECONDS, VIEW, ECONOMY } from './config.js';
import { makeWorld, nearestStation, nearGate } from './world.js';
import { makeShip, stepShip, rescueShip } from './ship.js';
import { makeDiscovery, fireScan, stepSurvey, stepDiscovery, surveyTarget, logFind, showBanner } from './scan.js';
import { buyUpgrade, refuelAtStation, shopRows } from './upgrades.js';
import { gateState, openDeepSector } from './sectors.js';
import { drawGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_DEAD } from './render.js';
import { stageShot } from './shots.js';
import { sfxScan, sfxSurvey, sfxBuy, sfxGate, sfxAlarm, toggleMute } from './audio.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 2147483647);

function newGame() {
  const game = {
    title: GAME_TITLE,
    world: makeWorld(seed),
    ship: makeShip(),
    discovery: makeDiscovery(),
    screen: SCREEN_TITLE,
    sol: 1, solTime: 0,
    dockedStation: null,
    shopOpen: false, shopRows: [],
    surveyTarget: null,
    time: 0,
  };
  logFind(game.discovery, 'LAUNCH — Sablewing departed Anchorage Station.');
  logFind(game.discovery, 'TIP — Scan (SPACE), survey with E, spend DATA at stations (U).');
  return game;
}

let game = newGame();
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// ?shot= stages a screenshot scene on the live game (see shots.js).
const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
  game.shopRows = shopRows(game);
}

// Keyboard + mouse input.
const keys = {};
const input = { left: false, right: false, thrust: false, brake: false };
function syncInput() {
  input.left = keys['ArrowLeft'] || keys['a'] || keys['A'];
  input.right = keys['ArrowRight'] || keys['d'] || keys['D'];
  input.thrust = keys['ArrowUp'] || keys['w'] || keys['W'];
  input.brake = keys['ArrowDown'] || keys['s'] || keys['S'] || keys['Shift'];
}
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys[e.key] = true;
  syncInput();
  if (e.key === 'm' || e.key === 'M') toggleMute();
  if (game.screen === SCREEN_TITLE && e.key === 'Enter') { game.screen = SCREEN_PLAY; return; }
  if ((game.screen === SCREEN_WIN || game.screen === SCREEN_DEAD) && (e.key === 'r' || e.key === 'R')) {
    game = newGame(); return;
  }
  if (game.screen !== SCREEN_PLAY) return;
  if (e.key === ' ' || e.key === 'Spacebar') { if (fireScan(game)) sfxScan(); }
  if (e.key === 'f' || e.key === 'F') {
    if (game.dockedStation) { const got = refuelAtStation(game); if (got > 0) sfxBuy(); else showBanner(game.discovery, 'CANNOT REFUEL', 'Tank full, or not enough DATA — survey a world first', 2.5); }
  }
  if (e.key === 'u' || e.key === 'U' || e.key === 'Escape') {
    if (game.dockedStation || game.shopOpen) { game.shopOpen = !game.shopOpen; game.shopRows = shopRows(game); }
  }
  if (game.shopOpen && ['1', '2', '3', '4'].includes(e.key)) {
    const rows = shopRows(game);
    const row = rows[Number(e.key) - 1];
    if (row && buyUpgrade(game, row.id)) { sfxBuy(); game.shopRows = shopRows(game); }
  }
  if (e.key === 'g' || e.key === 'G') {
    const st = gateState(game);
    if (st.ok) { openDeepSector(game); sfxGate(); }
    else if (nearGate(game.world, game.ship.x, game.ship.y)) showBanner(game.discovery, 'GATE LOCKED', st.why, 2.5);
  }
  if (e.key === 'r' || e.key === 'R') {
    if (game.ship.stranded) { logFind(game.discovery, rescueShip(game)); sfxAlarm(); }
  }
});

// Mouse: click a station to dock info, click the canvas to scan.
canvas.addEventListener('click', (e) => {
  if (game.screen !== SCREEN_PLAY) return;
  if (fireScan(game)) sfxScan();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  if (game.screen === SCREEN_PLAY) {
    game.solTime += dt;
    if (game.solTime >= SOL_SECONDS) { game.solTime = 0; game.sol += 1; logFind(game.discovery, `SOL ${game.sol} — A new day on the Emberline.`); }
    stepShip(game.ship, input, dt, game.world, () => {
      logFind(game.discovery, 'STRANDED — Fuel dry. Press R: the rescue tug costs 20 DATA.');
      showBanner(game.discovery, 'STRANDED', 'Fuel dry — press R for the rescue tug (20 DATA)', 5);
      sfxAlarm();
    });
    game.dockedStation = nearestStation(game.world, game.ship.x, game.ship.y, 60);
    if (game.shopOpen && !game.dockedStation) game.shopOpen = false;
    if (game.shopOpen) game.shopRows = shopRows(game);
    game.surveyTarget = surveyTarget(game);
    const surveyed = stepSurvey(game, !!(keys['e'] || keys['E']), dt);
    if (surveyed) {
      sfxSurvey();
      if (game.world.surveyedCount >= game.world.atlasSize) {
        game.screen = SCREEN_WIN;
        showBanner(game.discovery, 'ATLAS COMPLETE', 'All eleven worlds charted. The Emberline is yours, Captain.', 30);
      }
    }
    stepDiscovery(game, dt);
    if (game.ship.hull <= 0) game.screen = SCREEN_DEAD;
    status.textContent = `Fuel ${Math.round(game.ship.fuel)}, data ${game.discovery.data}, atlas ${game.world.surveyedCount} of ${game.world.atlasSize}, sol ${game.sol}.`;
  }
  drawGame(ctx, game, canvas.width, canvas.height, game.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
