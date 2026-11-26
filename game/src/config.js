// Island Ring Rally — shared constants: sizes, speeds, colours and tuning.
// One place for every number the other modules agree on, so a tweak here
// retunes the whole game.
export const STEP = 1 / 60;
export const BEST_KEY = 'island-ring-rally-best';

// World: metres. Sea level is y = 0; the main island sits near the origin.
export const WORLD = {
  seaLevel: 0,
  // The flat airstrip on the main island, along the +X axis.
  runway: { x: -40, z: -40, length: 620, width: 44, heading: 0 },
  startHeading: 0,
  startSpeed: 0,
};

// The Kestrel prop plane: what it can do and how it feels.
export const PLANE = {
  maxSpeed: 72, // m/s, about 140 kt
  cruiseSpeed: 46,
  stallSpeed: 21,
  minFlySpeed: 16,
  throttleAccel: 26, // m/s^2 at full throttle
  drag: 0.06, // 1/s, quadratic-ish drag on speed
  pitchRate: 0.85, // rad/s at full elevator
  rollRate: 1.9, // rad/s at full aileron
  maxBank: 1.15, // rad, about 66 degrees
  maxPitch: 0.62,
  turnAuthority: 9.81, // g, for banked turns
  climbFactor: 1.0,
  fuelCapacity: 100,
  fuelDrain: 0.55, // units/s at full throttle
  fuelIdleDrain: 0.06,
  maxDamage: 100,
};

// Camera: chase position behind and above the plane.
export const CAMERA = {
  distance: 26,
  height: 7.5,
  fov: 68, // degrees, vertical
  near: 0.5,
  rollFollow: 0.45, // how much of the plane's bank the camera takes
};

// Missions: three sorties, each a ring course that ends on the runway.
export const SORTIES = [
  {
    name: 'SORTIE 1 — RING RUN',
    brief: 'Thread all 6 sky rings, then land on the island strip.',
    rings: 6,
    fuel: 100,
    wind: 0,
    timeBonus: 120,
  },
  {
    name: 'SORTIE 2 — ISLAND HOP',
    brief: 'Eight rings across the lagoon, then bring her home.',
    rings: 8,
    fuel: 100,
    wind: 1.5,
    timeBonus: 180,
  },
  {
    name: 'SORTIE 3 — STORM RUN',
    brief: 'Ten rings in a gusting crosswind. Fuel is tight. Fly clean.',
    rings: 10,
    fuel: 85,
    wind: 3.5,
    timeBonus: 260,
  },
];

export const SCORE = {
  ring: 250,
  ringTimeBonus: 2, // per second under par, per ring
  landing: 500,
  landingSoft: 300, // extra for a gentle touchdown
  sortieBonus: 400,
};

export const LIVES = 3;

// Palette: one warm tropical style for sky, sea, sand and grass.
export const PALETTE = {
  skyTop: '#2f6fd0',
  skyMid: '#7db3e8',
  skyLow: '#cfe8f7',
  sun: '#fff3c4',
  seaDeep: '#0d4f8a',
  seaShallow: '#2fa8c9',
  sand: '#e8d49a',
  grass: '#5da244',
  grassDark: '#478235',
  forest: '#2f6b2a',
  rock: '#8a7f72',
  snow: '#f4f7f9',
  runway: '#3a3f46',
  runwayLine: '#f2f2e8',
  ringNext: '#ffc233',
  ringDone: '#37e08a',
  ringTodo: '#37c8e0',
  planeCream: '#f7ead0',
  planeTeal: '#0f7d7a',
  planeRed: '#d8443a',
  hudAmber: '#ffb347',
  hudGreen: '#7dff9a',
  hudRed: '#ff5a4e',
  panel: 'rgba(10, 18, 30, 0.82)',
};
