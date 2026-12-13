// main.js — input, animation and turn flow for Cinder Banner Tactics.
// Click a hero, glide along the dotted path, preview every strike before it
// lands, then watch the enemy commander answer. Keyboard: Tab, Esc, Space, H, M.

import { COLS, ROWS } from "./maps.js";
import { CLASSES } from "./units.js";
import {
  abilityTargets, applyAbility, attackTiles, beginPhase, carryHeroes,
  checkEnd, forecast, inRange, living, moveUnit, mvp, newGame,
  reachableTiles, resolveAttack, starRating, unitAt,
} from "./state.js";
import { enemyPhaseOrder, executePlan, planEnemyTurn } from "./ai.js";
import { TILE, drawBoard } from "./render.js";
import {
  hideBanner, hideEndScreen, pushLog, renderAbilityPreview, renderHeader,
  renderPreview, renderTurnOrder, renderUnitCard, showBanner, showEndScreen,
  toggleHelp,
} from "./panels.js";
import { sfx, startDrums, stopDrums, toggleMute } from "./audio.js";
import { SHOT_MISSIONS, setupShot } from "./shots.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shotMode = Number(params.get("shot") || 0);

let game = newGame(SHOT_MISSIONS[shotMode] ?? 0, shotMode ? 20261213 : (Date.now() % 100000000));
let busy = false;
let abilityArmed = false;
const view = {
  selected: null, moveTiles: [], attackTiles: [], abilityTiles: [],
  hover: null, pathPreview: null, effects: [], floaters: [],
  projectiles: [], flashes: new Map(), animPos: new Map(),
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => performance.now();

function refresh() {
  renderHeader(game);
  renderTurnOrder(game, view.selected ? view.selected.id : null);
  renderUnitCard(game, view.selected, abilityArmed);
  document.getElementById("end-turn-btn").disabled =
    busy || game.phase !== "player" || !!game.over;
}

function computeOverlays(unit) {
  view.moveTiles = [];
  view.attackTiles = [];
  view.abilityTiles = [];
  if (!unit || !unit.alive || unit.side !== "player" || game.phase !== "player" || unit.acted) return;
  if (!unit.moved) view.moveTiles = reachableTiles(game, unit);
  view.attackTiles = attackTiles(game, unit);
}

function select(unit, quiet = false) {
  view.selected = unit;
  abilityArmed = false;
  view.pathPreview = null;
  computeOverlays(unit);
  if (unit && !quiet) sfx.select();
  refresh();
}

function clearSelection() {
  view.selected = null;
  view.moveTiles = []; view.attackTiles = []; view.abilityTiles = [];
  abilityArmed = false;
  renderPreview(game, null, null, null);
  refresh();
}

function floater(unit, text, color, big = false) {
  view.floaters.push({ text, x: unit.x, y: unit.y, color, big, born: now(), dur: 1500 });
}
function effect(kind, x, y, dur = 800) {
  view.effects.push({ kind, x, y, seed: Math.floor(Math.random() * 999), born: now(), dur });
}

function narrate(events, actor) {
  for (const e of events) {
    if (e.type === "hit" || e.type === "crit") {
      view.flashes.set(e.unit.id, now());
      effect("slash", e.unit.x, e.unit.y, 420);
      floater(e.unit, (e.type === "crit" ? "CRIT -" : "-") + e.amount,
        e.type === "crit" ? "#ffe45e" : "#ff9a7a", e.type === "crit");
      pushLog(game, `${e.from.name} ${e.type === "crit" ? "crits" : "hits"} ${e.unit.name} for ${e.amount}.`);
      if (e.type === "crit") sfx.crit(); else sfx.hit();
    } else if (e.type === "miss") {
      floater(e.unit, "MISS", "#ffd2c2", true);
      pushLog(game, `${e.from.name} missed ${e.unit.name} — ${e.why}.`, "miss");
      sfx.miss();
    } else if (e.type === "counter") {
      view.flashes.set(e.unit.id, now());
      floater(e.unit, "-" + e.amount, "#ffb59f");
      pushLog(game, `${e.from.name} counters ${e.unit.name} for ${e.amount}.`);
      sfx.sword();
    } else if (e.type === "counter-miss") {
      floater(e.unit, "counter missed", "#ffd2c2");
      pushLog(game, `${e.from.name}'s counterattack whiffs past ${e.unit.name}.`, "miss");
    } else if (e.type === "death") {
      effect("death", e.x, e.y, 1100);
      floater(e.unit, "FALLEN", "#ffffff", true);
      pushLog(game, `${e.unit.name} the ${CLASSES[e.unit.cls].label} falls!`,
        e.unit.side === "enemy" ? "heal" : "miss");
      sfx.death();
    } else if (e.type === "heal") {
      effect("heal", e.x, e.y, 1000);
      floater(e.unit, "+" + e.amount, "#7fe87a", true);
      pushLog(game, `${actor.name} mends ${e.unit.name} for ${e.amount} HP.`, "heal");
      sfx.heal();
    } else if (e.type === "mark") {
      effect("mark", e.x, e.y, 1000);
      floater(e.unit, "MARKED", "#ff8a3c", true);
      pushLog(game, `${actor.name} marks ${e.unit.name} — allies hit at +15%.`);
      sfx.mark();
    } else if (e.type === "shield") {
      effect("shield", e.x, e.y, 1000);
      floater(e.unit, "SHIELD WALL", "#9fd0ff", true);
      pushLog(game, `${actor.name} raises Shield Wall — adjacent allies take −4 damage.`);
      sfx.shield();
    } else if (e.type === "nova") {
      effect("nova", e.x, e.y, 950);
      pushLog(game, `${actor.name} unleashes ${CLASSES[actor.cls].abilityName}!`, "miss");
      sfx.nova();
    } else if (e.type === "damage" && actor && CLASSES[actor.cls].ability === "nova") {
      view.flashes.set(e.unit.id, now());
      floater(e.unit, "-" + e.amount, "#ff9a7a", true);
    }
  }
}

async function animateMove(unit, path) {
  if (!path || path.length < 2) return;
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1], to = path[i];
    const start = now();
    while (now() - start < 105) {
      const t = (now() - start) / 105;
      view.animPos.set(unit.id, { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
      await sleep(16);
    }
  }
  view.animPos.delete(unit.id);
}

async function strikeVisual(attacker, defender) {
  const ac = CLASSES[attacker.cls];
  const dist = Math.abs(attacker.x - defender.x) + Math.abs(attacker.y - defender.y);
  if (dist > 1) {
    view.projectiles.push({
      kind: attacker.cls === "archer" ? "arrow" : attacker.cls === "hexer" ? "hex" : "fire",
      x1: attacker.x * TILE + 40, y1: attacker.y * TILE + 26,
      x2: defender.x * TILE + 32, y2: defender.y * TILE + 28,
      born: now(), dur: 340,
    });
    if (attacker.cls === "archer") sfx.bow();
    await sleep(360);
  } else {
    sfx.sword();
    await sleep(140);
  }
}

async function afterAction(unit) {
  refresh();
  if (checkEnd(game)) { await sleep(650); showEnd(); return; }
  const next = living(game, "player").find((u) => !u.acted);
  if (game.phase === "player" && !next) {
    pushLog(game, "Every hero has acted — the enemy answers.");
    await sleep(500);
    endPlayerTurn();
    return;
  }
  if (game.phase === "player" && next && unit.side === "player") select(next, true);
}

async function doAttack(attacker, defender) {
  busy = true; refresh();
  renderPreview(game, attacker, defender, forecast(game, attacker, defender));
  await strikeVisual(attacker, defender);
  narrate(resolveAttack(game, attacker, defender), attacker);
  busy = false;
  computeOverlays(attacker.acted ? null : attacker);
  await afterAction(attacker);
}

async function doAbility(unit, tile) {
  busy = true; abilityArmed = false; view.abilityTiles = [];
  refresh();
  const kind = CLASSES[unit.cls].ability;
  if (kind === "nova") await sleep(180);
  if (kind === "charge") {
    const target = unitAt(game, tile.x, tile.y);
    if (target) await strikeVisual(unit, target);
  }
  narrate(applyAbility(game, unit, tile), unit);
  busy = false;
  await afterAction(unit);
}

async function endPlayerTurn() {
  if (busy || game.over || game.phase !== "player") return;
  busy = true;
  clearSelection();
  beginPhase(game, "enemy");
  showBanner("ENEMY PHASE", 950);
  sfx.horn();
  refresh();
  await sleep(1000);
  for (const foe of enemyPhaseOrder(game)) {
    if (!foe.alive || game.over) break;
    select(foe, true);
    await sleep(330);
    const plan = planEnemyTurn(game, foe);
    if (plan.tile && plan.kind !== "ability"
        && (plan.tile.x !== foe.x || plan.tile.y !== foe.y)) {
      await animateMove(foe, plan.tile.path);
    }
    const events = executePlan(game, foe, plan);
    if (plan.kind === "attack" && plan.target) await strikeVisual(foe, plan.target);
    narrate(events, foe);
    refresh();
    await sleep(520);
    if (checkEnd(game)) break;
  }
  busy = false;
  if (checkEnd(game)) { showEnd(); return; }
  game.round++;
  beginPhase(game, "player");
  showBanner("ROUND " + game.round + " — YOUR MOVE", 950);
  sfx.horn();
  const first = living(game, "player").find((u) => !u.acted);
  if (first) select(first, true); else refresh();
}

function showEnd() {
  clearSelection();
  hideBanner();
  const won = game.over === "victory";
  const hero = mvp(game);
  const stars = won ? "★".repeat(starRating(game)) + "☆".repeat(3 - starRating(game)) : "";
  const lastMission = game.mission >= 2;
  if (won) sfx.victory(); else { sfx.defeat(); stopDrums(); }
  showEndScreen(`<div class="end-card">
    <h2 class="${won ? "win" : ""}">${won ? (lastMission ? "THE BANNER RISES" : "VICTORY") : "THE BANNER FALLS"}</h2>
    ${won ? `<div class="stars">${stars}</div>` : ""}
    <p>${won
      ? (lastMission
        ? "Kazreth is broken and the Cinder Keep is yours. The banner flies over the Ember again."
        : game.map.title + " is won. The road onward is already smoking.")
      : "Your heroes lie scattered on the field. Regroup and try the mission again — terrain is your friend."}</p>
    <p>Finished in <b>${game.round} rounds</b> · heroes standing <b>${living(game, "player").length}/5</b>
    · strikes landed <b>${game.stats.hits}/${game.stats.shots}</b> · healing done <b>${game.stats.healed}</b>
    ${hero ? `<br>Banner-bearer of the battle: <b>${hero.name}</b> (${hero.kills} kills, ${hero.damageDealt} damage)` : ""}</p>
    ${won && !lastMission ? `<button id="next-btn" type="button">Next mission →</button>` : ""}
    <button id="again-btn" type="button">${won && lastMission ? "Play the campaign again" : won ? "Replay mission" : "Try again"}</button>
  </div>`);
  const next = document.getElementById("next-btn");
  if (next) next.addEventListener("click", () => startMission(game.mission + 1, true));
  document.getElementById("again-btn").addEventListener("click", () =>
    startMission(won && lastMission ? 0 : game.mission, false));
  refresh();
}

function startMission(index, carry) {
  game = carry ? carryHeroes(game, index, Date.now() % 100000000)
    : newGame(index, Date.now() % 100000000);
  busy = false;
  hideEndScreen();
  view.effects = []; view.floaters = []; view.projectiles = [];
  pushLog(game, game.map.intro);
  showBanner(game.map.title.toUpperCase(), 1300);
  const first = living(game, "player")[0];
  if (first) select(first, true);
  refresh();
}

function tileFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / (rect.width / COLS));
  const y = Math.floor((event.clientY - rect.top) / (rect.height / ROWS));
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

