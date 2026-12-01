// Jobs: the campaign's objectives. Each job is data in config.js; this file
// only evaluates the job's trigger and hands out stars by the day it was
// finished. Phase 2 adds more jobs by appending rows to JOBS, never by
// editing this.
import { JOBS } from './config.js';
import { addLog } from './world.js';
import { addEvent } from './events.js';

export function jobState(state, job) {
  return state.jobsDone[job.id] || null;
}

export function starsFor(job, day) {
  if (day <= job.starDays[0]) return 3;
  if (day <= job.starDays[1]) return 2;
  return 1;
}

function triggerMet(state, trigger) {
  if (!trigger) return false;
  if (trigger.type === 'structure') {
    return state.structures.some((s) => s.kind === trigger.kind);
  }
  if (trigger.type === 'structureLit') {
    const s = state.structures.find((s) => s.kind === trigger.kind);
    return !!s && !!s.lit;
  }
  if (trigger.type === 'tool') {
    return !!state.player.tools[trigger.id];
  }
  if (trigger.type === 'counter') {
    return (state.totals[trigger.key] || 0) >= trigger.atLeast;
  }
  if (trigger.type === 'signalDay') {
    const s = state.structures.find((s) => s.kind === 'signal');
    return !!s && !!s.lit && state.day <= trigger.maxDay;
  }
  return false;
}

export function checkJobs(state) {
  const done = state.jobsDone;
  for (const job of JOBS) {
    if (done[job.id]) continue;
    if (!triggerMet(state, job.trigger)) continue;
    const stars = starsFor(job, state.day);
    done[job.id] = { day: state.day, stars };
    addLog(state, `Job done: ${job.name} — ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`);
    addEvent(state, `Job done: ${job.name} (${stars}★).`);
  }
}

export function allJobsDone(state) {
  return JOBS.every((j) => state.jobsDone[j.id]);
}

export function totalStars(state) {
  return JOBS.reduce((sum, j) => sum + (state.jobsDone[j.id]?.stars || 0), 0);
}
