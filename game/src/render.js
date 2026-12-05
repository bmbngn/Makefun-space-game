// render.js — all canvas drawing: starfield, system flight view, star map,
// planet surface, minimap, ship, asteroids, pirates, storms and scan pulses.
// Nothing here touches game rules; it only paints the state.
import { G, currentSystem } from './state.js';
import { SYSTEMS, PLANET_POS, STATION_POS, ANOMALIES, planetById } from './world.js';
import { currentShip, scannerRange } from './ship.js';

const W = 1280, H = 720;
let stars = [];
for (let i = 0; i < 220; i++) {
  stars.push({ x: Math.random() * 2400, y: Math.random() * 1600, r: Math.random() * 1.8 + 0.4, tw: Math.random() * 6.28 });
}
let scanPulse = 0;
export function triggerScanPulse() { scanPulse = 1; }

function drawStars(ctx, camX, camY, scale) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);
  for (const s of stars) {
    const sx = (s.x - camX) * scale, sy = (s.y - camY) * scale;
    if (sx < -5 || sx > W + 5 || sy < -5 || sy > H + 5) continue;
    const a = 0.4 + 0.6 * Math.abs(Math.sin(performance.now() / 900 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath(); ctx.arc(sx, sy, s.r * scale, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, angle, scale, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = color || '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(16 * scale, 0); ctx.lineTo(-10 * scale, 10 * scale); ctx.lineTo(-5 * scale, 0); ctx.lineTo(-10 * scale, -10 * scale);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7ec8e3';
  ctx.beginPath(); ctx.arc(3 * scale, 0, 4 * scale, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawPlanet(ctx, p, px, py, r, label) {
  const g = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, r * 0.1, px, py, r);
  g.addColorStop(0, p.color); g.addColorStop(1, '#1a1430');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(px, py, r, 0, 6.29); ctx.stroke();
  // Terrain bands
  ctx.strokeStyle = p.land; ctx.lineWidth = 3; ctx.globalAlpha = 0.7;
  ctx.beginPath(); ctx.arc(px, py, r * 0.55, 0.4, 2.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(px, py, r * 0.8, 3.4, 5.2); ctx.stroke();
  ctx.globalAlpha = 1;
  if (label) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase(), px, py + r + 16);
    ctx.fillStyle = '#9fb8d8'; ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(p.kind, px, py + r + 31);
  }
}

function drawMinimap(ctx) {
  const mw = 190, mh = 126, mx = W - mw - 12, my = 88;
  ctx.fillStyle = 'rgba(8,14,28,0.85)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#3a5a8a'; ctx.lineWidth = 1; ctx.strokeRect(mx, my, mw, mh);
  const sys = currentSystem();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 10px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(sys.name, mx + 8, my + 14);
  const sx = (v) => mx + (v / 2400) * mw, sy = (v) => my + 14 + (v / 1600) * (mh - 18);
  for (const p of sys.planets) {
    const [px, py] = PLANET_POS[p.id];
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(sx(px), sy(py), 3, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#7ec8e3'; ctx.fillRect(sx(STATION_POS[0]) - 3, sy(STATION_POS[1]) - 3, 6, 6);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(sx(G.x), sy(G.y), 3.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(sx(G.x), sy(G.y), 6, 0, 6.29); ctx.stroke();
}

function drawFly(ctx) {
  const scale = 0.62;
  const camX = Math.max(0, Math.min(2400 - W / scale, G.x - W / scale / 2));
  const camY = Math.max(0, Math.min(1600 - H / scale, G.y - H / scale / 2));
  drawStars(ctx, camX, camY, scale);
  const sys = currentSystem();
  const px = (v) => (v - camX) * scale, py = (v) => (v - camY) * scale;
  // Storm tint
  if (G.storm && G.storm.systemId === sys.id) {
    ctx.fillStyle = 'rgba(255,80,80,0.08)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ff9a9a'; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('⚠ SOLAR STORM — shields draining, find shelter or jump out', W / 2, 34);
  }
  // Anomaly markers (revealed only)
  for (const a of ANOMALIES.filter((x) => x.systemId === sys.id)) {
    if (!G.revealed[a.id]) continue;
    const ax = px(a.x), ay = py(a.y);
    ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ay, 18 + Math.sin(performance.now() / 300) * 4, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#e9d5ff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('◆ ' + a.name + ' — SCAN (Q)', ax, ay - 26);
  }
  // Planets
  for (const p of sys.planets) {
    const [wx, wy] = PLANET_POS[p.id];
    const done = G.surveyed[p.id] && G.surveyed[p.id].surveyed;
    drawPlanet(ctx, p, px(wx), py(wy), 52 * scale, true);
    if (done) {
      ctx.fillStyle = '#7dff9a'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('✓ SURVEYED', px(wx), py(wy) + 52 * scale + 46);
    }
  }
  // Station
  const stx = px(STATION_POS[0]), sty = py(STATION_POS[1]);
  ctx.fillStyle = '#7ec8e3';
  ctx.fillRect(stx - 26, sty - 10, 52, 20);
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(stx - 6, sty - 22, 12, 12);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(sys.station.name.toUpperCase() + ' — DOCK (E)', stx, sty + 40);
  // Asteroids
  ctx.fillStyle = '#9aa5b1';
  for (const a of G.asteroids) {
    ctx.beginPath(); ctx.arc(px(a.x), py(a.y), a.r * scale, 0, 6.29); ctx.fill();
  }
  // Pirates
  for (const pr of G.pirates) {
    drawShip(ctx, px(pr.x), py(pr.y), pr.angle, scale, '#ff5a5a');
    ctx.fillStyle = '#ff8a8a'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PIRATE — F to fire, flee!', px(pr.x), py(pr.y) - 22);
    ctx.fillStyle = '#400'; ctx.fillRect(px(pr.x) - 18, py(pr.y) + 16, 36, 5);
    ctx.fillStyle = '#ff5a5a'; ctx.fillRect(px(pr.x) - 18, py(pr.y) + 16, 36 * (pr.hp / 30), 5);
  }
  // Scan pulse
  if (scanPulse > 0) {
    scanPulse -= 0.012;
    ctx.strokeStyle = `rgba(126,200,227,${Math.max(0, scanPulse)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px(G.x), py(G.y), (1 - scanPulse) * 420 * scale + 20, 0, 6.29); ctx.stroke();
  }
  // Player ship + thrust flame
  const sx = px(G.x), sy = py(G.y);
  const spd = Math.hypot(G.vx, G.vy);
  if (spd > 20) {
    ctx.fillStyle = 'rgba(255,180,80,0.8)';
    ctx.beginPath();
    ctx.arc(sx - Math.cos(G.angle) * 18, sy - Math.sin(G.angle) * 18, 6 + Math.random() * 5, 0, 6.29);
    ctx.fill();
  }
  drawShip(ctx, sx, sy, G.angle, 1, '#ffd76a');
  // Proximity hints
  ctx.fillStyle = '#fff'; ctx.font = '12px system-ui, sans-serif'; ctx.textAlign = 'center';
  const near = nearestInteractable();
  if (near) ctx.fillText(near, W / 2, H - 88);
  drawMinimap(ctx);
}

function nearestInteractable() {
  const sys = currentSystem();
  for (const p of sys.planets) {
    const [wx, wy] = PLANET_POS[p.id];
    if (Math.hypot(G.x - wx, G.y - wy) < 120) return `Near ${p.name} — press E to LAND and mine ${p.ore}`;
  }
  if (Math.hypot(G.x - STATION_POS[0], G.y - STATION_POS[1]) < 130) return `Near ${sys.station.name} — press E to DOCK (trade, missions, ships)`;
  for (const a of ANOMALIES.filter((x) => x.systemId === sys.id)) {
    if (G.revealed[a.id] && Math.hypot(G.x - a.x, G.y - a.y) < 120) return `Near anomaly ${a.name} — press Q to SCAN it for data`;
  }
  return '';
}

function drawMap(ctx) {
  ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, W, H);
  drawStars(ctx, 0, 0, 0.55);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('STAR MAP — click a system to jump', 24, 96);
  ctx.fillStyle = '#9fb8d8'; ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Jump cost is fuel. Long jumps need engine upgrades. Chart all 6 systems for the Grand Survey.', 24, 120);
  const mx = (v) => 60 + (v / 1280) * 1160, my = (v) => 160 + (v / 640) * 470;
  // Jump lanes
  ctx.strokeStyle = 'rgba(126,200,227,0.25)'; ctx.lineWidth = 1;
  for (let i = 0; i < SYSTEMS.length; i++) for (let j = i + 1; j < SYSTEMS.length; j++) {
    ctx.beginPath(); ctx.moveTo(mx(SYSTEMS[i].x), my(SYSTEMS[i].y)); ctx.lineTo(mx(SYSTEMS[j].x), my(SYSTEMS[j].y)); ctx.stroke();
  }
  for (const s of SYSTEMS) {
    const x = mx(s.x), y = my(s.y);
    const here = s.id === G.systemId;
    const g = ctx.createRadialGradient(x - 8, y - 8, 4, x, y, 42);
    g.addColorStop(0, s.color); g.addColorStop(1, '#1a1430');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, here ? 34 : 28, 0, 6.29); ctx.fill();
    ctx.strokeStyle = here ? '#fff' : s.color; ctx.lineWidth = here ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(x, y, here ? 34 : 28, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(s.name, x, y + 52);
    ctx.fillStyle = '#9fb8d8'; ctx.font = '12px system-ui, sans-serif';
    const done = s.planets.filter((p) => G.surveyed[p.id] && G.surveyed[p.id].surveyed).length;
    ctx.fillText(`${s.star} · ${done}/4 surveyed · danger ${'★'.repeat(s.danger)}`, x, y + 70);
    if (here) { ctx.fillStyle = '#ffd76a'; ctx.fillText('◀ YOU ARE HERE', x, y - 44); }
  }
  ctx.fillStyle = '#9fb8d8'; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Press M or ESC to return to flight. Fuel: jumps cost 4–30 depending on distance and engine.', 24, H - 18);
}

function drawSurface(ctx) {
  const p = planetById(G.rover.planetId) || { name: 'Unknown', color: '#888', land: '#555', ore: 'Ore', yield: 5 };
  ctx.fillStyle = p.land; ctx.fillRect(0, 0, W, H);
  // Terrain texture: deterministic speckles
  for (let i = 0; i < 260; i++) {
    const sx = (i * 137.5) % W, sy = (i * 89.3) % H;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.arc(sx, sy, 3 + (i % 5), 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`SURFACE — ${p.name.toUpperCase()} · ${p.kind}`, 20, 92);
  ctx.fillStyle = '#dfe9ff'; ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Drive the rover with WASD / arrows or the joystick. Mine glowing veins (E or MINE button). Ore here: ${p.ore}.`, 20, 116);
  ctx.fillText('Survey this planet by mining 2 veins, then press Q to scan the site.', 20, 136);
  // Ore nodes
  for (const n of G.rover.nodes) {
    if (n.amount <= 0) continue;
    const pulse = 1 + Math.sin(performance.now() / 250 + n.x) * 0.15;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(n.x, n.y, 14 * pulse, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${p.ore} ×${n.amount}`, n.x, n.y - 22);
  }
  // Rover
  ctx.save();
  ctx.translate(G.rover.x, G.rover.y); ctx.rotate(G.rover.angle);
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(-16, -10, 32, 20);
  ctx.fillStyle = '#7ec8e3'; ctx.fillRect(6, -6, 10, 12);
  ctx.fillStyle = '#222'; ctx.fillRect(-14, -14, 8, 4); ctx.fillRect(-14, 10, 8, 4);
  ctx.fillRect(6, -14, 8, 4); ctx.fillRect(6, 10, 8, 4);
  ctx.restore();
  const near = G.rover.nodes.find((n) => n.amount > 0 && Math.hypot(G.rover.x - n.x, G.rover.y - n.y) < 60);
  if (near) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Vein in range — press E to MINE', W / 2, H - 100);
  }
  ctx.fillStyle = '#9fb8d8'; ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Press E near the lander beacon (top-left) or X to lift off and return to orbit.', 20, H - 128);
}

function drawTitle(ctx) {
  ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, W, H);
  drawStars(ctx, 0, 0, 0.55);
  const sys = SYSTEMS[0];
  drawPlanet(ctx, sys.planets[1], 1020, 300, 110, false);
  drawPlanet(ctx, sys.planets[0], 300, 520, 60, false);
  drawShip(ctx, 640, 430, -0.5, 2.2, '#ffd76a');
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 64px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('STARLIGHT', W / 2, 150);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('PROSPECTOR', W / 2, 220);
  ctx.fillStyle = '#9fb8d8'; ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('6 star systems · 24 planets · 4 ships · mine, trade, survey — finish the Grand Survey', W / 2, 262);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Click START or press Enter — WASD thrust · E land/dock · Q scan · F fire · M star map · L log', W / 2, 560);
  ctx.fillStyle = '#7dff9a'; ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Fuel is real: every burn and every jump costs it. Run dry and you pay for rescue.', W / 2, 592);
}

export function render(ctx) {
  ctx.clearRect(0, 0, W, H);
  if (G.screen === 'title') drawTitle(ctx);
  else if (G.screen === 'map') drawMap(ctx);
  else if (G.screen === 'surface') drawSurface(ctx);
  else drawFly(ctx); // fly, station, log all keep the flight view behind their panel
}

export { W, H };
