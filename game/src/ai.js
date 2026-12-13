// ai.js — the enemy commander. Each foe scores every tile it can reach by the
// strike it enables (kills first, then expected damage, then soft targets),
// prefers cover, and only advances when no attack is on offer. Hexers and the
// warlord blast clustered heroes; wounded brutes hunker behind their shields.

import { CLASSES } from "./units.js";
import { TERRAIN, tileChar } from "./maps.js";
import {
  abilityTargets, applyAbility, forecast, inRange, living,
  manhattan, moveUnit, reachableTiles, resolveAttack, unitAt,
} from "./state.js";

function tileSafety(game, x, y) {
  const t = TERRAIN[tileChar(game.map, x, y)];
  return t.evade * 0.12 + t.cover * 1.6;
}

function bestNovaTile(game, unit) {
  let best = null;
  for (const tile of abilityTargets(game, unit)) {
    let score = 0;
    for (const hero of living(game, "player")) {
      if (Math.abs(hero.x - tile.x) <= 1 && Math.abs(hero.y - tile.y) <= 1) {
        score += 9 + (hero.hp <= 9 ? 30 : 0) + (hero.maxHp - hero.hp) * 0.2;
      }
    }
    if (score && (!best || score > best.score)) best = { tile, score };
  }
  return best;
}

export function planEnemyTurn(game, unit) {
  const heroes = living(game, "player");
  if (!heroes.length) return { kind: "wait" };
  const kind = CLASSES[unit.cls].ability;

  if (kind === "nova" && unit.cooldown === 0) {
    const nova = bestNovaTile(game, unit);
    if (nova && nova.score >= 20) return { kind: "ability", tile: nova.tile };
  }
  if (kind === "shield" && unit.hp < unit.maxHp * 0.45
      && !heroes.some((h) => inRange(game, unit, h))) {
    return { kind: "ability", tile: { x: unit.x, y: unit.y } };
  }

  let best = null;
  for (const tile of reachableTiles(game, unit)) {
    const probe = { ...unit, x: tile.x, y: tile.y, movedTiles: tile.path.length - 1 };
    for (const hero of heroes) {
      if (!inRange(game, probe, hero)) continue;
      const f = forecast(game, probe, hero);
      const expected = (f.hit / 100) * f.damage;
      let score = expected * 2 + tileSafety(game, tile.x, tile.y);
      if (f.lethal) score += 60;
      score += (hero.maxHp - hero.hp) * 0.35;          // finish the wounded
      if (hero.cls === "cleric" || hero.cls === "mage") score += 7; // hunt soft targets
      if (f.counter) score -= (f.counter.hit / 100) * f.counter.damage * 0.8;
      if (!best || score > best.score) best = { kind: "attack", tile, target: hero, score };
    }
  }
  if (best) return best;

  // No strike available: close the distance, favouring cover on the way.
  let advance = null;
  for (const tile of reachableTiles(game, unit)) {
    const nearest = Math.min(...heroes.map((h) => Math.abs(h.x - tile.x) + Math.abs(h.y - tile.y)));
    const score = -nearest * 4 + tileSafety(game, tile.x, tile.y) - tile.cost * 0.1;
    if (!advance || score > advance.score) advance = { kind: "move", tile, score };
  }
  return advance || { kind: "wait" };
}

export function executePlan(game, unit, plan) {
  if (plan.tile && (plan.tile.x !== unit.x || plan.tile.y !== unit.y)
      && plan.kind !== "ability") {
    moveUnit(game, unit, plan.tile);
  }
  if (plan.kind === "attack" && plan.target.alive) {
    return resolveAttack(game, unit, plan.target);
  }
  if (plan.kind === "ability") {
    return applyAbility(game, unit, plan.tile);
  }
  unit.acted = true;
  return [];
}

export function enemyPhaseOrder(game) {
  return living(game, "enemy")
    .slice().sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || a.id - b.id);
}

export function nearestHeroDistance(game, unit) {
  const heroes = living(game, "player");
  if (!heroes.length) return 99;
  return Math.min(...heroes.map((h) => manhattan(unit, h)));
}
export { unitAt };
