// Rendering: the island, its creatures and fires, day-night light, weather,
// and the title / pause / end screens. All art is drawn code — no images.
import { CFG, JOBS } from './config.js';
import { darkness, phaseOf } from './daynight.js';
import { totalStars } from './jobs.js';
import { drawRabbits } from './creatures.js';
import { drawTraps } from './traps.js';
import { drawFishingRing } from './fish.js';
import { lastEvents } from './events.js';
import { honoursEarned } from './honours.js';

const TILE_COLORS = {
  0: ['#6da34f', '#659a49', '#74aa55'],
  1: ['#4f7d3d', '#4a7739', '#557f42'],
  2: ['#d9c08a', '#d3b982', '#dfc793'],
  3: ['#7d8a6b', '#77816a', '#828d6f'],
  4: ['#3f7fa8', '#3a779e', '#4488b0'],
};

let lightCanvas = null;
let rainDrops = [];

function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function cameraFor(state) {
  const p = state.player;
  let x = p.x - CFG.VIEW_W / 2;
  let y = p.y - CFG.VIEW_H / 2;
  x = Math.max(0, Math.min(CFG.WORLD_W - CFG.VIEW_W, x));
  y = Math.max(0, Math.min(CFG.WORLD_H - CFG.VIEW_H, y));
  if (state.shake > 0) {
    x += (Math.random() - 0.5) * state.shake * 22;
    y += (Math.random() - 0.5) * state.shake * 22;
  }
  return { x, y };
}

export function drawWorld(ctx, state, cam) {
  const t = state.time;
  drawTerrain(ctx, state, cam, t);
  drawNodes(ctx, state, cam, t);
  drawStructures(ctx, state, cam, t);
  drawEnemies(ctx, state, cam, t);
  drawRabbits(ctx, state, cam);
  drawTraps(ctx, state, cam);
  drawPlayer(ctx, state, cam, t);
  drawFishingRing(ctx, state, cam);
  drawParticles(ctx, state, cam);
  drawFloaters(ctx, state, cam);
  drawLighting(ctx, state, cam, t);
  if (state.weather === 'rain') drawRain(ctx, state, cam);
}

function drawTerrain(ctx, state, cam, t) {
  const x0 = Math.max(0, Math.floor(cam.x / CFG.TILE));
  const y0 = Math.max(0, Math.floor(cam.y / CFG.TILE));
  const x1 = Math.min(state.cols - 1, Math.ceil((cam.x + CFG.VIEW_W) / CFG.TILE));
  const y1 = Math.min(state.rows - 1, Math.ceil((cam.y + CFG.VIEW_H) / CFG.TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const i = ty * state.cols + tx;
      const kind = state.tiles[i];
      const j = state.jitter[i];
      const palette = TILE_COLORS[kind];
      ctx.fillStyle = palette[Math.floor(j * palette.length)];
      const px = tx * CFG.TILE - cam.x;
      const py = ty * CFG.TILE - cam.y;
      ctx.fillRect(px, py, CFG.TILE + 1, CFG.TILE + 1);
      if (kind === 4) {
        // Water shimmer.
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        const sx = px + ((hash2(tx, ty) * 30 + t * 12) % 44);
        ctx.fillRect(sx, py + 10 + hash2(tx, ty) * 24, 14, 2);
      } else if (kind === 0 || kind === 1) {
        // Grass tufts and the odd flower, placed by tile hash.
        const h = hash2(tx, ty);
        if (h > 0.45) {
          ctx.strokeStyle = h > 0.9 ? '#e8d44f' : 'rgba(30,60,20,0.5)';
          ctx.lineWidth = 1.5;
          const gx = px + 8 + h * 30;
          const gy = py + 12 + hash2(ty, tx) * 24;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx - 3, gy - 9);
          ctx.moveTo(gx + 3, gy);
          ctx.lineTo(gx + 5, gy - 8);
          ctx.stroke();
        }
      }
    }
  }
  // Island edge: darker water beyond the shore.
  ctx.save();
  ctx.strokeStyle = 'rgba(20,40,60,0.5)';
  ctx.lineWidth = 4;
  ctx.strokeRect(-cam.x, -cam.y, CFG.WORLD_W, CFG.WORLD_H);
  ctx.restore();
}

