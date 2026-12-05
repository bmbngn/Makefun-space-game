// world.js — the charted galaxy: 6 star systems, 24 planets/sites, 6 stations.
// Each planet has a distinct terrain palette, ore yield, hazard and flavour,
// so every landing reads as a different place.
export const SYSTEMS = [
  {
    id: 'aurelia', name: 'AURELIA', star: 'G-type yellow star', color: '#ffd76a',
    x: 180, y: 150, danger: 1, desc: 'Calm home system. Gentle suns, honest prices, good first ore.',
    station: { id: 'st-aurelia', name: 'Aurelia Gate Station', fuelPrice: 2, oreBuy: 9, oreSell: 12, dataBuy: 22 },
    planets: [
      { id: 'p-merrow', name: 'Merrow', kind: 'Ocean world', color: '#2e86de', land: '#1d6f5c', ore: 'Tide Iron', yield: 6, hazard: 'none', desc: 'Shallow seas over iron reefs. Easy mining, calm skies.' },
      { id: 'p-dune', name: 'Dune Kess', kind: 'Desert world', color: '#e8b64c', land: '#c98f2e', ore: 'Sun Quartz', yield: 8, hazard: 'storm', desc: 'Glass dunes and quartz veins. Solar storms sweep the flats.' },
      { id: 'p-thorn', name: 'Thornwick', kind: 'Jungle world', color: '#3fae5a', land: '#2c7a3f', ore: 'Spore Copper', yield: 7, hazard: 'none', desc: 'Thick canopy, copper-rich roots. Watch the spore fog.' },
      { id: 'p-ash', name: 'Ashfall', kind: 'Volcanic world', color: '#e05a2e', land: '#5c2a1a', ore: 'Magma Basalt', yield: 10, hazard: 'storm', desc: 'Lava rivers, basalt heavy with ore. Hot work, rich pay.' },
    ],
  },
  {
    id: 'kestrel', name: 'KESTREL REACH', star: 'K-type orange star', color: '#ff9a4d',
    x: 620, y: 120, danger: 2, desc: 'Frontier reach. Pirates prowl the belt; the ore pays for the risk.',
    station: { id: 'st-kestrel', name: 'Kestrel Freeport', fuelPrice: 3, oreBuy: 11, oreSell: 15, dataBuy: 26 },
    planets: [
      { id: 'p-belt', name: 'Beltmoor', kind: 'Asteroid belt site', color: '#9aa5b1', land: '#6b7280', ore: 'Belt Nickel', yield: 9, hazard: 'asteroids', desc: 'A drifting rockfield. Rich nickel, constant rockfall.' },
      { id: 'p-rust', name: 'Rusthaven', kind: 'Barren world', color: '#b5651d', land: '#7a4a21', ore: 'Rust Ore', yield: 6, hazard: 'pirates', desc: 'Dead seas of rust. Pirates cache loot in the wrecks.' },
      { id: 'p-gale', name: 'Galewind', kind: 'Storm world', color: '#7ec8e3', land: '#3f7d99', ore: 'Storm Glass', yield: 9, hazard: 'storm', desc: 'Winds that strip paint. Storm glass forms in the gales.' },
      { id: 'p-ember', name: 'Emberlyn', kind: 'Volcanic world', color: '#ff6b35', land: '#7a2d12', ore: 'Ember Ore', yield: 11, hazard: 'storm', desc: 'A cooling ember of a world. Dense ore, dense heat.' },
    ],
  },
  {
    id: 'varn', name: 'VARN DEEP', star: 'M-type red dwarf', color: '#ff5a5a',
    x: 1020, y: 220, danger: 2, desc: 'Deep red dark. Old ruins, strange signals, good survey data.',
    station: { id: 'st-varn', name: 'Varn Deep Anchorage', fuelPrice: 3, oreBuy: 10, oreSell: 14, dataBuy: 30 },
    planets: [
      { id: 'p-gloom', name: 'Gloomspire', kind: 'Ruined world', color: '#8e6cc8', land: '#4a3566', ore: 'Relic Alloy', yield: 10, hazard: 'pirates', desc: 'Broken spires of a dead colony. Relic alloy in the rubble.' },
      { id: 'p-frost', name: 'Frostbite', kind: 'Ice world', color: '#bfe9ff', land: '#7fb8d9', ore: 'Glacier Ore', yield: 7, hazard: 'none', desc: 'Kilometres of blue ice over ore seams. Cold and quiet.' },
      { id: 'p-mire', name: 'Mire', kind: 'Swamp world', color: '#5a7d4a', land: '#3d5c33', ore: 'Bog Iron', yield: 6, hazard: 'storm', desc: 'Gas bubbles, sinking ground, honest bog iron.' },
      { id: 'p-hollow', name: 'Hollow', kind: 'Hollow moon', color: '#c9c9c9', land: '#8a8a8a', ore: 'Moon Silver', yield: 12, hazard: 'asteroids', desc: 'A moon with a hollow heart. Silver veins, falling rock.' },
    ],
  },
  {
    id: 'solenne', name: 'SOLENNE', star: 'B-type blue star', color: '#7ab8ff',
    x: 300, y: 480, danger: 3, desc: 'Bright blue giant. Blinding light, blinding prices for survey data.',
    station: { id: 'st-solenne', name: 'Solenne Beacon', fuelPrice: 4, oreBuy: 12, oreSell: 16, dataBuy: 34 },
    planets: [
      { id: 'p-lumen', name: 'Lumen', kind: 'Crystal world', color: '#a5f2e8', land: '#5fb8ad', ore: 'Lumen Crystal', yield: 12, hazard: 'storm', desc: 'Crystal plains that sing in the blue light. Fragile, priceless.' },
      { id: 'p-tide', name: 'Tidemark', kind: 'Ocean world', color: '#1f7ae0', land: '#155a8a', ore: 'Deep Ore', yield: 8, hazard: 'none', desc: 'Tides a hundred metres high. Ore on the tidal shelves.' },
      { id: 'p-veldt', name: 'Veldt', kind: 'Savanna world', color: '#d9c25a', land: '#a88f2e', ore: 'Savanna Gold', yield: 9, hazard: 'pirates', desc: 'Golden grass to the horizon. Pirates love the open ground.' },
      { id: 'p-shard', name: 'Shard', kind: 'Shattered world', color: '#d0d8ff', land: '#8a94c9', ore: 'Shard Ore', yield: 11, hazard: 'asteroids', desc: 'A planet cracked in half. Ore glints in the fracture.' },
    ],
  },
  {
    id: 'driftwood', name: 'DRIFTWOOD EXPANSE', star: 'Binary stars', color: '#ffe9a8',
    x: 760, y: 520, danger: 3, desc: 'Two suns, drifting wreck-fields, and the best hidden anomalies.',
    station: { id: 'st-drift', name: 'Driftwood Salvage', fuelPrice: 3, oreBuy: 13, oreSell: 17, dataBuy: 28 },
    planets: [
      { id: 'p-wreck', name: 'Wreckfield', kind: 'Debris site', color: '#a8a29e', land: '#6e6a66', ore: 'Salvage Steel', yield: 10, hazard: 'asteroids', desc: 'A graveyard of old ships. Salvage steel, salvage stories.' },
      { id: 'p-bloom', name: 'Bloom', kind: 'Garden world', color: '#ff8fb3', land: '#c25a7d', ore: 'Bloom Ore', yield: 8, hazard: 'none', desc: 'Flowers the size of houses. Gentle, strange, generous.' },
      { id: 'p-ink', name: 'Inkwell', kind: 'Dark world', color: '#3a3f5c', land: '#23263a', ore: 'Ink Ore', yield: 11, hazard: 'pirates', desc: 'A world in permanent dusk. Pirates hide in the dark.' },
      { id: 'p-cinder', name: 'Cinder', kind: 'Ash world', color: '#8a8a8a', land: '#4d4d4d', ore: 'Cinder Ore', yield: 9, hazard: 'storm', desc: 'Grey ash, grey skies, grey ore that sells bright.' },
    ],
  },
  {
    id: 'maw', name: "THE MAW'S EDGE", star: 'Neutron star remnant', color: '#c084fc',
    x: 1080, y: 520, danger: 4, desc: 'The edge of a dead star. The richest ore and data in the galaxy — and the worst storms.',
    station: { id: 'st-maw', name: "Maw's Edge Outpost", fuelPrice: 5, oreBuy: 15, oreSell: 20, dataBuy: 40 },
    planets: [
      { id: 'p-event', name: 'Eventide', kind: 'Twilight world', color: '#b18cff', land: '#6a4a9e', ore: 'Event Ore', yield: 14, hazard: 'storm', desc: 'Half in light, half in the Maw shadow. Ore like nowhere else.' },
      { id: 'p-nerve', name: 'Nerve', kind: 'Crystal world', color: '#7df9d0', land: '#2f8a6d', ore: 'Nerve Crystal', yield: 13, hazard: 'storm', desc: 'Crystals that hum with the neutron pulse. Scan them twice.' },
      { id: 'p-grave', name: 'Gravemaw', kind: 'Ruined world', color: '#5c5470', land: '#38324a', ore: 'Grave Alloy', yield: 13, hazard: 'pirates', desc: 'The last colony before the Maw. Its alloy is still there.' },
      { id: 'p-pale', name: 'Pale', kind: 'Ice world', color: '#e8f4ff', land: '#9fc3dd', ore: 'Pale Ore', yield: 10, hazard: 'asteroids', desc: 'White ice under a violet sky. Quiet, except for the rocks.' },
    ],
  },
];

