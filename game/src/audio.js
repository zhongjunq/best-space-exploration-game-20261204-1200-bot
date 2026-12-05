// All sound is synthesized with WebAudio: no audio files, no network.
// A soft pad hums under everything; scans chirp, mining clunks, a relic sings.
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    enabled: true,
    thrustOsc: null,
    thrustGain: null,
  };
  audio.ensure = function () {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.35;
      audio.master.connect(audio.ctx.destination);
      startPad(audio);
    } catch (e) {
      audio.enabled = false;
    }
  };
  return audio;
}

function startPad(audio) {
  const ctx = audio.ctx;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  gain.connect(audio.master);
  const o1 = ctx.createOscillator();
  o1.type = 'sine'; o1.frequency.value = 55;
  const o2 = ctx.createOscillator();
  o2.type = 'sine'; o2.frequency.value = 55 * 1.5;
  const g2 = ctx.createGain(); g2.gain.value = 0.4;
  o1.connect(gain); o2.connect(g2); g2.connect(gain);
  o1.start(); o2.start();
  // Slow breathing on the pad.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  lfo.start();
}

function blip(audio, freq, dur, type, vol, slideTo) {
  if (!audio.ctx || !audio.enabled) return;
  const ctx = audio.ctx;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol || 0.2, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain); gain.connect(audio.master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export function attachSounds(audio) {
  audio.scanStart = () => blip(audio, 880, 0.5, 'sine', 0.18, 1760);
  audio.scanDone = () => { blip(audio, 660, 0.12, 'sine', 0.2); setTimeout(() => blip(audio, 990, 0.18, 'sine', 0.2), 110); };
  audio.mineStart = () => blip(audio, 180, 0.15, 'square', 0.1, 90);
  audio.mineDone = () => { blip(audio, 220, 0.1, 'triangle', 0.22); setTimeout(() => blip(audio, 330, 0.14, 'triangle', 0.22), 90); };
  audio.relic = () => {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(audio, f, 0.5, 'sine', 0.18), i * 130));
  };
  audio.dock = () => blip(audio, 440, 0.25, 'sine', 0.18, 660);
  audio.alarm = () => blip(audio, 320, 0.3, 'sawtooth', 0.12, 240);
  audio.win = () => {
    [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(audio, f, 0.6, 'sine', 0.16), i * 150));
  };
  audio.setThrust = (on) => {
    if (!audio.ctx || !audio.enabled) return;
    if (on && !audio.thrustOsc) {
      const ctx = audio.ctx;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth'; osc.frequency.value = 70;
      const gain = ctx.createGain(); gain.gain.value = 0.0;
      gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.1);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 320;
      osc.connect(filt); filt.connect(gain); gain.connect(audio.master);
      osc.start();
      audio.thrustOsc = osc; audio.thrustGain = gain;
    } else if (!on && audio.thrustOsc) {
      const osc = audio.thrustOsc;
      const gain = audio.thrustGain;
      gain.gain.linearRampToValueAtTime(0.0, audio.ctx.currentTime + 0.15);
      setTimeout(() => { try { osc.stop(); } catch (e) {} }, 200);
      audio.thrustOsc = null; audio.thrustGain = null;
    }
  };
  return audio;
}
