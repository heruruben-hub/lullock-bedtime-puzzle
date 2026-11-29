// The night deepens smoothly: the dim level eases toward its target so the light
// never jumps, however fast the stars settle.

export function createDimmer() {
  let value = 0;
  return {
    get value() {
      return value;
    },
    update(dt, target) {
      const k = 1 - Math.exp(-dt * 0.8);
      value += (target - value) * k;
    },
    /** Jump straight to a level: only the screenshot scenes use this. */
    set(level) {
      value = level;
    },
    reset() {
      value = 0;
    },
  };
}
