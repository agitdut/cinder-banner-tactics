// panels.js — the sidebar: turn-order ribbon, selected-unit card, the damage
// preview that explains terrain and counters, battle log, end and help cards.

import { CLASSES } from "./units.js";
import { TERRAIN, tileChar } from "./maps.js";
import { living, turnOrder } from "./state.js";

const $ = (id) => document.getElementById(id);

export function renderHeader(game) {
  $("mission-line").textContent = game.map.title;
  $("objective-text").textContent = game.map.objective;
  const pill = $("phase-pill");
  pill.textContent = game.over ? "BATTLE OVER"
    : game.phase === "player" ? "PLAYER PHASE" : "ENEMY PHASE";
  pill.classList.toggle("enemy", game.phase === "enemy" && !game.over);
  $("round-text").textContent = "Round " + game.round;
  $("foes-text").textContent = "Foes " + living(game, "enemy").length;
}

export function renderTurnOrder(game, activeId) {
  const list = $("turn-order");
  list.innerHTML = "";
  for (const unit of turnOrder(game)) {
    const c = CLASSES[unit.cls];
    const li = document.createElement("li");
    li.className = (unit.side === "enemy" ? "foe " : "")
      + (unit.acted ? "done " : "") + (unit.id === activeId ? "active" : "");
    li.title = `${unit.name} the ${c.label} — speed ${c.speed}, HP ${unit.hp}/${unit.maxHp}`;
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = c.color;
    dot.textContent = c.label[0];
    li.append(dot, document.createTextNode(`${unit.name} ${unit.hp}♥`));
    list.appendChild(li);
  }
}

export function renderUnitCard(game, unit, abilityArmed) {
  const abilityBtn = $("ability-btn");
  const waitBtn = $("wait-btn");
  const undoBtn = $("undo-btn");
  if (!unit) {
    $("unit-name").textContent = "No unit selected";
    $("unit-stats").textContent = game.phase === "player"
      ? "Select one of your five banner-bearers. Tab cycles units."
      : "The enemy is moving… watch the turn order.";
    $("unit-ability").textContent = "";
    abilityBtn.disabled = waitBtn.disabled = undoBtn.disabled = true;
    abilityBtn.textContent = "Ability";
    return;
  }
  const c = CLASSES[unit.cls];
  const ground = TERRAIN[tileChar(game.map, unit.x, unit.y)];
  $("unit-name").textContent = `${unit.name} · ${c.label}${unit.side === "enemy" ? " (foe)" : ""}`;
  $("unit-stats").textContent =
    `HP ${unit.hp}/${unit.maxHp} · ATK ${c.atk} · DEF ${c.def} · Move ${c.move} · ` +
    `Range ${c.minRange}–${c.maxRange} · Speed ${c.speed} · on ${ground.name}`;
  $("unit-ability").textContent = unit.side === "player"
    ? c.abilityText + (unit.cooldown > 0 ? ` (ready in ${unit.cooldown})` : "")
    : c.blurb + " " + ground.note;
  const mine = unit.side === "player" && game.phase === "player" && !unit.acted && !game.over;
  abilityBtn.disabled = !mine || unit.cooldown > 0;
  abilityBtn.textContent = "✦ " + c.abilityName;
  abilityBtn.classList.toggle("armed", !!abilityArmed);
  waitBtn.disabled = !mine;
  undoBtn.disabled = !(mine && unit.moved && !unit.acted);
}

export function renderPreview(game, attacker, defender, forecastData) {
  const body = $("preview-body");
  if (!attacker || !defender || !forecastData) {
    body.textContent = "Hover or tap a foe inside red range to see hit, damage, terrain and counterattack before you commit.";
    return;
  }
  const f = forecastData;
  const ac = CLASSES[attacker.cls], dc = CLASSES[defender.cls];
  const counter = f.counter
    ? `Counter: <span class="bad">${f.counter.damage} dmg at ${f.counter.hit}%</span>`
    : `<span class="good">No counterattack</span> (out of ${defender.name}'s range)`;
  const why = f.reasons.length ? f.reasons.join(" · ") : "clear shot, no terrain in the way";
  body.innerHTML =
    `<span class="big">${attacker.name} → ${defender.name}</span> ` +
    `(${ac.label} vs ${dc.label}, HP ${defender.hp})<br>` +
    `<b>${f.damage} damage</b> · <b>${f.hit}% hit</b> · ${f.crit}% crit` +
    (f.lethal ? ` · <span class="good">LETHAL</span>` : "") + `<br>` +
    `${why}${f.guard ? " · shield wall −4" : ""}${f.flank ? " · flank +4 dmg" : ""}<br>${counter}`;
}

export function renderAbilityPreview(unit, tile, victims) {
  const c = CLASSES[unit.cls];
  const names = victims.map((v) => `${v.name} (${v.hp}♥)`).join(", ");
  $("preview-body").innerHTML =
    `<span class="big">✦ ${c.abilityName}</span> at column ${tile.x + 1}, row ${tile.y + 1}<br>` +
    (victims.length
      ? `Catches <b>${names}</b> for <b>9 damage</b> each — no hit roll, no counter.`
      : "Catches nobody here. Aim the 3×3 where foes bunch up.");
}

export function pushLog(game, text, cls = "") {
  game.log.unshift({ text, cls });
  game.log = game.log.slice(0, 6);
  const list = $("battle-log");
  list.innerHTML = "";
  for (const entry of game.log) {
    const li = document.createElement("li");
    li.className = entry.cls;
    li.textContent = entry.text;
    list.appendChild(li);
  }
}

export function showBanner(text, ms = 1100) {
  const banner = $("phase-banner");
  banner.textContent = text;
  banner.classList.remove("hidden");
  if (ms > 0) setTimeout(() => banner.classList.add("hidden"), ms);
}
export function hideBanner() { $("phase-banner").classList.add("hidden"); }

export function showEndScreen(html) {
  const screen = $("end-screen");
  screen.innerHTML = html;
  screen.classList.remove("hidden");
}
export function hideEndScreen() { $("end-screen").classList.add("hidden"); }

export function toggleHelp(force) {
  const help = $("help-screen");
  const show = force !== undefined ? force : help.classList.contains("hidden");
  if (show && !help.innerHTML) {
    help.innerHTML = `<div class="help-card">
      <h2>HOW TO COMMAND</h2>
      <p><b>Click</b> a hero, then a <b>blue tile</b> to move. <b>Red tiles</b> are attack
      range — hover a foe to preview hit, damage, terrain and counterattack, then click to strike.
      <b>Tab</b> next hero · <b>Esc</b> cancel / undo move · <b>Space</b> end turn · <b>H</b> help · <b>M</b> mute.</p>
      <p><b>Terrain wins battles:</b> ashwood −20% to be hit and −2 damage; hills give ranged
      heroes +15% hit and +1 range; the banner fort cuts damage by 3 and heals; rivers stop
      everyone except wings and Tamsin the Rider, who fords them; bridges are choke points —
      hold one with Bram's Shield Wall.</p>
      <p><b>Abilities combine:</b> Sella's Ember Mark (+15% for everyone) → Tamsin flanks (+4)
      → Ivo's Cinder Nova blasts packed foes 3×3 → Mira mends the wounded. Defeat every foe
      across three missions to raise the Cinder Banner again.</p>
      <p style="text-align:center"><button id="help-close" type="button">Back to battle</button></p>
    </div>`;
    help.querySelector("#help-close").addEventListener("click", () => toggleHelp(false));
  }
  help.classList.toggle("hidden", !show);
  return show;
}
