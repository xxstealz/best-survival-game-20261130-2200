// Daytime music: a slow pentatonic line that wanders up and down, quiet
// enough to think over. It only plays while the sun is up — the night
// keeps its own low drone (audio.update).
const SCALE = [262, 294, 330, 392, 440, 523];

export function createMusic() {
  let timer = 2;
  let index = 2;
  let direction = 1;
  return {
    update(audio, dt, phase) {
      if (phase !== 'day') return;
      timer -= dt;
      if (timer > 0) return;
      timer = 2.2 + Math.random() * 1.6;
      index += direction * (Math.random() < 0.7 ? 1 : 2);
      if (index >= SCALE.length - 1) { index = SCALE.length - 1; direction = -1; }
      if (index <= 0) { index = 0; direction = 1; }
      audio.note(SCALE[index], 1.6, 'sine', 0.028);
      if (Math.random() < 0.35) {
        const fifth = SCALE[Math.min(SCALE.length - 1, index + 2)];
        audio.note(fifth, 1.2, 'sine', 0.015);
      }
    },
  };
}
