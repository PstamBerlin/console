// The film at the top: pictures that were rendered beforehand, one for every bit of scrolling, like a flip book. (The older see-through version lies in ~/console-site/before-white-film.)
//   const f = ConsoleFilm(canvas, { last, stops, dir, tall });  f.load(true);  f.show(n) -> true when a picture is there
// n counts the wide pictures (0 to last). The phone set has every second one. Between two pictures the player mixes them; when nobody scrolls, the nearer one shows alone, sharp.
(() => {
  window.ConsoleFilm = function (cv, { last, stops, dir, tall, onready }) {
    const ctx = cv.getContext('2d'); if (!ctx || !window.createImageBitmap || !window.fetch) return null;
    const KEEP = 14, REACH = 60;   // how many opened pictures stay in memory; how near to you the finest pictures are fetched
    let set = '', step = 1, blobs = new Map(), maps = new Map(), queue = [], fine = new Set(), busy = 0, open = 0, bad = 0, full = false, at = 0, way = 1, fast = 0, still = 0, tick = 0, rest = 0, drawn = '';
    const end = () => Math.round(last / step), name = (n) => `${dir}/${set}/${String(n).padStart(3, '0')}.webp?v=5`;
    // what to fetch: the stops and every 12th picture first, then what is right in front of you
    function plan() { const has = new Set(blobs.keys()), add = (n) => { if (n <= end() && !has.has(n)) { has.add(n); queue.push(n); } }; queue = []; if (full) { for (const s of stops) add(Math.round(s / step)); for (let n = 0; n <= end(); n += 12) add(n); } else for (let n = 0; n < 24; n++) add(n); fine = new Set(); if (full) for (let n = 0; n <= end(); n++) if (!has.has(n)) fine.add(n); }
    function next() {
      const here = at / step; let b = -1, d = REACH, r = -1, c = 1e9;
      for (const n of fine) { const e = (n - here) * way, f = e < 0 ? -e * 1.6 : e; if (f < d) { d = f; b = n; } if (n % 4 === 0 && f < c && f < REACH) { c = f; r = n; } }
      if (queue.length && (d > 14 || busy < 3)) { let k = 0; for (let i = 1; i < queue.length; i++) if (Math.abs(queue[i] - here) < Math.abs(queue[k] - here)) k = i; return queue.splice(k, 1)[0]; }
      if (d > 14 && r >= 0) b = r; fine.delete(b); return b;
    }
    function pump() {
      while (busy < 6 && bad < 5) {
        const n = next(), s = set; if (n < 0) return; busy++; const stop = new AbortController(), limit = setTimeout(() => stop.abort(), 25000);
        fetch(name(n), { signal: stop.signal }).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => { if (s === set) { blobs.set(n, b); if (Math.abs(n - at / step) < 9) decode(n); } }).catch(() => { bad++; if (s === set) queue.push(n); if (bad === 5) setTimeout(() => { bad = 0; pump(); }, 8000); }).finally(() => { clearTimeout(limit); busy--; pump(); });   // a bad connection: rest 8 seconds, then try again
      }
    }
    function decode(n) {
      if (maps.has(n) || !blobs.has(n) || open > 3) return; const s = set; maps.set(n, null); open++;
      createImageBitmap(blobs.get(n)).then((m) => { if (s !== set || !maps.has(n)) { m.close(); return; } maps.set(n, m); if (onready) onready(); }, () => maps.delete(n)).finally(() => { open--; });
      if (maps.size > KEEP) for (const [k, m] of [...maps].sort((a, b) => Math.abs(b[0] - at / step) - Math.abs(a[0] - at / step)).slice(0, maps.size - KEEP)) { if (m) m.close(); maps.delete(k); }
    }
    function near(n) { let b = -1, d = 1e9; for (const k of blobs.keys()) { const e = Math.abs(k - n); if (e < d) { d = e; b = k; } } return b; }
    // fills the whole canvas; when something has to be cut off, mostly the empty left side (same numbers as object-position in site.css)
    function put(m, alpha) { const W = cv.width, H = cv.height, k = Math.max(W / m.width, H / m.height), w = m.width * k, h = m.height * k; ctx.globalAlpha = alpha; ctx.drawImage(m, (W - w) * (step > 1 ? .5 : .8), (H - h) * (step > 1 ? 0 : .5), w, h); }
    function paint() {
      const here = at / step; let a = -1, b = -1; for (const [n, m] of maps) if (m) { if (n <= here && n > a) a = n; if (n >= here && (b < 0 || n < b)) b = n; } if (a < 0 && b < 0) return false; if (a < 0) a = b; if (b < 0) b = a;
      let g = a === b ? 0 : (here - a) / (b - a); if (b - a > 2) g = g < .5 ? 0 : 1; else g += ((g < .5 ? 0 : 1) - g) * still;   // far apart (still loading): one picture, not a ghost of two
      const r = Math.min(window.devicePixelRatio || 1, 2, maps.get(a).width * 1.15 / cv.clientWidth), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w || !h) return false; const key = [a, b, g.toFixed(3), w, h, set].join(); if (key === drawn) return true; drawn = key;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } ctx.imageSmoothingQuality = 'medium'; if (g < .997) put(maps.get(a), 1); if (g > .003) put(maps.get(b), g); return true;
    }
    function settle() { tick = 0; still = Math.min(1, still + .1); if (paint() && still < 1) tick = requestAnimationFrame(settle); }   // nobody scrolls: the mix turns into the one sharp picture
    return {
      last, get loaded() { return blobs.size; }, get set() { return set; },
      load(all) { const s = tall() ? 'tall' : 'wide'; if (s !== set) { set = s; step = s === 'tall' ? 2 : 1; for (const m of maps.values()) if (m) m.close(); blobs = new Map(); maps = new Map(); bad = 0; drawn = ''; } else if (full >= !!all && (blobs.size || busy)) return; full = full || !!all; plan(); pump(); },
      show(n) {
        const go = n - at; if (Math.abs(go) > .002) { still = 0; if (tick) cancelAnimationFrame(tick); tick = 0; clearTimeout(rest); rest = setTimeout(settle, 140); way = go > 0 ? 1 : -1; } fast += (Math.abs(go) / step - fast) * .3; at = n; if (!set || !blobs.size) return false;
        const i = Math.round(n / step), s = Math.max(1, Math.min(8, Math.round(fast))); for (let k = 0; k < 6; k++) { const q = i + k * s * way; if (blobs.has(q)) decode(q); } for (const q of [i - way, near(i)]) decode(q); pump(); return paint();
      }
    };
  };
})();
