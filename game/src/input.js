// Keyboard and mouse: the pilot's hands. Arrows or WASD fly, Shift/Ctrl
// (or W/S) work the throttle, Space brakes, P pauses, M mutes, Enter or a
// click starts and restarts. The mouse steers too: hold and drag, or move
// with the pointer locked by clicking the canvas.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

export function createInput(canvas) {
  const keys = new Set();
  const actions = [];
  const mouse = { x: 0, y: 0, active: false, down: false, wheel: 0 };
  let throttleTarget = 0.55;

  function keyOf(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const key = keyOf(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(key);
    if (key === 'Enter' || key === ' ') actions.push(ACTION_CONFIRM);
    if (key === 'p' || key === 'Escape') actions.push(ACTION_PAUSE);
    if (key === 'm') actions.push(ACTION_MUTE);
    if (key === 'r') actions.push(ACTION_RESTART);
  }

  function onKeyUp(event) {
    keys.delete(keyOf(event));
  }

  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) / rect.width - 0.5;
    mouse.y = (event.clientY - rect.top) / rect.height - 0.5;
    mouse.active = true;
  }

  function onMouseDown(event) {
    mouse.down = true;
    onMouseMove(event);
    actions.push(ACTION_CONFIRM);
  }

  function onMouseUp() {
    mouse.down = false;
  }

  function onWheel(event) {
    event.preventDefault();
    mouse.wheel += event.deltaY < 0 ? 0.08 : -0.08;
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContextMenu);

  // The flight controls, read fresh every frame: -1..1 sticks, 0..1 throttle.
  function read() {
    const pitchKeys = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
    const rollKeys = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    // Mouse steering: pointer offset from centre banks and pitches, gentle.
    let pitchMouse = 0;
    let rollMouse = 0;
    if (mouse.down && mouse.active) {
      pitchMouse = -mouse.y * 1.6;
      rollMouse = mouse.x * 1.6;
    }
    const elevator = Math.max(-1, Math.min(1, pitchKeys + pitchMouse));
    const aileron = Math.max(-1, Math.min(1, rollKeys + rollMouse));
    // Throttle: W/S nudge it, Shift/Ctrl hold it, the wheel steps it.
    if (keys.has('w')) throttleTarget += 0.012;
    if (keys.has('s')) throttleTarget -= 0.012;
    if (keys.has('Shift')) throttleTarget += 0.02;
    if (keys.has('Control')) throttleTarget -= 0.02;
    if (mouse.wheel !== 0) {
      throttleTarget += mouse.wheel;
      mouse.wheel = 0;
    }
    throttleTarget = Math.max(0, Math.min(1, throttleTarget));
    const brake = keys.has(' ') || keys.has('b');
    return { elevator, aileron, throttleTarget, brake };
  }

  function takeActions() {
    if (actions.length === 0) return [];
    const taken = actions.slice();
    actions.length = 0;
    return taken;
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('contextmenu', onContextMenu);
  }

  return { read, takeActions, destroy };
}
