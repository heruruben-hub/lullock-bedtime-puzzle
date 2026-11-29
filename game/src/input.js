// Keyboard and pointer input. Held arrow keys turn the dial; dragging it sideways
// turns it too. One-shot presses (begin, mute) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost and never counted twice.
// A press on the mute button only mutes: it neither begins the game nor turns the dial.

import { DRAG_TURNS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, toLogical, muteRect) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragDelta = 0;
  let dragging = false;
  let lastX = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
  });

  function onMuteButton(point) {
    return (
      point.x >= muteRect.x && point.x <= muteRect.x + muteRect.width &&
      point.y >= muteRect.y && point.y <= muteRect.y + muteRect.height
    );
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    if (onMuteButton(point)) {
      actions |= ACTION_MUTE;
      return;
    }
    dragging = true;
    lastX = event.clientX;
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    dragDelta += (event.clientX - lastX) * DRAG_TURNS;
    lastX = event.clientX;
  });
  function endDrag() {
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** Radians of dial turn dragged since the last call; consumed on read. */
    takeDial() {
      const taken = dragDelta;
      dragDelta = 0;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
