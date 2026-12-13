// Lantern Lake — static game data: layout, species, tackle and the sky.
// Everything the balance and the art direction hang off lives here so the
// simulation (world.js) and the painters (render.js, ui.js) stay in sync.

export const VIEW = { w: 1280, h: 720 };
export const SURFACE_Y = 336;          // water line
export const LAKEBED_Y = 668;          // sandy floor the plants root in
export const DOCK = { x0: -20, x1: 318, topY: 324 };
export const FISHER = { x: 232, feetY: 324 };
export const ROD_HANDLE = { x: 258, y: 272 };
export const CAST_MIN_X = 420;         // nearest a bobber can land
export const CAST_MAX_X = 1190;        // farthest (best rod, full power)
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 22;
export const FIRST_DAY_HOUR = 15;      // day 1 opens mid-afternoon

// Rarity 1 (common) .. 5 (legendary). `depth` is the band centre as a
// fraction of the water column, `hours` the time of day it feeds hardest,
// `price` coins per kilogram before the rarity multiplier.
export const SPECIES = [
  { id: 'minnow', name: 'Pebble Minnow', rarity: 1, depth: 0.18, kg: [0.05, 0.3], price: 26,
    len: 44, strength: 0.25, speed: 46, hours: 'day', pattern: 'plain',
    colors: { body: '#b9c9c4', belly: '#eef3ec', fin: '#8fa8a0', mark: '#7d968c' },
    blurb: 'A silver flicker that schools by the reeds.' },
  { id: 'perch', name: 'Sun Perch', rarity: 1, depth: 0.3, kg: [0.2, 1.1], price: 30,
    len: 72, strength: 0.45, speed: 52, hours: 'day', pattern: 'stripes',
    colors: { body: '#f2a541', belly: '#ffe3ae', fin: '#d97b2f', mark: '#8a4b1d' },
    blurb: 'Striped like late light on the water.' },
  { id: 'carp', name: 'Reed Carp', rarity: 2, depth: 0.55, kg: [0.8, 3.4], price: 24,
    len: 104, strength: 0.8, speed: 40, hours: 'any', pattern: 'scales',
    colors: { body: '#8a9a5b', belly: '#e6e3b8', fin: '#6d7f43', mark: '#57683a' },
    blurb: 'Patient, heavy, and fond of the weed beds.' },
  { id: 'trout', name: 'Cherry Trout', rarity: 2, depth: 0.38, kg: [0.4, 1.8], price: 44,
    len: 88, strength: 0.7, speed: 74, hours: 'dawn', pattern: 'band',
    colors: { body: '#7fa8a0', belly: '#f6e8e4', fin: '#5d857c', mark: '#e86a92' },
    blurb: 'A pink ribbon down a green-silver flank.' },
  { id: 'discus', name: 'Ember Discus', rarity: 3, depth: 0.45, kg: [0.3, 0.9], price: 78,
    len: 66, strength: 0.55, speed: 44, hours: 'day', pattern: 'disc',
    colors: { body: '#e4572e', belly: '#f6a05c', fin: '#b83a1c', mark: '#7e2410' },
    blurb: 'A round coal of a fish, warm to the eye.' },
  { id: 'catfish', name: 'Bubble Catfish', rarity: 3, depth: 0.85, kg: [1.2, 5.5], price: 36,
    len: 118, strength: 1.05, speed: 34, hours: 'dusk', pattern: 'whiskers',
    colors: { body: '#4a5d7e', belly: '#c3cede', fin: '#35465f', mark: '#2c3a50' },
    blurb: 'Whiskers tasting the mud for supper.' },
  { id: 'pike', name: 'Moss Pike', rarity: 3, depth: 0.42, kg: [1.0, 4.6], price: 48,
    len: 132, strength: 1.25, speed: 88, hours: 'any', pattern: 'spots',
    colors: { body: '#4f7d4a', belly: '#dfe8c8', fin: '#3c6238', mark: '#cfe3a8' },
    blurb: 'A green arrow. It does not come quietly.' },
  { id: 'salmon', name: 'Mist Salmon', rarity: 3, depth: 0.34, kg: [1.4, 5.2], price: 56,
    len: 122, strength: 1.15, speed: 82, hours: 'dawn', pattern: 'spots',
    colors: { body: '#8fb4c7', belly: '#f2f6f4', fin: '#64879c', mark: '#3f5d70' },
    blurb: 'Runs at first light, silver over blue.' },
  { id: 'koi', name: 'Lantern Koi', rarity: 4, depth: 0.4, kg: [0.9, 3.2], price: 110,
    len: 108, strength: 0.95, speed: 50, hours: 'dusk', pattern: 'patches',
    colors: { body: '#f6f0e6', belly: '#fffaf0', fin: '#f0b429', mark: '#e4572e' },
    blurb: 'Orange and white, it carries the dock light with it.' },
  { id: 'tetra', name: 'Starlight Tetra', rarity: 4, depth: 0.26, kg: [0.04, 0.16], price: 320,
    len: 40, strength: 0.3, speed: 66, hours: 'night', pattern: 'glow',
    colors: { body: '#3a6fd8', belly: '#bcd8ff', fin: '#2c55ad', mark: '#7fe7ff' },
    blurb: 'A blue spark that only shows after dark.' },
  { id: 'eel', name: 'Moon Eel', rarity: 4, depth: 0.72, kg: [0.7, 2.8], price: 96,
    len: 148, strength: 1.1, speed: 58, hours: 'night', pattern: 'eel',
    colors: { body: '#6b5b95', belly: '#cbbfe8', fin: '#4e4170', mark: '#a58fd0' },
    blurb: 'A ribbon of dusk that ties itself in knots.' },
  { id: 'sturgeon', name: 'Golden Sturgeon', rarity: 5, depth: 0.88, kg: [4, 14], price: 130,
    len: 176, strength: 1.8, speed: 38, hours: 'any', pattern: 'plates',
    colors: { body: '#d9a441', belly: '#f6e3ae', fin: '#b07f26', mark: '#8a5f16' },
    blurb: 'The old gold of the deep. Hold on.' },
];

