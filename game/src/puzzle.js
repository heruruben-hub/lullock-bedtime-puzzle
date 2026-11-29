// The moon dial: seven wandering stars on one slow ring, each with a golden home
// outline. Turning the dial carries every star; a star settles when it drifts close
// to its home, chimes once, and stops wandering. Nothing is scored, nothing fails.
import { DIAL, DRIFT, SNAP, STAR_COUNT } from './config.js';

/** The gaps between homes around the ring, uneven so no single turn settles two at once. */
const HOME_GAPS = [0.98, 0.82, 1.02, 0.85, 0.92, 0.78, 0.913];

/** The smallest signed angle from `from` to `to`, in (-PI, PI]. */
function angleDiff(to, from) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

export function createPuzzle(random) {
  const homes = [];
  let angle = -Math.PI / 2 + 0.35;
  for (let i = 0; i < STAR_COUNT; i += 1) {
    homes.push(angle);
    angle += HOME_GAPS[i];
  }
  const stars = homes.map((home, index) => ({
    home,
    angle: home + 0.7 + random() * 1.6,
    drift: (random() < 0.5 ? -1 : 1) * (DRIFT.min + random() * (DRIFT.max - DRIFT.min)),
    radius: DIAL.radius + (random() - 0.5) * 28,
    size: 11 + random() * 5,
    locked: false,
    index,
  }));

  let lockedCount = 0;

  function lock(star) {
    star.locked = true;
    star.angle = star.home;
    lockedCount += 1;
  }

  return {
    stars,
    homes,
    get lockedCount() {
      return lockedCount;
    },
    get progress() {
      return lockedCount / STAR_COUNT;
    },
    get done() {
      return lockedCount === STAR_COUNT;
    },

    /** Advance one step: the dial turn carries every star, each star wanders on its own. */
    step(dt, dialTurn) {
      const settled = [];
      for (const star of stars) {
        if (star.locked) continue;
        star.angle += dialTurn + star.drift * dt;
        if (Math.abs(angleDiff(star.home, star.angle)) < SNAP) {
          lock(star);
          settled.push(star.index);
        }
      }
      return settled;
    },

    /** Stage a fixed state for a screenshot: the first `count` stars home, the rest scattered. */
    settle(count) {
      lockedCount = 0;
      for (const star of stars) {
        if (star.index < count) {
          lock(star);
        } else {
          star.locked = false;
          star.angle = star.home + 0.6 + random() * 1.4;
        }
      }
    },

    /** A star's screen position on the dial. */
    position(star) {
      return {
        x: DIAL.x + Math.cos(star.angle) * star.radius,
        y: DIAL.y + Math.sin(star.angle) * star.radius,
      };
    },

    /** A home outline's screen position. */
    homePosition(home) {
      return {
        x: DIAL.x + Math.cos(home) * DIAL.radius,
        y: DIAL.y + Math.sin(home) * DIAL.radius,
      };
    },
  };
}
