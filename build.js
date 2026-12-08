/* Statik site üretici: node build.js  (önizleme için PREVIEW=1) */
const fs = require('fs');
const path = require('path');
const { SITE, TOOLS, HOW, GENERAL_FAQ, TOOL_PAGES, GUIDES, PAGES } = require('./src/content/content.js');

const OUT = path.join(__dirname, process.env.OUT || 'dist');
const PREVIEW = !!process.env.PREVIEW;
const TODAY = '2026-12-07';
const VERSION = '1';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function rel(depth) { return depth ? '../'.repeat(depth) : './'; }
const toolPath = (id) => TOOL_PAGES[id].path;
const guideBySlug = (s) => GUIDES.find(g => g.slug === s);

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'";

function head(p) {
  const canonical = SITE.url + '/' + p.path;
  const ld = (p.ld || []).map(o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>').join('\n');
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${esc(p.seoTitle)}</title>
<meta name="description" content="${esc(p.meta)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${p.ogType || 'website'}">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(p.seoTitle)}">
<meta property="og:description" content="${esc(p.meta)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="tr_TR">
<meta property="og:image" content="${SITE.url}/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f2ecdd">
<link rel="icon" href="${rel(p.depth)}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${rel(p.depth)}fonts/courier-prime-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${rel(p.depth)}fonts/ibm-plex-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${rel(p.depth)}css/site.css?v=${VERSION}">
${ld}
</head>
<body>
<a class="skip" href="#icerik">İçeriğe geç</a>`;
}

function header(p) {
  const r = rel(p.depth);
  const cur = (k) => (p.nav === k ? ' aria-current="page"' : '');
  return `
<header class="site-head">
<div class="wrap">
<a class="brand" href="${r}">${SITE.name}</a>
<nav class="nav" aria-label="Ana menü">
<a href="${r}#araclar"${cur('tools')}>Araçlar</a>
<a href="${r}rehber/"${cur('guides')}>Rehberler</a>
<a href="${r}#sss">Sık sorulanlar</a>
<a href="${r}hakkinda/"${cur('about')}>Hakkında</a>
</nav>
</div>
</header>`;
}

function footer(p) {
  const r = rel(p.depth);
  return `
<footer class="site-foot">
<div class="wrap">
<div><a class="brand" href="${r}">${SITE.name}</a><p style="margin-top:8px;max-width:32ch">Excel ve CSV işlerini formülsüz halletmek için. Dosyaların hep sende kalır.</p></div>
<div><div class="h">ARAÇLAR</div>${TOOLS.map(t => `<a href="${r}${toolPath(t.id)}">${t.label}</a>`).join('')}</div>
<div><div class="h">REHBERLER</div>${GUIDES.slice(0, 4).map(g => `<a href="${r}rehber/${g.slug}/">${esc(g.title)}</a>`).join('')}<a href="${r}rehber/">Tüm rehberler</a></div>
<div><div class="h">SİTE</div><a href="${r}hakkinda/">Hakkında</a><a href="${r}gizlilik/">Gizlilik</a><a href="${r}kosullar/">Kullanım koşulları</a></div>
<div class="legal">© 2026 ${SITE.name}. Excel, Microsoft Corporation'ın tescilli markasıdır; bu sitenin Microsoft ile bir bağı yoktur.</div>
</div>
</footer>`;
}

function aside(p) {
  const r = rel(p.depth);
  return `
<aside class="aside" aria-label="Diğer araçlar">
<div class="box">
<h2>Tüm araçlar</h2>
<ul>${TOOLS.map(t => `<li><a href="${r}${toolPath(t.id)}"><span>${t.label}</span><small>${t.hint}</small></a></li>`).join('')}</ul>
</div>
<div class="box dark">
<div class="k">YAKINDA</div>
<h2 style="margin:6px 0 8px">Her pazartesi aynı rapor mu?</h2>
<p>Adımlarını bir kez kaydet. Gelecek hafta yeni dosyaları bırak, rapor tek tıkla hazır olsun.</p>
</div>
</aside>`;
}

function toolCard(p, toolId) {
  const r = rel(p.depth);
  return `
<section class="tool" id="tk-tool" data-tool="${toolId}" aria-label="Araç">
<div class="tabs" data-tk="tabs" role="tablist" aria-label="Araçlar">
${TOOLS.map(t => `<a href="${r}${toolPath(t.id)}" role="tab" data-tool="${t.id}" class="${t.id === toolId ? 'on' : ''}" aria-selected="${t.id === toolId}">${t.label}</a>`).join('\n')}
</div>
<div class="tool-body">
<p class="tool-lead" data-tk="lead"></p>
<ol class="steps" data-tk="steps"><li class="on">1. Dosyalar</li><li>2. Kontrol ve seçim</li><li>3. Sonuç</li></ol>
<label class="drop" data-tk="drop">
<input type="file" multiple accept=".csv,.xlsx,.xlsm,.xls,.txt,.tsv" data-tk="input">
<span class="folder" aria-hidden="true">
<span class="tabl">GELEN DOSYALAR</span>
<span class="back"></span>
<span class="sheet s1"></span>
<span class="sheet s2"></span>
<span class="front"><b>Dosyalarını klasöre bırak</b><span>Excel ya da CSV, birden fazla olabilir</span><span class="fake-btn">Bilgisayardan seç</span></span>
</span>
<span class="sr-only" style="position:absolute;left:-9999px">Dosya seç</span>
</label>
<div class="drop-meta"><span>Dosyaların bilgisayarından çıkmaz.</span><span class="status" data-tk="status" role="status"></span><button type="button" class="link" data-tk="sample">Örnek dosyalarla dene</button></div>
<div class="files" data-tk="files"></div>
<div data-tk="options"></div>
<div data-tk="result" aria-live="polite"></div>
<noscript><p class="alert">Araçların çalışması için tarayıcında JavaScript'in açık olması gerekiyor.</p></noscript>
</div>
</section>`;
}

function howBlock() {
  return `<section class="how" aria-label="Nasıl çalışır">${HOW.map(s => `<div><b>${s.t}</b><span>${s.d}</span></div>`).join('')}</section>`;
}

function guideCards(p, slugs, title) {
  const r = rel(p.depth);
  const list = slugs ? slugs.map(guideBySlug) : GUIDES;
  return `
<section id="rehber">
<div class="sec-head"><h2>${title || 'Sık karşılaşılan Excel sorunları'}</h2><a href="${r}rehber/">Tüm rehberler →</a></div>
<div class="cards">${list.map(g => `<a class="card" href="${r}rehber/${g.slug}/"><span class="k">${g.tag}</span><b>${esc(g.title)}</b><span>${esc(g.desc)}</span></a>`).join('')}</div>
</section>`;
}

function faqBlock(items) {
  return `
<section class="faq" id="sss">
<h2 style="margin-bottom:10px">Sık sorulanlar</h2>
${items.map(q => `<details><summary>${esc(q.q)}</summary><p>${esc(q.a)}</p></details>`).join('\n')}
</section>`;
}

function scripts(p) {
  const r = rel(p.depth);
  return `
<script src="${r}js/core.js?v=${VERSION}" defer></script>
<script src="${r}js/io.js?v=${VERSION}" defer data-tk-base="${r}"></script>
<script src="${r}js/chart.js?v=${VERSION}" defer></script>
<script src="${r}js/app.js?v=${VERSION}" defer></script>`;
}

function crumbsLd(items) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: SITE.url + '/' + it.path })) };
}

function write(rp, html) {
  const file = path.join(OUT, rp, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (PREVIEW) html = html.replace(/href="((?:\.\.\/|\.\/)[^"#?]*\/)(#[^"]*)?"/g, (m, a, b) => `href="${a}index.html${b || ''}"`).replace(/href="\.\/"/g, 'href="./index.html"');
  fs.writeFileSync(file, html);
}

/* ---------- araç sayfaları ---------- */
const urls = [];
[{ id: 'merge', home: true }].concat(TOOLS).forEach(t => {
  const tp0 = TOOL_PAGES[t.id];
  const isHome = !!t.home;
  const tp = isHome ? Object.assign({}, tp0, { path: '' }) : tp0;
  const depth = isHome ? 0 : 1;
  const p = {
    path: tp.path, depth, nav: 'tools',
    seoTitle: isHome ? 'tablokâtibi: Excel ve CSV işlerini formülsüz hallet' : tp.seoTitle,
    meta: isHome ? 'İki Excel dosyasını formülsüz birleştir, bozuk açılan CSV\'yi düzelt, #YOK hatasının nedenini bul, özet tablo ve grafik hazırla. Dosyaların bilgisayarından çıkmaz.' : tp.meta
  };
  const faq = (isHome ? [] : tp.faq).concat(GENERAL_FAQ);
  p.ld = [{
    '@context': 'https://schema.org', '@type': 'WebApplication', name: isHome ? SITE.name : tp.title, url: SITE.url + '/' + tp.path,
    applicationCategory: 'BusinessApplication', operatingSystem: 'Web', inLanguage: 'tr', description: p.meta,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' }
  }, {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: faq.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } }))
  }];
  if (isHome) p.ld.unshift({ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.url + '/', inLanguage: 'tr' });
  else p.ld.push(crumbsLd([{ name: 'Ana sayfa', path: '' }, { name: tp.title, path: tp.path }]));
  const r = rel(depth);
  const intro = isHome
    ? `<div class="intro" id="araclar"><h1>Excel'le uğraşma, dosyanı bırak yeter.</h1><p>İki dosyayı birleştirmek, bozuk açılan CSV'yi düzeltmek, #YOK hatasının nedenini bulmak. Dosyalarını bırak, önce biz kontrol edelim, sonra ne yapacağını seç. Formül bilmene gerek yok.</p></div>`
    : `<div class="intro" id="araclar"><div class="crumbs"><a href="${r}">Ana sayfa</a> / ${esc(tp.title)}</div><h1>${esc(tp.h1)}</h1><p>${esc(tp.lead)}</p></div>`;
  const does = !isHome ? `<section><h2 style="margin-bottom:12px">Neleri hallediyor?</h2><ul class="reasons">${tp.does.map(d => `<li>${esc(d)}</li>`).join('')}</ul></section>` : '';
  const html = head(p) + header(p) + `
<div class="wrap layout">
<main class="main" id="icerik">
${intro}
${toolCard(p, t.id)}
${howBlock()}
${does}
${guideCards(p, isHome ? null : tp.guides, isHome ? null : 'İşine yarayabilir')}
${faqBlock(faq)}
</main>
${aside(p)}
</div>` + footer(p) + scripts(p) + '\n</body>\n</html>\n';
  write(tp.path, html);
  urls.push({ path: tp.path, pri: isHome ? '1.0' : '0.9' });
});

