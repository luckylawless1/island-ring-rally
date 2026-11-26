// The archipelago: a heightmap over a handful of islands, the airstrip,
// palm clusters, peaks and clouds. Everything is placed from the seed,
// so the same seed always builds the same islands.
import { PALETTE, WORLD } from './config.js';
import { createRandom, makeNoise2D } from './random.js';

// Island centres (x, z, radius, height): one home island with the strip,
// two neighbours across the lagoon, one tall volcanic peak to the north.
const ISLANDS = [
  { x: 0, z: 0, radius: 900, height: 46 },
  { x: 1500, z: 700, radius: 620, height: 34 },
  { x: -1400, z: 900, radius: 540, height: 28 },
  { x: 300, z: -1900, radius: 700, height: 120 },
  { x: -1900, z: -1100, radius: 420, height: 22 },
];

function gaussian(dx, dz, radius) {
  const d2 = (dx * dx + dz * dz) / (radius * radius);
  return Math.exp(-d2 * 1.6);
}

export function createTerrain(seed) {
  const rand = createRandom(seed);
  const noise = makeNoise2D(seed);
  const runway = WORLD.runway;

  // The strip is flat ground: blend the heightmap down to runway level
  // inside a rounded rectangle around it, so takeoffs and landings are fair.
  function runwayMask(x, z) {
    const halfL = runway.length / 2 + 60;
    const halfW = runway.width / 2 + 55;
    const dx = Math.abs(x - runway.x);
    const dz = Math.abs(z - runway.z);
    if (dx > halfL || dz > halfW) return 0;
    const ex = Math.max(0, (dx - (halfL - 70)) / 70);
    const ez = Math.max(0, (dz - (halfW - 55)) / 55);
    const edge = Math.max(ex, ez);
    return Math.max(0, 1 - edge);
  }

  function heightAt(x, z) {
    let h = -6; // sea floor baseline, below the water
    for (const island of ISLANDS) {
      const bump = gaussian(x - island.x, z - island.z, island.radius);
      h += bump * island.height;
    }
    // Rolling detail, strongest on dry land so the coast stays smooth.
    const detail = noise.fbm(x * 0.0016 + 3.7, z * 0.0016 + 9.2) * 14;
    const land = Math.max(0, Math.min(1, (h + 6) / 18));
    h += detail * land;
    const mask = runwayMask(x, z);
    return h * (1 - mask) + 2.5 * mask;
  }

  function groundColour(h, slope) {
    if (h < 1.2) return PALETTE.sand;
    if (h > 95) return PALETTE.snow;
    if (h > 55 || slope > 0.55) return PALETTE.rock;
    // Patchy grass: two greens mixed by the noise field.
    const patch = noise.noise(h * 0.37, h * 0.61) > 0 ? PALETTE.grass : PALETTE.grassDark;
    return patch;
  }

  // Palm clusters: a few hundred trees on dry land, away from the strip.
  const trees = [];
  for (let i = 0; i < 420 && trees.length < 260; i += 1) {
    const x = rand.range(-2400, 2400);
    const z = rand.range(-2400, 2400);
    const h = heightAt(x, z);
    if (h < 4 || h > 60) continue;
    if (runwayMask(x, z) > 0) continue;
    trees.push({ x, z, h, size: rand.range(7, 13), lean: rand.range(-0.12, 0.12) });
  }

  // Peaks: a few tall cones on the volcanic island and the home island.
  const peaks = [
    { x: 300, z: -1900, base: 260, height: 210 },
    { x: -260, z: -420, base: 150, height: 90 },
    { x: 1550, z: 640, base: 130, height: 70 },
    { x: -1420, z: 880, base: 120, height: 58 },
  ];

  // Clouds: soft billboards drifting slowly above the islands.
  const clouds = [];
  for (let i = 0; i < 26; i += 1) {
    clouds.push({
      x: rand.range(-2600, 2600),
      z: rand.range(-2600, 2600),
      y: rand.range(260, 480),
      size: rand.range(90, 220),
      puffs: 3 + Math.floor(rand.next() * 3),
      drift: rand.range(1.5, 4),
    });
  }

  // Ring course: a loop out over the lagoon and back to the strip, one
  // waypoint per ring, heights that climb, dive and climb again.
  function ringCourse(count) {
    const waypoints = [
      { x: 500, z: -60, y: 70 },
      { x: 1050, z: 260, y: 110 },
      { x: 1350, z: 780, y: 85 },
      { x: 700, z: 1150, y: 140 },
      { x: -300, z: 1050, y: 95 },
      { x: -1100, z: 700, y: 130 },
      { x: -1250, z: -100, y: 75 },
      { x: -700, z: -900, y: 150 },
      { x: 100, z: -1300, y: 120 },
      { x: 420, z: -700, y: 80 },
    ];
    const course = [];
    for (let i = 0; i < count; i += 1) {
      const wp = waypoints[i % waypoints.length];
      // Ring faces the direction of travel: heading from the previous point.
      const prev = i === 0 ? { x: runway.x, z: runway.z } : waypoints[(i - 1) % waypoints.length];
      const heading = Math.atan2(-(wp.z - prev.z), wp.x - prev.x);
      course.push({ x: wp.x, z: wp.z, y: wp.y, heading, radius: 26 });
    }
    return course;
  }

  return { heightAt, groundColour, trees, peaks, clouds, ringCourse, runway };
}
