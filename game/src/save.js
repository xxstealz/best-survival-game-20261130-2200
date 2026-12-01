// Persistence: best days, best honours and the chosen loadout live in
// localStorage so a returning survivor keeps their record. Every read is
// guarded — storage can be off, and the game must never crash over it.

const BEST_KEY = 'emberfall-best-days';
const HONOURS_KEY = 'emberfall-best-honours';
const LOADOUT_KEY = 'emberfall-loadout';

function readInt(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function writeInt(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off: the record then lasts this visit only.
  }
}

export function readBest() {
  return readInt(BEST_KEY);
}

export function saveBest(value) {
  writeInt(BEST_KEY, value);
}

export function readBestHonours() {
  return readInt(HONOURS_KEY);
}

export function saveBestHonours(value) {
  writeInt(HONOURS_KEY, value);
}

export function readLoadout() {
  return readInt(LOADOUT_KEY);
}

export function saveLoadout(index) {
  writeInt(LOADOUT_KEY, index);
}