/* ---------- rehberler ---------- */
GUIDES.forEach(g => {
  const gp = 'rehber/' + g.slug + '/';
  const p = { path: gp, depth: 2, nav: 'guides', seoTitle: g.title + ' | tablokâtibi', meta: g.meta, ogType: 'article' };
  const tool = TOOLS.find(t => t.id === g.tool);
  const r = rel(2);
  p.ld = [{
    '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.meta, inLanguage: 'tr',
    datePublished: TODAY, dateModified: TODAY, author: { '@type': 'Organization', name: SITE.name, url: SITE.url + '/' },
    publisher: { '@type': 'Organization', name: SITE.name }, mainEntityOfPage: SITE.url + '/' + gp
  }, crumbsLd([{ name: 'Ana sayfa', path: '' }, { name: 'Rehberler', path: 'rehber/' }, { name: g.title, path: gp }])];
  const words = strip(g.body).split(' ').length;
  const others = GUIDES.filter(x => x.slug !== g.slug).slice(0, 3).map(x => x.slug);
  const html = head(p) + header(p) + `
<div class="wrap layout">
<main class="main" id="icerik">
<article class="article">
<div class="crumbs"><a href="${r}">Ana sayfa</a> / <a href="${r}rehber/">Rehberler</a></div>
<h1>${esc(g.title)}</h1>
<div class="meta">${Math.max(2, Math.round(words / 180))} dakikalık okuma</div>
${g.body}
<div class="cta"><p>Uğraşmak istemiyor musun? Dosyanı bırak, biz halledelim.</p><a class="btn primary" href="${r}${toolPath(g.tool)}">${tool.label} aracını aç</a></div>
</article>
${guideCards(p, others, 'Diğer rehberler')}
</main>
${aside(p)}
</div>` + footer(p) + '\n</body>\n</html>\n';
  write(gp, html);
  urls.push({ path: gp, pri: '0.7' });
});

