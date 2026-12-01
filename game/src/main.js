// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens: title,
// play, paused, game over, win. ?seed=N fixes the island; ?shot=... stages
// a scene for a screenshot instead of running the loop.
import { CFG } from './config.js';
const STEP = CFG.STEP;
import { createWorld, resetWorld, addLog, nearestStructure } from './world.js';
import { movePlayer, updateGather, eatBerry, eatMeat, drinkWater, useBandage } from './player.js';
import { applyGatherHit, updateRegrowth } from './gather.js';
import { recipeByKey, craft, lightSignal } from './craft.js';
import { updateStats } from './stats.js';
import { phaseOf } from './daynight.js';
import { updateWolves, spearAttack } from './enemies.js';
import { checkJobs } from './jobs.js';
import { createAudio } from './audio.js';
import {
  ACTION_CONFIRM, ACTION_PAUSE, ACTION_EAT, ACTION_DRINK, ACTION_EAT_MEAT,
  ACTION_ATTACK, ACTION_MUTE, ACTION_SANDBOX, ACTION_COOK, ACTION_SHOP,
  ACTION_TRAP, ACTION_LOADOUT, ACTION_BANDAGE, createInput,
} from './input.js';
import { drawHUD, drawCraftBar } from './ui.js';
import { cameraFor, drawWorld, drawScreen } from './render.js';
import { stageShot } from './shots.js';
import { cookMeat } from './cook.js';
import { updateFishing } from './fish.js';
import { buyShop, drawShop } from './shop.js';
import { placeTrap, updateTraps } from './traps.js';
import { checkHonours, honoursEarned } from './honours.js';
import { applyLoadout, cycleLoadoutIndex } from './loadout.js';
import { updateRabbits } from './creatures.js';
import { updateWeather } from './weather.js';
import { addEvent } from './events.js';
import { spawnAmbient } from './particles.js';
import { createMusic } from './music.js';
import { readBest, saveBest, readBestHonours, saveBestHonours, readLoadout, saveLoadout } from './save.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
canvas.width = CFG.VIEW_W;
canvas.height = CFG.VIEW_H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const state = createWorld(seed);
const audio = createAudio();
const music = createMusic();
let loadoutIdx = readLoadout();
state.loadoutIdx = loadoutIdx;
state.bestHonours = readBestHonours();

