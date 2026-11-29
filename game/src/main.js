// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves through title, play, breathing and good night.
//
// ?seed=N fixes the night. ?shot=start|mid|dim|breathing (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { DIM_MAX, KEY_TURNS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle } from './puzzle.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createDimmer } from './dimmer.js';
import { createBreathing } from './breathing.js';
import { createLullaby } from './audio.js';
import { MUTE_RECT, SCREEN_BREATHING, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

/** Seconds of quiet after the last star before the breathing cue begins. */
const BREATH_DELAY = 1.5;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const puzzle = createPuzzle(random);
const dimmer = createDimmer();
const breathing = createBreathing();
const audio = createLullaby();
const renderer = createRenderer(canvas);
const input = createInput(canvas, renderer.toLogical, MUTE_RECT);

let screen = SCREEN_TITLE;
let breathTimer = 0;

/** A small handle for local checks: how the session stands, nothing more. */
window.__lullock = {
  locked: () => puzzle.lockedCount,
  screen: () => screen,
  phase: () => breathing.phase,
};

function runShot(name) {
  const scene = stageShot(name, puzzle, dimmer, breathing);
  let painted = 0;
  function paint() {
    renderer.draw({
      puzzle,
      dim: dimmer.value,
      breathing,
      time: 3,
      muted: false,
      screen: scene.screen,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each star.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    screen = SCREEN_PLAY;
    announce('Playing. Drag the ring, or use the arrow keys, to gather the stars.');
  }

  function beginBreathing() {
    screen = SCREEN_BREATHING;
    breathing.start();
    audio.setQuiet(1);
    announce('All seven stars are home. Breathe in, breathe out.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_DONE) startSession();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE || screen === SCREEN_DONE) return;
    if (screen === SCREEN_BREATHING) {
      breathing.update(STEP);
      if (breathing.done) {
        screen = SCREEN_DONE;
        announce('Good night.');
      }
      return;
    }
    const dialTurn = input.takeDial() + input.direction() * KEY_TURNS * STEP;
    const settled = puzzle.step(STEP, dialTurn);
    for (const index of settled) {
      audio.chime(index);
      announce(`A star settled. ${puzzle.lockedCount} of 7 home.`);
    }
    dimmer.update(STEP, DIM_MAX * puzzle.progress);
    audio.setQuiet(puzzle.progress);
    if (puzzle.done) {
      breathTimer += STEP;
      if (breathTimer >= BREATH_DELAY) beginBreathing();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_BREATHING)) {
      step();
      accumulator -= STEP;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_DONE) accumulator = 0;
    renderer.draw({
      puzzle,
      dim: dimmer.value,
      breathing,
      time: now / 1000,
      muted: audio.muted,
      screen,
    });
  }

  announce('Lullock, a bedtime puzzle. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
