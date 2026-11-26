// The 3D view: a small software renderer on one 2D canvas. It projects the
// archipelago (sea, islands, peaks, palms, clouds, the strip and the rings)
// and the Kestrel herself, painter-sorted, from a chase camera that follows
// the plane's bank. No library, no WebGL, no network — just canvas paths.
import { CAMERA, PALETTE } from './config.js';

const TAU = Math.PI * 2;
const SUN_DIR = { x: 0.55, y: 0.62, z: -0.55 };

function dot(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function normalise(v) {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

// The Kestrel, built from flat-shaded polygons in plane-local space:
// x right, y up, z toward the tail. Nose at z = -4.6, tail at z = +4.2.
function buildPlanePolys() {
  const polys = [];
  function quad(a, b, c, d, colour, shade) {
    polys.push({ points: [a, b, c, d], colour, shade });
  }
  function tri(a, b, c, colour, shade) {
    polys.push({ points: [a, b, c], colour, shade });
  }
  // Fuselage: tapered sections from nose to tail.
  const S = [
    { z: -4.6, w: 0.10, h: 0.10 },
    { z: -4.0, w: 0.42, h: 0.46 },
    { z: -3.2, w: 0.62, h: 0.66 },
    { z: -0.5, w: 0.70, h: 0.78 },
    { z: 2.0, w: 0.58, h: 0.66 },
    { z: 3.4, w: 0.34, h: 0.44 },
    { z: 4.2, w: 0.10, h: 0.30 },
  ];
  const C = PALETTE.planeCream;
  const T = PALETTE.planeTeal;
  for (let i = 0; i < S.length - 1; i += 1) {
    const s0 = S[i];
    const s1 = S[i + 1];
    // Top face, left face, right face, bottom face.
    quad({ x: -s0.w, y: s0.h, z: s0.z }, { x: s0.w, y: s0.h, z: s0.z },
      { x: s1.w, y: s1.h, z: s1.z }, { x: -s1.w, y: s1.h, z: s1.z }, C, 1.0);
    quad({ x: -s0.w, y: s0.h, z: s0.z }, { x: -s1.w, y: s1.h, z: s1.z },
      { x: -s1.w, y: -s1.h, z: s1.z }, { x: -s0.w, y: -s0.h, z: s0.z }, T, 0.82);
    quad({ x: s0.w, y: s0.h, z: s0.z }, { x: s0.w, y: -s0.h, z: s0.z },
      { x: s1.w, y: -s1.h, z: s1.z }, { x: s1.w, y: s1.h, z: s1.z }, T, 0.82);
    quad({ x: -s0.w, y: -s0.h, z: s0.z }, { x: -s1.w, y: -s1.h, z: s1.z },
      { x: s1.w, y: -s1.h, z: s1.z }, { x: s0.w, y: -s0.h, z: s0.z }, C, 0.62);
  }
  tri({ x: 0, y: 0.10, z: -4.6 }, { x: -0.10, y: -0.10, z: -4.6 }, { x: 0.10, y: -0.10, z: -4.6 }, PALETTE.planeRed, 1.0);
  // Canopy: a blue glasshouse over the cockpit.
  quad({ x: -0.45, y: 0.55, z: -2.2 }, { x: 0.45, y: 0.55, z: -2.2 },
    { x: 0.38, y: 1.02, z: -0.9 }, { x: -0.38, y: 1.02, z: -0.9 }, '#7ec8e8', 1.0);
  quad({ x: -0.45, y: 0.55, z: -2.2 }, { x: -0.38, y: 1.02, z: -0.9 },
    { x: -0.38, y: 1.02, z: -0.9 }, { x: -0.45, y: 0.55, z: -0.9 }, '#5aa8d0', 0.9);
  quad({ x: 0.45, y: 0.55, z: -2.2 }, { x: 0.45, y: 0.55, z: -0.9 },
    { x: 0.38, y: 1.02, z: -0.9 }, { x: 0.38, y: 1.02, z: -0.9 }, '#5aa8d0', 0.9);
  // Main wing: low wing, slight dihedral, red tips.
  quad({ x: -5.5, y: -0.28, z: -1.5 }, { x: -0.7, y: -0.18, z: -1.5 },
    { x: -0.7, y: -0.18, z: 0.7 }, { x: -5.5, y: -0.28, z: 0.7 }, C, 1.0);
  quad({ x: 0.7, y: -0.18, z: -1.5 }, { x: 5.5, y: -0.28, z: -1.5 },
    { x: 5.5, y: -0.28, z: 0.7 }, { x: 0.7, y: -0.18, z: 0.7 }, C, 1.0);
  quad({ x: -5.5, y: -0.28, z: -1.5 }, { x: -4.7, y: -0.28, z: -1.5 },
    { x: -4.7, y: -0.28, z: 0.7 }, { x: -5.5, y: -0.28, z: 0.7 }, PALETTE.planeRed, 1.0);
  quad({ x: 4.7, y: -0.28, z: -1.5 }, { x: 5.5, y: -0.28, z: -1.5 },
    { x: 5.5, y: -0.28, z: 0.7 }, { x: 4.7, y: -0.28, z: 0.7 }, PALETTE.planeRed, 1.0);
  // Tailplane and fin.
  quad({ x: -2.1, y: 0.05, z: 2.9 }, { x: -0.3, y: 0.05, z: 2.9 },
    { x: -0.3, y: 0.05, z: 4.0 }, { x: -2.1, y: 0.05, z: 4.0 }, C, 1.0);
  quad({ x: 0.3, y: 0.05, z: 2.9 }, { x: 2.1, y: 0.05, z: 2.9 },
    { x: 2.1, y: 0.05, z: 4.0 }, { x: 0.3, y: 0.05, z: 4.0 }, C, 1.0);
  quad({ x: 0, y: 0.2, z: 2.9 }, { x: 0, y: 1.7, z: 3.6 },
    { x: 0, y: 1.7, z: 4.2 }, { x: 0, y: 0.2, z: 4.2 }, PALETTE.planeRed, 0.9);
  // Propeller disc (translucent) and spinner.
  const disc = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU;
    disc.push({ x: Math.cos(a) * 1.55, y: Math.sin(a) * 1.55, z: -4.75 });
  }
  polys.push({ points: disc, colour: 'rgba(200, 210, 220, 0.28)', shade: 1 });
  tri({ x: 0, y: 0.18, z: -4.85 }, { x: -0.18, y: -0.18, z: -4.85 }, { x: 0.18, y: -0.18, z: -4.85 }, PALETTE.planeRed, 1.0);
  // Landing gear: two wheels and struts.
  quad({ x: -1.05, y: -0.75, z: -0.9 }, { x: -0.85, y: -0.75, z: -0.9 },
    { x: -0.85, y: -1.35, z: -0.9 }, { x: -1.05, y: -1.35, z: -0.9 }, '#22262b', 0.8);
  quad({ x: 0.85, y: -0.75, z: -0.9 }, { x: 1.05, y: -0.75, z: -0.9 },
    { x: 1.05, y: -1.35, z: -0.9 }, { x: 0.85, y: -1.35, z: -0.9 }, '#22262b', 0.8);
  return polys;
}

export function createRenderer(canvas, terrain) {
  const ctx = canvas.getContext('2d');
  const planePolys = buildPlanePolys();
  let width = 0;
  let height = 0;
  let focal = 600;

  function resize() {
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    focal = (height / 2) / Math.tan(((CAMERA.fov / 2) * Math.PI) / 180);
  }
  resize();
  window.addEventListener('resize', resize);

  // Camera basis from the plane's attitude: forward, right and up, with the
  // camera taking part of the bank so the horizon tilts but never spins.
  function cameraBasis(state) {
    const h = state.heading;
    const p = state.pitch;
    const r = state.roll;
    const planeFwd = { x: Math.cos(h) * Math.cos(p), y: Math.sin(p), z: -Math.sin(h) * Math.cos(p) };
    const upWorld = { x: 0, y: 1, z: 0 };
    const right0 = normalise(cross(planeFwd, upWorld));
    const up0 = cross(right0, planeFwd);
    // The camera looks a touch below the plane's nose: more ground in frame,
    // the plane sits a little high, and her shadow stays visible while low.
    const tilt = 0.12;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const fwd = {
      x: planeFwd.x * cosT - up0.x * sinT,
      y: planeFwd.y * cosT - up0.y * sinT,
      z: planeFwd.z * cosT - up0.z * sinT,
    };
    const up = {
      x: up0.x * cosT + planeFwd.x * sinT,
      y: up0.y * cosT + planeFwd.y * sinT,
      z: up0.z * cosT + planeFwd.z * sinT,
    };
    const right = right0;
    const a = r * CAMERA.rollFollow;
    const cosA = Math.cos(a);
    const sinA = Math.sin(a);
    const camRight = {
      x: right.x * cosA - up.x * sinA,
      y: right.y * cosA - up.y * sinA,
      z: right.z * cosA - up.z * sinA,
    };
    const camUp = {
      x: up.x * cosA + right.x * sinA,
      y: up.y * cosA + right.y * sinA,
      z: up.z * cosA + right.z * sinA,
    };
    // Plane basis (full roll) for the aircraft model: untilted, so the
    // camera's look-down never tips the Kestrel herself.
    const planeRight = {
      x: right0.x * Math.cos(r) - up0.x * Math.sin(r),
      y: right0.y * Math.cos(r) - up0.y * Math.sin(r),
      z: right0.z * Math.cos(r) - up0.z * Math.sin(r),
    };
    const planeUp = {
      x: up0.x * Math.cos(r) + right0.x * Math.sin(r),
      y: up0.y * Math.cos(r) + right0.y * Math.sin(r),
      z: up0.z * Math.cos(r) + right0.z * Math.sin(r),
    };
    const camPos = {
      x: state.x - planeFwd.x * CAMERA.distance + up0.x * CAMERA.height,
      y: state.y - planeFwd.y * CAMERA.distance + up0.y * CAMERA.height,
      z: state.z - planeFwd.z * CAMERA.distance + up0.z * CAMERA.height,
    };
    return { fwd, planeFwd, right: camRight, up: camUp, planeRight, planeUp, camPos };
  }

  function project(point, basis) {
    const d = { x: point.x - basis.camPos.x, y: point.y - basis.camPos.y, z: point.z - basis.camPos.z };
    const cx = dot(d, basis.right);
    const cy = dot(d, basis.up);
    const cz = dot(d, basis.fwd);
    if (cz < CAMERA.near) return null;
    return {
      x: width / 2 + (cx / cz) * focal,
      y: height / 2 - (cy / cz) * focal,
      depth: cz,
      scale: focal / cz,
    };
  }

  function shadeColour(hex, factor) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
    const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
    const b = Math.min(255, Math.round((n & 255) * factor));
    return `rgb(${r},${g},${b})`;
  }

  function drawSky(basis) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(0.78, PALETTE.skyLow);
    grad.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    // The sun: a warm disc far along its direction.
    const sunPoint = {
      x: basis.camPos.x + SUN_DIR.x * 4000,
      y: basis.camPos.y + SUN_DIR.y * 4000,
      z: basis.camPos.z + SUN_DIR.z * 4000,
    };
    const sun = project(sunPoint, basis);
    if (sun) {
      const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 90);
      glow.addColorStop(0, 'rgba(255, 243, 196, 0.95)');
      glow.addColorStop(0.25, 'rgba(255, 243, 196, 0.45)');
      glow.addColorStop(1, 'rgba(255, 243, 196, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sun.x - 90, sun.y - 90, 180, 180);
    }
  }

  function drawSea(basis) {
    // Horizon line: two far points at sea level, left and right of the view.
    const far = 6000;
    const left = project({
      x: basis.camPos.x + basis.fwd.x * far - basis.right.x * far,
      y: 0,
      z: basis.camPos.z + basis.fwd.z * far - basis.right.z * far,
    }, basis);
    const right = project({
      x: basis.camPos.x + basis.fwd.x * far + basis.right.x * far,
      y: 0,
      z: basis.camPos.z + basis.fwd.z * far + basis.right.z * far,
    }, basis);
    const horizonY = left && right ? (left.y + right.y) / 2 : height * 0.55;
    const grad = ctx.createLinearGradient(0, horizonY, 0, height);
    grad.addColorStop(0, PALETTE.seaShallow);
    grad.addColorStop(0.35, '#1a7fb0');
    grad.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = grad;
    ctx.beginPath();
    if (left && right) {
      ctx.moveTo(-20, left.y + (left.y - right.y) * 0.1);
      ctx.lineTo(width + 20, right.y + (right.y - left.y) * 0.1);
    } else {
      ctx.moveTo(-20, horizonY);
      ctx.lineTo(width + 20, horizonY);
    }
    ctx.lineTo(width + 20, height + 20);
    ctx.lineTo(-20, height + 20);
    ctx.closePath();
    ctx.fill();
    // Sun glint on the water, under the sun.
    const glintX = width * 0.68;
    const glint = ctx.createLinearGradient(glintX - 130, 0, glintX + 130, 0);
    glint.addColorStop(0, 'rgba(255, 243, 196, 0)');
    glint.addColorStop(0.5, 'rgba(255, 243, 196, 0.20)');
    glint.addColorStop(1, 'rgba(255, 243, 196, 0)');
    ctx.fillStyle = glint;
    ctx.fillRect(glintX - 130, horizonY, 260, height - horizonY);
    return horizonY;
  }

  // Painter's list for the world: every entry has a depth and a draw call.
  function drawWorld(state, basis) {
    const items = [];
    const px = state.x;
    const pz = state.z;
    const cell = 100;
    const half = 16;
    const startX = Math.floor((px - half * cell) / cell) * cell;
    const startZ = Math.floor((pz - half * cell) / cell) * cell;

    // Terrain quads around the plane.
    for (let ix = 0; ix < half * 2; ix += 1) {
      for (let iz = 0; iz < half * 2; iz += 1) {
        const x0 = startX + ix * cell;
        const z0 = startZ + iz * cell;
        const h00 = terrain.heightAt(x0, z0);
        if (h00 < 0.4) continue; // water is the sea fill
        const h10 = terrain.heightAt(x0 + cell, z0);
        const h01 = terrain.heightAt(x0, z0 + cell);
        const h11 = terrain.heightAt(x0 + cell, z0 + cell);
        const hAvg = (h00 + h10 + h01 + h11) / 4;
        const slope = (Math.abs(h10 - h00) + Math.abs(h01 - h00)) / cell;
        const cx = x0 + cell / 2 - basis.camPos.x;
        const cy = hAvg - basis.camPos.y;
        const cz = z0 + cell / 2 - basis.camPos.z;
        const depth = cx * basis.fwd.x + cy * basis.fwd.y + cz * basis.fwd.z;
        if (depth < 8) continue;
        items.push({
          depth,
          draw() {
            const p00 = project({ x: x0, y: h00, z: z0 }, basis);
            const p10 = project({ x: x0 + cell, y: h10, z: z0 }, basis);
            const p11 = project({ x: x0 + cell, y: h11, z: z0 + cell }, basis);
            const p01 = project({ x: x0, y: h01, z: z0 + cell }, basis);
            if (!p00 || !p10 || !p11 || !p01) return;
            // Patchy light: a little noise per quad so the grass is not flat.
            const patch = 0.9 + 0.1 * Math.abs(Math.sin(x0 * 0.021 + z0 * 0.017) * Math.cos(x0 * 0.013 - z0 * 0.029));
            ctx.fillStyle = shadeColour(terrain.groundColour(hAvg, slope), (0.92 + Math.min(0.08, slope * 0.1)) * patch);
            ctx.beginPath();
            ctx.moveTo(p00.x, p00.y);
            ctx.lineTo(p10.x, p10.y);
            ctx.lineTo(p11.x, p11.y);
            ctx.lineTo(p01.x, p01.y);
            ctx.closePath();
            ctx.fill();
          },
        });
      }
    }

    // The airstrip: asphalt, edge lines, centre dashes and thresholds.
    // Drawn as a post-pass after the sorted world, so the flat terrain quads
    // beneath it can never paint over it. The strip is drawn in segments:
    // its near end can sit behind the chase camera, and one bad corner must
    // never hide the whole runway.
    function drawRunway() {
      const rw = terrain.runway;
      const y = 2.6;
      const x0 = rw.x - rw.length / 2;
      const x1 = rw.x + rw.length / 2;
      const z0 = rw.z - rw.width / 2;
      const z1 = rw.z + rw.width / 2;
      function quad4(ax, az, bx, bz, fill) {
        const a = project({ x: ax, y: y + 0.15, z: az }, basis);
        const b = project({ x: bx, y: y + 0.15, z: az }, basis);
        const c = project({ x: bx, y: y + 0.15, z: bz }, basis);
        const d = project({ x: ax, y: y + 0.15, z: bz }, basis);
        if (!a || !b || !c || !d) return;
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.closePath();
        ctx.fill();
      }
      const segments = 10;
      const segLen = (x1 - x0) / segments;
      for (let i = 0; i < segments; i += 1) {
        quad4(x0 + i * segLen, z0, x0 + (i + 1) * segLen, z1, PALETTE.runway);
      }
      // Centre dashes.
      for (let x = x0 + 20; x < x1 - 20; x += 46) {
        quad4(x, rw.z - 1.6, x + 24, rw.z + 1.6, PALETTE.runwayLine);
      }
      // Threshold bars at both ends.
      for (const tx of [x0 + 8, x1 - 8]) {
        for (let k = -2; k <= 2; k += 1) {
          quad4(tx - 6, rw.z + k * 6 - 1.5, tx + 6, rw.z + k * 6 + 1.5, PALETTE.runwayLine);
        }
      }
    }

    // Peaks: big cones with a snow cap.
    for (const peak of terrain.peaks) {
      const depth = Math.hypot(peak.x - basis.camPos.x, peak.z - basis.camPos.z);
      items.push({
        depth,
        draw() {
          const baseY = terrain.heightAt(peak.x, peak.z);
          const tip = project({ x: peak.x, y: baseY + peak.height, z: peak.z }, basis);
          const left = project({ x: peak.x - peak.base, y: baseY, z: peak.z }, basis);
          const right = project({ x: peak.x + peak.base, y: baseY, z: peak.z }, basis);
          if (!tip || !left || !right) return;
          ctx.fillStyle = PALETTE.rock;
          ctx.beginPath();
          ctx.moveTo(tip.x, tip.y);
          ctx.lineTo(left.x, left.y);
          ctx.lineTo(right.x, right.y);
          ctx.closePath();
          ctx.fill();
          const snowY = baseY + peak.height * 0.62;
          const snowTip = tip;
          const snowLeft = project({
            x: peak.x - peak.base * 0.38, y: snowY, z: peak.z,
          }, basis);
          const snowRight = project({
            x: peak.x + peak.base * 0.38, y: snowY, z: peak.z,
          }, basis);
          if (!snowLeft || !snowRight) return;
          ctx.fillStyle = PALETTE.snow;
          ctx.beginPath();
          ctx.moveTo(snowTip.x, snowTip.y);
          ctx.lineTo(snowLeft.x, snowLeft.y);
          ctx.lineTo(snowRight.x, snowRight.y);
          ctx.closePath();
          ctx.fill();
        },
      });
    }

    // Palms: a trunk line and a green triangle, billboarded.
    for (const tree of terrain.trees) {
      const dx = tree.x - basis.camPos.x;
      const dz = tree.z - basis.camPos.z;
      const depth = dx * basis.fwd.x + dz * basis.fwd.z;
      if (depth < 6 || depth > 1400) continue;
      items.push({
        depth,
        draw() {
          const base = project({ x: tree.x, y: tree.h, z: tree.z }, basis);
          const top = project({ x: tree.x + tree.lean * tree.size, y: tree.h + tree.size, z: tree.z }, basis);
          if (!base || !top) return;
          const w = Math.max(2, base.scale * tree.size * 0.45);
          ctx.strokeStyle = '#6b4a2a';
          ctx.lineWidth = Math.max(1, base.scale * 0.9);
          ctx.beginPath();
          ctx.moveTo(base.x, base.y);
          ctx.lineTo(top.x, top.y);
          ctx.stroke();
          ctx.fillStyle = PALETTE.forest;
          ctx.beginPath();
          ctx.moveTo(top.x - w, top.y + w * 0.35);
          ctx.lineTo(top.x, top.y - w * 0.55);
          ctx.lineTo(top.x + w, top.y + w * 0.35);
          ctx.closePath();
          ctx.fill();
        },
      });
    }

    // Rings: glowing circles on the course, the next one gold and beamed.
    state.rings.forEach((ring, index) => {
      const dx = ring.x - basis.camPos.x;
      const dy = ring.y - basis.camPos.y;
      const dz = ring.z - basis.camPos.z;
      const depth = dx * basis.fwd.x + dy * basis.fwd.y + dz * basis.fwd.z;
      if (depth < 4) return;
      const isNext = index === state.ringIndex;
      const colour = ring.done ? PALETTE.ringDone : isNext ? PALETTE.ringNext : PALETTE.ringTodo;
      items.push({
        depth,
        draw() {
          const n = { x: Math.cos(ring.heading), y: 0, z: -Math.sin(ring.heading) };
          const u = normalise(cross({ x: 0, y: 1, z: 0 }, n));
          const v = cross(n, u);
          const pts = [];
          let visible = true;
          for (let i = 0; i <= 20; i += 1) {
            const a = (i / 20) * TAU;
            const p = project({
              x: ring.x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * ring.radius,
              y: ring.y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * ring.radius,
              z: ring.z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * ring.radius,
            }, basis);
            if (!p) { visible = false; break; }
            pts.push(p);
          }
          if (!visible) return;
          const centre = project({ x: ring.x, y: ring.y, z: ring.z }, basis);
          if (centre) {
            ctx.fillStyle = ring.done ? 'rgba(55, 224, 138, 0.10)' : 'rgba(255, 194, 51, 0.08)';
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.closePath();
            ctx.fill();
          }
          ctx.strokeStyle = colour;
          ctx.lineWidth = Math.max(2, centre ? centre.scale * 2.4 : 3);
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.closePath();
          ctx.stroke();
          if (isNext) {
            // A light beam so the next ring can be found from anywhere.
            const beamTop = project({ x: ring.x, y: ring.y + 260, z: ring.z }, basis);
            const beamBase = project({ x: ring.x, y: ring.y, z: ring.z }, basis);
            if (beamTop && beamBase) {
              ctx.strokeStyle = 'rgba(255, 194, 51, 0.35)';
              ctx.lineWidth = Math.max(2, beamBase.scale * 3);
              ctx.beginPath();
              ctx.moveTo(beamBase.x, beamBase.y);
              ctx.lineTo(beamTop.x, beamTop.y);
              ctx.stroke();
            }
          }
        },
      });
    });

    // Clouds: soft billboards drifting above the islands.
    for (const cloud of terrain.clouds) {
      const driftX = cloud.x + (state.time * cloud.drift) % 200 - 100;
      const dx = driftX - basis.camPos.x;
      const dz = cloud.z - basis.camPos.z;
      const depth = dx * basis.fwd.x + dz * basis.fwd.z;
      if (depth < 10 || depth > 5000) continue;
      items.push({
        depth,
        draw() {
          const centre = project({ x: driftX, y: cloud.y, z: cloud.z }, basis);
          if (!centre) return;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
          for (let i = 0; i < cloud.puffs; i += 1) {
            const off = (i - cloud.puffs / 2) * centre.scale * cloud.size * 0.28;
            ctx.beginPath();
            ctx.ellipse(
              centre.x + off,
              centre.y - Math.abs(off) * 0.12,
              centre.scale * cloud.size * 0.32,
              centre.scale * cloud.size * 0.16,
              0, 0, TAU,
            );
            ctx.fill();
          }
        },
      });
    }

    items.sort((a, b) => b.depth - a.depth);
    for (const item of items) item.draw();
    drawRunway();
  }

  function drawPlane(state, basis) {
    const items = [];
    for (const poly of planePolys) {
      const worldPts = [];
      let depthSum = 0;
      let behind = false;
      for (const p of poly.points) {
        const w = {
          x: state.x + basis.planeRight.x * p.x + basis.planeUp.x * p.y - basis.planeFwd.x * p.z,
          y: state.y + basis.planeRight.y * p.x + basis.planeUp.y * p.y - basis.planeFwd.y * p.z,
          z: state.z + basis.planeRight.z * p.x + basis.planeUp.z * p.y - basis.planeFwd.z * p.z,
        };
        const s = project(w, basis);
        if (!s) { behind = true; break; }
        worldPts.push(s);
        depthSum += s.depth;
      }
      if (behind || worldPts.length < 3) continue;
      items.push({ depth: depthSum / worldPts.length, poly, worldPts });
    }
    items.sort((a, b) => b.depth - a.depth);
    for (const item of items) {
      ctx.fillStyle = item.poly.colour.startsWith('#')
        ? shadeColour(item.poly.colour, item.poly.shade)
        : item.poly.colour;
      ctx.beginPath();
      ctx.moveTo(item.worldPts[0].x, item.worldPts[0].y);
      for (let i = 1; i < item.worldPts.length; i += 1) {
        ctx.lineTo(item.worldPts[i].x, item.worldPts[i].y);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  // The plane's shadow on the ground below her: the pilot's height cue, and
  // it fades as she climbs away from the terrain.
  function drawShadow(state, basis) {
    const ground = terrain.heightAt(state.x, state.z);
    const alt = state.y - ground;
    if (alt > 400) return;
    const p = project({ x: state.x, y: ground + 0.6, z: state.z }, basis);
    if (!p) return;
    const alpha = Math.max(0.04, 0.32 * (1 - alt / 400));
    const rx = Math.max(4, p.scale * 6.5);
    ctx.fillStyle = `rgba(10, 20, 30, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, rx, rx * 0.32, 0, 0, TAU);
    ctx.fill();
  }

  // Paint one frame of the world (no HUD): sky, sea, terrain, strip, rings,
  // clouds, peaks, palms and the Kestrel.
  function draw(state) {
    const basis = cameraBasis(state);
    drawSky(basis);
    drawSea(basis);
    drawWorld(state, basis);
    drawShadow(state, basis);
    drawPlane(state, basis);
    return basis;
  }

  return { draw, resize, cameraBasis, project };
}
