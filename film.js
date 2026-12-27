// The realistic film: pictures that were rendered beforehand, one for every bit of scrolling, like a flip book.
// ready = pictures 0 to ready are there, after that only the ones at the stops; the live console fills the gaps.
//   const f = ConsoleFilm(canvas, { count, far, dir });  f.load(true);  f.show(n, { far, sx, sy }) -> true when a picture is there
// Between two pictures the player slides and stretches the nearest two to where the camera would be and mixes them, so it moves with every bit of scrolling.
// count = pictures between two stops, cam(n) = the camera for picture n (turn, tilt in degrees; far, x, y, z in mm), dir = folder. The live 3D console shows until the pictures are loaded.
(() => {
  const TAN = Math.tan(17 * Math.PI / 180), SETS = { wide: [.46, .36], tall: [.40, .42] };   // half the width and height of a picture, divided by the distance
  window.ConsoleFilm = function (cv, { count, cam, dir, onready, ready = 1e9 }) {
    const last = count.reduce((a, b) => a + b, 0), ctx = cv.getContext('2d'); if (!ctx || !window.createImageBitmap || !window.fetch) return null;
    let set = '', blobs = new Map(), maps = new Map(), queue = [], busy = 0, full = false, bad = 0, at = 0, view = null, drawn = '', still = 0, rest = 0, tick = 0, open = 0, before = 0, pace = 16, weak = false;   // pace = how long a step takes here (ms); weak = this computer is too slow: one picture instead of two, fewer dots
      // still: 0 = two pictures mixed, 1 = only the nearer one, sharp
    const stops = [0]; for (const c of count) stops.push(stops[stops.length - 1] + c);
    const KEEP = 14, name = (n) => `${dir}/${set}/${String(n).padStart(3, '0')}.webp?v=2`;
    function plan() { const q = [...stops]; for (const s of full ? [8, 4, 2, 1] : [8]) for (let n = 0; n <= Math.min(last, ready); n += s) q.push(n); const seen = new Set(blobs.keys()); queue = q.filter((n) => !seen.has(n) && seen.add(n)); }
    function pump() {
      while (busy < 6 && queue.length && bad < 5) {
        const n = queue.shift(), s = set; busy++;
        fetch(name(n)).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => { if (s === set) { blobs.set(n, b); if (Math.abs(n - at) < 9) decode(n); if (onready) onready(); } }).catch(() => { bad++; }).finally(() => { busy--; pump(); });
      }
    }
    function decode(n) {
      if (maps.has(n) || !blobs.has(n) || open > 3) return; const s = set; maps.set(n, null); open++;
      createImageBitmap(blobs.get(n)).then((m) => { if (s !== set || !maps.has(n)) { m.close(); return; } maps.set(n, m); if (onready) onready(); }, () => maps.delete(n)).finally(() => { open--; });
      if (maps.size > KEEP) for (const [k, m] of [...maps].sort((a, b) => Math.abs(b[0] - at) - Math.abs(a[0] - at)).slice(0, maps.size - KEEP)) { if (m) m.close(); maps.delete(k); }   // decoded pictures are big: only keep the near ones
    }
    // how a picture made from camera a has to be slid and stretched to look like camera b: 48 points round the place it looks at, the best straight fit
    const BOX = []; for (const x of [-60, -20, 20, 60]) for (const y of [-45, -15, 15, 45]) for (const z of [-35, 0, 35]) BOX.push([x, y, z]);
    function eye(c, m) {
      const t = c.turn * Math.PI / 180, l = c.tilt * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t), cl = Math.cos(l), sl = Math.sin(l);
      return BOX.map(([x, y, z]) => { x += m[0] - c.x; y += m[1] - c.y; z += m[2] - c.z; const X = x * ct + y * st, Y = y * ct - x * st, d = c.far + Y * cl - z * sl; return d > 40 ? [X / d, -(z * cl + Y * sl) / d] : null; });
    }
    function slide(a, b) {
      if (a === b) return [1, 0, 0, 1, 0, 0]; const p = cam(a), q = cam(b), m = ['x', 'y', 'z'].map((k) => (p[k] + q[k]) / 2), P = eye(p, m), Q = eye(q, m); let n = 0, mx = 0, my = 0, ux = 0, uy = 0; const ok = [];
      P.forEach((e, i) => { const f = Q[i]; if (e && f && Math.abs(e[0]) < .5 && Math.abs(e[1]) < .45) { ok.push([e, f]); n++; mx += e[0]; my += e[1]; ux += f[0]; uy += f[1]; } }); if (n < 8) return [1, 0, 0, 1, 0, 0]; mx /= n; my /= n; ux /= n; uy /= n;
      let xx = 0, xy = 0, yy = 0, ax = 0, ay = 0, bx = 0, by = 0; for (const [e, f] of ok) { const x = e[0] - mx, y = e[1] - my, u = f[0] - ux, v = f[1] - uy; xx += x * x; xy += x * y; yy += y * y; ax += x * u; ay += y * u; bx += x * v; by += y * v; }
      const D = xx * yy - xy * xy; if (D < 1e-9) return [1, 0, 0, 1, 0, 0]; const A = (ax * yy - ay * xy) / D, C = (ay * xx - ax * xy) / D, B = (bx * yy - by * xy) / D, E = (by * xx - bx * xy) / D; return [A, B, C, E, ux - A * mx - C * my, uy - B * mx - E * my];
    }
    const best = (has) => { let b = -1, d = 1e9; for (const n of has) { const e = Math.abs(n - at); if (e < d) { d = e; b = n; } } return [b, d]; };
    function paint() {
      let a = -1, b = -1; for (const [n, m] of maps) if (m) { if (n <= at && n > a) a = n; if (n >= at && (b < 0 || n < b)) b = n; } if (a < 0 && b < 0) return false; if (a < 0 || (b >= 0 && b - a > 9 && b - at < at - a)) a = b; if (b < 0 || b - a > 9) b = a;   // the two pictures round this place
      const [tw, th] = SETS[set], pic = maps.get(a), k = view.far / cam(at).far, W = cv.clientWidth, H = cv.clientHeight, dots = pic.width / (tw * H / TAN / (k * Math.max(1, 1.25 * H / W))), r = Math.round(Math.min(window.devicePixelRatio || 1, Math.max(.75, dots * 1.1)) * (weak ? .7 : 1) * 8) / 8, w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w || !h) return false; const key = [a, b, still.toFixed(2), at.toFixed(3), w, h, k.toFixed(4), view.sx.toFixed(4), view.sy.toFixed(4), set].join(); if (key === drawn) return true; drawn = key;
      ctx.setTransform(1, 0, 0, 1, 0, 0); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } else ctx.clearRect(0, 0, w, h);
      const one = h / 2 / TAN / (k * Math.max(1, 1.25 * h / w)), x = w / 2 * (1 + view.sx), y = h / 2 * (1 - view.sy), g = a === b ? 0 : (at - a) / (b - a), f = weak ? (g < .5 ? 0 : 1) : g + ((g < .5 ? 0 : 1) - g) * still; ctx.imageSmoothingQuality = 'medium'; ctx.globalCompositeOperation = 'lighter';
      for (const [n, part] of [[a, 1 - f], [b, f]]) if (part > .004) { const t = slide(n, at); ctx.globalAlpha = part; ctx.setTransform(one * t[0], one * t[1], one * t[2], one * t[3], x + one * t[4], y + one * t[5]); ctx.drawImage(maps.get(n), -tw, -th, tw * 2, th * 2); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; return true;
    }
    // nobody scrolls: the mix turns into the one sharp picture that is nearer
    function settle() { tick = 0; still = Math.min(1, still + .09); if (paint() && still < 1) tick = requestAnimationFrame(settle); }
    const api = {
      last, get loaded() { return blobs.size; },
      load(all) { const s = cv.clientWidth < cv.clientHeight * 1.05 ? 'tall' : 'wide'; if (s !== set) { set = s; for (const m of maps.values()) if (m) m.close(); blobs = new Map(); maps = new Map(); bad = 0; drawn = ''; } else if (full >= !!all && (blobs.size || busy)) return; full = full || !!all; plan(); pump(); },
      show(n, v) {
        if (Math.abs(n - at) > .002 || !view) { still = 0; if (tick) cancelAnimationFrame(tick); tick = 0; clearTimeout(rest); rest = setTimeout(settle, 140); } at = n; view = v; const i = Math.round(n); for (let k = 0; k < 5; k++) { decode(i + k); decode(i - k); } const now = performance.now(), gap = now - before; before = now; if (gap < 200) { pace += (gap - pace) * .06; if (pace > 27) weak = true; } const [b, d] = best(blobs.keys()); if (b < 0 || d > (n <= ready ? 3.01 : .01)) return false; decode(b);
        const [, e] = best([...maps].filter((q) => q[1]).map((q) => q[0])); return e < 9 && paint();
      }
    }; return api;
  };
})();
