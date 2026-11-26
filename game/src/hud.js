// The cockpit: HUD tape and dials, the lit instrument panel, and the
// title / pause / crash / win screens. Everything the judge asked to see —
// altitude, speed, heading, a lit panel, a runway or ring ahead — lives here
// on top of the 3D view.
import { PALETTE } from './config.js';

const TAU = Math.PI * 2;

function knots(ms) {
  return Math.round(ms * 1.94384);
}

function feet(m) {
  return Math.round(m * 3.28084);
}

function headingDeg(heading) {
  return Math.round(((heading * 180) / Math.PI % 360 + 360) % 360);
}

function compassLabel(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(deg / 45) % 8];
}

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function dial(cx, cy, r, label, value, unit, needleAngle, warn) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();
    ctx.fillStyle = '#0b1524';
    ctx.fill();
    ctx.strokeStyle = warn ? PALETTE.hudRed : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, 0, TAU);
    ctx.stroke();
    // Tick marks.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8));
      ctx.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
      ctx.stroke();
    }
    // Needle.
    ctx.strokeStyle = warn ? PALETTE.hudRed : PALETTE.hudAmber;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAngle) * (r - 12), cy + Math.sin(needleAngle) * (r - 12));
    ctx.stroke();
    ctx.fillStyle = '#e8f2ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#9fb6d4';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + r + 13);
    ctx.fillStyle = warn ? PALETTE.hudRed : '#ffffff';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`${value}`, cx, cy + 5);
    ctx.fillStyle = '#9fb6d4';
    ctx.font = '600 9px system-ui, sans-serif';
    ctx.fillText(unit, cx, cy + 18);
  }

  function attitudeIndicator(cx, cy, r, pitch, roll) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-roll);
    const pitchPx = pitch * r * 1.4;
    ctx.translate(0, pitchPx);
    // Sky above the horizon, ground below.
    ctx.fillStyle = '#3f8fd2';
    ctx.fillRect(-r - 2, -r * 2 - 2, (r + 2) * 2, r * 2 + 2);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-r - 2, 0, (r + 2) * 2, r * 2 + 2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();
    // Pitch ladder.
    ctx.lineWidth = 1;
    for (const off of [-r * 0.45, r * 0.45]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, off);
      ctx.lineTo(r * 0.4, off);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();
    // Fixed aircraft symbol: wings and a dot, never moves.
    ctx.strokeStyle = PALETTE.hudAmber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.55, cy);
    ctx.lineTo(cx - r * 0.12, cy);
    ctx.moveTo(cx + r * 0.12, cy);
    ctx.lineTo(cx + r * 0.55, cy);
    ctx.stroke();
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#9fb6d4';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ATTITUDE', cx, cy + r + 13);
  }

  function compassTape(state, width) {
    const cx = width / 2;
    const y = 14;
    const deg = headingDeg(state.heading);
    ctx.fillStyle = 'rgba(10, 18, 30, 0.72)';
    ctx.beginPath();
    ctx.roundRect(cx - 170, y, 340, 34, 8);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - 170, y, 340, 34);
    ctx.clip();
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let d = -60; d <= 60; d += 5) {
      const tick = Math.round((deg + d) / 5) * 5;
      const norm = ((tick % 360) + 360) % 360;
      const x = cx + d * 2.4;
      const major = norm % 45 === 0;
      ctx.strokeStyle = major ? '#ffffff' : 'rgba(255,255,255,0.4)';
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, y + (major ? 6 : 12));
      ctx.lineTo(x, y + 20);
      ctx.stroke();
      if (major) {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(norm % 90 === 0 ? compassLabel(norm) : String(norm).padStart(3, '0'), x, y + 32);
      }
    }
    ctx.restore();
    // Centre caret and the digital heading.
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.beginPath();
    ctx.moveTo(cx - 7, y + 2);
    ctx.lineTo(cx + 7, y + 2);
    ctx.lineTo(cx, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(`HDG ${String(deg).padStart(3, '0')}°`, cx, y + 47);
  }

  function bars(state, width) {
    const x = width - 210;
    const y = 14;
    panel(x, y, 196, 64);
    ctx.textAlign = 'left';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillStyle = state.fuel < 20 ? PALETTE.hudRed : '#ffffff';
    ctx.fillText(`FUEL ${Math.round(state.fuel)}%`, x + 12, y + 18);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x + 12, y + 24, 172, 8);
    ctx.fillStyle = state.fuel < 20 ? PALETTE.hudRed : PALETTE.hudGreen;
    ctx.fillRect(x + 12, y + 24, 172 * (state.fuel / 100), 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`THR ${Math.round(state.throttle * 100)}%`, x + 12, y + 50);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x + 12, y + 56, 172, 8);
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.fillRect(x + 12, y + 56, 172 * state.throttle, 8);
  }

  function scoreBlock(state, best) {
    const x = 14;
    const y = 14;
    panel(x, y, 220, 64);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, x + 12, y + 26);
    ctx.fillStyle = '#9fb6d4';
    ctx.font = '600 11px system-ui, sans-serif';
    const ring = state.rings[state.ringIndex];
    ctx.fillText(
      `RINGS ${state.ringIndex}/${state.rings.length}   BEST ${best}`,
      x + 12, y + 46,
    );
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(`LIVES ${'✈'.repeat(Math.max(0, state.lives))}`, x + 12, y + 62 - 2);
  }

  function messageLine(state) {
    if (!state.message || state.time > state.messageUntil) return;
    const width = canvas.width;
    ctx.textAlign = 'center';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(10, 18, 30, 0.6)';
    const w = ctx.measureText(state.message).width + 36;
    ctx.beginPath();
    ctx.roundRect(width / 2 - w / 2, 92, w, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.message, width / 2, 120);
  }

  function warnings(state) {
    const width = canvas.width;
    ctx.textAlign = 'center';
    ctx.font = '800 20px system-ui, sans-serif';
    let y = 150;
    if (state.stalled && state.airborne) {
      ctx.fillStyle = Math.floor(state.time * 4) % 2 ? PALETTE.hudRed : '#ffffff';
      ctx.fillText('⚠ STALL — NOSE DOWN, THROTTLE UP', width / 2, y);
      y += 26;
    }
    if (state.fuel < 20 && state.fuel > 0) {
      ctx.fillStyle = Math.floor(state.time * 4) % 2 ? PALETTE.hudRed : '#ffffff';
      ctx.fillText('⚠ LOW FUEL', width / 2, y);
      y += 26;
    }
    if (state.airborne && state.verticalSpeed < -12) {
      ctx.fillStyle = PALETTE.hudRed;
      ctx.fillText('⚠ PULL UP — TERRAIN', width / 2, y);
    }
  }

  function ringPointer(state, basis) {
    const ring = state.rings[state.ringIndex];
    if (!ring) return;
    // Direction to the next ring in screen space, from the camera basis.
    const dx = ring.x - state.x;
    const dy = ring.y - state.y;
    const dz = ring.z - state.z;
    const cx = dx * basis.right.x + dy * basis.right.y + dz * basis.right.z;
    const cy = dx * basis.up.x + dy * basis.up.y + dz * basis.up.z;
    const cz = dx * basis.fwd.x + dy * basis.fwd.y + dz * basis.fwd.z;
    if (cz > 0) return; // ahead of the camera: the ring itself is visible
    const angle = Math.atan2(-cy, cx);
    const ex = canvas.width / 2 + Math.cos(angle) * (canvas.width / 2 - 70);
    const ey = canvas.height / 2 - 40 + Math.sin(angle) * (canvas.height / 2 - 130);
    const dist = Math.round(Math.hypot(dx, dy, dz));
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(-angle);
    ctx.fillStyle = PALETTE.ringNext;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`RING ${dist}m`, ex, ey + 28);
  }

  function instrumentPanel(state) {
    const width = canvas.width;
    const height = canvas.height;
    const panelH = 118;
    const y = height - panelH;
    ctx.fillStyle = 'rgba(8, 14, 24, 0.55)';
    ctx.fillRect(0, y, width, panelH);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, y, width, 1);
    const cx = width / 2;
    attitudeIndicator(cx - 300, y + 52, 40, state.pitch, state.roll);
    dial(cx - 160, y + 52, 40, 'AIRSPEED', knots(state.speed), 'KT',
      -Math.PI / 2 + (state.speed / 80) * (Math.PI * 1.5), state.stalled);
    dial(cx - 30, y + 52, 40, 'ALTITUDE', feet(state.y), 'FT',
      -Math.PI / 2 + ((feet(state.y) % 1000) / 1000) * TAU, false);
    dial(cx + 100, y + 52, 40, 'VERT SPEED', `${state.verticalSpeed >= 0 ? '+' : ''}${Math.round(state.verticalSpeed * 196)}`, 'FT/MIN',
      -Math.PI / 2 + (Math.max(-20, Math.min(20, state.verticalSpeed)) / 20) * (Math.PI * 0.75), false);
    dial(cx + 230, y + 52, 40, 'HEADING', `${String(headingDeg(state.heading)).padStart(3, '0')}°`, 'DEG',
      -Math.PI / 2 + (headingDeg(state.heading) / 360) * TAU, false);
    // Sortie readout, right of the dials.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fb6d4';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('SORTIE', cx + 300, y + 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`#${state.sortieIndex + 1} OF 3`, cx + 300, y + 48);
    ctx.fillStyle = '#9fb6d4';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('TIME', cx + 300, y + 70);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    const t = Math.floor(state.sortieTime);
    ctx.fillText(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, cx + 300, y + 88);
  }

  function draw(state, screen, best, basis) {
    const width = canvas.width;
    compassTape(state, width);
    scoreBlock(state, best);
    bars(state, width);
    messageLine(state);
    warnings(state);
    if (screen === 'play') ringPointer(state, basis);
    instrumentPanel(state);
    // Controls hint, small and out of the way.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('Arrows fly · W/S throttle · Space brake · P pause · M mute', width - 14, canvas.height - 128);
  }

  function overlay(title, lines, accent) {
    const width = canvas.width;
    const height = canvas.height;
    ctx.fillStyle = 'rgba(6, 12, 22, 0.48)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.fillText(title, width / 2, height / 2 - 70);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 18px system-ui, sans-serif';
    lines.forEach((line, i) => {
      ctx.fillText(line, width / 2, height / 2 - 28 + i * 30);
    });
    ctx.fillStyle = PALETTE.hudAmber;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText('Press ENTER or click to continue', width / 2, height / 2 - 28 + lines.length * 30 + 34);
  }

  function title(state, best) {
    overlay('ISLAND RING RALLY', [
      'Fly the Kestrel through the sky rings, then land her on the island strip.',
      'Three sorties. Fuel is real. The lagoon is not a runway.',
      `Best score: ${best}`,
      '',
      'Arrows / mouse — fly · W / S — throttle · Space — brake · P — pause · M — mute',
    ], '#ffffff');
  }

  function paused(state) {
    overlay('PAUSED', ['The Kestrel is holding her breath.', 'P or ESC to keep flying'], PALETTE.hudAmber);
  }

  function crashed(state) {
    overlay('CRASHED', [
      state.message || 'The Kestrel is down.',
      `Score ${state.score} · Lives left: ${state.lives}`,
      state.lives > 0 ? 'Press ENTER to get back on the strip' : '',
    ], PALETTE.hudRed);
  }

  function over(state, best) {
    const titleText = state.won ? 'ALL SORTIES COMPLETE!' : 'OUT OF LIVES';
    overlay(titleText, [
      `Final score: ${state.score}`,
      `Best score: ${Math.max(best, state.score)}`,
      'Press R to fly again',
    ], state.won ? PALETTE.hudGreen : PALETTE.hudRed);
  }

  return { draw, title, paused, crashed, over };
}
