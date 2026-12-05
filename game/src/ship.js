// EMBERLINE DRIFT — the ship: thrust, drift, fuel, hull and stranding.
// Fuel is a route decision: thrust burns it, long jumps cost more, refuel
// happens only at stations, and running dry strands the ship mid-chart.
import { SHIP, ASTEROID, FLARE, ECONOMY } from './config.js';

export function makeShip() {
  return {
    x: 320, y: 560, vx: 0, vy: 0, angle: 0,
    fuel: SHIP.fuelMax, fuelMax: SHIP.fuelMax,
    hull: SHIP.hullMax, hullMax: SHIP.hullMax,
    thrusting: false, stranded: false,
    hitCooldown: 0, flareTime: 0,
    upgrades: { engine: false, tank: false, scanner: false, hull: false },
  };
}

/** Effective thrust and burn after the engine upgrade. */
export function shipStats(ship) {
  return {
    thrust: SHIP.thrust * (ship.upgrades.engine ? 1.4 : 1),
    burn: SHIP.thrustBurn * (ship.upgrades.engine ? 0.75 : 1),
    maxSpeed: SHIP.maxSpeed * (ship.upgrades.engine ? 1.15 : 1),
  };
}

export function stepShip(ship, input, dt, world, onStranded) {
  const stats = shipStats(ship);
  ship.hitCooldown = Math.max(0, ship.hitCooldown - dt);
  if (ship.stranded) {
    // Stranded: the ship drifts, engines dead, until the rescue tug arrives.
    ship.vx *= (1 - SHIP.drag * dt);
    ship.vy *= (1 - SHIP.drag * dt);
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    return;
  }
  ship.thrusting = false;
  if (input.left) ship.angle -= SHIP.turnRate * dt;
  if (input.right) ship.angle += SHIP.turnRate * dt;
  if (input.thrust && ship.fuel > 0) {
    ship.thrusting = true;
    ship.vx += Math.cos(ship.angle) * stats.thrust * dt;
    ship.vy += Math.sin(ship.angle) * stats.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - stats.burn * dt);
    if (ship.fuel <= 0) {
      ship.stranded = true;
      onStranded?.();
    }
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 0) {
      const drop = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * drop;
      ship.vy -= (ship.vy / speed) * drop;
    }
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > stats.maxSpeed) {
    ship.vx = (ship.vx / speed) * stats.maxSpeed;
    ship.vy = (ship.vy / speed) * stats.maxSpeed;
  }
  ship.vx *= (1 - SHIP.drag * dt);
  ship.vy *= (1 - SHIP.drag * dt);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(world.width - 40, ship.x));
  ship.y = Math.max(40, Math.min(world.height - 40, ship.y));

  // Asteroid impacts cost hull; flares near ember worlds drain fuel.
  for (const a of world.asteroids) {
    if (ship.hitCooldown <= 0 && Math.hypot(a.x - ship.x, a.y - ship.y) < a.radius + SHIP.radius) {
      ship.hull = Math.max(0, ship.hull - ASTEROID.hitDamage);
      ship.hitCooldown = ASTEROID.hitCooldown;
      ship.vx *= -0.4; ship.vy *= -0.4;
    }
  }
  const nearEmber = world.planets.some((p) => p.biome === 'ember' && !p.surveyed
    && Math.hypot(p.x - ship.x, p.y - ship.y) < p.radius + 120);
  if (nearEmber && ship.fuel > 0) {
    ship.fuel = Math.max(0, ship.fuel - FLARE.drainPerSecond * dt);
    ship.flareTime += dt;
    if (ship.fuel <= 0) { ship.stranded = true; onStranded?.(); }
  }
}

/**
 * Rescue the stranded ship: the tug drags it to the nearest station.
 * Costs 20 survey data, or all data + 20 hull when the pilot is broke.
 * Returns a log line describing what the rescue cost.
 */
export function rescueShip(game) {
  const ship = game.ship;
  const station = game.world.stations.reduce((a, b) =>
    Math.hypot(a.x - ship.x, a.y - ship.y) < Math.hypot(b.x - ship.x, b.y - ship.y) ? a : b);
  ship.x = station.x + station.radius + 60;
  ship.y = station.y + 40;
  ship.vx = 0; ship.vy = 0; ship.stranded = false;
  ship.fuel = Math.max(ship.fuel, 30);
  let line;
  if (game.discovery.data >= ECONOMY.rescueCost) {
    game.discovery.data -= ECONOMY.rescueCost;
    line = `RESCUE — Tug hauled Sablewing to ${station.name}. Cost ${ECONOMY.rescueCost} DATA. Fuel restored to 30.`;
  } else {
    const paid = game.discovery.data;
    game.discovery.data = 0;
    ship.hull = Math.max(5, ship.hull - ECONOMY.rescueHullCost);
    line = `RESCUE — No data to pay: tug took all ${paid} DATA and ${ECONOMY.rescueHullCost} hull. Fuel restored to 30.`;
  }
  return line;
}
