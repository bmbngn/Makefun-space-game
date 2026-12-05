// main.js — the game loop and all the rules: thrust and drift, fuel burn,
// jumps, landing and mining, scanning, pirates, storms, asteroids, rescue.
import { G, currentSystem, freshState, loadGame, resetGame } from './state.js';
import { SYSTEMS, PLANET_POS, STATION_POS, ANOMALIES, planetById, systemById, jumpCost, jumpRange, mapDistance } from './world.js';
import { currentShip, shipSpeed, cargoMax, shieldsMax, scannerRange, buyShip, buyUpgrade } from './ship.js';
import { buyFuel, sellOre, sellData, rescue, burnFuel, fuelPrice, oreSellPrice, dataSellPrice } from './economy.js';
import { acceptMission, checkMedals, checkMissions, toast, surveyedCount, awardMedal } from './missions.js';
import { addLog } from './log.js';
import { sfx } from './audio.js';
import { initInput, keys, thrustVector, pressed, touchBtn, pointer } from './input.js';
import { render, triggerScanPulse, W, H } from './render.js';
import { initUI, updateHUD, showPanel, buildStation, buildLog } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let last = performance.now();
let pirateTimer = 12;
let stormTimer = 40;
let scanCooldown = 0;

function startGame() {
  if (G.screen === 'title') {
    G.screen = 'fly';
    addLog('Launched from Aurelia Gate Station. The galaxy is open — chart it.', 'info');
    addLog('First job: land on a planet (E), mine ore, sell it at a station.', 'info');
    showPanel(null);
    sfx.fanfare();
  }
}
function toggleMap() {
  if (G.screen === 'map') { G.screen = 'fly'; showPanel(null); }
  else if (G.screen === 'fly') { G.screen = 'map'; showPanel(null); }
}
function toggleLog() {
  if (G.screen === 'log') { G.screen = G.prevScreen === 'log' ? 'fly' : G.prevScreen; showPanel(null); }
  else { G.prevScreen = G.screen; G.screen = 'log'; showPanel('log'); }
}
function closeStation() { G.screen = 'fly'; showPanel(null); }
function closeLog() { G.screen = G.prevScreen === 'log' ? 'fly' : G.prevScreen; showPanel(null); }

