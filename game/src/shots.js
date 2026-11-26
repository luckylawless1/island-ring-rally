// The screenshot scenes: each one plays the real rules forward from a fresh
// world for a fixed number of steps, steered by a simple autopilot that aims
// for the next ring or the runway, so the frame is what a short game really
// looks like — and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_CRASHED } from './flight.js';

const SAMPLE = STEP;

// Steer toward a point: bank toward the heading error, pitch toward the
// altitude error, throttle toward the target speed.
function autopilot(state, target, speedTarget) {
  const dx = target.x - state.x;
  const dy = target.y - state.y;
  const dz = target.z - state.z;
  const wantedHeading = Math.atan2(-dz, dx);
  let headingError = wantedHeading - state.heading;
  while (headingError > Math.PI) headingError -= Math.PI * 2;
  while (headingError < -Math.PI) headingError += Math.PI * 2;
  const aileron = Math.max(-1, Math.min(1, headingError * 1.4));
  const dist = Math.hypot(dx, dy, dz);
  // Judge the climb over the next 150 m, not the whole leg: a ring 500 m
  // away and 70 m up is a climb, not a gentle cruise, or the hills win.
  const climbAngle = Math.atan2(dy, Math.max(1, Math.min(Math.hypot(dx, dz), 150)));
  const elevator = Math.max(-1, Math.min(1, (climbAngle - state.pitch) * 2.6));
  const throttleTarget = state.speed < speedTarget ? 0.85 : 0.45;
  return { elevator, aileron, throttleTarget, brake: dist < 60 && state.speed > 40 };
}

// Run the flight forward under the autopilot until `stop` says the scene is
// ready, or the step budget runs out. Returns the state as staged.
function flyTo(flight, getTarget, speedTarget, maxSteps, stop) {
  for (let i = 0; i < maxSteps; i += 1) {
    const target = getTarget(flight.state);
    if (!target) break;
    const input = autopilot(flight.state, target, speedTarget);
    const event = flight.step(input, SAMPLE);
    if (event === EVENT_CRASHED) break;
    if (stop && stop(flight.state, i)) break;
  }
  return flight.state;
}

export function stageShot(name, flight) {
  const state = flight.state;
  if (name === 'start') {
    // Title: the Kestrel sitting on the strip at dawn light, runway ahead,
    // instruments lit, rings waiting over the lagoon.
    flight.reset();
    state.throttle = 0.3;
    return { screen: 'title', state };
  }
  if (name === 'flight') {
    // Mid-flight: banking through the first ring, lagoon and islands below.
    flight.reset();
    state.throttle = 0.8;
    flyTo(flight, (s) => flight.nextRing() ?? { x: 500, z: -60, y: 70 }, 52, 60 * 14, (s) => {
      const ring = flight.nextRing();
      return ring ? Math.hypot(s.x - ring.x, s.y - ring.y, s.z - ring.z) < 90 : false;
    });
    return { screen: 'play', state };
  }
  if (name === 'rings') {
    // Ring two, dead ahead: the gold ring, its beam, and the strip behind.
    flight.reset();
    state.throttle = 0.8;
    flyTo(flight, (s) => flight.nextRing() ?? { x: 500, z: -60, y: 70 }, 50, 60 * 26, (s) => {
      const ring = flight.nextRing();
      return ring ? Math.hypot(s.x - ring.x, s.y - ring.y, s.z - ring.z) < 150 && s.ringIndex >= 1 : false;
    });
    return { screen: 'play', state };
  }
  if (name === 'landing') {
    // Final approach: all rings flown, gear down, the strip filling the view.
    flight.reset();
    state.throttle = 0.8;
    flyTo(flight, (s) => flight.nextRing() ?? { x: 500, z: -60, y: 70 }, 50, 60 * 60, (s) => s.ringIndex >= s.rings.length);
    // Now line up on the strip: hold altitude until close, then descend.
    flyTo(flight, (s) => {
      const d = Math.hypot(s.x - -40, s.z - -40);
      return d < 550 ? { x: -40, z: -40, y: 18 } : { x: -40, z: -40, y: 70 };
    }, 34, 60 * 40, (s) => {
      const d = Math.hypot(s.x - -40, s.z - -40);
      return d < 420 && s.y < 60;
    });
    return { screen: 'play', state };
  }
  // Fallback: a plain mid-flight frame.
  flight.reset();
  return { screen: 'play', state };
}
