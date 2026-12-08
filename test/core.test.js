const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core/core.js');

test('ayırıcı tespiti', () => {
  assert.equal(C.detectDelimiter('a;b;c\n1;2;3\n4;5;6'), ';');
  assert.equal(C.detectDelimiter('a,b,c\n1,2,3'), ',');
  assert.equal(C.detectDelimiter('ad;tutar\n"Ali, Veli";1.234,56\nAyşe;12,5'), ';');
  assert.equal(C.detectDelimiter('a\tb\n1\t2'), '\t');
});

test('CSV tırnak ve satır sonu', () => {
  const r = C.parseCSV('ad;not\n"Ali ""Usta""";"iki\nsatır"\r\nVeli;x\n\n', ';');
  assert.deepEqual(r.rows, [['ad', 'not'], ['Ali "Usta"', 'iki\nsatır'], ['Veli', 'x']]);
});

test('kodlama: UTF-8 ve Windows-1254', () => {
  const utf = new TextEncoder().encode('şeker;ığdır');
  assert.equal(C.decodeBytes(utf).text, 'şeker;ığdır');
  const win = Uint8Array.from([0xfe, 0x65, 0x6b, 0x65, 0x72]); // "şeker" 1254'te
  const d = C.decodeBytes(win);
  assert.equal(d.encoding, 'windows-1254');
  assert.equal(d.text, 'şeker');
  const bom = Uint8Array.from([0xef, 0xbb, 0xbf, 0x61]);
  assert.equal(C.decodeBytes(bom).text, 'a');
});

test('TR/US sayı biçimi', () => {
  assert.equal(C.detectLocale(['1.234,56', '12,5', '7']), 'tr');
  assert.equal(C.detectLocale(['1,234.56', '12.5']), 'us');
  assert.equal(C.detectLocale(['1.234', '2.500']), 'tr');
  assert.equal(C.parseNumber('1.234,56', 'tr'), 1234.56);
  assert.equal(C.parseNumber('1,234.56', 'us'), 1234.56);
  assert.equal(C.parseNumber('12,5', 'tr'), 12.5);
  assert.equal(C.parseNumber('₺ 1.250,00', 'tr'), 1250);
  assert.equal(C.parseNumber('1.250,00 TL', 'tr'), 1250);
  assert.equal(C.parseNumber('%18', 'tr'), null);
  assert.equal(C.parseNumber('18%', 'tr'), 0.18);
  assert.equal(C.parseNumber('(150,5)', 'tr'), -150.5);
  assert.equal(C.parseNumber('12.5', 'tr'), null);
  assert.equal(C.parseNumber('abc', 'tr'), null);
});

test('sütun türleri: baştaki sıfırlar kod olarak kalır', () => {
  const t = C.buildTable('x', [
    ['ürün_kodu', 'tutar', 'tarih', 'ad', 'musteri_no'],
    ['04512', '1.234,56', '13.11.2026', 'Gömlek', '1001'],
    ['10077', '12,5', '01.12.2026', 'Kemer', '1002']
  ]);
  assert.equal(t.locale, 'tr');
  assert.deepEqual(t.profiles.map(p => p.kind), ['code', 'number', 'date', 'text', 'code']);
  const rows = C.typedRows(t);
  assert.equal(rows[0][0], '04512');
  assert.equal(rows[0][1], 1234.56);
  assert.equal(rows[0][2].toISOString().slice(0, 10), '2026-11-13');
});

test('tarih sırası', () => {
  assert.equal(C.detectDateOrder(['13/02/2026', '01/03/2026']), 'dmy');
  assert.equal(C.detectDateOrder(['02/13/2026', '03/01/2026']), 'mdy');
  assert.equal(C.detectDateOrder(['2026-02-13']), 'ymd');
  assert.equal(C.detectDateOrder(['01/02/2026'], 'us'), 'mdy');
  assert.equal(C.parseDate('31.02.2026', 'dmy'), null);
});

