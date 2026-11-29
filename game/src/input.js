// input.js — keyboard state for two players on one keyboard.
// Tracks held keys and edge-triggered presses (a press fires once until
// the key is released), so a punch never auto-repeats while held.

import { CONTROLS } from './config.js';

const held = new Set();
const pressed = new Set();

export function installKeyboard() {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
    // Arrow keys and space scroll the page; the game owns them.
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
}

// Read one player's intent this frame from the raw keys.
export function readPlayer(side) {
  const c = CONTROLS[side];
  return {
    left: held.has(c.left),
    right: held.has(c.right),
    jump: pressed.has(c.jump),
    crouch: held.has(c.crouch),
    punch: pressed.has(c.punch),
    kick: pressed.has(c.kick),
    special: pressed.has(c.special),
  };
}

export function anyKeyPressed() { return pressed.size > 0; }
export function keyPressed(code) { return pressed.has(code); }

// Call at the end of every frame: presses live exactly one frame.
export function endFrameInput() { pressed.clear(); }
