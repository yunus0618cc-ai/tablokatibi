/* Tarayıcı testi: node test/e2e.js  (dist klasörünü 8765 portunda sunar) */
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const ExcelJS = require('exceljs');

const DIST = path.join(__dirname, '..', 'dist');
const DL = path.join(__dirname, '..', 'tmp-dl');
const SHOTS = path.join(__dirname, '..', 'shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };

function serve() {
  return http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(DIST, p);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); res.end(fs.readFileSync(path.join(DIST, '404.html'))); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  }).listen(8765);
}

async function fixtures(dir) {
  fs.mkdirSync(dir, { recursive: true });
  // Türkçe Windows kodlamalı, noktalı virgüllü CSV
  const csv = 'Sipariş No;Tarih;Ürün Kodu;Şube;Adet;Tutar\r\n' +
    'S1;03.11.2026;04512 ;İzmir;2;1.199,80\r\nS2;13.11.2026;04518;Ankara;1;199,90\r\nS3;05.12.2026;10077;İzmir;3;897,00\r\nS4;06.12.2026;4512;Muğla;1;599,90\r\nS5;09.12.2026;99999;Ankara;1;50,00\r\n';
  const win = Buffer.from(csv.replace(/ş/g, 'ş'), 'latin1');
  // windows-1254 baytlarını elle üret
  const map = { 'ş': 0xfe, 'Ş': 0xde, 'ı': 0xfd, 'İ': 0xdd, 'ğ': 0xf0, 'Ğ': 0xd0, 'ü': 0xfc, 'Ü': 0xdc, 'ö': 0xf6, 'Ö': 0xd6, 'ç': 0xe7, 'Ç': 0xc7 };
  const bytes = [];
  for (const ch of csv) bytes.push(map[ch] !== undefined ? map[ch] : ch.charCodeAt(0));
  fs.writeFileSync(path.join(dir, 'satislar.csv'), Buffer.from(bytes));
  // xlsx: kodlar sayı ama "00000" biçimli, fiyatlar sayı
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Ürünler');
  ws.addRow(['Kod', 'Ürün', 'Marka', 'Fiyat']);
  [[4512, 'Keten gömlek', 'Lina', 599.9], [4518, 'Pamuk tişört', 'Lina', 199.9], [10077, 'Deri kemer', 'Arda', 299]].forEach(r => ws.addRow(r));
  ws.getColumn(1).numFmt = '00000';
  await wb.xlsx.writeFile(path.join(dir, 'urunler.xlsx'));
  void win;
}