canvas.addEventListener("mousemove", (event) => {
  const tile = tileFromEvent(event);
  view.hover = tile;
  if (!tile || busy) return;
  const unit = view.selected;
  view.pathPreview = null;
  if (unit && unit.side === "player" && !unit.acted) {
    const moveTile = view.moveTiles.find((t) => t.x === tile.x && t.y === tile.y);
    if (moveTile && !abilityArmed) view.pathPreview = moveTile.path;
    const occupant = unitAt(game, tile.x, tile.y);
    if (abilityArmed && CLASSES[unit.cls].ability === "nova") {
      const victims = living(game, "enemy").filter((f) =>
        Math.abs(f.x - tile.x) <= 1 && Math.abs(f.y - tile.y) <= 1);
      renderAbilityPreview(unit, tile, victims);
    } else if (occupant && occupant.side === "enemy" && inRange(game, unit, occupant)) {
      renderPreview(game, unit, occupant, forecast(game, unit, occupant));
    }
  }
});

canvas.addEventListener("click", (event) => {
  startDrums();
  handleTileClick(tileFromEvent(event));
});

// One entry point for mouse clicks and the keyboard cursor, so both input
// styles resolve moves, strikes and abilities through identical rules.
async function handleTileClick(tile) {
  if (!tile || busy || game.over || game.phase !== "player") return;
  view.hover = tile;
  const occupant = unitAt(game, tile.x, tile.y);
  const unit = view.selected;

  if (abilityArmed && unit) {
    if (view.abilityTiles.some((t) => t.x === tile.x && t.y === tile.y)) {
      await doAbility(unit, tile);
    } else {
      abilityArmed = false; view.abilityTiles = [];
      computeOverlays(unit); refresh();
    }
    return;
  }
  if (unit && unit.side === "player" && !unit.acted
      && occupant && occupant.side === "enemy" && inRange(game, unit, occupant)) {
    await doAttack(unit, occupant);
    return;
  }
  if (unit && unit.side === "player" && !unit.acted && !unit.moved) {
    const moveTile = view.moveTiles.find((t) => t.x === tile.x && t.y === tile.y);
    if (moveTile && (tile.x !== unit.x || tile.y !== unit.y)) {
      busy = true; refresh();
      await animateMove(unit, moveTile.path);
      moveUnit(game, unit, moveTile);
      busy = false;
      select(unit, true);
      const targets = living(game, "enemy").filter((f) => inRange(game, unit, f));
      if (targets.length) {
        renderPreview(game, unit, targets[0], forecast(game, unit, targets[0]));
        pushLog(game, `${unit.name} moves up — ${targets.map((t) => t.name).join(", ")} in range. Strike, use an ability, or Wait.`);
      } else {
        pushLog(game, `${unit.name} takes position. Ability or Wait to finish.`);
      }
      refresh();
      return;
    }
  }
  if (occupant) { select(occupant); return; }
  clearSelection();
}

