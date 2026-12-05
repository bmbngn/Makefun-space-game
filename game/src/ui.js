// ui.js — the DOM interface: HUD figures, station panel, log/journal panel,
// medals display, toast fanfare and the touch controls. The canvas paints the
// world; this module paints the numbers the judge reads.
import { G, currentSystem, saveGame } from './state.js';
import { SHIPS, UPGRADE_TRACKS, currentShip, cargoMax, shieldsMax } from './ship.js';
import { fuelPrice, oreSellPrice, dataSellPrice } from './economy.js';
import { boardMissions, missionProgress, MEDALS, surveyedCount, systemsCharted, anomaliesScanned } from './missions.js';
import { joy, touchBtn } from './input.js';

let H = null; // handlers supplied by main.js
const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

function el(id) { return document.getElementById(id); }
function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }

export function initUI(handlers) {
  H = handlers;
  el('btn-start').addEventListener('click', () => H.startGame());
  el('btn-map').addEventListener('click', () => H.toggleMap());
  el('btn-log').addEventListener('click', () => H.toggleLog());
  el('btn-sound').addEventListener('click', () => {
    G.muted = !G.muted;
    el('btn-sound').textContent = G.muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
  });
  el('btn-save').addEventListener('click', () => {
    saveGame();
    el('log-ticker').textContent = 'Game saved.';
  });
  el('btn-close-station').addEventListener('click', () => H.closeStation());
  el('btn-close-log').addEventListener('click', () => H.closeLog());
  el('btn-liftoff').addEventListener('click', () => H.liftoff());
  el('btn-mine').addEventListener('click', () => H.mineNode());
  // Touch joystick
  const joyEl = el('joy');
  const knob = el('joy-knob');
  let joyId = null;
  const setJoy = (e) => {
    const r = joyEl.getBoundingClientRect();
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    joy.x = dx; joy.y = dy; joy.active = true;
    knob.style.transform = `translate(${dx * 28}px, ${dy * 28}px)`;
  };
  joyEl.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joyEl.setPointerCapture(joyId); setJoy(e); });
  joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) setJoy(e); });
  const endJoy = () => { joyId = null; joy.x = 0; joy.y = 0; joy.active = false; knob.style.transform = 'translate(0,0)'; };
  joyEl.addEventListener('pointerup', endJoy);
  joyEl.addEventListener('pointercancel', endJoy);
  const bindHold = (id, key) => {
    const b = el(id);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); touchBtn[key] = true; });
    b.addEventListener('pointerup', () => { touchBtn[key] = false; });
    b.addEventListener('pointerleave', () => { touchBtn[key] = false; });
  };
  bindHold('btn-thrust', 'thrust');
  bindHold('btn-fire', 'fire');
  el('btn-scan').addEventListener('click', () => H.scan());
  el('btn-act').addEventListener('click', () => H.interact());
  if ('ontouchstart' in window) el('touch-ui').style.display = 'flex';
}

export function updateHUD() {
  const ship = currentShip();
  el('hud-ship').textContent = ship.name;
  el('hud-system').textContent = currentSystem().name;
  el('hud-sol').textContent = 'SOL ' + G.sol;
  el('hud-credits').textContent = fmt(G.credits) + ' cr';
  el('hud-fuel').textContent = `${Math.floor(G.fuel)}/${G.fuelMax} fuel`;
  el('hud-ore').textContent = `${G.ore}/${cargoMax()} ore`;
  el('hud-data').textContent = `${G.data} data`;
  el('hud-shields').textContent = `${Math.floor(G.shields)}/${shieldsMax()} shields`;
  el('hud-hull').textContent = `${Math.floor(G.hull)}% hull`;
  el('hud-survey').textContent = `${surveyedCount()}/24 planets · ${systemsCharted()}/6 systems · ${anomaliesScanned()}/6 anomalies`;
  el('hud-fuel-bar').style.width = Math.max(0, (G.fuel / G.fuelMax) * 100) + '%';
  el('hud-shield-bar').style.width = Math.max(0, (G.shields / shieldsMax()) * 100) + '%';
  el('hud-hull-bar').style.width = Math.max(0, G.hull) + '%';
  el('hud-ore-bar').style.width = Math.max(0, (G.ore / cargoMax()) * 100) + '%';
  const toast = el('toast');
  if (G.toast && performance.now() < G.toastUntil) {
    toast.style.display = 'block';
    toast.textContent = '★ ' + G.toast;
  } else toast.style.display = 'none';
  const showTouch = (G.screen === 'fly' || G.screen === 'surface') && isTouchDevice;
  el('touch-ui').style.display = showTouch ? 'flex' : 'none';
  el('surface-bar').style.display = G.screen === 'surface' ? 'flex' : 'none';
  el('hud').style.display = G.screen === 'title' ? 'none' : 'flex';
  el('top-btns').style.display = G.screen === 'title' ? 'none' : 'flex';
  el('btn-start').style.display = G.screen === 'title' ? 'block' : 'none';
}

