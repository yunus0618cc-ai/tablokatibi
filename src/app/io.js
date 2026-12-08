/* Dosya okuma ve yazma. Her şey tarayıcıda olur; hiçbir şey sunucuya gitmez. */
(function () {
  'use strict';
  const C = window.TKCore;
  let excelPromise = null;

  function base() {
    const s = document.querySelector('script[data-tk-base]');
    return s ? s.getAttribute('data-tk-base') : './';
  }

  // ExcelJS'i yalnızca gerektiğinde yükle (sayfa hızlı açılsın)
  function loadExcel() {
    if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
    if (excelPromise) return excelPromise;
    excelPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = base() + 'vendor/exceljs.min.js';
      s.onload = () => resolve(window.ExcelJS);
      s.onerror = () => { excelPromise = null; reject(new Error('Excel okuyucu yüklenemedi')); };
      document.head.appendChild(s);
    });
    return excelPromise;
  }

  function extOf(name) { return (name.split('.').pop() || '').toLowerCase(); }

  function cellValue(cell) {
    let v = cell.value;
    if (v === null || v === undefined) return null;
    if (typeof v === 'object' && !(v instanceof Date)) {
      if (v.richText) v = v.richText.map(t => t.text).join('');
      else if ('result' in v || 'formula' in v || 'sharedFormula' in v) v = v.result === undefined ? null : v.result;
      else if (v.text !== undefined) v = typeof v.text === 'object' && v.text.richText ? v.text.richText.map(t => t.text).join('') : v.text;
      else if (v.error) v = v.error;
      else v = String(v);
      if (v && typeof v === 'object' && v.error) v = v.error;
    }
    // "00000" gibi biçimli sayılar: baştaki sıfırları geri koy
    if (typeof v === 'number' && Number.isInteger(v) && cell.numFmt && /^0+$/.test(cell.numFmt) && String(v).length < cell.numFmt.length) {
      return String(v).padStart(cell.numFmt.length, '0');
    }
    if (typeof v === 'boolean') return v ? 'DOĞRU' : 'YANLIŞ';
    return v;
  }

  async function readXlsx(file) {
    const ExcelJS = await loadExcel();
    const wb = new ExcelJS.Workbook();
    const buf = await file.arrayBuffer();
    await wb.xlsx.load(buf);
    const sheets = [];
    wb.eachSheet((ws) => {
      if (ws.state && ws.state !== 'visible') return;
      const rows = [];
      ws.eachRow({ includeEmpty: false }, (row) => {
        const arr = [];
        const n = row.cellCount;
        for (let c = 1; c <= n; c++) arr.push(cellValue(row.getCell(c)));
        if (arr.some(v => v !== null && v !== '')) rows.push(arr);
      });
      // birleştirilmiş başlık satırı gibi boş sol sütunları koru, sadece tamamen boş sayfaları atla
      if (rows.length) sheets.push({ name: ws.name, rows });
    });
    return { name: file.name, kind: 'xlsx', sheets, notes: [] };
  }

  async function readCsv(file) {
    const buf = await file.arrayBuffer();
    const dec = C.decodeBytes(buf);
    const parsed = C.parseCSV(dec.text);
    const notes = [];
    if (dec.encoding === 'windows-1254') notes.push({ ok: true, text: 'Türkçe karakterleri düzelterek okuduk' });
    return { name: file.name, kind: 'csv', sheets: [{ name: 'Sayfa1', rows: parsed.rows }], notes, delimiter: parsed.delimiter };
  }

  async function readFile(file) {
    const ext = extOf(file.name);
    if (ext === 'csv' || ext === 'txt' || ext === 'tsv') return readCsv(file);
    if (ext === 'xlsx' || ext === 'xlsm') return readXlsx(file);
    if (ext === 'xls') throw new Error('Eski .xls biçimini henüz açamıyoruz. Dosyayı Excel\'de açıp "Farklı kaydet > Excel Çalışma Kitabı (.xlsx)" ile kaydedersen hemen çalışır.');
    throw new Error('Bu dosya türünü tanımadık. .xlsx ya da .csv dosyası bırakabilirsin.');
  }

  /* ---------- yazma ---------- */

  function safeSheetName(n, used) {
    let s = String(n || 'Sayfa').replace(/[\[\]:*?/\\]/g, ' ').slice(0, 31).trim() || 'Sayfa';
    let k = 2, b = s;
    while (used.has(s.toLocaleLowerCase('tr'))) s = (b.slice(0, 27) + ' ' + k++);
    used.add(s.toLocaleLowerCase('tr'));
    return s;
  }

  function colFormat(kind, values) {
    if (kind === 'code') return '@';
    if (kind === 'date') return 'dd.mm.yyyy';
    if (kind === 'number' || kind === 'pnumber') {
      const dec = values.some(v => typeof v === 'number' && !Number.isInteger(v));
      return dec ? '#,##0.00' : '#,##0';
    }
    return null;
  }

  // sheets: [{ name, headers, rows, kinds?: [...], marks?: [null|'bad'|'warn'], totalRow?: [...] }]
  async function writeXlsx(sheets) {
    const ExcelJS = await loadExcel();
    const wb = new ExcelJS.Workbook();
    wb.creator = 'tablokâtibi';
    const used = new Set();
    for (const s of sheets) {
      const ws = wb.addWorksheet(safeSheetName(s.name, used), { views: [{ state: 'frozen', ySplit: 1 }] });
      const kinds = s.kinds || s.headers.map(() => null);
      ws.columns = s.headers.map((h, i) => {
        const vals = s.rows.map(r => r[i]);
        const fmt = colFormat(kinds[i], vals);
        let w = String(h).length;
        for (let r = 0; r < Math.min(vals.length, 500); r++) {
          const v = vals[r];
          const len = v == null ? 0 : v instanceof Date ? 10 : String(v).length;
          if (len > w) w = len;
        }
        const col = { header: String(h), key: 'c' + i, width: Math.min(60, Math.max(8, w + 2)) };
        if (fmt) col.style = { numFmt: fmt };
        return col;
      });
      s.rows.forEach((r, ri) => {
        const row = ws.addRow(r.map(v => (v === undefined ? null : v)));
        const mark = s.marks && s.marks[ri];
        if (mark) {
          row.eachCell({ includeEmpty: true }, c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: mark === 'bad' ? 'FFFBE3DE' : 'FFFBF1CF' } }; });
        }
      });
      if (s.totalRow) {
        const tr = ws.addRow(s.totalRow);
        tr.font = { bold: true };
        tr.eachCell(c => { c.border = { top: { style: 'thin' } }; });
      }
      const head = ws.getRow(1);
      head.font = { bold: true };
      head.eachCell(c => {
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFE8D6' } };
        c.border = { bottom: { style: 'thin', color: { argb: 'FF22281F' } } };
        c.numFmt = '@';
      });
      if (s.rows.length && s.headers.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: s.headers.length } };
    }
    const buf = await wb.xlsx.writeBuffer();
    return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function baseName(name) { return name.replace(/\.[^.]+$/, ''); }

  window.TKIO = { readFile, writeXlsx, download, baseName, loadExcel };
})();
