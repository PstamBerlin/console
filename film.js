// The realistic film: pictures that were rendered beforehand, one for every bit of scrolling, like a flip book.
// ready = pictures 0 to ready are there, after that only the ones at the stops; the live console fills the gaps.
//   const f = ConsoleFilm(canvas, { count, far, dir });  f.load(true);  f.show(n, { far, sx, sy }) -> true when a picture is there
// count = pictures between two stops, far(n) = how far away the camera was for picture n (mm). The live 3D console shows until the pictures are loaded.
(() => {
  const TAN = Math.tan(17 * Math.PI / 180), SETS = { wide: [.46, .36], tall: [.40, .42] };   // half the width and height of a picture, divided by the distance
  window.ConsoleFilm = function (cv, { count, far, dir, onready, ready = 1e9 }) {
    const last = count.reduce((a, b) => a + b, 0), ctx = cv.getContext('2d'); if (!ctx || !window.createImageBitmap || !window.fetch) return null;
    let set = '', blobs = new Map(), maps = new Map(), queue = [], busy = 0, full = false, bad = 0, at = 0, view = null, drawn = '';
    const stops = [0]; for (const c of count) stops.push(stops[stops.length - 1] + c);
    const KEEP = 22, name = (n) => `${dir}/${set}/${String(n).padStart(3, '0')}.webp?v=2`;
    function plan() { const q = [...stops]; for (const s of full ? [8, 4, 2, 1] : [8]) for (let n = 0; n <= Math.min(last, ready); n += s) q.push(n); const seen = new Set(blobs.keys()); queue = q.filter((n) => !seen.has(n) && seen.add(n)); }
    function pump() {
      while (busy < 6 && queue.length && bad < 5) {
        const n = queue.shift(), s = set; busy++;
        fetch(name(n)).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => { if (s === set) { blobs.set(n, b); if (Math.abs(n - at) < 9) decode(n); if (onready) onready(); } }).catch(() => { bad++; }).finally(() => { busy--; pump(); });
      }
    }
    function decode(n) {
      if (maps.has(n) || !blobs.has(n)) return; const s = set; maps.set(n, null);
      createImageBitmap(blobs.get(n)).then((m) => { if (s !== set || !maps.has(n)) { m.close(); return; } maps.set(n, m); if (onready) onready(); }, () => maps.delete(n));
      if (maps.size > KEEP) for (const [k, m] of [...maps].sort((a, b) => Math.abs(b[0] - at) - Math.abs(a[0] - at)).slice(0, maps.size - KEEP)) { if (m) m.close(); maps.delete(k); }   // decoded pictures are big: only keep the near ones
    }
    const best = (has) => { let b = -1, d = 1e9; for (const n of has) { const e = Math.abs(n - at); if (e < d) { d = e; b = n; } } return [b, d]; };
    function paint() {
      const [n] = best([...maps].filter((e) => e[1]).map((e) => e[0])); if (n < 0) return false; const r = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w || !h) return false;
      const k = view.far / far(at), key = [n, w, h, k.toFixed(4), view.sx.toFixed(4), view.sy.toFixed(4), set].join(); if (key === drawn) return true; drawn = key;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } else ctx.clearRect(0, 0, w, h);
      const [tw, th] = SETS[set], one = h / 2 / TAN / (k * Math.max(1, 1.25 * h / w)), x = w / 2 * (1 + view.sx), y = h / 2 * (1 - view.sy); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(maps.get(n), x - tw * one, y - th * one, tw * one * 2, th * one * 2); return true;
    }
    const api = {
      last, get loaded() { return blobs.size; },
      load(all) { const s = cv.clientWidth < cv.clientHeight * 1.05 ? 'tall' : 'wide'; if (s !== set) { set = s; for (const m of maps.values()) if (m) m.close(); blobs = new Map(); maps = new Map(); bad = 0; drawn = ''; } else if (full >= !!all && (blobs.size || busy)) return; full = full || !!all; plan(); pump(); },
      show(n, v) {
        at = n; view = v; const i = Math.round(n); for (let k = 0; k < 6; k++) { decode(i + k); decode(i - k); } const [b, d] = best(blobs.keys()); if (b < 0 || d > (n <= ready ? 3.01 : .01)) return false; decode(b);
        const [, e] = best([...maps].filter((q) => q[1]).map((q) => q[0])); return e < 9 && paint();
      }
    }; return api;
  };
})();