(async () => {
  const server = serve();
  fs.rmSync(DL, { recursive: true, force: true }); fs.mkdirSync(DL, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const FIX = path.join(__dirname, '..', 'tmp-fix');
  await fixtures(FIX);
  const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  const cdp = await page.target().createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });
  await page.setViewport({ width: 1366, height: 900 });
  const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
  const waitDl = async (name) => { for (let i = 0; i < 60; i++) { if (fs.existsSync(path.join(DL, name))) return true; await new Promise(r => setTimeout(r, 200)); } return false; };

  // 1) ana sayfa + gerçek dosyalarla birleştirme
  await page.goto('http://localhost:8765/', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(SHOTS, '1-home.png'), fullPage: true });
  const input = await page.$('[data-tk="input"]');
  await input.uploadFile(path.join(FIX, 'satislar.csv'), path.join(FIX, 'urunler.xlsx'));
  await page.waitForSelector('.file + .file', { timeout: 10000 });
  const notes = await page.$$eval('.file', els => els.map(e => e.innerText));
  ok(notes[0].includes('Türkçe karakter'), 'Windows-1254 CSV tanındı');
  ok(notes[0].includes('Türkiye biçiminde'), 'TR sayı biçimi notu');
  ok(notes[0].includes('baştaki sıfır'), 'baştaki sıfır notu');
  await page.screenshot({ path: path.join(SHOTS, '2-files.png'), fullPage: true });
  const keyVals = await page.$$eval('.link-keys select', s => s.map(x => x.options[x.selectedIndex].text));
  ok(keyVals[0] === 'Ürün Kodu' && keyVals[1] === 'Kod', 'ortak sütun tahmini: ' + keyVals.join(' = '));
  await page.click('.opts .btn.primary');
  await page.waitForSelector('.result h3');
  let h3 = await page.$eval('.result h3', e => e.textContent);
  ok(/2 satır boş/.test(h3), 'birleştirme sonucu (4512 ve 99999 boş kalmalı): ' + h3);
  const firstRow = await page.$$eval('.result table.data tbody tr:first-child td', t => t.map(x => x.textContent));
  ok(firstRow[2] === '04512' && firstRow[6] === 'Keten gömlek', 'boşluklu kod, 00000 biçimli Excel koduyla eşleşti: ' + firstRow.join(' | '));
  let r4 = await page.$$eval('.result table.data tbody tr:nth-child(4) td', t => t.map(x => x.textContent));
  ok(r4[6] === '', '4512 varsayılan olarak 04512 ile eşleşmiyor');
  await page.evaluate(() => [...document.querySelectorAll('.reasons .link')].find(b => b.textContent.includes('eşleştir')).click());
  await page.waitForFunction(() => /1 satır boş/.test(document.querySelector('.result h3').textContent));
  r4 = await page.$$eval('.result table.data tbody tr:nth-child(4) td', t => t.map(x => x.textContent));
  ok(r4[6] === 'Keten gömlek', '"Şimdi eşleştir" ile 4512 de eşleşti');
  await page.screenshot({ path: path.join(SHOTS, '3-merge.png'), fullPage: true });
  await page.$$eval('.result .btn', bs => bs.find(b => b.textContent.includes('Excel'))).then(() => 0);
  await page.evaluate(() => [...document.querySelectorAll('.result .btn')].find(b => b.textContent.includes('Excel')).click());
  ok(await waitDl('birlesik_satislar.xlsx'), 'birleşik Excel indirildi');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path.join(DL, 'birlesik_satislar.xlsx'));
  const ws = wb.getWorksheet('Birleşik');
  ok(ws.getCell('C2').value === '04512', 'Excel çıktısında kod metin ve sıfırlı: ' + JSON.stringify(ws.getCell('C2').value));
  ok(ws.getCell('F2').value === 1199.8, 'Excel çıktısında tutar sayı: ' + ws.getCell('F2').value);
  ok(ws.getCell('B2').value instanceof Date, 'tarih gerçek tarih');
  ok(!!wb.getWorksheet('Eşleşmeyenler'), 'Eşleşmeyenler sayfası var');

  // 2) #YOK çözücü (aynı dosyalarla)
  await page.click('[data-tool="yok"]');
  await page.waitForSelector('.opts .btn.primary');
  await page.click('.opts .btn.primary');
  await page.waitForSelector('.result h3');
  h3 = await page.$eval('.result h3', e => e.textContent);
  const reasons = await page.$eval('.result .reasons', e => e.innerText);
  ok(/bulunamıyor/.test(h3), '#YOK: ' + h3);
  ok(/biri sayı, biri metin/i.test(reasons) && /boşluk/i.test(reasons) && /hiç yok/.test(reasons), '#YOK nedenleri: ' + reasons.replace(/\n/g, ' / '));
  await page.screenshot({ path: path.join(SHOTS, '4-yok.png'), fullPage: true });

  // 3) özet tablo
  await page.click('[data-tool="pivot"]');
  await page.waitForSelector('.opts .btn.primary');
  await page.click('.opts .btn.primary');
  await page.waitForSelector('.result table.data');
  const piv = await page.$$eval('.result table.data tbody tr', t => t.map(r => r.innerText.replace(/\t/g, ' | ')));
  ok(piv.length >= 2, 'özet tablo: ' + piv.join(' // '));
  await page.screenshot({ path: path.join(SHOTS, '5-pivot.png'), fullPage: true });

  // 4) grafik
  await page.click('[data-tool="chart"]');
  await page.waitForSelector('.result figure svg');
  ok(true, 'grafik çizildi');
  await page.evaluate(() => [...document.querySelectorAll('.seg button')].find(b => b.textContent === 'Pasta').click());
  await page.waitForSelector('.result figure svg path');
  await page.screenshot({ path: path.join(SHOTS, '6-chart.png'), fullPage: true });
  await page.evaluate(() => [...document.querySelectorAll('.result .btn')].find(b => b.textContent.includes('PNG')).click());
  ok(await waitDl('grafik_satislar.png'), 'grafik PNG indirildi');

  // 5) CSV düzelt
  await page.click('[data-tool="csv"]');
  await page.waitForSelector('.kinds');
  const kinds = await page.$$eval('.kinds tbody tr', t => t.map(r => r.children[0].textContent + '=' + (r.querySelector('select') ? r.querySelector('select').value : '-')));
  ok(kinds.join(',') === 'Sipariş No=text,Tarih=date,Ürün Kodu=code,Şube=text,Adet=number,Tutar=number', 'sütun türleri: ' + kinds.join(','));
  const fmtSel = await page.$$('.opts > label.field select'); await fmtSel[fmtSel.length - 1].select('csv-us');
  await page.click('.opts .btn.primary');
  await page.waitForSelector('.result .btn.primary');
  await page.click('.result .btn.primary');
  ok(await waitDl('satislar_duzeltilmis.csv'), 'düzeltilmiş CSV indirildi');
  const outCsv = fs.readFileSync(path.join(DL, 'satislar_duzeltilmis.csv'), 'utf8');
  ok(outCsv.includes('S1,11/03/2026,04512,İzmir,2,1199.8'), 'ABD CSV çıktısı: ' + outCsv.split('\r\n')[1]);
  await page.screenshot({ path: path.join(SHOTS, '7-csv.png'), fullPage: true });

  // 6) diğer sayfalar açılıyor mu, linkler çalışıyor mu
  for (const u of ['/rehber/', '/rehber/duseyara-yok-hatasi/', '/gizlilik/', '/grafik/', '/yok-hatasi/', '/olmayan-sayfa/']) {
    const resp = await page.goto('http://localhost:8765' + u, { waitUntil: 'networkidle0' });
    const t = await page.title();
    ok(u === '/olmayan-sayfa/' ? resp.status() === 404 : resp.status() === 200, u + ' -> ' + resp.status() + ' ' + t);
  }
  await page.goto('http://localhost:8765/rehber/duseyara-yok-hatasi/', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(SHOTS, '8-guide.png'), fullPage: true });
  // tüm iç linkleri dolaş
  const links = new Set();
  for (const u of ['/', '/rehber/', '/rehber/duseyara-yok-hatasi/', '/gizlilik/']) {
    await page.goto('http://localhost:8765' + u, { waitUntil: 'domcontentloaded' });
    (await page.$$eval('a[href]', as => as.map(a => a.href))).forEach(h => { if (h.startsWith('http://localhost:8765')) links.add(h.split('#')[0]); });
  }
  let broken = [];
  for (const l of links) { const r = await page.goto(l, { waitUntil: 'domcontentloaded' }); if (r.status() !== 200) broken.push(l); }
  ok(!broken.length, 'iç linkler (' + links.size + '): ' + (broken.join(', ') || 'hepsi açılıyor'));

  // 7) dar ekran
  await page.setViewport({ width: 390, height: 844 });
  await page.goto('http://localhost:8765/', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(SHOTS, '9-mobile.png'), fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  ok(!overflow, 'dar ekranda yatay taşma yok');

  const real = errors.filter(e => !/favicon|404 \(Not Found\)|Failed to load resource/.test(e));
  ok(!real.length, 'konsol hataları: ' + (real.join(' || ') || 'yok'));
  await browser.close();
  server.close();
})().catch(e => { console.error(e); process.exit(1); });
