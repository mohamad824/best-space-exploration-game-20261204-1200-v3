// Keyboard and mouse, normalized to per-step queries: down() for held keys,
// hit() for fresh presses, mouse for aim, orbit drags and clicks.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = {
    x: 0, y: 0, ndc: { x: 0, y: 0 },
    down: false, clicked: false, dx: 0, dy: 0, wheel: 0, dragging: false,
  };
  let lastX = 0;
  let lastY = 0;

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!held.has(e.code)) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); mouse.down = false; mouse.dragging = false; });

  canvas.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    if (mouse.dragging) {
      mouse.dx += e.clientX - lastX;
      mouse.dy += e.clientY - lastY;
    }
    lastX = e.clientX;
    lastY = e.clientY;
  });
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    mouse.clicked = true;
    mouse.dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; mouse.dragging = false; });
  canvas.addEventListener('wheel', (e) => { mouse.wheel += Math.sign(e.deltaY); }, { passive: true });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    mouse,
    down: (code) => held.has(code),
    hit: (code) => pressed.has(code),
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
      mouse.dx = 0;
      mouse.dy = 0;
      mouse.wheel = 0;
    },
    // Dev hooks drive the same interface the player's hands use.
    press(code) { pressed.add(code); held.add(code); },
    release(code) { held.delete(code); },
    clickAt(nx, ny) {
      mouse.ndc.x = nx;
      mouse.ndc.y = ny;
      mouse.clicked = true;
      mouse.down = true;
    },
  };
}
