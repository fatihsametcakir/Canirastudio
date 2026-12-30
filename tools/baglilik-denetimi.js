#!/usr/bin/env node
/* Bağlılık denetimi: src/ içinde hangi dosya hangisini kullanıyor? (teknik adı: dependency graph / architecture test)
 *   node tools/baglilik-denetimi.js            iki kural da denetlenir
 *   node tools/baglilik-denetimi.js odeme/odeme-formu.js   o dosyanın kullandıkları ve onu kullananlar
 * 1) Halka yok: A, B'yi kullanıyorsa B dolaylı yoldan da A'yı kullanamaz (circular dependency).
 * 2) Alt katman üst katmanı kullanmaz: cekirdek → dil → hesap → ortak → ekranlar.
 * Çözüm yolları src/README.md'de: ortak parça ayrı dosyaya alınır ya da ekran adıyla çizdirilir (ekraniCiz). */
const fs = require('fs'), path = require('path');
const bul = ad => { try { return require(path.join(__dirname, 'node_modules', ad)); } catch (e) { return require(ad); } };
const SRC = path.resolve(__dirname, '..', 'src');
const dosyalar = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? dosyalar(path.join(d, x.name)) : [path.join(d, x.name)]);
const yol = f => path.relative(SRC, f).split(path.sep).join('/');

function harita() {
  const acorn = bul('acorn'), G = {};
  for (const f of dosyalar(SRC).filter(f => f.endsWith('.js'))) {
    const g = G[yol(f)] = new Set();
    for (const n of acorn.parse(fs.readFileSync(f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }).body)
      if (n.source && n.source.value[0] === '.') g.add(yol(path.resolve(path.dirname(f), n.source.value)));
  }
  return G;
}
// Her halka için içindeki dosyalar (Tarjan)
function halkalar(G) {
  let i = 0; const I = {}, L = {}, yigin = [], acik = new Set(), sonuc = [];
  const gez = n => {
    I[n] = L[n] = i++; yigin.push(n); acik.add(n);
    for (const m of G[n] || []) if (!(m in I)) { gez(m); L[n] = Math.min(L[n], L[m]); } else if (acik.has(m)) L[n] = Math.min(L[n], I[m]);
    if (L[n] === I[n]) { const h = []; let w; do { w = yigin.pop(); acik.delete(w); h.push(w); } while (w !== n); if (h.length > 1 || G[n].has(n)) sonuc.push(h); }
  };
  Object.keys(G).forEach(n => n in I || gez(n));
  return sonuc;
}
// Halkadaki en kısa turu yazar: hangi bağın koparılacağı görünsün
function tur(G, halka) {
  const ic = new Set(halka); let en = null;
  for (const b of halka) { const once = { [b]: null }, sira = [b]; while (sira.length) { const n = sira.shift(); for (const m of G[n]) { if (m === b) { const y = [b]; for (let k = n; k; k = once[k]) y.unshift(k); if (!en || y.length < en.length) en = y; sira.length = 0; break; } if (ic.has(m) && !(m in once)) { once[m] = n; sira.push(m); } } } }
  return en.join(' → ');
}
const DIL = /^dil\/(ceviri|sozluk|ek-sozluk)\.js$/, VERI = /^(sube\/sube-(verisi|siniflari)|parametre\/gider-verisi)\.js$/;
const KATMAN = {
  cekirdek: t => /^cekirdek\//.test(t) || DIL.test(t),
  hesap: t => /^(hesap|cekirdek)\//.test(t) || DIL.test(t) || VERI.test(t),
  ortak: t => /^(ortak|hesap|cekirdek|ekran)\//.test(t) || DIL.test(t) || VERI.test(t) || t === 'onay/onay-durumu.js',
};
function denetle(G) {
  const b = halkalar(G).map(h => `halka (${h.length} dosya): ${tur(G, h)}`);
  for (const f in G) { const k = KATMAN[f.split('/')[0]]; if (k) for (const t of G[f]) if (!k(t)) b.push(`${f} üst katmandan alıyor: ${t}`); }
  return b;
}
function kos() {
  // Denetim kendisi çalışıyor mu? Bilerek konan halka ve ters katman yakalanmalı
  const deneme = denetle({ 'hesap/a.js': new Set(['hesap/b.js']), 'hesap/b.js': new Set(['ogrenci/c.js']), 'ogrenci/c.js': new Set(['hesap/a.js']) });
  if (deneme.length !== 2) throw new Error('bağlılık denetimi bilerek konan hatayı yakalamadı');
  const G = harita(), b = denetle(G);
  if (b.length) throw new Error('bağlılık denetimi:\n  ' + b.join('\n  '));
  return `${Object.keys(G).length} dosya, halka yok`;
}
module.exports = { kos, harita, halkalar };
if (require.main === module) {
  const f = process.argv[2];
  if (f) { const G = harita(); if (!G[f]) { console.error('dosya yok: ' + f); process.exit(1); } console.log('Kullandıkları:\n  ' + [...G[f]].sort().join('\n  ') + '\nOnu kullananlar:\n  ' + Object.keys(G).filter(x => G[x].has(f)).sort().join('\n  ')); }
  else try { console.log('✓ bağlılık denetimi: ' + kos()); } catch (e) { console.error('✗ ' + e.message); process.exit(1); }
}