/* rehber listesi */
{
  const p = { path: 'rehber/', depth: 1, nav: 'guides', seoTitle: 'Excel rehberleri: sık karşılaşılan sorunlar ve çözümleri | tablokâtibi', meta: 'DÜŞEYARA #YOK hatası, CSV virgül/nokta sorunu, baştaki sıfırlar, özet tablo. Excel\'de en sık karşılaşılan sorunları sade bir dille anlattık.' };
  p.ld = [crumbsLd([{ name: 'Ana sayfa', path: '' }, { name: 'Rehberler', path: 'rehber/' }])];
  const r = rel(1);
  const html = head(p) + header(p) + `
<div class="wrap layout">
<main class="main" id="icerik">
<div class="intro"><div class="crumbs"><a href="${r}">Ana sayfa</a> / Rehberler</div><h1>Excel rehberleri</h1><p>Herkesin bir gün karşılaştığı sorunlar, sade bir dille. Her rehberin sonunda işi senin yerine yapan aracın linki var.</p></div>
<div class="cards">${GUIDES.map(g => `<a class="card" href="${r}rehber/${g.slug}/"><span class="k">${g.tag}</span><b>${esc(g.title)}</b><span>${esc(g.desc)}</span></a>`).join('')}</div>
</main>
${aside(p)}
</div>` + footer(p) + '\n</body>\n</html>\n';
  write('rehber/', html);
  urls.push({ path: 'rehber/', pri: '0.6' });
}

