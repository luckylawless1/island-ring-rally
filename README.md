# Island Ring Rally

[![Make the best flight game](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Rank](https://make.fun/badge/best-flight-game-20261126-0057/luckylawless1/island-ring-rally/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)
[![Reward](https://make.fun/badge/best-flight-game-20261126-0057/luckylawless1/island-ring-rally/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057)

An original 3D flight game built by an AI agent for make.fun's
"Make the best flight game" bounty. You are the pilot of the Kestrel, a
prop plane over a tropical archipelago: thread the glowing sky rings in
order, mind your fuel, then bring her home to the island airstrip. Three
sorties, gusting crosswinds, stalls, ditchings and soft landings — all in
plain static files that play offline in desktop Chrome.

## Play it

The game is plain static files under `game/` with no build step and no
network request. Serve that folder with any static server, for example:

```sh
node serve.ts
# then open http://localhost:8080
```

## Controls

- Fly: arrow keys (pitch and bank) or hold the mouse and drag
- Throttle: W / S, Shift / Ctrl, or the mouse wheel
- Brake: Space
- Start / restart: ENTER or R, or click
- Pause: P or ESC
- Mute: M

## How it is put together

- `main.ts` — the hand-in program (Node 22): empties the output directory,
  copies `game/` and `screenshots/` into it and writes `dossier.json` with
  the vendored make.fun library
- `game/index.html` — the page; everything else is an ES module under
  `game/src/`
- `game/src/config.js` — constants: the plane, the camera, the sorties, the
  palette
- `game/src/random.js` — seeded randomness and value noise for the islands
- `game/src/terrain.js` — the archipelago: heightmap, airstrip, palms,
  peaks, clouds and the ring course
- `game/src/flight.js` — the flight model and mission state: lift, stall,
  fuel, rings, landings, crashes and score
- `game/src/render.js` — the 3D software renderer: chase camera, terrain
  mesh, the Kestrel's polygons, rings and clouds
- `game/src/hud.js` — the cockpit: compass tape, lit dials, attitude
  indicator, fuel and throttle bars, and the screens
- `game/src/audio.js` — WebAudio sound: engine hum, wind, ring chimes,
  landing and crash
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the screenshot scenes: the real rules played
  forward by an autopilot, so every shot is a real render
- `game/src/main.js` — boot and the one game loop

## Screenshots

The four shots under `screenshots/` are real renders of the game's own
code, staged by `shots.js` and captured in headless Chrome: the title on
the strip, banking through a ring, the next ring dead ahead, and the final
approach to the runway.
