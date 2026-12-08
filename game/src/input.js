// Neon Kickoff — keyboard + mouse input. One job: turn raw events into a
// clean, frame-stable state ({move, sprint, action, click}) the game reads.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    actionPressed: false, // Space, edge-triggered (consumed by the game)
    click: null, // {x, y} in canvas coordinates, consumed by the game
    restartPressed: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') state.actionPressed = true;
    if (e.code === 'KeyR') state.restartPressed = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    state.click = {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  });

  state.poll = () => {
    let x = 0, y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    state.moveX = len > 0 ? x / len : 0;
    state.moveY = len > 0 ? y / len : 0;
    state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  };

  state.consumeAction = () => {
    const a = state.actionPressed;
    state.actionPressed = false;
    return a;
  };
  state.consumeClick = () => {
    const c = state.click;
    state.click = null;
    return c;
  };
  state.consumeRestart = () => {
    const r = state.restartPressed;
    state.restartPressed = false;
    return r;
  };
  return state;
}
