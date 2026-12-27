#!/usr/bin/env node
/* Mekanik bölme: tek dosyalık HTML'in satır içi <script>/<style> bloklarını ayrı dosyalara çıkarır.
 * Kullanım:  node tools/bol.js test.html [klasör-adı]     (varsayılan klasör: test-parca)
 * - Sıra, kapsam ve davranış aynı kalır (klasik script; ortak global değişkenler).
 * - Ana (dev) script bloğu, ÜST DÜZEY ifade sınırlarından parçalanır. Yüklenirken hemen çalışan bir ifade
 *   daha aşağıda tanımlı bir işleve/değişkene ihtiyaç duyuyorsa, aradaki ifadeler aynı parçada kalır
 *   (fonksiyon yükseltmesi / hoisting yalnızca aynı dosyada çalıştığı için).
 * - type="module", src'li (CDN) ve JSON türü bloklar yerinde kalır.
 * Gerekli: cd tools && npm i --no-save acorn
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ozet = (t) => crypto.createHash('md5').update(t).digest('hex').slice(0, 8); // önbellek kırıcı: içerik değişince adres değişir
const acorn = require(path.join(__dirname, 'node_modules', 'acorn'));
const KOK = path.resolve(__dirname, '..');
const girdi = path.resolve(process.argv[2] || 'test.html');
const klasorAd = process.argv[3] || 'test-parca';
const klasor = path.join(path.dirname(girdi), klasorAd);
const HEDEF = 110 * 1024;       // ana bloğun parça hedef boyutu (bayt, yaklaşık)
const BUYUK = 300 * 1024;       // bundan büyük script = ana blok

let h = fs.readFileSync(girdi, 'utf8');
fs.mkdirSync(klasor, { recursive: true });
const YENI = new Set(); // bu üretimin dosyaları

/* ---------- ana bloğu üst düzey sınırlardan parçalara ayır ---------- */
function anaBolumle(kod) {
  const ast = acorn.parse(kod, { ecmaVersion: 'latest', sourceType: 'script' });
  const govde = ast.body;
  if (govde[0] && govde[0].directive) throw new Error('Ana blokta direktif var (use strict?); bölme güvenli değil');
  const n = govde.length;
  // ad -> bildirildiği ifade sıraları
  const bildir = new Map();
  const ekle = (ad, i) => { if (!bildir.has(ad)) bildir.set(ad, []); bildir.get(ad).push(i); };
  const desenAdlari = (p, cik) => {
    if (!p) return;
    if (p.type === 'Identifier') cik.push(p.name);
    else if (p.type === 'ObjectPattern') p.properties.forEach(x => desenAdlari(x.value || x.argument, cik));
    else if (p.type === 'ArrayPattern') p.elements.forEach(x => desenAdlari(x, cik));
    else if (p.type === 'AssignmentPattern') desenAdlari(p.left, cik);
    else if (p.type === 'RestElement') desenAdlari(p.argument, cik);
  };
  govde.forEach((d, i) => {
    if (d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') ekle(d.id.name, i);
    else if (d.type === 'VariableDeclaration') d.declarations.forEach(x => { const a = []; desenAdlari(x.id, a); a.forEach(y => ekle(y, i)); });
  });
  const sonIdx = new Map(); bildir.forEach((v, k) => sonIdx.set(k, Math.max(...v)));
  const fnGovde = new Map(); // üst düzey işlev adı -> düğüm (birden çok bildirimde sonuncu)
  govde.forEach(d => { if (d.type === 'FunctionDeclaration') fnGovde.set(d.id.name, d); });

  // Yüklenirken değerlendirilen tanımlayıcılar: iç işlev gövdeleri HARİÇ (hemen çağrılanlar dahil)
  function yuklemeAdlari(dugum, cik, cagrilan) {
    (function gez(x, ust) {
      if (!x || typeof x.type !== 'string') return;
      switch (x.type) {
        case 'FunctionDeclaration': return;
        case 'FunctionExpression': case 'ArrowFunctionExpression': return; // IIFE aşağıda ele alınır
        case 'Identifier': cik.add(x.name); return;
        case 'MemberExpression': gez(x.object, x); if (x.computed) gez(x.property, x); return;
        case 'Property': if (x.computed) gez(x.key, x); gez(x.value, x); return;
        case 'MethodDefinition': case 'PropertyDefinition': if (x.computed) gez(x.key, x); return; // sınıf yöntemleri sonra çalışır
        case 'CallExpression': {
          const c = x.callee;
          if (c.type === 'FunctionExpression' || c.type === 'ArrowFunctionExpression') {
            // IIFE: gövde yüklenirken çalışır
            if (c.params) c.params.forEach(p => { /* yerel */ });
            gez(c.body, x);
          } else {
            if (c.type === 'Identifier' && cagrilan) cagrilan.add(c.name);
            gez(c, x);
          }
          x.arguments.forEach(a => gez(a, x));
          return;
        }
      }
      for (const k of Object.keys(x)) {
        if (k === 'type' || k === 'start' || k === 'end' || k === 'loc') continue;
        const v = x[k];
        if (Array.isArray(v)) v.forEach(e => gez(e, x)); else if (v && typeof v.type === 'string') gez(v, x);
      }
    })(dugum, null);
  }
  // işlev gövdesinin yükleme sırasında çağrıldığında kullandığı adlar (geçişli)
  const fnOnbellek = new Map();
  function fnAdlari(ad, ziyaret) {
    if (fnOnbellek.has(ad)) return fnOnbellek.get(ad);
    if (ziyaret.has(ad)) return new Set();
    ziyaret.add(ad);
    const d = fnGovde.get(ad), cik = new Set();
    if (d) {
      const cag = new Set();
      yuklemeAdlari(d.body, cik, cag);
      cag.forEach(c => { if (fnGovde.has(c)) fnAdlari(c, ziyaret).forEach(z => cik.add(z)); });
      // çağrılan işlevin kendisi de bir bağımlılık
      cag.forEach(c => cik.add(c));
    }
    fnOnbellek.set(ad, cik);
    return cik;
  }
  // yüklenirken çalışan ifadeler için "bu ifade en geç şu sıradaki bildirime ihtiyaç duyar"
  const yasak = []; // [i, j]: i..j aynı parçada
  govde.forEach((d, i) => {
    if (d.type === 'FunctionDeclaration') return;
    const adlar = new Set(), cag = new Set();
    yuklemeAdlari(d, adlar, cag);
    cag.forEach(c => { if (fnGovde.has(c)) fnAdlari(c, new Set()).forEach(z => adlar.add(z)); });
    let j = i;
    adlar.forEach(a => { if (sonIdx.has(a) && sonIdx.get(a) > j) j = sonIdx.get(a); });
    if (j > i) { yasak.push([i, j]); if (process.env.BOL_DEBUG) { let sebep=''; adlar.forEach(a => { if (sonIdx.get(a) === j) sebep = a; }); console.log(`   yasak i=${i} j=${j} (${d.type}) sebep=${sebep} :: ${kod.slice(d.start, d.start + 90).replace(/\n/g, ' ')}`); } }
  });
  // yasak aralıkları birleştir
  yasak.sort((a, b) => a[0] - b[0]);
  const birlesik = [];
  yasak.forEach(r => { const son = birlesik[birlesik.length - 1]; if (son && r[0] <= son[1]) son[1] = Math.max(son[1], r[1]); else birlesik.push(r.slice()); });
  const kesmeYok = new Uint8Array(n + 1); // kesmeYok[i]=1 -> i ile i+1 arasına sınır konamaz
  birlesik.forEach(([a, b]) => { for (let k = a; k < b; k++) kesmeYok[k] = 1; });
  // açgözlü parçalama
  const parcalar = []; let bas = 0, boyutBas = 0;
  for (let i = 0; i < n; i++) {
    const ucu = i === n - 1 ? kod.length : govde[i].end;
    if (i === n - 1 || (ucu - boyutBas >= HEDEF && !kesmeYok[i])) {
      parcalar.push(kod.slice(boyutBas, ucu)); boyutBas = ucu;
    }
  }
  const enBuyukYasak = birlesik.reduce((m, r) => Math.max(m, govde[r[1]].end - govde[r[0]].start), 0);
  console.log(`  ana blok: ${n} ifade, ${birlesik.length} birleşik kesme-yasağı aralığı (en büyüğü ${Math.round(enBuyukYasak / 1024)} KB) -> ${parcalar.length} parça`);
  return parcalar;
}

/* ---------- HTML'deki satır içi blokları çıkar ---------- */
let scriptSay = 0, stilSay = 0, anaBoyut = 0;
// Dosya adı içeriğe bağlıdır (sıra numarası YOK): araya yeni blok girince öbür dosyaların adı değişmez, eski sayfa eski dosyasını bulur
function yazParca(ad, uz, icerik) {
  const f = `${(ad || 'p').replace(/[^A-Za-z0-9_-]/g, '')}.${ozet(icerik)}.${uz}`;
  fs.writeFileSync(path.join(klasor, f), icerik, 'utf8'); YENI.add(f); return `${klasorAd}/${f}`;
}

const CANLI = klasorAd === 'canli-parca';
// Canlıda <head> içi yerinde kalır (critical inline CSS): ayrılsaydı yavaş ağda açılış ekranı ≈4 sn boş beklerdi (ölçüldü)
const BASLIK = CANLI ? h.indexOf('</head>') : 0; if (BASLIK < 0) throw new Error('</head> yok');
const bas0 = h.slice(0, BASLIK); h = h.slice(BASLIK);

h = h.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g, (tam, attr, kod) => {
  if (/\bsrc\s*=/.test(attr) || /type\s*=\s*["']?(module|application\/json|importmap)/i.test(attr)) return tam;
  if (!kod.trim()) return tam;
  const idm = attr.match(/\bid="([^"]+)"/); const id = idm ? idm[1] : '';
  const ek = attr.replace(/\bid="[^"]*"/, '').trim();
  const idAttr = id ? ` id="${id}"` : '';
  const digerAttr = ek ? ' ' + ek : '';
  if (kod.length > BUYUK) {
    const parcalar = anaBolumle(kod); anaBoyut = kod.length;
    return parcalar.map((p, k) => {
      const yol = yazParca(`ana-${String(k + 1).padStart(2, '0')}`, 'js', p); scriptSay++;
      return `<script src="${yol}"${k === 0 ? idAttr : ''}${digerAttr}></script>`;
    }).join('\n');
  }
  const yol = yazParca(id, 'js', kod); scriptSay++;
  return `<script src="${yol}"${idAttr}${digerAttr}></script>`;
});

h = h.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, (tam, attr, css) => {
  if (!css.trim()) return tam;
  const idm = attr.match(/\bid="([^"]+)"/); const id = idm ? idm[1] : '';
  const kalan = attr.replace(/\bid="[^"]*"/, '').trim();
  if (kalan) return tam; // media vb. özel öznitelik: yerinde bırak
  const yol = yazParca(id, 'css', css); stilSay++;
  return `<link rel="stylesheet" href="${yol}"${id ? ` id="${id}"` : ''}>`;
});

