// state.js — the tactics engine: game state, movement flood-fill, combat maths,
// abilities and win/lose checks. Pure logic with a seeded RNG, so the same code
// drives the browser game, the screenshot set-ups and the headless logic tests.

import { COLS, ROWS, MAPS, PLAYER_STARTS, TERRAIN, tileChar } from "./maps.js";
import { CLASSES } from "./units.js";

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

let nextId = 1;
export function spawnUnit(spec, side) {
  const c = CLASSES[spec.cls];
  return {
    id: nextId++, cls: spec.cls, name: spec.name, side,
    x: spec.x, y: spec.y, hp: c.hp, maxHp: c.hp,
    moved: false, acted: false, alive: true,
    marked: false, guarding: false, cooldown: 0, movedTiles: 0,
    startX: spec.x, startY: spec.y, kills: 0, damageDealt: 0,
  };
}

export function newGame(missionIndex = 0, seed = 20261213) {
  const map = MAPS[missionIndex];
  const units = [
    ...PLAYER_STARTS.map((s) => spawnUnit(s, "player")),
    ...map.foes.map((s) => spawnUnit(s, "enemy")),
  ];
  return {
    mission: missionIndex, map, units, round: 1, phase: "player",
    rng: makeRng(seed), seed, log: [], over: null,
    stats: { shots: 0, hits: 0, misses: 0, healed: 0 },
  };
}

export function carryHeroes(game, missionIndex, seed) {
  const next = newGame(missionIndex, seed);
  const heroes = game.units.filter((u) => u.side === "player");
  for (const fresh of next.units.filter((u) => u.side === "player")) {
    const old = heroes.find((u) => u.cls === fresh.cls);
    if (old) {
      fresh.hp = Math.min(fresh.maxHp, Math.max(8, old.hp) + 10);
      fresh.kills = old.kills; fresh.damageDealt = old.damageDealt;
    }
  }
  return next;
}

export const key = (x, y) => x + "," + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export function unitAt(game, x, y) {
  return game.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
export function living(game, side) {
  return game.units.filter((u) => u.alive && u.side === side);
}
export function turnOrder(game) {
  return game.units.filter((u) => u.alive)
    .slice().sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || a.id - b.id);
}

export function moveCostFor(game, unit, x, y) {
  const ch = tileChar(game.map, x, y);
  const c = CLASSES[unit.cls];
  if (c.fly) return 1;
  if (ch === "~") return c.ford ? 2 : 99;
  return TERRAIN[ch].cost;
}

// Dijkstra flood-fill: every tile the unit can end on, with its cheapest path.
// Allies can be passed through; foes block the way entirely.
export function reachableTiles(game, unit) {
  const budget = CLASSES[unit.cls].move;
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    if (cur.d > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const occupant = unitAt(game, x, y);
      if (occupant && occupant.side !== unit.side) continue;
      const step = moveCostFor(game, unit, x, y);
      if (step >= 99) continue;
      const d = cur.d + step;
      if (d > budget) continue;
      if (d < (dist.get(key(x, y)) ?? Infinity)) {
        dist.set(key(x, y), d);
        prev.set(key(x, y), key(cur.x, cur.y));
        queue.push({ x, y, d });
      }
    }
  }
  const tiles = [];
  for (const [k, d] of dist) {
    const [x, y] = k.split(",").map(Number);
    const occupant = unitAt(game, x, y);
    if (occupant && occupant.id !== unit.id) continue;
    const path = [];
    let cursor = k;
    while (cursor) {
      const [px, py] = cursor.split(",").map(Number);
      path.unshift({ x: px, y: py });
      cursor = prev.get(cursor);
    }
    tiles.push({ x, y, cost: d, path });
  }
  return tiles;
}

export function effectiveMaxRange(game, unit) {
  const c = CLASSES[unit.cls];
  const onHill = tileChar(game.map, unit.x, unit.y) === "H";
  return c.maxRange + (onHill && c.maxRange >= 2 ? 1 : 0);
}
export function inRange(game, attacker, target) {
  const c = CLASSES[attacker.cls];
  const d = manhattan(attacker, target);
  return d >= c.minRange && d <= effectiveMaxRange(game, attacker);
}
export function attackTiles(game, unit) {
  const c = CLASSES[unit.cls];
  const max = effectiveMaxRange(game, unit);
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= c.minRange && d <= max) tiles.push({ x, y });
  }
  return tiles;
}

