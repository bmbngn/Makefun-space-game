// economy.js — the real economy: fuel, ore, credits, survey data.
// Prices vary per station and drift with the sol, so where you sell matters.
// Fuel is a genuine constraint: thrust and jumps burn it, and running dry
// strands the ship until a rescue is paid for.
import { G, currentSystem } from './state.js';
import { addLog } from './log.js';
import { checkMedals } from './missions.js';

export function fuelPrice() {
  const st = currentSystem().station;
  return st.fuelPrice + (G.sol % 3);
}
export function oreSellPrice() {
  const st = currentSystem().station;
  return st.oreSell + (G.sol % 2);
}
export function oreBuyPrice() {
  return currentSystem().station.oreBuy;
}
export function dataSellPrice() {
  const st = currentSystem().station;
  return st.dataBuy + (G.sol % 4);
}
export function buyFuel(amount) {
  const cost = amount * fuelPrice();
  if (G.credits < cost) return { ok: false, why: 'Not enough credits.' };
  if (G.fuel + amount > G.fuelMax) return { ok: false, why: 'Fuel tank full.' };
  G.credits -= cost;
  G.fuel += amount;
  addLog(`Bought ${amount} fuel at ${currentSystem().station.name} for ${cost} cr.`, 'trade');
  checkMedals();
  return { ok: true };
}
export function sellOre(amount) {
  const n = Math.min(amount, G.ore);
  if (n <= 0) return { ok: false, why: 'No ore in the hold.' };
  const gain = n * oreSellPrice();
  G.ore -= n;
  G.credits += gain;
  G.trades++;
  addLog(`Sold ${n} ore at ${currentSystem().station.name} for ${gain} cr (${oreSellPrice()} cr each).`, 'trade');
  checkMedals();
  return { ok: true, gain };
}
export function sellData() {
  if (G.data <= 0) return { ok: false, why: 'No survey data to sell.' };
  const gain = G.data * dataSellPrice();
  addLog(`Sold ${G.data} survey data at ${currentSystem().station.name} for ${gain} cr.`, 'trade');
  G.credits += gain;
  G.data = 0;
  G.trades++;
  checkMedals();
  return { ok: true, gain };
}
// Stranded: out of fuel with no way to move. Rescue tows you to the station.
export function rescue() {
  const cost = 60;
  if (G.credits < cost) {
    // Broke and stranded: the station extends emergency credit, once per sol.
    G.credits = 0;
    addLog('Stranded with no credits — the station towed you in on emergency credit. Debt noted.', 'event');
  } else {
    G.credits -= cost;
    addLog(`Rescue tow to ${currentSystem().station.name} cost ${cost} cr.`, 'event');
  }
  G.x = 1200; G.y = 800; G.vx = 0; G.vy = 0;
  G.fuel = 25;
  G.rescued++;
  checkMedals();
}
export function burnFuel(amount) {
  G.fuel = Math.max(0, G.fuel - amount);
  return G.fuel <= 0;
}
