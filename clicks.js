/* clicks.js: the sounds of the console, made by the browser itself (no sound files). They follow the "Try it" sounds of
   our 3D model: a very short burst of noise around 2.5 kHz, plus the little ring of a plastic case.

   const s = Clicks();              silent until the visitor asks for sound
   s.on(true)                       call it from a click or key press; s.on(false) = quiet; s.live tells which
   s.press(id), s.release(id)       a button goes down, comes up (ids as in console3d.js); s.tap() = a finger on the screen
   s.follow(now)                    give it to Console3D as onmove: the lid clacks at 125 degrees and shuts with a thump,
                                    parts tick as they fly apart and snap as they come back, stylus and legs slide
   s.ac, s.out                      the AudioContext and the way out, for the sounds of your own apps                     */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  // one knock = hits; a hit = [start in s, loudness, [[Hz, fades in s, amount], ...], noise amount, noise fades in s, noise colour 0 dark..1 bright]
  const KNOCK = {
    face: [[0, .22, [[3900, .003, .5]], .5, .0014, 1], [.007, 1, [[2480, .006, .55], [1620, .010, .5], [4150, .0035, .3], [420, .020, .55], [205, .032, .5]], .85, .0026, .8]],
    faceUp: [[0, .8, [[3150, .0045, .5], [2050, .007, .4], [560, .013, .3]], .6, .0018, .9]],
    cross: [[0, .2, [[3200, .003, .5]], .5, .0014, 1], [.008, 1, [[2050, .007, .5], [1240, .012, .5], [3600, .004, .25], [330, .024, .6], [165, .036, .5]], .8, .003, .7]],
    crossUp: [[0, .8, [[2600, .005, .5], [1650, .008, .4], [450, .015, .3]], .55, .002, .8]],
    small: [[0, .2, [[4600, .003, .5]], .5, .0012, 1], [.006, 1, [[3050, .005, .6], [2150, .008, .4], [5000, .003, .3], [620, .014, .4]], .8, .002, .95]],
    smallUp: [[0, .7, [[3900, .004, .5], [2600, .006, .35]], .5, .0014, 1]],
    big: [[0, .25, [[2600, .004, .5]], .5, .002, .8], [.010, 1, [[1480, .010, .5], [860, .016, .55], [2700, .005, .3], [240, .034, .7], [120, .05, .55]], .8, .004, .55]],
    bigUp: [[0, .8, [[1950, .007, .5], [1150, .011, .45], [310, .02, .4]], .55, .0026, .7]],
    soft: [[0, 1, [[330, .012, .6], [190, .02, .5], [1300, .004, .2]], .25, .004, .3]],
    tap: [[0, 1, [[1150, .006, .4], [480, .011, .6], [240, .016, .4]], .3, .002, .5]],
    tick: [[0, 1, [[5100, .004, .4], [3350, .006, .5], [1850, .007, .3]], .5, .0012, 1]],
    snap: [[0, 1, [[2350, .006, .5], [1350, .010, .5], [380, .018, .5]], .7, .0022, .75]],
    clack: [[0, .6, [[1900, .006, .5], [980, .012, .5]], .7, .003, .7], [.016, 1, [[1350, .012, .5], [760, .02, .6], [2500, .005, .3], [260, .04, .6], [135, .055, .5]], .8, .004, .6]],
    thump: [[0, 1, [[92, .085, 1], [178, .06, .8], [410, .03, .5], [980, .014, .4], [1900, .006, .3]], .9, .007, .35], [.062, .28, [[205, .04, .8], [700, .016, .5], [1500, .007, .4]], .6, .003, .6]]
  };
  function render(hits, rate) {                                       // -> samples, loudest at 0.9
    const end = Math.max(...hits.map((h) => h[0] + Math.max(...h[2].map((m) => m[1])) * 7)) + .02, a = new Float32Array(Math.ceil(end * rate));
    for (const [at, loud, modes, na, nd, colour] of hits) {
      const o = Math.round(at * rate); let low = 0; const k = .08 + .9 * colour, ph = modes.map(() => Math.random() * .6);
      for (let i = 0; o + i < a.length; i++) { const t = i / rate, up = Math.min(1, t / .00025); let v = 0; modes.forEach(([f, d, g], q) => { v += Math.sin(TAU * f * t + ph[q]) * Math.exp(-t / d) * g; }); low += ((Math.random() * 2 - 1) - low) * k; v += low * na * Math.exp(-t / nd) * 1.6; a[o + i] += v * up * loud; }
    }
    let top = 0; for (const v of a) top = Math.max(top, Math.abs(v)); for (let i = 0; i < a.length; i++) a[i] *= .9 / top; return a;
  }
  const KIND = { a: 'face', b: 'face', x: 'face', y: 'face', up: 'cross', down: 'cross', left: 'cross', right: 'cross', select: 'small', back: 'small', menu: 'small', start: 'small', volume: 'small', power: 'small', l: 'big', r: 'big', l2: 'big', r2: 'big' };
  const SIDE = { a: .45, b: .4, x: .4, y: .35, up: -.4, down: -.4, left: -.45, right: -.35, l: -.5, l2: -.4, r: .5, r2: .4, select: -.2, back: -.08, menu: .08, start: .2, volume: -.5, power: -.5 };
  window.Clicks = function () {
    const store = {}; let wind = null, was = {}, lastTick = 0;
    const s = { ac: null, out: null, live: false,
      on(yes) {
        if (yes && !s.ac) {
          const A = window.AudioContext || window.webkitAudioContext; if (!A) return false; const ac = s.ac = new A(); s.out = ac.createGain();
          const soft = ac.createDynamicsCompressor(); soft.threshold.value = -14; soft.ratio.value = 4; soft.attack.value = .002; soft.release.value = .09; s.out.connect(soft); soft.connect(ac.destination);
          const n = ac.sampleRate * .16 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * .35; d[i] = low * Math.pow(1 - i / n, 4); } }
          const room = ac.createConvolver(), wet = ac.createGain(); room.buffer = b; wet.gain.value = .16; s.dry = ac.createGain(); s.dry.connect(s.out); s.dry.connect(room); room.connect(wet); wet.connect(s.out);   // a small room
          const m = ac.sampleRate * 2, w = ac.createBuffer(1, m, ac.sampleRate), d = w.getChannelData(0); for (let i = 0; i < m; i++) d[i] = Math.random() * 2 - 1;
          const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = w; src.loop = true; f.type = 'bandpass'; f.Q.value = .8; f.frequency.value = 500; g.gain.value = 0; src.connect(f); f.connect(g); g.connect(s.dry); src.start(); wind = { f, g };
        }
        if (s.ac) { if (yes) s.ac.resume(); else if (wind) wind.g.gain.value = 0; } s.live = !!yes && !!s.ac; was = {}; return s.live;
      },
      play(name, loud, side, speed, wait) {
        if (!s.live) return; const ac = s.ac, all = store[name] || (store[name] = []); let b;
        if (all.length < 4) { const a = render(KNOCK[name], ac.sampleRate); b = ac.createBuffer(1, a.length, ac.sampleRate); b.getChannelData(0).set(a); all.push(b); } else b = all[Math.random() * 4 | 0];   // four slightly different ones of each
        const q = ac.createBufferSource(), g = ac.createGain(); q.buffer = b; q.playbackRate.value = (speed || 1) * (.97 + Math.random() * .06); g.gain.value = loud * (.9 + Math.random() * .2); q.connect(g);
        if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = side || 0; g.connect(p); p.connect(s.dry); } else g.connect(s.dry); q.start(ac.currentTime + (wait || 0));
      },
      press(id) { s.play(KIND[id] || 'soft', 1.1, SIDE[id]); }, release(id) { const k = KIND[id]; if (k) s.play(k + 'Up', .32, SIDE[id]); }, tap() { s.play('tap', .35); },
      follow(n, who = 0) {
        const p = was[who]; const q = was[who] = { lid: n.lid, explode: n.explode, stylus: n.stylus, legs: n.legs, t: performance.now() }; if (!s.live || !p) return; const dt = Math.max(8, q.t - p.t) / 1000;
        if (n.lid > 1.5 !== p.lid > 1.5) s.play(n.lid > 1.5 ? 'snap' : 'thump', n.lid > 1.5 ? .5 : 1);                         // opens, shuts
        else if ((n.lid - 121) * (p.lid - 121) < 0) s.play('clack', .7);                                                      // the hinge finds its place
        else if (Math.floor(n.lid / 9) !== Math.floor(p.lid / 9)) s.play('soft', .07, 0, 1.6);
        const e = Math.floor(n.explode * 26), o = Math.floor(p.explode * 26), out = n.explode > p.explode; if (e !== o && q.t - lastTick > 18) { lastTick = q.t; s.play(out ? 'tick' : 'snap', out ? .3 : .34, Math.random() * 1.2 - .6, out ? .8 + n.explode * .5 : 1.25 - n.explode * .4); }
        if (n.explode < .004 && p.explode >= .004) s.play('clack', .85);
        for (const k of ['stylus', 'legs']) { if (n[k] > .04 !== p[k] > .04) s.play('snap', .5, k === 'stylus' ? .5 : 0, 1.2); else if (n[k] > .96 && p[k] <= .96) s.play('tick', .4, k === 'stylus' ? .6 : 0, .8); }
        const fast = Math.min(1, Math.abs(n.explode - p.explode) / dt * .55 + Math.abs(n.lid - p.lid) / dt * .0008), t = s.ac.currentTime; wind.g.gain.setTargetAtTime(fast * .16, t, .05); wind.g.gain.setTargetAtTime(0, t + .09, .09); wind.f.frequency.setTargetAtTime(280 + fast * 900, t, .08);
      } };
    return s;
  };
  window.Clicks.render = render; window.Clicks.KNOCK = KNOCK;
})();
