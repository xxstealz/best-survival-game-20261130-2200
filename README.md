# Emberfall Isle — Survive the Long Night

A complete original survival game for make.fun: shipwrecked on a seeded island, gather wood, stone, berries, water and fibre, craft an axe, torch and spear, build a campfire and a shelter, survive the wolves of the night, and light the signal fire to be rescued. Campaign with 16 jobs and star ratings, a campfire shop, fishing, cooking, traps, rabbits, storms and honours — plus a free Sandbox mode.

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/xxstealz/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/xxstealz/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

## How to play

- **WASD / arrows** — move. **E** — gather (hold) / light the signal fire. **Q** — eat berries or apples, **B** — eat meat (cooked first), **T** — drink water.
- **1** campfire · **2** shelter · **3** axe · **4** spear · **5** signal fire · **6** torch. **Space** — spear thrust. **P** — pause. **M** — mute.
- **C** — cook meat at a campfire. **G** (hold) — fish at a spring with a spear. **H** — campfire shop (salvage buys Iron Axe, Big Torch, Bandages, Wolf Traps). **V** — set a trap. **N** — use a bandage. **L** — build your saved loadout.
- Keep hunger, thirst, warmth and health up. Night is cold and the wolves hunt — firelight keeps them back. Rain and storms bite harder; a shelter roof is the warm place to wait them out.
- Win by lighting the signal fire. `?seed=N` replays the same island; on the title screen, type digits to pick a seed and **R** for a random one.

## Systems

- **16 jobs** with 1-3 stars by the day finished: campfire, shelter, signal, axe, torch, spear, wolf hunt, cooking, rain shelter, 50 wood, 20 stone, 2 nights, fishing, day-1 signal, 3 nights, herbalist.
- **Shop & salvage**: strip the shipwreck and take wolf pelts for salvage, then buy upgrades at the campfire.
- **Honours**: eight plates for feats like Wolf Slayer, Angler, Campfire Chef and Master Survivor, shown on the win screen.
- **Saved loadouts**: Hunter, Homesteader and Signaller — press L to build the plan.
- **Failure board**: the game-over screen shows the cause, final stats, jobs done and the last three things that happened.
- **World**: apple trees, caves, the shipwreck, daytime rabbits, storms, a minimap, drifting leaves, fire embers and a daytime melody.

## Structure

- `game/src/` — one file per job: `world.js` (island + state), `player.js`, `gather.js`, `craft.js`, `stats.js`, `daynight.js`, `enemies.js`, `audio.js`, `jobs.js`, `ui.js`, `render.js`, `input.js`, `shots.js`, `main.js`, plus Phase 2 systems: `cook.js`, `fish.js`, `shop.js`, `traps.js`, `honours.js`, `loadout.js`, `creatures.js`, `weather.js`, `events.js`, `particles.js`, `minimap.js`, `tutorial.js`, `music.js`, `save.js`.
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
- No network requests, no libraries, all art and sound drawn/synthesized in code.