// Planet positions inside a system view (world units, 2400 x 1600).
export const PLANET_POS = {
  'p-merrow': [520, 420], 'p-dune': [1500, 380], 'p-thorn': [700, 1150], 'p-ash': [1800, 1100],
  'p-belt': [600, 500], 'p-rust': [1600, 420], 'p-gale': [750, 1150], 'p-ember': [1750, 1150],
  'p-gloom': [600, 450], 'p-frost': [1600, 400], 'p-mire': [700, 1150], 'p-hollow': [1800, 1100],
  'p-lumen': [600, 450], 'p-tide': [1600, 420], 'p-veldt': [750, 1150], 'p-shard': [1800, 1100],
  'p-wreck': [600, 480], 'p-bloom': [1600, 420], 'p-ink': [750, 1150], 'p-cinder': [1800, 1150],
  'p-event': [600, 450], 'p-nerve': [1600, 400], 'p-grave': [750, 1150], 'p-pale': [1800, 1100],
};
export const STATION_POS = [1200, 800];

export function allPlanets() {
  return SYSTEMS.flatMap((s) => s.planets.map((p) => ({ ...p, systemId: s.id, systemName: s.name })));
}
export function planetById(id) {
  return allPlanets().find((p) => p.id === id);
}
export function systemById(id) {
  return SYSTEMS.find((s) => s.id === id);
}
export function systemOfPlanet(planetId) {
  return SYSTEMS.find((s) => s.planets.some((p) => p.id === planetId));
}
// Jump cost in fuel between two systems, by map distance and engine tier.
export function jumpCost(fromId, toId, engineTier) {
  const a = systemById(fromId), b = systemById(toId);
  if (!a || !b) return 99;
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  const raw = Math.round(8 + d / 55 - engineTier * 3);
  return Math.max(4, raw);
}
export function jumpRange(engineTier) {
  return 700 + engineTier * 220;
}
export function mapDistance(fromId, toId) {
  const a = systemById(fromId), b = systemById(toId);
  return Math.hypot(a.x - b.x, a.y - b.y);
}
// Hidden anomaly sites, one per system, revealed by the scanner.
export const ANOMALIES = [
  { id: 'an-aurelia', systemId: 'aurelia', name: 'Whisper Signal', x: 2050, y: 300, data: 14 },
  { id: 'an-kestrel', systemId: 'kestrel', name: 'Ghost Freighter', x: 300, y: 300, data: 18 },
  { id: 'an-varn', systemId: 'varn', name: 'Old Beacon', x: 2050, y: 1250, data: 20 },
  { id: 'an-solenne', systemId: 'solenne', name: 'Blue Choir', x: 300, y: 1300, data: 24 },
  { id: 'an-driftwood', systemId: 'driftwood', name: 'Drift Archive', x: 2050, y: 300, data: 26 },
  { id: 'an-maw', systemId: 'maw', name: 'Maw Echo', x: 300, y: 300, data: 34 },
];