document.getElementById("ability-btn").addEventListener("click", async () => {
  const unit = view.selected;
  if (!unit || busy || unit.acted) return;
  const kind = CLASSES[unit.cls].ability;
  if (kind === "shield") { await doAbility(unit, { x: unit.x, y: unit.y }); return; }
  abilityArmed = !abilityArmed;
  view.abilityTiles = abilityArmed ? abilityTargets(game, unit) : [];
  if (abilityArmed && view.abilityTiles.length === 0) {
    abilityArmed = false;
    pushLog(game, `${unit.name}'s ${CLASSES[unit.cls].abilityName} has no valid target from here.`, "miss");
  } else if (abilityArmed) {
    pushLog(game, `Choose a target for ${CLASSES[unit.cls].abilityName} (orange tiles). Esc cancels.`);
  }
  refresh();
});
document.getElementById("wait-btn").addEventListener("click", async () => {
  const unit = view.selected;
  if (!unit || busy || unit.acted) return;
  unit.acted = true;
  pushLog(game, `${unit.name} holds position and waits.`);
  await afterAction(unit);
});
document.getElementById("undo-btn").addEventListener("click", () => {
  const unit = view.selected;
  if (!unit || busy || unit.acted || !unit.moved) return;
  unit.x = unit.startX; unit.y = unit.startY;
  unit.moved = false; unit.movedTiles = 0;
  select(unit, true);
});
document.getElementById("end-turn-btn").addEventListener("click", endPlayerTurn);
document.getElementById("help-btn").addEventListener("click", () => toggleHelp());
document.getElementById("mute-btn").addEventListener("click", (e) => {
  e.target.textContent = toggleMute() ? "Muted M" : "Sound M";
});
document.getElementById("restart-btn").addEventListener("click", () => startMission(game.mission, false));