/* Bir parça inmezse (bağlantı koptu) sayfa yarım çalışmasın: en çok 2 kez kendisi yeniler, yine inmezse uyarı gösterir. Satır içi kalmalı.
 * Sayaç window.name'de: test sayfası sessionStorage anahtarlarını sonradan 'test_' önekiyle değiştiriyor, orada sayaç hep sıfırlanır. */
h = bas0 + h;
const METIN = CANLI ? { tr: ['Sayfa tam inmedi. İnternetinizi kontrol edin.', 'Yeniden Dene'], en: ['The page did not load fully. Check your internet connection.', 'Try Again'], ru: ['Страница загрузилась не полностью. Проверьте интернет.', 'Повторить'] } : { tr: ['Test sayfası tam inmedi. İnternetinizi kontrol edin.', 'Yeniden Dene'] };
// Canlıda 2 yenileme de yetmezse tek dosyalık yedek sayfa (kaynak.html) açılır; o da açılamazsa uyarı (graceful fallback)
const YEDEK = CANLI ? `if(n===2){window.name='parca:3';window.stop();location.replace('kaynak.html'+location.search+location.hash);return;}` : '';
const KORUMA = `<script id="parca-koruma">(function(){var bitti=false,n=+(/^parca:(\\d)$/.exec(window.name)||[])[1]||0;
addEventListener('error',function(e){if(bitti&&e.target===window){e.stopImmediatePropagation();e.preventDefault();return;}var x=e.target,u=x&&(x.src||x.href)||'';if(bitti||u.indexOf('${klasorAd}/')<0)return;bitti=true;
if(n<2){window.name='parca:'+(n+1);window.stop();setTimeout(function(){location.reload();},600);return;}
${YEDEK}var M=${JSON.stringify(METIN)},d='tr';try{d=localStorage.getItem('appLang')||d;}catch(_){}M=M[d]||M.tr;
window.name='';window.stop();document.documentElement.innerHTML='<body style="background:#000;color:#eee;font:16px sans-serif;text-align:center;padding:40vh 24px 0"><p>'+M[0]+'</p><button style="padding:12px 24px;font-size:16px" onclick="location.reload()">'+M[1]+'</button></body>';},true);
addEventListener('load',function(){if(!bitti&&n)window.name='';});})();</script>`;
if (!/<head[^>]*>/.test(h)) throw new Error('<head> yok');
h = h.replace(/<head[^>]*>/, (m) => m + '\n' + KORUMA);

