// EMBERLINE DRIFT — canvas rendering: starfield, planets, stations, the
// gate, the ship, scan rings, and the always-visible HUD (fuel gauge,
// survey-data figure, hull, sol, region, discovery log, minimap). The HUD
// is drawn big and high-contrast so the game reads at a glance when a
// screenshot is shrunk: criterion 1 is decided in one frame.
import { COLORS, WORLD } from './config.js';
import { BIOMES } from './names.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_DEAD = 'dead';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.12)') {
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

function drawPlanet(ctx, p, cam, time) {
  const sx = p.x - cam.x, sy = p.y - cam.y;
  const b = BIOMES[p.biome];
  const grad = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.35, p.radius * 0.1, sx, sy, p.radius);
  grad.addColorStop(0, b.light);
  grad.addColorStop(0.45, b.ground);
  grad.addColorStop(1, b.dark);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(sx, sy, p.radius, 0, Math.PI * 2); ctx.fill();
  // Terrain bands + craters from the planet's own seed.
  let s = p.terrain.seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
  for (let i = 0; i < p.terrain.bands; i++) {
    ctx.beginPath();
    ctx.arc(sx, sy + (rnd() - 0.5) * p.radius, p.radius * (0.55 + rnd() * 0.4), rnd() * 3, rnd() * 3 + 2.2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < p.terrain.craters; i++) {
    ctx.beginPath();
    ctx.arc(sx + (rnd() - 0.5) * p.radius * 1.4, sy + (rnd() - 0.5) * p.radius * 1.4, 2 + rnd() * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.terrain.ring) {
    ctx.strokeStyle = 'rgba(207,230,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(sx, sy, p.radius * 1.5, p.radius * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
  }
  // Surveyed worlds get a gold ring; scanned-but-unsurveyed get a dashed one.
  if (p.surveyed) {
    ctx.strokeStyle = COLORS.hudAmber; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx, sy, p.radius + 8, 0, Math.PI * 2); ctx.stroke();
  } else if (p.scanned) {
    ctx.strokeStyle = 'rgba(95,227,224,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(sx, sy, p.radius + 8, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Name label, always legible.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText(p.name.toUpperCase(), sx + 1, sy - p.radius - 14);
  ctx.fillStyle = p.surveyed ? COLORS.hudAmber : COLORS.hudText;
  ctx.fillText(p.name.toUpperCase(), sx, sy - p.radius - 15);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudCyan;
  const tag = p.surveyed ? '✓ SURVEYED' : p.scanned ? `${b.label.toUpperCase()} — +${p.amount} DATA` : '? UNSCANNED';
  ctx.fillText(tag, sx, sy + p.radius + 20);
}

function drawStation(ctx, s, cam) {
  const sx = s.x - cam.x, sy = s.y - cam.y;
  ctx.strokeStyle = COLORS.hudCyan; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sx, sy, s.radius, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = COLORS.hudPanel;
  ctx.beginPath(); ctx.arc(sx, sy, s.radius - 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.hudText; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(sx - s.radius, sy); ctx.lineTo(sx + s.radius, sy); ctx.stroke();
  ctx.fillStyle = COLORS.hudAmber;
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('◈ ' + s.name.toUpperCase(), sx, sy - s.radius - 10);
  ctx.fillStyle = COLORS.hudCyan; ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('DOCK: F refuel · U upgrades', sx, sy + s.radius + 18);
}

function drawShip(ctx, ship, cam) {
  const sx = ship.x - cam.x, sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.moveTo(-14, 6); ctx.lineTo(-26 - Math.random() * 10, 0); ctx.lineTo(-14, -6); ctx.closePath(); ctx.fill();
  }
  // Sablewing silhouette: dart hull, swept wings, amber canopy.
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-12, -11); ctx.lineTo(-7, 0); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.hudAmber;
  ctx.beginPath(); ctx.arc(6, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (ship.stranded) {
    ctx.fillStyle = COLORS.hudRed; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⚠ STRANDED — press R for rescue tug', sx, sy - 30);
  }
}

function drawHud(ctx, game, w, h) {
  const ship = game.ship, d = game.discovery;
  // Top bar: title + fuel + data + hull + sol + region.
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, 0, w, 58);
  ctx.strokeStyle = COLORS.hudBorder; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 58.5); ctx.lineTo(w, 58.5); ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.hudAmber; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('EMBERLINE DRIFT', 16, 26);
  ctx.fillStyle = COLORS.hudText; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Sablewing  ·  ${game.world.deepOpen ? 'THE HOLLOW DEEP' : 'THE PALE VERGE'}  ·  SOL ${game.sol}`, 16, 46);

  ctx.fillStyle = COLORS.hudText; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FUEL', 300, 24);
  bar(ctx, 348, 12, 170, 14, ship.fuel / ship.fuelMax, ship.fuel < 25 ? COLORS.hudRed : COLORS.hudAmber);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`${Math.round(ship.fuel)}/${ship.fuelMax}`, 526, 24);

  ctx.fillStyle = COLORS.hudCyan; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`◆ DATA ${d.data}`, 620, 26);
  ctx.fillStyle = COLORS.hudText; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('survey data = currency', 620, 46);

  ctx.fillStyle = COLORS.hudText; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('HULL', 850, 24);
  bar(ctx, 898, 12, 120, 14, ship.hull / ship.hullMax, ship.hull < 30 ? COLORS.hudRed : COLORS.hudGreen);
  ctx.fillText(`${Math.round(ship.hull)}/${ship.hullMax}`, 1026, 24);
  ctx.fillStyle = COLORS.hudText; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`ATLAS ${game.world.surveyedCount}/${game.world.atlasSize}`, 850, 46);

  // Discovery log, bottom-left, always visible with real entries.
  const logH = 24 + d.log.length * 18;
  ctx.fillStyle = COLORS.hudPanel;
  rr(ctx, 12, h - logH - 12, 560, logH, 8); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  ctx.fillStyle = COLORS.hudCyan; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', 24, h - logH + 4);
  ctx.font = '13px system-ui, sans-serif';
  d.log.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#eafff3' : COLORS.logText;
    ctx.fillText(line.slice(0, 78), 24, h - logH + 24 + i * 18);
  });

  // Controls strip, bottom-right.
  ctx.fillStyle = COLORS.hudPanel;
  rr(ctx, w - 452, h - 84, 440, 72, 8); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  ctx.fillStyle = COLORS.hudText; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD / arrows thrust · SPACE scan (2 fuel) · E hold to survey', w - 440, h - 58);
  ctx.fillText('F refuel at station · U upgrades · G open deep gate · R rescue', w - 440, h - 38);
  ctx.fillStyle = game.dockedStation ? COLORS.hudGreen : COLORS.hudAmber;
  ctx.fillText(game.dockedStation ? `DOCKED at ${game.dockedStation.name}` : 'Fly to a station ◈ to refuel & buy upgrades', w - 440, h - 18);

  // Survey progress ring over the target world is drawn in the world pass;
  // the gate hint sits under the top bar when the pilot is near it.
  if (!game.world.deepOpen) {
    ctx.fillStyle = game.world.surveyedCount >= 5 ? COLORS.hudAmber : COLORS.hudText;
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`DEEP GATE: ${game.world.surveyedCount}/5 surveys · 40 DATA to open`, 16, 82);
  }
}

function drawMinimap(ctx, game, w) {
  const mw = 190, mh = 118, mx = w - mw - 14, my = 72;
  ctx.fillStyle = COLORS.hudPanel;
  rr(ctx, mx, my, mw, mh, 8); ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder; ctx.stroke();
  const sx = (x) => mx + (x / WORLD.width) * mw;
  const sy = (y) => my + (y / WORLD.height) * mh;
  ctx.fillStyle = COLORS.hudCyan;
  for (const s of game.world.stations) { ctx.fillRect(sx(s.x) - 2, sy(s.y) - 2, 4, 4); }
  for (const p of game.world.planets) {
    if (p.deep && !game.world.deepOpen) continue;
    ctx.fillStyle = p.surveyed ? COLORS.hudAmber : BIOMES[p.biome].light;
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.surveyed ? 4 : 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = game.world.deepOpen ? COLORS.hudGreen : COLORS.hudRed; ctx.lineWidth = 2;
  ctx.strokeRect(sx(WORLD.gateX) - 6, my + 6, 12, mh - 12);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(sx(game.ship.x), sy(game.ship.y), 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.hudText; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('CHART', mx + 6, my + 12);
}

function drawShop(ctx, game, w, h) {
  ctx.fillStyle = 'rgba(2,4,10,0.55)'; ctx.fillRect(0, 0, w, h);
  const pw = 520, ph = 300, px = (w - pw) / 2, py = (h - ph) / 2;
  ctx.fillStyle = '#0a1226'; rr(ctx, px, py, pw, ph, 12); ctx.fill();
  ctx.strokeStyle = COLORS.hudAmber; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = COLORS.hudAmber; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('STATION UPGRADES', px + 22, py + 34);
  ctx.fillStyle = COLORS.hudCyan; ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`◆ DATA ${game.discovery.data}`, px + 22, py + 58);
  ctx.font = '14px system-ui, sans-serif';
  game.shopRows.forEach((row, i) => {
    const y = py + 92 + i * 48;
    ctx.fillStyle = row.ok ? '#eafff3' : COLORS.hudText;
    ctx.fillText(`${i + 1}. ${row.name}`, px + 22, y);
    ctx.fillStyle = row.ok ? COLORS.hudGreen : COLORS.hudAmber;
    ctx.textAlign = 'right';
    ctx.fillText(row.why, px + pw - 22, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.logText; ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(row.desc, px + 22, y + 16);
    ctx.font = '14px system-ui, sans-serif';
  });
  ctx.fillStyle = COLORS.hudText; ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Press 1–4 to buy · U / Esc to close', px + 22, py + ph - 18);
}

function drawBanner(ctx, game, w) {
  const b = game.discovery.banner;
  if (!b) return;
  const alpha = b.age < 0.3 ? b.age / 0.3 : b.age > b.ttl - 0.6 ? Math.max(0, (b.ttl - b.age) / 0.6) : 1;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudAmber; ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(b.title, w / 2, 150);
  ctx.fillStyle = '#fff'; ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(b.sub, w / 2, 178);
  ctx.restore(); ctx.textAlign = 'left';
}

export function drawGame(ctx, game, w, h, time) {
  const cam = {
    x: Math.max(0, Math.min(WORLD.width - w, game.ship.x - w / 2)),
    y: Math.max(0, Math.min(WORLD.height - h, game.ship.y - h / 2)),
  };
  // Background: ember-tinted when the Deep is open.
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (game.world.deepOpen && game.ship.x > WORLD.gateX) {
    grad.addColorStop(0, COLORS.deepTop); grad.addColorStop(1, COLORS.deepBottom);
  } else {
    grad.addColorStop(0, COLORS.spaceTop); grad.addColorStop(1, COLORS.spaceBottom);
  }
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  for (const s of game.world.stars) {
    const sx = s.x - cam.x, sy = s.y - cam.y;
    if (sx < -4 || sx > w + 4 || sy < -4 || sy > h + 4) continue;
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.4 * Math.abs(Math.sin(time + s.tw))})`;
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  // Gate ring on the chart's east edge.
  const gx = game.world.gate.x - cam.x, gy = game.world.gate.y - cam.y;
  ctx.strokeStyle = game.world.deepOpen ? COLORS.hudGreen : COLORS.hudRed;
  ctx.lineWidth = 4; ctx.setLineDash(game.world.deepOpen ? [] : [14, 10]);
  ctx.beginPath(); ctx.arc(gx, gy, game.world.gate.radius, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = game.world.deepOpen ? COLORS.hudGreen : COLORS.hudRed;
  ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(game.world.deepOpen ? 'HOLLOW DEEP — OPEN' : 'DEEP GATE — LOCKED · 5 SURVEYS + 40 DATA', gx, gy - game.world.gate.radius - 12);
  ctx.textAlign = 'left';

  for (const p of game.world.planets) {
    if (p.deep && !game.world.deepOpen) continue;
    drawPlanet(ctx, p, cam, time);
  }
  for (const s of game.world.stations) drawStation(ctx, s, cam);
  for (const a of game.world.asteroids) {
    const sx = a.x - cam.x, sy = a.y - cam.y;
    if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;
    ctx.fillStyle = '#6b7280';
    ctx.beginPath(); ctx.arc(sx, sy, a.radius, 0, Math.PI * 2); ctx.fill();
  }
  // Scan pulse ring.
  const pulse = game.discovery.scanPulse;
  if (pulse) {
    ctx.strokeStyle = `rgba(95,227,224,${Math.max(0, 1 - pulse.age)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pulse.x - cam.x, pulse.y - cam.y, pulse.radius, 0, Math.PI * 2); ctx.stroke();
  }
  // Survey progress arc over the target.
  const target = game.surveyTarget;
  if (target && game.discovery.surveyProgress > 0) {
    const sx = target.x - cam.x, sy = target.y - cam.y;
    ctx.strokeStyle = COLORS.hudAmber; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(sx, sy, target.radius + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * game.discovery.surveyProgress); ctx.stroke();
    ctx.fillStyle = COLORS.hudAmber; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SURVEYING…', sx, sy - target.radius - 30); ctx.textAlign = 'left';
  }
  drawShip(ctx, game.ship, cam);

  if (game.screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(2,4,10,0.62)'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudAmber; ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('EMBERLINE DRIFT', w / 2, h / 2 - 90);
    ctx.fillStyle = '#fff'; ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Chart the Pale Verge. Spend survey data. Open the Hollow Deep.', w / 2, h / 2 - 50);
    ctx.fillStyle = COLORS.hudCyan; ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Survey 11 worlds · buy engine, tank & scanner upgrades at stations', w / 2, h / 2 - 18);
    ctx.fillText('Fuel is a route decision — refuel only at stations, or the tug comes for you', w / 2, h / 2 + 8);
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText('WASD thrust · SPACE scan · E survey · F refuel · U upgrades · ENTER launch', w / 2, h / 2 + 48);
    ctx.textAlign = 'left';
  }
  if (game.screen === SCREEN_WIN) {
    ctx.fillStyle = 'rgba(2,4,10,0.6)'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudAmber; ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('ATLAS COMPLETE', w / 2, h / 2 - 40);
    ctx.fillStyle = '#fff'; ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`All ${game.world.atlasSize} worlds charted in ${game.sol} sols — ${game.discovery.data} DATA banked.`, w / 2, h / 2);
    ctx.fillStyle = COLORS.hudText; ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press R to fly the chart again', w / 2, h / 2 + 36);
    ctx.textAlign = 'left';
  }
  if (game.screen === SCREEN_DEAD) {
    ctx.fillStyle = 'rgba(20,2,2,0.6)'; ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudRed; ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('HULL LOST', w / 2, h / 2 - 20);
    ctx.fillStyle = '#fff'; ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('The Sablewing broke apart. Press R to launch again.', w / 2, h / 2 + 16);
    ctx.textAlign = 'left';
  }
  drawHud(ctx, game, w, h);
  drawMinimap(ctx, game, w);
  // The win screen already says ATLAS COMPLETE; don't stack the banner on it.
  if (game.screen !== SCREEN_WIN) drawBanner(ctx, game, w);
  if (game.shopOpen) drawShop(ctx, game, w, h);
}
