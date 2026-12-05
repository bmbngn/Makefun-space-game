// state.js — the single mutable game state for Starlight Prospector.
// Every other module reads or mutates this one object, so a save is just
// JSON.stringify of it and a screenshot setup is just field assignments.
import { SYSTEMS } from './world.js';

export const SAVE_KEY = 'starlight-prospector-save-v1';

export function freshState() {
  return {
    screen: 'title', // title | map | fly | surface | station | log
    prevScreen: 'fly',
    sol: 1,
    time: 0,
    credits: 120,
    fuel: 80,
    fuelMax: 100,
    ore: 0,
    oreMax: 40,
    data: 0,
    hull: 100,
    shields: 50,
    shipId: 'dartwing',
    systemId: 'aurelia',
    // Ship position inside the current system (world units, 0..2400 x 0..1600).
    x: 1200, y: 800, vx: 0, vy: 0, angle: -Math.PI / 2,
    // Upgrades owned: { engine: 0..3, shields: 0..3, cargo: 0..3, scanner: 0..3 }
    upgrades: { engine: 0, shields: 0, cargo: 0, scanner: 0 },
    // Survey progress: planetId -> { landed, mined, surveyed }
    surveyed: {},
    // Hidden sites revealed by the scanner: siteId -> true
    revealed: {},
    // Station stock/prices are derived in economy.js from the sol + station seed.
    missions: [], // accepted contracts { id, kind, target, need, have, rewardCr, rewardData, station }
    missionsDone: [],
    medals: [], // medal ids earned
    log: [],
    // Surface (rover) mode state
    rover: { x: 400, y: 300, vx: 0, vy: 0, angle: 0, planetId: null, nodes: [] },
    // Transient combat / hazard state
    pirates: [],
    asteroids: [],
    storm: null, // { systemId, until }
    toast: '',
    toastUntil: 0,
    muted: true,
    discoveredCount: 0,
    trades: 0,
    mines: 0,
    jumps: 0,
    kills: 0,
    rescued: 0,
    gameWon: false,
    // Debug/test hook data, not saved
    _seed: 7,
  };
}

export const G = freshState();

export function currentSystem() {
  return SYSTEMS.find((s) => s.id === G.systemId);
}

export function saveGame() {
  try {
    const copy = { ...G };
    delete copy._seed;
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
    return true;
  } catch (e) { return false; }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    Object.assign(G, freshState(), data);
    return true;
  } catch (e) { return false; }
}

export function resetGame() {
  const fresh = freshState();
  for (const k of Object.keys(G)) delete G[k];
  Object.assign(G, fresh);
}