function drawNodes(ctx, state, cam, t) {
  for (const n of state.nodes) {
    if (n.hp <= 0 && n.kind !== 'spring') continue;
    const px = n.x - cam.x;
    const py = n.y - cam.y;
    if (px < -80 || px > CFG.VIEW_W + 80 || py < -80 || py > CFG.VIEW_H + 80) continue;
    const sway = Math.sin(t * 1.2 + n.sway) * 2;
    if (n.kind === 'tree') {
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(px - 4, py - 6, 8, 26);
      ctx.fillStyle = '#2f6b2f';
      ctx.beginPath();
      ctx.moveTo(px - 24 + sway, py - 4);
      ctx.lineTo(px + sway, py - 46);
      ctx.lineTo(px + 24 + sway, py - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a7d38';
      ctx.beginPath();
      ctx.moveTo(px - 18 + sway, py - 26);
      ctx.lineTo(px + sway, py - 58);
      ctx.lineTo(px + 18 + sway, py - 26);
      ctx.closePath();
      ctx.fill();
      if (n.hp < n.maxHp) drawHpPips(ctx, px, py - 66, n.hp, n.maxHp);
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#7d838c';
      ctx.beginPath();
      ctx.moveTo(px - 22, py + 8);
      ctx.lineTo(px - 12, py - 18);
      ctx.lineTo(px + 8, py - 22);
      ctx.lineTo(px + 22, py + 2);
      ctx.lineTo(px + 12, py + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a8adb5';
      ctx.beginPath();
      ctx.moveTo(px - 10, py - 14);
      ctx.lineTo(px + 6, py - 18);
      ctx.lineTo(px + 12, py - 6);
      ctx.lineTo(px - 4, py - 4);
      ctx.closePath();
      ctx.fill();
      if (n.hp < n.maxHp) drawHpPips(ctx, px, py - 30, n.hp, n.maxHp);
    } else if (n.kind === 'bush') {
      ctx.fillStyle = '#2f6b2f';
      ctx.beginPath();
      ctx.arc(px, py - 6, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a7d38';
      ctx.beginPath();
      ctx.arc(px - 8, py - 12, 12, 0, Math.PI * 2);
      ctx.arc(px + 10, py - 10, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d94f6a';
      for (let i = 0; i < 5; i++) {
        const a = hash2(n.id, i) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(px + Math.cos(a) * 12, py - 6 + Math.sin(a) * 9, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (n.kind === 'spring') {
      ctx.fillStyle = '#2f6b8f';
      ctx.beginPath();
      ctx.ellipse(px, py, 34, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5fb8e8';
      ctx.beginPath();
      ctx.ellipse(px, py - 2, 26, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(px - 10 + Math.sin(t * 2) * 4, py - 6, 2.5, 0, Math.PI * 2);
      ctx.arc(px + 12, py + 2 + Math.cos(t * 1.6) * 2, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'grass') {
      ctx.strokeStyle = '#c9d66b';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(px + i * 7, py + 6);
        ctx.quadraticCurveTo(px + i * 7 + sway, py - 8, px + i * 7 + sway * 2, py - 16);
        ctx.stroke();
      }
    } else if (n.kind === 'fruittree') {
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(px - 4, py - 6, 8, 26);
      ctx.fillStyle = '#3f7d3a';
      ctx.beginPath();
      ctx.arc(px, py - 22, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e9b4a';
      ctx.beginPath();
      ctx.arc(px - 12, py - 30, 14, 0, Math.PI * 2);
      ctx.arc(px + 12, py - 28, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5a5a';
      for (let i = 0; i < 6; i++) {
        const a = hash2(n.id, i) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(px + Math.cos(a) * 15, py - 22 + Math.sin(a) * 12, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (n.hp < n.maxHp) drawHpPips(ctx, px, py - 52, n.hp, n.maxHp);
    } else if (n.kind === 'cave') {
      ctx.fillStyle = '#5a5148';
      ctx.beginPath();
      ctx.ellipse(px, py, 30, 24, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#241f1c';
      ctx.beginPath();
      ctx.ellipse(px, py + 2, 18, 15, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a86a';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(px - 14 + i * 14, py + 14, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (n.hp < n.maxHp) drawHpPips(ctx, px, py - 32, n.hp, n.maxHp);
    } else if (n.kind === 'wreck') {
      ctx.fillStyle = '#7a5230';
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.25);
      ctx.fillRect(-30, -8, 60, 12);
      ctx.fillRect(-24, -22, 8, 16);
      ctx.restore();
      ctx.strokeStyle = '#5d3d20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 26, py - 2);
      ctx.lineTo(px + 26, py - 2);
      ctx.moveTo(px - 6, py - 30);
      ctx.lineTo(px - 6, py + 4);
      ctx.stroke();
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath();
      ctx.moveTo(px - 6, py - 30);
      ctx.lineTo(px + 12, py - 18);
      ctx.lineTo(px - 6, py - 6);
      ctx.closePath();
      ctx.fill();
      if (n.hp < n.maxHp) drawHpPips(ctx, px, py - 38, n.hp, n.maxHp);
    }
  }
}

function drawHpPips(ctx, x, y, hp, maxHp) {
  for (let i = 0; i < maxHp; i++) {
    ctx.fillStyle = i < hp ? '#ffe9a8' : 'rgba(0,0,0,0.45)';
    ctx.fillRect(x - maxHp * 5 + i * 10, y, 8, 4);
  }
}

function drawStructures(ctx, state, cam, t) {
  for (const s of state.structures) {
    const px = s.x - cam.x;
    const py = s.y - cam.y;
    if (px < -120 || px > CFG.VIEW_W + 120 || py < -120 || py > CFG.VIEW_H + 120) continue;
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#6b7280';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(px + Math.cos(a) * 20, py + Math.sin(a) * 12, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      drawFlame(ctx, px, py - 6, 1, t);
    } else if (s.kind === 'shelter') {
      ctx.fillStyle = '#8a6b3f';
      ctx.beginPath();
      ctx.moveTo(px - 34, py + 12);
      ctx.lineTo(px, py - 30);
      ctx.lineTo(px + 34, py + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5d4630';
      ctx.beginPath();
      ctx.moveTo(px - 12, py + 12);
      ctx.lineTo(px, py - 12);
      ctx.lineTo(px + 12, py + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#4a3626';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px - 34, py + 12);
      ctx.lineTo(px, py - 30);
      ctx.lineTo(px + 34, py + 12);
      ctx.stroke();
    } else if (s.kind === 'signal') {
      ctx.fillStyle = '#6b4423';
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(px, py - 4 - i * 7);
        ctx.rotate((i % 2 === 0 ? 0.35 : -0.35) + (hash2(s.x, i) - 0.5) * 0.2);
        ctx.fillRect(-26, -3, 52, 6);
        ctx.restore();
      }
      if (s.lit) {
        drawFlame(ctx, px, py - 34, 1.8, t);
        // Smoke column.
        for (let i = 0; i < 5; i++) {
          const age = ((t * 0.5 + i * 0.2) % 1);
          ctx.fillStyle = `rgba(200,200,200,${0.35 * (1 - age)})`;
          ctx.beginPath();
          ctx.arc(px + Math.sin(t + i * 2) * 10 * age, py - 70 - age * 90, 6 + age * 14, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.save();
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('UNLIT — press E nearby', px, py - 52);
        ctx.restore();
      }
    }
  }
}

function drawFlame(ctx, x, y, scale, t) {
  const flick = 1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23) * 0.06;
  const h = 30 * scale * flick;
  ctx.fillStyle = '#ff7b2f';
  ctx.beginPath();
  ctx.moveTo(x - 12 * scale, y);
  ctx.quadraticCurveTo(x - 14 * scale, y - h * 0.7, x, y - h);
  ctx.quadraticCurveTo(x + 14 * scale, y - h * 0.7, x + 12 * scale, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(x - 7 * scale, y);
  ctx.quadraticCurveTo(x - 8 * scale, y - h * 0.5, x, y - h * 0.72);
  ctx.quadraticCurveTo(x + 8 * scale, y - h * 0.5, x + 7 * scale, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(x - 3.5 * scale, y);
  ctx.quadraticCurveTo(x - 4 * scale, y - h * 0.3, x, y - h * 0.45);
  ctx.quadraticCurveTo(x + 4 * scale, y - h * 0.3, x + 3.5 * scale, y);
  ctx.closePath();
  ctx.fill();
}

function drawEnemies(ctx, state, cam, t) {
  for (const w of state.enemies) {
    const px = w.x - cam.x;
    const py = w.y - cam.y;
    if (px < -60 || px > CFG.VIEW_W + 60 || py < -60 || py > CFG.VIEW_H + 60) continue;
    const bob = Math.sin(w.step) * 2;
    const lunge = w.bite > 0 ? 6 : 0;
    ctx.save();
    ctx.translate(px + w.facing * lunge, py + bob);
    ctx.scale(w.facing, 1);
    // Tail.
    ctx.strokeStyle = '#3a3430';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-18, -4);
    ctx.quadraticCurveTo(-30, -10, -28, 2);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#4a4440';
    ctx.beginPath();
    ctx.ellipse(0, -6, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head + ears.
    ctx.fillStyle = '#3f3a36';
    ctx.beginPath();
    ctx.arc(16, -12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -20);
    ctx.lineTo(13, -30);
    ctx.lineTo(17, -21);
    ctx.closePath();
    ctx.fill();
    // Snout.
    ctx.fillStyle = '#2e2a27';
    ctx.beginPath();
    ctx.ellipse(26, -10, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes glow at night.
    ctx.fillStyle = phaseOf(state) === 'night' || phaseOf(state) === 'dusk' ? '#ffd24f' : '#e8e2d4';
    ctx.beginPath();
    ctx.arc(18, -14, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#3a3430';
    ctx.lineWidth = 4;
    const lp = Math.sin(w.step) * 5;
    ctx.beginPath();
    ctx.moveTo(-12, 2); ctx.lineTo(-12 + lp, 12);
    ctx.moveTo(10, 2); ctx.lineTo(10 - lp, 12);
    ctx.stroke();
    ctx.restore();
    // HP pips when hurt.
    if (w.hp < 3) drawHpPips(ctx, px, py - 40, w.hp, 3);
  }
}

function drawPlayer(ctx, state, cam, t) {
  const p = state.player;
  const px = p.x - cam.x;
  const py = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.steps) * 2 : Math.sin(t * 2) * 0.8;
  // A soft ring at the feet so the eye finds the survivor at a glance.
  ctx.strokeStyle = 'rgba(255,233,168,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, py + 14, 20, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(px, py + 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.scale(p.facing, 1);
  // Cloak.
  ctx.fillStyle = '#c96f2e';
  ctx.beginPath();
  ctx.moveTo(-12, 12);
  ctx.quadraticCurveTo(-14, -8, 0, -14);
  ctx.quadraticCurveTo(14, -8, 12, 12);
  ctx.closePath();
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#a8541f';
  ctx.beginPath();
  ctx.arc(0, -12, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(4, -11, 6, 0, Math.PI * 2);
  ctx.fill();
  // Spear over the shoulder.
  if (p.tools.spear) {
    ctx.strokeStyle = '#8a6b3f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.lineTo(14, -26);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.moveTo(14, -26);
    ctx.lineTo(20, -32);
    ctx.lineTo(16, -22);
    ctx.closePath();
    ctx.fill();
  }
  // Swing arc.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 44, -0.6, 0.9);
    ctx.stroke();
  }
  ctx.restore();
  // Gather progress ring.
  if (p.gather) {
    const target = state.nodes.find((n) => n.id === p.gather.nodeId);
    if (target) {
      const gx = target.x - cam.x;
      const gy = target.y - cam.y - 30;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath();
      ctx.arc(gx, gy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, 12, -Math.PI / 2, -Math.PI / 2 + p.gather.progress * Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx, state, cam) {
  for (const pt of state.particles) {
    const px = pt.x - cam.x;
    const py = pt.y - cam.y;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    if (pt.kind === 'flame') {
      ctx.beginPath();
      ctx.arc(px, py, pt.size * (pt.life / pt.maxLife), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(px - pt.size / 2, py - pt.size / 2, pt.size, pt.size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state, cam) {
  ctx.save();
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const px = f.x - cam.x;
    const py = f.y - cam.y - (1.4 - f.life) * 30;
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, px, py);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawLighting(ctx, state, cam, t) {
  const dark = darkness(state);
  if (dark <= 0.01) return;
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = CFG.VIEW_W;
    lightCanvas.height = CFG.VIEW_H;
  }
  const lc = lightCanvas.getContext('2d');
  lc.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  lc.fillStyle = `rgba(6, 10, 28, ${dark * 0.82})`;
  lc.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  lc.globalCompositeOperation = 'destination-out';
  const holes = [];
  holes.push({ x: state.player.x - cam.x, y: state.player.y - cam.y, r: state.player.upgrades.bigTorch ? CFG.BIG_TORCH_LIGHT : (state.player.tools.torch ? CFG.TORCH_LIGHT : CFG.PLAYER_LIGHT) });
  for (const s of state.structures) {
    if (s.kind === 'campfire') holes.push({ x: s.x - cam.x, y: s.y - cam.y, r: 210 });
    if (s.kind === 'signal' && s.lit) holes.push({ x: s.x - cam.x, y: s.y - cam.y, r: 260 });
  }
  for (const h of holes) {
    const g = lc.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g;
    lc.beginPath();
    lc.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    lc.fill();
  }
  lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  // Warm glow around fires, drawn additively over the dark.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of state.structures) {
    if ((s.kind === 'campfire') || (s.kind === 'signal' && s.lit)) {
      const px = s.x - cam.x;
      const py = s.y - cam.y;
      const r = s.kind === 'signal' ? 150 : 110;
      const flick = 0.16 + Math.sin(t * 9 + s.x) * 0.03;
      const g = ctx.createRadialGradient(px, py, 4, px, py, r);
      g.addColorStop(0, `rgba(255,140,40,${flick})`);
      g.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawRain(ctx, state, cam) {
  const storm = !!state.storm;
  if (rainDrops.length === 0) {
    for (let i = 0; i < 90; i++) {
      rainDrops.push({ x: Math.random() * CFG.VIEW_W, y: Math.random() * CFG.VIEW_H, s: 420 + Math.random() * 220 });
    }
  }
  if (storm && rainDrops.length < 170) {
    for (let i = rainDrops.length; i < 170; i++) {
      rainDrops.push({ x: Math.random() * CFG.VIEW_W, y: Math.random() * CFG.VIEW_H, s: 560 + Math.random() * 280 });
    }
  }
  if (!storm && rainDrops.length > 90) rainDrops.length = 90;
  ctx.save();
  ctx.strokeStyle = storm ? 'rgba(180,210,240,0.6)' : 'rgba(180,210,240,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const d of rainDrops) {
    const len = storm ? 22 : 14;
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - 6, d.y + len);
  }
  ctx.stroke();
  ctx.restore();
}

export function updateRain(state, dt) {
  const speed = state.storm ? 1.4 : 1;
  for (const d of rainDrops) {
    d.y += d.s * speed * dt;
    d.x -= 60 * speed * dt;
    if (d.y > CFG.VIEW_H + 20) {
      d.y = -20;
      d.x = Math.random() * (CFG.VIEW_W + 100);
    }
  }
}

// ---- Screens ----

export function drawScreen(ctx, state, screen, best) {
  const W = CFG.VIEW_W;
  const H = CFG.VIEW_H;
  ctx.save();
  if (screen === 'title') {
    ctx.fillStyle = 'rgba(8, 14, 24, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('A SURVIVAL GAME  ·  GATHER · CRAFT · ENDURE THE NIGHT', W / 2, 150);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 72px Georgia, serif';
    ctx.fillText('EMBERFALL ISLE', W / 2, 235);
    ctx.fillStyle = '#e8e2d4';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('Shipwrecked. Alone. The wolves come out when the sun goes down.', W / 2, 275);
    ctx.fillText('Build a fire, raise a shelter, light the signal — and go home.', W / 2, 302);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8ff';
    const lines = [
      'WASD / arrows — move      E — gather (hold) / light signal      Q — eat berries      B — eat meat      T — drink',
      '1 campfire · 2 shelter · 3 axe · 4 spear · 5 signal fire · 6 torch      Space — spear thrust      P — pause      M — mute',
    ];
    ctx.fillText(lines[0], W / 2, 360);
    ctx.fillText(lines[1], W / 2, 384);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText('Press SPACE to play the campaign', W / 2, 448);
    ctx.fillStyle = '#9fe8ff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('or press F for Sandbox — free play, no wolves, no dying', W / 2, 478);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = '15px system-ui, sans-serif';
    const seedText = state.pendingSeed !== '' ? state.pendingSeed : String(state.seed);
    ctx.fillText(`Seed ${seedText} — type digits to change it, R for random · L loadout: ${state.loadoutIdx === 0 ? 'Hunter' : state.loadoutIdx === 1 ? 'Homesteader' : 'Signaller'}`, W / 2, 512);
    if (best > 0) {
      ctx.fillStyle = '#8fe388';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`Best so far: ${best} day${best === 1 ? '' : 's'} survived`, W / 2, 542);
    }
    if (state.bestHonours > 0) {
      ctx.fillStyle = '#ffc978';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`Honours earned before: ${state.bestHonours} of 8`, W / 2, best > 0 ? 566 : 542);
    }
    ctx.fillStyle = '#9fb3c8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('16 jobs · shop · fishing · cooking · traps · rabbits · storms — the same seed grows the same island', W / 2, 606);
  } else if (screen === 'paused') {
    ctx.fillStyle = 'rgba(8, 12, 20, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.fillText('PAUSED', W / 2, H / 2 - 10);
    ctx.fillStyle = '#e8e2d4';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P or Space to keep surviving', W / 2, H / 2 + 30);
  } else if (screen === 'over') {
    ctx.fillStyle = 'rgba(20, 6, 8, 0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8a7a';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText('THE ISLAND KEEPS YOU', W / 2, 190);
    const p = state.player;
    ctx.fillStyle = '#e8e2d4';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`You ${state.overCause || 'did not survive'} on day ${state.day}.`, W / 2, 232);
    ctx.fillStyle = '#ffc978';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`Health ${Math.round(p.health)} · Hunger ${Math.round(p.hunger)} · Thirst ${Math.round(p.thirst)} · Warmth ${Math.round(p.warmth)}`, W / 2, 264);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText(`Jobs finished: ${totalStars(state)} of ${JOBS.length * 3} stars  ·  Best: ${Math.max(best, state.day)} day${Math.max(best, state.day) === 1 ? '' : 's'}`, W / 2, 296);
    // Failure board: the last three things that happened.
    const events = lastEvents(state, 3);
    ctx.fillStyle = '#9fb3c8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('— WHAT HAPPENED —', W / 2, 336);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#e8e2d4';
    if (events.length === 0) {
      ctx.fillText('The island gives no answers this time.', W / 2, 362);
    } else {
      events.forEach((ev, i) => {
        ctx.fillText(`${ev.clock} — ${ev.text}`, W / 2, 362 + i * 24);
      });
    }
    const earned = honoursEarned(state);
    if (earned.length > 0) {
      ctx.fillStyle = '#ffc978';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(`Honours this run: ${earned.map((h) => h.name).join(' · ')}`, W / 2, 362 + events.length * 24 + 28);
    }
    ctx.fillStyle = '#cfe8ff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press SPACE to wash ashore again — same island, new luck', W / 2, 560);
  } else if (screen === 'win') {
    ctx.fillStyle = 'rgba(10, 22, 14, 0.66)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fe388';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText('RESCUED!', W / 2, 220);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '21px system-ui, sans-serif';
    ctx.fillText('The signal fire caught the passing ship. You are going home.', W / 2, 268);
    ctx.fillStyle = '#e8e2d4';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Finished on day ${state.day} with ${totalStars(state)} of ${JOBS.length * 3} stars.`, W / 2, 306);
    const earned = honoursEarned(state);
    if (earned.length > 0) {
      ctx.fillStyle = '#ffc978';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText('— HONOURS —', W / 2, 348);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = '#e8e2d4';
      const line = earned.map((h) => `${h.name} (${h.desc})`).join('  ·  ');
      ctx.fillText(line.length > 110 ? line.slice(0, 110) + '…' : line, W / 2, 376);
    }
    ctx.fillStyle = '#9fe8ff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press SPACE to play again — or F for Sandbox', W / 2, 440);
  }
  ctx.restore();
}
