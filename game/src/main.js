// Boot and the one loop: input is read every frame, the flight advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens: title,
// play, paused, crashed and over. Sound starts on the first gesture.
//
// ?seed=N fixes the island layout. ?shot=start|flight|rings|landing (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createTerrain } from './terrain.js';
import { createFlight, EVENT_CRASHED, EVENT_LANDED, EVENT_RING, EVENT_SORTIE } from './flight.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createHud } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const terrain = createTerrain(seed);
const flight = createFlight(terrain);
const renderer = createRenderer(canvas, terrain);
const hud = createHud(canvas);
const audio = createAudio();
const input = createInput(canvas);

let screen = 'title';
let best = readBest();
let crashShownAt = 0;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit.
  }
}

function announce(message) {
  status.textContent = message;
}

function startGame() {
  audio.ensure();
  flight.reset();
  screen = 'play';
  announce('Flying. Thread the rings, then land on the strip.');
}

function handleEvent(event) {
  if (event === EVENT_RING) audio.ring();
  if (event === EVENT_LANDED || event === EVENT_SORTIE) audio.land();
  if (event === EVENT_CRASHED) {
    audio.crash();
    crashShownAt = performance.now();
    screen = 'crashed';
    announce(`${flight.state.message} Score ${flight.state.score}.`);
  }
}

function runShot(name) {
  const staged = stageShot(name, flight);
  screen = staged.screen;
  let painted = 0;
  function paint() {
    const basis = renderer.draw(staged.state);
    hud.draw(staged.state, staged.screen, best, basis);
    if (staged.screen === 'title') hud.title(staged.state, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const actions = input.takeActions();

    for (const action of actions) {
      if (action === ACTION_MUTE) {
        const muted = audio.toggleMute();
        announce(muted ? 'Sound off.' : 'Sound on.');
      }
      if (action === ACTION_PAUSE && (screen === 'play' || screen === 'paused')) {
        screen = screen === 'play' ? 'paused' : 'play';
        announce(screen === 'paused' ? 'Paused.' : 'Flying.');
      }
      if (action === ACTION_CONFIRM) {
        audio.ensure();
        audio.click();
        if (screen === 'title') startGame();
        else if (screen === 'crashed' && now - crashShownAt > 900 && flight.state.lives > 0) {
          flight.respawn();
          screen = 'play';
        } else if (screen === 'over') startGame();
      }
      if (action === ACTION_RESTART && (screen === 'over' || screen === 'crashed' || screen === 'play')) {
        startGame();
      }
    }

    if (screen === 'play') {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        const event = flight.step(input.read(), STEP);
        if (event) handleEvent(event);
        accumulator -= STEP;
        if (flight.state.over) {
          screen = 'over';
          if (flight.state.score > best) {
            best = flight.state.score;
            saveBest(best);
          }
          announce(`Game over. Score ${flight.state.score}. Best ${best}.`);
          break;
        }
      }
      audio.update(flight.state.throttle, flight.state.speed, flight.state.airborne);
    }

    const basis = renderer.draw(flight.state);
    hud.draw(flight.state, screen, best, basis);
    if (screen === 'title') hud.title(flight.state, best);
    if (screen === 'paused') hud.paused(flight.state);
    if (screen === 'crashed') hud.crashed(flight.state);
    if (screen === 'over') hud.over(flight.state, best);
  }

  requestAnimationFrame(frame);
}

// A read-only handle for play-testing (headless or by hand): the live flight
// state and the current screen, so a test can prove the game really plays.
window.__game = {
  flight,
  screen: () => screen,
  best: () => best,
};

if (shot) runShot(shot);
else runGame();
