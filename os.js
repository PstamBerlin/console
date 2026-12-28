/* os.js: the small Starlight that runs on the two screens of the simulator. It only draws on two canvases and
   listens to key(), stick() and touch(), so it works on the 3D console and on the flat screens alike.
   top: 1280 x 720 (109.8 mm wide), bottom: 640 x 480 (71 mm wide). */
(function () {
  'use strict';
  const DISP = '"Unbounded","Manrope",sans-serif', TXT = '"Manrope",system-ui,sans-serif', BUTTER = '#FDE68A', INK = '#2E1065';
  const LOOKS = [
    { en: 'Violet', de: 'Violett', a: '#140833', b: '#2A0F5E', c: '#5B2DB8', g1: '167,139,250', g2: '236,72,153' },
    { en: 'Ocean', de: 'Meer', a: '#041430', b: '#0A3266', c: '#1467A8', g1: '94,214,240', g2: '99,102,241' },
    { en: 'Sunset', de: 'Abendrot', a: '#2A0A2E', b: '#6B1B4F', c: '#C2415E', g1: '251,170,110', g2: '236,72,153' },
    { en: 'Forest', de: 'Wald', a: '#04211F', b: '#0B4540', c: '#1B7F68', g1: '110,231,183', g2: '129,140,248' }];
  const keep = { get(k, d) { try { let v = localStorage.getItem('console-' + k); if (v === null) return d; v = JSON.parse(v); if (typeof v !== typeof d) return d; if (typeof d !== 'number') return v; const [lo, hi] = { bright: [1, 5], look: [0, 3] }[k] || [0, 999999]; return Number.isInteger(v) && v >= lo && v <= hi ? v : d; } catch (_) { return d; } }, set(k, v) { try { localStorage.setItem('console-' + k, JSON.stringify(v)); } catch (_) { /* private window */ } } };
  const set = { look: keep.get('look', 0) % 4, bright: keep.get('bright', 5), clicks: keep.get('clicks', true) };   // one set of settings for both consoles on the page

  window.StarlightOS = function (o) {
    const T = o.top, B = o.bottom, L = (en, de) => (o.lang() === 'de' ? de : en), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let state = 'off', since = 0, until = 0, raf = 0, last = 0, app = null, awake = true, note = null, ink = 0;
    const held = {}, pad = { x: 0, y: 0 };

    // ---- sound: silent until the visitor turns it on ----
    let ac = null, out = null, loud = 2, sound = false;
    function tone(f, len, type, gain, when, slide) { if (!sound || !ac) return; const t = when || ac.currentTime, g = ac.createGain(), s = ac.createOscillator(); s.type = type || 'sine'; s.frequency.setValueAtTime(f, t); if (slide) s.frequency.exponentialRampToValueAtTime(slide, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain || .2, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(g); g.connect(out); s.start(t); s.stop(t + len + .02); }
    function hiss(len, gain, when, high) { if (!sound || !ac) return; const t = when || ac.currentTime, n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = high || 2500; g.gain.value = gain; s.buffer = b; s.connect(f); f.connect(g); g.connect(out); s.start(t); }
    function setSound(on, quiet) { sound = on; if (on && !ac) { if (!o.clicks.on(true)) { sound = false; return false; } ac = o.clicks.ac; out = o.clicks.out; } else o.clicks.on(on); if (ac) { if (on) ac.resume(); out.gain.value = on ? [.15, .35, .7][loud - 1] : 0; } if (on && !quiet) { tone(660, .12, 'triangle', .3); tone(990, .2, 'triangle', .3, ac.currentTime + .09); } return sound; }

    // ---- drawing helpers ----
    const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const text = (g, s, x, y, size, col, al, font, wt) => { g.font = (wt || 600) + ' ' + size + 'px ' + (font || TXT); g.fillStyle = col || '#fff'; g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); };
    const lines = (g, s, x, y, w, size, lh, col, al) => { g.font = '600 ' + size + 'px ' + TXT; let row = ''; for (const word of s.split(' ')) { const n = row ? row + ' ' + word : word; if (g.measureText(n).width > w && row) { text(g, row, x, y, size, col, al); y += lh; row = word; } else row = n; } text(g, row, x, y, size, col, al); return y + lh; };
    function wall(g, W, H, k) {
      const s = LOOKS[set.look], l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, s.a); l.addColorStop(.5, s.b); l.addColorStop(1, s.c); g.fillStyle = l; g.fillRect(0, 0, W, H);
      for (const [x, y, r, c, a] of [[.12, .96, .62, s.g1, .6], [.9, .92, .55, s.g2, .45]]) { const q = g.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r); q.addColorStop(0, 'rgba(' + c + ',' + a * (k || 1) + ')'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
    }
    const glass = (g, x, y, w, h, r, a) => { rr(g, x, y, w, h, r); g.fillStyle = 'rgba(16,7,40,' + (a || .5) + ')'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,.18)'; g.stroke(); };
    const star = (g, x, y, r, col, turn) => { g.save(); g.translate(x, y); g.rotate(turn || 0); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .22; g.strokeStyle = g.fillStyle = col; g.stroke(); g.fill(); g.restore(); };
    const rock = (g, x, y, r, turn) => { g.save(); g.translate(x, y); g.rotate(turn || 0); g.beginPath(); [1, .82, .98, .78, 1, .86, .95].forEach((q, i) => { const a = i * Math.PI * 2 / 7; g.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * q); }); g.closePath(); g.fillStyle = '#3B2A78'; g.strokeStyle = '#C4B4F4'; g.lineWidth = r * .16; g.lineJoin = 'round'; g.fill(); g.stroke(); g.fillStyle = '#C4B4F4'; for (const [a, b, c] of [[-.3, -.2, .16], [.35, .1, .12], [-.05, .42, .1]]) { g.beginPath(); g.arc(a * r, b * r, c * r, 0, 7); g.fill(); } g.restore(); };
    const heart = (g, x, y, r, full) => { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * .2, x - r * .8, y - r * 1.2, x, y - r * .35); g.bezierCurveTo(x + r * .8, y - r * 1.2, x + r * 1.7, y - r * .2, x, y + r); g.closePath(); if (full) { g.fillStyle = '#FB7185'; g.fill(); } g.lineWidth = r * .18; g.strokeStyle = full ? '#FB7185' : 'rgba(255,255,255,.4)'; g.stroke(); };

    // ---- the four apps ----
    const ICON = {
      drop(g, x, y, s) { star(g, x - s * .12, y - s * .16, s * .2, BUTTER, .2); g.lineWidth = s * .06; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + s * .08, s * .26, .15 * Math.PI, .85 * Math.PI); g.stroke(); g.beginPath(); g.moveTo(x - s * .3, y + s * .16); g.lineTo(x + s * .3, y + s * .16); g.stroke(); },
      draw(g, x, y, s) { g.lineCap = 'round'; g.lineWidth = s * .09; g.strokeStyle = '#6EE7B7'; g.beginPath(); g.moveTo(x - s * .28, y + s * .2); g.bezierCurveTo(x - s * .1, y - s * .16, x, y + s * .36, x + s * .28, y + s * .12); g.stroke(); g.save(); g.translate(x + s * .08, y - s * .1); g.rotate(.7); rr(g, -s * .06, -s * .26, s * .12, s * .36, s * .05); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.moveTo(-s * .06, s * .12); g.lineTo(s * .06, s * .12); g.lineTo(0, s * .22); g.fillStyle = BUTTER; g.fill(); g.restore(); },
      beats(g, x, y, s) { [['#FB7185', .3], ['#FDE68A', .5], ['#6EE7B7', .22], ['#93C5FD', .4]].forEach(([c, h], i) => { rr(g, x - s * .3 + i * s * .16, y + s * .25 - s * h, s * .11, s * h, s * .05); g.fillStyle = c; g.fill(); }); },
      set(g, x, y, s) { g.lineCap = 'round'; [[-.17, .1], [0, -.14], [.17, .04]].forEach(([dy, dx]) => { g.lineWidth = s * .05; g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(x - s * .27, y + s * dy); g.lineTo(x + s * .27, y + s * dy); g.stroke(); g.beginPath(); g.arc(x + s * dx, y + s * dy, s * .075, 0, 7); g.fillStyle = BUTTER; g.fill(); }); } };
    const LIST = [
      { id: 'drop', en: 'Hinge Drop', de: 'Hinge Drop', aen: 'Stars fall from the top screen, slip behind the hinge and come out below. Catch them, dodge the rocks.', ade: 'Sterne fallen vom oberen Bildschirm, rutschen hinter das Scharnier und kommen unten heraus. Fang sie, weich den Steinen aus.' },
      { id: 'draw', en: 'Draw', de: 'Malen', aen: 'Draw below with a finger, see it big on top. X turns on the mirrors.', ade: 'Unten mit dem Finger malen, oben groß ansehen. X schaltet die Spiegel ein.' },
      { id: 'beats', en: 'Beats', de: 'Beats', aen: 'Tap the pads and make a loop. Turn on the sound to hear it.', ade: 'Tipp auf die Felder und bau eine Schleife. Mit Ton kannst du sie hören.' },
      { id: 'set', en: 'Settings', de: 'Einstellungen', aen: 'Brightness, colour and key clicks.', ade: 'Helligkeit, Farbe und Tastenklicks.' }];
    let pick = 0; const ring = { x: 0, y: 0, vx: 0, vy: 0, ready: false }, tile = (i) => ({ x: 24 + (i % 2) * 300, y: 20 + (i >> 1) * 204, w: 292, h: 192 });

    const APPS = {
      home: {
        live: false,
        key(id) { const to = (n) => { if (n !== pick) { pick = n; blip(); draw(700); } }; if (id === 'left' && pick % 2) to(pick - 1); if (id === 'right' && !(pick % 2)) to(pick + 1); if (id === 'up' && pick > 1) to(pick - 2); if (id === 'down' && pick < 2) to(pick + 2); if (id === 'l') to((pick + 3) % 4); if (id === 'r') to((pick + 1) % 4); if (id === 'a' || id === 'start') open(LIST[pick].id); },
        touch(x, y, p) { if (p !== 'down') return; for (let i = 0; i < 4; i++) { const t = tile(i); if (x > t.x && x < t.x + t.w && y > t.y && y < t.y + t.h) { pick = i; draw(300); open(LIST[i].id); } } },
        step(dt) { const t = tile(pick); if (!ring.ready || o.calm) { ring.x = t.x; ring.y = t.y; ring.vx = ring.vy = 0; ring.ready = true; return; } for (const [p, v, g] of [['x', 'vx', t.x], ['y', 'vy', t.y]]) { const n = Math.min(dt, 34) / 2; for (let i = 0; i < 2; i++) { ring[v] += ((g - ring[p]) * .00042 - ring[v] * .023) * n; ring[p] += ring[v] * n; } } },
        draw() {
          wall(T, 1280, 720); wall(B, 640, 480, .7); const d = new Date(), a = LIST[pick], de = o.lang() === 'de';
          text(T, d.toLocaleTimeString(de ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit' }), 74, 236, 150, '#fff', 'left', DISP, 700);
          text(T, d.toLocaleDateString(de ? 'de-DE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), 82, 304, 40, 'rgba(255,255,255,.85)'); text(T, 'Starlight', 1206, 92, 32, 'rgba(255,255,255,.85)', 'right', DISP, 500);
          glass(T, 64, 392, 1152, 264, 40); rr(T, 100, 428, 192, 192, 44); T.fillStyle = 'rgba(255,255,255,.12)'; T.fill(); ICON[a.id](T, 196, 524, 200);
          text(T, a[o.lang()], 336, 490, 50, '#fff', 'left', DISP, 600); lines(T, L(a.aen, a.ade), 336, 544, 830, 32, 42, 'rgba(255,255,255,.88)');
          LIST.forEach((q, i) => { const t = tile(i); glass(B, t.x, t.y, t.w, t.h, 28, .5); ICON[q.id](B, t.x + t.w / 2, t.y + 76, 132); text(B, q[o.lang()], t.x + t.w / 2, t.y + 170, 23, '#fff', 'center', DISP, 500); });
          rr(B, ring.x, ring.y, 292, 192, 28); B.lineWidth = 6; B.strokeStyle = BUTTER; B.stroke(); text(B, L('A: open     Menu: home     Power: sleep', 'A: öffnen     Menü: Start     Power: Schlaf'), 320, 460, 21, 'rgba(255,255,255,.92)', 'center');
        }
      },

      // Hinge Drop: everything is measured in millimetres, so things fall in a straight line through the hinge.
      drop: {
        live: true, open() { Object.assign(this, { mode: 'ready', x: 0, tx: null, items: [], bits: [], score: 0, run: 0, lives: 3, t: 0, next: 0, dash: 0, shake: 0, best: keep.get('best', 0) }); },
        start() { this.open(); this.mode = 'play'; this.next = .4; tone(520, .1, 'triangle', .25); },
        key(id) { if (this.mode !== 'play') { if (id === 'a' || id === 'start') { if (this.mode === 'pause') this.mode = 'play'; else this.start(); } return; } if (id === 'start') this.mode = 'pause'; if (id === 'a' && this.dash < -.5) { this.dash = .22; hiss(.18, .12, 0, 900); } },
        touch(x, y, p) { if (p === 'down' && this.mode !== 'play') { this.key('a'); return; } this.tx = p === 'up' ? null : (x - 320) / 9.014; },
        step(ms) {
          const dt = ms / 1000; this.shake = Math.max(0, this.shake - dt * 3); for (const b of this.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 60 * dt; b.t -= dt; } this.bits = this.bits.filter((b) => b.t > 0); if (this.mode !== 'play') return;
          this.t += dt; this.dash -= dt; const s = 66 * (this.dash > 0 ? 2.6 : 1), dir = clamp((held.right ? 1 : 0) - (held.left ? 1 : 0) + pad.x, -1, 1); if (this.tx !== null) this.x += clamp(this.tx - this.x, -170 * dt, 170 * dt); else this.x += dir * s * dt; this.x = clamp(this.x, -29, 29);
          this.next -= dt; const speed = 27 + Math.min(34, this.t * .55); if (this.next <= 0) { const k = Math.random(), kind = k < .3 + Math.min(.16, this.t * .003) ? 'rock' : k > .95 ? 'moon' : 'star', to = Math.random() * 60 - 30, from = clamp(to + (Math.random() * 44 - 22), -50, 50); this.items.push({ kind, y: -5, x: from, from, to, turn: Math.random() * 6, spin: Math.random() * 3 - 1.5, v: speed * (.85 + Math.random() * .3) }); this.next = Math.max(.34, 1.05 - this.t * .011) * (.7 + Math.random() * .6); }
          for (const i of this.items) { i.y += i.v * dt; i.turn += i.spin * dt; i.x = i.from + (i.to - i.from) * Math.min(1, Math.max(0, i.y) / 74); const d = i.y - 118; if (!i.gone && d > -1.5 && d < 3.5 && Math.abs(i.x - this.x) < (i.kind === 'rock' ? 7 : 8.6)) { i.gone = true; if (i.kind === 'rock') { this.lives--; this.run = 0; this.shake = 1; hiss(.3, .3, 0, 200); tone(140, .3, 'square', .18, 0, 60); o.buzz(60); if (!this.lives) this.over(); } else { this.run++; this.score += (i.kind === 'moon' ? 5 : 1) * (1 + Math.floor(this.run / 10)); tone(560 * Math.pow(1.06, Math.min(12, this.run % 13)), .12, 'triangle', .22); } for (let k = 0; k < 10; k++) this.bits.push({ x: i.x, y: 116, vx: Math.random() * 50 - 25, vy: -Math.random() * 40, t: .5, c: i.kind === 'rock' ? '#C4B4F4' : BUTTER }); } else if (!i.gone && i.y > 131) { i.gone = true; if (i.kind === 'star') this.run = 0; } }
          this.items = this.items.filter((i) => !i.gone);
        },
        over() { this.mode = 'over'; this.fresh = this.score > this.best; if (this.fresh) { this.best = this.score; keep.set('best', this.best); } },
        thing(g, i, x, y, k) { if (i.kind === 'rock') rock(g, x, y, 4.6 * k, i.turn); else if (i.kind === 'moon') { g.save(); g.translate(x, y); g.rotate(i.turn * .3); g.beginPath(); g.arc(0, 0, 4.8 * k, .6, 5.6); g.arc(2.6 * k, 0, 3.9 * k, 5.4, .85, true); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore(); } else star(g, x, y, 3.7 * k, BUTTER, i.turn); },
        draw() {
          wall(T, 1280, 720, .8); wall(B, 640, 480, .8); T.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 46; i++) { const q = 1 + (i % 3); T.fillRect((i * 397) % 1280, (i * 251 + this.t * q * 6) % 720, q + 1, q + 1); }
          const K = 11.66, k = 9.014, sx = this.shake ? Math.sin(this.shake * 40) * 10 * this.shake : 0; for (const i of this.items) { if (i.y < 67) this.thing(T, i, 640 + i.x * K, i.y * K, K); if (i.y > 70) this.thing(B, i, 320 + i.x * k + sx, (i.y - 75.5) * k, k); }
          const x = 320 + this.x * k + sx, y = 42 * k; for (const b of this.bits) { B.globalAlpha = Math.max(0, b.t * 2); B.fillStyle = b.c; B.fillRect(320 + b.x * k, (b.y - 75.5) * k, 7, 7); } B.globalAlpha = 1;
          B.lineCap = 'round'; B.lineWidth = 9; B.strokeStyle = '#fff'; B.beginPath(); B.arc(x, y - 4, 60, .1 * Math.PI, .9 * Math.PI); B.stroke(); B.lineWidth = 11; B.strokeStyle = this.dash > 0 ? BUTTER : '#A78BFA'; B.beginPath(); B.moveTo(x - 70, y + 2); B.lineTo(x + 70, y + 2); B.stroke();
          text(T, String(this.score), 60, 128, 92, '#fff', 'left', DISP, 700); text(T, L('Best ', 'Rekord ') + this.best, 64, 178, 32, 'rgba(255,255,255,.88)'); for (let i = 0; i < 3; i++) heart(T, 1060 + i * 74, 88, 24, i < this.lives); if (this.run >= 10) text(T, 'x' + (1 + Math.floor(this.run / 10)), 1208, 178, 46, BUTTER, 'right', DISP, 700);
          if (this.mode !== 'play') { const h = { ready: 'Hinge Drop', pause: L('Paused', 'Pause'), over: this.fresh ? L('New best!', 'Neuer Rekord!') : L('Well played', 'Gut gespielt') }[this.mode]; glass(T, 200, 236, 880, 290, 44, .78); text(T, h, 640, 340, 74, '#fff', 'center', DISP, 700); text(T, this.mode === 'over' ? L('Score ', 'Punkte ') + this.score : L('Catch stars, dodge rocks', 'Sterne fangen, Steinen ausweichen'), 640, 410, 38, 'rgba(255,255,255,.9)', 'center'); text(T, L('Press A or touch the lower screen', 'Drück A oder tipp unten auf den Bildschirm'), 640, 476, 34, BUTTER, 'center', TXT, 700); if (this.mode !== 'over') { glass(B, 70, 90, 500, 170, 28, .72); text(B, L('D-pad, stick or finger: move', 'Steuerkreuz, Stick oder Finger: bewegen'), 320, 150, 23, '#fff', 'center'); text(B, L('A: dash     Start: pause     Back: home', 'A: Sprint     Start: Pause     Zurück: Start'), 320, 204, 22, 'rgba(255,255,255,.9)', 'center'); } }
        }
      },

      draw: {
        live: false, open() { if (!this.c) { this.c = document.createElement('canvas'); this.c.width = 640; this.c.height = 392; this.g = this.c.getContext('2d'); this.clear(); this.col = 0; this.size = 1; this.mirror = false; } this.at = null; this.cur = { x: 320, y: 196, on: false }; },
        cols: ['#FFFFFF', '#FDE68A', '#FB7185', '#F472B6', '#A78BFA', '#60A5FA', '#6EE7B7'], clear() { const g = this.g, l = g.createLinearGradient(0, 0, 0, 392); l.addColorStop(0, '#1B0C44'); l.addColorStop(1, '#37187A'); g.fillStyle = l; g.fillRect(0, 0, 640, 392); },
        line(x, y, a, b) { const g = this.g; g.lineCap = 'round'; g.strokeStyle = this.cols[this.col]; g.lineWidth = [5, 11, 24][this.size]; for (const [sx, sy] of this.mirror ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 1]]) { const f = (v, s, m) => (s > 0 ? v : m - v); g.beginPath(); g.moveTo(f(x, sx, 640), f(y, sy, 392)); g.lineTo(f(a, sx, 640) + .01, f(b, sy, 392)); g.stroke(); } },
        key(id) { if (id === 'l') this.col = (this.col + 6) % 7; if (id === 'r') this.col = (this.col + 1) % 7; if (id === 'x') this.mirror = !this.mirror; if (id === 'y') this.clear(); if (id === 'l2') this.size = Math.max(0, this.size - 1); if (id === 'r2') this.size = Math.min(2, this.size + 1); if (['up', 'down', 'left', 'right', 'a'].includes(id)) { this.cur.on = true; if (id === 'a') this.line(this.cur.x, this.cur.y, this.cur.x, this.cur.y); } },
        step(ms) { const x = clamp((held.right ? 1 : 0) - (held.left ? 1 : 0) + pad.x, -1, 1), y = clamp((held.down ? 1 : 0) - (held.up ? 1 : 0) - pad.y, -1, 1); if (!x && !y) return; const c = this.cur, a = clamp(c.x + x * ms * .22, 0, 640), b = clamp(c.y + y * ms * .22, 0, 392); c.on = true; if (held.a) this.line(c.x, c.y, a, b); c.x = a; c.y = b; draw(60); },
        touch(x, y, p) { if (p === 'up') { this.at = null; return; } if (y < 392 || this.at) { y = Math.min(y, 391); const q = this.at || { x, y }; this.cur.on = false; this.line(q.x, q.y, x, y); this.at = { x, y }; return; } if (p !== 'down') return; blip(); if (x < 392) this.col = clamp(Math.floor((x - 8) / 55), 0, 6); else if (x < 476) this.size = (this.size + 1) % 3; else if (x < 560) this.mirror = !this.mirror; else this.clear(); },
        draw() {
          wall(T, 1280, 720, .7); T.save(); rr(T, 130, 40, 1020, 625, 36); T.clip(); T.drawImage(this.c, 130, 40, 1020, 625); T.restore(); rr(T, 130, 40, 1020, 625, 36); T.lineWidth = 5; T.strokeStyle = 'rgba(255,255,255,.4)'; T.stroke();
          B.drawImage(this.c, 0, 0); B.fillStyle = '#140833'; B.fillRect(0, 392, 640, 88); this.cols.forEach((c, i) => { B.beginPath(); B.arc(36 + i * 55, 436, 19, 0, 7); B.fillStyle = c; B.fill(); if (i === this.col) { B.beginPath(); B.arc(36 + i * 55, 436, 26, 0, 7); B.lineWidth = 4; B.strokeStyle = BUTTER; B.stroke(); } });
          const cell = (x, on) => { rr(B, x, 402, 74, 68, 18); B.fillStyle = on ? BUTTER : 'rgba(255,255,255,.12)'; B.fill(); }; cell(398, false); B.beginPath(); B.arc(435, 436, [4, 8, 15][this.size], 0, 7); B.fillStyle = '#fff'; B.fill(); cell(480, this.mirror); B.strokeStyle = B.fillStyle = this.mirror ? INK : '#fff'; B.lineWidth = 3; B.beginPath(); B.moveTo(517, 412); B.lineTo(517, 460); B.stroke(); for (const s of [-1, 1]) { B.beginPath(); B.moveTo(517 + s * 7, 450); B.lineTo(517 + s * 7, 420); B.lineTo(517 + s * 27, 450); B.closePath(); s < 0 ? B.fill() : B.stroke(); } cell(562, false); B.strokeStyle = '#fff'; B.lineWidth = 5; B.lineCap = 'round'; B.beginPath(); B.moveTo(586, 422); B.lineTo(612, 450); B.moveTo(612, 422); B.lineTo(586, 450); B.stroke();
          if (this.cur.on) { B.beginPath(); B.arc(this.cur.x, this.cur.y, 14, 0, 7); B.lineWidth = 3; B.strokeStyle = '#fff'; B.stroke(); }
        }
      },

      beats: {
        live: true, rows: [['#FDE68A', 'C'], ['#6EE7B7', 'G'], ['#60A5FA', 'Tss'], ['#FB7185', 'Bum']],
        open() { if (!this.g) { this.g = ['10010010', '00100101', '01010111', '10001000'].map((r) => [...r].map(Number)); this.bpm = 104; } this.c = { x: 0, y: 0, on: false }; this.play = true; this.pos = -1; this.clock = 0; this.hit = [0, 0, 0, 0]; },
        tap(x, y) { this.g[y][x] ^= 1; if (this.g[y][x]) this.sound(y, x); }, sound(r, x) { if (r === 3) tone(150, .22, 'sine', .7, 0, 45); else if (r === 2) hiss(.07, .22, 0, 6000); else tone([523, 587, 659, 784, 880, 784, 659, 587][x] * (r ? .5 : 1), r ? .3 : .18, r ? 'sawtooth' : 'triangle', r ? .1 : .24); },
        key(id) { const c = this.c; if (id === 'left') c.x = (c.x + 7) % 8; if (id === 'right') c.x = (c.x + 1) % 8; if (id === 'up') c.y = (c.y + 3) % 4; if (id === 'down') c.y = (c.y + 1) % 4; if (['left', 'right', 'up', 'down', 'a'].includes(id)) c.on = true; if (id === 'a') this.tap(c.x, c.y); if (id === 'x') this.g.forEach((r) => r.fill(0)); if (id === 'y') this.g = this.g.map((r, i) => r.map((_, k) => +(Math.random() < [.35, .3, .5, k % 4 ? .12 : .9][i]))); if (id === 'l') this.bpm = Math.max(60, this.bpm - 8); if (id === 'r') this.bpm = Math.min(180, this.bpm + 8); if (id === 'start') this.play = !this.play; },
        touch(x, y, p) { if (p !== 'down') return; this.c.on = false; if (y < 408) this.tap(clamp(x / 80 | 0, 0, 7), clamp(y / 102 | 0, 0, 3)); else if (x < 200) this.key('start'); else if (x < 420) this.key('y'); else this.key('x'); },
        step(ms) { this.hit = this.hit.map((h) => Math.max(0, h - ms / 420)); if (!this.play) return; this.clock -= ms; if (this.clock <= 0) { this.clock = Math.max(this.clock + 30000 / this.bpm, 0); this.pos = (this.pos + 1) % 8; this.g.forEach((r, y) => { if (r[this.pos]) { this.sound(y, this.pos); this.hit[y] = 1; } }); } },
        draw() {
          wall(T, 1280, 720, .8); wall(B, 640, 480, .5); const w = 230; this.rows.forEach(([c], i) => { const h = 90 + this.hit[i] * 380, x = 110 + i * 276; rr(T, x, 640 - h, w, h, 44); T.fillStyle = c; T.globalAlpha = .55 + this.hit[i] * .45; T.fill(); T.globalAlpha = 1; }); text(T, this.bpm + ' BPM', 1206, 100, 38, '#fff', 'right', DISP, 600); text(T, 'Beats', 74, 104, 54, '#fff', 'left', DISP, 700); if (!sound) text(T, L('Sound is off. The switch is under the console.', 'Der Ton ist aus. Der Schalter ist unter der Konsole.'), 76, 158, 32, BUTTER);
          this.g.forEach((r, y) => r.forEach((v, x) => { rr(B, x * 80 + 6, y * 102 + 6, 68, 90, 18); B.fillStyle = v ? this.rows[y][0] : x === this.pos && this.play ? 'rgba(255,255,255,.26)' : 'rgba(16,7,40,.5)'; B.globalAlpha = v && x !== this.pos ? .78 : 1; B.fill(); B.globalAlpha = 1; if (v && x === this.pos) { B.lineWidth = 5; B.strokeStyle = '#fff'; B.stroke(); } if (this.c.on && this.c.x === x && this.c.y === y) { rr(B, x * 80 + 3, y * 102 + 3, 74, 96, 20); B.lineWidth = 5; B.strokeStyle = BUTTER; B.stroke(); } }));
          [[10, 188, this.play ? L('Stop', 'Stopp') : L('Play', 'Start')], [206, 210, L('Surprise', 'Zufall')], [424, 206, L('Clear', 'Leeren')]].forEach(([x, q, s]) => { glass(B, x, 414, q, 58, 20, .6); text(B, s, x + q / 2, 451, 23, '#fff', 'center', TXT, 700); });
        }
      },

      set: {
        live: false, row: 0, open() { this.row = 0; }, change(r, d) { if (r === 0) { set.bright = clamp(set.bright + d, 1, 5); keep.set('bright', set.bright); } if (r === 1) { set.look = (set.look + d + 4) % 4; keep.set('look', set.look); } if (r === 2) { set.clicks = !set.clicks; keep.set('clicks', set.clicks); } blip(); },
        key(id) { if (id === 'up') this.row = (this.row + 3) % 4; if (id === 'down') this.row = (this.row + 1) % 4; if (id === 'left') this.change(this.row, -1); if (id === 'right' || id === 'a') this.change(this.row, this.row === 0 && id === 'a' && set.bright === 5 ? -4 : 1); },
        touch(x, y, p) { if (p === 'up') return; const r = clamp((y - 16) / 114 | 0, 0, 3); if (r === 0 && x > 290) { this.row = 0; set.bright = clamp(Math.round((x - 300) / 72) + 1, 1, 5); keep.set('bright', set.bright); return; } if (p !== 'down') return; this.row = r; if (r === 1 && x > 290) { set.look = clamp((x - 296) / 80 | 0, 0, 3); keep.set('look', set.look); blip(); } else if (r === 2) this.change(2, 1); },
        draw() {
          wall(T, 1280, 720); wall(B, 640, 480, .7); const rows = [[L('Brightness', 'Helligkeit'), L('How bright both screens are.', 'Wie hell beide Bildschirme sind.')], [L('Colour', 'Farbe'), LOOKS[set.look][o.lang()]], [L('Key clicks', 'Tastenklicks'), L('A small click when you press a button. Needs the sound.', 'Ein kleiner Klick bei jedem Knopf. Braucht den Ton.')], [L('About', 'Über'), L('Starlight is Peter\'s own version of BananaOS. This is a simulation in your browser. The real console is not built yet.', 'Starlight ist Peters eigene Version von BananaOS. Das hier ist eine Simulation im Browser. Die echte Konsole ist noch nicht gebaut.')]];
          text(T, L('Settings', 'Einstellungen'), 74, 150, 72, '#fff', 'left', DISP, 700); glass(T, 64, 230, 1152, 400, 40); text(T, rows[this.row][0], 120, 336, 54, BUTTER, 'left', DISP, 600); lines(T, rows[this.row][1], 120, 416, 1030, 42, 58, '#fff');
          rows.forEach((r, i) => { const y = 16 + i * 114; glass(B, 16, y, 608, 102, 24, .52); if (i === this.row) { rr(B, 16, y, 608, 102, 24); B.lineWidth = 5; B.strokeStyle = BUTTER; B.stroke(); } text(B, r[0], 44, y + 61, 27, '#fff', 'left', TXT, 700); });
          rr(B, 300, 55, 288, 24, 12); B.fillStyle = 'rgba(255,255,255,.2)'; B.fill(); rr(B, 300, 55, 288 * set.bright / 5, 24, 12); B.fillStyle = BUTTER; B.fill(); LOOKS.forEach((l, i) => { B.beginPath(); B.arc(336 + i * 80, 181, 26, 0, 7); B.fillStyle = l.c; B.fill(); B.lineWidth = i === set.look ? 6 : 2; B.strokeStyle = i === set.look ? BUTTER : 'rgba(255,255,255,.5)'; B.stroke(); });
          rr(B, 500, 273, 88, 44, 22); B.fillStyle = set.clicks ? BUTTER : 'rgba(255,255,255,.2)'; B.fill(); B.beginPath(); B.arc(set.clicks ? 566 : 522, 295, 16, 0, 7); B.fillStyle = set.clicks ? INK : '#fff'; B.fill(); text(B, set.clicks ? L('on', 'an') : L('off', 'aus'), 484, 304, 25, '#fff', 'right');
        }
      }
    };

    const blip = () => tone(880, .06, 'triangle', .14), click = (id, d) => { if (set.clicks) o.clicks[d ? 'press' : 'release'](id); };
    function open(id) { app = APPS[id]; app.id = id; if (app.open) app.open(); ink = o.calm ? 0 : 1; if (id !== 'home') tone(660, .1, 'triangle', .18); o.onapp(id); draw(500); }
    function show(en, de, level) { note = { en, de, level, t: performance.now() + 1500 }; draw(1600); }
    const draw = (ms) => { until = Math.max(until, performance.now() + (ms || 0)); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    function dark() { for (const [g, w, h] of [[T, 1280, 720], [B, 640, 480]]) { g.globalAlpha = 1; g.fillStyle = '#05020c'; g.fillRect(0, 0, w, h); } o.dirty(); }
    function frame(t) {
      raf = 0; const dt = last ? Math.min(50, t - last) : 16; last = t; if (state === 'off' || state === 'sleep') { dark(); return; }
      if (state === 'boot') {
        const k = clamp((t - since) / 1500, 0, 1), e = 1 - Math.pow(1 - k, 3); dark(); T.globalAlpha = B.globalAlpha = e; wall(T, 1280, 720); wall(B, 640, 480); T.globalAlpha = B.globalAlpha = 1; T.globalAlpha = clamp(k * 2 - .3, 0, 1); text(T, 'Starlight', 640, 390 + (1 - e) * 30, 104, '#fff', 'center', DISP, 700); T.globalAlpha = 1; rr(B, 180, 232, 280, 14, 7); B.fillStyle = 'rgba(255,255,255,.25)'; B.fill(); rr(B, 180, 232, Math.max(14, 280 * e), 14, 7); B.fillStyle = BUTTER; B.fill();
        if (k >= 1) { state = 'on'; open('home'); }
      } else {
        if (app.step) app.step(dt); app.draw(); if (ink > 0) { ink = Math.max(0, ink - dt / 220); for (const [g, w, h] of [[T, 1280, 720], [B, 640, 480]]) { g.fillStyle = 'rgba(10,4,28,' + ink * .85 + ')'; g.fillRect(0, 0, w, h); } }
        if (note && t < note.t) { glass(T, 340, 580, 600, 104, 40, .86); text(T, L(note.en, note.de), 640, note.level === undefined ? 645 : 630, 36, '#fff', 'center', TXT, 700); if (note.level !== undefined) { rr(T, 440, 650, 400, 12, 6); T.fillStyle = 'rgba(255,255,255,.25)'; T.fill(); rr(T, 440, 650, 400 * note.level, 12, 6); T.fillStyle = BUTTER; T.fill(); } }
        const b = (5 - set.bright) * .15; if (b) for (const [g, w, h] of [[T, 1280, 720], [B, 640, 480]]) { g.fillStyle = 'rgba(0,0,0,' + b + ')'; g.fillRect(0, 0, w, h); }
      }
      o.dirty(); const idle = app && app.id === 'drop' && app.mode !== 'play' && !app.bits.length; if (!raf && awake && (state === 'boot' || (app.live && !idle) || t < until || Object.values(held).some(Boolean) || pad.x || pad.y)) raf = requestAnimationFrame(frame);
    }
    const api = {
      get on() { return state === 'on' || state === 'boot'; }, get state() { return state; }, get app() { return app && app.id; }, get game() { return APPS.drop; }, settings: set,
      power(on) { if (on === undefined) on = !api.on; if (on && state === 'sleep' && app) { state = 'on'; draw(400); } else if (on && !api.on) { state = 'boot'; since = performance.now(); if (sound && ac) [392, 523, 659, 784].forEach((f, i) => tone(f, .5, 'triangle', .16, ac.currentTime + .15 + i * .12)); draw(100); } else if (!on && api.on) { state = state === 'boot' ? 'off' : 'sleep'; if (app && app.id === 'drop' && app.mode === 'play') app.mode = 'pause'; draw(); } o.onstate(state); },
      key(id, d) {
        click(id, d); if (id === 'power') { if (d) api.power(); return; } if (state !== 'on') { held[id] = false; return; } held[id] = d; if (!d) { draw(120); return; }
        if (id === 'volume') { loud = loud % 3 + 1; if (sound && ac) out.gain.value = [.15, .35, .7][loud - 1]; if (sound) { blip(); show('Volume', 'Lautstärke', loud / 3); } else show('The sound is off', 'Der Ton ist aus'); return; }
        if (id === 'menu' || id === 'back' || (id === 'b' && app.id !== 'home')) { if (app.id !== 'home') { tone(440, .1, 'triangle', .16); open('home'); } return; }
        if (id === 'select') { APPS.set.change(1, 1); show(LOOKS[set.look].en, LOOKS[set.look].de); return; }
        if ((id === 'l2' || id === 'r2') && app.id !== 'draw') { set.bright = clamp(set.bright + (id === 'r2' ? 1 : -1), 1, 5); keep.set('bright', set.bright); show('Brightness', 'Helligkeit', set.bright / 5); return; }
        app.key(id); draw(700);
      },
      stick(id, x, y) { pad.x = Math.abs(x) > .15 ? x : 0; pad.y = Math.abs(y) > .15 ? y : 0; if (state !== 'on') return; if (app.id === 'home' || app.id === 'set' || app.id === 'beats') { const d = Math.abs(x) > .6 ? (x > 0 ? 'right' : 'left') : Math.abs(y) > .6 ? (y > 0 ? 'up' : 'down') : null; if (d && d !== pad.last) app.key(d); pad.last = d; } draw(500); },
      touch(x, y, p) { if (state !== 'on') return; app.touch(x, y, p); draw(400); },
      sound: setSound, visible(v) { if (v === awake) return; awake = v; if (!v && app && app.id === 'drop' && app.mode === 'play') app.mode = 'pause'; if (v) draw(100); }, redraw: () => draw(100), letGo() { for (const k in held) held[k] = false; pad.x = pad.y = 0; }
    };
    setInterval(() => { if (state === 'on' && app.id === 'home' && awake && !document.hidden) draw(); }, 15000); dark(); return api;
  };
})();
