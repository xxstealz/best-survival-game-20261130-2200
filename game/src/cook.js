// Cooking: raw meat is food, cooked meat is a meal. Stand by a campfire
// and press C — one raw meat becomes one cooked meat, worth far more hunger.
import { CFG } from './config.js';
import { nearestStructure, addFloater, addLog } from './world.js';
import { addEvent } from './events.js';

export function cookMeat(state) {
  const p = state.player;
  if ((p.inv.meat || 0) <= 0) return 'No raw meat — the wolves carry it.';
  const fire = nearestStructure(state, p.x, p.y, 'campfire', 170);
  if (!fire) return 'Cook by a campfire — build one first (1).';
  p.inv.meat -= 1;
  p.inv.cooked = Math.min(CFG.INVENTORY_MAX, (p.inv.cooked || 0) + 1);
  state.totals.meatCooked += 1;
  state.tut.cooked = true;
  addFloater(state, p.x, p.y - 30, '+1 Cooked Meat', '#f2c14e');
  addLog(state, 'Meat sizzles over the fire — +1 cooked meat.');
  addEvent(state, 'Cooked a meat over the campfire.');
  return null;
}
