// The HUD: stat bars, clock, inventory, job list, toasts and hints — all in
// the same warm wood-and-amber art as the world, drawn on the canvas.
import { CFG, ITEM_NAMES, ITEM_COLORS, JOBS, RECIPES } from './config.js';
import { clockText, phaseLabel } from './daynight.js';
import { jobState } from './jobs.js';
import { gatherTarget } from './player.js';
import { drawMinimap } from './minimap.js';
import { tutorialHint } from './tutorial.js';
import { loadoutName } from './loadout.js';

function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(16, 20, 26, ${alpha ?? 0.72})`;
  ctx.strokeStyle = 'rgba(255, 201, 120, 0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, value, color, label) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  const bw = Math.max(0, Math.min(1, value / 100)) * (w - 4);
  if (bw > 2) {
    roundRect(ctx, x + 2, y + 2, bw, h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.fillText(String(Math.round(value)), x + w - 30, y + h / 2 + 0.5);
  ctx.restore();
}

export function drawHUD(ctx, state, screen) {
  const p = state.player;
  const W = CFG.VIEW_W;
  // Top-left: stats.
  panel(ctx, 14, 12, 252, 108, 0.72);
  bar(ctx, 26, 24, 228, 18, p.health, '#e05252', 'HEALTH');
  bar(ctx, 26, 48, 228, 18, p.hunger, '#e8a13c', 'HUNGER');
  bar(ctx, 26, 72, 228, 18, p.thirst, '#4fb3e8', 'THIRST');
  bar(ctx, 26, 96, 228, 18, p.warmth, '#ff7b2f', 'WARMTH');
  // Top-right: clock and day.
  panel(ctx, W - 216, 12, 202, 84, 0.72);
  ctx.save();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Day ${state.day}  ${clockText(state)}`, W - 28, 36);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(phaseLabel(state), W - 28, 58);
  ctx.fillStyle = '#9fb3c8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(state.weather === 'rain' ? 'Rain — fire burns low' : `Seed ${state.seed}`, W - 28, 78);
  ctx.restore();
  // Bottom-left: inventory, one compact row for all ten items.
  const items = ['wood', 'stone', 'fiber', 'berry', 'water', 'meat', 'fish', 'cooked', 'apple', 'salvage'];
  panel(ctx, 14, CFG.VIEW_H - 58, 740, 44, 0.72);
  ctx.save();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let ix = 26;
  for (const item of items) {
    ctx.fillStyle = ITEM_COLORS[item];
    ctx.beginPath();
    ctx.arc(ix + 5, CFG.VIEW_H - 36, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(`${ITEM_NAMES[item]} ${p.inv[item] || 0}`, ix + 13, CFG.VIEW_H - 35);
    ix += ctx.measureText(`${ITEM_NAMES[item]} ${p.inv[item] || 0}`).width + 18;
  }
  ctx.restore();
  // Right: jobs (campaign) or sandbox tag.
  if (state.mode === 'campaign') {
    panel(ctx, W - 286, 92, 272, 30 + JOBS.length * 26, 0.72);
    ctx.save();
    ctx.fillStyle = '#ffc978';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('SURVIVE — JOBS', W - 272, 112);
    ctx.font = '13px system-ui, sans-serif';
    JOBS.forEach((job, i) => {
      const done = jobState(state, job);
      const y = 132 + i * 26;
      ctx.fillStyle = done ? '#8fe388' : '#e8e2d4';
      const stars = done ? ` ${'★'.repeat(done.stars)}${'☆'.repeat(3 - done.stars)}` : '';
      ctx.fillText(`${done ? '✓' : '○'} ${job.name}${stars}`, W - 272, y);
    });
    ctx.restore();
  } else {
    panel(ctx, W - 216, 92, 202, 34, 0.72);
    ctx.save();
    ctx.fillStyle = '#9fe8ff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('SANDBOX — free play', W - 202, 114);
    ctx.restore();
  }
  // Tools and gear owned, above the craft bar.
  const tools = [];
  if (p.tools.axe) tools.push('Axe');
  if (p.tools.spear) tools.push('Spear');
  if (p.tools.torch) tools.push('Torch');
  if (p.upgrades.ironAxe) tools.push('Iron Axe');
  if (p.upgrades.bigTorch) tools.push('Big Torch');
  if (p.bandages > 0) tools.push(`Bandage ×${p.bandages}`);
  if (p.traps > 0) tools.push(`Trap ×${p.traps}`);
  tools.push(`Loadout: ${loadoutName(state)} (L)`);
  ctx.save();
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Tools: ${tools.join(' · ')}`, 26, CFG.VIEW_H - 130);
  ctx.restore();
  // Context hint, top-centre so it never collides with the bottom bars.
  const hint = contextHint(state);
  if (hint && screen === 'play') {
    ctx.save();
    ctx.font = 'bold 14px system-ui, sans-serif';
    const w = ctx.measureText(hint).width + 28;
    panel(ctx, (W - w) / 2, 132, w, 32, 0.66);
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(hint, W / 2, 149);
    ctx.restore();
  }
  // Toasts, newest last, bottom-left above the inventory.
  ctx.save();
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  let ty = CFG.VIEW_H - 70;
  for (const entry of state.log.slice(-3)) {
    const age = state.time - entry.t;
    if (age > 6) continue;
    ctx.globalAlpha = age > 4 ? Math.max(0, 1 - (age - 4) / 2) : 1;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(entry.text, 26, ty);
    ty -= 20;
  }
  ctx.restore();
  // Minimap, bottom-right.
  drawMinimap(ctx, state);
}

function contextHint(state) {
  const p = state.player;
  const tut = tutorialHint(state);
  if (tut) return tut;
  const target = gatherTarget(state);
  if (target) {
    const names = { tree: 'Hold E / click to chop the tree', rock: 'Hold E / click to break the rock', bush: 'Hold E / click to pick berries', spring: 'Hold E / click to fill water', grass: 'Hold E / click to cut fibre', fruittree: 'Hold E / click to pick apples', cave: 'Hold E / click to mine the cave', wreck: 'Hold E / click to strip the wreck' };
    return names[target.kind] || 'Hold E to gather';
  }
  const signal = state.structures.find((s) => s.kind === 'signal' && !s.lit);
  if (signal) {
    const d = Math.hypot(signal.x - p.x, signal.y - p.y);
    if (d < 130) return 'Press E to light the signal fire';
    return 'Reach the signal fire to light it';
  }
  if (p.inv.meat > 0 && state.structures.some((s) => s.kind === 'campfire')) return 'Press C to cook meat at the campfire';
  if (p.tools.spear) return 'Hold G by a spring to fish · H shop · V set trap';
  if (p.inv.berry > 0 && p.hunger < 60) return 'Press Q to eat berries';
  if (p.inv.water > 0 && p.thirst < 60) return 'Press T to drink water';
  return 'WASD move · E gather · 1-6 craft · C cook · G fish · H shop · Space attack · P pause';
}

export function drawCraftBar(ctx, state) {
  const W = CFG.VIEW_W;
  // Two rows — structures, then tools — so the bar always fits the screen.
  const rows = [
    RECIPES.filter((r) => r.kind === 'structure'),
    RECIPES.filter((r) => r.kind === 'tool'),
  ].map((list) => list.map((r) => {
    const has = Object.entries(r.needs).map(([item, n]) => `${n} ${item}`).join(' + ');
    const owned = r.kind === 'tool' && state.player.tools[r.id];
    return `[${r.key}] ${r.name} (${has})${owned ? ' ✓' : ''}`;
  }).join('   '));
  ctx.save();
  ctx.font = '12px system-ui, sans-serif';
  const w = Math.max(...rows.map((t) => ctx.measureText(t).width)) + 28;
  panel(ctx, (W - w) / 2, CFG.VIEW_H - 118, w, 52, 0.6);
  ctx.fillStyle = '#dfe9f2';
  ctx.textAlign = 'center';
  ctx.fillText(rows[0], W / 2, CFG.VIEW_H - 97);
  ctx.fillText(rows[1], W / 2, CFG.VIEW_H - 77);
  ctx.restore();
}
