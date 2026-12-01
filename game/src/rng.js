// VERDANT ACRES — rng.js
// A tiny deterministic random generator (mulberry32) so staged screenshots and
// scripted play-throughs always play out the same way from a seed.

/** Make a seeded random function returning floats in [0, 1). */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick an element of `items` using `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** An integer in [min, max] using `rng`. */
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
