// Sunlit Sprouts — keyboard and mouse input. The mouse is the main
// tool: click a bed to plant, water, harvest or clear it. Arrow keys
// move a bed cursor for keyboard-only play; 1-4 pick a tool, N ends
// the day, P pauses, R restarts, M mutes.
import { CONFIG } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let mouseX = null;
  let mouseY = null;
  let mouseDown = false;

  function keyName(event) {
    return event.key.toLowerCase();
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    const name = keyName(event);
    if (!event.repeat) pressed.add(name);
    keys.add(name);
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => { keys.clear(); mouseDown = false; });

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * CONFIG.width;
    mouseY = ((event.clientY - rect.top) / rect.height) * CONFIG.height;
  }

  canvas.addEventListener('pointermove', toGame);
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    pressed.add('click');
    toGame(event);
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });

  return {
    mousePosition() {
      if (mouseX === null) return null;
      return { x: mouseX, y: mouseY };
    },
    mouseDown: () => mouseDown,
    wasPressed(name) { return pressed.has(name); },
    consumePresses() { pressed.clear(); },
    held(name) { return keys.has(name); },
  };
}
