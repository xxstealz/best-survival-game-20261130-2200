// Gathering: a finished hit takes the node's yield into the inventory,
// spawns feedback, and (for bushes) schedules regrowth next day.
import { CFG, ITEM_NAMES } from './config.js';
import { addFloater, addLog } from './world.js';

export function applyGatherHit(state, node) {
  const p = state.player;
  const def = CFG.NODES[node.kind];
  const bonus = (p.upgrades.ironAxe && (node.kind === 'tree' || node.kind === 'rock' || node.kind === 'cave')) ? 1 : 0;
  for (const [item, amount] of Object.entries(def.yield)) {
    const got = amount + ((item === 'wood' || item === 'stone') ? bonus : 0);
    p.inv[item] = Math.min(CFG.INVENTORY_MAX, (p.inv[item] || 0) + got);
    if (item === 'wood') state.totals.wood += got;
    if (item === 'stone') state.totals.stone += got;
    if (item === 'salvage') state.totals.salvage += got;
    addFloater(state, node.x, node.y - 24, `+${got} ${ITEM_NAMES[item]}`, '#ffe9a8');
  }
  spawnChips(state, node);
  if (node.kind !== 'spring') {
    node.hp -= 1;
    if (node.hp <= 0) {
      if (node.kind === 'bush') {
        node.regrowDay = state.day + CFG.NODES.bush.regrowDay;
        addLog(state, 'Bush picked clean — berries regrow tomorrow.');
      } else if (node.kind === 'fruittree') {
        node.regrowDay = state.day + CFG.NODES.fruittree.regrowDay;
        addLog(state, 'Apple tree picked clean — fruit regrows tomorrow.');
      } else if (node.kind === 'wreck') {
        addLog(state, 'Wreck stripped bare.');
      } else {
        addLog(state, node.kind === 'tree' ? 'Tree felled.' : 'Rock broken apart.');
      }
    }
  }
  return true;
}

function spawnChips(state, node) {
  const colors = { tree: ['#7a5230', '#5d9b4a'], rock: ['#9aa3ad', '#6b7280'], bush: ['#d94f6a', '#4e9b4a'], grass: ['#c9d66b', '#8fae4e'], spring: ['#4fb3e8', '#bfe9ff'], fruittree: ['#ff5a5a', '#5d9b4a'], cave: ['#8a8f96', '#5a5148'], wreck: ['#c9a86a', '#7a5230'] };
  const palette = colors[node.kind] || ['#ffffff'];
  for (let i = 0; i < 8; i++) {
    const a = state.rng.next() * Math.PI * 2;
    const speed = 40 + state.rng.next() * 90;
    state.particles.push({
      x: node.x, y: node.y - 10,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 40,
      life: 0.5 + state.rng.next() * 0.3, maxLife: 0.8,
      color: palette[i % palette.length], size: 2 + state.rng.next() * 3, kind: 'chip',
    });
  }
}

// Bushes and apple trees regrow at dawn.
export function updateRegrowth(state, day) {
  for (const n of state.nodes) {
    if ((n.kind === 'bush' || n.kind === 'fruittree') && n.hp <= 0 && n.regrowDay && day >= n.regrowDay) {
      n.hp = n.maxHp;
      n.regrowDay = 0;
    }
  }
}