export function isFlanking(game, attacker, defender) {
  const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
  if (Math.abs(defender.x - attacker.x) + Math.abs(defender.y - attacker.y) !== 1) return false;
  const beyond = unitAt(game, defender.x + dx, defender.y + dy);
  return !!beyond && beyond.side === attacker.side;
}
export function guardBonus(game, defender) {
  if (defender.guarding) return 4;
  const shielded = game.units.some((u) => u.alive && u.side === defender.side
    && u.guarding && manhattan(u, defender) === 1);
  return shielded ? 4 : 0;
}

// The one source of truth for a strike: the preview panel and the resolver
// both read this, so what you are shown is exactly what can happen.
export function forecast(game, attacker, defender) {
  const ac = CLASSES[attacker.cls], dc = CLASSES[defender.cls];
  const ground = TERRAIN[tileChar(game.map, defender.x, defender.y)];
  const attackerGround = tileChar(game.map, attacker.x, attacker.y);
  const flank = isFlanking(game, attacker, defender);
  const reasons = [];
  let hit = 88;
  if (ground.evade) { hit -= ground.evade; reasons.push(`${ground.name} cover −${ground.evade}%`); }
  if (defender.marked) { hit += 15; reasons.push("Ember Mark +15%"); }
  if (attackerGround === "H" && ac.maxRange >= 2) { hit += 15; reasons.push("high ground +15%"); }
  if (flank) { hit += 10; reasons.push("flanking +10%"); }
  hit = Math.max(5, Math.min(100, hit));
  const guard = guardBonus(game, defender);
  let damage = ac.atk - dc.def - ground.cover - guard;
  if (flank) damage += 4;
  if (attacker.cls === "rider" && attacker.movedTiles >= 4) damage += 4;
  damage = Math.max(1, damage);
  const crit = flank ? 25 : 10;
  const counter = defender.alive && inRange(game, defender, attacker)
    ? forecastCounter(game, defender, attacker) : null;
  return { hit, damage, crit, flank, guard, cover: ground.cover, reasons, counter,
           lethal: damage >= defender.hp };
}
function forecastCounter(game, defender, attacker) {
  const dc = CLASSES[defender.cls], ac = CLASSES[attacker.cls];
  const ground = TERRAIN[tileChar(game.map, attacker.x, attacker.y)];
  const hit = Math.max(5, Math.min(100, 82 - ground.evade + (attacker.marked ? 15 : 0)));
  const damage = Math.max(1, Math.round((dc.atk - ac.def - ground.cover) * 0.7));
  return { hit, damage };
}

function applyDamage(game, source, target, amount, events) {
  target.hp -= amount;
  if (source) source.damageDealt += amount;
  events.push({ type: "damage", unit: target, amount, x: target.x, y: target.y });
  if (target.hp <= 0 && target.alive) {
    target.hp = 0; target.alive = false; target.marked = false;
    if (source) source.kills++;
    events.push({ type: "death", unit: target, x: target.x, y: target.y });
  }
}

export function resolveAttack(game, attacker, defender) {
  const f = forecast(game, attacker, defender);
  const events = [];
  game.stats.shots++;
  const roll = Math.floor(game.rng() * 100);
  if (roll < f.hit) {
    game.stats.hits++;
    const crit = game.rng() * 100 < f.crit;
    const amount = crit ? Math.round(f.damage * 1.6) : f.damage;
    events.push({ type: crit ? "crit" : "hit", from: attacker, unit: defender, amount });
    applyDamage(game, attacker, defender, amount, events);
  } else {
    game.stats.misses++;
    const why = f.reasons.find((r) => r.includes("cover")) || "the shot went wide";
    events.push({ type: "miss", from: attacker, unit: defender, why });
  }
  if (defender.alive && f.counter) {
    const cRoll = Math.floor(game.rng() * 100);
    if (cRoll < f.counter.hit) {
      events.push({ type: "counter", from: defender, unit: attacker, amount: f.counter.damage });
      applyDamage(game, defender, attacker, f.counter.damage, events);
    } else {
      events.push({ type: "counter-miss", from: defender, unit: attacker });
    }
  }
  attacker.acted = true;
  checkEnd(game);
  return events;
}

