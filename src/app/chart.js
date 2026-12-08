/* Grafik çizimi: düz SVG, dış kütüphane yok. */
(function () {
  'use strict';
  const PALETTE = ['#1d5c4a', '#b0812f', '#3f5f8a', '#a3473a', '#6b7d3a', '#7a5c8f', '#2f7f86', '#8a6a4f', '#c29a5b', '#4b5348', '#d07b5a', '#93a37a'];
  const INK = '#22281f', MUTED = '#5d6659', GRID = '#e4dcc6', OTHER = '#b9b29c';
  const FONT = "IBM Plex Sans, Segoe UI, Arial, sans-serif";
  const MONO = "IBM Plex Mono, Consolas, monospace";
  const nf = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
  const nfShort = (v) => {
    const a = Math.abs(v);
    if (a >= 1e9) return nf.format(v / 1e9) + ' mr';
    if (a >= 1e6) return nf.format(v / 1e6) + ' mn';
    if (a >= 1e4) return nf.format(v / 1e3) + ' bin';
    return nf.format(v);
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function cut(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function niceTicks(max, min) {
    min = Math.min(0, min || 0);
    if (max <= min) max = min + 1;
    const span = max - min;
    const step0 = Math.pow(10, Math.floor(Math.log10(span / 5)));
    const err = (span / 5) / step0;
    const step = step0 * (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
    return { lo, hi, ticks };
  }

  function frame(w, h, title, body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + esc(title) + '" style="font-family:' + FONT + '">' +
      '<rect width="' + w + '" height="' + h + '" fill="#fffdf6"/>' +
      '<text x="24" y="34" font-size="17" font-weight="600" fill="' + INK + '">' + esc(cut(title, 80)) + '</text>' + body + '</svg>';
  }

  function columns(d, title, w, h) {
    const items = d.items, m = { l: 70, r: 20, t: 60, b: 86 };
    const pw = w - m.l - m.r, ph = h - m.t - m.b;
    const t = niceTicks(Math.max.apply(null, items.map(i => i.value)), Math.min.apply(null, items.map(i => i.value)));
    const y = v => m.t + ph - (v - t.lo) / (t.hi - t.lo) * ph;
    let s = '';
    t.ticks.forEach(v => { s += '<line x1="' + m.l + '" x2="' + (w - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + GRID + '"/><text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" font-size="11" text-anchor="end" fill="' + MUTED + '" font-family="' + MONO + '">' + esc(nfShort(v)) + '</text>'; });
    const bw = pw / items.length, gap = Math.min(18, bw * 0.28);
    const rot = items.some(i => i.label.length > Math.max(4, bw / 7));
    items.forEach((it, i) => {
      const x = m.l + i * bw + gap / 2, y0 = y(Math.max(0, t.lo)), y1 = y(it.value);
      s += '<rect x="' + x + '" y="' + Math.min(y0, y1) + '" width="' + (bw - gap) + '" height="' + Math.abs(y1 - y0) + '" fill="' + (it.other ? OTHER : PALETTE[0]) + '"><title>' + esc(it.label + ': ' + nf.format(it.value)) + '</title></rect>';
      const cx = x + (bw - gap) / 2, ly = m.t + ph + 16;
      s += rot
        ? '<text transform="translate(' + cx + ',' + ly + ') rotate(-35)" font-size="11.5" text-anchor="end" fill="' + INK + '">' + esc(cut(it.label, 16)) + '</text>'
        : '<text x="' + cx + '" y="' + ly + '" font-size="11.5" text-anchor="middle" fill="' + INK + '">' + esc(cut(it.label, 14)) + '</text>';
      if (items.length <= 16) s += '<text x="' + cx + '" y="' + (Math.min(y0, y1) - 6) + '" font-size="11" text-anchor="middle" fill="' + MUTED + '" font-family="' + MONO + '">' + esc(nfShort(it.value)) + '</text>';
    });
    s += '<line x1="' + m.l + '" x2="' + (w - m.r) + '" y1="' + y(Math.max(0, t.lo)) + '" y2="' + y(Math.max(0, t.lo)) + '" stroke="' + INK + '"/>';
    return frame(w, h, title, s);
  }

  function bars(d, title, w) {
    const items = d.items, row = 30, m = { l: 190, r: 90, t: 56, b: 24 };
    const h = m.t + m.b + items.length * row;
    const max = Math.max(0, Math.max.apply(null, items.map(i => i.value)));
    const pw = w - m.l - m.r;
    let s = '';
    items.forEach((it, i) => {
      const y = m.t + i * row, bw = max > 0 ? Math.max(0, it.value) / max * pw : 0;
      s += '<text x="' + (m.l - 10) + '" y="' + (y + 19) + '" font-size="12.5" text-anchor="end" fill="' + INK + '">' + esc(cut(it.label, 26)) + '</text>';
      s += '<rect x="' + m.l + '" y="' + (y + 6) + '" width="' + bw + '" height="' + (row - 12) + '" fill="' + (it.other ? OTHER : PALETTE[0]) + '"><title>' + esc(it.label + ': ' + nf.format(it.value)) + '</title></rect>';
      s += '<text x="' + (m.l + bw + 8) + '" y="' + (y + 19) + '" font-size="11.5" fill="' + MUTED + '" font-family="' + MONO + '">' + esc(nf.format(it.value)) + '</text>';
    });
    s += '<line x1="' + m.l + '" x2="' + m.l + '" y1="' + (m.t) + '" y2="' + (h - m.b) + '" stroke="' + INK + '"/>';
    return { svg: frame(w, h, title, s), h };
  }

  function line(d, title, w, h) {
    const items = d.items, m = { l: 70, r: 24, t: 60, b: 76 };
    const pw = w - m.l - m.r, ph = h - m.t - m.b;
    const t = niceTicks(Math.max.apply(null, items.map(i => i.value)), Math.min.apply(null, items.map(i => i.value)));
    const y = v => m.t + ph - (v - t.lo) / (t.hi - t.lo) * ph;
    const x = i => m.l + (items.length === 1 ? pw / 2 : i * pw / (items.length - 1));
    let s = '';
    t.ticks.forEach(v => { s += '<line x1="' + m.l + '" x2="' + (w - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + GRID + '"/><text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" font-size="11" text-anchor="end" fill="' + MUTED + '" font-family="' + MONO + '">' + esc(nfShort(v)) + '</text>'; });
    s += '<polyline fill="none" stroke="' + PALETTE[0] + '" stroke-width="2.5" stroke-linejoin="round" points="' + items.map((it, i) => x(i) + ',' + y(it.value)).join(' ') + '"/>';
    const every = Math.ceil(items.length / 14);
    items.forEach((it, i) => {
      s += '<circle cx="' + x(i) + '" cy="' + y(it.value) + '" r="3.5" fill="#fffdf6" stroke="' + PALETTE[0] + '" stroke-width="2"><title>' + esc(it.label + ': ' + nf.format(it.value)) + '</title></circle>';
      if (i % every === 0) s += '<text transform="translate(' + x(i) + ',' + (m.t + ph + 16) + ') rotate(-35)" font-size="11.5" text-anchor="end" fill="' + INK + '">' + esc(cut(it.label, 14)) + '</text>';
    });
    s += '<line x1="' + m.l + '" x2="' + (w - m.r) + '" y1="' + (m.t + ph) + '" y2="' + (m.t + ph) + '" stroke="' + INK + '"/>';
    return frame(w, h, title, s);
  }

  function pie(d, title, w, h) {
    const items = d.items.filter(i => i.value > 0);
    const total = items.reduce((s, i) => s + i.value, 0) || 1;
    const r = Math.min(150, (h - 90) / 2), cx = 40 + r, cy = 60 + r;
    let a = -Math.PI / 2, s = '';
    items.forEach((it, i) => {
      const frac = it.value / total, a2 = a + frac * Math.PI * 2;
      const col = it.other ? OTHER : PALETTE[i % PALETTE.length];
      if (frac >= 0.9999) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + col + '"/>';
      else {
        const p1 = [cx + r * Math.cos(a), cy + r * Math.sin(a)], p2 = [cx + r * Math.cos(a2), cy + r * Math.sin(a2)];
        s += '<path d="M' + cx + ',' + cy + ' L' + p1[0] + ',' + p1[1] + ' A' + r + ',' + r + ' 0 ' + (frac > 0.5 ? 1 : 0) + ' 1 ' + p2[0] + ',' + p2[1] + ' Z" fill="' + col + '" stroke="#fffdf6" stroke-width="1.5"><title>' + esc(it.label + ': ' + nf.format(it.value)) + '</title></path>';
      }
      const ly = 64 + i * 26, lx = cx + r + 48;
      s += '<rect x="' + lx + '" y="' + (ly) + '" width="12" height="12" fill="' + col + '"/><text x="' + (lx + 20) + '" y="' + (ly + 11) + '" font-size="12.5" fill="' + INK + '">' + esc(cut(it.label, 28)) + '</text><text x="' + (w - 24) + '" y="' + (ly + 11) + '" font-size="12" text-anchor="end" fill="' + MUTED + '" font-family="' + MONO + '">%' + esc(nf.format(it.value / total * 100)) + '</text>';
      a = a2;
    });
    return frame(w, Math.max(h, 64 + items.length * 26 + 20), title, s);
  }

  function render(d, type, title) {
    const w = 780;
    if (!d.items.length) return null;
    if (type === 'bar') return bars(d, title, w).svg;
    if (type === 'line') return line(d, title, w, 420);
    if (type === 'pie') return pie(d, title, w, 400);
    return columns(d, title, w, 420);
  }

  function toPng(svg) {
    return new Promise((resolve, reject) => {
      const m = /viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/.exec(svg);
      const w = +m[1], h = +m[2], scale = 2;
      const img = new Image();
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = w * scale; c.height = h * scale;
        const ctx = c.getContext('2d');
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob(b => (b ? resolve(b) : reject(new Error('PNG oluşturulamadı'))), 'image/png');
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('PNG oluşturulamadı')); };
      img.src = url;
    });
  }

  window.TKChart = { render, toPng };
})();
