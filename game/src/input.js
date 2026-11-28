// Keyboard, mouse and touch input. One job: turn presses and taps into the
// actions the loop reads each frame, and remember which keys are held down.
//
// Actions are bit flags so one frame can carry several at once.
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_DASH = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;
export const ACTION_RESTART = 64;

const KEY_ACTIONS = {
  Space: ACTION_JUMP | ACTION_CONFIRM,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  ArrowDown: ACTION_SLIDE,
  KeyS: ACTION_SLIDE,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
  KeyX: ACTION_DASH,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let pointerDownAt = 0;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (action === undefined) return;
    event.preventDefault();
    if (!event.repeat) press(action);
    held.add(event.code);
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    event.preventDefault();
    pointerDownAt = performance.now();
    // A tap is a jump (and a confirm on menus); the loop decides what it means.
    press(ACTION_JUMP | ACTION_CONFIRM);
  }

  function onPointerUp(event) {
    event.preventDefault();
    // A long press is a slide: hold to duck under the swinging knives.
    if (performance.now() - pointerDownAt > 260) press(ACTION_SLIDE);
  }

  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);

  return {
    // Held-down movement: left/right are not used (the turkey runs on its own),
    // but sliding is held, so the loop asks every frame.
    sliding() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
    // Actions pressed since the last read, then cleared.
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
    },
  };
}
