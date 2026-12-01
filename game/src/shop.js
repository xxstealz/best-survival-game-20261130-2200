// The campfire shop: salvage is the island's currency — pried from the
// wreck, taken from wolves — and it buys the things that keep you alive.
// Press H to open, 1-4 to buy, H or Escape to close.
import { CFG } from './config.js';
import { addFloater, addLog } from './world.js';
import { addEvent } from './events.js';

export const SHOP_ITEMS = [
  {
    key: '1', id: 'ironAxe', name: 'Iron Axe', cost: 8, once: true,
    desc: 'Chops twice as fast, +1 wood and stone per hit.',
  },
  {
    key: '2', id: 'bigTorch', name: 'Big Torch', cost: 6, once: true,
    desc: 'A wide ring of light — and a little warmth at night.',
  },
  {
    key: '3', id: 'bandage', name: 'Bandage', cost: 3, once: false,
    desc: 'Press N to use: restores 40 health.',
  },
  {
    key: '4', id: 'trap', name: 'Wolf Trap', cost: 5, once: false,
    desc: 'Press V to set: a wolf that steps on it is done.',
  },
];

export function shopItemByKey(key) {
  return SHOP_ITEMS.find((item) => item.key === key);
}

export function buyShop(state, key) {
  const item = shopItemByKey(key);
  const p = state.player;
  if (!item) return 'Nothing on that shelf.';
  if (item.once && item.id === 'ironAxe' && p.upgrades.ironAxe) return 'Already own an Iron Axe.';
  if (item.once && item.id === 'bigTorch' && p.upgrades.bigTorch) return 'Already own a Big Torch.';
  if ((p.inv.salvage || 0) < item.cost) return `Need ${item.cost - (p.inv.salvage || 0)} more salvage for ${item.name}.`;
  p.inv.salvage -= item.cost;
  if (item.id === 'ironAxe') p.upgrades.ironAxe = true;
  else if (item.id === 'bigTorch') p.upgrades.bigTorch = true;
  else if (item.id === 'bandage') p.bandages += 1;
  else if (item.id === 'trap') p.traps += 1;
  state.tut.shopped = true;
  addFloater(state, p.x, p.y - 30, item.name, '#c9a86a');
  addLog(state, `Bought ${item.name} for ${item.cost} salvage.`);
  addEvent(state, `Bought ${item.name} (${item.cost} salvage).`);
  return null;
}

export function drawShop(ctx, state) {
  const W = CFG.VIEW_W;
  const H = CFG.VIEW_H;
  const p = state.player;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20, 0.6)';
  ctx.fillRect(0, 0, W, H);
  const w = 620;
  const h = 96 + SHOP_ITEMS.length * 56;
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  ctx.fillStyle = 'rgba(16, 20, 26, 0.94)';
  ctx.strokeStyle = 'rgba(255, 201, 120, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffc978';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CAMPFIRE SHOP', x + 24, y + 36);
  ctx.fillStyle = '#c9a86a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Salvage: ${p.inv.salvage || 0}`, x + w - 24, y + 36);
  ctx.textAlign = 'left';
  SHOP_ITEMS.forEach((item, i) => {
    const iy = y + 64 + i * 56;
    const owned = (item.id === 'ironAxe' && p.upgrades.ironAxe)
      || (item.id === 'bigTorch' && p.upgrades.bigTorch);
    const count = item.id === 'bandage' ? p.bandages : item.id === 'trap' ? p.traps : 0;
    ctx.fillStyle = '#e8e2d4';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`[${item.key}] ${item.name} — ${item.cost} salvage${owned ? '  ✓ OWNED' : count > 0 ? `  ×${count}` : ''}`, x + 24, iy);
    ctx.fillStyle = '#9fb3c8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(item.desc, x + 24, iy + 20);
  });
  ctx.fillStyle = '#9fb3c8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Salvage comes from the shipwreck and from wolves. H or Esc to close.', x + 24, y + h - 16);
  ctx.restore();
}