test('#YOK nedenleri', () => {
  const target = ['04512', 'ABC-1', 4518, 'Kemer', '12,5', 'Pantolon'];
  const r = C.lookupReport(['04512 ', 'abc-1', '4518', '4512', 12.5, 'Pantalon', 'XYZ', '', '\u200b04512', 'Kemer'], target);
  assert.deepEqual(r.items.map(i => i.reason), ['space', 'found', 'type', 'zeros', 'decimal', 'typo', 'missing', 'empty', 'invisible', 'found']);
});

test('birleştirme: boşluk, tür ve baştaki sıfır', () => {
  const sales = C.buildTable('satislar', [['kod', 'adet'], ['04512 ', '3'], ['4518', '2'], ['999', '1'], ['4512', '5']]);
  const prods = C.buildTable('urunler', [['ürün kodu', 'ad', 'fiyat'], ['04512', 'Gömlek', '599,90'], [4518, 'Tişört', '199'], ['04512', 'Kopya', '1']]);
  const m = C.merge({ table: sales, key: 0 }, [{ table: prods, key: 0, columns: [1, 2] }]);
  assert.deepEqual(m.headers, ['kod', 'adet', 'ad', 'fiyat']);
  assert.equal(m.rows[0][2], 'Gömlek');
  assert.equal(m.rows[0][3], 599.9);
  assert.equal(m.rows[1][2], 'Tişört');
  assert.equal(m.rows[2][2], null);
  assert.equal(m.stats.matched, 2);
  assert.equal(m.stats.files[0].dupes, 1);
  const reasons = m.unmatched.map(u => u.reason);
  assert.deepEqual(reasons, ['missing', 'zeros']);
  const m2 = C.merge({ table: sales, key: 0 }, [{ table: prods, key: 0, columns: [1] }], { ignoreLeadingZeros: true });
  assert.equal(m2.stats.matched, 3);
});

test('anahtar önerisi', () => {
  const a = C.buildTable('a', [['Sipariş', 'Ürün Kodu'], ['S1', 'A1'], ['S2', 'A2'], ['S3', 'A3']]);
  const b = C.buildTable('b', [['Kod', 'Ad'], ['A1', 'x'], ['A2', 'y'], ['A9', 'z']]);
  const s = C.suggestKeys(a, b);
  assert.equal(s.a, 1);
  assert.equal(s.b, 0);
});

test('özet tablo', () => {
  const t = C.buildTable('s', [['marka', 'ay', 'tutar'], ['Lina', 'Kasım', '10,5'], ['Arda', 'Kasım', '4'], ['Lina', 'Aralık', '1.000'], ['Lina', 'Kasım', '2']]);
  const p = C.pivot(t, { rows: [0], col: null, value: 2, agg: 'sum' });
  assert.deepEqual(p.rows, [['Arda', 4], ['Lina', 1012.5]]);
  assert.equal(p.total[1], 1016.5);
  const x = C.pivot(t, { rows: [0], col: 1, value: 2, agg: 'sum' });
  assert.deepEqual(x.headers, ['marka', 'Aralık', 'Kasım', 'Genel toplam']);
  assert.deepEqual(x.rows[1], ['Lina', 1000, 12.5, 1012.5]);
  const c = C.pivot(t, { rows: [0], col: null, value: null, agg: 'count' });
  assert.deepEqual(c.rows, [['Arda', 1], ['Lina', 3]]);
});

test('grafik verisi: ilk N ve diğer', () => {
  const rows = [['k', 'v']];
  for (let i = 0; i < 20; i++) rows.push(['K' + i, String(i)]);
  const t = C.buildTable('g', rows);
  const d = C.chartData(t, { cat: 0, value: 1, agg: 'sum', top: 5, sort: 'desc' });
  assert.equal(d.items.length, 5);
  assert.equal(d.items[0].label, 'K19');
  assert.ok(d.items[4].other);
});

test('CSV yazma: TR ve US', () => {
  const tr = C.toCSV(['a', 'b'], [['04512', 1234.5], ['x;y', null]], 'tr');
  assert.equal(tr, '\ufeffa;b\r\n04512;1234,5\r\n"x;y";\r\n');
  const us = C.toCSV(['a'], [[1.5]], 'us');
  assert.equal(us, '\ufeffa\r\n1.5\r\n');
});
