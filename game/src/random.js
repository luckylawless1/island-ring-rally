// Seeded randomness: one tiny generator so a seed always builds the same
// islands, rings and clouds, and the screenshot scenes are reproducible.
export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function range(min, max) {
    return min + next() * (max - min);
  }
  function pick(list) {
    return list[Math.floor(next() * list.length)];
  }
  return { next, range, pick, seed };
}

// Deterministic value noise in 2D: smooth, repeatable bumps for terrain.
export function makeNoise2D(seed) {
  const rand = createRandom(seed ^ 0x51ab);
  const perm = new Uint8Array(512);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) base[i] = i;
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rand.next() * (i + 1));
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  for (let i = 0; i < 512; i += 1) perm[i] = base[i & 255];
  function fade(t) {
    return t * t * (3 - 2 * t);
  }
  function grad(hash, x, y) {
    // Four diagonal gradients, cheap and smooth enough for islands.
    switch (hash & 3) {
      case 0: return x + y;
      case 1: return -x + y;
      case 2: return x - y;
      default: return -x - y;
    }
  }
  function noise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = fade(xf);
    const v = fade(yf);
    const aa = grad(perm[(perm[xi & 255] + yi) & 255], xf, yf);
    const ba = grad(perm[(perm[(xi + 1) & 255] + yi) & 255], xf - 1, yf);
    const ab = grad(perm[(perm[xi & 255] + yi + 1) & 255], xf, yf - 1);
    const bb = grad(perm[(perm[(xi + 1) & 255] + yi + 1) & 255], xf - 1, yf - 1);
    const x1 = aa + (ba - aa) * u;
    const x2 = ab + (bb - ab) * u;
    return (x1 + (x2 - x1) * v) * 0.7071;
  }
  // Fractal sum: three octaves, the coastline stays smooth.
  function fbm(x, y) {
    return noise(x, y) * 0.55 + noise(x * 2.13 + 7.7, y * 2.13 + 3.1) * 0.3
      + noise(x * 4.31 + 13.5, y * 4.31 + 9.2) * 0.15;
  }
  return { noise, fbm };
}
