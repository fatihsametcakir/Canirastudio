#!/usr/bin/env node
/* DÜĞME DENETİMİ:  node tools/dugme-denetimi.js
 * Ekrandaki düğmeler işlevlerini yazıyla çağırır: onclick="openOdemeModal('…')". Editör ve derleme bu yazının içini görmez; işlevin adı
 * ya da girişleri değişince düğme sessizce çalışmaz hale gelir. Bu denetim src/ içindeki bütün onclick/onchange/oninput… yazılarını toplar,
 * gerçek kod gibi tür denetiminden geçirir: işlev var mı, dışa verilmiş mi, doğru sayıda ve türde bilgi veriliyor mu.
 * (teknik adı: static analysis of inline event handlers) */
const fs = require('fs'), path = require('path');
const { kos: turKos } = require('./tur-denetimi');
const bul = ad => { try { return require(path.join(__dirname, 'node_modules', ad)); } catch (e) { return require(ad); } };
const SRC = path.join(__dirname, '..', 'src'), BOS = '\u0001';
const dosyalar = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => (x.isDirectory() ? dosyalar(path.join(d, x.name)) : [path.join(d, x.name)]));

/* Kaynaktaki yazıyı tek parça haline getirir; araya giren değerler BOS olur: "onclick=\"f('" + id + "')\"" → onclick="f('␁')" */
function duzYazi(ts, n) {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text;
  if (ts.isTemplateExpression(n)) return n.head.text + n.templateSpans.map(s => BOS + s.literal.text).join('');
  if (ts.isParenthesizedExpression(n)) return duzYazi(ts, n.expression);
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) return duzYazi(ts, n.left) + duzYazi(ts, n.right);
  return BOS;
}
const coz = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
/* Araya giren değer tırnak içindeyse yazı, değilse türü bilinmeyen bir değerdir */
function kodYap(s) {
  let c = '', tirnak = ''; for (let i = 0; i < s.length; i++) { const k = s[i]; if (k === '\\') { c += k + (s[++i] || ''); continue; } if (tirnak ? k === tirnak : /['"`]/.test(k)) tirnak = tirnak ? '' : k; c += k === BOS ? (tirnak ? 'x' : /[(,=+\-*?:!&|<>;{[]\s*$/.test(c) || !c ? '__deger' : ' ') : k; } // değerden hemen sonra gelen ek parça (örn. ',true') bilinmez, boş sayılır
  return c;
}
function topla(ek = {}) {
  const ts = bul('typescript'), l = [];
  const bak = (metin, dosya, satir) => { for (const m of metin.matchAll(/[\s"'\u0001]on([a-z]+)\s*=\s*"([^"]*)("?)/g)) if (m[2].trim() && m[3]) l.push({ dosya, satir: satir + metin.slice(0, m.index).split('\n').length - 1, olay: m[1], yazi: coz(m[2]) }); };
  for (const f of dosyalar(SRC)) {
    const a = path.relative(SRC, f).split(path.sep).join('/'); if (a.endsWith('.html')) { bak(ek[a] || fs.readFileSync(f, 'utf8'), a, 1); continue; }
    if (!a.endsWith('.js')) continue; const metin = ek[a] || fs.readFileSync(f, 'utf8'); if (!/\bon[a-z]+\s*=\s*\\?"|setAttribute\(\s*'on/.test(metin)) continue;
    const sf = ts.createSourceFile(f, metin, 99, true, ts.ScriptKind.JS), yer = n => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    const gez = n => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'setAttribute' && n.arguments[1] && ts.isStringLiteral(n.arguments[0]) && /^on[a-z]+$/.test(n.arguments[0].text)) l.push({ dosya: a, satir: yer(n), olay: n.arguments[0].text.slice(2), yazi: duzYazi(ts, n.arguments[1]) });
      const yaziMi = ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n) || (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken);
      if (yaziMi) { bak(' ' + duzYazi(ts, n), a, yer(n)); ic(n); return; }
      ts.forEachChild(n, gez);
    };
    const ic = n => { // birleştirilen yazının içine gömülü koşul ve listeler ayrıca taranır
      if (ts.isTemplateExpression(n)) n.templateSpans.forEach(s => gez(s.expression));
      else if (ts.isParenthesizedExpression(n)) ic(n.expression);
      else if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken) { ic(n.left); ic(n.right); }
      else if (!ts.isStringLiteral(n) && !ts.isNoSubstitutionTemplateLiteral(n)) gez(n);
    };
    gez(sf);
  }
  return l;
}
/* Dışa verilen adlar: derleme yalnız bunları sayfaya açar (tools/derle.js köprüsü) */
function disaVerilen() {
  const ts = bul('typescript'), m = new Map(), yazilir = new Set(); // yazilir: düğmenin değiştirebildiği ekran durumu (export let)
  for (const f of dosyalar(SRC)) {
    const a = path.relative(SRC, f).split(path.sep).join('/'); if (!a.endsWith('.js') || a.startsWith('test/yerine')) continue;
    for (const s of ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), 99, true, ts.ScriptKind.JS).statements) {
      if (!s.modifiers || !s.modifiers.some(x => x.kind === ts.SyntaxKind.ExportKeyword)) continue;
      if (s.name) m.set(s.name.text, a); else if (s.declarationList) s.declarationList.declarations.forEach(d => { if (ts.isIdentifier(d.name)) { m.set(d.name.text, a); if (!(s.declarationList.flags & ts.NodeFlags.Const)) yazilir.add(d.name.text); } });
    }
  }
  return { m, yazilir };
}
function kos({ ek = {} } = {}) {
  const ts = bul('typescript'), ham = topla(ek), { m: disa, yazilir } = disaVerilen(), hatalar = [], ad = new Set(), satirlar = [], yer = [];
  for (const d of ham) {
    const kod = kodYap(d.yazi).replace(/\s*\n\s*/g, ' ');
    if (d.yazi.trim() === BOS) { d.gecici = true; continue; } // bütünü değişkenden gelen: o değişkenin kendisi yazıldığı yerde taranır
    const sf = ts.createSourceFile('d.js', `function f(){${kod}}`, 99, true, ts.ScriptKind.JS); if (sf.parseDiagnostics.length) { hatalar.push(`  ✗ src/${d.dosya}:${d.satir} on${d.olay} yazısı bozuk: ${kod.slice(0, 90)}`); continue; }
    const gez = n => { if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !(ts.isPropertyAssignment(n.parent) && n.parent.name === n) && disa.has(n.text)) ad.add(n.text); ts.forEachChild(n, gez); }; gez(sf);
    satirlar.push(`(/** @this {any} @param {any} event */ function (event) { ${kod} });`); yer.push(d);
  }
  const dosyaya = {}; ad.forEach(a => (dosyaya[disa.get(a)] = dosyaya[disa.get(a)] || []).push(a));
  const bas = [...Object.entries(dosyaya).map(([f, l]) => `import { ${l.join(', ')} } from './${f}';`), 'const __deger = /** @type {any} */ (0);'];
  const ekHata = turKos({ ekDosya: { 'dugmeler.js': [...bas, ...satirlar].join('\n') }, ekKok: ['dugmeler.js'] });
  for (const [n, mesaj] of ekHata['dugmeler.js'] || []) {
    const im = /^Cannot assign to '([\w$]+)' because it is an import/.exec(mesaj); if ((im && yazilir.has(im[1])) || mesaj.includes(`'"x"'`)) continue; // sayfaya açılan değişken yazılabilir; "x" değeri bilinmeyen yazıdır
    const d = yer[n - bas.length]; hatalar.push(d ? `  ✗ src/${d.dosya}:${d.satir} on${d.olay}="${d.yazi.replace(/\u0001/g, '…').slice(0, 80)}": ${mesaj}` : `  ✗ ${mesaj}`); }
  return { hatalar, ozet: `${yer.length} düğme bağı, ${ad.size} ayrı işlev`, yer };
}
/* Denetimin kendisi çalışıyor mu: bilerek bozulan düğmeyi yakalamalı */
function kendiniDene() {
  const ek = {}, hatalar = [], bek = []; const dene = (ad, f, eski, yeni, bekle) => { const m = fs.readFileSync(path.join(SRC, f), 'utf8'); if (!m.includes(eski)) return hatalar.push('  ✗ deneme güncel değil: ' + ad); ek[f] = m.replace(eski, yeni); bek.push([ad, bekle]); };
  dene('adı değişmiş işlev', 'html/sayfalar/ozel.html', 'onclick="otBugunGit()"', 'onclick="otBuguneGit()"', /otBuguneGit/);
  dene('eksik giriş', 'ogrenci/ogrenci-detayi.js', "ogDetaySinifTasi('${si.id}')", 'ogDetaySinifTasi()', /ogDetaySinifTasi.*(argument|giriş)/i);
  const h = kos({ ek }).hatalar; for (const [ad, r] of bek) if (!h.some(x => r.test(x))) hatalar.push('  ✗ yakalanmadı: ' + ad);
  return { hatalar, ozet: `${bek.length} bilerek bozulmuş düğme` };
}
module.exports = { kos, kendiniDene };
if (require.main === module) { const r = kos(); console.log(r.hatalar.length ? r.hatalar.join('\n') + `\n✗ düğme denetimi: ${r.hatalar.length} uyarı (${r.ozet})` : '✓ düğme denetimi: ' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); }
