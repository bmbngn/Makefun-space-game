// ship.js — the 4 ships and the 12 upgrades (4 tracks x 3 tiers).
// Stats are real: speed changes thrust, cargo changes hold size, shields
// change storm/pirate survival, scanner changes anomaly reveal range.
import { G } from './state.js';

export const SHIPS = [
  { id: 'dartwing', name: 'DARTWING', cls: 'Starter skiff', price: 0, speed: 1.0, cargo: 40, shields: 50, scanner: 1, desc: 'Quick little skiff. Light hold, light shields, honest starter.' },
  { id: 'mule', name: 'MULE', cls: 'Heavy hauler', price: 450, speed: 0.8, cargo: 110, shields: 70, scanner: 1, desc: 'Slow, fat and hard to kill. Hauls a fortune of ore per run.' },
  { id: 'longeye', name: 'LONGEYE', cls: 'Survey scout', price: 600, speed: 1.25, cargo: 55, shields: 45, scanner: 3, desc: 'Built for the Grand Survey. Sees anomalies from far away.' },
  { id: 'starwhale', name: 'STARWHALE', cls: 'Deep cruiser', price: 1400, speed: 1.05, cargo: 160, shields: 120, scanner: 2, desc: 'A flying station. Huge hold, huge shields, jumps far.' },
];

export const UPGRADE_TRACKS = [
  { id: 'engine', name: 'ENGINE', desc: 'Faster thrust, cheaper and longer jumps.',
    tiers: [
      { price: 120, note: 'Ion injectors: +25% thrust, -3 fuel per jump, +220 jump range' },
      { price: 320, note: 'Plasma coils: +25% thrust, -3 fuel per jump, +220 jump range' },
      { price: 700, note: 'Antimatter drive: +25% thrust, -3 fuel per jump, +220 jump range' },
    ] },
  { id: 'shields', name: 'SHIELDS', desc: 'Survive storms, rocks and pirate fire.',
    tiers: [
      { price: 140, note: '+40 max shields, storms drain half as fast' },
      { price: 340, note: '+40 max shields, pirate hits hurt half as much' },
      { price: 720, note: '+60 max shields, asteroid hits glance off' },
    ] },
  { id: 'cargo', name: 'CARGO', desc: 'Hold more ore per mining run.',
    tiers: [
      { price: 110, note: '+35 ore hold' },
      { price: 300, note: '+45 ore hold' },
      { price: 650, note: '+60 ore hold' },
    ] },
  { id: 'scanner', name: 'SCANNER', desc: 'Reveal hidden anomalies and rich veins.',
    tiers: [
      { price: 130, note: '+1 scan range, anomalies show from 700u' },
      { price: 330, note: '+1 scan range, rich veins glow on the surface' },
      { price: 680, note: '+1 scan range, anomalies show from anywhere in-system' },
    ] },
];

export function currentShip() {
  return SHIPS.find((s) => s.id === G.shipId);
}
export function shipSpeed() {
  return currentShip().speed * (1 + 0.25 * G.upgrades.engine);
}
export function cargoMax() {
  return currentShip().cargo + [0, 35, 80, 140][G.upgrades.cargo];
}
export function shieldsMax() {
  return currentShip().shields + [0, 40, 80, 140][G.upgrades.shields];
}
export function scannerRange() {
  const base = currentShip().scanner + G.upgrades.scanner;
  return [0, 700, 1100, 99999][Math.min(3, base)];
}
export function fuelMax() {
  return 100 + 20 * G.upgrades.engine;
}
export function buyShip(id) {
  const ship = SHIPS.find((s) => s.id === id);
  if (!ship || G.credits < ship.price) return false;
  G.credits -= ship.price;
  G.shipId = id;
  G.shields = shieldsMax();
  G.oreMax = cargoMax();
  G.fuelMax = fuelMax();
  return true;
}
export function buyUpgrade(trackId) {
  const track = UPGRADE_TRACKS.find((t) => t.id === trackId);
  if (!track) return false;
  const tier = G.upgrades[trackId];
  if (tier >= 3) return false;
  const price = track.tiers[tier].price;
  if (G.credits < price) return false;
  G.credits -= price;
  G.upgrades[trackId] = tier + 1;
  G.oreMax = cargoMax();
  G.fuelMax = fuelMax();
  if (G.shields > shieldsMax()) G.shields = shieldsMax();
  return true;
}