export const RARITY = [
  null,
  { label: 'Common', stars: 1, mult: 1.0, color: '#b9c9c4' },
  { label: 'Uncommon', stars: 2, mult: 1.25, color: '#7fc97f' },
  { label: 'Rare', stars: 3, mult: 1.7, color: '#5aa9e6' },
  { label: 'Epic', stars: 4, mult: 2.6, color: '#c792ea' },
  { label: 'Legendary', stars: 5, mult: 4.2, color: '#f6c453' },
];

// bite: how fast fish find it; rare: weight bonus for rarity 3+;
// price is per pack of `pack` baits. Bread is the free fallback.
export const BAITS = [
  { id: 'bread', name: 'Bread Crumb', price: 0, pack: 0, bite: 0.55, rare: 0.0,
    color: '#e8d8b0', blurb: 'Free, and the minnows know it.' },
  { id: 'worm', name: 'Earthworm', price: 18, pack: 10, bite: 1.0, rare: 0.15,
    color: '#c96f5a', blurb: 'The honest classic. Fish trust it.' },
  { id: 'shrimp', name: 'River Shrimp', price: 42, pack: 8, bite: 1.35, rare: 0.45,
    color: '#f2a0a0', blurb: 'Bigger fish come looking for these.' },
  { id: 'glow', name: 'Glow Lure', price: 70, pack: 6, bite: 1.2, rare: 0.9,
    color: '#7fe7ff', blurb: 'Shines at dusk; night fish cannot resist.' },
  { id: 'corn', name: 'Golden Corn', price: 110, pack: 5, bite: 1.5, rare: 1.4,
    color: '#f6c453', blurb: 'Said to call the old gold up from the deep.' },
];

