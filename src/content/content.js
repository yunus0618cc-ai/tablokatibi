/* Sitenin bütün metinleri. Dil: sade, samimi, "sen" diye konuşan. */

const SITE = {
  name: 'tablokâtibi',
  url: process.env.SITE_URL || 'https://tablokatibi.com',
  description: 'Excel ve CSV dosyalarını formülsüz birleştir, bozuk CSV\'yi düzelt, #YOK hatasının nedenini bul. Dosyaların bilgisayarından çıkmaz.'
};

const TOOLS = [
  { id: 'merge', slug: 'dosya-birlestir', label: 'Dosya birleştir', hint: 'DÜŞEYARA' },
  { id: 'csv', slug: 'csv-duzelt', label: 'CSV düzelt', hint: 'virgül / nokta' },
  { id: 'yok', slug: 'yok-hatasi', label: '#YOK çözücü', hint: '#N/A' },
  { id: 'pivot', slug: 'ozet-tablo', label: 'Özet tablo', hint: 'pivot' },
  { id: 'chart', slug: 'grafik', label: 'Grafik', hint: 'çubuk, pasta' }
];

const HOW = [
  { t: '1. Dosyanı bırak', d: 'Excel ya da CSV, kaç dosya olursa. Hiçbir yere yüklenmez, bu sayfada açılır.' },
  { t: '2. Biz kontrol ederiz', d: 'Virgül mü nokta mı, baştaki sıfırlar, gizli boşluklar. Sen uğraşma diye önce biz bakarız.' },
  { t: '3. Seç ve indir', d: 'Birleştir, özetle ya da grafiğe dök. Hazır Excel dosyasını indir, işine bak.' }
];

const GENERAL_FAQ = [
  { q: 'Dosyalarım bir yere yükleniyor mu?', a: 'Hayır. Dosyan senin tarayıcında açılıyor ve orada işleniyor. Sunucumuza hiçbir şey gelmiyor, sayfayı kapattığında da hiçbir iz kalmıyor. İstersen internetini kapatıp da kullanabilirsin.' },
  { q: 'Ücretli mi?', a: 'Şu an bütün araçlar ücretsiz ve sınırsız. İleride de ücretsiz kullanım devam edecek. Her hafta aynı raporu hazırlayanlar için adımları kaydetme gibi ekstralar ayrı bir planda olacak.' },
  { q: 'Hangi dosyaları açabiliyorsunuz?', a: '.xlsx ve .csv dosyalarını. Çok eski .xls dosyan varsa Excel\'de açıp "Farklı kaydet" ile .xlsx olarak kaydetmen yeterli.' },
  { q: 'Excel\'im İngilizce, bir şey değişir mi?', a: 'Değişmez. İndirdiğin dosya Türkçe Excel\'de de İngilizce Excel\'de de aynı açılır. Sayılar sayı olarak kaydedildiği için hangi dilde açarsan aç doğru görünür.' },
  { q: 'Formül bilmem gerekiyor mu?', a: 'Hayır. Bütün iş seçimlerle oluyor. DÜŞEYARA, ÇAPRAZARA ya da pivot tablo kurmayı bilmesen de olur.' }
];

