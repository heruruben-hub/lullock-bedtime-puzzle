// All sound is synthesized in code with WebAudio: a slow low pad that breathes
// through a filter, and one soft bell chime per settled star. Nothing is loaded,
// nothing is a file, and the volume only ever fades — it never jumps.
import { CHIME_NOTES, QUIET_MAX } from './config.js';

/** The pad's base loudness; the quiet level scales it down from here. */
const PAD_LEVEL = 0.9;

export function createLullaby() {
  let ctx = null;
  let master = null;
  let quiet = 0;
  let muted = false;

  function applyLevel() {
    if (!master || !ctx) return;
    const level = muted ? 0 : PAD_LEVEL * (1 - QUIET_MAX * quiet);
    master.gain.setTargetAtTime(level, ctx.currentTime, 1.2);
  }

  function ensure() {
    if (ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    filter.Q.value = 0.5;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(filter);
    filter.connect(master);

    // Three low sines a fifth apart, the third barely there for shimmer.
    const voices = [
      { freq: 110.0, gain: 0.05 },
      { freq: 164.81, gain: 0.035 },
      { freq: 220.0, gain: 0.015 },
    ];
    for (const voice of voices) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = voice.freq;
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = voice.gain;
      osc.connect(voiceGain);
      voiceGain.connect(padGain);
      osc.start();
    }
    // One very slow swell moves the filter so the pad never sits still.
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.06;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 250;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    applyLevel();
  }

  return {
    get muted() {
      return muted;
    },
    /** Start the audio graph from a user gesture (browsers require one). */
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    /** One soft bell for the star that just settled. */
    chime(starIndex) {
      if (!ctx || muted) return;
      const note = CHIME_NOTES[starIndex % CHIME_NOTES.length];
      const when = ctx.currentTime;
      const bellGain = ctx.createGain();
      bellGain.gain.setValueAtTime(0.22, when);
      bellGain.gain.exponentialRampToValueAtTime(0.0001, when + 2.8);
      bellGain.connect(master);
      const bell = ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.value = note;
      bell.connect(bellGain);
      bell.start(when);
      bell.stop(when + 3);
      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.value = note * 2;
      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.04, when);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, when + 1.6);
      overtone.connect(overtoneGain);
      overtoneGain.connect(master);
      overtone.start(when);
      overtone.stop(when + 1.8);
    },
    /** 0 is the opening volume, 1 is the quietest the pad ever gets. */
    setQuiet(value) {
      quiet = Math.max(0, Math.min(1, value));
      applyLevel();
    },
    toggleMute() {
      muted = !muted;
      applyLevel();
      return muted;
    },
  };
}
