# tablokâtibi

Excel ve CSV işlerini formülsüz halletmek için bir web sitesi. Bütün işlemler kullanıcının tarayıcısında yapılır; dosyalar hiçbir sunucuya gitmez.

## İçindekiler

- `dist/`: yayına hazır site. Bu klasörü olduğu gibi yükleyebilirsin.
- `src/core/core.js`: hesap çekirdeği (CSV okuma, TR/US sayı biçimi, baştaki sıfırlar, birleştirme, #YOK nedenleri, özet tablo, grafik verisi).
- `src/app/`: araç ekranı (`app.js`), dosya okuma/yazma (`io.js`), grafik çizimi (`chart.js`).
- `src/content/content.js`: sitedeki bütün metinler (araç sayfaları, rehberler, SSS, gizlilik). Metin değiştirmek için sadece bu dosyayı düzenle.
- `src/styles/site.css`: tasarım.
- `static/`: fontlar, ExcelJS, favicon, paylaşım görseli.
- `build.js`: siteyi `dist/` klasörüne üretir.

## Komutlar

```
npm install          # sadece test ve geliştirme için
node build.js        # dist/ klasörünü üretir
SITE_URL=https://alanadin.com node build.js   # kendi alan adınla üret
node --test test/core.test.js                 # çekirdek testleri
node test/e2e.js                              # tarayıcı testi (Chrome gerekir)
```

## Yayınlama (Netlify, ücretsiz)

1. Alan adını aldıktan sonra `SITE_URL=https://alanadin.com node build.js` ile siteyi yeniden üret. Kanonik adresler, site haritası ve paylaşım bağlantıları bu adresi kullanır.
2. https://app.netlify.com/drop adresine `dist` klasörünü sürükle bırak.
3. Netlify'da Domain management > Add a domain ile alan adını bağla. HTTPS kendiliğinden açılır.
4. `dist/_headers` dosyası güvenlik başlıklarını ekler. Sayfanın hiçbir sunucuya veri gönderememesi (`connect-src 'none'`) gizlilik sözünün teknik güvencesidir; reklam ya da analiz eklerken bu satırı güncellemek gerekir.

## Yayından sonra SEO

1. Google Search Console'a alan adını ekle (DNS kaydıyla doğrulama), `https://alanadin.com/sitemap.xml` adresini gönder.
2. Bing Webmaster Tools'a da aynı site haritasını gönder (Search Console'dan içe aktarılabiliyor).
3. Her hafta bir yeni rehber ekle: `src/content/content.js` içindeki `GUIDES` listesine bir kayıt ekleyip `node build.js` çalıştırman yeterli.
4. Rehber konularını Search Console'daki "Sorgular" raporuna göre seç: insanların siteyi bulduğu ama tıklamadığı aramalar en iyi yeni rehber konularıdır.

## Notlar

- Eski `.xls` biçimi desteklenmiyor; kullanıcıya `.xlsx` olarak kaydetmesi söyleniyor.
- Grafikler PNG/SVG olarak iniyor; Excel'in kendi grafik nesnesi olarak değil.
- Lisanslar: ExcelJS (MIT), Courier Prime ve IBM Plex (SIL Open Font License). Lisans dosyaları `static/` altında.
