// The closing cue: three slow breaths. Inhale grows the circle for four seconds,
// exhale lets it shrink for six. Nothing to win, nothing to press.
import { BREATHS, BREATH_IN, BREATH_OUT } from './config.js';

/** Smoothstep: eases a 0..1 progress so the circle never starts or stops abruptly. */
function ease(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

export function createBreathing() {
  let breath = 0;
  let phase = 'in';
  let t = 0;
  let done = false;

  return {
    get breath() {
      return breath;
    },
    get phase() {
      return phase;
    },
    get done() {
      return done;
    },
    /** 0..1 how open the circle is right now. */
    get openness() {
      return phase === 'in' ? ease(t / BREATH_IN) : 1 - ease(t / BREATH_OUT);
    },
    get label() {
      return phase === 'in' ? 'breathe in' : 'breathe out';
    },
    start() {
      breath = 0;
      phase = 'in';
      t = 0;
      done = false;
    },
    /** Stage the middle of the second breath's inhale: only the screenshot scenes use this. */
    stage() {
      breath = 1;
      phase = 'in';
      t = BREATH_IN / 2;
      done = false;
    },
    update(dt) {
      if (done) return;
      t += dt;
      const span = phase === 'in' ? BREATH_IN : BREATH_OUT;
      if (t < span) return;
      t = 0;
      if (phase === 'in') {
        phase = 'out';
      } else {
        breath += 1;
        if (breath >= BREATHS) done = true;
        else phase = 'in';
      }
    },
  };
}
