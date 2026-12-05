// missions.js — the 18 station contracts and the 24 medals.
// Contracts are real: progress is tracked from actual play (ore in hold,
// planets surveyed, anomalies scanned) and paid out at a station.
import { G } from './state.js';
import { addLog } from './log.js';
import { allPlanets } from './world.js';

export const MISSION_DEFS = [
  { id: 'm-ore-10', kind: 'deliver', need: 10, rewardCr: 90, rewardData: 0, text: 'Deliver 10 ore to any station' },
  { id: 'm-ore-25', kind: 'deliver', need: 25, rewardCr: 220, rewardData: 2, text: 'Deliver 25 ore to any station' },
  { id: 'm-ore-50', kind: 'deliver', need: 50, rewardCr: 480, rewardData: 5, text: 'Deliver 50 ore to any station' },
  { id: 'm-survey-3', kind: 'survey', need: 3, rewardCr: 120, rewardData: 6, text: 'Survey 3 planets (land and scan them)' },
  { id: 'm-survey-6', kind: 'survey', need: 6, rewardCr: 280, rewardData: 12, text: 'Survey 6 planets' },
  { id: 'm-survey-12', kind: 'survey', need: 12, rewardCr: 650, rewardData: 25, text: 'Survey 12 planets' },
  { id: 'm-survey-all', kind: 'survey', need: 24, rewardCr: 1500, rewardData: 60, text: 'THE GRAND SURVEY: survey all 24 planets' },
  { id: 'm-anomaly-1', kind: 'anomaly', need: 1, rewardCr: 150, rewardData: 10, text: 'Scan 1 hidden anomaly' },
  { id: 'm-anomaly-3', kind: 'anomaly', need: 3, rewardCr: 420, rewardData: 24, text: 'Scan 3 hidden anomalies' },
  { id: 'm-anomaly-6', kind: 'anomaly', need: 6, rewardCr: 900, rewardData: 50, text: 'Scan all 6 hidden anomalies' },
  { id: 'm-systems-3', kind: 'systems', need: 3, rewardCr: 200, rewardData: 8, text: 'Chart 3 star systems (jump to them)' },
  { id: 'm-systems-6', kind: 'systems', need: 6, rewardCr: 800, rewardData: 30, text: 'Chart all 6 star systems' },
  { id: 'm-mine-20', kind: 'mine', need: 20, rewardCr: 160, rewardData: 3, text: 'Mine 20 ore nodes' },
  { id: 'm-mine-60', kind: 'mine', need: 60, rewardCr: 520, rewardData: 10, text: 'Mine 60 ore nodes' },
  { id: 'm-trade-5', kind: 'trade', need: 5, rewardCr: 140, rewardData: 4, text: 'Complete 5 trades at stations' },
  { id: 'm-pirate-3', kind: 'pirate', need: 3, rewardCr: 300, rewardData: 6, text: 'Drive off 3 pirates' },
  { id: 'm-data-50', kind: 'data', need: 50, rewardCr: 350, rewardData: 0, text: 'Hold 50 survey data at once' },
  { id: 'm-rich', kind: 'credits', need: 2000, rewardCr: 500, rewardData: 20, text: 'Hold 2,000 credits at once' },
];

export function surveyedCount() {
  return Object.values(G.surveyed).filter((s) => s.surveyed).length;
}
export function systemsCharted() {
  const seen = new Set(Object.keys(G.surveyed).map((id) => {
    const p = allPlanets().find((x) => x.id === id);
    return p ? p.systemId : null;
  }));
  seen.add(G.systemId);
  return [...seen].filter(Boolean).length;
}
export function anomaliesScanned() {
  // G.revealed holds one key per anomaly found ('an-x') plus a second
  // ':done' key once its data is collected — count each anomaly once.
  return Object.keys(G.revealed).filter((k) => !k.endsWith(':done')).length;
}
export function missionProgress(def) {
  switch (def.kind) {
    case 'deliver': return Math.min(G.ore, def.need);
    case 'survey': return Math.min(surveyedCount(), def.need);
    case 'anomaly': return Math.min(anomaliesScanned(), def.need);
    case 'systems': return Math.min(systemsCharted(), def.need);
    case 'mine': return Math.min(G.mines, def.need);
    case 'trade': return Math.min(G.trades, def.need);
    case 'pirate': return Math.min(G.kills, def.need);
    case 'data': return Math.min(G.data, def.need);
    case 'credits': return Math.min(G.credits, def.need);
    default: return 0;
  }
}
export function boardMissions() {
  // The station board shows 3 contracts at a time, rotating by sol.
  const start = (G.sol - 1) % MISSION_DEFS.length;
  const out = [];
  for (let i = 0; i < 3; i++) out.push(MISSION_DEFS[(start + i) % MISSION_DEFS.length]);
  return out;
}
export function acceptMission(id) {
  if (G.missions.some((m) => m.id === id)) return false;
  if (G.missionsDone.includes(id)) return false;
  const def = MISSION_DEFS.find((d) => d.id === id);
  if (!def) return false;
  G.missions.push({ ...def, have: 0 });
  addLog(`Accepted contract: ${def.text}.`, 'mission');
  return true;
}
export function checkMissions() {
  for (const m of [...G.missions]) {
    const def = MISSION_DEFS.find((d) => d.id === m.id);
    const have = missionProgress(def);
    m.have = have;
    if (have >= def.need) {
      G.missions = G.missions.filter((x) => x.id !== m.id);
      G.missionsDone.push(m.id);
      G.credits += def.rewardCr;
      G.data += def.rewardData;
      addLog(`CONTRACT COMPLETE: ${def.text} — paid ${def.rewardCr} cr${def.rewardData ? ` + ${def.rewardData} data` : ''}.`, 'mission');
      toast(`CONTRACT COMPLETE +${def.rewardCr} cr`);
      checkMedals();
    }
  }
}
export function toast(text) {
  G.toast = text;
  G.toastUntil = performance.now() + 3500;
}

