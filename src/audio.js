// Tiny synthesized sound: footsteps, pickup chimes, a delivery bell and a
// soft wind bed. No audio files, everything is WebAudio oscillators + noise.

let ctx = null, master = null, windGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
    windGain = ctx.createGain(); windGain.gain.value = 0.05;
    src.connect(filter).connect(windGain).connect(master); src.start();
  } catch { ctx = null; }
}

export function setWind(amount) {
  if (windGain) windGain.gain.setTargetAtTime(0.03 + amount * 0.12, ctx.currentTime, 0.4);
}

function tone(freq, dur, type = "sine", gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master); osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  step: () => tone(90 + Math.random() * 40, 0.07, "triangle", 0.05),
  hoof: () => tone(140 + Math.random() * 50, 0.06, "square", 0.035),
  pickup: () => { tone(880, 0.12, "sine", 0.14); tone(1318, 0.18, "sine", 0.12, null, 0.07); },
  herb: () => tone(660, 0.16, "sine", 0.12, 990),
  bell: () => { tone(1568, 0.7, "sine", 0.16); tone(2093, 0.5, "sine", 0.08, null, 0.02); },
  talk: () => tone(520, 0.09, "triangle", 0.1, 640),
  swing: () => tone(700, 0.12, "sawtooth", 0.05, 180),
  hit: () => tone(160, 0.14, "square", 0.12, 70),
  hurt: () => tone(220, 0.2, "sawtooth", 0.12, 110),
  mount: () => { tone(392, 0.12, "triangle", 0.12); tone(587, 0.16, "triangle", 0.12, null, 0.09); },
  discover: () => { tone(523, 0.2, "sine", 0.13); tone(784, 0.3, "sine", 0.13, null, 0.12); },
  chest: () => { tone(392, 0.16, "triangle", 0.14); tone(587, 0.2, "triangle", 0.14, null, 0.1); tone(880, 0.34, "sine", 0.13, null, 0.2); },
  splash: () => tone(320, 0.18, "sine", 0.1, 140),
  fish: () => { tone(740, 0.1, "sine", 0.12, 1180); tone(1180, 0.16, "sine", 0.1, null, 0.09); },
  howl: () => tone(494, 0.9, "sine", 0.05, 659),
  levelup: () => { tone(523, 0.18, "triangle", 0.14); tone(659, 0.18, "triangle", 0.14, null, 0.12); tone(784, 0.3, "triangle", 0.14, null, 0.24); },
  brew: () => tone(440, 0.24, "sine", 0.11, 880),
};
