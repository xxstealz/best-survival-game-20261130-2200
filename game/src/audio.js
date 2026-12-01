// Sound, synthesized: no audio files, just WebAudio oscillators. The context
// is created on the first user gesture, so autoplay rules never block it.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = 0;
  let musicOn = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, low) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 1200;
    const gain = c.createGain();
    gain.gain.value = vol || 0.1;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    note(freq, dur, type, vol) { tone(freq, dur, type, vol); },
    chop() { noise(0.09, 0.16, 900); tone(140, 0.08, 'triangle', 0.1, 70); },
    pickup() { tone(660, 0.09, 'sine', 0.1, 880); },
    craft() { tone(392, 0.12, 'triangle', 0.12); setTimeout(() => tone(523, 0.14, 'triangle', 0.12), 90); },
    error() { tone(160, 0.16, 'square', 0.06, 110); },
    hurt() { noise(0.2, 0.2, 500); tone(220, 0.25, 'sawtooth', 0.08, 90); },
    eat() { tone(300, 0.1, 'sine', 0.1, 420); },
    cook() { tone(330, 0.15, 'triangle', 0.1, 495); setTimeout(() => tone(495, 0.2, 'triangle', 0.1), 120); },
    splash() { noise(0.25, 0.12, 800); tone(520, 0.12, 'sine', 0.08, 780); },
    coin() { tone(880, 0.1, 'sine', 0.1); setTimeout(() => tone(1175, 0.14, 'sine', 0.1), 80); },
    howl() { tone(520, 0.9, 'sine', 0.05, 760); setTimeout(() => tone(760, 0.7, 'sine', 0.04, 540), 500); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 160)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.1), i * 200)); },
    // A sparse night-time pad: a low drone every few seconds while playing.
    update(dt, night) {
      if (muted || !ctx) return;
      if (!night) return;
      musicTimer -= dt;
      if (musicTimer <= 0) {
        musicTimer = 6 + Math.random() * 4;
        tone(110, 2.4, 'sine', 0.03, 98);
        if (Math.random() < 0.4) setTimeout(() => tone(165, 2.0, 'sine', 0.02), 800);
      }
    },
  };
}
