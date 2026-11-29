// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many wandering stars the dial must gather before the night is done. */
export const STAR_COUNT = 7;

/** The moon dial: a ring around the crescent moon at the field's centre. */
export const DIAL = { x: 640, y: 360, radius: 252 };

/** Radians of dial turn per pixel dragged sideways. */
export const DRAG_TURNS = 0.005;

/** Radians per second the dial turns while an arrow key is held. */
export const KEY_TURNS = 0.45;

/** Radians: how close a star must be to its home outline to settle there. */
export const SNAP = 0.14;

/** Radians per second each star wanders on its own, before the dial carries it. */
export const DRIFT = { min: 0.008, max: 0.03 };

/** How dark the scene gets once every star is home (0 is the opening night). */
export const DIM_MAX = 0.55;

/** How much the pad quiets by the last star (1 would be silent). */
export const QUIET_MAX = 0.65;

/** Slow breaths that close the session. */
export const BREATHS = 3;
export const BREATH_IN = 4;
export const BREATH_OUT = 6;

/** One soft bell note per star, up a gentle pentatonic ladder. */
export const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

export const PALETTE = {
  skyTop: '#0d1533',
  skyBottom: '#05070f',
  gold: '#e8c87a',
  goldSoft: '#c9a95c',
  star: '#f4df9a',
  moon: '#f6ecd2',
  text: '#e9e4d4',
  muted: '#9aa3c0',
  ring: '#6f7ba8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