const TOOL_PAGES = {
  merge: {
    path: 'dosya-birlestir/', title: 'Excel dosyalarını formülsüz birleştir', seoTitle: 'Excel dosyalarını birleştir, DÜŞEYARA yazmadan | tablokâtibi',
    h1: 'İki Excel dosyasını formülsüz birleştir',
    lead: 'Satış listesine ürün adlarını mı getireceksin? İki dosyayı bırak, ortak sütunu seç, gerisini biz yaparız. Eşleşmeyen satırları da nedeniyle birlikte söyleriz.',
    meta: 'İki ya da daha fazla Excel/CSV dosyasını ortak bir koda göre birleştir. Baştaki sıfırlar, boşluklar ve sayı/metin karışıklığı kendiliğinden düzelir. Dosyaların bilgisayarından çıkmaz.',
    does: ['Kodların sonundaki gizli boşlukları temizler', 'Biri sayı biri metin olan kodları yine de eşleştirir', '04512 gibi kodların baştaki sıfırını silmez', 'Eşleşmeyen her satırın nedenini yazar'],
    faq: [
      { q: 'Kaç dosyayı birleştirebilirim?', a: 'İstediğin kadar. Bir ana dosya seçiyorsun, diğer her dosya için hangi sütunla eşleşeceğini ve hangi sütunların geleceğini söylüyorsun.' },
      { q: 'Aynı kod listede iki kez geçiyorsa ne oluyor?', a: 'İlk bulduğumuzu alıyoruz ve sana kaç kodun tekrar ettiğini söylüyoruz. Böylece kaynak dosyada bir sorun varsa haberin oluyor.' }
    ],
    guides: ['iki-dosyayi-birlestirme', 'duseyara-yok-hatasi', 'bastaki-sifirlar']
  },
  csv: {
    path: 'csv-duzelt/', title: 'CSV dosyasını düzgün Excel\'e çevir', seoTitle: 'CSV virgül nokta sorunu: CSV\'yi bozulmadan Excel\'e çevir | tablokâtibi',
    h1: 'CSV dosyan Excel\'de bozuk mu açılıyor?',
    lead: 'Her şey tek sütuna mı doldu, sayılar tarihe mi döndü, Türkçe harfler mi bozuldu? CSV\'yi bırak, düzgün bir Excel dosyası olarak geri al.',
    meta: 'CSV dosyasını Excel\'de bozulmadan aç. Virgül/nokta ve Türkiye/ABD sayı biçimi kendiliğinden algılanır, baştaki sıfırlar ve Türkçe karakterler korunur.',
    does: ['Sütunları doğru ayırır', '1.234,56 ile 1,234.56 karışmaz', 'Baştaki sıfırları ve uzun kodları korur', 'Bozuk Türkçe karakterleri düzeltir'],
    faq: [
      { q: 'Neden CSV açınca her şey tek sütunda görünüyor?', a: 'Dosya noktalı virgülle ayrılmış ama Excel\'in virgül beklediği durumlarda (ya da tersi) böyle oluyor. Biz ayırıcıyı kendimiz bulduğumuz için bu sorun olmuyor.' },
      { q: 'Çıktıyı yine CSV olarak alabilir miyim?', a: 'Alabilirsin. Türkçe Excel\'de düzgün açılan ya da İngilizce Excel\'de düzgün açılan CSV seçeneklerinden birini seçmen yeterli.' }
    ],
    guides: ['csv-virgul-nokta', 'bastaki-sifirlar', 'sayi-metin-olarak-kaydedilmis']
  },
  yok: {
    path: 'yok-hatasi/', title: '#YOK hatasının nedenini bul', seoTitle: 'DÜŞEYARA #YOK hatası neden çıkar? Nedenini tek tıkla bul | tablokâtibi',
    h1: 'DÜŞEYARA neden #YOK veriyor?',
    lead: 'Değer listede var gibi görünüyor ama formül bulamıyor. Aradığın değerleri ve listeyi ver, her biri için nedenini tek tek söyleyelim.',
    meta: 'DÜŞEYARA ve ÇAPRAZARA #YOK (#N/A) hatasının nedenini bul: gizli boşluk, sayı/metin farkı, baştaki sıfırlar, yazım farkı. Dosya yükle ya da değerleri yapıştır.',
    does: ['Gizli boşlukları ve görünmeyen karakterleri gösterir', 'Sayı olarak ve metin olarak kaydedilmiş değerleri ayırt eder', 'Baştaki sıfır ve nokta/virgül farklarını yakalar', 'Yazımı çok yakın olan değeri bulur'],
    faq: [
      { q: 'Hepsi bulundu diyor ama formül hâlâ #YOK veriyor.', a: 'O zaman sorun formülün kendisinde. Genelde aralık yanlış seçilmiştir ya da formülün son kutusuna YANLIŞ (0) yazılmamıştır. Aranan sütunun, seçtiğin aralığın en solunda olduğundan da emin ol.' },
      { q: 'Dosyam yok, sadece birkaç değer var.', a: 'Sorun değil. "Yapıştırarak dene" deyip değerleri iki kutuya yapıştırabilirsin.' }
    ],
    guides: ['duseyara-yok-hatasi', 'sayi-metin-olarak-kaydedilmis', 'bastaki-sifirlar']
  },
  pivot: {
    path: 'ozet-tablo/', title: 'Özet tabloyu birkaç seçimle hazırla', seoTitle: 'Pivot tablo yapmadan özet tablo hazırla | tablokâtibi',
    h1: 'Özet tabloyu birkaç seçimle hazırla',
    lead: 'Markaya göre toplam satış, aylara göre adet, şubeye göre ortalama. Neye göre gruplayacağını ve neyi hesaplayacağını seç, tablo hazır.',
    meta: 'Excel pivot tablo kurmadan özet tablo hazırla: grupla, topla, say, ortalama al. Tarihleri ay ay ya da yıl yıl grupla, sonucu Excel olarak indir.',
    does: ['Toplam, adet, ortalama, en büyük, en küçük', 'İki seviyeli gruplama', 'İstersen sütunlara da açar', 'Tarihleri ay ay ya da yıl yıl toplar'],
    faq: [
      { q: 'Excel\'deki pivot tablodan farkı ne?', a: 'Sonuç aynı, yolu kısa. Alan sürüklemekle uğraşmıyorsun, iki üç seçim yapıyorsun. Çıkan tabloyu Excel dosyası olarak indiriyorsun.' },
      { q: 'Sayılarım metin olarak görünüyor, toplamıyor.', a: 'Biz sayı sütunlarını kendimiz tanıyoruz. Yine de tanımadığımız bir sütun olursa "CSV düzelt" sekmesinden türünü Sayı yapabilirsin.' }
    ],
    guides: ['ozet-tablo-nasil-yapilir', 'sayi-metin-olarak-kaydedilmis', 'csv-virgul-nokta']
  },
  chart: {
    path: 'grafik/', title: 'Verinden hızlıca grafik çıkar', seoTitle: 'Excel verisinden hızlı grafik oluştur | tablokâtibi',
    h1: 'Verinden düzgün bir grafik çıkar',
    lead: 'Sütun mu, çizgi mi, pasta mı? Neyi göstereceğini seç, grafik anında çizilsin. Resim olarak indirip sunumuna ya da mailine koy.',
    meta: 'Excel ya da CSV verinden birkaç seçimle sütun, çubuk, çizgi ve pasta grafik oluştur. PNG ya da SVG olarak indir. Dosyaların bilgisayarından çıkmaz.',
    does: ['Aynı kalemleri kendiliğinden toplar', 'En büyük kalemleri öne alır, kalanı "Diğer" yapar', 'Tarihleri sırayla gösterir', 'PNG, SVG ya da Excel verisi olarak indirilir'],
    faq: [
      { q: 'Grafiği Excel\'in içine koyabilir miyim?', a: 'PNG olarak indirip Excel\'e, PowerPoint\'e ya da maile resim olarak ekleyebilirsin. Grafiğin verisini de ayrıca Excel olarak indirebilirsin.' }
    ],
    guides: ['ozet-tablo-nasil-yapilir', 'iki-dosyayi-birlestirme', 'csv-virgul-nokta']
  }
};

