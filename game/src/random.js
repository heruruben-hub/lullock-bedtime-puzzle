// A small seeded random generator (xorshift32): the same seed gives the same night
// sky, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