// cast: metres of reach at full power; reel: px/s pulled in;
// line: tension headroom (higher snaps later).
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, cast: 560, reel: 118, line: 1.0,
    color: '#c9a86a', blurb: 'Cut from the grove behind the dock.' },
  { id: 'willow', name: 'Willow Rod', price: 160, cast: 680, reel: 140, line: 1.25,
    color: '#9a7b4f', blurb: 'Bends deep, forgives mistakes.' },
  { id: 'carbon', name: 'Carbon Rod', price: 420, cast: 800, reel: 168, line: 1.55,
    color: '#3d4756', blurb: 'Light, stiff, and very sure of itself.' },
  { id: 'lantern', name: 'Lantern Rod', price: 950, cast: 920, reel: 198, line: 1.9,
    color: '#7a4a2b', blurb: 'Its tip glows. The lake notices.' },
];

export const GEAR = [
  { id: 'lantern', name: 'Wide Lantern', price: 220,
    blurb: 'A broader glow: rare fish feed near your dock at dusk and night.' },
  { id: 'charm', name: 'Lucky Charm', price: 340,
    blurb: 'Buyers pay 15% more for every fish you land.' },
  { id: 'basket', name: 'Big Basket', price: 260,
    blurb: 'Daily target rewards pay double.' },
];

// Sky keyframes by hour. Palettes are interpolated between neighbours so
// dawn melts into noon, noon into the long amber evening, evening to night.
export const SKY_KEYS = [
  { hour: 5.5, top: '#2c3e63', horizon: '#e8a37c', sun: '#ffd9a0', sunY: 0.92,
    far: '#4a5d7e', near: '#2f4258', waterTop: '#3d6e8a', waterDeep: '#17384f',
    dark: 0.34, stars: 0.25, glow: 0.8 },
  { hour: 7.5, top: '#6fb3d9', horizon: '#f6d9a8', sun: '#fff0c0', sunY: 0.55,
    far: '#7d9db5', near: '#4a6e63', waterTop: '#4f97ad', waterDeep: '#1d4e63',
    dark: 0.06, stars: 0, glow: 0.25 },
  { hour: 12, top: '#4aa3d8', horizon: '#cfe8ef', sun: '#fff7d6', sunY: 0.16,
    far: '#8fb4c7', near: '#527a63', waterTop: '#3f9db8', waterDeep: '#17506b',
    dark: 0, stars: 0, glow: 0.05 },
  { hour: 16.5, top: '#5a9fd0', horizon: '#f2d8a8', sun: '#ffe9b0', sunY: 0.42,
    far: '#7d9db5', near: '#46685a', waterTop: '#4393ac', waterDeep: '#1a4c63',
    dark: 0.04, stars: 0, glow: 0.2 },
  { hour: 18.8, top: '#5b5f9e', horizon: '#f6a05c', sun: '#ffb347', sunY: 0.86,
    far: '#5d5a85', near: '#33455c', waterTop: '#3d7396', waterDeep: '#16384f',
    dark: 0.2, stars: 0.08, glow: 0.85 },
  { hour: 20.2, top: '#2c3560', horizon: '#c96f5a', sun: '#ff8c5a', sunY: 1.04,
    far: '#3d4470', near: '#232f45', waterTop: '#2c5a7a', waterDeep: '#10283e',
    dark: 0.42, stars: 0.55, glow: 1 },
  { hour: 22, top: '#141c38', horizon: '#3d4470', sun: '#f2ead8', sunY: 0.3,
    far: '#232c4a', near: '#161f33', waterTop: '#1d4258', waterDeep: '#0a1e30',
    dark: 0.58, stars: 1, glow: 1 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
export function baitById(id) {
  return BAITS.find((b) => b.id === id) || BAITS[0];
}
export function rodById(id) {
  return RODS.find((r) => r.id === id) || RODS[0];
}
export function gearById(id) {
  return GEAR.find((g) => g.id === id) || GEAR[0];
}

// Coins a landed fish sells for, before the lucky-charm bonus.
export function fishValue(species, kg) {
  return Math.max(3, Math.round(kg * species.price * RARITY[species.rarity].mult / 3));
}
