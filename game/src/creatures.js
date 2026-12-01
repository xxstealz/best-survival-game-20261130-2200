// Rabbits: the island's daytime prey. They wander the grass in daylight
// and bolt from the survivor; a spear thrust brings home meat.
import { CFG } from './config.js';
import { phaseOf } from './daynight.js';
import { addFloater, addLog } from './world.js';
import { addEvent } from './events.js';

const MAX_RABBITS = 3;

export function updateRabbits(state, dt) {
  const p = state.player;
  if (phaseOf(state) === 'day' && state.mode === 'campaign' && state.rabbits.length < MAX_RABBITS) {
    if (state.rng.next() < dt * 0.05) spawnRabbit(state);
  }
  for (const r of state.rabbits) {
    if (r.hp <= 0) continue;
    const dx = p.x - r.x;
    const dy = p.y - r.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 130) {
      // Flee from the survivor.
      r.x -= (dx / dist) * 190 * dt;
      r.y -= (dy / dist) * 190 * dt;
      r.facing = dx >= 0 ? -1 : 1;
    } else {
      r.wander -= dt;
      if (r.wander <= 0) {
        r.wander = 1 + state.rng.next() * 2.5;
        r.wanderAngle = state.rng.next() * Math.PI * 2;
      }
      r.x += Math.cos(r.wanderAngle) * 42 * dt;
      r.y += Math.sin(r.wanderAngle) * 42 * dt;
      r.facing = Math.cos(r.wanderAngle) >= 0 ? 1 : -1;
    }
    r.x = Math.max(30, Math.min(CFG.WORLD_W - 30, r.x));
    r.y = Math.max(30, Math.min(CFG.WORLD_H - 30, r.y));
    r.step += dt * 9;
  }
  state.rabbits = state.rabbits.filter((r) => r.hp > 0);
}

function spawnRabbit(state) {
  const p = state.player;
  const angle = state.rng.next() * Math.PI * 2;
  const dist = 300 + state.rng.next() * 300;
  const x = Math.max(40, Math.min(CFG.WORLD_W - 40, p.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(CFG.WORLD_H - 40, p.y + Math.sin(angle) * dist));
  state.rabbits.push({ x, y, hp: 1, facing: 1, step: 0, wander: 0, wanderAngle: 0 });
}

// A spear thrust in front of the player also catches rabbits. The swing
// is shared with the wolf check (enemies.js calls this inside spearAttack),
// so one thrust can hit both — the cooldown lives in spearAttack alone.
export function rabbitAttack(state, cx, reach) {
  const p = state.player;
  let hitAny = false;
  for (const r of state.rabbits) {
    if (r.hp <= 0) continue;
    const d = Math.hypot(r.x - cx, r.y - p.y);
    if (d < reach) {
      r.hp = 0;
      hitAny = true;
      p.inv.meat = Math.min(CFG.INVENTORY_MAX, p.inv.meat + 1);
      state.totals.rabbitsKilled += 1;
      addFloater(state, r.x, r.y - 24, '+1 Meat', '#e08a5a');
      addLog(state, 'Rabbit caught — +1 meat.');
      addEvent(state, 'Caught a rabbit.');
    }
  }
  return hitAny;
}

export function drawRabbits(ctx, state, cam) {
  for (const r of state.rabbits) {
    const px = r.x - cam.x;
    const py = r.y - cam.y;
    if (px < -40 || px > CFG.VIEW_W + 40 || py < -40 || py > CFG.VIEW_H + 40) continue;
    const hop = Math.abs(Math.sin(r.step)) * 3;
    ctx.save();
    ctx.translate(px, py - hop);
    ctx.scale(r.facing, 1);
    // Body and head.
    ctx.fillStyle = '#c9b8a3';
    ctx.beginPath();
    ctx.ellipse(0, -4, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, -10, 6, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.fillStyle = '#b39d88';
    ctx.beginPath();
    ctx.ellipse(8, -20, 2.5, 7, -0.2, 0, Math.PI * 2);
    ctx.ellipse(13, -20, 2.5, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#2e2a27';
    ctx.beginPath();
    ctx.arc(12, -11, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
