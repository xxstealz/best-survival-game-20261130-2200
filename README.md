# Emberfall Isle — Survive the Long Night

A complete original survival game for make.fun: shipwrecked on a seeded island, gather wood, stone, berries, water and fibre, craft an axe, torch and spear, build a campfire and a shelter, survive the wolves of the night, and light the signal fire to be rescued. Campaign with 3 jobs and star ratings, plus a free Sandbox mode.

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/xxstealz/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/xxstealz/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

## How to play

- **WASD / arrows** — move. **E** — gather (hold) / light the signal fire. **Q** — eat berries, **B** — eat meat, **T** — drink water.
- **1** campfire · **2** shelter · **3** axe · **4** spear · **5** signal fire · **6** torch. **Space** — spear thrust. **P** — pause. **M** — mute.
- Keep hunger, thirst, warmth and health up. Night is cold and the wolves hunt — firelight keeps them back.
- Win by lighting the signal fire. `?seed=N` replays the same island.

## Structure

- `game/src/` — one file per job: `world.js` (island + state), `player.js`, `gather.js`, `craft.js`, `stats.js`, `daynight.js`, `enemies.js`, `audio.js`, `jobs.js`, `ui.js`, `render.js`, `input.js`, `shots.js`, `main.js`.
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
- No network requests, no libraries, all art and sound drawn/synthesized in code.
