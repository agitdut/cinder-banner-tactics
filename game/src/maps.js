// maps.js — terrain rules and the three missions of the Cinder Banner campaign.
// Every tile character carries a tactical meaning: cover, height, a choke point,
// a healing stronghold, or ground only wings and ford-runners can cross.

export const COLS = 12;
export const ROWS = 9;

export const TERRAIN = {
  ".": { name: "Meadow", cost: 1, evade: 0, cover: 0, note: "Open ground." },
  "=": { name: "Ember road", cost: 1, evade: 0, cover: 0, note: "Fast, but no cover." },
  F: { name: "Ashwood", cost: 2, evade: 20, cover: 2, note: "Forest cover: foes hit −20%, damage −2." },
  H: { name: "Cinder hill", cost: 2, evade: 5, cover: 1, note: "High ground: ranged +15% hit, +1 range." },
  "~": { name: "River", cost: 99, evade: 0, cover: 0, note: "Impassable, except wings and the Rider's ford." },
  B: { name: "Stone bridge", cost: 1, evade: 0, cover: 0, note: "A choke point over the river." },
  "#": { name: "Ruin wall", cost: 99, evade: 0, cover: 0, note: "Blocks movement. Wings fly over." },
  T: { name: "Banner fort", cost: 1, evade: 10, cover: 3, note: "Stronghold: damage −3, heals 3 each round." },
};

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[map.rows[y][x]];
}
export function tileChar(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return "#";
  return map.rows[y][x];
}

// Player starts are shared; each mission fields a different enemy force, so the
// same five heroes must re-plan around new terrain every map.
export const PLAYER_STARTS = [
  { cls: "knight", name: "Bram", x: 1, y: 4 },
  { cls: "archer", name: "Sella", x: 0, y: 2 },
  { cls: "mage", name: "Ivo", x: 0, y: 6 },
  { cls: "cleric", name: "Mira", x: 1, y: 6 },
  { cls: "rider", name: "Tamsin", x: 1, y: 2 },
];

export const MAPS = [
  {
    id: "ember-ford",
    title: "Mission 1 · Ember Ford",
    objective: "Hold the bridge — defeat the raiding force",
    intro: "Raiders cross the Ember at dawn. Take the bridge, use the ashwood, and break them.",
    rows: [
      "..F...~~..F.",
      ".F..H.~~.H..",
      "....F.BB.F..",
      ".H....~~..#.",
      "==....BB....",
      "....F.~~.F..",
      ".F....~~..H.",
      "..H.F.~~.F..",
      "....T.~~....",
    ],
    foes: [
      { cls: "brute", name: "Ghor", x: 9, y: 4 },
      { cls: "skirmisher", name: "Vex", x: 8, y: 2 },
      { cls: "lancer", name: "Rook", x: 10, y: 6 },
      { cls: "hexer", name: "Odile", x: 11, y: 3 },
      { cls: "skirmisher", name: "Pell", x: 9, y: 7 },
      { cls: "brute", name: "Marn", x: 10, y: 1 },
      { cls: "wyvern", name: "Ashwing", x: 11, y: 5 },
    ],
  },
  {
    id: "ashwood-ambush",
    title: "Mission 2 · Ashwood Ambush",
    objective: "Flush the ambush from the trees",
    intro: "The ashwood swallows arrows. Mark targets, flank through the clearings, burn them out.",
    rows: [
      ".FF...FF..F.",
      "F..H.F..F...",
      "..F.FF...#F.",
      ".F...==..F..",
      "..H.====.H..",
      ".F...==..F..",
      "..F.FF...#F.",
      "F..H.F..F...",
      ".FF.T.FF..F.",
    ],
    foes: [
      { cls: "skirmisher", name: "Vex", x: 8, y: 3 },
      { cls: "skirmisher", name: "Pell", x: 8, y: 5 },
      { cls: "hexer", name: "Odile", x: 10, y: 4 },
      { cls: "lancer", name: "Rook", x: 9, y: 1 },
      { cls: "brute", name: "Ghor", x: 9, y: 7 },
      { cls: "wyvern", name: "Ashwing", x: 11, y: 2 },
      { cls: "hexer", name: "Sable", x: 11, y: 6 },
    ],
  },
  {
    id: "cinder-keep",
    title: "Mission 3 · The Cinder Keep",
    objective: "Storm the keep — bring down Warlord Kazreth",
    intro: "Kazreth holds the old keep behind ruin walls. The fort heals whoever stands on it — take it from him.",
    rows: [
      "..F..##..F..",
      ".H...#T#..H.",
      "....F##.F...",
      ".F....B....#",
      "==..H.BB.HT=",
      ".F....B....#",
      "....F##.F...",
      ".H...#.#..H.",
      "..F..##..F..",
    ],
    foes: [
      { cls: "warlord", name: "Kazreth", x: 9, y: 4 },
      { cls: "brute", name: "Ghor", x: 8, y: 3 },
      { cls: "brute", name: "Marn", x: 8, y: 5 },
      { cls: "hexer", name: "Odile", x: 10, y: 2 },
      { cls: "lancer", name: "Rook", x: 10, y: 6 },
      { cls: "wyvern", name: "Ashwing", x: 11, y: 4 },
      { cls: "skirmisher", name: "Vex", x: 7, y: 7 },
    ],
  },
];

export function missionCount() { return MAPS.length; }
export function mapByIndex(i) { return MAPS[Math.max(0, Math.min(MAPS.length - 1, i))]; }
