#!/usr/bin/env node
/* Ortak veri denetimi: ortak veriyi (S, S_RAW, S_IMZA, gider ayarları, şube seçimi) yalnız kendi kapısı değiştirebilir (teknik adı: single writer / encapsulation, architecture test)
 *   node tools/havuz-denetimi.js
 * 1) S.odemeler = …, S.odemeler.push(…), delete S.x …: yalnız cekirdek/havuz.js. Gider ayarları: parametre/gider-verisi.js. SUBE: sube/ klasörü.
 * 2) Listeden alınan kaydın alanı da elle değiştirilmez (og.durum = …): alanYaz / kayitYenile. Kaydın türünü src/tipler.d.ts'ten bilir; türü bilinmeyen kaydı göremez.
 * 3) hesap/ ortak veriyi kalıcı değiştirmez ve veritabanına yazmaz; yalnız 'şöyle olsaydı' denemesi yapar (listeDene, alanDene).
 * Önkoşul: cd tools && npm i --no-save typescript@6.0.3 */
const path = require('path'), fs = require('fs');
const bul = ad => { try { return require(path.join(__dirname, 'node_modules', ad)); } catch (e) { return require(ad); } };
const SRC = path.resolve(__dirname, '..', 'src');
const KAPI = { S: /^cekirdek\/havuz\.js$/, S_RAW: /^cekirdek\/havuz\.js$/, S_IMZA: /^cekirdek\/havuz\.js$/, GIDER_AYARLARI: /^parametre\/gider-verisi\.js$/, SUBE: /^sube\// };
const EV = { S: 'cekirdek/durum.js', S_RAW: 'cekirdek/durum.js', S_IMZA: 'cekirdek/durum.js', GIDER_AYARLARI: 'parametre/gider-verisi.js', SUBE: 'sube/sube-verisi.js' };
const KAYIT = new Set(['Ogrenci', 'Sinif', 'Odeme', 'Kayit', 'OzelPaket', 'OzelSeans', 'Egitmen', 'Tatil', 'Yoklama', 'GecmisOlay', 'Veri']);
const DEGISTIREN = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin']);
const YENI_KAYIT = new Set(['hesap/ogrenci-donemleri.js:manuelKuralEkle']); // henüz kaydedilmemiş ödemeyi tamamlar, ortak veriye dokunmaz

function denetle(ekDosya = {}) {
  const ts = bul('typescript'), K = ts.SyntaxKind, ad = f => path.relative(SRC, f).split(path.sep).join('/');
  const ayar = { allowJs: true, checkJs: true, noEmit: true, strict: true, noImplicitAny: false, skipLibCheck: true, types: [], target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'] };
  const ev = ts.createCompilerHost(ayar), oku = f => (ad(path.resolve(f)) in ekDosya ? ekDosya[ad(path.resolve(f))] : ts.sys.readFile(f));
  ev.readFile = oku; ev.getSourceFile = (f, dil) => { const m = oku(f); return m === undefined ? undefined : ts.createSourceFile(f, m, dil, true); };
  const p = ts.createProgram(['tipler.d.ts', 'giris-test.js', 'giris.js'].map(f => path.join(SRC, f)), ayar, ev), c = p.getTypeChecker(), H = []; let dosya = 0;
  for (const sf of p.getSourceFiles()) {
    const f = ad(sf.fileName); if (f.startsWith('..') || !f.endsWith('.js')) continue; dosya++;
    const ortak = new Map(); // bu dosyadaki ad → ortak verinin adı
    for (const n of sf.statements) if (ts.isImportDeclaration(n) && n.importClause && n.importClause.namedBindings && n.importClause.namedBindings.elements) {
      const nereden = ad(path.resolve(path.dirname(sf.fileName), n.moduleSpecifier.text));
      for (const e of n.importClause.namedBindings.elements) {
        const asil = (e.propertyName || e.name).text; if (EV[asil] === nereden) ortak.set(e.name.text, asil);
        if (f.startsWith('hesap/') && ((nereden === 'cekirdek/havuz.js' && !/Dene$/.test(asil)) || nereden === 'cekirdek/veritabani.js')) H.push(`src/${f}: hesap yalnız deneme yapabilir, "${asil}" kullanamaz`);
      }
    }
    for (const a in EV) if (EV[a] === f) ortak.set(a, a);
    const kok = n => { while (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n) || ts.isParenthesizedExpression(n) || ts.isNonNullExpression(n)) n = n.expression; return n; };
    const yerel = id => { const s = c.getSymbolAtLocation(id), d = s && s.declarations && s.declarations[0]; return d && !ts.isImportSpecifier(d) && !(EV[id.text] === f && d.parent.parent.parent === sf); }; // aynı adlı başka değişken (S) karışmasın
    const yaz = (n, m) => H.push(`src/${f}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${m}: ${n.getText().replace(/\s+/g, ' ').slice(0, 90)}`);
    const bak = (n, h) => {
      const k = kok(h);
      if (ts.isIdentifier(k) && k !== h && ortak.has(k.text) && !yerel(k)) { if (!KAPI[ortak.get(k.text)].test(f)) yaz(n, `ortak veri (${ortak.get(k.text)}) kapısı dışında değişiyor`); return true; }
      return false;
    };
    const kayitMi = n => { const t = c.getTypeAtLocation(n); return (t.types || [t]).map(x => (x.aliasSymbol || x.symbol || {}).name).find(x => KAYIT.has(x)); };
    const islev = n => { for (; n; n = n.parent) if (ts.isFunctionDeclaration(n) && n.name) return f + ':' + n.name.text; return ''; };
    const kayit = (n, sahip) => { const t = kayitMi(sahip); if (t && f !== 'cekirdek/havuz.js' && !YENI_KAYIT.has(islev(n))) yaz(n, `${t} kaydı elle değişiyor (alanYaz / kayitYenile kullan)`); };
    const gez = n => {
      let h = null;
      if (ts.isBinaryExpression(n) && n.operatorToken.kind >= K.FirstAssignment && n.operatorToken.kind <= K.LastAssignment) h = n.left;
      else if (ts.isDeleteExpression(n)) h = n.expression;
      else if ((ts.isPrefixUnaryExpression(n) || ts.isPostfixUnaryExpression(n)) && [K.PlusPlusToken, K.MinusMinusToken].includes(n.operator)) h = n.operand;
      if (h && !bak(n, h) && (ts.isPropertyAccessExpression(h) || ts.isElementAccessExpression(h))) kayit(n, h.expression);
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) {
        const { expression: s, name } = n.expression;
        if (DEGISTIREN.has(name.text)) bak(n, s) || (ts.isPropertyAccessExpression(s) && kayit(n, s.expression));
        if (s.getText() === 'Object' && name.text === 'assign' && n.arguments[0] && !ts.isObjectLiteralExpression(n.arguments[0])) (ts.isIdentifier(n.arguments[0]) && ortak.has(n.arguments[0].text) && !yerel(n.arguments[0]) ? bak(n, { ...n.arguments[0], kind: 0 }) : bak(n, n.arguments[0])) || kayit(n, n.arguments[0]);
      }
      ts.forEachChild(n, gez);
    };
    gez(sf);
  }
  return { H, dosya };
}
function kos() {
  // Denetim çalışıyor mu: bilerek konan altı hatanın altısı da yakalanmalı
  const ek = (f, k) => ({ [f]: fs.readFileSync(path.join(SRC, f), 'utf8') + '\n' + k });
  const deneme = denetle({
    ...ek('ogrenci/siniftan-cikarma.js', 'export function _d1() { S.odemeler = []; S.siniflar[0].kayitlar.push({}); delete S.tatiller; const o = S.ogrenciler.find(x => x.id); if (o) o.durum = \'pasif\'; }'),
    ...ek('rapor/tum-subeler.js', 'export function _d2() { SUBE.aktif = null; }'), ...ek('hesap/kira.js', 'import { kayitEkle } from \'../cekirdek/havuz.js\'; export const _d3 = kayitEkle;'),
  }).H;
  if (deneme.length !== 6) return { hatalar: ['  ✗ ortak veri denetimi bilerek konan 6 hatadan ' + deneme.length + ' tanesini yakaladı', ...deneme], ozet: '' };
  const { H, dosya } = denetle();
  return { hatalar: H.map(x => '  ✗ ' + x), ozet: `${dosya} dosya, ortak veriye tek kapıdan yazılıyor` };
}
module.exports = { kos };
if (require.main === module) { const r = kos(); r.hatalar.forEach(x => console.log(x)); console.log(r.hatalar.length ? `✗ ortak veri denetimi: ${r.hatalar.length} uyarı` : `✓ ortak veri denetimi: ${r.ozet}`); process.exit(r.hatalar.length ? 1 : 0); }