function runShot(name) {
  const staged = stageShot(name, state);
  const cam = cameraFor(state);
  let painted = 0;
  function paint() {
    drawWorld(ctx, state, cam);
    if (staged.screen === 'play') {
      drawHUD(ctx, state, 'play');
      drawCraftBar(ctx, state);
    } else {
      drawScreen(ctx, state, staged.screen, staged.best);
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = 'title';
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let prevPhase = 'day';
  let clickNode = null;
  // Debug handle for automated play-tests: read state, never used by the game.
  window.__emberfall = { state, screen: () => screen };

  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  function announce(message) {
    status.textContent = message;
  }

  function startGame(mode) {
    // No typed seed: replay the island already on screen (the ?seed=N
    // island, or the one just played) instead of rolling a new one, so
    // "?seed=N replays the same island" and retry ("same island, new
    // luck") are true. R is the explicit randomiser (it sets pendingSeed).
    const seed = state.pendingSeed !== ''
      ? (Number.parseInt(state.pendingSeed, 10) >>> 0)
      : state.seed;
    resetWorld(state, seed);
    input.clearQueues();
    state.pendingSeed = '';
    state.loadoutIdx = loadoutIdx;
    state.bestHonours = readBestHonours();
    state.mode = mode;
    state.best = best;
    accumulator = 0;
    prevPhase = 'day';
    clickNode = null;
    screen = 'play';
    announce(mode === 'sandbox'
      ? 'Sandbox. Free play — gather, build, no wolves, no dying.'
      : 'Playing. Gather wood and stone, build a campfire before night.');
  }

  function saveHonours() {
    const earned = honoursEarned(state).length;
    if (earned > state.bestHonours) {
      state.bestHonours = earned;
      saveBestHonours(earned);
    }
  }

  function endGame() {
    screen = 'over';
    if (state.day > best) {
      best = state.day;
      saveBest(best);
    }
    checkHonours(state);
    saveHonours();
    audio.lose();
    announce(`You did not survive. ${state.overCause} on day ${state.day}.`);
  }

  function winGame() {
    state.won = true;
    screen = 'win';
    if (state.day > best) {
      best = state.day;
      saveBest(best);
    }
    checkHonours(state);
    saveHonours();
    audio.win();
    announce(`Rescued on day ${state.day}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const typed = input.takeTyped();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      addLog(state, muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === 'title') {
      // Seed picker: digits build a seed, R randomises, L cycles loadout.
      for (const k of typed) {
        if (k >= '0' && k <= '9' && state.pendingSeed.length < 9) {
          state.pendingSeed += k;
        } else if (k === 'backspace') {
          state.pendingSeed = state.pendingSeed.slice(0, -1);
        } else if (k === 'r') {
          state.pendingSeed = String(Math.floor(Math.random() * 1000000000));
        } else if (k === 'l') {
          loadoutIdx = cycleLoadoutIndex(loadoutIdx);
          state.loadoutIdx = loadoutIdx;
          saveLoadout(loadoutIdx);
        }
      }
      if (actions & ACTION_CONFIRM) startGame('campaign');
      else if (actions & ACTION_SANDBOX) startGame('sandbox');
      return;
    }
    if (screen === 'over' || screen === 'win') {
      if (actions & ACTION_CONFIRM) startGame('campaign');
      else if (actions & ACTION_SANDBOX) startGame('sandbox');
      return;
    }
    if (screen === 'paused') {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = 'play';
        announce('Playing.');
      }
      return;
    }
    // screen === 'play'
    if (actions & ACTION_PAUSE) {
      if (state.shopOpen) {
        state.shopOpen = false;
        announce('Shop closed.');
      } else {
        screen = 'paused';
        announce('Paused.');
      }
      return;
    }
    if (actions & ACTION_SHOP) {
      state.shopOpen = !state.shopOpen;
      announce(state.shopOpen ? 'Campfire shop — 1-4 to buy, H to close.' : 'Shop closed.');
      return;
    }
    if (state.shopOpen) {
      const digit = input.pressedDigit();
      if (digit) {
        const msg = buyShop(state, digit);
        if (msg) {
          addLog(state, msg);
          audio.error();
        } else {
          audio.coin();
        }
      }
      return;
    }
    if (actions & ACTION_COOK) {
      const msg = cookMeat(state);
      if (msg) {
        addLog(state, msg);
        audio.error();
      } else {
        audio.cook();
        checkJobs(state);
      }
    }
    if (actions & ACTION_TRAP) {
      const msg = placeTrap(state);
      if (msg) {
        addLog(state, msg);
        audio.error();
      } else {
        audio.craft();
      }
    }
    if (actions & ACTION_LOADOUT) {
      const made = applyLoadout(state);
      if (made > 0) audio.craft();
      else audio.error();
      checkJobs(state);
    }
    if (actions & ACTION_BANDAGE) {
      const msg = useBandage(state);
      if (msg) {
        addLog(state, msg);
        audio.error();
      } else {
        audio.eat();
        addLog(state, 'Bandage on — +40 health.');
      }
    }
    if (actions & ACTION_EAT) {
      const msg = eatBerry(state);
      if (msg) addLog(state, msg);
      else audio.eat();
    }
    if (actions & ACTION_EAT_MEAT) {
      const msg = eatMeat(state);
      if (msg) addLog(state, msg);
      else audio.eat();
    }
    if (actions & ACTION_DRINK) {
      const msg = drinkWater(state);
      if (msg) addLog(state, msg);
      else audio.eat();
    }
    if (actions & (ACTION_CONFIRM | ACTION_ATTACK)) {
      if (spearAttack(state)) audio.hurt();
    }
    const digit = input.pressedDigit();
    if (digit) {
      const recipe = recipeByKey(digit);
      if (recipe) {
        const msg = craft(state, recipe);
        if (msg) {
          addLog(state, msg);
          audio.error();
        } else {
          audio.craft();
          checkJobs(state);
        }
      }
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click || screen !== 'play') return;
    const cam = cameraFor(state);
    const wx = click.x + cam.x;
    const wy = click.y + cam.y;
    let nearest = null;
    let nearestD = 70 * 70;
    for (const n of state.nodes) {
      if (n.hp <= 0) continue;
      const dx = n.x - wx;
      const dy = n.y - wy;
      const d = dx * dx + dy * dy;
      if (d < nearestD) { nearestD = d; nearest = n; }
    }
    clickNode = nearest;
  }

  function step() {
    if (screen !== 'play') return;
    const p = state.player;
    const dir = input.direction();
    movePlayer(state, STEP, dir.x, dir.y);
    handleClick();

    // Day rollover and nightfall.
    const day = Math.floor(state.time / CFG.DAY_SECONDS) + 1;
    if (day !== state.day) {
      state.day = day;
      updateRegrowth(state, day);
      addLog(state, `Day ${day} dawns.`);
      addEvent(state, `Day ${day} dawned.`);
    }
    const phase = phaseOf(state);
    if (phase === 'night' && prevPhase !== 'night') {
      state.nightCount += 1;
      state.wolvesSpawnedTonight = 0;
      addLog(state, 'Night falls. The wolves are coming.');
      addEvent(state, `Night ${state.nightCount} fell.`);
      audio.howl();
    }
    if (phase === 'dawn' && prevPhase === 'night') {
      state.totals.nights += 1;
      addLog(state, `You survived night ${state.totals.nights}.`);
      addEvent(state, `Survived night ${state.totals.nights}.`);
    }
    prevPhase = phase;

    // Weather: clear and rain trade places; storms are colder.
    updateWeather(state, STEP);

    // Gathering: the signal fire takes the E key first when you stand by it.
    const signal = nearestStructure(state, p.x, p.y, 'signal', 130);
    const holding = input.holdingGather();
    if (signal && !signal.lit && holding) {
      const lit = lightSignal(state);
      if (lit === 'lit') {
        audio.win();
        checkJobs(state);
        winGame();
        return;
      } else if (lit) {
        addLog(state, lit);
        audio.error();
      }
    } else {
      if (clickNode && (clickNode.hp <= 0 || Math.hypot(clickNode.x - p.x, clickNode.y - p.y) > 130)) clickNode = null;
      const hit = updateGather(state, STEP, holding, clickNode);
      if (hit) {
        applyGatherHit(state, hit);
        state.tut.gathered = true;
        audio.chop();
        if (hit.kind === 'spring') audio.pickup();
      }
    }

    updateStats(state, STEP);
    updateTraps(state);
    updateWolves(state, STEP);
    updateRabbits(state, STEP);
    updateFishing(state, STEP, input.holdingFish());
    checkJobs(state);
    checkHonours(state);
    spawnAmbient(state, STEP);
    audio.update(STEP, phase === 'night');
    music.update(audio, STEP, phase);

    // Particles and floaters.
    for (const pt of state.particles) {
      pt.life -= STEP;
      pt.x += pt.vx * STEP;
      pt.y += pt.vy * STEP;
      if (pt.kind === 'chip') pt.vy += 320 * STEP;
      if (pt.kind === 'flame') pt.vy -= 30 * STEP;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const f of state.floaters) f.life -= STEP;
    state.floaters = state.floaters.filter((f) => f.life > 0);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - STEP * 1.5);

    state.time += STEP;
    if (state.over) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    handleActions();
    if (screen === 'play') {
      while (accumulator >= STEP && screen === 'play') {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      // The title screen shows the island idling behind it.
      if (screen === 'title') state.time += dt;
    }
    const cam = cameraFor(state);
    drawWorld(ctx, state, cam);
    if (screen === 'play' || screen === 'paused') {
      drawHUD(ctx, state, screen);
      drawCraftBar(ctx, state);
      if (state.shopOpen) drawShop(ctx, state);
    }
    if (screen !== 'play') drawScreen(ctx, state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    }
  });

  announce('Emberfall Isle. Press Space to play, or F for Sandbox.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