/* ---------- düz sayfalar ---------- */
Object.keys(PAGES).forEach(k => {
  const pg = PAGES[k];
  const p = { path: k + '/', depth: 1, nav: k === 'hakkinda' ? 'about' : '', seoTitle: pg.seoTitle, meta: pg.meta };
  const html = head(p) + header(p) + `
<div class="wrap layout">
<main class="main" id="icerik">
<article class="article"><h1>${esc(pg.title)}</h1><div class="meta"></div>${pg.body}</article>
</main>
${aside(p)}
</div>` + footer(p) + '\n</body>\n</html>\n';
  write(k + '/', html);
  urls.push({ path: k + '/', pri: '0.3' });
});

/* ---------- 404 ---------- */
{
  // 404 her yoldan açılabildiği için kök yollar kullanılır
  const p = { path: '404.html', depth: 0, seoTitle: 'Sayfa bulunamadı | tablokâtibi', meta: 'Aradığın sayfa bulunamadı.' };
  let html = head(p) + header(p) + `
<div class="wrap layout"><main class="main" id="icerik"><article class="article"><h1>Bu sayfa defterde yok.</h1><p style="margin-top:12px">Aradığın sayfayı bulamadık. Belki adresi yanlış yazıldı, belki de sayfa taşındı.</p><p style="margin-top:20px"><a class="btn primary" href="./">Ana sayfaya dön</a></p></article></main></div>` + footer(p) + '\n</body>\n</html>\n';
  html = html.replace(/(href|src)="\.\/(?!\/)/g, '$1="/').replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"');
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, '404.html'), html);
}

/* ---------- varlıklar ---------- */
function copy(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}
fs.mkdirSync(path.join(OUT, 'js'), { recursive: true });
copy('src/core/core.js', path.join(OUT, 'js/core.js'));
['io.js', 'chart.js', 'app.js'].forEach(f => copy('src/app/' + f, path.join(OUT, 'js', f)));
copy('src/styles/site.css', path.join(OUT, 'css/site.css'));
fs.readdirSync('static', { withFileTypes: true }).forEach(function walk(d, _, __, base) {
  base = base || 'static';
  const src = path.join(base, d.name);
  if (d.isDirectory()) fs.readdirSync(src, { withFileTypes: true }).forEach(x => walk(x, 0, 0, src));
  else copy(src, path.join(OUT, path.relative('static', src)));
});

/* sitemap ve robots */
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `<url><loc>${SITE.url}/${u.path}</loc><lastmod>${TODAY}</lastmod><priority>${u.pri}</priority></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

/* Netlify ayarları */
fs.writeFileSync(path.join(OUT, '_headers'), `/*
  Content-Security-Policy: ${CSP}; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/vendor/*
  Cache-Control: public, max-age=31536000, immutable
`);

console.log('Tamam:', urls.length, 'sayfa ->', OUT, PREVIEW ? '(önizleme)' : '');
