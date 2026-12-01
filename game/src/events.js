// The event log: a short, timestamped diary of the run. The game-over
// screen reads the last few entries back as the "failure board", so a
// death is always explained by what happened just before it.
import { clockText } from './daynight.js';

export function addEvent(state, text) {
  state.events.push({ clock: clockText(state), text });
  if (state.events.length > 24) state.events.shift();
}

export function lastEvents(state, count) {
  return state.events.slice(-count);
}
