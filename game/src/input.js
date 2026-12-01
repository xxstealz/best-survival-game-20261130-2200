// Keyboard + mouse: movement keys, held actions, one-shot action keys, and
// click-to-gather. One-shot keys are consumed by the loop via takeActions().
// Typed keys (letters, digits, backspace) queue separately for the title
// screen's seed picker — the loop drains them with takeTyped().
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_EAT = 4;
export const ACTION_DRINK = 8;
export const ACTION_EAT_MEAT = 16;
export const ACTION_ATTACK = 32;
export const ACTION_MUTE = 64;
export const ACTION_SANDBOX = 128;
export const ACTION_COOK = 256;
export const ACTION_SHOP = 512;
export const ACTION_TRAP = 1024;
export const ACTION_LOADOUT = 2048;
export const ACTION_BANDAGE = 4096;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  // Digits are edge-triggered (a quick tap must survive until the next
  // frame), so they queue up instead of living in the held-keys set.
  const digitQueue = [];
  const typedQueue = [];
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let clicked = null;

  const KEY_ACTIONS = {
    ' ': ACTION_CONFIRM, Enter: ACTION_CONFIRM,
    p: ACTION_PAUSE, Escape: ACTION_PAUSE,
    q: ACTION_EAT, t: ACTION_DRINK, b: ACTION_EAT_MEAT,
    m: ACTION_MUTE, f: ACTION_SANDBOX,
    c: ACTION_COOK, h: ACTION_SHOP, v: ACTION_TRAP,
    l: ACTION_LOADOUT, n: ACTION_BANDAGE,
  };

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (!e.repeat) {
      const a = KEY_ACTIONS[e.key] ?? KEY_ACTIONS[k];
      if (a) actions |= a;
      if (k >= '0' && k <= '9') {
        if (digitQueue.length < 8) digitQueue.push(k);
        typedQueue.push(k);
      } else if (k === 'backspace') {
        typedQueue.push('backspace');
      } else if (k.length === 1 && k >= 'a' && k <= 'z') {
        typedQueue.push(k);
      }
      keys.add(k);
      keys.add(e.key);
    }
  }
  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
    keys.delete(e.key);
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  }
  function onMouseDown(e) {
    onMouseMove(e);
    mouseDown = true;
    clicked = { x: mouseX, y: mouseY };
  }
  function onMouseUp() { mouseDown = false; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      return { x, y };
    },
    holdingGather() {
      return keys.has('e') || mouseDown;
    },
    holdingFish() {
      return keys.has('g');
    },
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    takeClick() {
      const c = clicked;
      clicked = null;
      return c;
    },
    takeTyped() {
      const t = typedQueue.splice(0, typedQueue.length);
      return t;
    },
    // Starting a run drains both queues: seed-picker digits typed on the
    // title screen must never fire a craft on the first frame of play.
    clearQueues() {
      digitQueue.length = 0;
      typedQueue.length = 0;
    },
    mouse() { return { x: mouseX, y: mouseY }; },
    pressedDigit() {
      return digitQueue.shift() ?? null;
    },
  };
}
