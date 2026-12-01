// Wolves: the night threat. They spawn after dusk, hunt the player, fear
// campfire light, and die to three spear thrusts — dropping meat.
import { CFG } from './config.js';
import { isNight } from './daynight.js';
import { addFloater, addLog, litCampfireNear } from './world.js';
import { addEvent } from './events.js';
import { rabbitAttack } from './creatures.js';

export function updateWolves(state, dt) {
  const p = state.player;
  if (isNight(state) && state.mode === 'campaign') {
    const want = Math.min(1 + Math.floor(state.nightCount / 1), CFG.WOLF.spawnNight + 1);
    if (state.enemies.length < want && state.rng.next() < dt * 0.25) {
      spawnWolf(state);
    }
  }
  for (const w of state.enemies) {
    if (w.hp <= 0) continue;
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    const fireNear = litCampfireNear(state, w.x, w.y, CFG.WOLF.fearFireRadius);
    if (fireNear && dist > 120) {
      // Circle the firelight, afraid to come closer.
      w.x += Math.cos(w.circleAngle) * CFG.WOLF.speed * 0.4 * dt;
      w.y += Math.sin(w.circleAngle) * CFG.WOLF.speed * 0.4 * dt;
      w.circleAngle += dt * 0.8;
    } else if (dist < 200 || w.aggro) {
      w.aggro = true;
      w.x += (dx / dist) * CFG.WOLF.speed * dt;
      w.y += (dy / dist) * CFG.WOLF.speed * dt;
      w.facing = dx >= 0 ? 1 : -1;
      if (dist < CFG.PLAYER_RADIUS + CFG.WOLF.radius + 6) {
        if (w.cooldown <= 0) {
          w.cooldown = CFG.WOLF.attackCooldown;
          if (state.mode !== 'sandbox') {
            p.health = Math.max(0, p.health - CFG.WOLF.damage);
            state.overCause = 'mauled by a wolf';
            addLog(state, 'A wolf bites you! (-12 health)');
            addEvent(state, 'Bitten by a wolf (-12 health).');
            state.shake = 0.35;
            if (p.health <= 0 && !state.over) state.over = true;
          }
          w.bite = 0.25;
        }
      }
    } else {
      // Wander the dark.
      w.wander -= dt;
      if (w.wander <= 0) {
        w.wander = 1 + state.rng.next() * 2;
        w.wanderAngle = state.rng.next() * Math.PI * 2;
      }
      w.x += Math.cos(w.wanderAngle) * 40 * dt;
      w.y += Math.sin(w.wanderAngle) * 40 * dt;
    }
    w.x = Math.max(30, Math.min(CFG.WORLD_W - 30, w.x));
    w.y = Math.max(30, Math.min(CFG.WORLD_H - 30, w.y));
    if (w.cooldown > 0) w.cooldown -= dt;
    if (w.bite > 0) w.bite -= dt;
    w.step += dt * (w.aggro ? 11 : 5);
  }
  state.enemies = state.enemies.filter((w) => w.hp > 0);
}

function spawnWolf(state) {
  const p = state.player;
  const angle = state.rng.next() * Math.PI * 2;
  const dist = 520 + state.rng.next() * 200;
  const x = Math.max(40, Math.min(CFG.WORLD_W - 40, p.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(CFG.WORLD_H - 40, p.y + Math.sin(angle) * dist));
  state.enemies.push({
    x, y, hp: CFG.WOLF.hp, facing: 1, aggro: false, cooldown: 0,
    bite: 0, step: 0, wander: 0, wanderAngle: 0, circleAngle: state.rng.next() * Math.PI * 2,
  });
  state.wolvesSpawnedTonight += 1;
  addLog(state, 'A howl cuts the night — something is out there.');
  addEvent(state, 'A wolf stalked out of the dark.');
}

// Space with a spear: a thrust in front of the player.
export function spearAttack(state) {
  const p = state.player;
  if (!p.tools.spear || p.attackCooldown > 0) return false;
  p.attackCooldown = 0.55;
  p.swing = 0.28;
  const reach = 74;
  const cx = p.x + p.facing * 44;
  let hitAny = false;
  for (const w of state.enemies) {
    if (w.hp <= 0) continue;
    const d = Math.hypot(w.x - cx, w.y - p.y);
    if (d < reach) {
      w.hp -= 1;
      w.x += p.facing * 26;
      hitAny = true;
      addFloater(state, w.x, w.y - 26, 'Hit!', '#ffb3b3');
      if (w.hp <= 0) {
        p.inv.meat = Math.min(CFG.INVENTORY_MAX, p.inv.meat + 2);
        p.inv.salvage = Math.min(CFG.INVENTORY_MAX, (p.inv.salvage || 0) + 1);
        state.totals.wolvesKilled += 1;
        state.totals.salvage += 1;
        addFloater(state, w.x, w.y - 44, '+2 Meat', '#e08a5a');
        addFloater(state, w.x, w.y - 62, '+1 Salvage', '#c9a86a');
        addLog(state, 'Wolf down — +2 meat, +1 salvage. Press B to eat meat.');
        addEvent(state, 'Killed a wolf (+2 meat, +1 salvage).');
        for (let i = 0; i < 10; i++) {
          state.particles.push({
            x: w.x, y: w.y, vx: (state.rng.next() - 0.5) * 160, vy: -40 - state.rng.next() * 80,
            life: 0.6, maxLife: 0.6, color: '#5a5148', size: 3, kind: 'chip',
          });
        }
      }
    }
  }
  // The same swing catches rabbits in front of the player.
  if (rabbitAttack(state, cx, reach)) hitAny = true;
  return hitAny;
}
