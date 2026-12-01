// Fishing: stand by a spring with a spear and hold G. The line takes a
// few patient seconds, then a fish — the island's quietest meal.
import { CFG } from './config.js';
import { nearestNode, addFloater, addLog } from './world.js';
import { addEvent } from './events.js';

const FISH_SECONDS = 2.5;

export function updateFishing(state, dt, holding) {
  const p = state.player;
  if (!holding || !p.tools.spear) {
    p.fishing = null;
    return;
  }
  const spring = nearestNode(state, p.x, p.y, 110);
  if (!spring || spring.kind !== 'spring') {
    p.fishing = null;
    return;
  }
  if (!p.fishing) p.fishing = { seconds: 0, progress: 0 };
  p.fishing.seconds += dt;
  p.fishing.progress = p.fishing.seconds / FISH_SECONDS;
  if (p.fishing.seconds >= FISH_SECONDS) {
    p.fishing = null;
    p.inv.fish = Math.min(CFG.INVENTORY_MAX, (p.inv.fish || 0) + 1);
    state.totals.fishCaught += 1;
    state.tut.fished = true;
    addFloater(state, p.x, p.y - 30, '+1 Fish', '#7fd4c1');
    addLog(state, 'Caught a fish! Press B to eat it.');
    addEvent(state, 'Caught a fish at the spring.');
  }
}

export function drawFishingRing(ctx, state, cam) {
  const p = state.player;
  if (!p.fishing) return;
  const px = p.x - cam.x;
  const py = p.y - cam.y - 34;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(px, py, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7fd4c1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(px, py, 12, -Math.PI / 2, -Math.PI / 2 + p.fishing.progress * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
