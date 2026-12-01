// Ambient life: leaves drift down through the daylight, embers rise off
// every lit campfire. Pure atmosphere — no gameplay, just the island
// breathing. Spawned in world space near the player, moved by the loop.
export function spawnAmbient(state, dt) {
  const p = state.player;
  if (state.weather === 'clear' && state.rng.next() < dt * 1.6) {
    state.particles.push({
      x: p.x + (state.rng.next() - 0.5) * 1100,
      y: p.y - 380 - state.rng.next() * 60,
      vx: (state.rng.next() - 0.5) * 24, vy: 22 + state.rng.next() * 18,
      life: 5, maxLife: 5,
      color: state.rng.next() < 0.5 ? '#8fae4e' : '#e8d44f',
      size: 3 + state.rng.next() * 2, kind: 'leaf',
    });
  }
  for (const s of state.structures) {
    if (s.kind !== 'campfire' && !(s.kind === 'signal' && s.lit)) continue;
    if (state.rng.next() < dt * 6) {
      state.particles.push({
        x: s.x + (state.rng.next() - 0.5) * 24, y: s.y - 8,
        vx: (state.rng.next() - 0.5) * 12, vy: -30 - state.rng.next() * 30,
        life: 0.9 + state.rng.next() * 0.5, maxLife: 1.4,
        color: ['#ffb347', '#ff7b2f', '#ffe9a8'][Math.floor(state.rng.next() * 3)],
        size: 2 + state.rng.next() * 2, kind: 'flame',
      });
    }
  }
}