export const MEDALS = [
  { id: 'md-first-land', name: 'First Footfall', desc: 'Land on your first planet' },
  { id: 'md-first-ore', name: 'First Ore', desc: 'Mine your first ore node' },
  { id: 'md-first-trade', name: 'First Deal', desc: 'Make your first trade' },
  { id: 'md-first-scan', name: 'First Signal', desc: 'Scan your first anomaly' },
  { id: 'md-first-jump', name: 'First Jump', desc: 'Jump to a new star system' },
  { id: 'md-first-mission', name: 'Contractor', desc: 'Complete your first contract' },
  { id: 'md-survey-6', name: 'Surveyor', desc: 'Survey 6 planets' },
  { id: 'md-survey-12', name: 'Cartographer', desc: 'Survey 12 planets' },
  { id: 'md-survey-all', name: 'GRAND SURVEYOR', desc: 'Survey all 24 planets' },
  { id: 'md-systems-all', name: 'Galaxy Charted', desc: 'Visit all 6 star systems' },
  { id: 'md-ship-2', name: 'Second Ship', desc: 'Buy your second ship' },
  { id: 'md-ship-4', name: 'Full Fleet', desc: 'Own the Starwhale' },
  { id: 'md-upgrade-1', name: 'Tinkerer', desc: 'Buy your first upgrade' },
  { id: 'md-upgrade-6', name: 'Engineer', desc: 'Own 6 upgrade tiers' },
  { id: 'md-upgrade-12', name: 'Maxed Out', desc: 'Own all 12 upgrade tiers' },
  { id: 'md-rich-1000', name: 'Prosperous', desc: 'Hold 1,000 credits' },
  { id: 'md-rich-5000', name: 'Tycoon', desc: 'Hold 5,000 credits' },
  { id: 'md-pirate-1', name: 'Pirate Repellent', desc: 'Drive off a pirate' },
  { id: 'md-pirate-5', name: 'Pirate Hunter', desc: 'Drive off 5 pirates' },
  { id: 'md-storm', name: 'Storm Rider', desc: 'Survive a solar storm' },
  { id: 'md-rescue', name: 'Towed Home', desc: 'Get rescued after running dry' },
  { id: 'md-anomaly-all', name: 'Anomaly Hunter', desc: 'Scan all 6 anomalies' },
  { id: 'md-mine-50', name: 'Deep Miner', desc: 'Mine 50 ore nodes' },
  { id: 'md-win', name: 'STARLIGHT LEGEND', desc: 'Finish the Grand Survey: all 6 systems charted, all 24 planets surveyed' },
];

export function awardMedal(id) {
  if (G.medals.includes(id)) return;
  G.medals.push(id);
  const m = MEDALS.find((x) => x.id === id);
  if (m) {
    addLog(`MEDAL EARNED: ${m.name} — ${m.desc}.`, 'medal');
    toast(`MEDAL: ${m.name}`);
  }
}

export function checkMedals() {
  const totalUp = Object.values(G.upgrades).reduce((a, b) => a + b, 0);
  if (Object.keys(G.surveyed).length >= 1) awardMedal('md-first-land');
  if (G.mines >= 1) awardMedal('md-first-ore');
  if (G.trades >= 1) awardMedal('md-first-trade');
  if (anomaliesScanned() >= 1) awardMedal('md-first-scan');
  if (G.jumps >= 1) awardMedal('md-first-jump');
  if (G.missionsDone.length >= 1) awardMedal('md-first-mission');
  if (surveyedCount() >= 6) awardMedal('md-survey-6');
  if (surveyedCount() >= 12) awardMedal('md-survey-12');
  if (surveyedCount() >= 24) awardMedal('md-survey-all');
  if (systemsCharted() >= 6) awardMedal('md-systems-all');
  if (G.shipId !== 'dartwing') awardMedal('md-ship-2');
  if (G.shipId === 'starwhale') awardMedal('md-ship-4');
  if (totalUp >= 1) awardMedal('md-upgrade-1');
  if (totalUp >= 6) awardMedal('md-upgrade-6');
  if (totalUp >= 12) awardMedal('md-upgrade-12');
  if (G.credits >= 1000) awardMedal('md-rich-1000');
  if (G.credits >= 5000) awardMedal('md-rich-5000');
  if (G.kills >= 1) awardMedal('md-pirate-1');
  if (G.kills >= 5) awardMedal('md-pirate-5');
  if (G.mines >= 50) awardMedal('md-mine-50');
  if (anomaliesScanned() >= 6) awardMedal('md-anomaly-all');
  if (surveyedCount() >= 24 && systemsCharted() >= 6 && !G.gameWon) {
    G.gameWon = true;
    awardMedal('md-win');
    addLog('THE GRAND SURVEY IS COMPLETE. All 6 systems charted, all 24 planets surveyed. You are a Starlight Legend.', 'medal');
  }
  checkMissions();
}
