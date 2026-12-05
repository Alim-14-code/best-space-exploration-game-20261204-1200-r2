// EMBERLINE DRIFT — central tuning constants. One place for every number the
// other modules share: world size, ship physics, fuel, scan, survey data,
// upgrades, the deep-sector gate, hazards, and time.
export const GAME_TITLE = 'EMBERLINE DRIFT';
export const SHIP_NAME = 'Sablewing';
export const REGION_NEAR = 'The Pale Verge';
export const REGION_DEEP = 'The Hollow Deep';

// Two regions on one chart: the near Verge (7 worlds) and the deep sector
// (4 richer worlds behind a gate that only opens after surveys + data).
export const WORLD = { width: 4200, height: 2600, gateX: 3000 };

// Ship physics: Newtonian thrust with a whisper of drag so the ship can stop.
export const SHIP = {
  radius: 14,
  thrust: 260,
  turnRate: 3.4,
  brake: 220,
  drag: 0.12,
  maxSpeed: 420,
  fuelMax: 100,
  thrustBurn: 6.5, // fuel per second of thrust
  hullMax: 100,
};

// Scan pulse: cost, reach, and how long the ring stays visible.
export const SCAN = { cost: 2, radius: 520, ringTime: 1.1, cooldown: 0.8 };

// Survey: how close you must be, and what survey data it pays.
export const SURVEY = { range: 150, nearMin: 8, nearMax: 16, deepMin: 18, deepMax: 30 };

// Survey data is the currency: refuel, upgrades and the deep gate all spend it.
export const ECONOMY = {
  refuelDataPer10Fuel: 2, // docking refuel: 2 DATA per 10 fuel
  rescueCost: 20,         // stranded rescue: 20 DATA (or all you have + hull)
  rescueHullCost: 20,
  gateSurveysNeeded: 5,   // surveys before the deep gate can open
  gateDataCost: 40,       // DATA to open the Hollow Deep
};

// Upgrade shop, sold only at stations. Each is bought once.
export const UPGRADES = [
  { id: 'engine', name: 'Ion Engine Mk II', cost: 30, desc: '+40% thrust, -25% fuel burn' },
  { id: 'tank', name: 'Aux Tank Mk II', cost: 25, desc: '+50 max fuel' },
  { id: 'scanner', name: 'Deep Scanner Mk II', cost: 20, desc: '+60% scan radius, +40 survey range' },
  { id: 'hull', name: 'Ablative Plating', cost: 20, desc: '+30 max hull, +30 hull now' },
];

// Hazards.
export const ASTEROID = { count: 110, minRadius: 5, maxRadius: 16, hitDamage: 9, hitCooldown: 0.7 };
export const FLARE = { drainPerSecond: 7 };

// Time: one sol is a full survey day.
export const SOL_SECONDS = 60;

// Win condition: survey every world in both regions.
export const ATLAS_NEAR = 7;
export const ATLAS_DEEP = 4;
export const ATLAS_SIZE = ATLAS_NEAR + ATLAS_DEEP;

// Canvas: the game renders at the window size; screenshots are 1280x800.
export const VIEW = { width: 1280, height: 800 };

// Colours: deep space, HUD amber, log cyan, ember accent for the deep sector.
export const COLORS = {
  spaceTop: '#04050e',
  spaceBottom: '#0d1026',
  deepTop: '#0e0408',
  deepBottom: '#260d1a',
  hudPanel: '#060c1c',
  hudBorder: '#2e4a7a',
  hudText: '#cfe6ff',
  hudAmber: '#ffc857',
  hudCyan: '#5fe3e0',
  hudGreen: '#7dff9a',
  hudRed: '#ff6b6b',
  hudEmber: '#ff9a5c',
  logText: '#9fd8c9',
};
