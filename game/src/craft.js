// Crafting is data-driven: every recipe lives in config.js. Crafting a tool
// equips it; crafting a structure places it beside the player.
import { RECIPES } from './config.js';
import { addFloater, addLog, nearestStructure } from './world.js';
import { addEvent } from './events.js';

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function recipeByKey(key) {
  return RECIPES.find((r) => r.key === key);
}

export function missingFor(state, recipe) {
  const missing = [];
  for (const [item, amount] of Object.entries(recipe.needs)) {
    const have = state.player.inv[item] || 0;
    if (have < amount) missing.push(`${amount - have} more ${item}`);
  }
  return missing;
}

export function canCraft(state, recipe) {
  if (!recipe) return false;
  if (recipe.kind === 'tool' && state.player.tools[recipe.id]) return false;
  if (recipe.id === 'signal' && nearestStructure(state, state.player.x, state.player.y, 'signal', 1e9)) return false;
  return missingFor(state, recipe).length === 0;
}

export function craft(state, recipe) {
  const p = state.player;
  if (!recipe) return 'Nothing to craft.';
  if (recipe.kind === 'tool' && p.tools[recipe.id]) return `Already have a ${recipe.name}.`;
  if (recipe.id === 'signal' && nearestStructure(state, p.x, p.y, 'signal', 1e9)) return 'A signal fire already stands.';
  const missing = missingFor(state, recipe);
  if (missing.length > 0) return `Need ${missing.join(', ')} for ${recipe.name}.`;
  if (recipe.requiresCampfire && !state.structures.some((s) => s.kind === 'campfire')) {
    return 'Build a campfire first — you need a flame to carry.';
  }
  for (const [item, amount] of Object.entries(recipe.needs)) p.inv[item] -= amount;
  state.tut.crafted = true;
  if (recipe.kind === 'tool') {
    p.tools[recipe.id] = true;
    addLog(state, `${recipe.name} crafted.`);
    addFloater(state, p.x, p.y - 30, recipe.name, '#9fe8ff');
    addEvent(state, `Crafted a ${recipe.name}.`);
  } else {
    const angle = p.facing >= 0 ? 0 : Math.PI;
    const x = Math.max(60, Math.min(2340, p.x + Math.cos(angle) * 56));
    const y = Math.max(60, Math.min(1740, p.y + 26));
    state.structures.push({ kind: recipe.id, x, y, lit: recipe.id === 'campfire' });
    addLog(state, `${recipe.name} built.`);
    addFloater(state, x, y - 34, recipe.name, '#ffe9a8');
    addEvent(state, `Built a ${recipe.name}.`);
  }
  return null;
}

// Light the signal fire: stand near it with a campfire built.
export function lightSignal(state) {
  const p = state.player;
  const signal = nearestStructure(state, p.x, p.y, 'signal', 130);
  if (!signal) return null;
  if (signal.lit) return null;
  if (!state.structures.some((s) => s.kind === 'campfire')) {
    return 'No campfire yet — build one first to carry the flame.';
  }
  signal.lit = true;
  for (let i = 0; i < 40; i++) {
    const a = state.rng.next() * Math.PI * 2;
    state.particles.push({
      x: signal.x, y: signal.y - 10,
      vx: Math.cos(a) * 60, vy: -60 - state.rng.next() * 80,
      life: 0.8 + state.rng.next() * 0.6, maxLife: 1.4,
      color: ['#ffb347', '#ff7b2f', '#ffe9a8'][i % 3], size: 3 + state.rng.next() * 4, kind: 'flame',
    });
  }
  return 'lit';
}