const GUIDES = [
  {
    slug: 'duseyara-yok-hatasi', tag: 'DÜŞEYARA', tool: 'yok',
    title: 'DÜŞEYARA neden #YOK hatası verir?',
    desc: 'Değer listede duruyor ama formül bulamıyor. En sık beş neden ve çözümü.',
    meta: 'DÜŞEYARA #YOK (#N/A) hatasının en sık nedenleri: gizli boşluklar, sayı olarak kaydedilmiş metin, baştaki sıfırlar, yanlış aralık. Her birinin kolay çözümü.',
    body: `
<p>Gözünle bakıyorsun, kod iki listede de var. Ama DÜŞEYARA inatla #YOK diyor. Bu hatayı alan herkes aynı şeyi yaşıyor ve çoğu zaman sorun formülde değil, verinin kendisinde.</p>
<p>Excel bir değeri ararken onu harfi harfine karşılaştırır. Sana aynı görünen iki hücre, Excel için bambaşka olabilir. En sık karşılaştığımız nedenler şunlar:</p>
<h2>1. Sonda ya da başta gizli bir boşluk var</h2>
<p>Başka bir sistemden alınan listelerde çok olur. <code>04512</code> ile <code>04512 </code> sana aynı görünür, Excel'e göre değildir. Hücreye tıklayıp imleci sona götürdüğünde bir boşluk görüyorsan sebep budur.</p>
<p><b>Çözüm:</b> Excel'de KIRP fonksiyonuyla boşlukları temizleyebilirsin. Daha kolayı, iki dosyayı birleştirme aracımıza atmak. Boşlukları biz temizliyoruz.</p>
<h2>2. Biri sayı, biri metin</h2>
<p>Bir listede kod sayı olarak, ötekinde metin olarak kaydedilmiş olabilir. Hücrenin köşesindeki küçük yeşil üçgen genelde bunun işaretidir. Excel sayı olan 4512 ile metin olan "4512"yi eşit saymaz.</p>
<h2>3. Baştaki sıfırlar silinmiş</h2>
<p>Bir dosyada <code>04512</code>, ötekinde <code>4512</code> yazıyorsa Excel bunları farklı görür. Çoğu zaman bir CSV'yi açarken Excel sıfırları kendisi siler. Bunu <a href="../bastaki-sifirlar/">baştaki sıfırlar rehberinde</a> anlattık.</p>
<h2>4. Görünmeyen karakterler</h2>
<p>Web sitelerinden ya da bazı programlardan kopyalanan verilerde gözle görülmeyen karakterler olabilir. Hücre boş gibi değil, ama bir şey fazla. Bunu elle bulmak neredeyse imkansız.</p>
<h2>5. Formülün kendisi</h2>
<p>Veride sorun yoksa formüle bak. Aradığın sütun seçtiğin aralığın en solunda olmalı ve son kutuya YANLIŞ ya da 0 yazmalısın. Aralığı aşağı kopyalarken kaydırmamak için de dolar işaretlerini unutma.</p>
<h2>Kısa yol</h2>
<p>Hangisinin olduğunu tek tek denemek yerine iki listeyi #YOK çözücüye ver. Her değer için nedenini satır satır yazarız. Sadece birleştirmek istiyorsan da hiç formül yazmadan dosya birleştirme aracını kullanabilirsin.</p>`
  },
  {
    slug: 'csv-virgul-nokta', tag: 'CSV', tool: 'csv',
    title: 'CSV\'de virgül ve nokta karışıklığı',
    desc: 'Sayılar tarihe dönüyor, her şey tek sütuna doluyor. Neden olur, nasıl düzelir?',
    meta: 'CSV dosyası Excel\'de açılınca sayılar bozuluyor ya da tek sütuna doluyorsa nedeni Türkiye/ABD sayı biçimi ve ayırıcı farkıdır. Kolay çözüm burada.',
    body: `
<p>Türkiye'de 1.234,56 yazarız: binlikler noktayla, kuruşlar virgülle ayrılır. ABD'de tam tersi, 1,234.56. İşin içine bir de CSV girince karışıklık başlıyor.</p>
<h2>CSV'de virgülün iki görevi var</h2>
<p>CSV dosyasında sütunlar bir işaretle ayrılır. İngilizce sistemlerde bu işaret virgüldür. Türkçe Excel'de ise virgül zaten kuruşları ayırmak için kullanıldığından sütunlar noktalı virgülle ayrılır.</p>
<p>Yani yabancı bir sistemden gelen CSV'yi Türkçe Excel'de açtığında Excel virgülü sütun ayırıcı olarak görmez. Bütün satır tek hücreye dolar.</p>
<h2>Sayılar neden tarihe dönüyor?</h2>
<p>ABD biçimindeki <code>3.5</code> değerini Türkçe Excel ondalık sayı olarak tanımaz. Bazen metin olarak bırakır, bazen de "3 Mayıs" diye tarihe çevirir. Geri dönüşü de pek kolay olmaz.</p>
<h2>Excel içinde düzeltmek</h2>
<p>Excel'in Veri sekmesinden "Metinden/CSV'den" seçeneğiyle dosyayı içe aktarabilir, ayırıcıyı ve sayı biçimini kendin seçebilirsin. İşe yarıyor ama her dosyada aynı adımları tekrarlamak gerekiyor.</p>
<h2>Kısa yol</h2>
<p>CSV düzelt aracına dosyanı bırak. Ayırıcıyı da sayı biçimini de biz buluyoruz, yanlış bulursak tek tıkla değiştirebilirsin. Sonucu düzgün bir Excel dosyası olarak indiriyorsun. İstersen Türkçe ya da İngilizce Excel'de düzgün açılacak bir CSV olarak da alabilirsin.</p>`
  },
  {
    slug: 'bastaki-sifirlar', tag: 'BİÇİM', tool: 'csv',
    title: 'Excel baştaki sıfırları neden siliyor?',
    desc: 'Posta kodu, barkod, ürün kodu: 04512 bir anda 4512 oluyor. Nasıl korunur?',
    meta: 'Excel 0 ile başlayan sayılardaki sıfırları neden siler ve nasıl korunur? Posta kodu, barkod ve ürün kodları için pratik çözümler.',
    body: `
<p><code>04512</code> yazıyorsun, Excel <code>4512</code> yapıyor. Barkodun sonu 000 oluyor ya da 1,23E+12 diye garip bir şey görünüyor. Excel kodun bir sayı olduğunu düşünüyor ve sayılarda baştaki sıfırın anlamı olmadığı için siliyor.</p>
<h2>Bu neden sorun?</h2>
<p>Ürün kodu, posta kodu, sicil numarası ya da barkod aslında sayı değil, bir etikettir. Sıfırı silinen kod artık başka bir koddur. Sonra iki dosyayı DÜŞEYARA ile eşleştirmeye çalıştığında #YOK hatası almaya başlarsın.</p>
<h2>En sık nerede olur?</h2>
<ul>
<li>CSV dosyasını çift tıklayıp açtığında</li>
<li>Başka bir programdan kopyalayıp yapıştırdığında</li>
<li>15 haneden uzun sayılarda (barkod, IBAN gibi). Excel 15. haneden sonrasını sıfır yapar</li>
</ul>
<h2>Excel içinde korumak</h2>
<p>Yazmadan önce hücre biçimini Metin yapabilir ya da kodun başına tek tırnak koyabilirsin. Yeni Excel sürümlerinde Seçenekler altında baştaki sıfırları silmeyi kapatan bir ayar da var. Ama CSV'yi açtığın an sıfırlar gittiyse, geri getirmek için kaynak dosyaya dönmen gerekir.</p>
<h2>Kısa yol</h2>
<p>Dosyanı CSV düzelt aracına bırak. 0 ile başlayan ve uzun kodları kendimiz tanıyıp kod olarak bırakıyoruz. İndirdiğin Excel'de sıfırlar yerinde durur. Birleştirme yaparken de bir dosyada sıfır silinmişse sana söyleriz, istersen yine de eşleştiririz.</p>`
  },
  {
    slug: 'iki-dosyayi-birlestirme', tag: 'BİRLEŞTİRME', tool: 'merge',
    title: 'İki Excel dosyasını kodla birleştirmek',
    desc: 'DÜŞEYARA, ÇAPRAZARA ya da hiç formül yazmadan. Hangisi ne zaman işine yarar?',
    meta: 'İki Excel dosyasını ortak bir koda göre birleştirmenin yolları: DÜŞEYARA, ÇAPRAZARA ve formülsüz yöntem. Sık yapılan hatalar ve çözümleri.',
    body: `
<p>Elinde bir satış listesi var, ürün adları ve markalar ise başka bir dosyada. İkisinde de ortak olan şey ürün kodu. Yapmak istediğin şey, satış listesinin yanına ürün bilgilerini getirmek.</p>
<h2>DÜŞEYARA ile</h2>
<p>En bilinen yol. Satış listesinde boş bir sütuna <code>=DÜŞEYARA(C2;Ürünler!A:C;2;YANLIŞ)</code> gibi bir formül yazıp aşağı çekersin. Kod, aradığın aralığın en solunda olmak zorunda. Her getireceğin sütun için ayrı formül yazman gerekir.</p>
<h2>ÇAPRAZARA ile</h2>
<p>Yeni Excel sürümlerinde var. Kodun solda olma zorunluluğu yok, bulunamayan değer için ne yazılacağını da seçebiliyorsun. DÜŞEYARA'dan daha esnek, ama yine her sütun için formül gerekiyor.</p>
<h2>İşin zor kısmı formül değil</h2>
<p>Formülü yazmak beş dakika sürer. Asıl vakit, eşleşmeyen satırların nedenini bulurken gider. Kodun sonunda boşluk vardır, bir dosyada sayı ötekinde metindir, baştaki sıfır silinmiştir. Bunları tek tek bulup temizlemek gerekir.</p>
<h2>Formül yazmadan</h2>
<p>Dosya birleştirme aracına iki dosyayı bırak. Ortak sütunu biz tahmin ediyoruz, yanlışsa değiştiriyorsun. Hangi sütunların geleceğini seçiyorsun ve birleştir diyorsun. Boşluk, sayı/metin farkı ve harf büyüklüğü gibi sorunları kendimiz düzeltiyoruz. Yine de eşleşmeyen satır kalırsa hepsini nedeniyle birlikte ayrı bir sayfada veriyoruz.</p>`
  },
  {
    slug: 'ozet-tablo-nasil-yapilir', tag: 'PİVOT', tool: 'pivot',
    title: 'Özet tablo ilk kez nasıl hazırlanır?',
    desc: 'Satırlar, değerler, filtreler. Pivot tabloyu korkmadan anlamak için kısa rehber.',
    meta: 'Excel pivot tablo (özet tablo) nedir, nasıl hazırlanır? Satırlar, sütunlar ve değerler alanını sade bir örnekle anlatıyoruz.',
    body: `
<p>Elinde yüzlerce satırlık bir satış listesi var ve biri sana "markalara göre toplam satış ne?" diye soruyor. Özet tablo tam bu soru için var.</p>
<h2>Özet tablo ne yapar?</h2>
<p>Aynı değere sahip satırları bir araya toplar ve her grup için bir hesap yapar. "Her marka için tutarları topla" ya da "her ay kaç sipariş var, say" gibi.</p>
<h2>Üç şeye karar vermen yeterli</h2>
<ol>
<li><b>Satırlarda ne olsun?</b> Gruplamak istediğin sütun. Örneğin marka.</li>
<li><b>Ne hesaplansın?</b> Toplam, adet, ortalama gibi.</li>
<li><b>Hangi sütunun?</b> Tutar, adet ya da hangi sayıyı hesaplamak istiyorsan.</li>
</ol>
<p>İstersen bir de sütunlara bir alan koyarsın. Mesela satırlarda marka, sütunlarda ay olursa her markanın aylara göre satışını yan yana görürsün.</p>
<h2>Excel'de</h2>
<p>Ekle sekmesinden PivotTable'ı seçip alanları sağdaki listeden ilgili kutulara sürüklersin. İlk seferde biraz kafa karıştırıcı gelebilir, alışınca hızlanırsın.</p>
<h2>Kısa yol</h2>
<p>Özet tablo aracında aynı üç soruyu açılır listelerden seçiyorsun. Tarih sütunu seçersen ay ay ya da yıl yıl gruplayabiliyorsun. Sonuç tabloyu Excel olarak indirip raporuna ekleyebilirsin.</p>`
  },
  {
    slug: 'sayi-metin-olarak-kaydedilmis', tag: 'BİÇİM', tool: 'csv',
    title: '"Sayı metin olarak kaydedilmiş" uyarısı',
    desc: 'Hücrenin köşesindeki yeşil üçgen ne demek, toplam neden sıfır çıkıyor?',
    meta: 'Excel\'de "sayı metin olarak kaydedilmiş" uyarısı ne demek? TOPLA neden sıfır döner, DÜŞEYARA neden bulamaz? Toplu düzeltme yolları.',
    body: `
<p>Hücrenin sol üst köşesinde küçük yeşil bir üçgen görüyorsan Excel sana bir şey söylemeye çalışıyor: bu hücredeki değer sayıya benziyor ama metin olarak kaydedilmiş.</p>
<h2>Bunun ne zararı var?</h2>
<ul>
<li>TOPLA formülü bu hücreleri saymaz, toplam eksik ya da sıfır çıkar</li>
<li>DÜŞEYARA sayı olan 4512 ile metin olan "4512"yi eşleştirmez, #YOK verir</li>
<li>Sıralama yaparken 10, 2'den önce gelir</li>
</ul>
<h2>Neden olur?</h2>
<p>Genelde başka bir sistemden alınan dosyalarda olur. Bazen de sayının içinde fark etmediğin bir boşluk, para birimi işareti ya da yanlış ondalık işaret vardır. Mesela Türkçe Excel'de <code>12.50</code> sayı olarak görülmez.</p>
<h2>Excel'de toplu düzeltme</h2>
<p>Hücreleri seçip yeşil üçgenin yanındaki uyarıdan "Sayıya dönüştür" diyebilirsin. Sütun çok uzunsa Veri sekmesindeki "Metni sütunlara dönüştür" aracı da işe yarar.</p>
<p>Ama dikkat: ürün kodu gibi baştaki sıfırı önemli olan değerleri sayıya çevirirsen sıfırlar gider.</p>
<h2>Kısa yol</h2>
<p>Dosyanı CSV düzelt aracına bırak. Hangi sütunun sayı, hangisinin kod olduğunu biz tahmin ediyoruz, istersen değiştiriyorsun. İndirdiğin dosyada sayılar sayı, kodlar kod olarak duruyor.</p>`
  }
];

