#!/usr/bin/env node
/* TÜR DENETİMİ (static type checking):  node tools/tur-denetimi.js [--hepsi]
 * Kaynağı (src/) ÇALIŞTIRMADAN okur; src/tipler.d.ts'teki veri sözlüğüyle karşılaştırır. Uygulamaya hiçbir şey eklemez.
 *   1) SIKI klasörlerde (şimdilik hesap/) her uyarı hatadır: yanlış alan adı, sayı yerine yazı, boş kalabilecek değer, türü yazılmamış giriş
 *   2) Kaynağın TAMAMINDA: tanımsız ad, olmayan dosya ya da modülde olmayan ad, veri sözlüğünde olmayan alan
 * Yeni klasör sıkı denetime alınacaksa SIKI listesine eklenir. Ayar burada durur: src/ içine tsconfig.json KONMAZ (esbuild onu okur, çıktı değişir).
 * Aynı işlevin iki kez tanımlanmasını derleme (tools/derle.js) yakalar ve durur.
 * --hepsi: henüz sıkı denetlenmeyen klasörlerde kaç uyarı kaldığını da yazar
 * Önkoşul: cd tools && npm i --no-save typescript@6.0.3 */
const path = require('path');
const bul = ad => { try { return require(path.join(__dirname, 'node_modules', ad)); } catch (e) { return require(ad); } };
const KOK = path.resolve(__dirname, '..'), SRC = path.join(KOK, 'src');
const SIKI = ['hesap'];
const HER_YERDE = {
  2304: 'tanımsız ad', 2552: 'tanımsız ad', 2300: 'aynı ad iki kez', 2451: 'aynı ad iki kez', 2305: 'modülde olmayan ad', 2614: 'modülde olmayan ad', 2307: 'olmayan dosya',
};
// Sözlükteki kayıt türleri: bunlarda olmayan bir alanı okumak/yazmak her yerde hatadır
const KAYIT = new Set(['Ogrenci', 'Kayit', 'Sinif', 'Odeme', 'Egitmen', 'OzelPaket', 'OzelOdeme', 'OzelSeans', 'OzelDusum', 'Yoklama', 'Tatil', 'GecmisOlay', 'Donma', 'Telafi', 'ManuelKayit', 'Iade', 'DersDusum', 'GiderAyarlari', 'TarihliTutar', 'PratikKira', 'EkGider', 'EkGelir', 'Veri', 'HakSonucu', 'PayDagilimi', 'OdemeDersleri']);

function kos({ hepsi = false, ekDosya = {} } = {}) {
  const ts = bul('typescript');
  const ayar = {
    allowJs: true, checkJs: true, noEmit: true, strict: true, skipLibCheck: true, types: [], target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  };
  const ev = ts.createCompilerHost(ayar), asilOku = ev.readFile; // ekDosya: denetimin kendi testinde bozuk kaynak denemek için
  const oku = f => { const g = path.relative(SRC, path.resolve(f)).split(path.sep).join('/'); return g in ekDosya ? ekDosya[g] : asilOku(f); };
  ev.readFile = oku;
  ev.getSourceFile = (f, dil) => { const m = oku(f); return m === undefined ? undefined : ts.createSourceFile(f, m, dil, true); };
  const p = ts.createProgram([path.join(SRC, 'tipler.d.ts'), path.join(SRC, 'giris-test.js'), path.join(SRC, 'giris.js')], ayar, ev);
  const hatalar = [], kalan = {}; let dosya = 0, siki = 0;
  for (const sf of p.getSourceFiles()) {
    const ad = path.relative(SRC, sf.fileName).split(path.sep).join('/'); if (ad.startsWith('..')) continue;
    dosya++; const klasor = ad.split('/')[0], sikiMi = SIKI.includes(klasor); if (sikiMi) siki++;
    for (const d of [...p.getSyntacticDiagnostics(sf), ...p.getSemanticDiagnostics(sf)]) {
      const mesaj = ts.flattenDiagnosticMessageText(d.messageText, '\n').split('\n')[0];
      const alan = [2339, 2551].includes(d.code) && /^Property '(.+?)' does not exist on type '(\w+)'/.exec(mesaj);
      const sozlukte = alan && KAYIT.has(alan[2]) && !alan[1].startsWith('_'); // _ ile başlayan: ekranın geçici eki
      if (!sikiMi && !HER_YERDE[d.code] && !sozlukte && d.category === 1 && d.code > 2000) { kalan[klasor] = (kalan[klasor] || 0) + 1; continue; }
      const { line } = sf.getLineAndCharacterOfPosition(d.start || 0);
      hatalar.push(`  ✗ src/${ad}:${line + 1} ${sozlukte ? `${alan[2]} kaydında "${alan[1]}" alanı yok (yazım hatası mı? yeni alansa src/tipler.d.ts'e ekle)` : mesaj} [TS${d.code}]`);
    }
  }
  if (!dosya || !siki) hatalar.push('  ✗ denetlenecek dosya bulunamadı');
  const bilgi = hepsi ? ['  Henüz sıkı denetlenmeyen klasörlerde kalan uyarı: ' + Object.entries(kalan).sort((a, b) => b[1] - a[1]).map(x => x.join(' ')).join(', ')] : [];
  return { hatalar, bilgi, ozet: `${dosya} dosya, ${siki} tanesi sıkı` };
}
/* Denetimin kendisi çalışıyor mu: bilerek bozulan kaynakta uyarmalı */
function kendiniDene() {
  const fs = require('fs'), al = f => fs.readFileSync(path.join(SRC, f), 'utf8'), hatalar = [];
  const dene = (ad, f, eski, yeni, bekle) => {
    const m = al(f); if (!m.includes(eski)) return hatalar.push(`  ✗ deneme güncel değil: ${ad} (${f})`);
    const h = kos({ ekDosya: { [f]: m.replace(eski, yeni) } }).hatalar; if (!h.some(x => bekle.test(x))) hatalar.push('  ✗ yakalanmadı: ' + ad);
  };
  dene('hesapta yanlış alan adı', 'hesap/iade.js', 'od.tutar || 0) / _top', 'od.tutra || 0) / _top', /tutra/);
  dene('hesapta sayı yerine yazı', 'hesap/iade.js', 'let toplam = 0', "let toplam = ''", /iade\.js/);
  dene('ekranda yanlış alan adı', 'ana-sayfa/bekleyen-odeme-karti.js', 'k => k.ogrenciId === og.id', 'k => k.ogrenciID === og.id', /ogrenciID/);
  dene('tanımsız ad', 'hesap/kira.js', 'const iptaller = new Set(', 'const iptaller = yeniKume(', /yeniKume/);
  return { hatalar, ozet: '4 bozuk kaynak' };
}
module.exports = { kos, kendiniDene };
if (require.main === module) {
  const r = kos({ hepsi: process.argv.includes('--hepsi') });
  [...r.hatalar, ...r.bilgi].forEach(x => console.log(x));
  console.log(r.hatalar.length ? `✗ tür denetimi: ${r.hatalar.length} uyarı (${r.ozet})` : `✓ tür denetimi: ${r.ozet}`);
  process.exit(r.hatalar.length ? 1 : 0);
}
