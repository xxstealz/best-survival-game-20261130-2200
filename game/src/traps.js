// Wolf traps: bought at the campfire shop, set with V, and waiting.
// A wolf that steps on one is done — meat and salvage for the patient.
import { CFG } from './config.js';
import { addFloater, addLog } from './world.js';
import { addEvent } from './events.js';

export function placeTrap(state) {
  const p = state.player;
  if ((p.traps || 0) <= 0) return 'No traps — buy one at the campfire shop (H).';
  if (state.traps.length >= 3) return 'Three traps are already set.';
  p.traps -= 1;
  state.traps.push({ x: p.x, y: p.y });
  addLog(state, 'Wolf trap set. Something will step on it tonight.');
  addEvent(state, 'Set a wolf trap.');
  return null;
}

export function updateTraps(state) {
  for (const trap of state.traps) {
    for (const w of state.enemies) {
      if (w.hp <= 0) continue;
      const d = Math.hypot(w.x - trap.x, w.y - trap.y);
      if (d < 60) {
        w.hp = 0;
        trap.spent = true;
        const p = state.player;
        p.inv.meat = Math.min(CFG.INVENTORY_MAX, p.inv.meat + 2);
        p.inv.salvage = Math.min(CFG.INVENTORY_MAX, (p.inv.salvage || 0) + 1);
        state.totals.wolvesKilled += 1;
        state.totals.salvage += 1;
        addFloater(state, w.x, w.y - 26, 'Trap! +2 Meat, +1 Salvage', '#c9a86a');
        addLog(state, 'A wolf stepped on your trap — +2 meat, +1 salvage.');
        addEvent(state, 'A wolf died on a trap.');
        break;
      }
    }
  }
  state.traps = state.traps.filter((t) => !t.spent);
}

export function drawTraps(ctx, state, cam) {
  for (const trap of state.traps) {
    const px = trap.x - cam.x;
    const py = trap.y - cam.y;
    if (px < -40 || px > CFG.VIEW_W + 40 || py < -40 || py > CFG.VIEW_H + 40) continue;
    ctx.save();
    ctx.strokeStyle = '#8a8f96';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px - 12, py);
    ctx.lineTo(px - 4, py - 8);
    ctx.lineTo(px + 4, py);
    ctx.lineTo(px + 12, py - 8);
    ctx.moveTo(px - 12, py + 2);
    ctx.lineTo(px - 4, py + 10);
    ctx.lineTo(px + 4, py + 2);
    ctx.lineTo(px + 12, py + 10);
    ctx.stroke();
    ctx.restore();
  }
}
