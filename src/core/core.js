/* tablokâtibi çekirdeği: dosya okuma sonrası tüm hesaplar. Tarayıcıda ve Node'da aynı kod çalışır. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TKCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- metin çözme ---------- */

  // CSV baytlarını metne çevir: önce UTF-8 dene, olmazsa Türkçe Windows kodlaması.
  function decodeBytes(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (u8[0] === 0xff && u8[1] === 0xfe) return { text: new TextDecoder('utf-16le').decode(u8.subarray(2)), encoding: 'utf-16le' };
    if (u8[0] === 0xfe && u8[1] === 0xff) return { text: new TextDecoder('utf-16be').decode(u8.subarray(2)), encoding: 'utf-16be' };
    const start = (u8[0] === 0xef && u8[1] === 0xbb && u8[2] === 0xbf) ? 3 : 0;
    try {
      return { text: new TextDecoder('utf-8', { fatal: true }).decode(u8.subarray(start)), encoding: 'utf-8' };
    } catch (e) {
      return { text: new TextDecoder('windows-1254').decode(u8), encoding: 'windows-1254' };
    }
  }

  /* ---------- CSV ---------- */

  const DELIMS = [';', ',', '\t', '|'];

  function splitLine(line, d) {
    // tırnakları dikkate alarak tek satırı böl (yalnızca ayırıcı tespiti için)
    let n = 0, q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') q = !q;
      else if (c === d && !q) n++;
    }
    return n;
  }

  function detectDelimiter(text) {
    const lines = text.split(/\r\n|\n|\r/).filter(l => l.trim() !== '').slice(0, 30);
    if (!lines.length) return ',';
    let best = ',', bestScore = -1;
    for (const d of DELIMS) {
      const counts = lines.map(l => splitLine(l, d));
      if (counts[0] === 0) continue;
      const freq = {};
      counts.forEach(c => { freq[c] = (freq[c] || 0) + 1; });
      const mode = +Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0];
      const consistent = freq[mode] / counts.length;
      const score = mode > 0 ? consistent * 100 + Math.min(mode, 50) : 0;
      if (score > bestScore) { bestScore = score; best = d; }
    }
    return best;
  }

  function parseCSV(text, delim) {
    const d = delim || detectDelimiter(text);
    const rows = [];
    let row = [], field = '', i = 0, q = false;
    const len = text.length;
    while (i < len) {
      const c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
          q = false; i++; continue;
        }
        field += c; i++; continue;
      }
      if (c === '"' && field === '') { q = true; i++; continue; }
      if (c === d) { row.push(field); field = ''; i++; continue; }
      if (c === '\r' || c === '\n') {
        row.push(field); rows.push(row); row = []; field = '';
        if (c === '\r' && text[i + 1] === '\n') i++;
        i++; continue;
      }
      field += c; i++;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    // tamamen boş satırları at
    return { delimiter: d, rows: rows.filter(r => r.some(v => v.trim() !== '')) };
  }

  /* ---------- sayılar ---------- */

  const RE = {
    trGroup: /^-?\d{1,3}(\.\d{3})+(,\d+)?$/,     // 1.234 / 1.234,56
    trDec: /^-?\d+,\d+$/,                          // 12,5
    usGroup: /^-?\d{1,3}(,\d{3})+(\.\d+)?$/,      // 1,234 / 1,234.56
    usDec: /^-?\d+\.\d+$/,                         // 12.5
    plain: /^-?\d+$/
  };

  function cleanNumText(s) {
    return String(s)
      .replace(/[\u00a0\u202f\u2009]/g, ' ')
      .trim()
      .replace(/^(₺|TL|TRY|\$|USD|€|EUR|£)\s*/i, '')
      .replace(/\s*(₺|TL|TRY|\$|USD|€|EUR|£)$/i, '')
      .replace(/^\((.*)\)$/, '-$1')
      .replace(/\s/g, '');
  }

  // Bir sayı metninin hangi formata işaret ettiğini söyler: 'tr', 'us', 'either' ya da null
  function numberHint(s) {
    const t = cleanNumText(s).replace(/%$/, '');
    if (!t) return null;
    if (RE.plain.test(t)) return 'either';
    const trG = RE.trGroup.test(t), usG = RE.usGroup.test(t), trD = RE.trDec.test(t), usD = RE.usDec.test(t);
    // 1.234 ve 1,234 iki türlü de okunabilir
    if (/^-?\d{1,3}\.\d{3}$/.test(t)) return 'amb-dot';
    if (/^-?\d{1,3},\d{3}$/.test(t)) return 'amb-comma';
    if (trG || trD) return 'tr';
    if (usG || usD) return 'us';
    return null;
  }

  function detectLocale(values) {
    let tr = 0, us = 0, ambDot = 0, ambComma = 0;
    for (const v of values) {
      if (typeof v !== 'string') continue;
      const h = numberHint(v);
      if (h === 'tr') tr++; else if (h === 'us') us++;
      else if (h === 'amb-dot') ambDot++; else if (h === 'amb-comma') ambComma++;
    }
    if (tr > us) return 'tr';
    if (us > tr) return 'us';
    // kesin örnek yoksa: "1.234" çoğunluktaysa Türkiye (binlik nokta), "1,234" ise ABD
    if (ambDot > ambComma) return 'tr';
    if (ambComma > ambDot) return 'us';
    return 'tr';
  }

  function parseNumber(s, locale) {
    if (typeof s === 'number') return s;
    if (s == null) return null;
    let t = cleanNumText(s);
    if (!t) return null;
    let pct = false;
    if (t.endsWith('%')) { pct = true; t = t.slice(0, -1); }
    let n;
    if (RE.plain.test(t)) n = Number(t);
    else if (locale === 'us') {
      if (!(RE.usGroup.test(t) || RE.usDec.test(t))) return null;
      n = Number(t.replace(/,/g, ''));
    } else {
      if (!(RE.trGroup.test(t) || RE.trDec.test(t))) return null;
      n = Number(t.replace(/\./g, '').replace(',', '.'));
    }
    if (!isFinite(n)) return null;
    return pct ? n / 100 : n;
  }

  /* ---------- tarihler ---------- */

  const DATE_RE = /^(\d{1,4})[./-](\d{1,2})[./-](\d{1,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;

  function dateParts(s) {
    const m = DATE_RE.exec(String(s).trim());
    if (!m) return null;
    return m.slice(1).map(x => (x === undefined ? null : +x));
  }

  // Sütundaki tarihlerin sırasını bul: 'ymd', 'dmy' ya da 'mdy'
  function detectDateOrder(values, locale) {
    let firstBig = false, secondBig = false, ymd = 0, total = 0;
    for (const v of values) {
      if (typeof v !== 'string' || !v.trim()) continue;
      const p = dateParts(v);
      if (!p) return null;
      total++;
      if (p[0] > 31) { ymd++; continue; }
      if (p[2] < 100 && p[2] > 31) return null;
      if (p[0] > 12) firstBig = true;
      if (p[1] > 12) secondBig = true;
    }
    if (!total) return null;
    if (ymd === total) return 'ymd';
    if (ymd) return null;
    if (firstBig && secondBig) return null;
    if (firstBig) return 'dmy';
    if (secondBig) return 'mdy';
    return locale === 'us' ? 'mdy' : 'dmy';
  }

  function parseDate(s, order) {
    const p = dateParts(s);
    if (!p) return null;
    let y, mo, d;
    if (order === 'ymd') [y, mo, d] = p;
    else if (order === 'mdy') [mo, d, y] = p;
    else [d, mo, y] = p;
    if (y < 100) y += y < 50 ? 2000 : 1900;
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const dt = new Date(Date.UTC(y, mo - 1, d, p[3] || 0, p[4] || 0, p[5] || 0));
    if (dt.getUTCDate() !== d) return null;
    return dt;
  }

  /* ---------- sütun türleri ---------- */

  const CODE_HEADER = /(kod|code|id\b|_id|no\b|numara|barkod|barcode|sku|ean|gtin|tckn|tc\b|vkn|iban|telefon|tel\b|phone|posta|zip|sicil|seri)/i;

  // kind: 'empty' | 'code' | 'number' | 'date' | 'text'
  function profileColumn(header, values, locale) {
    const nonEmpty = values.filter(v => v !== null && v !== undefined && !(typeof v === 'string' && v.trim() === ''));
    if (!nonEmpty.length) return { kind: 'empty', leadingZeros: 0 };
    let leadingZeros = 0, longDigits = 0, numeric = 0, dates = 0, strings = 0;
    for (const v of nonEmpty) {
      if (v instanceof Date) { dates++; continue; }
      if (typeof v === 'number') { numeric++; continue; }
      if (typeof v === 'boolean') continue;
      strings++;
      const t = v.trim();
      if (/^0\d+$/.test(t)) leadingZeros++;
      if (/^\d{16,}$/.test(t)) longDigits++;
    }
    if (dates === nonEmpty.length) return { kind: 'date', leadingZeros: 0 };
    if (leadingZeros || longDigits) return { kind: 'code', leadingZeros };
    const strs = nonEmpty.filter(v => typeof v === 'string');
    if (strs.length && dates + strs.length === nonEmpty.length) {
      const order = detectDateOrder(strs, locale);
      if (order) return { kind: 'date', leadingZeros: 0, dateOrder: order };
    }
    let parsed = numeric, plainInts = numeric && nonEmpty.every(v => typeof v === 'number' && Number.isInteger(v)) ? numeric : 0;
    for (const s of strs) {
      if (parseNumber(s, locale) !== null) { parsed++; if (RE.plain.test(cleanNumText(s))) plainInts++; }
    }
    if (parsed === nonEmpty.length) {
      // tam sayılardan oluşan ve adı kod gibi olan sütunlar kod sayılır (müşteri no, barkod...)
      if (plainInts === nonEmpty.length && CODE_HEADER.test(String(header || ''))) return { kind: 'code', leadingZeros: 0 };
      return { kind: 'number', leadingZeros: 0 };
    }
    return { kind: 'text', leadingZeros: 0 };
  }

  // Bir hücreyi sütun türüne göre gerçek değere çevir
  function convertCell(v, prof, locale) {
    if (v === null || v === undefined) return null;
    if (typeof v === 'string' && v.trim() === '') return null;
    switch (prof.kind) {
      case 'number': {
        const n = parseNumber(v, locale);
        return n === null ? v : n;
      }
      case 'date': {
        if (v instanceof Date) return v;
        const d = parseDate(v, prof.dateOrder || (locale === 'us' ? 'mdy' : 'dmy'));
        return d || v;
      }
      case 'code':
        return typeof v === 'number' ? numToPlain(v) : String(v).trim();
      default:
        return typeof v === 'string' ? v.replace(/[\u00a0]/g, ' ') : v;
    }
  }

  function numToPlain(n) {
    if (Number.isInteger(n)) return String(n);
    return String(n);
  }

  /* ---------- tablo ---------- */

  function uniqueHeaders(raw) {
    const seen = {};
    return raw.map((h, i) => {
      let name = (h == null ? '' : String(h)).replace(/\s+/g, ' ').trim() || 'Sütun ' + (i + 1);
      const base = name;
      let k = 2;
      while (seen[name.toLocaleLowerCase('tr')]) name = base + ' (' + k++ + ')';
      seen[name.toLocaleLowerCase('tr')] = true;
      return name;
    });
  }

  // Ham satırlardan tablo kur. rows: hücre dizileri. hasHeader: ilk satır başlık mı
  function buildTable(name, rows, opts) {
    opts = opts || {};
    const hasHeader = opts.hasHeader !== false;
    const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const norm = rows.map(r => { const a = r.slice(); while (a.length < width) a.push(null); return a; });
    const headers = uniqueHeaders(hasHeader && norm.length ? norm[0] : Array.from({ length: width }, () => ''));
    const body = hasHeader ? norm.slice(1) : norm;
    // sondaki boş sütunları at
    let w = width;
    while (w > 0 && body.every(r => r[w - 1] === null || r[w - 1] === undefined || r[w - 1] === '') && /^Sütun \d+$/.test(headers[w - 1])) w--;
    const t = { name, headers: headers.slice(0, w), rows: body.map(r => r.slice(0, w)) };
    const strs = [];
    t.rows.slice(0, 5000).forEach(r => r.forEach(v => { if (typeof v === 'string') strs.push(v); }));
    t.locale = opts.locale || detectLocale(strs);
    t.profiles = t.headers.map((h, i) => profileColumn(h, t.rows.map(r => r[i]), t.locale));
    return t;
  }

  function setColumnKind(t, i, kind) {
    const p = profileColumn(t.headers[i], t.rows.map(r => r[i]), t.locale);
    t.profiles[i] = Object.assign({}, p, { kind });
    if (kind === 'date' && !t.profiles[i].dateOrder) t.profiles[i].dateOrder = detectDateOrder(t.rows.map(r => r[i]).filter(v => typeof v === 'string'), t.locale) || 'dmy';
  }

  function typedRows(t) {
    return t.rows.map(r => r.map((v, i) => convertCell(v, t.profiles[i], t.locale)));
  }

  /* ---------- eşleştirme anahtarı ---------- */

  const INVISIBLE = /[\u200b-\u200d\u2060\ufeff\u00ad]/g;
  const HAS_INVISIBLE = /[\u200b-\u200d\u2060\ufeff\u00ad]/;

  function keyOf(v, o) {
    o = o || {};
    if (v === null || v === undefined) return '';
    let s;
    if (v instanceof Date) s = v.toISOString().slice(0, 10);
    else if (typeof v === 'number') s = numToPlain(v);
    else s = String(v);
    s = s.replace(INVISIBLE, '').replace(/[\u00a0\u202f\u2009]/g, ' ').trim().replace(/\s+/g, ' ');
    if (o.ignoreCase !== false) s = s.toLocaleUpperCase('tr');
    if (o.ignoreLeadingZeros && /^\d+$/.test(s)) s = s.replace(/^0+(?=\d)/, '');
    return s;
  }

  /* ---------- neden eşleşmedi? ---------- */

  function levenshtein1(a, b) {
    // a ile b arasında en fazla 1 harf farkı var mı
    if (a === b) return true;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    let i = 0, j = 0, diff = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    return diff + (la - i) + (lb - j) <= 1;
  }

  // Hedef listeden hızlı sorgu için indeksler
  function buildIndex(values) {
    const raw = new Map(), loose = new Map(), zeros = new Map(), dec = new Map(), byLen = new Map();
    values.forEach((v, idx) => {
      if (v === null || v === undefined || v === '') return;
      const rk = rawKey(v);
      if (!raw.has(rk)) raw.set(rk, idx);
      const lk = keyOf(v);
      if (!loose.has(lk)) loose.set(lk, idx);
      const zk = keyOf(v, { ignoreLeadingZeros: true });
      if (!zeros.has(zk)) zeros.set(zk, idx);
      const dk = decimalKey(v);
      if (dk && !dec.has(dk)) dec.set(dk, idx);
      if (lk.length >= 4) {
        const L = lk.length;
        if (!byLen.has(L)) byLen.set(L, []);
        const arr = byLen.get(L);
        if (arr.length < 20000) arr.push([lk, idx]);
      }
    });
    return { values, raw, loose, zeros, dec, byLen };
  }

  // Excel'in gördüğü haliyle anahtar: tür + büyük/küçük harf duyarsız metin
  function rawKey(v) {
    if (typeof v === 'number') return 'n:' + v;
    if (v instanceof Date) return 'd:' + v.getTime();
    return 's:' + String(v).toLocaleUpperCase('tr');
  }

  function decimalKey(v) {
    const s = typeof v === 'number' ? String(v) : String(v).trim();
    if (!/^-?\d+([.,]\d+)?$/.test(s)) return null;
    return s.replace(',', '.').replace(/^(-?)0+(?=\d)/, '$1');
  }

  const REASONS = {
    found: 'Bulundu',
    empty: 'Aranan hücre boş',
    type: 'Biri sayı, biri metin olarak kaydedilmiş',
    space: 'Başında ya da sonunda boşluk var',
    invisible: 'Görünmeyen bir karakter var',
    case: 'Büyük/küçük harf farkı var',
    zeros: 'Baştaki sıfırlar farklı',
    decimal: 'Nokta/virgül farkı var',
    typo: 'Yazımı çok yakın bir değer var',
    missing: 'Bu değer diğer listede hiç yok'
  };

  // Excel DÜŞEYARA mantığıyla: değer bulunur mu, bulunmazsa neden?
  function diagnose(v, index) {
    if (v === null || v === undefined || (typeof v === 'string' && v.trim() === '')) return { reason: 'empty' };
    if (index.raw.has(rawKey(v))) return { reason: 'found', match: index.values[index.raw.get(rawKey(v))] };
    const s = typeof v === 'number' ? numToPlain(v) : String(v);
    const lk = keyOf(v);
    if (index.loose.has(lk)) {
      const m = index.values[index.loose.get(lk)];
      const ms = typeof m === 'number' ? numToPlain(m) : String(m);
      let reason;
      if ((typeof v === 'number') !== (typeof m === 'number') && s.trim() === ms.trim()) reason = 'type';
      else if (HAS_INVISIBLE.test(s) || HAS_INVISIBLE.test(ms)) reason = 'invisible';
      else if (s !== s.trim() || ms !== ms.trim() || /\s{2,}|\u00a0/.test(s + ms)) reason = 'space';
      else reason = 'case';
      return { reason, match: m };
    }
    const zk = keyOf(v, { ignoreLeadingZeros: true });
    if (index.zeros.has(zk)) return { reason: 'zeros', match: index.values[index.zeros.get(zk)] };
    const dk = decimalKey(v);
    if (dk && index.dec.has(dk)) return { reason: 'decimal', match: index.values[index.dec.get(dk)] };
    if (lk.length >= 4) {
      for (const L of [lk.length, lk.length - 1, lk.length + 1]) {
        const arr = index.byLen.get(L);
        if (!arr) continue;
        for (const [k, idx] of arr) if (levenshtein1(lk, k)) return { reason: 'typo', match: index.values[idx] };
      }
    }
    return { reason: 'missing' };
  }

  function lookupReport(lookupValues, targetValues) {
    const index = buildIndex(targetValues);
    const items = lookupValues.map((v, i) => Object.assign({ row: i, value: v }, diagnose(v, index)));
    const counts = {};
    items.forEach(it => { counts[it.reason] = (counts[it.reason] || 0) + 1; });
    return { items, counts };
  }

  /* ---------- birleştirme ---------- */

  // main: { table, key } ; others: [{ table, key, columns: [colIndex] }]
  // opts: { ignoreCase, ignoreLeadingZeros }
  function merge(main, others, opts) {
    opts = Object.assign({ ignoreCase: true, ignoreLeadingZeros: false }, opts || {});
    const mainRows = typedRows(main.table);
    const headers = main.table.headers.slice();
    const profiles = main.table.profiles.slice();
    const lookups = others.map((o) => {
      const rows = typedRows(o.table);
      const map = new Map();
      let dupes = 0;
      rows.forEach((r) => {
        const k = keyOf(r[o.key], opts);
        if (!k) return;
        if (map.has(k)) { dupes++; return; }
        map.set(k, r);
      });
      const used = new Set();
      const keyVals = rows.map(r => r[o.key]);
      return { o, rows, map, dupes, used, index: buildIndex(keyVals) };
    });
    const taken = new Set(headers.map(h => h.toLocaleLowerCase('tr')));
    lookups.forEach(L => {
      L.o.columns.forEach(ci => {
        let h = L.o.table.headers[ci];
        if (taken.has(h.toLocaleLowerCase('tr'))) h = h + ' (' + L.o.table.name + ')';
        taken.add(h.toLocaleLowerCase('tr'));
        headers.push(h);
        profiles.push(L.o.table.profiles[ci]);
      });
    });
    const out = [], status = [], unmatched = [];
    let matchedRows = 0;
    mainRows.forEach((r, ri) => {
      const row = r.slice();
      let all = true;
      const k = keyOf(r[main.key], opts);
      lookups.forEach(L => {
        const hit = k ? L.map.get(k) : null;
        if (hit) { L.used.add(k); L.o.columns.forEach(ci => row.push(hit[ci] === undefined ? null : hit[ci])); }
        else {
          all = false;
          L.o.columns.forEach(() => row.push(null));
          const d = diagnose(r[main.key], L.index);
          unmatched.push({ row: ri + 2, value: r[main.key], file: L.o.table.name, reason: d.reason, match: d.match });
        }
      });
      if (all) matchedRows++;
      status.push(all);
      out.push(row);
    });
    // DÜŞEYARA ayarına göre zaten bulunanlar burada "found" çıkabilir (boşluk temizlendi vb.); onları bulunamadı listesine almıyoruz
    return {
      headers, profiles, rows: out, status, unmatched,
      stats: {
        total: mainRows.length, matched: matchedRows, unmatched: mainRows.length - matchedRows,
        files: lookups.map(L => ({ name: L.o.table.name, dupes: L.dupes, unused: L.map.size - L.used.size }))
      }
    };
  }

  // İki tablo arasında hangi sütunların ortak anahtar olabileceğini tahmin et
  function suggestKeys(a, b) {
    let best = null;
    const sample = (t, i) => t.rows.slice(0, 3000).map(r => keyOf(r[i], { ignoreLeadingZeros: true })).filter(Boolean);
    a.headers.forEach((ha, i) => {
      if (a.profiles[i].kind === 'empty') return;
      const sa = new Set(sample(a, i));
      if (sa.size < 2) return;
      b.headers.forEach((hb, j) => {
        if (b.profiles[j].kind === 'empty') return;
        const sb = sample(b, j);
        if (!sb.length) return;
        let hit = 0;
        const sbSet = new Set(sb);
        sbSet.forEach(v => { if (sa.has(v)) hit++; });
        const overlap = hit / Math.min(sa.size, sbSet.size);
        const uniq = sbSet.size / sb.length;
        const nameBonus = keyOf(ha) === keyOf(hb) ? 0.3 : (CODE_HEADER.test(ha) && CODE_HEADER.test(hb) ? 0.1 : 0);
        const score = overlap + nameBonus + uniq * 0.2;
        if (overlap > 0 && (!best || score > best.score)) best = { a: i, b: j, score, overlap };
      });
    });
    return best;
  }

  /* ---------- özet tablo ---------- */

  const AGG = {
    sum: { label: 'Toplam', fn: vs => vs.reduce((s, v) => s + v, 0), numeric: true },
    count: { label: 'Adet', fn: vs => vs.length, numeric: false },
    avg: { label: 'Ortalama', fn: vs => vs.length ? vs.reduce((s, v) => s + v, 0) / vs.length : null, numeric: true },
    max: { label: 'En büyük', fn: vs => vs.length ? Math.max.apply(null, vs) : null, numeric: true },
    min: { label: 'En küçük', fn: vs => vs.length ? Math.min.apply(null, vs) : null, numeric: true },
    distinct: { label: 'Farklı değer sayısı', fn: vs => new Set(vs.map(v => keyOf(v))).size, numeric: false }
  };

  function groupLabel(v) {
    if (v === null || v === undefined || v === '') return '(boş)';
    if (v instanceof Date) return v.toISOString().slice(0, 10).split('-').reverse().join('.');
    return typeof v === 'number' ? v : String(v).trim();
  }

  function cmp(a, b) {
    if (a === '(boş)') return 1;
    if (b === '(boş)') return -1;
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b), 'tr', { numeric: true });
  }

  // spec: { rows: [i, j?], col: k|null, value: i|null, agg: 'sum'|... , dateGroup: 'day'|'month'|'year' }
  function pivot(t, spec) {
    const data = typedRows(t);
    const agg = AGG[spec.agg || 'sum'];
    const label = (v, ci) => {
      if (v instanceof Date && spec.dateGroup && spec.dateGroup !== 'day') {
        const y = v.getUTCFullYear(), m = v.getUTCMonth() + 1;
        return spec.dateGroup === 'year' ? y : y + '-' + String(m).padStart(2, '0');
      }
      return groupLabel(v);
    };
    const rowKeys = new Map(), colKeys = new Map(), cells = new Map(), rowAll = new Map(), colAll = new Map(), all = [];
    let skipped = 0;
    data.forEach(r => {
      const rk = spec.rows.map(i => label(r[i]));
      const rkey = JSON.stringify(rk);
      const ck = spec.col == null ? null : label(r[spec.col]);
      let val;
      if (spec.agg === 'count') val = 1;
      else if (spec.agg === 'distinct') val = r[spec.value];
      else {
        val = r[spec.value];
        if (typeof val !== 'number') { if (val !== null && val !== undefined && val !== '') skipped++; return; }
      }
      if (spec.agg === 'distinct' && (val === null || val === undefined || val === '')) return;
      rowKeys.set(rkey, rk);
      if (ck !== null) colKeys.set(JSON.stringify(ck), ck);
      const cellKey = rkey + '|' + JSON.stringify(ck);
      if (!cells.has(cellKey)) cells.set(cellKey, []);
      cells.get(cellKey).push(val);
      if (!rowAll.has(rkey)) rowAll.set(rkey, []);
      rowAll.get(rkey).push(val);
      if (ck !== null) { const c = JSON.stringify(ck); if (!colAll.has(c)) colAll.set(c, []); colAll.get(c).push(val); }
      all.push(val);
    });
    const rows = Array.from(rowKeys.entries()).sort((a, b) => {
      for (let i = 0; i < a[1].length; i++) { const c = cmp(a[1][i], b[1][i]); if (c) return c; }
      return 0;
    });
    const cols = Array.from(colKeys.entries()).sort((a, b) => cmp(a[1], b[1]));
    const fn = agg.fn;
    const headers = spec.rows.map(i => t.headers[i]);
    if (cols.length) cols.forEach(c => headers.push(String(c[1])));
    headers.push(cols.length ? 'Genel toplam' : agg.label + (spec.agg === 'count' ? '' : ' · ' + t.headers[spec.value]));
    const body = rows.map(([rkey, rk]) => {
      const line = rk.slice();
      cols.forEach(([ckey]) => { const vs = cells.get(rkey + '|' + ckey); line.push(vs ? fn(vs) : null); });
      line.push(fn(rowAll.get(rkey)));
      return line;
    });
    const total = spec.rows.map((_, i) => (i === 0 ? 'Genel toplam' : ''));
    cols.forEach(([ckey]) => total.push(fn(colAll.get(ckey))));
    total.push(all.length ? fn(all) : null);
    return { headers, rows: body, total, groupCount: spec.rows.length, skipped, aggLabel: agg.label };
  }

  /* ---------- grafik verisi ---------- */

  // spec: { cat: i, value: j|null (null = adet), agg: 'sum'|'count'|'avg', top: 10, sort: 'desc'|'asc'|'none' }
  function chartData(t, spec) {
    const p = pivot(t, { rows: [spec.cat], col: null, value: spec.value, agg: spec.value == null ? 'count' : (spec.agg || 'sum'), dateGroup: spec.dateGroup });
    let items = p.rows.map(r => ({ label: String(r[0]), value: r[r.length - 1] || 0 }));
    const isDate = t.profiles[spec.cat].kind === 'date';
    if (spec.sort === 'desc' && !isDate) items.sort((a, b) => b.value - a.value);
    else if (spec.sort === 'asc' && !isDate) items.sort((a, b) => a.value - b.value);
    const top = spec.top || 12;
    if (items.length > top && !isDate) {
      const rest = items.slice(top - 1);
      items = items.slice(0, top - 1);
      const restVal = spec.agg === 'avg' ? null : rest.reduce((s, x) => s + x.value, 0);
      if (restVal !== null) items.push({ label: 'Diğer (' + rest.length + ')', value: restVal, other: true });
    }
    return { items, aggLabel: p.aggLabel, valueName: spec.value == null ? 'Adet' : t.headers[spec.value] };
  }

  /* ---------- CSV yazma ---------- */

  function formatNumber(n, locale) {
    if (typeof n !== 'number') return n;
    const s = String(n);
    if (locale === 'us') return s;
    return s.replace('.', ',');
  }

  function formatDate(d, locale) {
    const dd = String(d.getUTCDate()).padStart(2, '0'), mm = String(d.getUTCMonth() + 1).padStart(2, '0'), y = d.getUTCFullYear();
    return locale === 'us' ? mm + '/' + dd + '/' + y : dd + '.' + mm + '.' + y;
  }

  function toCSV(headers, rows, locale) {
    const d = locale === 'us' ? ',' : ';';
    const esc = (v) => {
      if (v === null || v === undefined) return '';
      let s = v instanceof Date ? formatDate(v, locale) : typeof v === 'number' ? formatNumber(v, locale) : String(v);
      if (s.includes(d) || s.includes('"') || /[\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    return '\ufeff' + [headers].concat(rows).map(r => r.map(esc).join(d)).join('\r\n') + '\r\n';
  }

  return {
    decodeBytes, detectDelimiter, parseCSV, numberHint, detectLocale, parseNumber,
    detectDateOrder, parseDate, profileColumn, convertCell, buildTable, setColumnKind, typedRows,
    keyOf, buildIndex, diagnose, lookupReport, merge, suggestKeys, pivot, chartData, toCSV,
    formatNumber, formatDate, groupLabel, REASONS, AGG, levenshtein1
  };
});