function nearestPlanet(maxD) {
  const sys = currentSystem();
  let best = null, bd = maxD;
  for (const p of sys.planets) {
    const [wx, wy] = PLANET_POS[p.id];
    const d = Math.hypot(G.x - wx, G.y - wy);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function nearStation() {
  return Math.hypot(G.x - STATION_POS[0], G.y - STATION_POS[1]) < 130;
}

function landOn(planet) {
  G.screen = 'surface';
  G.rover.planetId = planet.id;
  G.rover.x = 200; G.rover.y = 360; G.rover.vx = 0; G.rover.vy = 0;
  const rec = G.surveyed[planet.id] || {};
  G.surveyed[planet.id] = { ...rec, landed: true };
  // Spawn 5 ore veins, deterministic-ish positions.
  G.rover.nodes = [];
  for (let i = 0; i < 5; i++) {
    G.rover.nodes.push({
      x: 320 + ((i * 173 + planet.id.length * 61) % 800),
      y: 160 + ((i * 211 + planet.id.length * 47) % 420),
      amount: planet.yield,
    });
  }
  addLog(`Landed on ${planet.name} (${planet.kind}) in ${currentSystem().name}. ${planet.desc}`, 'discovery');
  toast(`LANDED — ${planet.name}`);
  sfx.fanfare();
  checkMedals();
}
function liftoff() {
  const p = planetById(G.rover.planetId);
  G.screen = 'fly';
  const [wx, wy] = PLANET_POS[p.id];
  G.x = wx + 90; G.y = wy; G.vx = 0; G.vy = 0;
  addLog(`Lifted off from ${p.name}, back in orbit.`, 'info');
}
function mineNode() {
  if (G.screen !== 'surface') return;
  const p = planetById(G.rover.planetId);
  const n = G.rover.nodes.find((x) => x.amount > 0 && Math.hypot(G.rover.x - x.x, G.rover.y - x.y) < 60);
  if (!n) return;
  if (G.ore >= cargoMax()) { toast('CARGO FULL — sell ore at a station'); return; }
  const take = Math.min(3, n.amount, cargoMax() - G.ore);
  n.amount -= take;
  G.ore += take;
  G.mines++;
  addLog(`Mined ${take} ${p.ore} on ${p.name}. Hold: ${G.ore}/${cargoMax()}.`, 'info');
  sfx.mine();
  if (G.rover.nodes.filter((x) => x.amount > 0).length <= 3 && !G.surveyed[p.id].surveyed) {
    G.surveyed[p.id].surveyed = true;
    G.data += 4;
    G.discoveredCount++;
    addLog(`SURVEYED ${p.name}: +4 survey data. ${surveyedCount()}/24 planets charted.`, 'discovery');
    toast(`PLANET SURVEYED ✓ ${surveyedCount()}/24`);
    sfx.fanfare();
  }
  checkMedals();
}
function dock() {
  G.screen = 'station';
  showPanel('station');
  addLog(`Docked at ${currentSystem().station.name}.`, 'info');
}
function scan() {
  if (scanCooldown > 0) return;
  scanCooldown = 1;
  triggerScanPulse();
  sfx.scan();
  const sys = currentSystem();
  // Reveal hidden anomalies within scanner range of the ship.
  let found = 0;
  for (const a of ANOMALIES.filter((x) => x.systemId === sys.id)) {
    if (G.revealed[a.id]) continue;
    const d = Math.hypot(G.x - a.x, G.y - a.y);
    const reach = Math.max(700, scannerRange());
    if (d < reach) {
      G.revealed[a.id] = true;
      found++;
      addLog(`SCANNER: anomaly detected — ${a.name} in ${sys.name}. Fly close and scan again (Q).`, 'discovery');
    }
  }
  // Scan a revealed anomaly up close for a big data payout.
  for (const a of ANOMALIES.filter((x) => x.systemId === sys.id && G.revealed[x.id])) {
    if (Math.hypot(G.x - a.x, G.y - a.y) < 130 && !G.revealed[a.id + ':done']) {
      G.revealed[a.id + ':done'] = true;
      G.data += a.data;
      addLog(`ANOMALY SCANNED: ${a.name} — +${a.data} survey data. The signal was ${a.name === 'Maw Echo' ? 'a dead star whispering numbers' : 'an old message, finally read'}.`, 'discovery');
      toast(`ANOMALY SCANNED +${a.data} DATA`);
      sfx.fanfare();
      found++;
    }
  }
  // On the surface, scanning surveys the planet.
  if (G.screen === 'surface') {
    const p = planetById(G.rover.planetId);
    if (p && !G.surveyed[p.id].surveyed) {
      G.surveyed[p.id].surveyed = true;
      G.data += 4;
      addLog(`SURVEYED ${p.name} by scanner: +4 survey data. ${surveyedCount()}/24 planets charted.`, 'discovery');
      toast(`PLANET SURVEYED ✓ ${surveyedCount()}/24`);
      sfx.fanfare();
    }
  }
  if (found === 0) addLog('Scan complete — nothing new in range. Fly further out, or upgrade the scanner.', 'info');
  checkMedals();
}
function fire() {
  if (G.screen !== 'fly') return;
  sfx.hit();
  for (const pr of [...G.pirates]) {
    const d = Math.hypot(G.x - pr.x, G.y - pr.y);
    if (d < 320) {
      pr.hp -= 12;
      if (pr.hp <= 0) {
        G.pirates = G.pirates.filter((x) => x !== pr);
        G.kills++;
        G.credits += 40;
        addLog(`Pirate driven off — salvaged 40 cr from the wreck.`, 'event');
        toast('PIRATE DRIVEN OFF +40 cr');
        checkMedals();
      }
    }
  }
}
function interact() {
  if (G.screen === 'surface') { mineNode(); return; }
  if (G.screen !== 'fly') return;
  const p = nearestPlanet(120);
  if (p) { landOn(p); return; }
  if (nearStation()) { dock(); return; }
  toast('Nothing in range — fly closer to a planet or the station');
}
function jumpTo(targetId) {
  const from = currentSystem();
  const to = systemById(targetId);
  if (!to || to.id === from.id) return { ok: false, why: 'Already there.' };
  const dist = mapDistance(from.id, to.id);
  const range = jumpRange(G.upgrades.engine);
  if (dist > range) return { ok: false, why: `Too far — jump range ${Math.round(range)}, need ${Math.round(dist)}. Upgrade the engine.` };
  const cost = jumpCost(from.id, to.id, G.upgrades.engine);
  if (G.fuel < cost) return { ok: false, why: `Need ${cost} fuel, have ${Math.floor(G.fuel)}. Buy fuel at a station.` };
  G.fuel -= cost;
  G.systemId = to.id;
  G.x = 1200; G.y = 800; G.vx = 0; G.vy = 0;
  G.jumps++;
  G.sol++;
  G.pirates = [];
  spawnAsteroids();
  addLog(`JUMPED to ${to.name} (${cost} fuel). ${to.desc}`, 'discovery');
  toast(`ARRIVED — ${to.name}`);
  sfx.jump();
  checkMedals();
  return { ok: true };
}
function spawnAsteroids() {
  G.asteroids = [];
  const sys = currentSystem();
  const hazardPlanets = sys.planets.filter((p) => p.hazard === 'asteroids').length;
  const n = 6 + hazardPlanets * 5 + sys.danger * 2;
  for (let i = 0; i < n; i++) {
    G.asteroids.push({
      x: 200 + Math.random() * 2000, y: 150 + Math.random() * 1300,
      r: 8 + Math.random() * 14, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30,
    });
  }
}
function spawnPirate() {
  const a = Math.random() * 6.28;
  G.pirates.push({
    x: G.x + Math.cos(a) * 500, y: G.y + Math.sin(a) * 500,
    angle: 0, hp: 30, speed: 55 + currentSystem().danger * 8,
  });
  addLog('PIRATE CONTACT — a raider is closing on your ship. Fire (F) or run.', 'event');
  sfx.alarm();
  toast('⚠ PIRATE ATTACK');
}
function update(dt) {
  scanCooldown = Math.max(0, scanCooldown - dt);
  if (G.screen === 'title') return;
  if (G.screen === 'map') {
    if (pressed('m') || pressed('escape')) toggleMap();
    return;
  }
  if (G.screen === 'station') return; // station is a panel; flight resumes on close
  if (G.screen === 'log') {
    if (pressed('l') || pressed('escape')) closeLog();
    return;
  }
  if (G.screen === 'surface') {
    const t = thrustVector();
    G.rover.vx += t.x * 420 * dt;
    G.rover.vy += t.y * 420 * dt;
    G.rover.vx *= 0.92; G.rover.vy *= 0.92;
    G.rover.x = Math.max(20, Math.min(W - 20, G.rover.x + G.rover.vx * dt));
    G.rover.y = Math.max(110, Math.min(H - 30, G.rover.y + G.rover.vy * dt));
    if (Math.hypot(G.rover.vx, G.rover.vy) > 5) G.rover.angle = Math.atan2(G.rover.vy, G.rover.vx);
    if (pressed('e') || touchBtn.interact) mineNode();
    if (pressed('q')) scan();
    if (pressed('x')) liftoff();
    return;
  }
  // --- flight ---
  const t = thrustVector();
  if (t.active) {
    const acc = 260 * shipSpeed();
    G.vx += t.x * acc * dt;
    G.vy += t.y * acc * dt;
    G.angle = Math.atan2(G.vy, G.vx);
    if (burnFuel(1.6 * dt)) {
      addLog('FUEL EMPTY — you are stranded. Rescue costs 60 cr (press R).', 'event');
      toast('OUT OF FUEL — press R for rescue (60 cr)');
    }
    if (Math.random() < dt * 2) sfx.thrust();
  }
  if (keys[' '] || keys['spacebar']) { G.vx *= 0.9; G.vy *= 0.9; }
  G.vx *= 0.995; G.vy *= 0.995;
  G.x = Math.max(30, Math.min(2370, G.x + G.vx * dt));
  G.y = Math.max(30, Math.min(1570, G.y + G.vy * dt));
  if (G.x <= 31 || G.x >= 2369) G.vx *= -0.4;
  if (G.y <= 31 || G.y >= 1569) G.vy *= -0.4;
  // Storm
  stormTimer -= dt;
  if (stormTimer <= 0) {
    stormTimer = 45 + Math.random() * 40;
    if (currentSystem().danger >= 2 && Math.random() < 0.6) {
      G.storm = { systemId: G.systemId, until: performance.now() + 12000 };
      addLog(`SOLAR STORM in ${currentSystem().name} — shields draining.`, 'event');
      sfx.alarm();
      toast('⚠ SOLAR STORM');
    }
  }
  if (G.storm) {
    if (performance.now() > G.storm.until || G.storm.systemId !== G.systemId) {
      if (G.storm.systemId === G.systemId) { addLog('The solar storm passed. You rode it out.', 'event'); awardStormMedal(); }
      G.storm = null;
    } else {
      G.shields = Math.max(0, G.shields - 2.2 * dt * (G.upgrades.shields >= 1 ? 0.5 : 1));
      if (G.shields <= 0) { G.hull = Math.max(0, G.hull - 1.5 * dt); }
    }
  }
  // Pirates
  pirateTimer -= dt;
  if (pirateTimer <= 0) {
    pirateTimer = 25 + Math.random() * 20;
    if (currentSystem().danger >= 2 && G.pirates.length < 2 && Math.random() < 0.7) spawnPirate();
  }
  for (const pr of [...G.pirates]) {
    const d = Math.hypot(G.x - pr.x, G.y - pr.y);
    pr.angle = Math.atan2(G.y - pr.y, G.x - pr.x);
    if (d > 60) { pr.x += Math.cos(pr.angle) * pr.speed * dt; pr.y += Math.sin(pr.angle) * pr.speed * dt; }
    else {
      // Pirate rams / steals: shields absorb, then hull, then ore.
      const dmg = (G.upgrades.shields >= 2 ? 3 : 6) * dt;
      if (G.shields > 0) G.shields = Math.max(0, G.shields - dmg);
      else if (G.ore > 0) { G.ore = Math.max(0, G.ore - 2 * dt); }
      else G.hull = Math.max(0, G.hull - 2 * dt);
      if (Math.random() < dt * 0.5) sfx.hit();
    }
  }
  // Asteroids drift + collide
  for (const a of G.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (a.x < 0 || a.x > 2400) a.vx *= -1;
    if (a.y < 0 || a.y > 1600) a.vy *= -1;
    const d = Math.hypot(G.x - a.x, G.y - a.y);
    if (d < a.r + 14) {
      const dmg = G.upgrades.shields >= 3 ? 2 : 8;
      if (G.shields > 0) G.shields = Math.max(0, G.shields - dmg);
      else G.hull = Math.max(0, G.hull - dmg);
      a.vx = -a.vx * 1.5; a.vy = -a.vy * 1.5;
      addLog('Asteroid strike! Shields took the hit.', 'event');
      sfx.hit();
    }
  }
  // Hull zero = wrecked: towed home, hull repaired, ore lost.
  if (G.hull <= 0) {
    G.hull = 100; G.shields = shieldsMax();
    G.ore = 0;
    G.x = 1200; G.y = 800; G.vx = 0; G.vy = 0; G.fuel = Math.max(G.fuel, 30);
    addLog('HULL BREACH — your ship was wrecked and towed to the station. Ore lost, hull rebuilt.', 'event');
    toast('SHIP WRECKED — towed to station');
  }
  // Slow shield regen
  G.shields = Math.min(shieldsMax(), G.shields + 0.8 * dt);
  // Keys
  if (pressed('e') || touchBtn.interact) { interact(); touchBtn.interact = false; }
  if (pressed('q') || touchBtn.scan) { scan(); touchBtn.scan = false; }
  if (pressed('f') || touchBtn.fire) { fire(); touchBtn.fire = false; }
  if (pressed('m')) toggleMap();
  if (pressed('l')) toggleLog();
  if (pressed('r') && G.fuel <= 0) rescue();
  if (pressed('enter') && G.screen === 'title') startGame();
  G.time += dt;
}
function awardStormMedal() {
  awardMedal('md-storm');
}

function onCanvasClick(x, y) {
  if (G.screen === 'title') { startGame(); return; }
  if (G.screen === 'map') {
    // Map coords: mx(v) = 60 + (v/1280)*1160, my(v) = 160 + (v/640)*470
    for (const s of SYSTEMS) {
      const sx = 60 + (s.x / 1280) * 1160, sy = 160 + (s.y / 640) * 470;
      if (Math.hypot(x - sx, y - sy) < 60) {
        const r = jumpTo(s.id);
        if (!r.ok) toast(r.why);
        G.screen = 'fly';
        return;
      }
    }
  }
}

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render(ctx);
  updateHUD();
  requestAnimationFrame(loop);
}

function trade(act) {
  let r;
  if (act === 'fuel10') r = buyFuel(10);
  else if (act === 'fuelall') r = buyFuel(Math.floor(G.fuelMax - G.fuel));
  else if (act === 'sellore') r = sellOre(G.ore);
  else if (act === 'selldata') r = sellData();
  if (r && !r.ok) toast(r.why);
  if (r && r.ok) sfx.coin();
  buildStation();
  checkMissions();
}

initInput(canvas, onCanvasClick);
initUI({
  startGame, toggleMap, toggleLog, closeStation, closeLog, liftoff, mineNode, scan, interact,
  trade,
  acceptMission: (id) => { acceptMission(id); buildStation(); },
  buyShip: (id) => {
    if (buyShip(id)) { addLog(`Bought the ${currentShip().name}.`, 'trade'); sfx.coin(); toast(`NEW SHIP — ${currentShip().name}`); checkMedals(); }
    else toast('Not enough credits for that ship.');
    buildStation();
  },
  buyUpgrade: (id) => {
    if (buyUpgrade(id)) { addLog(`Upgrade installed: ${id}.`, 'trade'); sfx.coin(); toast('UPGRADE INSTALLED'); checkMedals(); }
    else toast('Not enough credits, or already maxed.');
    buildStation();
  },
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && G.screen === 'title') startGame();
});
// Resume a saved game if one exists (the SAVE button writes it, but nothing
// ever read it back). A save can only resume in flight, on a surface, on the
// map or on the title screen — a station/log panel does not exist yet on a
// fresh page load, so those resume as flight.
const saveLoaded = loadGame();
if (saveLoaded && (G.screen === 'station' || G.screen === 'log')) G.screen = 'fly';
if (!saveLoaded) addLog('STARLIGHT PROSPECTOR — captain\'s journal opened. Sol 1, Aurelia system.', 'info');
spawnAsteroids();
requestAnimationFrame(loop);

// Test / screenshot hook: lets Playwright drive the real game (never a fake).
window.__starlight = {
  G, jumpTo, landOn, liftoff, mineNode, scan, dock, interact, fire, startGame,
  surveyedCount,
  state: () => ({ screen: G.screen, credits: G.credits, fuel: G.fuel, ore: G.ore, data: G.data, log: G.log.length, medals: G.medals.length }),
};
