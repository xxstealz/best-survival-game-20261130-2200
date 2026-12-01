// Jobs: the campaign's objectives. Each job is data in config.js; this file
// only checks completion and hands out stars by the day it was finished.
// Phase 2 adds more jobs by appending rows to JOBS, never by editing this.
import { JOBS } from './config.js';
import { addLog } from './world.js';

export function jobState(state, job) {
  return state.jobsDone[job.id] || null;
}

export function starsFor(job, day) {
  if (day <= job.starDays[0]) return 3;
  if (day <= job.starDays[1]) return 2;
  return 1;
}

export function checkJobs(state) {
  const done = state.jobsDone;
  const has = (kind) => state.structures.some((s) => s.kind === kind);
  const complete = (job) => {
    if (done[job.id]) return;
    const stars = starsFor(job, state.day);
    done[job.id] = { day: state.day, stars };
    addLog(state, `Job done: ${job.name} — ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`);
  };
  if (!done.flame && has('campfire')) complete(JOBS[0]);
  if (!done.roof && has('shelter')) complete(JOBS[1]);
  const signal = state.structures.find((s) => s.kind === 'signal');
  if (!done.signal && signal && signal.lit) complete(JOBS[2]);
}

export function allJobsDone(state) {
  return JOBS.every((j) => state.jobsDone[j.id]);
}

export function totalStars(state) {
  return JOBS.reduce((sum, j) => sum + (state.jobsDone[j.id]?.stars || 0), 0);
}