document.addEventListener("keydown", (event) => {
  const k = event.key.toLowerCase();
  if (k === "h") { toggleHelp(); return; }
  if (k === "m") {
    document.getElementById("mute-btn").textContent = toggleMute() ? "Muted M" : "Sound M";
    return;
  }
  if (busy || game.over) return;
  if (k === "escape") {
    if (abilityArmed) { abilityArmed = false; view.abilityTiles = []; refresh(); }
    else if (view.selected && view.selected.moved && !view.selected.acted) {
      document.getElementById("undo-btn").click();
    } else clearSelection();
  } else if (k === "tab") {
    event.preventDefault();
    const ready = living(game, "player").filter((u) => !u.acted);
    if (!ready.length) return;
    const idx = ready.findIndex((u) => view.selected && u.id === view.selected.id);
    select(ready[(idx + 1) % ready.length]);
  } else if (k === " " || k === "e") {
    event.preventDefault();
    endPlayerTurn();
  } else if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) {
    event.preventDefault();
    const cur = view.hover || (view.selected
      ? { x: view.selected.x, y: view.selected.y } : { x: 0, y: 0 });
    const dx = k === "arrowleft" || k === "a" ? -1 : k === "arrowright" || k === "d" ? 1 : 0;
    const dy = k === "arrowup" || k === "w" ? -1 : k === "arrowdown" || k === "s" ? 1 : 0;
    view.hover = {
      x: Math.max(0, Math.min(COLS - 1, cur.x + dx)),
      y: Math.max(0, Math.min(ROWS - 1, cur.y + dy)),
    };
    const unit = view.selected;
    const occupant = unitAt(game, view.hover.x, view.hover.y);
    view.pathPreview = null;
    if (unit && unit.side === "player" && !unit.acted) {
      const moveTile = view.moveTiles.find((t) => t.x === view.hover.x && t.y === view.hover.y);
      if (moveTile && !abilityArmed) view.pathPreview = moveTile.path;
      if (occupant && occupant.side === "enemy" && inRange(game, unit, occupant)) {
        renderPreview(game, unit, occupant, forecast(game, unit, occupant));
      }
    }
    sfx.select();
  } else if (k === "enter") {
    event.preventDefault();
    startDrums();
    handleTileClick(view.hover);
  }
});

