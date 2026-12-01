// Weather: clear and rain trade places every 45-90 s, and some rain is a
// storm — heavier, colder, and hard on the fireless. Standing under a
// shelter roof in the rain counts toward the Rain Shelter job.
import { CFG } from './config.js';
import { addLog, nearestStructure } from './world.js';
import { addEvent } from './events.js';
import { updateRain } from './render.js';

export function updateWeather(state, dt) {
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weather = state.weather === 'rain' ? 'clear' : 'rain';
    state.weatherTimer = 45 + state.rng.next() * 45;
    if (state.weather === 'rain') {
      state.storm = state.rng.next() < 0.35;
      if (state.storm) {
        addLog(state, 'A storm rolls in — the rain stings cold.');
        addEvent(state, 'A storm rolled in.');
      } else {
        addLog(state, 'Rain sets in — the cold bites harder.');
        addEvent(state, 'Rain set in.');
      }
    } else {
      state.storm = false;
      addLog(state, 'The rain passes. The island steams.');
    }
  }
  if (state.weather === 'rain') {
    updateRain(state, dt);
    const shelter = nearestStructure(state, state.player.x, state.player.y, 'shelter', CFG.SHELTER_WARM_RADIUS);
    if (shelter) state.totals.rainShelterSec += dt;
  }
}
