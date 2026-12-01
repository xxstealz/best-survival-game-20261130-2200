// The day-night clock: what phase it is, how cold it is, and when the
// wolves come out. Time is a fraction of the day; the HUD reads this too.
import { CFG } from './config.js';

export function dayFraction(state) {
  return (state.time % CFG.DAY_SECONDS) / CFG.DAY_SECONDS;
}

export function phaseOf(state) {
  const f = dayFraction(state);
  if (f < 0.6) return 'day';
  if (f < 0.7) return 'dusk';
  if (f < 0.95) return 'night';
  return 'dawn';
}

export function isNight(state) {
  const p = phaseOf(state);
  return p === 'night' || p === 'dusk';
}

// Darkness 0 (noon) to 1 (midnight), for the night overlay.
export function darkness(state) {
  const f = dayFraction(state);
  if (f < 0.55) return 0;
  if (f < 0.7) return (f - 0.55) / 0.15 * 0.55;
  if (f < 0.9) return 0.55 + (f - 0.7) / 0.2 * 0.4;
  if (f < 0.95) return 0.95;
  return 0.95 * (1 - (f - 0.95) / 0.05);
}

// Air temperature in "degrees": warm by day, freezing at night, colder in rain.
export function airTemp(state) {
  const f = dayFraction(state);
  let temp;
  if (f < 0.6) temp = 21 - f * 8;
  else if (f < 0.7) temp = 16 - (f - 0.6) * 100;
  else if (f < 0.95) temp = 6 - (f - 0.7) * 24;
  else temp = 0 + (f - 0.95) * 300;
  if (state.weather === 'rain') temp -= 4;
  return temp;
}

export function clockText(state) {
  const f = dayFraction(state);
  const hour = Math.floor(6 + f * 24) % 24;
  const minute = Math.floor(((6 + f * 24) % 1) * 60);
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function phaseLabel(state) {
  const p = phaseOf(state);
  if (p === 'day') return 'Day';
  if (p === 'dusk') return 'Dusk — get to fire';
  if (p === 'night') return 'Night — wolves hunt';
  return 'Dawn';
}