export function applyAbility(game, unit, targetTile) {
  const kind = CLASSES[unit.cls].ability;
  const events = [];
  if (kind === "shield") {
    unit.guarding = true;
    events.push({ type: "shield", unit, x: unit.x, y: unit.y });
  } else if (kind === "mark") {
    const target = unitAt(game, targetTile.x, targetTile.y);
    if (!target) return events;
    target.marked = true;
    events.push({ type: "mark", from: unit, unit: target, x: target.x, y: target.y });
  } else if (kind === "mend") {
    const target = unitAt(game, targetTile.x, targetTile.y);
    if (!target) return events;
    const amount = Math.min(13, target.maxHp - target.hp);
    target.hp += amount; target.marked = false;
    game.stats.healed += amount;
    events.push({ type: "heal", from: unit, unit: target, amount, x: target.x, y: target.y });
  } else if (kind === "nova") {
    unit.cooldown = 3;
    events.push({ type: "nova", from: unit, x: targetTile.x, y: targetTile.y });
    for (const foe of living(game, unit.side === "player" ? "enemy" : "player")) {
      if (Math.abs(foe.x - targetTile.x) <= 1 && Math.abs(foe.y - targetTile.y) <= 1) {
        applyDamage(game, unit, foe, 9, events);
      }
    }
  } else if (kind === "charge") {
    const target = unitAt(game, targetTile.x, targetTile.y);
    if (!target) return events;
    return resolveAttack(game, unit, target);
  }
  unit.acted = true;
  checkEnd(game);
  return events;
}

export function abilityTargets(game, unit) {
  const kind = CLASSES[unit.cls].ability;
  if (kind === "shield") return [{ x: unit.x, y: unit.y }];
  const range = kind === "charge" ? 1 : 3;
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (Math.abs(x - unit.x) + Math.abs(y - unit.y) > range) continue;
    const occupant = unitAt(game, x, y);
    if (kind === "mark" && occupant && occupant.side !== unit.side) tiles.push({ x, y });
    if (kind === "mend" && occupant && occupant.side === unit.side && occupant.hp < occupant.maxHp) tiles.push({ x, y });
    if (kind === "charge" && occupant && occupant.side !== unit.side) tiles.push({ x, y });
    if (kind === "nova") tiles.push({ x, y });
  }
  return tiles;
}

export function moveUnit(game, unit, tile) {
  unit.x = tile.x; unit.y = tile.y;
  unit.moved = true; unit.movedTiles = tile.path ? tile.path.length - 1 : 0;
}

export function beginPhase(game, side) {
  game.phase = side;
  for (const u of living(game, side)) {
    u.moved = false; u.acted = false; u.movedTiles = 0;
    u.startX = u.x; u.startY = u.y;
    if (u.cooldown > 0) u.cooldown--;
    if (tileChar(game.map, u.x, u.y) === "T" && u.hp < u.maxHp) {
      u.hp = Math.min(u.maxHp, u.hp + 3);
    }
  }
  if (side === "player") {
    for (const u of game.units) if (u.side === "player") u.guarding = false;
  }
}

export function checkEnd(game) {
  if (game.over) return game.over;
  if (living(game, "enemy").length === 0) game.over = "victory";
  else if (living(game, "player").length === 0) game.over = "defeat";
  return game.over;
}

export function mvp(game) {
  return living(game, "player").slice()
    .sort((a, b) => b.damageDealt + b.kills * 12 - (a.damageDealt + a.kills * 12))[0] || null;
}
export function starRating(game) {
  const alive = living(game, "player").length;
  if (alive >= 5 && game.round <= 7) return 3;
  if (alive >= 3) return 2;
  return 1;
}
