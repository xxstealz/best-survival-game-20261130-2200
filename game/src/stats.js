// Survival stats: hunger, thirst, warmth and health. Each drain names its
// cause, so the game-over screen can say exactly what killed you.
import { CFG } from './config.js';
import { airTemp, isNight } from './daynight.js';
import { addLog, litCampfireNear, nearestStructure } from './world.js';
import { addEvent } from './events.js';

export function nearWarmth(state) {
  const p = state.player;
  if (litCampfireNear(state, p.x, p.y, CFG.FIRE_WARM_RADIUS)) return 'campfire';
  if (nearestStructure(state, p.x, p.y, 'shelter', CFG.SHELTER_WARM_RADIUS)) return 'shelter';
  return null;
}

export function updateStats(state, dt) {
  const p = state.player;
  if (state.mode === 'sandbox') {
    p.hunger = Math.max(60, p.hunger - CFG.DRAIN.hunger * dt * 0.25);
    p.thirst = Math.max(60, p.thirst - CFG.DRAIN.thirst * dt * 0.25);
    p.warmth = Math.min(100, p.warmth + 2 * dt);
    p.health = Math.min(100, p.health + 2 * dt);
    return;
  }
  p.hunger = Math.max(0, p.hunger - CFG.DRAIN.hunger * dt);
  p.thirst = Math.max(0, p.thirst - CFG.DRAIN.thirst * dt);

  const warm = nearWarmth(state);
  const temp = airTemp(state);
  if (warm) {
    p.warmth = Math.min(100, p.warmth + 6 * dt);
  } else if (temp < 10) {
    p.warmth = Math.max(0, p.warmth - CFG.DRAIN.warmthNight * dt * (isNight(state) ? 1 : 0.4));
  } else {
    p.warmth = Math.min(100, p.warmth - CFG.DRAIN.warmthDay * dt);
  }
  if (state.weather === 'rain' && !warm) {
    p.warmth = Math.max(0, p.warmth - CFG.DRAIN.warmthRain * dt);
  }
  if (state.storm && !warm) {
    p.warmth = Math.max(0, p.warmth - CFG.DRAIN.warmthStorm * dt);
  }
  if (p.upgrades.bigTorch && isNight(state)) {
    p.warmth = Math.min(100, p.warmth + 1.2 * dt);
  }

  let harm = 0;
  let cause = '';
  if (p.hunger <= 0) { harm += CFG.DRAIN.healthStarving; cause = 'starved'; }
  if (p.thirst <= 0) { harm += CFG.DRAIN.healthStarving; cause = cause ? 'starved and parched' : 'parched'; }
  if (p.warmth <= 0) { harm += CFG.DRAIN.healthStarving * 1.2; cause = cause ? `${cause}, frozen` : 'frozen'; }
  if (harm > 0) {
    p.health = Math.max(0, p.health - harm * dt);
    state.overCause = cause;
  } else if (p.hunger > 30 && p.thirst > 30 && p.warmth > 40) {
    p.health = Math.min(100, p.health + CFG.DRAIN.healthRegen * dt);
  }

  if (p.hunger < 20 && !state._warnHunger) { state._warnHunger = true; addLog(state, 'You are starving — eat berries (Q) or meat.'); }
  if (p.hunger > 30) state._warnHunger = false;
  if (p.thirst < 20 && !state._warnThirst) { state._warnThirst = true; addLog(state, 'You are parched — drink water (T).'); }
  if (p.thirst > 30) state._warnThirst = false;
  if (p.warmth < 20 && !state._warnWarm) { state._warnWarm = true; addLog(state, 'You are freezing — get to a campfire.'); }
  if (p.warmth > 40) state._warnWarm = false;

  if (p.health <= 0 && !state.over) {
    state.over = true;
    state.overCause = state.overCause || 'the island';
    addEvent(state, `Died: ${state.overCause}.`);
  }
}
