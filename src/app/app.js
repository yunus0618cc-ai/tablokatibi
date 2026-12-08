/* Araç ekranı: dosyalar, kontrol, seçimler ve sonuç. */
(function () {
  'use strict';
  const C = window.TKCore, IO = window.TKIO, CH = window.TKChart;
  const root = document.getElementById('tk-tool');
  if (!root) return;

  /* ---------- küçük yardımcılar ---------- */

  function h(tag, attrs) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (let i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) c.forEach(x => add(el, x));
    else el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  const nf = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 });
  const nf2 = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtInt = (n) => new Intl.NumberFormat('tr-TR').format(n);

  function show(v) {
    if (v === null || v === undefined) return '';
    if (v instanceof Date) return C.formatDate(v, 'tr');
    if (typeof v === 'number') return Number.isInteger(v) ? nf.format(v) : Math.abs(v) >= 1 ? nf2.format(v) : nf.format(v);
    return String(v);
  }
  // Boşlukları ve görünmeyen karakterleri görünür yaz
  function visible(v) {
    if (v === null || v === undefined || v === '') return h('span', { class: 'muted' }, '(boş)');
    if (typeof v === 'number') return h('span', { class: 'mono' }, String(v).replace('.', ','), h('span', { class: 'tag-mini' }, 'sayı'));
    const s = String(v);
    const parts = [];
    for (const ch of s) {
      if (ch === ' ' || ch === '\u00a0') parts.push(h('span', { class: 'ws', title: 'boşluk' }, '·'));
      else if (/[\u200b-\u200d\u2060\ufeff\u00ad]/.test(ch)) parts.push(h('span', { class: 'ws', title: 'görünmeyen karakter' }, '¤'));
      else parts.push(ch);
    }
    return h('span', { class: 'mono' }, '"', parts, '"');
  }

  function select(options, value, onchange, attrs) {
    const s = h('select', Object.assign({ onchange: (e) => onchange(e.target.value) }, attrs || {}));
    options.forEach(o => s.appendChild(h('option', { value: String(o.value), selected: String(o.value) === String(value) ? 'selected' : null }, o.label)));
    return s;
  }
  function field(label, control, hint) {
    return h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), control, hint ? h('span', { class: 'field-hint' }, hint) : null);
  }
  function button(text, onclick, cls) { return h('button', { type: 'button', class: cls || 'btn', onclick }, text); }

  /* ---------- durum ---------- */

  const TOOLS = [
    { id: 'merge', label: 'Dosya birleştir', lead: 'İki ya da daha fazla dosyayı ortak bir koda göre yan yana getirir. DÜŞEYARA yazmana gerek yok.', need: 2 },
    { id: 'csv', label: 'CSV düzelt', lead: 'Bozuk açılan CSV\'yi düzgün bir Excel dosyasına çevirir. Sayılar sayı, kodlar kod olarak kalır.', need: 1 },
    { id: 'yok', label: '#YOK çözücü', lead: 'Aradığın değerin listede neden bulunamadığını tek tek söyler.', need: 1 },
    { id: 'pivot', label: 'Özet tablo', lead: 'Neye göre gruplanacağını ve neyin hesaplanacağını seç, özet tablo hazır.', need: 1 },
    { id: 'chart', label: 'Grafik', lead: 'Birkaç seçimle düzgün bir grafik çıkarır. Resim olarak indirip sunuma koyabilirsin.', need: 1 }
  ];

  const state = {
    tool: root.getAttribute('data-tool') || 'merge',
    files: [], busy: false, error: null,
    merge: { main: 0, links: {}, ignoreCase: true, ignoreLeadingZeros: false },
    csv: { file: 0, format: 'xlsx' },
    yok: { paste: false, a: { file: 0, col: 0 }, b: { file: 1, col: 0 }, pasteA: '', pasteB: '' },
    pivot: { file: 0, row1: 0, row2: '', col: '', value: '', agg: 'sum', dateGroup: 'month' },
    chart: { file: 0, cat: 0, value: '', agg: 'sum', type: 'col', top: 10, sort: 'desc' },
    result: null
  };
  let fileSeq = 0;

  const el = {
    tabs: root.querySelector('[data-tk="tabs"]'),
    lead: root.querySelector('[data-tk="lead"]'),
    steps: root.querySelector('[data-tk="steps"]'),
    drop: root.querySelector('[data-tk="drop"]'),
    input: root.querySelector('[data-tk="input"]'),
    files: root.querySelector('[data-tk="files"]'),
    options: root.querySelector('[data-tk="options"]'),
    result: root.querySelector('[data-tk="result"]'),
    sample: root.querySelector('[data-tk="sample"]'),
    status: root.querySelector('[data-tk="status"]')
  };

  /* ---------- dosya alma ---------- */

  function buildFileTable(f) {
    const sh = f.sheets[f.sheetIndex];
    const name = f.sheets.length > 1 ? IO.baseName(f.name) + ' · ' + sh.name : IO.baseName(f.name);
    f.table = C.buildTable(name, sh.rows, { hasHeader: f.hasHeader, locale: f.locale || undefined });
    f.detectedLocale = f.detectedLocale || f.table.locale;
  }

  function fileNotes(f) {
    const t = f.table, notes = (f.notes || []).slice();
    notes.unshift({ ok: true, text: fmtInt(t.rows.length) + ' satır, ' + t.headers.length + ' sütun' });
    const strNumberCol = t.profiles.some((p, i) => p.kind === 'number' && t.rows.some(r => typeof r[i] === 'string' && /[.,]/.test(r[i])));
    if (strNumberCol) notes.push({ ok: true, text: t.locale === 'us' ? 'Sayıları ABD biçiminde (1,234.56) okuduk' : 'Sayıları Türkiye biçiminde (1.234,56) okuduk' });
    const zeros = t.profiles.reduce((s, p) => s + (p.kind === 'code' ? p.leadingZeros : 0), 0);
    if (zeros) notes.push({ ok: true, text: fmtInt(zeros) + ' değerde baştaki sıfırları koruduk' });
    const strDates = t.profiles.some((p, i) => p.kind === 'date' && t.rows.some(r => typeof r[i] === 'string'));
    if (strDates) notes.push({ ok: true, text: 'Tarihleri tanıdık' });
    if (!t.rows.length) notes.push({ ok: false, text: 'Başlıktan başka satır bulamadık' });
    return notes;
  }

  async function addFiles(list) {
    const arr = Array.from(list || []);
    if (!arr.length) return;
    state.busy = true; state.error = null; setStatus('Dosyalar okunuyor…');
    render();
    for (const file of arr) {
      try {
        const r = await IO.readFile(file);
        if (!r.sheets.length) throw new Error('Dosyada dolu bir sayfa bulamadık.');
        const f = Object.assign({ id: ++fileSeq, sheetIndex: 0, hasHeader: true, locale: null }, r);
        buildFileTable(f);
        state.files.push(f);
      } catch (e) {
        state.error = file.name + ': ' + (e && e.message ? e.message : 'Dosya okunamadı.');
      }
    }
    state.busy = false; setStatus('');
    state.result = null;
    autoConfigure();
    render();
  }

  function removeFile(id) {
    state.files = state.files.filter(f => f.id !== id);
    state.result = null;
    autoConfigure();
    render();
  }

  function setStatus(t) { if (el.status) el.status.textContent = t; }

  /* ---------- otomatik seçimler ---------- */

  function firstOfKind(t, kinds, skip) {
    const i = t.profiles.findIndex((p, k) => kinds.includes(p.kind) && k !== skip);
    return i;
  }

  // Gruplamaya en uygun sütun: az sayıda farklı değeri olan metin sütunu
  function bestGroupCol(t, preferDate) {
    const n = Math.min(t.rows.length, 5000) || 1;
    let best = -1, bestScore = Infinity;
    t.profiles.forEach((p, i) => {
      if (!['text', 'code', 'date'].includes(p.kind)) return;
      if (p.kind === 'date' && !preferDate) return;
      const d = new Set(t.rows.slice(0, 5000).map(r => C.keyOf(r[i]))).size;
      if (d < 2 && n > 1) return;
      let score = d / n + (p.kind === 'code' ? 0.3 : 0) - (p.kind === 'date' && preferDate ? 1 : 0);
      if (d / n > 0.9 && p.kind !== 'date') score += 1;
      if (score < bestScore) { bestScore = score; best = i; }
    });
    return best >= 0 ? best : firstOfKind(t, ['text', 'code', 'date']);
  }
  function bestValueCol(t) {
    let idx = -1;
    t.profiles.forEach((p, i) => { if (p.kind === 'number') { if (idx < 0 || /tutar|fiyat|toplam|ciro|amount|price|total|bedel|değer/i.test(t.headers[i])) idx = i; } });
    return idx;
  }

  function autoConfigure() {
    const F = state.files;
    const clampFile = (i) => (i < F.length ? i : 0);
    // birleştirme
    const m = state.merge;
    m.main = clampFile(m.main);
    const links = {};
    F.forEach((f, i) => {
      if (i === m.main) return;
      const old = m.links[f.id];
      if (old && old.mainKey < F[m.main].table.headers.length) { links[f.id] = old; return; }
      const s = C.suggestKeys(F[m.main].table, f.table);
      const key = s ? s.b : 0, mainKey = s ? s.a : 0;
      links[f.id] = { mainKey, key, columns: f.table.headers.map((_, k) => k).filter(k => k !== key) };
    });
    m.links = links;
    // csv
    state.csv.file = clampFile(state.csv.file);
    // #YOK
    const y = state.yok;
    if (F.length) {
      y.a.file = clampFile(y.a.file);
      y.b.file = F.length > 1 ? (y.b.file < F.length && y.b.file !== y.a.file ? y.b.file : (y.a.file === 0 ? 1 : 0)) : 0;
      const ta = F[y.a.file].table, tb = F[y.b.file].table;
      if (y.a.file !== y.b.file) {
        const s = C.suggestKeys(ta, tb);
        if (s) { y.a.col = s.a; y.b.col = s.b; }
      } else {
        y.a.col = Math.min(y.a.col, ta.headers.length - 1);
        y.b.col = Math.min(tb.headers.length > 1 ? Math.max(1, y.b.col) : 0, tb.headers.length - 1);
      }
    }
    // özet ve grafik
    [state.pivot, state.chart].forEach(p => { p.file = clampFile(p.file); });
    if (F.length) {
      const t = F[state.pivot.file].table;
      const cat = bestGroupCol(t, false);
      const num = bestValueCol(t);
      if (state.pivot.row1 >= t.headers.length || state.pivot._t !== t) {
        state.pivot.row1 = cat >= 0 ? cat : 0;
        state.pivot.value = num >= 0 ? num : '';
        state.pivot.agg = num >= 0 ? 'sum' : 'count';
        state.pivot.row2 = ''; state.pivot.col = '';
        state.pivot._t = t;
      }
      const tc = F[state.chart.file].table;
      if (state.chart._t !== tc) {
        const c2 = bestGroupCol(tc, false);
        const n2 = bestValueCol(tc);
        state.chart.cat = c2 >= 0 ? c2 : 0;
        state.chart.value = n2 >= 0 ? n2 : '';
        state.chart.type = tc.profiles[state.chart.cat] && tc.profiles[state.chart.cat].kind === 'date' ? 'line' : 'col';
        state.chart._t = tc;
      }
    }
  }

  /* ---------- çizim ---------- */

  function step() {
    if (!state.files.length) return 0;
    return state.result ? 2 : 1;
  }

  function render() {
    renderTabs();
    const cur = TOOLS.find(t => t.id === state.tool);
    if (el.lead) el.lead.textContent = cur.lead;
    const at = step();
    clear(el.steps);
    ['Dosyalar', 'Kontrol ve seçim', 'Sonuç'].forEach((l, i) => el.steps.appendChild(h('li', { class: i === at ? 'on' : i < at ? 'done' : '' }, (i + 1) + '. ' + l)));
    root.classList.toggle('has-files', state.files.length > 0);
    root.classList.toggle('is-busy', state.busy);
    renderFiles();
    renderOptions();
    renderResult();
  }

  function renderTabs() {
    if (!el.tabs) return;
    el.tabs.querySelectorAll('[data-tool]').forEach(b => {
      const on = b.getAttribute('data-tool') === state.tool;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.classList.toggle('on', on);
    });
  }

  function renderFiles() {
    clear(el.files);
    if (state.error) el.files.appendChild(h('div', { class: 'alert', role: 'alert' }, state.error));
    state.files.forEach((f) => {
      const t = f.table;
      const notes = fileNotes(f);
      const ctrls = h('div', { class: 'file-ctrls' },
        f.sheets.length > 1 ? field('Sayfa', select(f.sheets.map((s, i) => ({ value: i, label: s.name })), f.sheetIndex, (v) => { f.sheetIndex = +v; f.detectedLocale = null; buildFileTable(f); state.result = null; autoConfigure(); render(); })) : null,
        field('Sayı biçimi', select([{ value: 'tr', label: 'Türkiye (1.234,56)' }, { value: 'us', label: 'ABD (1,234.56)' }], t.locale, (v) => { f.locale = v; buildFileTable(f); state.result = null; autoConfigure(); render(); })),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: f.hasHeader, onchange: (e) => { f.hasHeader = e.target.checked; buildFileTable(f); state.result = null; autoConfigure(); render(); } }), 'İlk satır başlık')
      );
      el.files.appendChild(h('article', { class: 'file' },
        h('div', { class: 'file-head' },
          h('div', { class: 'file-name' }, f.name),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': f.name + ' dosyasını kaldır', onclick: () => removeFile(f.id) }, '×')
        ),
        h('ul', { class: 'notes' }, notes.map(n => h('li', { class: n.ok ? 'ok' : 'warn' }, n.text))),
        ctrls
      ));
    });
  }

  function fileOptions() { return state.files.map((f, i) => ({ value: i, label: f.table.name })); }
  function colOptions(t, extra) { return (extra || []).concat(t.headers.map((hd, i) => ({ value: i, label: hd }))); }

  function renderOptions() {
    clear(el.options);
    if (!state.files.length && !(state.tool === 'yok' && state.yok.paste)) {
      if (state.tool === 'yok') el.options.appendChild(h('p', { class: 'small' }, 'Dosyan yok mu? ', h('button', { type: 'button', class: 'link', onclick: () => { state.yok.paste = true; render(); } }, 'Değerleri yapıştırarak da deneyebilirsin.')));
      return;
    }
    const cur = TOOLS.find(t => t.id === state.tool);
    if (state.tool !== 'yok' && state.files.length < cur.need) {
      el.options.appendChild(h('p', { class: 'hint-box' }, 'Birleştirmek için bir dosya daha ekle. Mesela satış listesi ve ürün listesi.'));
      return;
    }
    ({ merge: optMerge, csv: optCsv, yok: optYok, pivot: optPivot, chart: optChart })[state.tool]();
  }

  /* ----- birleştir ----- */

  function optMerge() {
    const m = state.merge, F = state.files, main = F[m.main];
    const box = h('div', { class: 'opts' });
    box.appendChild(field('Ana dosya', select(fileOptions(), m.main, (v) => { m.main = +v; m.links = {}; autoConfigure(); state.result = null; render(); }), 'Sonuçta bu dosyanın satırları olduğu gibi kalır, yanına diğerlerinden sütun eklenir.'));
    F.forEach((f, i) => {
      if (i === m.main) return;
      const L = m.links[f.id];
      const chips = h('div', { class: 'chips' }, f.table.headers.map((hd, k) => {
        if (k === L.key) return null;
        const on = L.columns.includes(k);
        return h('label', { class: 'chip' + (on ? ' on' : '') }, h('input', { type: 'checkbox', checked: on, onchange: (e) => { if (e.target.checked) L.columns.push(k); else L.columns = L.columns.filter(x => x !== k); L.columns.sort((a, b) => a - b); state.result = null; render(); } }), hd);
      }));
      box.appendChild(h('div', { class: 'link-row' },
        h('div', { class: 'link-title' }, f.table.name),
        h('div', { class: 'link-keys' },
          field(main.table.name + ' içindeki', select(colOptions(main.table), L.mainKey, (v) => { L.mainKey = +v; state.result = null; render(); })),
          h('span', { class: 'eq', 'aria-hidden': 'true' }, '='),
          field(f.table.name + ' içindeki', select(colOptions(f.table), L.key, (v) => { L.key = +v; L.columns = L.columns.filter(x => x !== +v); state.result = null; render(); }))
        ),
        h('div', { class: 'field-label' }, 'Getirilecek sütunlar'),
        chips
      ));
    });
    box.appendChild(h('div', { class: 'toggles' },
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: m.ignoreLeadingZeros, onchange: (e) => { m.ignoreLeadingZeros = e.target.checked; state.result = null; render(); } }), '04512 ile 4512 aynı kabul edilsin'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: m.ignoreCase, onchange: (e) => { m.ignoreCase = e.target.checked; state.result = null; render(); } }), 'Büyük/küçük harf fark etmesin')
    ));
    box.appendChild(h('div', { class: 'actions' }, button('Birleştir', runMerge, 'btn primary')));
    el.options.appendChild(box);
  }

  function runMerge() {
    const m = state.merge, F = state.files, main = F[m.main];
    const others = F.filter((_, i) => i !== m.main);
    // ana dosyada farklı anahtar sütunları olabilir: her dosyayı sırayla, kendi anahtarıyla birleştir
    let cur = { table: main.table, key: null };
    let result = null, unmatched = [], stats = [];
    let headers = main.table.headers.slice(), profiles = main.table.profiles.slice();
    let rows = C.typedRows(main.table);
    let ok = rows.map(() => true);
    others.forEach(f => {
      const L = m.links[f.id];
      const tmp = { name: main.table.name, headers, profiles, rows, locale: 'tr' };
      const r = C.merge({ table: Object.assign(tmp, { rows: rows }), key: L.mainKey }, [{ table: f.table, key: L.key, columns: L.columns }], { ignoreCase: m.ignoreCase, ignoreLeadingZeros: m.ignoreLeadingZeros, _typed: true });
      headers = r.headers; profiles = r.profiles; rows = r.rows;
      r.status.forEach((s, i) => { if (!s) ok[i] = false; });
      unmatched = unmatched.concat(r.unmatched);
      stats.push(r.stats.files[0]);
    });
    result = { tool: 'merge', headers, profiles, rows, ok, unmatched, stats, matched: ok.filter(Boolean).length, total: rows.length };
    state.result = result;
    render();
    scrollToResult();
  }

  /* ----- CSV düzelt ----- */

  const KIND_LABEL = { number: 'Sayı', code: 'Kod (sıfırlar korunur)', date: 'Tarih', text: 'Metin', empty: 'Boş' };

  function optCsv() {
    const s = state.csv, f = state.files[s.file], t = f.table;
    const box = h('div', { class: 'opts' });
    if (state.files.length > 1) box.appendChild(field('Dosya', select(fileOptions(), s.file, (v) => { s.file = +v; state.result = null; render(); })));
    const tbl = h('table', { class: 'kinds' }, h('thead', null, h('tr', null, h('th', null, 'Sütun'), h('th', null, 'Ne olarak kalsın'), h('th', null, 'Örnek'))));
    const tb = h('tbody');
    t.headers.forEach((hd, i) => {
      const p = t.profiles[i];
      const sample = t.rows.find(r => r[i] !== null && r[i] !== '' && r[i] !== undefined);
      tb.appendChild(h('tr', null,
        h('td', null, hd),
        h('td', null, p.kind === 'empty' ? h('span', { class: 'muted' }, 'Boş sütun') : select(['text', 'number', 'code', 'date'].map(k => ({ value: k, label: KIND_LABEL[k] })), p.kind, (v) => { C.setColumnKind(t, i, v); state.result = null; render(); }, { 'aria-label': hd + ' sütununun türü' })),
        h('td', { class: 'mono' }, sample ? show(C.convertCell(sample[i], p, t.locale)) : '')
      ));
    });
    tbl.appendChild(tb);
    box.appendChild(h('div', { class: 'tbl-wrap' }, tbl));
    box.appendChild(field('Ne olarak indirmek istersin?', select([
      { value: 'xlsx', label: 'Excel dosyası (.xlsx), önerilen' },
      { value: 'csv-tr', label: 'CSV, Türkçe Excel için' },
      { value: 'csv-us', label: 'CSV, İngilizce Excel için' }
    ], s.format, (v) => { s.format = v; render(); })));
    box.appendChild(h('div', { class: 'actions' }, button('Dosyayı hazırla', runCsv, 'btn primary')));
    el.options.appendChild(box);
  }

  function runCsv() {
    const f = state.files[state.csv.file], t = f.table;
    state.result = { tool: 'csv', headers: t.headers, profiles: t.profiles, rows: C.typedRows(t), name: IO.baseName(f.name) };
    render();
    scrollToResult();
  }

  /* ----- #YOK ----- */

  function pastedTable(name, text) {
    const rows = String(text || '').split(/\r\n|\n|\r/).map(l => [l.replace(/\t.*$/, '')]).filter(r => r[0] !== '');
    return C.buildTable(name, [[name]].concat(rows));
  }

  function optYok() {
    const y = state.yok, F = state.files;
    const box = h('div', { class: 'opts' });
    if (y.paste) {
      box.appendChild(h('div', { class: 'two' },
        field('Aradığın değerler', h('textarea', { rows: 8, oninput: (e) => { y.pasteA = e.target.value; }, placeholder: 'Her satıra bir değer\n04512\n4518' }, y.pasteA)),
        field('Aradığın liste', h('textarea', { rows: 8, oninput: (e) => { y.pasteB = e.target.value; }, placeholder: 'Değerlerin aranacağı liste' }, y.pasteB))
      ));
      box.appendChild(h('div', { class: 'actions' }, button('Nedenleri bul', runYok, 'btn primary'), F.length ? h('button', { type: 'button', class: 'link', onclick: () => { y.paste = false; render(); } }, 'Dosyalarla devam et') : null));
      el.options.appendChild(box);
      return;
    }
    const pick = (side, title, hint) => {
      const p = y[side];
      return h('div', { class: 'pick' },
        h('div', { class: 'link-title' }, title),
        F.length > 1 ? field('Dosya', select(fileOptions(), p.file, (v) => { p.file = +v; p.col = 0; state.result = null; render(); })) : null,
        field('Sütun', select(colOptions(F[p.file].table), p.col, (v) => { p.col = +v; state.result = null; render(); })),
        h('span', { class: 'field-hint' }, hint)
      );
    };
    box.appendChild(h('div', { class: 'two' },
      pick('a', 'Aradığın değerler', 'DÜŞEYARA\'nın ilk kutusuna yazdığın hücreler.'),
      pick('b', 'Aradığın liste', 'Değerlerin bulunması gereken sütun.')
    ));
    box.appendChild(h('div', { class: 'actions' }, button('Nedenleri bul', runYok, 'btn primary'), h('button', { type: 'button', class: 'link', onclick: () => { y.paste = true; render(); } }, 'Yapıştırarak dene')));
    el.options.appendChild(box);
  }

  function runYok() {
    const y = state.yok;
    let aVals, bVals, aName, bName;
    if (y.paste) {
      const ta = pastedTable('Aranan', y.pasteA), tb = pastedTable('Liste', y.pasteB);
      aVals = ta.rows.map(r => r[0]); bVals = tb.rows.map(r => r[0]); aName = 'Aranan'; bName = 'Liste';
      if (!aVals.length || !bVals.length) { state.error = 'İki kutuya da en az bir değer yapıştır.'; render(); return; }
    } else {
      const fa = state.files[y.a.file], fb = state.files[y.b.file];
      // Excel'deki gibi: hücre ne ise o (sayı ya da metin); CSV'de her şey metindir
      aVals = fa.table.rows.map(r => r[y.a.col]); bVals = fb.table.rows.map(r => r[y.b.col]);
      aName = fa.table.headers[y.a.col]; bName = fb.table.headers[y.b.col];
    }
    state.error = null;
    const rep = C.lookupReport(aVals, bVals);
    state.result = { tool: 'yok', rep, aName, bName, firstRow: y.paste ? 1 : 2 };
    render();
    scrollToResult();
  }

  /* ----- özet tablo ----- */

  function optPivot() {
    const p = state.pivot, t = state.files[p.file].table;
    const none = [{ value: '', label: 'Yok' }];
    const box = h('div', { class: 'opts' });
    const grid = h('div', { class: 'grid-opts' });
    if (state.files.length > 1) grid.appendChild(field('Dosya', select(fileOptions(), p.file, (v) => { p.file = +v; autoConfigure(); state.result = null; render(); })));
    grid.appendChild(field('Satırlarda ne olsun?', select(colOptions(t), p.row1, (v) => { p.row1 = +v; state.result = null; render(); })));
    grid.appendChild(field('Alt grup', select(colOptions(t, none), p.row2, (v) => { p.row2 = v === '' ? '' : +v; state.result = null; render(); })));
    grid.appendChild(field('Sütunlarda', select(colOptions(t, none), p.col, (v) => { p.col = v === '' ? '' : +v; state.result = null; render(); }), 'İstersen boş bırak.'));
    grid.appendChild(field('Ne hesaplansın?', select(Object.keys(C.AGG).map(k => ({ value: k, label: C.AGG[k].label })), p.agg, (v) => { p.agg = v; state.result = null; render(); })));
    if (p.agg !== 'count') {
      const nums = t.headers.map((hd, i) => ({ value: i, label: hd })).filter(o => p.agg === 'distinct' || t.profiles[o.value].kind === 'number');
      if (!nums.length) grid.appendChild(h('p', { class: 'hint-box' }, 'Bu dosyada sayı sütunu bulamadık. "Adet" seçebilir ya da sütun türünü CSV düzelt sekmesinden değiştirebilirsin.'));
      else {
        if (p.value === '' || !nums.some(o => o.value === p.value)) p.value = nums[0].value;
        grid.appendChild(field('Hangi sütunun?', select(nums, p.value, (v) => { p.value = +v; state.result = null; render(); })));
      }
    }
    const usesDate = [p.row1, p.row2, p.col].some(i => i !== '' && t.profiles[i] && t.profiles[i].kind === 'date');
    if (usesDate) grid.appendChild(field('Tarihleri grupla', select([{ value: 'day', label: 'Gün gün' }, { value: 'month', label: 'Ay ay' }, { value: 'year', label: 'Yıl yıl' }], p.dateGroup, (v) => { p.dateGroup = v; state.result = null; render(); })));
    box.appendChild(grid);
    box.appendChild(h('div', { class: 'actions' }, button('Özetle', runPivot, 'btn primary')));
    el.options.appendChild(box);
  }

  function runPivot() {
    const p = state.pivot, t = state.files[p.file].table;
    if (p.agg !== 'count' && p.value === '') return;
    const rows = [p.row1].concat(p.row2 === '' ? [] : [p.row2]);
    const r = C.pivot(t, { rows, col: p.col === '' ? null : p.col, value: p.agg === 'count' ? null : p.value, agg: p.agg, dateGroup: p.dateGroup });
    state.result = Object.assign({ tool: 'pivot', name: IO.baseName(state.files[p.file].name) }, r);
    render();
    scrollToResult();
  }

  /* ----- grafik ----- */

  function optChart() {
    const c = state.chart, t = state.files[c.file].table;
    const box = h('div', { class: 'opts' });
    const grid = h('div', { class: 'grid-opts' });
    if (state.files.length > 1) grid.appendChild(field('Dosya', select(fileOptions(), c.file, (v) => { c.file = +v; autoConfigure(); renderChartResult(); })));
    grid.appendChild(field('Neye göre?', select(colOptions(t), c.cat, (v) => { c.cat = +v; renderChartResult(); })));
    const nums = t.headers.map((hd, i) => ({ value: i, label: hd })).filter(o => t.profiles[o.value].kind === 'number');
    grid.appendChild(field('Ne gösterilsin?', select([{ value: '', label: 'Satır sayısı' }].concat(nums), c.value, (v) => { c.value = v === '' ? '' : +v; renderChartResult(); })));
    if (c.value !== '') grid.appendChild(field('Hesap', select([{ value: 'sum', label: 'Toplam' }, { value: 'avg', label: 'Ortalama' }, { value: 'max', label: 'En büyük' }], c.agg, (v) => { c.agg = v; renderChartResult(); })));
    grid.appendChild(field('Kaç kalem?', select([5, 8, 10, 15, 20, 30].map(n => ({ value: n, label: 'En fazla ' + n })), c.top, (v) => { c.top = +v; renderChartResult(); })));
    box.appendChild(grid);
    const types = [{ id: 'col', label: 'Sütun' }, { id: 'bar', label: 'Yatay çubuk' }, { id: 'line', label: 'Çizgi' }, { id: 'pie', label: 'Pasta' }];
    box.appendChild(h('div', { class: 'seg', role: 'group', 'aria-label': 'Grafik türü' }, types.map(ty => h('button', { type: 'button', class: c.type === ty.id ? 'on' : '', 'aria-pressed': c.type === ty.id ? 'true' : 'false', onclick: () => { c.type = ty.id; renderChartResult(); } }, ty.label))));
    el.options.appendChild(box);
    if (!state.result || state.result.tool !== 'chart') renderChartResult(true);
  }

  function renderChartResult(skipOptions) {
    const c = state.chart, f = state.files[c.file], t = f.table;
    const d = C.chartData(t, { cat: c.cat, value: c.value === '' ? null : c.value, agg: c.agg, top: c.top, sort: t.profiles[c.cat].kind === 'date' ? 'none' : 'desc', dateGroup: 'month' });
    const title = (c.value === '' ? 'Satır sayısı' : (C.AGG[c.agg] ? C.AGG[c.agg].label : '') + ' · ' + t.headers[c.value]) + ' / ' + t.headers[c.cat];
    const svg = CH.render(d, c.type, title);
    state.result = { tool: 'chart', svg, data: d, title, name: IO.baseName(f.name) };
    if (skipOptions === true) { renderResult(); renderStepsOnly(); }
    else render();
  }
  function renderStepsOnly() {
    const at = step();
    el.steps.querySelectorAll('li').forEach((li, i) => { li.className = i === at ? 'on' : i < at ? 'done' : ''; });
  }

  /* ---------- sonuç ---------- */

  function previewTable(headers, rows, opts) {
    opts = opts || {};
    const limit = opts.limit || 100;
    const thead = h('thead', null, h('tr', null, headers.map(hd => h('th', null, hd))));
    const tbody = h('tbody');
    rows.slice(0, limit).forEach((r, i) => {
      const cls = opts.marks && opts.marks[i] ? opts.marks[i] : '';
      tbody.appendChild(h('tr', { class: cls }, r.map((v, k) => h('td', { class: (typeof v === 'number' ? 'num' : '') + (opts.kinds && opts.kinds[k] === 'code' ? ' mono' : '') }, show(v)))));
    });
    if (opts.total) tbody.appendChild(h('tr', { class: 'total' }, opts.total.map(v => h('td', { class: typeof v === 'number' ? 'num' : '' }, show(v)))));
    const wrap = h('div', { class: 'tbl-wrap' }, h('table', { class: 'data' }, thead, tbody));
    const more = rows.length > limit ? h('p', { class: 'small muted' }, 'İlk ' + limit + ' satırı gösteriyoruz. İndirdiğin dosyada ' + fmtInt(rows.length) + ' satırın hepsi var.') : null;
    return [wrap, more];
  }

  function renderResult() {
    clear(el.result);
    const r = state.result;
    if (!r) return;
    const box = h('div', { class: 'result', id: 'tk-sonuc', tabindex: '-1' });
    if (r.tool === 'merge') resultMerge(box, r);
    if (r.tool === 'csv') resultCsv(box, r);
    if (r.tool === 'yok') resultYok(box, r);
    if (r.tool === 'pivot') resultPivot(box, r);
    if (r.tool === 'chart') resultChart(box, r);
    el.result.appendChild(box);
  }

  function dlBar(items) {
    return h('div', { class: 'actions' }, items, h('button', { type: 'button', class: 'link', onclick: resetAll }, 'Baştan başla'));
  }

  function reasonGroups(items, onFix) {
    const groups = {};
    items.forEach(u => { (groups[u.reason] = groups[u.reason] || []).push(u); });
    const order = ['space', 'invisible', 'type', 'case', 'zeros', 'decimal', 'typo', 'empty', 'missing'];
    const fixText = {
      space: 'Birleştirirken boşlukları zaten temizliyoruz.',
      invisible: 'Birleştirirken görünmeyen karakterleri zaten temizliyoruz.',
      type: 'Birleştirirken sayı ile metni aynı kabul ediyoruz.',
      case: 'Birleştirirken harf büyüklüğüne bakmıyoruz.',
      zeros: 'Yukarıdaki "04512 ile 4512 aynı kabul edilsin" kutusunu işaretlersen bunlar da eşleşir.',
      decimal: 'Bir dosyada nokta, ötekinde virgül kullanılmış. Dosyanın sayı biçimini kontrol et.',
      typo: 'Büyük ihtimalle yazım hatası. Kaynak dosyada düzeltmek gerekir.',
      empty: 'Bu satırlarda kod hücresi boş.',
      missing: 'Bu değerler diğer listede gerçekten yok.'
    };
    return h('ul', { class: 'reasons' }, order.filter(k => groups[k]).map(k => h('li', null,
      h('b', null, fmtInt(groups[k].length) + ' satır: '), C.REASONS[k].toLowerCase() + '. ', h('span', { class: 'muted' }, fixText[k]),
      onFix && onFix[k] ? h('button', { type: 'button', class: 'link', onclick: onFix[k] }, onFix[k].label) : null
    )));
  }

  function resultMerge(box, r) {
    const miss = r.total - r.matched;
    box.appendChild(h('h3', null, miss ? 'Birleştirdik. ' + fmtInt(miss) + ' satır boş kaldı.' : 'Birleştirdik. Her satır eşleşti.'));
    box.appendChild(h('p', { class: 'summary' }, fmtInt(r.total) + ' satırın ' + fmtInt(r.matched) + ' tanesi eşleşti.' +
      r.stats.map(s => (s.dupes ? ' ' + s.name + ' dosyasında ' + fmtInt(s.dupes) + ' kod birden fazla kez geçiyordu, ilkini aldık.' : '')).join('')));
    if (r.unmatched.length) {
      const fix = {};
      if (r.unmatched.some(u => u.reason === 'zeros')) { fix.zeros = () => { state.merge.ignoreLeadingZeros = true; runMerge(); }; fix.zeros.label = 'Şimdi eşleştir'; }
      box.appendChild(reasonGroups(r.unmatched, fix));
    }
    const marks = r.ok.map(o => (o ? '' : 'bad'));
    box.appendChild(h('div', null, previewTable(r.headers, r.rows, { marks, kinds: r.profiles.map(p => p.kind) })));
    box.appendChild(dlBar([
      button('Excel olarak indir', async () => {
        const sheets = [{ name: 'Birleşik', headers: r.headers, rows: r.rows, kinds: r.profiles.map(p => p.kind), marks: marks.map(m => m || null) }];
        if (r.unmatched.length) sheets.push({ name: 'Eşleşmeyenler', headers: ['Satır', 'Aranan değer', 'Dosya', 'Neden', 'Benzer değer'], kinds: [null, 'code', null, null, 'code'], rows: r.unmatched.map(u => [u.row, u.value, u.file, C.REASONS[u.reason], u.match === undefined ? null : u.match]) });
        await saveXlsx(sheets, 'birlesik_' + IO.baseName(state.files[state.merge.main].name) + '.xlsx');
      }, 'btn primary'),
      button('CSV olarak indir', () => IO.download(new Blob([C.toCSV(r.headers, r.rows, 'tr')], { type: 'text/csv' }), 'birlesik.csv'), 'btn')
    ]));
  }

  function resultCsv(box, r) {
    const fmt = state.csv.format;
    box.appendChild(h('h3', null, 'Dosyan hazır.'));
    box.appendChild(h('p', { class: 'summary' }, 'Sayılar sayı, kodlar kod, tarihler tarih olarak kaldı. İndirip Excel\'de açabilirsin.'));
    box.appendChild(h('div', null, previewTable(r.headers, r.rows, { kinds: r.profiles.map(p => p.kind), limit: 30 })));
    const dl = fmt === 'xlsx'
      ? button('Excel olarak indir', () => saveXlsx([{ name: 'Sayfa1', headers: r.headers, rows: r.rows, kinds: r.profiles.map(p => p.kind) }], r.name + '.xlsx'), 'btn primary')
      : button('CSV olarak indir', () => IO.download(new Blob([C.toCSV(r.headers, r.rows, fmt === 'csv-us' ? 'us' : 'tr')], { type: 'text/csv' }), r.name + '_duzeltilmis.csv'), 'btn primary');
    box.appendChild(dlBar([dl]));
  }

  function resultYok(box, r) {
    const c = r.rep.counts, total = r.rep.items.length, found = c.found || 0;
    const bad = r.rep.items.filter(i => i.reason !== 'found');
    box.appendChild(h('h3', null, bad.length ? fmtInt(bad.length) + ' değer bulunamıyor. Nedenleri aşağıda.' : 'Hepsi bulunuyor, burada bir sorun yok.'));
    box.appendChild(h('p', { class: 'summary' }, fmtInt(total) + ' değerin ' + fmtInt(found) + ' tanesi listede aynen var.' + (bad.length ? ' Diğerleri neden bulunamıyor, tek tek yazdık.' : ' Formül yine de #YOK veriyorsa, aralığın doğru seçildiğinden ve son kutuda YANLIŞ (0) yazdığından emin ol.')));
    if (bad.length) {
      box.appendChild(reasonGroups(bad.map(i => ({ reason: i.reason }))));
      const tbody = h('tbody');
      bad.slice(0, 200).forEach(it => tbody.appendChild(h('tr', null,
        h('td', { class: 'num' }, String(it.row + r.firstRow)),
        h('td', null, visible(it.value)),
        h('td', null, C.REASONS[it.reason]),
        h('td', null, it.match === undefined ? '' : visible(it.match))
      )));
      box.appendChild(h('div', { class: 'tbl-wrap' }, h('table', { class: 'data' },
        h('thead', null, h('tr', null, h('th', null, 'Satır'), h('th', null, r.aName), h('th', null, 'Neden'), h('th', null, 'Listede bunu bulduk'))), tbody)));
      if (bad.length > 200) box.appendChild(h('p', { class: 'small muted' }, 'İlk 200 tanesini gösteriyoruz. İndirdiğin dosyada hepsi var.'));
      box.appendChild(h('p', { class: 'tip' }, 'Bu işle hiç uğraşmak istemiyorsan iki dosyayı ', h('button', { type: 'button', class: 'link', onclick: () => switchTool('merge') }, 'Dosya birleştir'), ' sekmesine at. Boşlukları, harf farklarını ve sayı/metin karışıklığını kendimiz düzeltiriz.'));
    }
    box.appendChild(dlBar([button('Raporu Excel olarak indir', () => saveXlsx([{
      name: 'Kontrol', headers: ['Satır', r.aName, 'Durum', 'Listedeki karşılığı'], kinds: [null, 'code', null, 'code'],
      rows: r.rep.items.map(it => [it.row + r.firstRow, it.value, C.REASONS[it.reason], it.match === undefined ? null : it.match]),
      marks: r.rep.items.map(it => (it.reason === 'found' ? null : it.reason === 'missing' ? 'bad' : 'warn'))
    }], 'yok_kontrolu.xlsx'), 'btn primary')]));
  }

  function resultPivot(box, r) {
    box.appendChild(h('h3', null, 'Özet tablo hazır.'));
    box.appendChild(h('p', { class: 'summary' }, fmtInt(r.rows.length) + ' grup çıktı.' + (r.skipped ? ' ' + fmtInt(r.skipped) + ' satırda sayı olmayan bir değer vardı, onları hesaba katmadık.' : '')));
    box.appendChild(h('div', null, previewTable(r.headers, r.rows, { total: r.total, limit: 200 })));
    box.appendChild(dlBar([button('Excel olarak indir', () => saveXlsx([{ name: 'Özet', headers: r.headers, rows: r.rows, totalRow: r.total, kinds: r.headers.map((_, i) => (i < r.groupCount ? null : 'pnumber')) }], 'ozet_' + r.name + '.xlsx'), 'btn primary')]));
  }

  function resultChart(box, r) {
    if (!r.svg) { box.appendChild(h('p', { class: 'hint-box' }, 'Bu seçimle çizilecek bir değer çıkmadı. Başka bir sütun seçmeyi dene.')); return; }
    const fig = h('figure', { class: 'chart' });
    fig.innerHTML = r.svg; // svg metni çizim kodunda kaçışlanarak üretiliyor
    box.appendChild(fig);
    box.appendChild(dlBar([
      button('Resim olarak indir (PNG)', async () => { try { IO.download(await CH.toPng(r.svg), 'grafik_' + r.name + '.png'); } catch (e) { state.error = e.message; render(); } }, 'btn primary'),
      button('SVG olarak indir', () => IO.download(new Blob([r.svg], { type: 'image/svg+xml' }), 'grafik_' + r.name + '.svg'), 'btn'),
      button('Verisini Excel olarak indir', () => saveXlsx([{ name: 'Grafik verisi', headers: ['Kalem', r.data.valueName], rows: r.data.items.map(i => [i.label, i.value]), kinds: [null, 'pnumber'] }], 'grafik_verisi_' + r.name + '.xlsx'), 'btn')
    ]));
  }

  async function saveXlsx(sheets, name) {
    try {
      setStatus('Excel dosyası hazırlanıyor…');
      const blob = await IO.writeXlsx(sheets);
      IO.download(blob, name.replace(/[\\/:*?"<>|]/g, '_'));
      setStatus('İndirildi.');
      setTimeout(() => setStatus(''), 2500);
    } catch (e) {
      state.error = 'Excel dosyası hazırlanamadı: ' + (e.message || e);
      setStatus('');
      render();
    }
  }

  function scrollToResult() {
    const r = document.getElementById('tk-sonuc');
    if (r) { r.scrollIntoView({ behavior: 'smooth', block: 'start' }); r.focus({ preventScroll: true }); }
  }

  function resetAll() {
    state.files = []; state.result = null; state.error = null;
    state.yok.paste = false; state.yok.pasteA = ''; state.yok.pasteB = '';
    state.pivot._t = null; state.chart._t = null;
    render();
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function switchTool(id) {
    state.tool = id;
    state.result = null;
    state.error = null;
    autoConfigure();
    render();
    if (id === 'chart' && state.files.length) renderChartResult();
  }

  /* ---------- olaylar ---------- */

  if (el.tabs) el.tabs.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tool]');
    if (!b) return;
    e.preventDefault();
    switchTool(b.getAttribute('data-tool'));
  });

  let depth = 0;
  el.drop.addEventListener('dragenter', (e) => { e.preventDefault(); depth++; el.drop.classList.add('open'); });
  el.drop.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  el.drop.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) el.drop.classList.remove('open'); });
  el.drop.addEventListener('drop', (e) => { e.preventDefault(); depth = 0; el.drop.classList.remove('open'); addFiles(e.dataTransfer.files); });
  el.input.addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
  // sayfanın başka yerine bırakılan dosya tarayıcıda açılmasın
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => { if (!el.drop.contains(e.target)) { e.preventDefault(); addFiles(e.dataTransfer.files); } });

  if (el.sample) el.sample.addEventListener('click', async () => {
    const enc = new TextEncoder();
    const sales = 'Sipariş No;Tarih;Ürün Kodu;Adet;Tutar\n' + [
      ['S-1001', '03.11.2026', '04512 ', '2', '1.199,80'], ['S-1002', '03.11.2026', '04518', '1', '199,90'], ['S-1003', '05.11.2026', '10077', '3', '897,00'],
      ['S-1004', '06.11.2026', '4512', '1', '599,90'], ['S-1005', '09.11.2026', '00931', '2', '498,00'], ['S-1006', '12.11.2026', '07702', '1', '349,00'],
      ['S-1007', '14.11.2026', '10077', '1', '299,00'], ['S-1008', '18.11.2026', '04518', '4', '799,60'], ['S-1009', '21.11.2026', '00931', '1', '249,00'],
      ['S-1010', '24.11.2026', '04512', '2', '1.199,80'], ['S-1011', '27.11.2026', '1OO77', '1', '299,00'], ['S-1012', '30.11.2026', '04518', '2', '399,80']
    ].map(r => r.join(';')).join('\n');
    const prods = 'urun_kodu,urun_adi,marka,liste_fiyati\n' + [
      ['04512', 'Keten gömlek', 'Lina', '599.90'], ['04518', 'Pamuk tişört', 'Lina', '199.90'], ['10077', 'Deri kemer', 'Arda', '299.00'], ['00931', 'Yün atkı', 'Nord', '249.00'], ['05210', 'Kanvas çanta', 'Nord', '459.00']
    ].map(r => r.join(',')).join('\n');
    const f1 = new File([enc.encode(sales)], 'satislar_kasim.csv', { type: 'text/csv' });
    const f2 = new File([enc.encode(prods)], 'urun_listesi.csv', { type: 'text/csv' });
    await addFiles([f1, f2]);
    if (state.tool === 'chart') renderChartResult();
  });

  autoConfigure();
  render();
})();
