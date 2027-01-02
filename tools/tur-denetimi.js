#!/usr/bin/env node
/* TÜR DENETİMİ (static type checking):  node tools/tur-denetimi.js [klasör]
 * Kaynağı (src/) ÇALIŞTIRMADAN okur; src/tipler.d.ts'teki veri sözlüğüyle karşılaştırır. Uygulamaya hiçbir şey eklemez. Kaynağın TAMAMI denetlenir, her uyarı hatadır:
 *   1) SIKI klasörler (hesap/): ayrıca her işlevin girişinin türü yazılı olmalı
 *   2) EKRAN (kalan bütün klasörler): yanlış alan adı, sayı yerine yazı, boş kalabilecek değer, yanlış ya da eksik giriş, tanımsız ad.
 *      Tarayıcının ekran öğeleri (DOM) serbesttir (EKRAN_SERBEST); işlevler arasında gezen bilginin türü yazılmadıysa o bilgi denetlenmez.
 * Ayar burada durur: src/ içine tsconfig.json KONMAZ (esbuild onu okur, çıktı değişir).
 * Aynı işlevin iki kez tanımlanmasını derleme (tools/derle.js) yakalar ve durur.
 * klasör yazılırsa yalnız o klasörün uyarıları listelenir (düzeltirken kolaylık).
 * Önkoşul: cd tools && npm i --no-save typescript@6.0.3 */
