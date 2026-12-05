// input.js — keyboard, mouse and touch input in one place.
// Keyboard: WASD/arrows thrust, E interact/land, F fire, Q scan, M map,
// L log, Space brake, Esc close panels. Mouse: click planets/stations on the
// canvas, click map systems. Touch: virtual joystick + action buttons.
import { G } from './state.js';

export const keys = {};
// Latched just-pressed set: keydown adds, pressed() consumes. Keyup must NOT
// clear it, or a quick tap (down+up between two frames) would be lost.
const pressedSet = new Set();
export const pointer = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
// Virtual joystick (touch): -1..1 on each axis, set by the touch UI.
export const joy = { x: 0, y: 0, active: false };
// Action buttons held by touch UI: { thrust, fire, scan, interact }
export const touchBtn = { thrust: false, fire: false, scan: false, interact: false };

export function initInput(canvas, onCanvasClick) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys[e.key.toLowerCase()] = true;
    pressedSet.add(e.key.toLowerCase());
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) * (canvas.width / r.width);
    pointer.y = (e.clientY - r.top) * (canvas.height / r.height);
    pointer.down = true;
    pointer.clicked = true;
    pointer.clickX = pointer.x; pointer.clickY = pointer.y;
    if (onCanvasClick) onCanvasClick(pointer.x, pointer.y);
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) * (canvas.width / r.width);
    pointer.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
}

export function consumeClick() {
  const c = pointer.clicked;
  pointer.clicked = false;
  return c;
}
export function thrustVector() {
  let ax = 0, ay = 0;
  if (keys['w'] || keys['arrowup']) ay -= 1;
  if (keys['s'] || keys['arrowdown']) ay += 1;
  if (keys['a'] || keys['arrowleft']) ax -= 1;
  if (keys['d'] || keys['arrowright']) ax += 1;
  if (joy.active) { ax += joy.x; ay += joy.y; }
  if (touchBtn.thrust) ay -= 1;
  const len = Math.hypot(ax, ay);
  if (len > 1) { ax /= len; ay /= len; }
  return { x: ax, y: ay, active: len > 0.05 };
}
export function pressed(key) {
  if (pressedSet.has(key)) { pressedSet.delete(key); return true; }
  return false;
}
