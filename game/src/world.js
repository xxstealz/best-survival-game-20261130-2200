// The island: a seeded tile map, scattered resource nodes, and the whole
// mutable run state. Everything the other systems read or change lives here.
import { CFG } from './config.js';
import { createRandom } from './random.js';

let nodeId = 1;

function scatter(rng, kind, count, minDist, placed) {
  let made = 0;
  let tries = 0;
  while (made < count && tries < count * 30) {
    tries += 1;
    const x = 120 + rng.next() * (CFG.WORLD_W - 240);
    const y = 120 + rng.next() * (CFG.WORLD_H - 240);
    let ok = true;
    for (const p of placed) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < minDist * minDist) { ok = false; break; }
    }
    // Keep the spawn clearing empty so the player never starts inside a tree.
    const sx = CFG.WORLD_W / 2 - x;
    const sy = CFG.WORLD_H / 2 - y;
    if (sx * sx + sy * sy < 130 * 130) ok = false;
    if (!ok) continue;
    placed.push({ id: nodeId++, kind, x, y, hp: CFG.NODES[kind].hp, maxHp: CFG.NODES[kind].hp, sway: rng.next() * Math.PI * 2 });
    made += 1;
  }
}

export function createWorld(seed) {
  const rng = createRandom(seed);
  const cols = Math.ceil(CFG.WORLD_W / CFG.TILE);
  const rows = Math.ceil(CFG.WORLD_H / CFG.TILE);
  // Terrain: 0 grass, 1 forest floor, 2 sand, 3 rock ground. A pond sits
  // in the north-west; the shore ring is sand. Colours jitter per tile.
  const tiles = new Uint8Array(cols * rows);
  const jitter = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const wx = x * CFG.TILE + CFG.TILE / 2;
      const wy = y * CFG.TILE + CFG.TILE / 2;
      const pondDx = (wx - 430) / 260;
      const pondDy = (wy - 380) / 200;
      const edge = Math.max(Math.abs(wx - CFG.WORLD_W / 2) / (CFG.WORLD_W / 2), Math.abs(wy - CFG.WORLD_H / 2) / (CFG.WORLD_H / 2));
      let t = 0;
      if (pondDx * pondDx + pondDy * pondDy < 1) t = 4; // water
      else if (edge > 0.93) t = 2; // sand shore
      else if (rng.next() < 0.12) t = 1; // forest floor
      else if (rng.next() < 0.02) t = 3; // mossy rock ground
      tiles[i] = t;
      jitter[i] = rng.next();
    }
  }

  const nodes = [];
  scatter(rng, 'tree', 64, 90, nodes);
  scatter(rng, 'rock', 30, 110, nodes);
  scatter(rng, 'bush', 26, 120, nodes);
  scatter(rng, 'grass', 40, 80, nodes);
  scatter(rng, 'fruittree', 14, 130, nodes);
  scatter(rng, 'cave', 6, 200, nodes);
  scatter(rng, 'wreck', 3, 300, nodes);
  // Two springs: one by the pond, one in the south-east.
  nodes.push({ id: nodeId++, kind: 'spring', x: 700, y: 560, hp: Infinity, maxHp: Infinity, sway: 0 });
  nodes.push({ id: nodeId++, kind: 'spring', x: 2050, y: 1450, hp: Infinity, maxHp: Infinity, sway: 0 });

  const state = {
    seed,
    rng,
    cols, rows, tiles, jitter,
    nodes,
    structures: [], // {kind, x, y, lit}
    enemies: [], // wolves
    particles: [], // {x,y,vx,vy,life,maxLife,color,size,kind}
    floaters: [], // floating "+3 Wood" texts
    player: {
      x: CFG.WORLD_W / 2, y: CFG.WORLD_H / 2, vx: 0, vy: 0,
      facing: 1, moving: false,
      inv: { wood: 0, stone: 0, berry: 0, water: 0, fiber: 0, meat: 0, fish: 0, cooked: 0, apple: 0, salvage: 0 },
      tools: { axe: false, spear: false, torch: false },
      upgrades: { ironAxe: false, bigTorch: false },
      bandages: 0,
      traps: 0,
      hunger: 100, thirst: 100, health: 100, warmth: 100,
      gather: null, // {nodeId, progress, seconds}
      fishing: null, // {progress, seconds}
      attackCooldown: 0,
      swing: 0, // spear swing animation timer
      steps: 0,
    },
    time: 0, // seconds since the run started
    day: 1,
    weather: 'clear', // clear | rain
    storm: false,
    weatherTimer: 40 + rng.next() * 50,
    rainDrops: [],
    jobsDone: {}, // jobId -> {day, stars}
    honours: {}, // honourId -> {day}
    totals: { // lifetime counters the jobs and honours read
      wood: 0, stone: 0, berriesEaten: 0, applesEaten: 0, wolvesKilled: 0,
      fishCaught: 0, meatCooked: 0, nights: 0, rainShelterSec: 0,
      salvage: 0, rabbitsKilled: 0,
    },
    events: [], // {clock, text} — the run's diary, read back on game over
    rabbits: [],
    traps: [], // set wolf traps {x, y}
    shopOpen: false,
    loadoutIdx: 0,
    pendingSeed: '',
    bestHonours: 0,
    tut: { gathered: false, crafted: false, ate: false, drank: false, cooked: false, fished: false, shopped: false },
    won: false,
    over: false,
    overCause: '',
    shake: 0,
    log: [], // {text, t} toasts
    best: 0,
    mode: 'campaign', // campaign | sandbox
    wolvesSpawnedTonight: 0,
    nightCount: 0,
  };
  return state;
}

export function resetWorld(state, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

export function addLog(state, text) {
  state.log.push({ text, t: state.time });
  if (state.log.length > 4) state.log.shift();
}

export function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1.4, maxLife: 1.4 });
}

export function nearestNode(state, x, y, maxDist) {
  let best = null;
  let bestD = maxDist * maxDist;
  for (const n of state.nodes) {
    if (n.hp <= 0) continue;
    const dx = n.x - x;
    const dy = n.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function nearestStructure(state, x, y, kind, maxDist) {
  let best = null;
  let bestD = maxDist * maxDist;
  for (const s of state.structures) {
    if (kind && s.kind !== kind) continue;
    const dx = s.x - x;
    const dy = s.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

export function litCampfireNear(state, x, y, radius) {
  return nearestStructure(state, x, y, 'campfire', radius) !== null;
}
