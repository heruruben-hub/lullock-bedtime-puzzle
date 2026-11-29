// Drawing only: the night's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. Canvas shapes and text only — no images, no fonts to load.
import { DIAL, FIELD, FONT, PALETTE, STAR_COUNT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_DONE = 'done';

/** The mute button's logical bounds, shared with input. */
export const MUTE_RECT = { x: 1204, y: 12, width: 56, height: 56 };

/** A deterministic 0..1 hash of an integer, for the background starfield. */
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Parse '#rrggbb' into [r, g, b]. */
function rgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** Blend two hex colours by t (0 is `a`, 1 is `b`). */
function mix(a, b, t) {
  const ca = rgb(a);
  const cb = rgb(b);
  return `rgb(${Math.round(ca[0] + (cb[0] - ca[0]) * t)}, ${Math.round(ca[1] + (cb[1] - ca[1]) * t)}, ${Math.round(ca[2] + (cb[2] - ca[2]) * t)})`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** A client's pixel position as a logical playfield position. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const px = (clientX - rect.left) * ratio;
    const py = (clientY - rect.top) * ratio;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function text(value, x, y, size, color, align, alpha) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.globalAlpha = alpha === undefined ? 1 : alpha;
    context.textAlign = align;
    context.fillText(value, x, y);
    context.globalAlpha = 1;
  }

  /** A five-pointed star path centred at (x, y). */
  function starPath(x, y, outer, inner) {
    context.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
  }

  function skyColors(dim) {
    return {
      top: mix(PALETTE.skyTop, '#04060d', dim),
      bottom: mix(PALETTE.skyBottom, '#02030a', dim),
    };
  }

  function drawSky(dim, time) {
    const colors = skyColors(dim);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, colors.top);
    gradient.addColorStop(1, colors.bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (let i = 0; i < 90; i += 1) {
      const x = hash(i * 3 + 1) * FIELD.width;
      const y = hash(i * 3 + 2) * FIELD.height;
      const radius = 0.5 + hash(i * 3 + 3) * 1.1;
      const twinkle = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 0.5 + hash(i) * 6.28));
      context.globalAlpha = twinkle * (1 - dim * 0.4);
      context.fillStyle = '#dfe6ff';
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(dim) {
    const colors = skyColors(dim);
    const mid = mix(colors.top, colors.bottom, 0.5);
    const glow = context.createRadialGradient(DIAL.x, DIAL.y, 10, DIAL.x, DIAL.y, 150);
    glow.addColorStop(0, 'rgba(246, 236, 210, 0.20)');
    glow.addColorStop(1, 'rgba(246, 236, 210, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y, 150, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y, 62, 0, Math.PI * 2);
    context.fill();
    // The crescent's shadow is the sky itself, so it melts into the night.
    context.fillStyle = mid;
    context.beginPath();
    context.arc(DIAL.x + 26, DIAL.y - 14, 56, 0, Math.PI * 2);
    context.fill();
  }

  function drawDial(puzzle, dim) {
    context.globalAlpha = 0.3 * (1 - dim * 0.3);
    context.strokeStyle = PALETTE.ring;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y, DIAL.radius, 0, Math.PI * 2);
    context.stroke();
    for (let i = 0; i < 24; i += 1) {
      const angle = (i * Math.PI) / 12;
      const inner = DIAL.radius - (i % 6 === 0 ? 14 : 7);
      context.beginPath();
      context.moveTo(DIAL.x + Math.cos(angle) * inner, DIAL.y + Math.sin(angle) * inner);
      context.lineTo(DIAL.x + Math.cos(angle) * DIAL.radius, DIAL.y + Math.sin(angle) * DIAL.radius);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  function drawConstellation(puzzle, dim) {
    context.globalAlpha = 0.2 * (1 - dim * 0.3);
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 1;
    context.setLineDash([2, 7]);
    context.beginPath();
    for (let i = 0; i <= STAR_COUNT; i += 1) {
      const home = puzzle.homePosition(puzzle.homes[i % STAR_COUNT]);
      if (i === 0) context.moveTo(home.x, home.y);
      else context.lineTo(home.x, home.y);
    }
    context.stroke();
    context.setLineDash([]);
    context.globalAlpha = 1;
  }

  function drawHomes(puzzle, dim) {
    for (let i = 0; i < STAR_COUNT; i += 1) {
      const star = puzzle.stars[i];
      if (star.locked) continue;
      const home = puzzle.homePosition(puzzle.homes[i]);
      context.globalAlpha = 0.4 * (1 - dim * 0.3);
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 1.5;
      context.setLineDash([3, 5]);
      context.beginPath();
      context.arc(home.x, home.y, star.size + 8, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
    }
    context.globalAlpha = 1;
  }

  function drawStars(puzzle, time, dim) {
    for (const star of puzzle.stars) {
      const pos = puzzle.position(star);
      if (star.locked) {
        context.save();
        context.shadowColor = PALETTE.gold;
        context.shadowBlur = 18;
        context.fillStyle = PALETTE.star;
        starPath(pos.x, pos.y, star.size, star.size * 0.45);
        context.fill();
        context.restore();
        context.fillStyle = '#fffbe8';
        context.beginPath();
        context.arc(pos.x, pos.y, 2.5, 0, Math.PI * 2);
        context.fill();
      } else {
        const shimmer = 0.75 + 0.25 * Math.sin(time * 0.8 + star.index * 1.7);
        context.globalAlpha = shimmer * (1 - dim * 0.15);
        context.fillStyle = PALETTE.star;
        starPath(pos.x, pos.y, star.size, star.size * 0.45);
        context.fill();
        context.globalAlpha = 1;
      }
    }
  }

  function drawFireflies(time, dim) {
    for (let i = 0; i < 12; i += 1) {
      const baseX = hash(i * 11 + 5) * FIELD.width;
      const baseY = hash(i * 11 + 9) * FIELD.height;
      const x = baseX + Math.sin(time * 0.05 + i * 2.1) * 22;
      const y = baseY + Math.cos(time * 0.04 + i * 1.3) * 14;
      const alpha = (0.1 + 0.12 * (0.5 + 0.5 * Math.sin(time * 0.3 + i))) * (1 - dim * 0.5);
      context.globalAlpha = alpha;
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.arc(x, y, 2.2, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawProgress(puzzle) {
    const gap = 26;
    const total = (STAR_COUNT - 1) * gap;
    const startX = FIELD.width / 2 - total / 2;
    const y = 690;
    for (let i = 0; i < STAR_COUNT; i += 1) {
      const x = startX + i * gap;
      if (puzzle.stars[i].locked) {
        context.fillStyle = PALETTE.gold;
        context.beginPath();
        context.arc(x, y, 5, 0, Math.PI * 2);
        context.fill();
      } else {
        context.globalAlpha = 0.5;
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(x, y, 5, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 1;
      }
    }
  }

  function drawMuteButton(muted) {
    const cx = MUTE_RECT.x + MUTE_RECT.width / 2;
    const cy = MUTE_RECT.y + MUTE_RECT.height / 2;
    context.globalAlpha = 0.55;
    context.strokeStyle = PALETTE.muted;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(cx, cy, 20, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.muted;
    context.fillRect(cx - 12, cy - 4, 6, 8);
    context.beginPath();
    context.moveTo(cx - 6, cy - 8);
    context.lineTo(cx + 2, cy);
    context.lineTo(cx - 6, cy + 8);
    context.closePath();
    context.fill();
    if (muted) {
      context.strokeStyle = PALETTE.muted;
      context.beginPath();
      context.moveTo(cx + 5, cy - 6);
      context.lineTo(cx + 13, cy + 6);
      context.moveTo(cx + 13, cy - 6);
      context.lineTo(cx + 5, cy + 6);
      context.stroke();
    } else {
      context.beginPath();
      context.arc(cx + 4, cy, 7, -Math.PI / 3, Math.PI / 3);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  function drawScene(view) {
    drawSky(view.dim, view.time);
    drawMoon(view.dim);
    drawDial(view.puzzle, view.dim);
    drawConstellation(view.puzzle, view.dim);
    drawHomes(view.puzzle, view.dim);
    drawStars(view.puzzle, view.time, view.dim);
    drawFireflies(view.time, view.dim);
    // The night itself, laid over the scene so the light falls but the words stay readable.
    if (view.dim > 0) {
      context.fillStyle = `rgba(2, 3, 10, ${(view.dim * 0.6).toFixed(3)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawTitle(view) {
    context.textBaseline = 'alphabetic';
    text('Lullock', FIELD.width / 2, 86, 64, PALETTE.gold, 'center');
    text('a bedtime puzzle', FIELD.width / 2, 122, 22, PALETTE.muted, 'center');
    text('Drag the ring, or use the arrow keys, to gather the stars.', FIELD.width / 2, 636, 22, PALETTE.text, 'center');
    text('Each star that finds its home dims the night a little more.', FIELD.width / 2, 668, 22, PALETTE.muted, 'center');
    const pulse = 0.6 + 0.4 * Math.sin(view.time * 1.2);
    text('Press Space or click to begin', FIELD.width / 2, 706, 20, PALETTE.goldSoft, 'center', pulse);
  }

  function drawPlay(view) {
    context.textBaseline = 'alphabetic';
    text('Lullock', FIELD.width / 2, 52, 26, PALETTE.gold, 'center', 0.9);
    text('Drag the ring, or use ← →', FIELD.width / 2, 660, 20, PALETTE.muted, 'center', 0.9);
    drawProgress(view.puzzle);
  }

  function drawBreathing(view) {
    const breathing = view.breathing;
    context.textBaseline = 'alphabetic';
    text('Lullock', FIELD.width / 2, 60, 26, PALETTE.gold, 'center', 0.85);
    const radius = 60 + breathing.openness * 110;
    context.globalAlpha = 0.85;
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y - 30, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 0.25;
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.arc(DIAL.x, DIAL.y - 30, radius, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    text(breathing.label, FIELD.width / 2, 590, 34, PALETTE.text, 'center');
    const gap = 26;
    const total = (3 - 1) * gap;
    const startX = FIELD.width / 2 - total / 2;
    for (let i = 0; i < 3; i += 1) {
      const x = startX + i * gap;
      if (i < breathing.breath) {
        context.fillStyle = PALETTE.gold;
        context.beginPath();
        context.arc(x, 626, 5, 0, Math.PI * 2);
        context.fill();
      } else {
        context.globalAlpha = 0.5;
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(x, 626, 5, 0, Math.PI * 2);
        context.stroke();
        context.globalAlpha = 1;
      }
    }
  }

  function drawDone() {
    context.textBaseline = 'alphabetic';
    text('good night', FIELD.width / 2, 300, 44, PALETTE.gold, 'center');
    text('the stars are home', FIELD.width / 2, 352, 22, PALETTE.muted, 'center');
    text('Lullock', FIELD.width / 2, 660, 20, PALETTE.goldSoft, 'center', 0.8);
  }

  /** Paint one frame: the night, then the screen the session is on. */
  function draw(view) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#05070f';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (view.screen === SCREEN_BREATHING) {
      drawSky(0.55, view.time);
      drawFireflies(view.time, 0.55);
      context.fillStyle = 'rgba(2, 3, 10, 0.45)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawBreathing(view);
    } else {
      drawScene(view);
      if (view.screen === SCREEN_TITLE) drawTitle(view);
      else if (view.screen === SCREEN_PLAY) drawPlay(view);
      else if (view.screen === SCREEN_DONE) drawDone();
    }
    drawMuteButton(view.muted);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