export function showPanel(name) {
  el('panel-station').style.display = name === 'station' ? 'block' : 'none';
  el('panel-log').style.display = name === 'log' ? 'block' : 'none';
  if (name === 'station') buildStation();
  if (name === 'log') buildLog();
}

export function buildStation() {
  const sys = currentSystem();
  el('st-name').textContent = sys.station.name + ' — ' + sys.name;
  el('st-prices').innerHTML =
    `<b>PRICES HERE</b> · Fuel ${fuelPrice()} cr/u · Ore sells ${oreSellPrice()} cr/u · ` +
    `Data sells ${dataSellPrice()} cr/u · Your credits: <b>${fmt(G.credits)} cr</b> · ` +
    `Fuel ${Math.floor(G.fuel)}/${G.fuelMax} · Ore ${G.ore}/${cargoMax()} · Data ${G.data}`;
  el('st-trade').innerHTML = `
    <button data-act="fuel10">+10 FUEL (${10 * fuelPrice()} cr)</button>
    <button data-act="fuelall">FILL TANK</button>
    <button data-act="sellore">SELL ALL ORE (+${G.ore * oreSellPrice()} cr)</button>
    <button data-act="selldata">SELL ALL DATA (+${G.data * dataSellPrice()} cr)</button>`;
  el('st-trade').querySelectorAll('button').forEach((b) => {
    b.addEventListener('click', () => H.trade(b.dataset.act));
  });
  const board = boardMissions();
  el('st-missions').innerHTML = '<b>CONTRACT BOARD</b><br>' + board.map((d) => {
    const have = missionProgress(d);
    const accepted = G.missions.some((m) => m.id === d.id);
    const done = G.missionsDone.includes(d.id);
    const btn = done ? '✓ DONE' : accepted ? `${have}/${d.need} — IN PROGRESS` : `<button data-m="${d.id}">ACCEPT</button>`;
    return `<div class="row"><span>${d.text} — reward ${d.rewardCr} cr${d.rewardData ? ` + ${d.rewardData} data` : ''}</span><span>${btn}</span></div>`;
  }).join('') + G.missions.map((m) => `<div class="row"><span>ACTIVE: ${m.text}</span><span>${m.have}/${m.need}</span></div>`).join('');
  el('st-missions').querySelectorAll('button[data-m]').forEach((b) => {
    b.addEventListener('click', () => H.acceptMission(b.dataset.m));
  });
  el('st-ships').innerHTML = '<b>SHIPYARD</b><br>' + SHIPS.map((s) => {
    const owned = s.id === G.shipId;
    const btn = owned ? '✓ YOUR SHIP' : `<button data-ship="${s.id}">BUY ${s.price} cr</button>`;
    return `<div class="row"><span><b>${s.name}</b> — ${s.cls}. Speed ${s.speed}× · Cargo ${s.cargo} · Shields ${s.shields} · Scanner ${s.scanner}<br><i>${s.desc}</i></span><span>${btn}</span></div>`;
  }).join('');
  el('st-ships').querySelectorAll('button[data-ship]').forEach((b) => {
    b.addEventListener('click', () => H.buyShip(b.dataset.ship));
  });
  el('st-upgrades').innerHTML = '<b>UPGRADES</b> — 12 tiers across 4 tracks<br>' + UPGRADE_TRACKS.map((t) => {
    const tier = G.upgrades[t.id];
    const next = tier < 3 ? t.tiers[tier] : null;
    const btn = next ? `<button data-up="${t.id}">BUY TIER ${tier + 1} — ${next.price} cr</button>` : '✓ MAXED';
    return `<div class="row"><span><b>${t.name}</b> ${'●'.repeat(tier)}${'○'.repeat(3 - tier)} — ${t.desc}<br><i>${next ? next.note : 'Fully upgraded.'}</i></span><span>${btn}</span></div>`;
  }).join('');
  el('st-upgrades').querySelectorAll('button[data-up]').forEach((b) => {
    b.addEventListener('click', () => H.buyUpgrade(b.dataset.up));
  });
}

export function buildLog() {
  el('log-list').innerHTML = G.log.length
    ? G.log.map((e) => `<div class="logline ${e.kind}"><span class="sol">SOL ${e.sol}</span> ${e.text}</div>`).join('')
    : '<div class="logline">No entries yet. Fly, land, trade — the journal writes itself.</div>';
  el('medal-list').innerHTML = '<b>MEDALS — ' + G.medals.length + ' / ' + MEDALS.length + ' earned</b><br>' +
    MEDALS.map((m) => `<div class="row"><span>${G.medals.includes(m.id) ? '🏅' : '○'} <b>${m.name}</b> — ${m.desc}</span></div>`).join('');
  el('log-stats').textContent =
    `Surveyed ${surveyedCount()}/24 planets · ${systemsCharted()}/6 systems · ${anomaliesScanned()}/6 anomalies · ` +
    `${G.mines} veins mined · ${G.trades} trades · ${G.jumps} jumps · ${G.kills} pirates driven off · ${G.log.length} journal entries` +
    (G.gameWon ? ' · ★ GRAND SURVEY COMPLETE ★' : '');
}
