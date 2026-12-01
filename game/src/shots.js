// Screenshot staging: ?shot=start|play|night|end (with &seed=N) poses the
// game for a screenshot instead of running the loop, paints twice, and sets
// window.__shotReady so the screenshot tool knows the frame is settled.
import { CFG } from './config.js';
import { createWorld, addLog } from './world.js';

function give(state, inv, tools) {
  Object.assign(state.player.inv, inv);
  Object.assign(state.player.tools, tools);
}

export function stageShot(name, state) {
  const p = state.player;
  if (name === 'start') {
    return { screen: 'title', best: 0 };
  }
  if (name === 'play') {
    // Mid-day, mid-gather: axe in hand, pack half full, a campfire nearby.
    state.time = 62;
    p.x = CFG.WORLD_W / 2;
    p.y = CFG.WORLD_H / 2;
    give(state, { wood: 12, stone: 6, berry: 8, water: 3, fiber: 5, fish: 1, apple: 3, salvage: 4 }, { axe: true });
    state.structures.push({ kind: 'campfire', x: p.x + 130, y: p.y - 40, lit: true });
    state.jobsDone.flame = { day: 1, stars: 3 };
    state.jobsDone.axe = { day: 1, stars: 3 };
    state.tut.gathered = true;
    state.tut.crafted = true;
    state.tut.ate = true;
    state.tut.drank = true;
    p.gather = { nodeId: state.nodes.find((n) => n.kind === 'tree')?.id ?? 0, progress: 0.55, seconds: 0 };
    addLog(state, 'Tree felled.');
    return { screen: 'play', best: 0 };
  }
  if (name === 'night') {
    // Night two: fire lit, shelter up, a wolf closing in, torch in hand.
    state.time = CFG.DAY_SECONDS * 1.72;
    state.day = 2;
    state.nightCount = 1;
    p.x = CFG.WORLD_W / 2;
    p.y = CFG.WORLD_H / 2;
    give(state, { wood: 18, stone: 9, berry: 4, water: 2, fiber: 6, meat: 2, fish: 2, cooked: 1, salvage: 9 }, { axe: true, spear: true, torch: true });
    state.structures.push({ kind: 'campfire', x: p.x + 90, y: p.y + 30, lit: true });
    state.structures.push({ kind: 'shelter', x: p.x - 130, y: p.y + 60, lit: false });
    state.structures.push({ kind: 'signal', x: p.x + 210, y: p.y - 90, lit: false });
    state.traps.push({ x: p.x + 160, y: p.y + 90 });
    state.jobsDone.flame = { day: 1, stars: 3 };
    state.jobsDone.roof = { day: 1, stars: 3 };
    state.jobsDone.axe = { day: 1, stars: 3 };
    state.jobsDone.torch = { day: 1, stars: 3 };
    state.jobsDone.cook = { day: 1, stars: 3 };
    state.tut.gathered = true;
    state.tut.crafted = true;
    state.tut.ate = true;
    state.tut.drank = true;
    state.tut.cooked = true;
    state.tut.fished = true;
    state.tut.shopped = true;
    state.rabbits.push({ x: p.x - 180, y: p.y - 140, hp: 1, facing: 1, step: 0.5, wander: 1, wanderAngle: 0.4 });
    state.enemies.push({ x: p.x + 260, y: p.y - 60, hp: 3, facing: -1, aggro: true, cooldown: 0, bite: 0, step: 1.2, wander: 0, wanderAngle: 0, circleAngle: 0 });
    state.enemies.push({ x: p.x - 300, y: p.y + 120, hp: 2, facing: 1, aggro: true, cooldown: 0, bite: 0, step: 0.4, wander: 0, wanderAngle: 0, circleAngle: 1 });
    p.hunger = 62; p.thirst = 48; p.warmth = 74; p.health = 81;
    addLog(state, 'A howl cuts the night — something is out there.');
    return { screen: 'play', best: 0 };
  }
  if (name === 'end') {
    // The win: signal fire lit on day 2, all three jobs starred.
    state.time = CFG.DAY_SECONDS * 1.9;
    state.day = 2;
    p.x = CFG.WORLD_W / 2;
    p.y = CFG.WORLD_H / 2;
    give(state, { wood: 4, stone: 2, berry: 6, water: 1, fiber: 1, meat: 2, fish: 1, cooked: 1, salvage: 12 }, { axe: true, spear: true, torch: true });
    state.structures.push({ kind: 'campfire', x: p.x + 90, y: p.y + 30, lit: true });
    state.structures.push({ kind: 'shelter', x: p.x - 130, y: p.y + 60, lit: false });
    state.structures.push({ kind: 'signal', x: p.x + 190, y: p.y - 80, lit: true });
    state.jobsDone.flame = { day: 1, stars: 3 };
    state.jobsDone.roof = { day: 1, stars: 3 };
    state.jobsDone.signal = { day: 2, stars: 3 };
    state.jobsDone.axe = { day: 1, stars: 3 };
    state.jobsDone.torch = { day: 1, stars: 3 };
    state.jobsDone.wolfkill = { day: 2, stars: 2 };
    state.jobsDone.cook = { day: 1, stars: 3 };
    state.jobsDone.fish = { day: 2, stars: 2 };
    state.honours.flame = { day: 1 };
    state.honours['wolf-slayer'] = { day: 2 };
    state.won = true;
    return { screen: 'win', best: 2 };
  }
  return { screen: 'title', best: 0 };
}

export { createWorld };
