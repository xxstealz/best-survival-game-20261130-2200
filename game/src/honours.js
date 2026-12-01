// Honours: the plates on the wall. Each is a feat worth remembering, and
// the win screen shows the ones this run earned.
import { JOBS } from './config.js';
import { totalStars } from './jobs.js';
import { addLog } from './world.js';
import { addEvent } from './events.js';

export const HONOURS = [
  {
    id: 'flame', name: 'First Flame',
    desc: 'Build a campfire',
    check: (s) => !!s.jobsDone.flame,
  },
  {
    id: 'wolf-slayer', name: 'Wolf Slayer',
    desc: 'Kill 3 wolves',
    check: (s) => s.totals.wolvesKilled >= 3,
  },
  {
    id: 'angler', name: 'Angler',
    desc: 'Catch 3 fish',
    check: (s) => s.totals.fishCaught >= 3,
  },
  {
    id: 'chef', name: 'Campfire Chef',
    desc: 'Cook 3 meals',
    check: (s) => s.totals.meatCooked >= 3,
  },
  {
    id: 'hoarder', name: 'Hoarder',
    desc: 'Gather 20 salvage',
    check: (s) => s.totals.salvage >= 20,
  },
  {
    id: 'three-nights', name: 'Three Nights',
    desc: 'Survive 3 nights',
    check: (s) => s.totals.nights >= 3,
  },
  {
    id: 'full-stars', name: 'Full Stars',
    desc: 'Every job at 3 stars',
    check: (s) => totalStars(s) >= JOBS.length * 3,
  },
  {
    id: 'master', name: 'Master Survivor',
    desc: 'Finish all 16 jobs',
    check: (s) => JOBS.every((j) => s.jobsDone[j.id]),
  },
];

export function checkHonours(state) {
  for (const h of HONOURS) {
    if (state.honours[h.id]) continue;
    if (h.check(state)) {
      state.honours[h.id] = { day: state.day };
      addLog(state, `Honour earned: ${h.name}!`);
      addEvent(state, `Honour earned: ${h.name}.`);
    }
  }
}

export function honoursEarned(state) {
  return HONOURS.filter((h) => state.honours[h.id]);
}
