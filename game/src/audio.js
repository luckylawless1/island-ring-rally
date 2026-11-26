// Sound, all synthesised with WebAudio: no audio files, nothing fetched.
// An engine hum that follows the throttle, wind that follows the speed,
// and one-shots for rings, landings and crashes. Starts on first gesture.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let engineFilter = null;
  let windSource = null;
  let windGain = null;
  let windFilter = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      ctx = new AudioContext();
      started = true;

      // Engine: two detuned saws through a low-pass, the classic prop drone.
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'sawtooth';
      engineOsc2.frequency.value = 55.7;
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 320;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      engineOsc2.start();

      // Wind: looped noise through a band-pass, louder and higher with speed.
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      windSource = ctx.createBufferSource();
      windSource.buffer = buffer;
      windSource.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 500;
      windFilter.Q.value = 0.6;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      windSource.start();
    } catch {
      started = false;
    }
  }

  function tone(freq, at, duration, type, volume, slideTo) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + duration + 0.05);
  }

  // Called every frame with the plane's state: the hum and wind follow it.
  function update(throttle, speed, airborne) {
    if (!ctx || muted) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const target = airborne || throttle > 0.05 ? 0.05 + throttle * 0.075 : 0;
    engineGain.gain.setTargetAtTime(target, now, 0.1);
    const freq = 48 + throttle * 62 + speed * 0.35;
    engineOsc.frequency.setTargetAtTime(freq, now, 0.08);
    engineOsc2.frequency.setTargetAtTime(freq * 1.013, now, 0.08);
    engineFilter.frequency.setTargetAtTime(280 + throttle * 900, now, 0.1);
    const windLevel = airborne ? Math.min(0.14, speed * 0.0016) : 0;
    windGain.gain.setTargetAtTime(windLevel, now, 0.15);
    windFilter.frequency.setTargetAtTime(380 + speed * 9, now, 0.15);
  }

  function ring() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    tone(880, now, 0.22, 'sine', 0.22);
    tone(1318.5, now + 0.09, 0.3, 'sine', 0.2);
    tone(1760, now + 0.18, 0.4, 'sine', 0.14);
  }

  function land() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    tone(523.25, now, 0.25, 'triangle', 0.2);
    tone(659.25, now + 0.12, 0.25, 'triangle', 0.2);
    tone(783.99, now + 0.24, 0.45, 'triangle', 0.2);
  }

  function crash() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    tone(160, now, 0.7, 'sawtooth', 0.3, 40);
    // Noise burst: a short burst of the wind buffer at full gain.
    const burst = ctx.createBufferSource();
    burst.buffer = windSource.buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    burst.connect(gain);
    gain.connect(ctx.destination);
    burst.start(now);
    burst.stop(now + 0.65);
  }

  function click() {
    if (!ctx || muted) return;
    tone(660, ctx.currentTime, 0.08, 'square', 0.08);
  }

  function toggleMute() {
    muted = !muted;
    if (ctx) {
      if (muted) {
        engineGain.gain.value = 0;
        windGain.gain.value = 0;
      }
    }
    return muted;
  }

  return { ensure, update, ring, land, crash, click, toggleMute, isMuted: () => muted };
}
