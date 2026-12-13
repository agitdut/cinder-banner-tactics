# Cinder Banner Tactics

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/agitdut/cinder-banner-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/agitdut/cinder-banner-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)

An original turn-based tactics game for the browser. Five banner-bearers — a
knight, an archer, a mage, a cleric and a rider — fight across three missions
(Ember Ford, the Ashwood Ambush, the Cinder Keep) against raiders, hexers, a
wyvern and Warlord Kazreth. Terrain is the plan: ashwood cover turns shots
aside, hills stretch an archer's range, a banner fort heals whoever holds it,
rivers stop everyone except wings and the fording rider, and bridges are
choke points worth a Shield Wall.

Every strike is previewed before it lands — hit chance, damage, crit, the
terrain reasons behind the numbers, and the counterattack coming back — and
every miss explains itself in the battle log. Abilities combine: Ember Mark
(+15% for everyone) sets up a flank (+4), Cinder Nova blasts packed foes in a
3×3, Shield Wall guards the front line, and Mend keeps the banner standing.
The enemy commander scores every reachable tile for kills, soft targets and
cover, blasts clustered heroes, and hunks down when wounded.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no assets: all art is canvas, all sound is
synthesized WebAudio (war drums included).

## Controls

- **Click** a hero, then a blue tile to move (dotted path preview), a foe in
  red range to strike — hover first for the damage preview.
- **Ability / Wait / Undo move** buttons beside the unit card.
- **Tab** next hero · **Arrows/WASD + Enter** keyboard cursor · **Esc**
  cancel/undo · **Space/E** end turn · **H** help · **M** mute.

## Layout

- `game/index.html`, `game/style.css` — the war-table page and sidebar.
- `game/src/maps.js` — terrain rules and the three missions.
- `game/src/units.js` — class roster, stats, abilities, silhouettes.
- `game/src/state.js` — engine: movement flood-fill, combat forecast/resolve,
  abilities, win/lose. Pure and seeded, so tests drive it headlessly.
- `game/src/ai.js` — the enemy commander.
- `game/src/render.js` — canvas terrain, overlays, unit art, effects.
- `game/src/panels.js` — turn order, unit card, preview, log, end/help cards.
- `game/src/audio.js` — synthesized sound effects and drums.
- `game/src/shots.js` — deterministic `?shot=1..4` battle set-ups.
- `game/src/main.js` — input, animation, turn flow.
- `tests/logic.mjs` — headless engine tests (`node tests/logic.mjs`).
- `main.ts` — hands in `game/`, `screenshots/` and `dossier.json`.

MIT licensed. Built for the make.fun best turn-based tactics game bounty.
