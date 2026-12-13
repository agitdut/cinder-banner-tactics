// units.js — the class roster. Five heroes with abilities that combine
// (mark + flank + shield + nova + mend) against seven kinds of foe.
// `shape` names the silhouette the renderer draws, so classes read at a glance.

export const CLASSES = {
  knight: {
    label: "Knight", shape: "knight", hp: 36, atk: 11, def: 5, move: 4, speed: 6,
    minRange: 1, maxRange: 1, color: "#3a6fd8", trim: "#ffd98a",
    ability: "shield", abilityName: "Shield Wall",
    abilityText: "Shield Wall: Bram and adjacent allies take −4 damage until next round.",
    blurb: "Armoured anchor. Holds bridges and doors.",
  },
  archer: {
    label: "Archer", shape: "archer", hp: 23, atk: 9, def: 2, move: 4, speed: 8,
    minRange: 2, maxRange: 3, color: "#4c9a3f", trim: "#f3e7cf",
    ability: "mark", abilityName: "Ember Mark",
    abilityText: "Ember Mark: paint a foe within 3 — allies hit it at +15% until it dies.",
    blurb: "Longbow. Hills stretch her range to 4.",
  },
  mage: {
    label: "Mage", shape: "mage", hp: 21, atk: 12, def: 1, move: 4, speed: 5,
    minRange: 1, maxRange: 2, color: "#8b4fd8", trim: "#ffb59f",
    ability: "nova", abilityName: "Cinder Nova",
    abilityText: "Cinder Nova: 3×3 blast within 3, 9 damage to every foe inside (3-round cooldown).",
    blurb: "Glass cannon. Punishes packed formations.",
  },
  cleric: {
    label: "Cleric", shape: "cleric", hp: 25, atk: 6, def: 2, move: 4, speed: 7,
    minRange: 1, maxRange: 2, color: "#e8e3d5", trim: "#e8a41c",
    ability: "mend", abilityName: "Mend",
    abilityText: "Mend: restore 13 HP to an ally within 3 and cleanse Ember Mark.",
    blurb: "Sun-priest. Keeps the banner standing.",
  },
  rider: {
    label: "Rider", shape: "rider", hp: 27, atk: 10, def: 3, move: 6, speed: 10,
    minRange: 1, maxRange: 1, color: "#d87a2e", trim: "#5c3410", ford: true,
    ability: "charge", abilityName: "Banner Charge",
    abilityText: "Banner Charge: strike now — +4 damage if Tamsin moved 4+ tiles or flanks. Fords rivers.",
    blurb: "Fastest on the field. Flanks for +4 damage.",
  },
  brute: {
    label: "Brute", shape: "brute", hp: 34, atk: 11, def: 4, move: 4, speed: 4,
    minRange: 1, maxRange: 1, color: "#a03a2a", trim: "#3a2018",
    ability: "shield", abilityName: "Hunker",
    abilityText: "Hunkers behind his slab shield when wounded.",
    blurb: "Slow, huge, hard to shift.",
  },
  skirmisher: {
    label: "Skirmisher", shape: "skirmisher", hp: 22, atk: 9, def: 2, move: 6, speed: 9,
    minRange: 1, maxRange: 1, color: "#7a3a4a", trim: "#d8c8b0",
    ability: "charge", abilityName: "Backstab",
    abilityText: "Hits harder from a flank.",
    blurb: "Knife in the trees.",
  },
  lancer: {
    label: "Lancer", shape: "lancer", hp: 26, atk: 10, def: 3, move: 5, speed: 7,
    minRange: 1, maxRange: 2, color: "#5a4a7a", trim: "#c8c8d8",
    ability: "charge", abilityName: "Pike Thrust",
    abilityText: "Strikes over the front rank at range 2.",
    blurb: "Long pike, longer reach.",
  },
  hexer: {
    label: "Hexer", shape: "hexer", hp: 20, atk: 11, def: 1, move: 4, speed: 6,
    minRange: 1, maxRange: 2, color: "#4a2a6a", trim: "#9fe8c8",
    ability: "nova", abilityName: "Hexburst",
    abilityText: "Bursts clustered heroes with a 3×3 hex.",
    blurb: "Keep your heroes spread out.",
  },
  wyvern: {
    label: "Wyvern", shape: "wyvern", hp: 24, atk: 10, def: 2, move: 6, speed: 9,
    minRange: 1, maxRange: 1, color: "#2a6a5a", trim: "#ffd98a", fly: true,
    ability: "charge", abilityName: "Dive",
    abilityText: "Flies over rivers and ruin walls.",
    blurb: "Wings ignore the map's choke points.",
  },
  warlord: {
    label: "Warlord", shape: "warlord", hp: 46, atk: 13, def: 5, move: 4, speed: 8,
    minRange: 1, maxRange: 2, color: "#6a1a12", trim: "#e8b64c", boss: true,
    ability: "nova", abilityName: "Cinder Roar",
    abilityText: "Roars a 3×3 cinder blast when heroes crowd him.",
    blurb: "Kazreth, who burned the banner hall.",
  },
};

export function classOf(unit) { return CLASSES[unit.cls]; }
export function isBoss(unit) { return !!CLASSES[unit.cls].boss; }