function frame(time) {
  view.effects = view.effects.filter((e) => time - e.born < e.dur);
  view.floaters = view.floaters.filter((f) => time - f.born < f.dur);
  view.projectiles = view.projectiles.filter((p) => time - p.born < p.dur);
  drawBoard(ctx, game, view, time);
  requestAnimationFrame(frame);
}

if (shotMode >= 1 && shotMode <= 4) {
  const setup = setupShot(shotMode, game, now());
  for (const [text, cls] of [...setup.log].reverse()) pushLog(game, text, cls);
  view.effects = setup.effects || [];
  view.floaters = setup.floaters || [];
  view.projectiles = setup.projectiles || [];
  const selected = game.units.find((u) => u.name === setup.select);
  if (selected) select(selected, true);
  if (setup.hover) view.hover = setup.hover;
  if (setup.preview && selected) {
    const foe = game.units.find((u) => u.name === setup.preview);
    if (foe) {
      view.hover = { x: foe.x, y: foe.y };
      renderPreview(game, selected, foe, forecast(game, selected, foe));
    }
  }
  if (setup.banner) showBanner(setup.banner, 0);
  if (setup.endScreen) showEnd();
  refresh();
} else {
  pushLog(game, game.map.intro);
  pushLog(game, "Bram is selected — blue tiles move, red tiles strike. Press H for the field manual.");
  select(living(game, "player")[0], true);
}
requestAnimationFrame(frame);
