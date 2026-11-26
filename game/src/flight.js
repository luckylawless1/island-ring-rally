// The Kestrel's flight model and the mission state: throttle, pitch, bank,
// lift and stall, fuel and damage, rings, landings and score. Pure numbers
// in, numbers out — the renderer only reads the state this module owns.
import { LIVES, PALETTE, PLANE, SCORE, SORTIES, WORLD } from './config.js';

export const EVENT_RING = 'ring';
export const EVENT_LANDED = 'landed';
export const EVENT_CRASHED = 'crashed';
export const EVENT_SORTIE = 'sortie';
export const EVENT_FUEL_LOW = 'fuel-low';
export const EVENT_STALL = 'stall';

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function createFlight(terrain) {
  const runway = WORLD.runway;
  const state = {
    // Position and attitude (heading 0 = +X, the runway direction).
    x: runway.x - runway.length / 2 + 30,
    y: 3,
    z: runway.z,
    heading: 0,
    pitch: 0,
    roll: 0,
    speed: 0,
    throttle: 0,
    verticalSpeed: 0,
    fuel: 100,
    damage: 0,
    // Mission progress.
    sortieIndex: 0,
    ringIndex: 0,
    rings: [],
    score: 0,
    lives: LIVES,
    time: 0,
    sortieTime: 0,
    message: '',
    messageUntil: 0,
    airborne: false,
    landed: false,
    over: false,
    won: false,
    stalled: false,
    fuelWarned: false,
    wind: 0,
    windGust: 0,
    gustTimer: 0,
  };

  function loadSortie(index) {
    const sortie = SORTIES[index];
    state.sortieIndex = index;
    state.ringIndex = 0;
    state.rings = terrain.ringCourse(sortie.rings).map((ring) => ({ ...ring, done: false }));
    state.fuel = sortie.fuel;
    state.wind = sortie.wind;
    state.sortieTime = 0;
    state.fuelWarned = false;
    state.message = sortie.name;
    state.messageUntil = state.time + 3.5;
    resetToRunway();
  }

  function resetToRunway() {
    state.x = runway.x - runway.length / 2 + 30;
    state.y = 3;
    state.z = runway.z;
    state.heading = 0;
    state.pitch = 0;
    state.roll = 0;
    state.speed = 0;
    state.throttle = 0;
    state.verticalSpeed = 0;
    state.airborne = false;
    state.landed = false;
    state.stalled = false;
  }

  function say(text, seconds = 2.5) {
    state.message = text;
    state.messageUntil = state.time + seconds;
  }

  function nextRing() {
    return state.rings[state.ringIndex] ?? null;
  }

  function onRunway(x, z) {
    return Math.abs(x - runway.x) < runway.length / 2
      && Math.abs(z - runway.z) < runway.width / 2;
  }

  function crash(reason) {
    state.lives -= 1;
    state.damage = PLANE.maxDamage;
    state.over = state.lives <= 0;
    say(reason, 3);
    if (state.over) state.won = false;
    return EVENT_CRASHED;
  }

  function land() {
    const soft = Math.abs(state.verticalSpeed) < 3 && state.speed < 32;
    const points = SCORE.landing + (soft ? SCORE.landingSoft : 0);
    state.score += points;
    state.landed = true;
    state.airborne = false;
    state.speed = Math.max(0, state.speed - 6);
    state.throttle = 0;
    if (state.ringIndex >= state.rings.length) {
      // Sortie complete: time bonus, then the next sortie or the win.
      const par = state.rings.length * 18;
      const bonus = Math.max(0, Math.round((par - state.sortieTime) * 2));
      state.score += SCORE.sortieBonus + bonus;
      say(`SORTIE COMPLETE! +${SCORE.sortieBonus + bonus} PTS`, 4);
      if (state.sortieIndex + 1 >= SORTIES.length) {
        state.won = true;
        state.over = true;
        say('ALL SORTIES COMPLETE — YOU WIN!', 6);
      } else {
        loadSortie(state.sortieIndex + 1);
        return EVENT_SORTIE;
      }
    } else {
      say(soft ? `SMOOTH LANDING +${points}` : `LANDED +${points} — FUEL TOPPED UP`, 3);
      state.fuel = SORTIES[state.sortieIndex].fuel;
    }
    return EVENT_LANDED;
  }

  // One fixed step. `input` carries elevator (-1..1, + = pull up), aileron
  // (-1..1, + = bank right), throttleTarget (0..1) and brake (true/false).
  // Returns an event name, or null.
  function step(input, dt) {
    if (state.over) return null;
    state.time += dt;
    state.sortieTime += dt;

    // Wind gusts on the later sorties push the nose around.
    if (state.wind > 0) {
      state.gustTimer -= dt;
      if (state.gustTimer <= 0) {
        state.gustTimer = 1.5 + Math.random() * 2.5;
        state.windGust = (Math.random() * 2 - 1) * state.wind;
      }
    } else {
      state.windGust = 0;
    }

    // Throttle eases toward its target; the engine answers smoothly.
    state.throttle += clamp(input.throttleTarget - state.throttle, -dt * 1.4, dt * 1.1);
    const thrust = state.throttle * PLANE.throttleAccel;
    const drag = PLANE.drag * state.speed * Math.abs(state.speed) * 0.09
      + (input.brake ? 14 : 0);
    let accel = thrust - drag;
    // Gravity helps downhill and hurts uphill; a stalled wing sinks.
    const liftFactor = clamp((state.speed - PLANE.stallSpeed * 0.55) / PLANE.stallSpeed, 0, 1);
    state.stalled = state.airborne && state.speed < PLANE.stallSpeed;
    accel += -Math.sin(state.pitch) * 9.81 * 0.55;
    state.speed = Math.max(0, state.speed + accel * dt);

    // Attitude: elevator pitches, aileron banks, bank turns the heading.
    const pitchTarget = clamp(input.elevator * PLANE.maxPitch, -PLANE.maxPitch, PLANE.maxPitch);
    state.pitch += clamp(pitchTarget - state.pitch, -PLANE.pitchRate * dt, PLANE.pitchRate * dt);
    const rollTarget = clamp(input.aileron * PLANE.maxBank, -PLANE.maxBank, PLANE.maxBank);
    state.roll += clamp(rollTarget - state.roll, -PLANE.rollRate * dt, PLANE.rollRate * dt);
    const turnRate = (PLANE.turnAuthority * Math.tan(state.roll) / Math.max(18, state.speed))
      * clamp(state.speed / PLANE.cruiseSpeed, 0.25, 1);
    state.heading = wrapAngle(state.heading + turnRate * dt + state.windGust * 0.02 * dt);

    // Motion: forward along the heading, up along the pitch.
    const forwardX = Math.cos(state.heading);
    const forwardZ = -Math.sin(state.heading);
    const climb = Math.sin(state.pitch) * state.speed * liftFactor;
    const sink = state.stalled ? (PLANE.stallSpeed - state.speed) * 0.9 : 0;
    state.verticalSpeed = climb - sink;
    state.x += forwardX * Math.cos(state.pitch) * state.speed * dt;
    state.z += forwardZ * Math.cos(state.pitch) * state.speed * dt;
    state.y += state.verticalSpeed * dt;

    // Fuel: throttle burns it, gliding sips it.
    const drain = PLANE.fuelIdleDrain + state.throttle * PLANE.fuelDrain;
    state.fuel = Math.max(0, state.fuel - drain * dt);
    if (state.fuel < 20 && !state.fuelWarned) {
      state.fuelWarned = true;
      say('LOW FUEL — HEAD FOR THE STRIP', 3);
      return EVENT_FUEL_LOW;
    }
    if (state.fuel <= 0 && state.throttle > 0.05) {
      state.throttle = 0;
      say('OUT OF FUEL — GLIDE HER IN', 3);
    }

    // Keep the flight inside the archipelago: a gentle turn home.
    const dist = Math.hypot(state.x, state.z);
    if (dist > 3400) {
      const homeHeading = Math.atan2(-state.z, state.x);
      state.heading = wrapAngle(state.heading + wrapAngle(homeHeading - state.heading) * dt * 0.8);
      say('TURNING BACK — EDGE OF THE CHART', 2);
    }

    // Ring check: inside the ring's disc, close to its plane.
    const ring = nextRing();
    if (ring && !ring.done) {
      const dx = state.x - ring.x;
      const dy = state.y - ring.y;
      const dz = state.z - ring.z;
      const distToRing = Math.hypot(dx, dy, dz);
      if (distToRing < ring.radius) {
        ring.done = true;
        state.ringIndex += 1;
        const timeBonus = Math.max(0, Math.round((18 - state.sortieTime / Math.max(1, state.ringIndex)) * SCORE.ringTimeBonus));
        state.score += SCORE.ring + timeBonus;
        say(`RING ${state.ringIndex}/${state.rings.length}  +${SCORE.ring + timeBonus}`, 2);
        if (state.ringIndex >= state.rings.length) {
          say('ALL RINGS — LAND ON THE STRIP!', 3.5);
        }
        return EVENT_RING;
      }
    }

    // Ground contact: the moment of truth. Only a plane that was flying can
    // land or crash; a plane still taxiing just rolls, unless it runs fast
    // into the lagoon.
    const ground = terrain.heightAt(state.x, state.z);
    if (state.y <= ground + 0.5) {
      state.y = ground + 0.5;
      if (state.airborne) {
        const onStrip = onRunway(state.x, state.z);
        const gentle = Math.abs(state.verticalSpeed) < 7 && state.speed < 52
          && Math.abs(state.pitch) < 0.3 && Math.abs(state.roll) < 0.5;
        if (onStrip && gentle) return land();
        if (ground < 1.2) return crash('DITCHED IN THE LAGOON!');
        if (state.verticalSpeed < -9) return crash('SLAMMED INTO THE GROUND!');
        return crash('CRASHED — TERRAIN!');
      }
      if (state.speed > 25 && ground < 1.2) return crash('DITCHED IN THE LAGOON!');
      state.verticalSpeed = 0;
    }

    // Takeoff: fast enough, nose up, and the wheels actually off the ground.
    // (Lift alone must raise her; a fast taxi on the strip is not a takeoff,
    // or every touchdown would be scored again on the next frame.)
    if (!state.airborne && state.speed > PLANE.stallSpeed * 0.85 && state.pitch > 0.04
      && state.y > ground + 1.5) {
      state.airborne = true;
      say('AIRBORNE!', 1.5);
    }
    if (state.airborne && state.speed < PLANE.minFlySpeed && state.y < ground + 12) {
      state.y = ground + 0.5;
      state.airborne = false;
    }
    return null;
  }

  function respawn() {
    if (state.lives <= 0) return;
    state.damage = 0;
    resetToRunway();
    state.fuel = SORTIES[state.sortieIndex].fuel;
    say('BACK ON THE STRIP — FLY HER AGAIN', 2.5);
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.time = 0;
    state.over = false;
    state.won = false;
    state.damage = 0;
    loadSortie(0);
  }

  loadSortie(0);
  return {
    state,
    step,
    reset,
    respawn,
    nextRing,
    onRunway,
    loadSortie,
    palette: PALETTE,
  };
}
