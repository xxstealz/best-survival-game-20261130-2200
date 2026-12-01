// Keyboard + mouse: movement keys, held actions, one-shot action keys, and
// click-to-gather. One-shot keys are consumed by the loop via takeActions().
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_EAT = 4;
export const ACTION_DRINK = 8;
export const ACTION_EAT_MEAT = 16;
export const ACTION_ATTACK = 32;
export const ACTION_MUTE = 64;
export const ACTION_SANDBOX = 128;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  // Digits are edge-triggered (a quick tap must survive until the next
  // frame), so they queue up instead of living in the held-keys set.
  const digitQueue = [];
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let clicked = null;

  const KEY_ACTIONS = {
    ' ': ACTION_CONFIRM, Enter: ACTION_CONFIRM,
    p: ACTION_PAUSE, Escape: ACTION_PAUSE,
    q: ACTION_EAT, t: ACTION_DRINK, b: ACTION_EAT_MEAT,
    m: ACTION_MUTE, f: ACTION_SANDBOX,
  };

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (!e.repeat) {
      const a = KEY_ACTIONS[e.key] ?? KEY_ACTIONS[k];
      if (a) actions |= a;
      if (k >= '1' && k <= '6') digitQueue.push(k);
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
    mouse() { return { x: mouseX, y: mouseY }; },
    pressedDigit() {
      return digitQueue.shift() ?? null;
    },
  };
}
