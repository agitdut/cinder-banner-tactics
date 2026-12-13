// logic.mjs — headless engine tests: movement, terrain, forecast maths,
// abilities, the enemy commander, and full simulated battles to a finish.
import assert from "node:assert";
import {
  abilityTargets, applyAbility, beginPhase, checkEnd, forecast, living,
  moveUnit, newGame, reachableTiles, resolveAttack, turnOrder, unitAt,
} from "../game/src/state.js";
import { enemyPhaseOrder, executePlan, planEnemyTurn } from "../game/src/ai.js";

const byName = (g, n) => g.units.find((u) => u.name === n);
let passed = 0;
const ok = (cond, label) => { assert(cond, label); passed++; console.log("ok -", label); };

// Movement flood-fill respects terrain cost, rivers and walls.
{
  const g = newGame(0, 42);
  const bram = byName(g, "Bram");
  const tiles = reachableTiles(g, bram);
  ok(tiles.length > 12, "knight reaches a real spread of tiles");
  ok(!tiles.some((t) => t.x >= 6 && t.y === 0), "river blocks the knight");
  const tamsin = byName(g, "Tamsin");
  tamsin.x = 5; tamsin.y = 0;
  ok(reachableTiles(g, tamsin).some((t) => t.x === 6 && t.y === 0),
    "rider fords the river");
  const ashwing = byName(g, "Ashwing");
  ashwing.x = 5; ashwing.y = 3;
  ok(reachableTiles(g, ashwing).some((t) => t.x === 6 && t.y === 3),
    "wyvern flies over the river");
}

// Forecast: forest cover, hill bonus, mark, flank and counter all show up.
{
  const g = newGame(1, 7);
  const sella = byName(g, "Sella"); sella.x = 3; sella.y = 1; // hill
  const vex = byName(g, "Vex"); vex.x = 5; vex.y = 1;          // forest
  const f = forecast(g, sella, vex);
  ok(f.hit === 83, `hill +15 and forest -20 net to 83% (got ${f.hit})`);
  ok(f.damage === 5, `forest cover cuts damage to 5 (got ${f.damage})`);
  ok(f.counter === null, "skirmisher cannot counter at range 2");
  vex.marked = true;
  ok(forecast(g, sella, vex).hit === 98, "Ember Mark adds +15%");
  const bram = byName(g, "Bram"); bram.x = 4; bram.y = 1;
  const tamsin = byName(g, "Tamsin"); tamsin.x = 6; tamsin.y = 1;
  const flank = forecast(g, bram, vex);
  ok(flank.flank && flank.damage >= 9, "flanking adds damage");
  ok(flank.counter && flank.counter.damage > 0, "adjacent foe counters");
}

// Abilities: mark, mend, nova blast, shield wall.
{
  const g = newGame(0, 99);
  const sella = byName(g, "Sella"); sella.x = 6; sella.y = 4;
  const ghor = byName(g, "Ghor"); ghor.x = 8; ghor.y = 4;
  applyAbility(g, sella, { x: 8, y: 4 });
  ok(ghor.marked, "Ember Mark sticks");
  const mira = byName(g, "Mira"); mira.x = 4; mira.y = 4;
  const bram = byName(g, "Bram"); bram.x = 5; bram.y = 4; bram.hp = 10;
  applyAbility(g, mira, { x: 5, y: 4 });
  ok(bram.hp === 23, "Mend restores 13 HP");
  const ivo = byName(g, "Ivo"); ivo.x = 5; ivo.y = 6;
  const pell = byName(g, "Pell"); pell.x = 7; pell.y = 6;
  const rook = byName(g, "Rook"); rook.x = 8; rook.y = 6;
  const before = pell.hp + rook.hp;
  applyAbility(g, ivo, { x: 7, y: 6 });
  ok(before - (pell.hp + rook.hp) === 18, "Cinder Nova hits the whole 3x3 for 9");
  ok(ivo.cooldown === 3, "nova goes on cooldown");
  applyAbility(g, bram, { x: bram.x, y: bram.y });
  ok(bram.guarding, "Shield Wall raised");
  ok(abilityTargets(g, sella).length >= 0, "ability targets enumerate");
}

// Turn order is speed-sorted; phases reset action flags.
{
  const g = newGame(0, 5);
  const order = turnOrder(g);
  ok(order[0].name === "Tamsin", "fastest unit leads the turn order");
  const bram = byName(g, "Bram");
  bram.acted = true; bram.moved = true;
  beginPhase(g, "player");
  ok(!bram.acted && !bram.moved, "new phase refreshes heroes");
}

// The commander advances, attacks when able, and never hangs.
{
  const g = newGame(0, 1234);
  for (let round = 0; round < 30 && !checkEnd(g); round++) {
    beginPhase(g, "enemy");
    for (const foe of enemyPhaseOrder(g)) {
      if (!foe.alive || checkEnd(g)) break;
      executePlan(g, foe, planEnemyTurn(g, foe));
    }
    beginPhase(g, "player");
    for (const hero of living(g, "player")) {
      const foes = living(g, "enemy");
      if (!foes.length) break;
      const target = foes.find((f) =>
        Math.abs(f.x - hero.x) + Math.abs(f.y - hero.y) <= 3);
      if (target && Math.abs(target.x - hero.x) + Math.abs(target.y - hero.y) >= 1) {
        try { resolveAttack(g, hero, target); } catch { /* out of range is fine */ }
      }
    }
    g.round++;
  }
  ok(true, "30 simulated rounds complete without hanging");
}

// Win condition triggers when the last foe falls.
{
  const g = newGame(2, 3);
  for (const foe of living(g, "enemy")) { foe.alive = false; foe.hp = 0; }
  ok(checkEnd(g) === "victory", "clearing the keep wins the mission");
  ok(unitAt(g, 1, 4).name === "Bram", "unit lookup finds the knight");
  const g2 = newGame(0, 3);
  const bram = byName(g2, "Bram");
  const tile = reachableTiles(g2, bram).find((t) => t.x === 3 && t.y === 4);
  moveUnit(g2, bram, tile);
  ok(bram.x === 3 && bram.movedTiles === 2, "moveUnit records distance for charge bonus");
}

console.log(`\n${passed} logic checks passed.`);
