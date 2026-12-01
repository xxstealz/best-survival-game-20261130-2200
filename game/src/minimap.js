// The minimap: the whole island at a glance — player, nodes, structures,
// wolves and rabbits as dots. Bottom-right, small enough to stay out of
// the way of the job list.
import { CFG } from './config.js';

const MAP_W = 160;
const MAP_H = 120;

export function drawMinimap(ctx, state) {
  const x0 = CFG.VIEW_W - MAP_W - 16;
  const y0 = CFG.VIEW_H - MAP_H - 14;
  const sx = MAP_W / CFG.WORLD_W;
  const sy = MAP_H / CFG.WORLD_H;
  ctx.save();
  ctx.fillStyle = 'rgba(16, 20, 26, 0.72)';
  ctx.strokeStyle = 'rgba(255, 201, 120, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x0, y0, MAP_W, MAP_H, 10);
  ctx.fill();
  ctx.stroke();
  // Shore and pond, faint.
  ctx.fillStyle = 'rgba(217, 192, 138, 0.5)';
  ctx.fillRect(x0 + 2, y0 + 2, MAP_W - 4, 3);
  ctx.fillRect(x0 + 2, y0 + MAP_H - 5, MAP_W - 4, 3);
  ctx.fillStyle = 'rgba(63, 127, 168, 0.8)';
  ctx.beginPath();
  ctx.ellipse(x0 + 430 * sx, y0 + 380 * sy, 260 * sx, 200 * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  // Nodes.
  const colors = {
    tree: '#2f6b2f', rock: '#9aa3ad', bush: '#d94f6a', spring: '#4fb3e8',
    grass: '#c9d66b', fruittree: '#e86a3c', cave: '#5a5148', wreck: '#c9a86a',
  };
  for (const n of state.nodes) {
    if (n.hp <= 0 && n.kind !== 'spring') continue;
    ctx.fillStyle = colors[n.kind] || '#ffffff';
    ctx.fillRect(x0 + n.x * sx - 1.5, y0 + n.y * sy - 1.5, 3, 3);
  }
  // Structures: amber squares. Traps: grey rings.
  for (const s of state.structures) {
    ctx.fillStyle = s.kind === 'signal' && s.lit ? '#ffe9a8' : '#ffb347';
    ctx.fillRect(x0 + s.x * sx - 2.5, y0 + s.y * sy - 2.5, 5, 5);
  }
  for (const t of state.traps) {
    ctx.strokeStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.arc(x0 + t.x * sx, y0 + t.y * sy, 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Wolves red, rabbits pale, player white.
  for (const w of state.enemies) {
    ctx.fillStyle = '#e05252';
    ctx.fillRect(x0 + w.x * sx - 2, y0 + w.y * sy - 2, 4, 4);
  }
  for (const r of state.rabbits) {
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(x0 + r.x * sx - 1.5, y0 + r.y * sy - 1.5, 3, 3);
  }
  const p = state.player;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + p.x * sx, y0 + p.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fb3c8';
  ctx.font = '10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP', x0 + 6, y0 + 12);
  ctx.restore();
}
