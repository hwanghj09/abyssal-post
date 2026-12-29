// ABYSSAL POST · Procedural foley. All durations are seconds, frequencies in Hz.
(() => {
  'use strict';

  let ac, noise, mix, room, master, beds;
  let volume = 0.8, muted = false, zone = -1;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
  const last = Object.create(null);
  const cooldown = {
    hover: 0.065, shoot: 0.165, hit: 0.165, kill: 0.075,
    enemy: 0.11, warn: 0.24, parry: 0.08, deliver: 0.12
  };

  // Low water pressure, left wash and right air. Independent slow surges mask
  // loop boundaries. A zone change steers the filters of already running beds.
  // Each layer is [band centre, gain, modulation depth].
  const climate = [
    [[107, 0.21, 0.3], [540, 0.105, 0.7], [2100, 0.037, 0.72]], // pier
    [[87, 0.22, 0.35], [290, 0.12, 0.52], [1250, 0.035, 0.55]], // port
    [[127, 0.17, 0.43], [690, 0.07, 0.66], [2640, 0.021, 0.85]], // kelp
    [[172, 0.13, 0.58], [960, 0.072, 0.84], [3150, 0.032, 0.65]], // sky
    [[68, 0.24, 0.28], [235, 0.116, 0.48], [820, 0.036, 0.64]] // eclipse
  ];

  function gain(value, dest) {
    const g = ac.createGain();
    g.gain.value = value;
    g.connect(dest);
    return g;
  }

  function pan(value, dest) {
    const p = ac.createStereoPanner();
    p.pan.value = value;
    p.connect(dest);
    return p;
  }

  function band(f, q, dest) {
    const node = ac.createBiquadFilter();
    node.type = 'bandpass';
    node.frequency.value = f;
    node.Q.value = q;
    node.connect(dest);
    return node;
  }

  function bed(side, rate, period) {
    const level = gain(0, pan(side, mix));
    const filter = band(100, 0.95, level);
    const air = ac.createBufferSource();
    air.buffer = noise;
    air.playbackRate.value = rate;
    air.loop = true;
    air.connect(filter);
    air.start(0, rand(0, 2));

    const swell = ac.createOscillator();
    swell.frequency.value = 1 / period;
    const depth = gain(0, level.gain);
    swell.connect(depth);
    swell.start();
    return [filter.frequency, level.gain, depth.gain];
  }

  function setZone(z) {
    const next = clamp(z | 0, -1, 3);
    if (next === zone && beds) return;
    zone = next;
    tuneBeds();
  }

  function tuneBeds() {
    if (!beds) return;
    beds.forEach(([freq, level, depth], i) => {
      const [f, v, d] = climate[zone + 1][i];
      freq.setTargetAtTime(f, ac.currentTime, 0.36);
      level.setTargetAtTime(v, ac.currentTime, 0.38);
      depth.setTargetAtTime(v * d, ac.currentTime, 0.38);
    });
  }

  // Short, diffuse reflections inside a wet metal hull. A single shared
  // stereo impulse avoids allocating a delay network per projectile.
  function hull() {
    const rate = ac.sampleRate;
    const impulse = ac.createBuffer(2, Math.ceil(rate * 0.46), rate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = Math.floor(rate * 0.018); i < data.length; i++) {
        data[i] = rand(-1, 1) * Math.exp(-15 * i / rate) * 2.6 / Math.sqrt(rate);
      }
      data[Math.floor(rate * (c ? 0.031 : 0.021))] += 0.13;
      data[Math.floor(rate * (c ? 0.057 : 0.063))] += 0.085;
    }
    const conv = ac.createConvolver();
    conv.normalize = false;
    conv.buffer = impulse;
    conv.connect(mix);
    return band(850, 0.4, conv);
  }

  function init() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      ac = new Context({latencyHint: 'interactive'});
    } catch {
      return; // A device without available audio should still be playable.
    }
    master = gain(muted ? 0 : volume, ac.destination);
    mix = ac.createDynamicsCompressor();
    mix.threshold.value = -11;
    mix.knee.value = 10;
    mix.ratio.value = 5;
    mix.attack.value = 0.002;
    mix.release.value = 0.11;
    // Coincident slams, parries and kills can overshoot the compressor for
    // a few samples. Keep ordinary attacks linear and catch only the peaks.
    const limiter = ac.createWaveShaper();
    limiter.curve = Float32Array.from({length: 2049}, (_, i) => {
      const x = i / 1024 - 1;
      if (Math.abs(x) <= 0.55) return x;
      return Math.sign(x) * (0.55 + 0.25 * Math.tanh((Math.abs(x) - 0.55) * 4));
    });
    mix.connect(limiter);
    limiter.connect(master);
    room = hull();
    noise = ac.createBuffer(1, Math.ceil(ac.sampleRate * 3.79), ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rand(-1, 1);

    beds = [bed(0, 0.48, 11.6), bed(-0.67, 0.87, 7.1), bed(0.64, 1, 5.38)];
    tuneBeds();
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    setTimeout(incidental, 1300);
  }

  function refreshVolume() {
    if (!master) return;
    master.gain.setTargetAtTime(muted ? 0 : volume, ac.currentTime, muted ? 0.0014 : 0.013);
  }

  function setVolume(v) {
    volume = clamp(Number(v) || 0, 0, 1);
    refreshVolume();
  }

  function silence(value) {
    muted = !!value;
    refreshVolume();
  }

  // All sources are short lived. One sound shares pan and pitch variance
  // between its layers so that the transient and its body stay together.
  function voice(x, t) {
    const out = pan(clamp((x - 640) / 810, -0.8, 0.8), mix);
    out.connect(room);
    const pitch = rand(0.93, 1.07);

    function envelope(start, duration, level, attack) {
      const node = gain(0, out);
      node.gain.setValueAtTime(0, start);
      node.gain.linearRampToValueAtTime(level, start + attack);
      node.gain.exponentialRampToValueAtTime(level * 0.001, start + duration);
      return node;
    }

    function sweep(param, f0, f1, start, duration) {
      param.setValueAtTime(pitch * f0, start);
      param.exponentialRampToValueAtTime(pitch * f1, start + duration * 0.64);
    }

    function body(f0, f1, duration, level, delay = 0, attack = 0.0015) {
      const start = t + delay;
      const src = ac.createOscillator();
      sweep(src.frequency, f0, f1, start, duration);
      src.connect(envelope(start, duration, level, attack));
      src.start(start);
      src.stop(start + duration);
    }

    function air(f0, f1, duration, level, delay = 0, attack = 0.002, q = 0.75) {
      const start = t + delay;
      const src = ac.createBufferSource();
      src.buffer = noise;
      const filter = band(f0, q, envelope(start, duration, level, attack));
      sweep(filter.frequency, f0, f1, start, duration);
      src.connect(filter);
      src.start(start, rand(0, 1.8));
      src.stop(start + duration);
    }

    function bubbles(count, delay, spread, level) {
      for (let i = 0; i < count; i++) {
        const f = rand(280, 1460);
        body(f, f * rand(1.22, 2.1), rand(0.048, 0.16), level * rand(0.55, 1),
          delay + rand(0, spread), 0.006);
      }
    }

    function paper(delay = 0) {
      air(1480, 7800, 0.152, 0.29, delay, 0.042, 1.4);
      air(3800, 980, 0.24, 0.2, delay + 0.065, 0.023, 1.15);
      air(3600, 4200, 0.052, 0.145, delay + 0.157);
    }
    return {air, body, bubbles, paper};
  }

  function incidental() {
    if (ac.state === 'closed') return;
    if (!muted && volume && ac.state === 'running') {
      const {air, body, bubbles} = voice(rand(20, 1260), ac.currentTime);
      if (zone === 2) {
        air(540, 1850, 1.73, 0.092, 0, 0.61, 2.3);
      } else if (zone === 3 || (zone === -1 && Math.random() < 0.36)) {
        body(123, 73, 0.89, 0.038, 0, 0.041);
        air(257, 164, 1.34, 0.24, 0, 0.14, 6);
      } else {
        bubbles(zone === 1 ? 6 : 3, 0, 0.54, 0.017);
        air(1310, 450, 0.6, 0.083, 0, 0.096);
      }
    }
    setTimeout(incidental, rand(1800, 5800));
  }

  function play(name, x = 640) {
    if (!ac || ac.state === 'closed' || muted || !volume) return;
    const t = ac.currentTime;
    if (t - last[name] < (cooldown[name] || 0.036)) return;
    last[name] = t;
    const {air, body, bubbles, paper} = voice(Number.isFinite(x) ? x : 640, t);

    switch (name) {
      case 'hover':
        air(2900, 1800, 0.043, 0.17);
        body(1280, 750, 0.029, 0.055);
        break;
      case 'select':
        air(3610, 1670, 0.085, 0.38);
        body(520, 128, 0.091, 0.165);
        air(1250, 450, 0.096, 0.47, 0.063);
        break;
      case 'page':
        paper();
        break;
      case 'start':
        air(4400, 142, 1.2, 0.65, 0, 0.12);
        body(112, 32, 1.16, 0.29, 0, 0.09);
        bubbles(11, 0.073, 0.78, 0.057);
        break;
      case 'shoot': // Spring click, harpoon kick and compressed air.
        air(5170, 1620, 0.053, 0.4);
        body(206, 65, 0.127, 0.204);
        air(1470, 410, 0.21, 0.56, 0.004, 0.007);
        body(1090, 690, 0.051, 0.062, 0.034);
        break;
      case 'finisher':
        air(3050, 370, 0.31, 0.86);
        body(218, 42, 0.31, 0.336);
        air(4750, 1720, 0.14, 0.43, 0.037);
        body(169, 63, 0.19, 0.205, 0.063);
        break;
      case 'hit':
        air(2200, 910, 0.085, 0.54);
        body(413, 105, 0.068, 0.18);
        body(1880, 1420, 0.044, 0.058);
        break;
      case 'kill':
        air(850, 170, 0.37, 1.14, 0, 0.007);
        body(186, 51, 0.26, 0.28);
        air(4860, 2130, 0.14, 0.33, 0.025);
        bubbles(3, 0.052, 0.14, 0.054);
        break;
      case 'hurt':
        body(182, 39, 0.43, 0.32);
        body(216, 66, 0.325, 0.22, 0.009);
        air(2800, 189, 0.36, 0.69);
        air(410, 86, 0.52, 0.9, 0.045);
        break;
      case 'dash':
        air(2350, 380, 0.352, 0.56, 0, 0.028);
        air(340, 1600, 0.32, 0.82, 0, 0.032);
        bubbles(3, 0.036, 0.144, 0.034);
        break;
      case 'perfect':
        air(1560, 89, 0.84, 0.91, 0, 0.086, 1.2);
        body(241, 39, 0.73, 0.195, 0, 0.079);
        air(130, 3670, 0.56, 0.43, 0.168, 0.17, 1.7);
        break;
      case 'guard':
        body(860, 580, 0.105, 0.107);
        air(1150, 5730, 0.138, 0.39, 0, 0.012);
        break;
      case 'parry': // Inharmonic, detuned bell-metal fragments.
        air(6800, 1490, 0.205, 0.61);
        body(201, 65, 0.28, 0.32);
        body(1130, 1070, 0.56, 0.145);
        body(1790, 1760, 0.47, 0.112);
        body(3110, 3080, 0.37, 0.083);
        air(2810, 6200, 0.44, 0.19, 0.036, 0.048);
        break;
      case 'post':
        paper();
        air(1200, 5570, 0.27, 0.58, 0, 0.035);
        body(274, 37, 0.38, 0.36, 0.041);
        air(1050, 174, 0.594, 0.95, 0.053);
        break;
      case 'deliver':
        air(465, 187, 0.19, 1.1);
        body(276, 61, 0.144, 0.29);
        air(1730, 819, 0.093, 0.55);
        body(423, 265, 0.096, 0.123, 0.083);
        paper(0.11);
        break;
      case 'warn':
        air(579, 2100, 0.35, 0.52, 0, 0.12, 4);
        body(460, 934, 0.302, 0.102, 0, 0.09);
        break;
      case 'enemy':
        body(600, 152, 0.173, 0.108, 0, 0.009);
        air(1370, 510, 0.19, 0.48, 0, 0.011, 1.6);
        break;
      case 'slam':
        body(135, 34, 0.69, 0.419);
        air(1660, 177, 0.65, 1.2, 0, 0.005);
        air(318, 61, 1.11, 1.24, 0.05, 0.02);
        air(2910, 630, 0.44, 0.38, 0.092);
        break;
      case 'phase':
        air(198, 6400, 0.78, 0.77, 0, 0.34);
        body(62, 185, 0.68, 0.29, 0, 0.26);
        body(173, 38, 0.72, 0.34, 0.38);
        air(750, 84, 0.98, 1.16, 0.39);
        break;
      case 'appear':
        body(96, 42, 1.74, 0.264, 0, 0.26);
        body(111, 66, 1.21, 0.142, 0.031, 0.29);
        air(286, 109, 1.7, 1.04, 0, 0.31, 2.1);
        air(1300, 234, 1.35, 0.78, 0.23, 0.32, 1.7);
        bubbles(8, 0.19, 0.76, 0.039);
        break;
      case 'heal':
        bubbles(6, 0, 0.28, 0.069);
        air(830, 5020, 0.46, 0.32, 0, 0.121, 2.1);
        break;
      case 'loss':
        air(1782, 67, 1.47, 0.63, 0, 0.064);
        body(151, 28, 1.55, 0.3, 0, 0.085);
        bubbles(6, 0.18, 0.47, 0.036);
        break;
      case 'clear':
        paper();
        body(330, 90, 0.187, 0.224, 0.174);
        air(1380, 3940, 0.6, 0.42, 0.19, 0.105);
        bubbles(5, 0.25, 0.37, 0.052);
        break;
      case 'twist':
        // Vacuum release: pressure rolls upwards through the waterline.
        body(59, 235, 1.26, 0.29, 0, 0.48);
        air(73, 4930, 1.68, 0.8, 0, 0.68, 1.4);
        body(257, 48, 0.83, 0.32, 0.78);
        air(3950, 680, 1.08, 0.54, 0.78, 0.027);
        break;
      case 'end':
        paper();
        air(1800, 124, 1.85, 0.59, 0.23, 0.4);
        bubbles(9, 0.26, 1.21, 0.048);
        break;
    }
  }

  window.Sfx = {init, play, setVolume, setZone, silence};
})();
