// The survivor: movement, the gather hold, eating and drinking.
// Movement is WASD/arrows; gathering is holding E or clicking a node in range.
import { CFG } from './config.js';
import { nearestNode } from './world.js';

export function movePlayer(state, dt, dirX, dirY) {
  const p = state.player;
  const len = Math.hypot(dirX, dirY);
  if (len > 0.01) {
    const nx = dirX / len;
    const ny = dirY / len;
    p.x += nx * CFG.PLAYER_SPEED * dt;
    p.y += ny * CFG.PLAYER_SPEED * dt;
    p.facing = nx !== 0 ? Math.sign(nx) : p.facing;
    p.moving = true;
    p.steps += dt * 9;
  } else {
    p.moving = false;
  }
  p.x = Math.max(30, Math.min(CFG.WORLD_W - 30, p.x));
  p.y = Math.max(30, Math.min(CFG.WORLD_H - 30, p.y));
  if (p.attackCooldown > 0) p.attackCooldown -= dt;
  if (p.swing > 0) p.swing -= dt;
}

export function gatherTarget(state) {
  const p = state.player;
  return nearestNode(state, p.x, p.y, CFG.GATHER_RANGE);
}

// Hold-to-gather: returns the node being worked, or null. Progress is kept
// on the player so releasing E keeps the partial chop.
export function updateGather(state, dt, holding, clickNode) {
  const p = state.player;
  const target = clickNode || (holding ? gatherTarget(state) : null);
  if (!target) {
    p.gather = null;
    return null;
  }
  if (!p.gather || p.gather.nodeId !== target.id) {
    p.gather = { nodeId: target.id, progress: 0, seconds: 0 };
  }
  const perHit = target.kind === 'spring'
    ? CFG.WATER_SECONDS
    : (p.upgrades.ironAxe ? CFG.IRON_AXE_CHOP_SECONDS
      : (p.tools.axe ? CFG.AXE_CHOP_SECONDS : CFG.CHOP_SECONDS));
  p.gather.seconds += dt;
  p.gather.progress = p.gather.seconds / perHit;
  if (p.gather.seconds >= perHit) {
    p.gather.seconds = 0;
    p.gather.progress = 0;
    return target;
  }
  return null;
}

export function eatBerry(state) {
  const p = state.player;
  if (p.inv.berry > 0) {
    p.inv.berry -= 1;
    p.hunger = Math.min(100, p.hunger + CFG.EAT_BERRY);
    state.totals.berriesEaten += 1;
    state.tut.ate = true;
    return null;
  }
  if ((p.inv.apple || 0) > 0) {
    p.inv.apple -= 1;
    p.hunger = Math.min(100, p.hunger + CFG.EAT_APPLE);
    state.totals.applesEaten += 1;
    state.tut.ate = true;
    return null;
  }
  return 'No berries — gather a bush first.';
}

// B eats the best food on hand first: cooked meat, then raw meat, then fish.
export function eatMeat(state) {
  const p = state.player;
  if ((p.inv.cooked || 0) > 0) {
    p.inv.cooked -= 1;
    p.hunger = Math.min(100, p.hunger + CFG.EAT_COOKED);
    state.tut.ate = true;
    return null;
  }
  if (p.inv.meat > 0) {
    p.inv.meat -= 1;
    p.hunger = Math.min(100, p.hunger + CFG.EAT_MEAT);
    state.tut.ate = true;
    return null;
  }
  if ((p.inv.fish || 0) > 0) {
    p.inv.fish -= 1;
    p.hunger = Math.min(100, p.hunger + CFG.EAT_FISH);
    state.tut.ate = true;
    return null;
  }
  return 'No meat — the wolves carry it, and the springs hold fish.';
}

export function useBandage(state) {
  const p = state.player;
  if ((p.bandages || 0) <= 0) return 'No bandages — buy one at the campfire shop (H).';
  if (p.health >= 100) return 'Already at full health.';
  p.bandages -= 1;
  p.health = Math.min(100, p.health + CFG.BANDAGE_HEAL);
  return null;
}

export function drinkWater(state) {
  const p = state.player;
  if (p.inv.water <= 0) return 'No water — gather at a spring (blue pond).';
  p.inv.water -= 1;
  p.thirst = Math.min(100, p.thirst + CFG.DRINK_WATER);
  state.tut.drank = true;
  return null;
}