const path = require('path');
const bul = ad => { try { return require(path.join(__dirname, 'node_modules', ad)); } catch (e) { return require(ad); } };
const KOK = path.resolve(__dirname, '..'), SRC = path.join(KOK, 'src');
const SIKI = ['hesap'];
// Ekranlarda türü yazılmamış giriş sayısı. Yalnız AZALIR: yeni işlevde girişin türü yazılır; azalınca bu sayı da düşürülür (teknik adı: ratchet)
const TURSUZ_TAVAN = 975;
// Tarayıcının kendi tür dosyasında ekran öğelerini serbest bırakan değişiklikler (her "öğe bulunamazsa" ihtimali için kod istemesin)
const EKRAN_SERBEST = [
  [/readonly (target|currentTarget|relatedTarget): EventTarget \| null;/g, 'readonly $1: any;'],
  [/(interface MutationRecord \{[\s\S]*?)readonly target: Node;/, '$1readonly target: any;'],
  [/readonly (addedNodes|removedNodes|childNodes): NodeList[^;]*;/g, 'readonly $1: NodeListOf<any>;'],
  [/readonly children: HTMLCollection;/g, 'readonly children: HTMLCollectionOf<any>;'],
  [/getElementById\(elementId: string\): \w+ \| null;/g, 'getElementById(elementId: string): any;'],
  [/^ +(querySelector|closest)[<(].*$/gm, '    $1(s: string): any;'],
  [/^ +querySelectorAll[<(].*$/gm, '    querySelectorAll(s: string): NodeListOf<any>;'],
  [/^ +createElement[<(].*$/gm, '    createElement(tagName: string, options?: any): any;'],
  [/^ +cloneNode\(.*$/gm, '    cloneNode(d?: boolean): any;'],
  [/readonly (firstChild|lastChild|nextSibling|previousSibling|parentNode|parentElement|firstElementChild|lastElementChild|nextElementSibling|previousElementSibling|activeElement|documentElement|head): [^;]+;/g, 'readonly $1: any;'],
  [/^( +)body: HTMLElement;/gm, '$1body: any;'],
  [/elementFromPoint\(x: number, y: number\): Element \| null;/g, 'elementFromPoint(x: number, y: number): any;'],
  [/^declare var (window|navigator|event): .*$/gm, 'declare var $1: any;'],
  [/getOwnPropertyDescriptor\(o: any, p: PropertyKey\): PropertyDescriptor \| undefined;/, 'getOwnPropertyDescriptor(o: any, p: PropertyKey): any;'],
];

// Ekran kodunda bilerek kullanılan iki kalıp: işlevi sarmalayıp yerine koymak (sarmala) ve tarih, evet/hayır ya da yazı olabilen sayı üzerinde çıkarma/bölme (tarayıcı sayıya çevirir)
function serbestMi(ts, p, sf, d) {
  if (d.code === 2630) return true;
  if (d.code !== 2362 && d.code !== 2363) return false;
  let n = sf; const son = d.start + d.length;
  for (;;) { const c = ts.forEachChild(n, x => (x.getStart(sf) <= d.start && x.end >= son ? x : undefined)); if (!c) break; n = c; if (n.getStart(sf) === d.start && n.end === son) break; }
  return p.getTypeChecker().typeToString(p.getTypeChecker().getTypeAtLocation(n)).split(' | ').every(x => ['Date', 'boolean', 'true', 'false', 'SayiYaziOlabilir', 'string', 'number'].includes(x)) && p.getTypeChecker().typeToString(p.getTypeChecker().getTypeAtLocation(n)) !== 'string';
}

// ekKok: diskte olmayan ek giriş dosyaları (tools/dugme-denetimi.js); verilirse yalnız onlar denetlenir, {dosya: [[satır, mesaj]]} döner
function kos({ ekDosya = {}, yalniz = '', ekKok = null } = {}) {
  const ts = bul('typescript');
  const ortak = {
    allowJs: true, checkJs: true, noEmit: true, strict: true, skipLibCheck: true, types: [], target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  };
  const hatalar = [], ekHata = {}; let dosya = 0, siki = 0;
  let tursuz = 0;
  const denetle = (ek, serbest, secilen, say) => {
    const ayar = { ...ortak, ...ek }, ev = ts.createCompilerHost(ayar), asilOku = ev.readFile; // ekDosya: denetimin kendi testinde bozuk kaynak denemek için
    const oku = f => {
      const g = path.relative(SRC, path.resolve(f)).split(path.sep).join('/'); if (g in ekDosya) return ekDosya[g];
      let m = asilOku(f); if (serbest && /lib\.(dom|es5)\.d\.ts$/.test(f)) EKRAN_SERBEST.forEach(([a, b]) => { m = m.replace(a, b); });
      return m;
    };
    ev.readFile = oku; const varMi = ev.fileExists; ev.fileExists = f => path.relative(SRC, path.resolve(f)).split(path.sep).join('/') in ekDosya || varMi(f);
    ev.getSourceFile = (f, dil) => { const m = oku(f); return m === undefined ? undefined : ts.createSourceFile(f, m, dil, true); };
    const p = ts.createProgram(['tipler.d.ts', 'giris-test.js', 'giris.js', ...(ekKok || [])].map(f => path.join(SRC, f)), ayar, ev);
    for (const sf of p.getSourceFiles()) {
      const ad = path.relative(SRC, sf.fileName).split(path.sep).join('/'); if (ad.startsWith('..')) continue;
      if (ekKok && !ekKok.includes(ad)) continue;
      const klasor = ad.split('/')[0]; if (!secilen(klasor)) continue;
      if (!say) { dosya++; if (!serbest) siki++; }
      if (yalniz && klasor !== yalniz) continue;
      for (const d of [...p.getSyntacticDiagnostics(sf), ...p.getSemanticDiagnostics(sf)]) {
        if (say) { if ([7006, 7019, 7031].includes(d.code)) tursuz++; continue; }
        if (d.category !== 1 || (serbest && serbestMi(ts, p, sf, d))) continue;
        const mesaj = ts.flattenDiagnosticMessageText(d.messageText, '\n').split('\n')[0], { line } = sf.getLineAndCharacterOfPosition(d.start || 0);
        if (ekKok) { (ekHata[ad] = ekHata[ad] || []).push([line, mesaj]); continue; }
        const alan = [2339, 2551].includes(d.code) && /^Property '(.+?)' does not exist on type '([A-Z]\w+)'/.exec(mesaj);
        hatalar.push(`  ✗ src/${ad}:${line + 1} ${alan ? `${alan[2]} kaydında "${alan[1]}" alanı yok (yazım hatası mı? yeni alansa src/tipler.d.ts'e ekle)` : mesaj} [TS${d.code}]`);
      }
    }
  };
  if (!ekKok) denetle({}, false, k => SIKI.includes(k));
  denetle({ noImplicitAny: false, noImplicitThis: false, useUnknownInCatchVariables: false, strictBindCallApply: false }, true, k => !SIKI.includes(k));
  if (ekKok) return ekHata;
  if (!yalniz && !Object.keys(ekDosya).length) {
    denetle({}, false, () => true, true);
    if (tursuz > TURSUZ_TAVAN) hatalar.push(`  ✗ türü yazılmamış giriş ${tursuz} (en çok ${TURSUZ_TAVAN}): yeni işlevin girişlerine @param ile tür yaz`);
  }
  if (!siki || dosya === siki) hatalar.push('  ✗ denetlenecek dosya bulunamadı');
  return { hatalar, ozet: `${dosya} dosya, hepsi denetlendi; türü yazılmamış giriş ${tursuz}` };
}
/* Denetimin kendisi çalışıyor mu: bilerek bozulan kaynakta uyarmalı */
function kendiniDene() {
  const fs = require('fs'), hatalar = [], bozuk = {}, bek = [];
  const dene = (ad, f, eski, yeni, bekle) => {
    const m = bozuk[f] || fs.readFileSync(path.join(SRC, f), 'utf8'); if (!m.includes(eski)) return hatalar.push(`  ✗ deneme güncel değil: ${ad} (${f})`);
    bozuk[f] = m.replace(eski, yeni); bek.push([ad, bekle]);
  };
  dene('hesapta yanlış alan adı', 'hesap/iade.js', 'od.tutar || 0) / _top', 'od.tutra || 0) / _top', /iade\.js.*tutra/);
  dene('hesapta sayı yerine yazı', 'hesap/kira.js', 'const iptaller = new Set(', "/** @type {number} */ const sayi = '5';\n  const iptaller = new Set(", /kira\.js.*'string'.*'number'/);
  dene('tanımsız ad', 'hesap/ozel-ders.js', 'export function', 'yeniKume();\nexport function', /ozel-ders\.js.*yeniKume/);
  dene('ekranda yanlış alan adı', 'ana-sayfa/bekleyen-odeme-karti.js', 'k => k.ogrenciId === og.id', 'k => k.ogrenciID === og.id', /bekleyen-odeme-karti\.js.*ogrenciID/);
  dene('ekranda yanlış giriş türü', 'ana-sayfa/paket-yenileme.js', 'hesaplaKayit(k.ogrenciId, si.id)', 'hesaplaKayit(k, si.id)', /paket-yenileme\.js.*'Kayit'/);
  dene('ekranda eksik giriş', 'ogrenci/liste.js', 'ogAcikKayitlar(og.id)', 'ogAcikKayitlar()', /liste\.js.*arguments/);
  dene('ekranda boş kalabilecek değer', 'yoklama/yoklama-gecmisi.js', '  if (!si) return;', '', /yoklama-gecmisi\.js.*'undefined'/);
  const h = kos({ ekDosya: bozuk }).hatalar;
  for (const [ad, bekle] of bek) if (!h.some(x => bekle.test(x))) hatalar.push('  ✗ yakalanmadı: ' + ad);
  return { hatalar, ozet: `${bek.length} bilerek konmuş hata` };
}
module.exports = { kos, kendiniDene };
if (require.main === module) {
  const r = kos({ yalniz: process.argv[2] || '' });
  r.hatalar.forEach(x => console.log(x));
  console.log(r.hatalar.length ? `✗ tür denetimi: ${r.hatalar.length} uyarı (${r.ozet})` : `✓ tür denetimi: ${r.ozet}`);
  process.exit(r.hatalar.length ? 1 : 0);
}
