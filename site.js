/* site.js: joins the page, the 3D console (console3d.js) and the little Aurora OS (os.js). */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), root = document.documentElement, lang = () => root.lang, t = (en, de) => (lang() === 'de' ? de : en), both = (en, de) => `<span class="en" lang="en">${en}</span><span class="de" lang="de">${de}</span>`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 900px)');
  const say = (en, de) => { $('say').textContent = t(en, de); };

  // ---- the simulator ----
  const PLAY = () => (phone.matches ? { turn: 0, tilt: 48, far: 290, x: 0, y: 68, z: 30 } : { turn: 0, tilt: 46, far: 318, x: 0, y: 69, z: 31 }), SHUT = { turn: -22, tilt: 44, far: 330, x: 0, y: 52, z: 14, lid: 0 };
  const clicks = Clicks(), hear = matchMedia('(pointer: fine)').matches;
  let os = null, playing = false, flat = false, lidOpen = false;
  const c = Console3D($('sim'), Object.assign({ page: 'pan-y', onpress: (id, d) => os.key(id, d), ontouch: (x, y, p) => { if (p === 'down') clicks.tap(); os.touch(x, y, p); }, onmove: (n) => clicks.follow(n), onstick: (id, x, y) => os.stick(id, x, y), onlost: () => setFlat(true) }, SHUT));
  const mk = (w, h) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e.getContext('2d'); }, top = c ? c.top : mk(1280, 720), bottom = c ? c.bottom : mk(640, 480);
  os = AuroraOS({ top, bottom, lang, clicks, calm, dirty: () => { if (c && !flat) c.dirty(); }, buzz: (ms) => { if (navigator.vibrate && playing) navigator.vibrate(ms); },
    onapp: (id) => { const n = { home: ['Home screen', 'Startbildschirm'], drop: ['Hinge Drop is open', 'Hinge Drop ist offen'], draw: ['Draw is open', 'Malen ist offen'], beats: ['Beats is open', 'Beats ist offen'], set: ['Settings are open', 'Einstellungen sind offen'] }[id]; if (playing) say(n[0], n[1]); },
    onstate: () => label() });
  function label() { $('go').innerHTML = !playing ? both('Turn it on', 'Einschalten') : os.on ? both('Put it to sleep', 'Schlafen legen') : both('Wake it up', 'Aufwecken'); }
  function press(id, d) { if (c) c.press(id, d); os.key(id, d); }
  function setLid(v, glide) { v = +v; $('lid').value = v; if (c) { if (glide) c.to({ lid: v }); else c.jump({ lid: v }); } const open = v > 25; if (open !== lidOpen) { lidOpen = open; if (open) os.power(true); else if (os.on) os.power(false); say(open ? 'The lid is open' : 'The lid is closed, the console sleeps', open ? 'Der Deckel ist offen' : 'Der Deckel ist zu, die Konsole schläft'); } }
  function start() { if (playing) return; playing = true; if (c) c.to(PLAY()); setLid(125, true); os.power(true); label(); }
  $('go').onclick = () => { if (!playing) { start(); return; } if (!os.on && !lidOpen) setLid(125, true); else os.power(); };
  const toPlay = () => { $('play').scrollIntoView({ block: 'start' }); start(); (flat ? $('flat') : $('sim')).focus({ preventScroll: true }); };
  $('try').onclick = $('skipfilm').onclick = toPlay;
  $('lid').oninput = (e) => setLid(e.target.value);
  $('ghost').onclick = () => { const on = $('ghost').getAttribute('aria-pressed') !== 'true'; $('ghost').setAttribute('aria-pressed', on); if (flat && on) setFlat(false); c.to({ ghost: on ? 1 : 0 }); };
  const speakers = [...document.querySelectorAll('.snd')], paintSound = () => { for (const b of speakers) { b.setAttribute('aria-pressed', clicks.live); b.innerHTML = clicks.live ? both('Sound is on', 'Ton ist an') : both('Turn on sound', 'Ton anmachen'); } };
  for (const b of speakers) b.onclick = () => { os.sound(!clicks.live); if (fos) fos.sound(clicks.live, true); paintSound(); if (clicks.live) clicks.play('clack', .8); os.redraw(); };
  paintSound();
  $('home').onclick = () => { if (flat) setFlat(false); setLid(125, true); c.to(Object.assign({ stylus: 0, legs: 0 }, PLAY())); };
  function setFlat(on) { flat = on; $('flat').hidden = !on; $('sim').hidden = on; $('stage').classList.toggle('wide', on); $('big').setAttribute('aria-pressed', on); if (on) { $('flat').append(top.canvas, bottom.canvas); top.canvas.setAttribute('aria-hidden', 'true'); $('flat').tabIndex = 0; if (!lidOpen) setLid(125); if (!playing) { playing = true; os.power(true); label(); } } else c.dirty(); os.redraw(); }
  $('big').onclick = () => setFlat(!flat);
  { const e = bottom.canvas; let down = false; const at = (q, p) => { const r = e.getBoundingClientRect(); os.touch((q.clientX - r.left) / r.width * 640, (q.clientY - r.top) / r.height * 480, p); }; e.addEventListener('pointerdown', (q) => { down = true; e.setPointerCapture(q.pointerId); at(q, 'down'); }); e.addEventListener('pointermove', (q) => { if (down) at(q, 'move'); }); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { if (down) os.touch(-1, -1, 'up'); down = false; }); }
  if (!c) { start(); setFlat(true); for (const id of ['ghost', 'home', 'big']) $(id).hidden = true; document.querySelector('.lid').hidden = true; }

  // keys: only while the console has the focus
  const KEYS = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right', a: 'a', b: 'b', x: 'x', y: 'y', q: 'l', w: 'r', 1: 'l2', 2: 'r2', ' ': 'select', backspace: 'back', m: 'menu', enter: 'start', v: 'volume', p: 'power' }, STICK = { i: ['stick_left', 0, 1], k: ['stick_left', 0, -1], j: ['stick_left', -1, 0], l: ['stick_left', 1, 0], t: ['stick_right', 0, 1], g: ['stick_right', 0, -1], f: ['stick_right', -1, 0], h: ['stick_right', 1, 0] }, held = new Set();
  const lean = () => { for (const s of ['stick_left', 'stick_right']) { let x = 0, y = 0; for (const k of held) if (STICK[k] && STICK[k][0] === s) { x += STICK[k][1]; y += STICK[k][2]; } const n = Math.max(1, Math.hypot(x, y)); if (c) c.stick(s, x / n, y / n); lean[s] = [x / n, y / n]; } const [a, b] = [lean.stick_left, lean.stick_right]; os.stick('stick_left', a[0] || b[0], a[1] || b[1]); };
  const letGo = () => { for (const k of held) if (KEYS[k]) press(KEYS[k], false); held.clear(); lean(); };
  for (const box of [$('sim'), $('flat')]) {
    box.addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey || !(KEYS[k] || STICK[k])) return; e.preventDefault(); if (e.repeat || held.has(k)) return; held.add(k); if (!playing) { $('go').click(); return; } if (KEYS[k]) press(KEYS[k], true); else lean(); });
    box.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (!held.delete(k)) return; if (KEYS[k]) press(KEYS[k], false); else lean(); }); box.addEventListener('blur', letGo);
  }
  $('sim').addEventListener('pointerdown', start);
  new IntersectionObserver((e) => { if (e[e.length - 1].intersectionRatio > .6) start(); }, { threshold: [0, .6, 1] }).observe($('stage'));   // it opens by itself when you get there
  // the big buttons on the page
  for (const b of $('pad').querySelectorAll('button')) {
    const id = b.dataset.k; let on = false; const go = (d) => { if (on === d) return; on = d; b.classList.toggle('held', d); if (d && !playing) { $('go').click(); on = false; b.classList.remove('held'); return; } press(id, d); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { /* gone already */ } go(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => go(false));
    b.addEventListener('click', (e) => { if (e.detail === 0) { go(true); setTimeout(() => go(false), 90); } }); b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  const LISTK = [['D-pad', 'Steuerkreuz', '\u2190 \u2191 \u2193 \u2192'], ['A  B  X  Y', 'A  B  X  Y', 'A  B  X  Y'], ['L and R', 'L und R', 'Q  W'], ['L2 and R2', 'L2 und R2', '1  2'], ['Start', 'Start', 'Enter'], ['Select', 'Select', t('Space', 'Leertaste'), 'Leertaste'], ['Back', 'Zurück', 'Backspace', 'Löschtaste'], ['Menu', 'Menü', 'M'], ['Left stick', 'Linker Stick', 'I  J  K  L'], ['Right stick', 'Rechter Stick', 'T  F  G  H'], ['Volume', 'Lautstärke', 'V'], ['Power', 'Power', 'P']];
  $('keygrid').innerHTML = LISTK.map(([en, de, k, kd]) => `<div><span>${both(en, de)}</span><kbd>${kd ? both(k === 'Leertaste' ? 'Space' : k, kd) : k}</kbd></div>`).join('');
  new IntersectionObserver((e) => { const v = e[e.length - 1].isIntersecting; os.visible(v); if (!v) letGo(); }).observe($('stage')); document.addEventListener('visibilitychange', () => { os.visible(!document.hidden); if (used) fos.visible(!document.hidden); }); phone.addEventListener('change', () => { if (c && playing) c.to(PLAY()); });

  // ---- the film: the scroll position moves it, forwards and backwards ----
  const L2 = (en, de) => [en, de || en], FAR = { lid: 125, explode: 1, dim: 1, sx: .3 }, STEPS = [
    { cam: { turn: -28, tilt: 28, far: 345, at: [0, 62, 27], lid: 125, explode: 0, dim: 0, sx: .3 } },
    { cam: { turn: -34, tilt: 17, far: 590, at: [0, 62, 16], lid: 125, explode: 1, dim: 0, sx: .3 }, h: L2('This is all of it', 'Das ist alles, was drin ist'), p: L2('Every layer, every board and every screw comes from the 3D model we designed.', 'Jede Schicht, jede Platine und jede Schraube kommt aus dem 3D-Modell, das wir entworfen haben.') },
    { on: ['module', 'chips', 'module_frame'], cam: { turn: -26, tilt: 38, far: 270 }, h: L2('The chip', 'Der Chip'), p: L2('The brain is a small computer board of its own.', 'Das Gehirn ist eine kleine eigene Computerplatine.'), s: [['Computer', 'Computer', 'Radxa CM5'], ['Chip', 'Chip', 'RK3588S2'], ['Cores', 'Kerne', '8'], ['Memory', 'Speicher', '4 GB'], ['Storage', 'Platz', '32 GB + microSD']] },
    { on: ['heat_plate', 'heat_pipe', 'fan', 'fins'], cam: { turn: 24, tilt: 34, far: 290 }, h: L2('The cooling', 'Die Kühlung'), p: L2('Copper carries the heat away from the chip. The fan blows it out of the back.', 'Kupfer trägt die Wärme vom Chip weg. Der Lüfter bläst sie hinten hinaus.'), s: [['Heat pipe', 'Wärmerohr', 'Copper', 'Kupfer'], ['Air', 'Luft', 'Small fan, on only when warm', 'Kleiner Lüfter, nur wenn es warm wird']] },
    { on: ['battery'], cam: { turn: -34, tilt: 30, far: 300 }, h: L2('The battery', 'Der Akku'), p: L2('It fills most of the left half.', 'Er füllt fast die ganze linke Hälfte.'), s: [['Size', 'Größe', '4200 mAh'], ['Charging', 'Laden', 'USB-C, planned up to 18 W', 'USB-C, geplant bis 18 W']] },
    { on: ['top_glass', 'bottom_glass'], cam: { turn: -16, tilt: 30, far: 400 }, h: L2('Two screens', 'Zwei Bildschirme'), p: L2('A wide one on top, and one below that you can touch.', 'Ein breiter oben und einer unten, den man berühren kann.'), s: [['Top', 'Oben', '5 inch, 1280 x 720', '5 Zoll, 1280 x 720'], ['Bottom', 'Unten', '3.5 inch, 640 x 480', '3,5 Zoll, 640 x 480']] },
    { on: 'a b x y dpad select back menu start l r l2 r2 volume power'.split(' '), cam: { turn: 12, tilt: 44, far: 345 }, h: L2('The buttons', 'Die Knöpfe'), p: L2('Every one of them clicks.', 'Jeder einzelne klickt.'), s: [['Front', 'Vorn', 'D-pad, A B X Y', 'Steuerkreuz, A B X Y'], ['Small', 'Klein', 'Select, Back, Menu, Start', 'Select, Zurück, Menü, Start'], ['Shoulder', 'Schulter', 'L, R, L2, R2'], ['Side', 'Seite', 'Volume, power', 'Lautstärke, Power']] },
    { on: ['stick_left', 'stick_right', 'stick_sensors'], cam: { turn: -20, tilt: 36, far: 290 }, h: L2('The sticks', 'Die Sticks'), p: L2('Magnets tell each stick where it is, so nothing rubs in the sensor. That should keep them from drifting.', 'Magnete sagen jedem Stick, wo er steht, also reibt im Sensor nichts. So sollten sie nicht von allein wegdriften.'), s: [['How many', 'Wie viele', 'Two, flat', 'Zwei, flach'], ['Sensor', 'Sensor', 'Magnetic (TMR)', 'Magnetisch (TMR)']] },
    { on: ['hinge_low', 'hinge_high', 'hinge_plugs', 'click_springs', 'click_pins'], cam: { turn: -40, tilt: 28, far: 270 }, h: L2('The hinge', 'Das Scharnier'), p: L2('Small springs click the lid into place at a good angle.', 'Kleine Federn lassen den Deckel in einem guten Winkel einrasten.'), s: [['Clicks at', 'Rastet bei', '125 degrees', '125 Grad'], ['Opens to', 'Geht auf bis', '150 degrees', '150 Grad']] },
    { on: ['stylus'], cam: { turn: 40, tilt: 30, far: 300 }, h: L2('The stylus', 'Der Stift'), p: L2('A pen for the touch screen. It slides into the right side.', 'Ein Stift für den Touchscreen. Er steckt in der rechten Seite.') },
    { on: ['screws', 'lid_screws', 'small_screws', 'heat_screws'], cam: { turn: -30, tilt: 18, far: 520 }, h: L2('The screws', 'Die Schrauben'), p: L2('Almost no glue, so it can be opened and repaired.', 'Fast kein Kleber, also kann man sie öffnen und reparieren.'), s: [['How many', 'Wie viele', '45'], ['Heads', 'Köpfe', 'All the same', 'Alle gleich']] },
    { cam: { turn: 24, tilt: 34, far: 355, at: [0, 62, 27], lid: 125, explode: 0, dim: 0, sx: .3 }, h: L2('And back together', 'Und wieder zusammen'), p: L2('In real life that will take a bit longer.', 'In echt dauert das ein bisschen länger.') },
    { cam: { turn: -22, tilt: 44, far: 330, at: [0, 52, 14], lid: 0, explode: 0, dim: 0, sx: 0 } }];
  $('caps').innerHTML = STEPS.map((s, i) => (!i ? '' : `<div class="cap" data-i="${i}">${s.h ? `<h2>${both(...s.h)}</h2><p>${both(...s.p)}</p>` : ''}${s.s ? `<dl>${s.s.map(([a, b, x, y]) => `<div><dt>${a === b ? a : both(a, b)}</dt><dd>${(y ? both(x, y) : x).replace(/ (W|GB|mAh)\b/g, '\u00a0$1')}</dd></div>`).join('')}</dl>` : ''}</div>`)).join('');
  const caps = [document.querySelector('.cap.first'), ...$('caps').children], N = STEPS.length - 1, film = $('film'), pin = $('pin');
  // at the start of the film the console is a real one: drag it to turn it, press its buttons. The way it was turned melts away while the film begins
  let hands = false, used = false, base = null; const free = { turn: 0, tilt: 0, far: 0 }, play = (f) => (...a) => { if (!used) { used = true; fos.visible(true); } f(...a); };
  const v = Console3D($('look'), Object.assign({ press: false, controls: false, onmove: (n) => clicks.follow(n), onpress: play((id, d) => fos.key(id, d)), ontouch: play((x, y, p) => { if (p === 'down') clicks.tap(); fos.touch(x, y, p); }), onstick: play((id, x, y) => fos.stick(id, x, y)) }, { turn: -28, tilt: 28, far: 345, x: 0, y: 62, z: 27, sx: .3 })); let fos = null, at = 0, want = 0, going = 0, shown = 0;
  const rest = () => setTimeout(() => { if (!used) fos.visible(false); }, 900);
  function setHands(on) { if (on === hands) return; hands = on; v.hands(on); if (!on) { v.to({ stylus: 0 }); fos.letGo(); if (used) { used = false; if (fos.on) fos.visible(false); else { fos.power(true); rest(); } } } }
  if (v) {
    fos = AuroraOS({ top: v.top, bottom: v.bottom, lang, clicks, calm, dirty: () => v.dirty(), buzz: (ms) => { if (navigator.vibrate) navigator.vibrate(ms); }, onapp() {}, onstate(s) { if (s === 'on') rest(); } }); fos.power(true);
    v.jump({ explode: 1 }); for (const s of STEPS) { const k = s.cam; if (!k.at) { const m = s.on.map((id) => v.center(id)).filter((q) => q.every(Number.isFinite)), lo = [0, 1, 2].map((i) => Math.min(...m.map((q) => q[i]))), hi = [0, 1, 2].map((i) => Math.max(...m.map((q) => q[i]))); k.at = lo.map((q, i) => (q + hi[i]) / 2); Object.assign(k, FAR); } [k.x, k.y, k.z] = k.at; delete k.at; } v.jump({ explode: 0 });
  }
  const smooth = (u) => u * u * (3 - 2 * u);
  // the studio picture lies exactly over the 3D console at the start. It fades when the page scrolls or when somebody grabs the console, and the live one is there.
  // it was rendered from the same place: [half its width / distance, distance in mm], see CUT in photo/blender/scene.py
  const shot = $('shot'), near = matchMedia('(max-width: 600px)'); let grabbed = false;
  function lay(o, p) {
    const w = $('look').clientWidth, h = $('look').clientHeight, [half, from] = near.matches ? [.285, 460] : [.38, 345], far = o.far * Math.max(1, 1.25 * h / w), size = h * half / Math.tan(17 * Math.PI / 180) * from / far;
    if (p > .3) grabbed = false; const s = shot.style; s.width = s.height = size + 'px'; s.left = w / 2 * (1 + (o.sx || 0)) + 'px'; s.top = h / 2 * (1 - (o.sy || 0)) + 'px'; s.opacity = grabbed ? 0 : Math.max(0, Math.min(1, 1.15 - p / .16));
  }
  function grab(e) { if (!hands || grabbed || (e.type === 'wheel' && !e.ctrlKey)) return; grabbed = true; shot.classList.add('soft'); shot.style.opacity = 0; setTimeout(() => shot.classList.remove('soft'), 400); }
  if (v) for (const n of ['pointerdown', 'wheel']) $('look').addEventListener(n, grab, { passive: true });
  function pose(p) {
    const i = Math.min(N - 1, Math.floor(p)), u = calm ? Math.round(p - i) : smooth(Math.max(0, Math.min(1, (p - i - .2) / .6))), a = STEPS[i].cam, b = STEPS[i + 1].cam, o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * u; if (phone.matches) { const k = i + u; o.sx = 0; o.far *= k > .5 && k < N - .5 ? .84 : 1; o.sy = Math.max(0, 1 - k) * (innerHeight < 800 ? .16 : .06); if (k < 1 && innerHeight < 800) o.far *= 1 + (innerHeight < 700 ? .34 : .14) * (1 - k); } else if (innerWidth < 1240) { const k = Math.min(1, (1240 - innerWidth) / 240); o.sx *= 1 + .16 * k; o.far *= 1 + .14 * k; }
    if (hands && base) { for (const k in free) free[k] = v.now[k] - base[k]; free.turn -= Math.round(free.turn / 360) * 360; } base = { turn: o.turn, tilt: o.tilt, far: o.far }; if (!i) for (const k in free) o[k] += free[k] * (1 - u); setHands(!i && !u); if (i) free.turn = free.tilt = free.far = 0;
    if (!i) lay(o, p); else shot.style.opacity = 0; v.jump(o); const n = Math.round(i + u); if (n !== shown || !pose.once) { pose.once = true; for (const [q, e] of caps.entries()) { e.classList.toggle('on', q === n); e.style.setProperty('--way', q > n ? 1 : -1); } shown = n; v.light(STEPS[n].on || [], .95); $('skipfilm').classList.toggle('on', n > 0 && n < N); }
    $('along').firstElementChild.style.transform = `scaleY(${p / N})`; $('along').style.opacity = p > .3 && p < N - .1 ? 1 : 0;
  }
  function roll() { going = 0; const d = want - at; if (Math.abs(d) < .0015 || calm) at = want; else { at += d * .2; going = requestAnimationFrame(roll); } pose(at); }
  const measure = () => { const r = film.getBoundingClientRect(), len = r.height - pin.offsetHeight; want = Math.max(0, Math.min(N, (parseFloat(getComputedStyle(pin).top) - r.top) / len * N)); if (!going && Math.abs(want - at) > .0001) going = requestAnimationFrame(roll); };
  if (v) { const size = () => { film.style.height = Math.round(pin.offsetHeight + N * Math.min(720, innerHeight * .78)) + 'px'; measure(); }; size(); at = want; pose(at); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w || hear) { w = innerWidth; size(); pose(at); } }); addEventListener('scroll', measure, { passive: true }); }
  else { root.classList.add('still'); $('nolook').hidden = false; }

  // ---- pictures, numbers, updates ----
  const SHOTS = [['open', 'The open console, seen from the front', 'Die offene Konsole von vorn'], ['closed', 'The closed console with the P on the lid', 'Die geschlossene Konsole mit dem P auf dem Deckel'], ['behind', 'The console from behind, with shoulder buttons and sockets', 'Die Konsole von hinten mit Schultertasten und Buchsen'], ['buttons', 'The buttons and the right stick close up', 'Die Knöpfe und der rechte Stick von Nahem']];
  $('shots').innerHTML = SHOTS.map(([f, en, de]) => `<img class="sp-arrive" src="pictures/${f}.webp" width="1080" height="1080" loading="lazy" data-en="${en}" data-de="${de}">`).join('');
  const SPECS = [[['Play', 'Spielen'], [['Top', 'Oben', '5 inch, 1280 x 720', '5 Zoll, 1280 x 720'], ['Bottom', 'Unten', '3.5 inch, 640 x 480, touch', '3,5 Zoll, 640 x 480, Touch'], ['Sticks', 'Sticks', 'Two, with magnets (TMR)', 'Zwei, mit Magneten (TMR)'], ['Feeling', 'Gefühl', 'Vibration, motion sensor', 'Vibration, Bewegungssensor'], ['Sound', 'Ton', 'Two speakers, headphone socket, microphone', 'Zwei Lautsprecher, Kopfhörerbuchse, Mikrofon']]],
    [['Inside', 'Innen'], [['Computer', 'Computer', 'Radxa CM5, RK3588S2', 'Radxa CM5, RK3588S2'], ['Cores', 'Kerne', '8', '8'], ['Memory', 'Speicher', '4\u00a0GB, plus 32\u00a0GB storage', '4\u00a0GB, dazu 32\u00a0GB Platz'], ['Card', 'Karte', 'microSD', 'microSD'], ['Cooling', 'Kühlung', 'Fan and copper heat pipe', 'Lüfter und Kupferrohr'], ['System', 'System', 'Aurora OS, our version of BananaOS', 'Aurora OS, unsere Version von BananaOS']]],
    [['Outside', 'Außen'], [['Size', 'Größe', '167 x 96 x 26.5\u00a0mm, closed', '167 x 96 x 26,5\u00a0mm, zu'], ['Weight', 'Gewicht', 'About 420 g in the model', 'Etwa 420 g im Modell'], ['Legs', 'Beine', 'Two, fold out at the back', 'Zwei, klappen hinten aus'], ['Sockets', 'Anschlüsse', 'USB-C, micro HDMI, headphones', 'USB-C, Micro-HDMI, Kopfhörer'], ['Shell', 'Gehäuse', 'See-through purple resin', 'Durchsichtiges lila Harz'], ['Battery', 'Akku', '4200 mAh', '4200 mAh'], ['Charging', 'Laden', 'USB-C, planned up to 18\u00a0W', 'USB-C, geplant bis 18\u00a0W'], ['Wireless', 'Funk', 'Wi-Fi, Bluetooth 5.2', 'WLAN, Bluetooth 5.2']]]];
  $('specs').innerHTML = SPECS.map(([h, r]) => `<div class="card sp-drip"><h3>${both(...h)}</h3><dl>${r.map(([a, b, x, y]) => `<div><dt>${a === b ? a : both(a, b)}</dt><dd>${x === y ? x : both(x, y)}</dd></div>`).join('')}</dl></div>`).join('');
  const fold = (head, body, open) => `<details${open ? ' open' : ''}><summary>${head}</summary><div class="in">${body}</div></details>`, two = (a) => a[0] === a[1] ? a[0] : both(...a);
  const TILT = `<div class="tilt"><svg viewBox="0 0 300 214" aria-hidden="true"><g class="lean" id="lean"><ellipse cx="150" cy="38" rx="52" ry="13"/><path class="neck" d="M141 44h18v58h-18z"/><path class="n" d="M128 102h22v22h-22z"/><path class="s" d="M150 102h22v22h-22z"/><path class="field" d="M126 113c-34 2-34 44 24 46M174 113c34 2 34 44-24 46"/></g><rect class="chip" x="122" y="164" width="56" height="17" rx="4"/><path class="board" d="M30 185h240v8H30z"/></svg><label><span>${both('Tilt the stick', 'Kipp den Stick')}</span><input type="range" id="tilt" min="-100" max="100" value="0"></label><p class="reads"><span>${both('The sensor reads', 'Der Sensor misst')}</span> <output id="reads" for="tilt">0</output></p><p class="tag"><i class="mag"></i>${both('magnet', 'Magnet')}<i class="sen"></i>${both('TMR sensor', 'TMR-Sensor')}</p></div>`;
  $('folds').innerHTML = (window.PARTS || []).map((p, i) => fold(`<b>${two(p.name)}</b><span class="short">${two(p.short)}</span>`, `<div><p>${both(...p.text)}</p>${v ? `<button type="button" class="sp-btn quiet show" data-step="${p.step}">${both('Show it in 3D', 'In 3D zeigen')}</button>` : ''}</div><div>${p.demo ? TILT : ''}<dl>${p.facts.map(([a, b]) => `<div><dt>${two(a)}</dt><dd>${two(b)}</dd></div>`).join('')}</dl></div>`, !i)).join('');
  $('asks').innerHTML = (window.QUESTIONS || []).map((q) => fold(`<b>${both(...q.q)}</b>`, `<p>${both(...q.a)}</p>`)).join('');
  $('folds').addEventListener('click', (e) => { const b = e.target.closest('.show'); if (!b) return; const r = film.getBoundingClientRect(), top = parseFloat(getComputedStyle(pin).top) || 0; scrollTo({ top: scrollY + r.top - top + b.dataset.step / N * (r.height - pin.offsetHeight) + 2, behavior: calm ? 'auto' : 'smooth' }); });
  if ($('tilt')) { const s = $('tilt'), lean = $('lean'), show = (n, back) => { lean.classList.toggle('back', !!back); lean.style.transform = `rotate(${n * .17}deg)`; $('reads').textContent = (n > 0 ? '+' : '') + n; }, home = () => { if (+s.value) { s.value = 0; show(0, true); clicks.play('snap', .6, 0, 1, 0); } }; s.addEventListener('input', () => show(+s.value)); s.addEventListener('pointerup', home); s.addEventListener('pointercancel', home); s.addEventListener('blur', home); }
  const el = (tag, txt, l) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (l) { e.lang = l; e.className = l; } return e; };
  for (const u of window.UPDATES || []) {
    const a = el('article'), w = el('div'), time = el('time'), h = el('h3'), p = el('p'), d = new Date(u.date + 'T12:00:00'); a.className = 'update' + (u.picture ? '' : ' plain'); time.dateTime = u.date;
    for (const l of ['en', 'de']) { time.append(el('span', d.toLocaleDateString(l === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), l)); h.append(el('span', u.title[l] || u.title.en, l)); p.append(el('span', u.text[l] || u.text.en, l)); }
    w.append(time, h, p); a.append(w); if (u.picture) { const i = el('img'); i.src = 'pictures/' + u.picture.file; i.loading = 'lazy'; i.dataset.en = u.picture.en; i.dataset.de = u.picture.de || u.picture.en; a.append(i); } $('news').append(a);
  }

  // ---- language ----
  const seg = document.querySelector('.lang');
  function setLang(l, animate) {
    root.lang = l; for (const b of seg.querySelectorAll('button')) { b.classList.toggle('on', b.dataset.lang === l); b.setAttribute('aria-pressed', b.dataset.lang === l); }
    for (const e of document.querySelectorAll('[data-en]')) e.setAttribute(e.tagName === 'IMG' ? 'alt' : 'aria-label', e.dataset[l]);
    $('sim').setAttribute('aria-label', t('The console in 3D, a working simulation. The keys are listed under it.', 'Die Konsole in 3D, eine Simulation zum Benutzen. Die Tasten stehen darunter.')); $('flat').setAttribute('aria-label', t('The two screens of the console', 'Die zwei Bildschirme der Konsole')); $('look').setAttribute('aria-label', t('The console in 3D. You can turn it and press its buttons with a mouse or a finger. The simulator further down also hears your keys.', 'Die Konsole in 3D. Du kannst sie mit Maus oder Finger drehen und ihre Knöpfe drücken. Der Simulator weiter unten hört auch auf deine Tasten.')); $('nolook').alt = t('Computer picture of the console', 'Computerbild der Konsole');
    document.title = t('peter:001, my own game console', 'peter:001, meine eigene Spielkonsole'); document.querySelector('meta[name=description]').content = t('A folding game console with two screens and a see-through purple shell, designed from scratch. It is not built yet, but you can try it in the browser.', 'Eine Spielkonsole zum Klappen mit zwei Bildschirmen und durchsichtigem lila Gehäuse, selbst entworfen. Gebaut ist sie noch nicht, aber man kann sie im Browser ausprobieren.');
    Springy.placePill(seg, animate); os.redraw(); if (fos && fos.state === 'on') { fos.visible(true); fos.redraw(); rest(); }
  }
  seg.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; try { localStorage.setItem('console-lang', b.dataset.lang); } catch (_) { /* private window */ } setLang(b.dataset.lang, true); };
  setLang(lang() === 'de' ? 'de' : 'en', false); Springy.reveal(); label(); new ResizeObserver(() => Springy.placePill(seg, false)).observe(seg);
  const ready = () => { Springy.placePill(seg, false); os.redraw(); if (fos) fos.redraw(); }; if (document.fonts) Promise.all([document.fonts.load('700 40px Unbounded'), document.fonts.load('700 20px Manrope')]).then(ready, ready);
  window.sim = { c, v, os, f: fos, clicks, film: (p) => { at = want = p; pose(p); } };
})();