fs.writeFileSync(girdi, h, 'utf8');
/* Yayındaki sayfa telefonda/GitHub'da ≈10 dk önbellekte kalır: bir önceki yayının (git HEAD) dosyaları silinmez, ondan eskiler silinir.
 * Sayfa HEAD ile aynıysa git'teki dosyalara dokunulmaz (yeniden üretim fark çıkarmasın). */
const git = (...a) => { try { return require('child_process').execFileSync('git', a, { cwd: path.dirname(girdi), maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { return null; } };
const bas = git('show', 'HEAD:./' + path.basename(girdi));
const adlar = t => [...(t || '').matchAll(new RegExp(klasorAd + '/([^"?]+)', 'g'))].map(x => x[1]);
// Yayındaki sayfa = origin/main (daldayken HEAD ondan farklı olabilir): ikisinin de dosyaları korunur
const kalsin = new Set(bas === h ? (git('ls-files', klasorAd) || '').split('\n').map(x => path.basename(x)) : [...adlar(bas), ...adlar(git('show', 'origin/main:./' + path.basename(girdi)))]);
let eskiSay = 0;
for (const f of fs.readdirSync(klasor)) { if (YENI.has(f)) continue; if (kalsin.has(f)) { eskiSay++; continue; } fs.unlinkSync(path.join(klasor, f)); }
console.log(`önceki yayından korunan dosya: ${eskiSay}`);
console.log(`bölündü: ${scriptSay} script dosyası, ${stilSay} stil dosyası -> ${klasorAd}/ ; sayfa ${Math.round(h.length / 1024)} KB`);