const PAGES = {
  gizlilik: {
    title: 'Gizlilik', seoTitle: 'Gizlilik | tablokâtibi',
    meta: 'tablokâtibi dosyalarını görmez, saklamaz ve hiçbir yere göndermez. Gizlilik sözümüzü sade bir dille anlattık.',
    body: `
<p>Kısaca: dosyalarını görmüyoruz, saklamıyoruz, hiçbir yere göndermiyoruz.</p>
<h2>Dosyaların</h2>
<p>Bir dosyayı bu siteye bıraktığında dosya senin tarayıcında açılır. Okuma, birleştirme, özetleme ve grafik çizme işlerinin hepsi senin bilgisayarında yapılır. Dosyanın içeriği sunucumuza gelmez. Sayfayı kapattığında tarayıcı her şeyi unutur.</p>
<p>Bunu sadece söylemiyoruz, sitenin teknik ayarlarıyla da kısıtladık: sayfa, açıldıktan sonra hiçbir sunucuya veri gönderemeyecek şekilde ayarlı. İstersen sayfayı açtıktan sonra internetini kapatıp dosyanı öyle işleyebilirsin.</p>
<h2>Kişisel bilgiler</h2>
<p>Üyelik, giriş ya da form yok. Senden ad, e-posta ya da başka bir bilgi istemiyoruz. Çerez kullanmıyoruz ve sayfaya takip kodu koymadık.</p>
<h2>Sunucu kayıtları</h2>
<p>Siteyi yayınlayan barındırma hizmeti, her web sitesinde olduğu gibi, sayfanın istendiği zamanı ve IP adresi gibi teknik bilgileri kısa süreliğine kaydedebilir. Bu kayıtlar dosyalarının içeriğini içermez.</p>
<h2>Değişiklikler</h2>
<p>İleride reklam ya da ücretli bir plan eklersek bu sayfayı güncelleyeceğiz ve neyin değiştiğini açıkça yazacağız. Dosyalarının bilgisayarından çıkmaması ise değişmeyecek.</p>
<p class="muted small">Son güncelleme: 7 Aralık 2026</p>`
  },
  kosullar: {
    title: 'Kullanım koşulları', seoTitle: 'Kullanım koşulları | tablokâtibi',
    meta: 'tablokâtibi kullanım koşulları.',
    body: `
<p>tablokâtibi'ni ücretsiz kullanabilirsin. Kullanırken şunları bilmeni isteriz:</p>
<ul>
<li>Araçlar dosyaları senin bilgisayarında işler. Sonuçları kontrol etmek ve nasıl kullanacağına karar vermek sana kalır.</li>
<li>Elimizden gelenin en iyisini yapıyoruz ama her dosya farklı. Önemli bir rapor hazırlıyorsan sonucu bir göz gezdirerek kontrol etmeni öneririz.</li>
<li>Siteyi kötüye kullanmamak, çalışmasını bozmaya çalışmamak şartıyla istediğin kadar kullanabilirsin.</li>
<li>Bu koşulları zaman zaman güncelleyebiliriz. Güncel hali her zaman bu sayfada olur.</li>
</ul>
<p class="muted small">Son güncelleme: 7 Aralık 2026</p>`
  },
  hakkinda: {
    title: 'Hakkında', seoTitle: 'Hakkında | tablokâtibi',
    meta: 'tablokâtibi, Excel\'le uğraşmak istemeyenler için yapıldı. Kim yaptı, neden yaptı?',
    body: `
<p>tablokâtibi'ni her hafta aynı raporları hazırlarken Excel'le boğuşmaktan yorulduğumuz için yaptık.</p>
<p>İşe yeni başlayan biri için Excel'in en zor tarafı formüller değil. Asıl zor olan, iki dosya birbirine bir türlü uymadığında neyin yanlış gittiğini anlamak. Virgül mü nokta mı, kodun sonunda boşluk mu var, sıfır mı silinmiş? Bunları bulmak saatler alabiliyor.</p>
<p>Biz de bu işleri senin yerine yapan sade bir araç yaptık. Dosyanı bırakıyorsun, önce biz kontrol ediyoruz, sonra ne yapmak istediğini seçiyorsun. Dosyaların da hiçbir zaman bilgisayarından çıkmıyor.</p>
<p>Zamanla yeni araçlar ekleyeceğiz. Bir önerin varsa duymak isteriz.</p>`
  }
};

module.exports = { SITE, TOOLS, HOW, GENERAL_FAQ, TOOL_PAGES, GUIDES, PAGES };
