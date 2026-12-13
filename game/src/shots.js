// shots.js — deterministic battle set-ups for screenshots (?shot=1..4).
// Each one arranges real engine state — positions, wounds, marks, phase, log —
// so the camera sees the actual game mid-decision, never a mock-up.

export const SHOT_MISSIONS = { 1: 0, 2: 1, 3: 2, 4: 0 };

function place(game, name, x, y, hp) {
  const unit = game.units.find((u) => u.name === name);
  if (!unit) return null;
  unit.x = x; unit.y = y; unit.startX = x; unit.startY = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}
function fell(game, name) {
  const unit = game.units.find((u) => u.name === name);
  if (unit) { unit.alive = false; unit.hp = 0; }
}

export function setupShot(n, game, now) {
  const frozen = (offset, dur) => ({ born: now - offset, dur });
  if (n === 1) {
    game.round = 2;
    place(game, "Bram", 5, 4, 31);
    place(game, "Sella", 4, 1, 23);
    place(game, "Tamsin", 5, 2, 24);
    place(game, "Ivo", 3, 6, 21);
    place(game, "Mira", 4, 5, 25);
    place(game, "Ashwing", 6, 4, 18);
    place(game, "Ghor", 8, 4, 27).marked = true;
    place(game, "Vex", 7, 2, 22);
    place(game, "Rook", 9, 6, 26);
    place(game, "Odile", 10, 3, 20);
    place(game, "Pell", 8, 6, 19);
    place(game, "Marn", 9, 1, 34);
    return {
      select: "Bram", preview: "Ashwing",
      log: [
        ["Sella marks Ghor with an Ember Mark — allies hit him at +15%.", ""],
        ["Tamsin fords the river and flanks Pell for 11!", ""],
        ["Ashwing dives onto the bridge. Hold it, Bram!", "miss"],
      ],
    };
  }
  if (n === 2) {
    game.round = 2;
    place(game, "Sella", 3, 1, 20);
    place(game, "Bram", 4, 4, 29);
    place(game, "Tamsin", 5, 4, 22);
    place(game, "Ivo", 2, 6, 18);
    place(game, "Mira", 3, 5, 25);
    place(game, "Vex", 5, 1, 15);
    place(game, "Pell", 8, 5, 22);
    place(game, "Odile", 10, 4, 20);
    place(game, "Rook", 9, 1, 21);
    place(game, "Ghor", 9, 7, 30);
    place(game, "Ashwing", 11, 2, 24);
    place(game, "Sable", 11, 6, 17);
    return {
      select: "Sella", preview: "Vex", hover: { x: 5, y: 1 },
      log: [
        ["Ivo's bolt missed Vex — ashwood cover −20% turned it aside.", "miss"],
        ["Bram raises Shield Wall over Tamsin.", ""],
        ["Sella takes the hill: +15% hit, range stretched to 4.", ""],
      ],
    };
  }
  if (n === 3) {
    game.round = 4;
    game.phase = "enemy";
    place(game, "Bram", 7, 4, 19).guarding = true;
    place(game, "Tamsin", 8, 4, 14);
    place(game, "Mira", 6, 5, 21);
    place(game, "Ivo", 5, 4, 16);
    place(game, "Sella", 4, 4, 23);
    place(game, "Kazreth", 9, 4, 33);
    place(game, "Ghor", 8, 3, 24);
    place(game, "Marn", 8, 5, 28);
    place(game, "Odile", 10, 2, 20);
    place(game, "Rook", 10, 6, 19);
    place(game, "Ashwing", 11, 4, 15);
    place(game, "Vex", 7, 7, 12);
    return {
      select: "Kazreth",
      effects: [
        { kind: "nova", x: 7, y: 4, seed: 7, ...frozen(15000, 60000) },
        { kind: "heal", x: 6, y: 5, seed: 3, ...frozen(12000, 60000) },
        { kind: "shield", x: 7, y: 4, seed: 5, ...frozen(9000, 60000) },
      ],
      floaters: [
        { text: "-9", x: 7, y: 4, color: "#ff9a7a", big: true, ...frozen(9000, 60000) },
        { text: "-9", x: 8, y: 4, color: "#ff9a7a", big: true, ...frozen(11000, 60000) },
        { text: "MISS — ashwood cover", x: 5, y: 4, color: "#ffd2c2", ...frozen(6000, 60000) },
        { text: "+13", x: 6, y: 5, color: "#7fe87a", big: true, ...frozen(13000, 60000) },
      ],
      projectiles: [
        { kind: "fire", x1: 9 * 64 + 32, y1: 4 * 64 + 20, x2: 7 * 64 + 32, y2: 4 * 64 + 26, ...frozen(15000, 60000) },
        { kind: "arrow", x1: 4 * 64 + 48, y1: 4 * 64 + 30, x2: 8 * 64 + 32, y2: 3 * 64 + 30, ...frozen(20000, 60000) },
      ],
      log: [
        ["Kazreth's Cinder Roar blasts the bridge for 9!", "miss"],
        ["Odile's hex missed Ivo — ashwood cover −20%.", "miss"],
        ["Mira mends herself for 13 and stands firm.", "heal"],
      ],
    };
  }
  // shot 4: the ford is won
  game.round = 5;
  game.over = "victory";
  place(game, "Bram", 7, 4, 24);
  place(game, "Sella", 6, 2, 20);
  place(game, "Tamsin", 9, 4, 17);
  place(game, "Ivo", 5, 5, 15);
  place(game, "Mira", 6, 5, 25);
  for (const foe of ["Ghor", "Vex", "Rook", "Odile", "Pell", "Marn", "Ashwing"]) fell(game, foe);
  const bram = game.units.find((u) => u.name === "Bram");
  bram.kills = 3; bram.damageDealt = 58;
  const sella = game.units.find((u) => u.name === "Sella");
  sella.kills = 2; sella.damageDealt = 41;
  game.stats = { shots: 19, hits: 15, misses: 4, healed: 26 };
  return {
    select: "Bram", endScreen: true,
    effects: [{ kind: "heal", x: 7, y: 4, seed: 9, ...frozen(10000, 60000) }],
    log: [
      ["Ghor falls on the bridge — the ford is ours!", "heal"],
      ["Mira mends Bram for 13.", "heal"],
      ["Sella's marked shot fells Ashwing from the hill.", ""],
    ],
  };
}
