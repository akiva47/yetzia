/* Non-destructive product framing. Original catalogue photos remain the fallback.
   Only uniform light margins are trimmed; shirt pixels and colours stay intact. */
(function () {
  'use strict';
  const sources = new Set(KG.D.products.flatMap(p => p.im.map((_, i) => KG.img(p, i))));
  const jobs = new Map();
  const applied = new WeakMap();
  const pending = [];
  let active = 0;
  const LIMIT = 80;

  function frame(photo) {
    const sample = document.createElement('canvas');
    const scale = 192 / Math.max(photo.naturalWidth, photo.naturalHeight);
    const w = sample.width = Math.max(1, Math.round(photo.naturalWidth * scale));
    const h = sample.height = Math.max(1, Math.round(photo.naturalHeight * scale));
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(photo, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const pixel = (x, y) => (y * w + x) * 4;
    // Average patches, rather than a single corner pixel, to ignore JPEG noise.
    const corners = [[0, 0], [w - 4, 0], [0, h - 4], [w - 4, h - 4]].map(([x, y]) => {
      const rgb = [0, 0, 0];
      for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) {
        const i = pixel(Math.max(0, x + dx), Math.max(0, y + dy));
        for (let c = 0; c < 3; c++) rgb[c] += data[i + c] / 16;
      }
      return rgb;
    });
    const bg = [0, 1, 2].map(c => corners.reduce((sum, rgb) => sum + rgb[c], 0) / 4);
    const plain = corners.every(rgb => rgb.every((v, c) => v > 225 && Math.abs(v - bg[c]) < 12));
    let left = 0, top = 0, right = w, bottom = h;
    if (plain) {
      const rows = new Uint16Array(h), cols = new Uint16Array(w);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = pixel(x, y);
        // A conservative threshold retains pale fabric and its soft shadows.
        if (data[i + 3] > 32 && Math.max(...bg.map((v, c) => Math.abs(data[i + c] - v))) > 12) {
          rows[y]++; cols[x]++;
        }
      }
      const xs = [...cols.keys()].filter(x => cols[x] >= 3);
      const ys = [...rows.keys()].filter(y => rows[y] >= 3);
      if (xs.length && ys.length) {
        const pad = Math.ceil(Math.max(w, h) * .035);
        const l = Math.max(0, xs[0] - pad), r = Math.min(w, xs[xs.length - 1] + pad + 1);
        const t = Math.max(0, ys[0] - pad), b = Math.min(h, ys[ys.length - 1] + pad + 1);
        // Blank, unusual and detail photographs keep their original framing.
        if ((r - l) / w > .3 && (b - t) / h > .3) {
          left = l; right = r; top = t; bottom = b;
        }
      }
    }
    const sx = left / w * photo.naturalWidth, sy = top / h * photo.naturalHeight;
    const sw = (right - left) / w * photo.naturalWidth, sh = (bottom - top) / h * photo.naturalHeight;
    const out = document.createElement('canvas');
    // A square studio canvas gives front/back images an identical safe area.
    const side = out.width = out.height = Math.min(1600, Math.max(photo.naturalWidth, photo.naturalHeight));
    const draw = out.getContext('2d');
    draw.fillStyle = plain ? `rgb(${bg.map(Math.round).join(',')})` : '#fff';
    draw.fillRect(0, 0, side, side);
    const fit = side * .90 / Math.max(sw, sh);
    draw.imageSmoothingQuality = 'high';
    draw.drawImage(photo, sx, sy, sw, sh, (side - sw * fit) / 2, (side - sh * fit) / 2, sw * fit, sh * fit);
    return out.toDataURL('image/webp', .93);
  }

  function drain() {
    while (active < 2 && pending.length) {
      active++;
      const { src, resolve } = pending.shift();
      const photo = new Image();
      photo.crossOrigin = 'anonymous';
      const timeout = setTimeout(() => { photo.src = ''; finish(null); }, 15000);
      let finished = false;
      function finish(result) {
        if (finished) return;
        finished = true; clearTimeout(timeout);
        resolve(result); active--; drain();
      }
      photo.onload = () => {
        try { finish(frame(photo)); } catch { finish(null); }
      };
      photo.onerror = () => finish(null);
      photo.src = src;
    }
  }
  function prepare(src) {
    if (!jobs.has(src)) {
      jobs.set(src, new Promise(resolve => pending.push({ src, resolve })));
      // Bounded cache; data URLs already displayed in the DOM remain valid.
      if (jobs.size > LIMIT) jobs.delete(jobs.keys().next().value);
      drain();
    }
    return jobs.get(src);
  }
  async function enhance(el) {
    const src = el.getAttribute('src');
    const result = await prepare(src);
    if (!result || !el.isConnected || el.getAttribute('src') !== src) return;
    applied.set(el, result);
    el.src = result;
    el.dataset.framed = 'true';
  }
  const near = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) { near.unobserve(target); enhance(target); }
    });
  }, { rootMargin: '240px' });
  function register(el) {
    const src = el.getAttribute('src');
    if (applied.get(el) === src) return;
    near.unobserve(el);
    if (sources.has(src)) {
      el.classList.add('product-photo');
      delete el.dataset.framed;
      near.observe(el);
    } else {
      el.classList.remove('product-photo');
      delete el.dataset.framed;
    }
  }
  function scan(root) {
    if (root.matches?.('img')) register(root);
    root.querySelectorAll?.('img').forEach(register);
  }
  new MutationObserver(records => records.forEach(r => {
    if (r.type === 'attributes') register(r.target);
    else r.addedNodes.forEach(scan);
  })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  scan(document.body);
})();
