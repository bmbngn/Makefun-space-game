// log.js — the captain's journal. Every discovery, trade, mission and event
// is recorded here as a real growing record the player can re-read in-game.
import { G } from './state.js';

export function addLog(text, kind = 'info') {
  G.log.unshift({ sol: G.sol, text, kind });
  if (G.log.length > 200) G.log.length = 200;
  const el = document.getElementById('log-ticker');
  if (el) el.textContent = `SOL ${G.sol} — ${text}`;
}

export function logCount() {
  return G.log.length;
}
