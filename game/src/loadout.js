// Saved builds: a loadout is a plan for the first hour — the tools and
// structures to raise, in order. Press L to build what you can afford
// from the loadout; on the title screen, L cycles the chosen loadout.
import { recipeById, craft } from './craft.js';
import { addLog } from './world.js';
import { addEvent } from './events.js';

export const LOADOUTS = [
  { id: 'hunter', name: 'Hunter', items: ['spear', 'torch', 'axe'] },
  { id: 'homestead', name: 'Homesteader', items: ['campfire', 'shelter', 'axe'] },
  { id: 'signaller', name: 'Signaller', items: ['campfire', 'signal', 'torch'] },
];

export function loadoutName(state) {
  return LOADOUTS[state.loadoutIdx % LOADOUTS.length].name;
}

export function cycleLoadoutIndex(index) {
  return (index + 1) % LOADOUTS.length;
}

export function applyLoadout(state) {
  const loadout = LOADOUTS[state.loadoutIdx % LOADOUTS.length];
  let made = 0;
  let blocked = null;
  for (const id of loadout.items) {
    const recipe = recipeById(id);
    if (!recipe) continue;
    const msg = craft(state, recipe);
    if (msg) {
      if (!blocked) blocked = msg;
    } else {
      made += 1;
    }
  }
  if (made > 0) {
    addLog(state, `Loadout ${loadout.name}: built ${made}.`);
    addEvent(state, `Loadout ${loadout.name}: built ${made} item${made === 1 ? '' : 's'}.`);
  } else if (blocked) {
    addLog(state, `Loadout ${loadout.name}: ${blocked}`);
  }
  return made;
}
