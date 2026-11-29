// The screenshot scenes behind ?shot=start|mid|dim|breathing. Each one sets the
// puzzle to a fixed state with a fixed seed, so the same seed always gives the same
// frame: the puzzle near its start and bright, mid-session and dimmer, near the end
// and dim, and the closing breathing cue.
import { DIM_MAX } from './config.js';
import { SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `puzzle`, `dimmer` and `breathing` to the named scene and return the screen
 * to draw over it.
 */
export function stageShot(name, puzzle, dimmer, breathing) {
  if (name === 'breathing') {
    puzzle.settle(7);
    dimmer.set(DIM_MAX);
    breathing.start();
    breathing.stage();
    return { screen: SCREEN_BREATHING };
  }
  if (name === 'dim') {
    puzzle.settle(6);
    dimmer.set(0.47);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'mid') {
    puzzle.settle(3);
    dimmer.set(0.24);
    return { screen: SCREEN_PLAY };
  }
  puzzle.settle(0);
  dimmer.set(0);
  return { screen: SCREEN_TITLE };
}
