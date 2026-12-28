// Fatih 28 Aralık 15:03 (Rusça, telefon ekran görüntüsü): Aktif/Pasif/Donuk sekmelerinde yazı kutuda kesiliyordu.
// 360px + telefondaki gibi GENİŞ yazı tipiyle EN/RU'da düğme, hap ve sekmelerde kesilen yazı aranır (teknik adı: text truncation test).
const { tarayici, sayfaAc } = require('./ortak'); const { veriKur } = require('./duman');
const tara = () => { const out = []; document.querySelectorAll('button,.btn,.badge,.bil-hap,.og-seg>*,.sg-chip,.grp-seg-btn,.sd-hap,.cs-menu').forEach(e => {
  if (!e.offsetParent || !e.textContent.trim() || e.closest('.bottom-nav,#toast-container')) return; const c = getComputedStyle(e), q = e.getBoundingClientRect(); if (q.right < 2 || q.left > innerWidth - 2) return;
  const r = document.createRange(); r.selectNodeContents(e); const g = r.getBoundingClientRect().width, yer = e.clientWidth || q.width; if (c.whiteSpace === 'nowrap' && g > yer + 1.5 && c.textOverflow !== 'ellipsis') out.push(`"${e.textContent.trim().slice(0, 40)}" yazı ${Math.round(g)} > kutu ${Math.round(yer)}`); }); return [...new Set(out)]; };
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try {
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await p.addStyleTag({ content: '*{font-family:"DejaVu Serif","Noto Serif",serif!important}' });
    await p.evaluate(() => { _poll = () => { }; }); await p.evaluate(veriKur);
    await p.evaluate(() => { for (let i = 0; i < 160; i++) S.ogrenciler.push({ id: 'ek' + i, ad: 'Ek' + i, soyad: 'S', durum: i % 3 ? 'pasif' : 'aktif', cinsiyet: i % 2 ? 'k' : 'e' }); });
    const sayfalar = await p.evaluate(() => [...document.querySelectorAll('.page')].map(x => x.id.replace('pg-', '')));
    for (const dil of ['ru', 'en']) { await p.evaluate(d => { LANG = d; applyLang(); renderAll(); }, dil);
      for (const s of sayfalar) { await p.evaluate(x => { try { showPage(x); } catch (e) { } if (x === 'ogrenciler') renderOgrenciler(); }, s); await p.waitForTimeout(700); n++; (await p.evaluate(tara)).forEach(x => H.push(`  ✗ ${dil} ${s}: ${x}`));
        if (s === 'ogrenciler') { const e = await p.evaluate(() => [...document.querySelectorAll('#og-seg-durum button')].map(x => [x.firstChild.nodeValue.trim(), parseFloat(getComputedStyle(x).fontSize)])); const bek = dil === 'ru' ? ['Актив.', 'Неакт.', 'Замор.', 'Все'] : ['Active', 'Inactive', 'Frozen', 'All']; if (e.map(x => x[0]).join() !== bek.join()) H.push(`  ✗ ${dil} durum sekmeleri: ${e.map(x => x[0])}`); if (e.some(x => x[1] < 9)) H.push(`  ✗ ${dil} durum sekmeleri okunmayacak kadar küçük: ${e.map(x => x[1])}`); } } }
    const ek = await p.evaluate(() => { if (typeof ogrenciAdet !== 'function') return ['yok', 'yok', 'yok']; const f = d => { LANG = d; return [1, 2, 4, 5, 11, 12, 21, 22, 25, 111].map(ogrenciAdet).join('|'); }, r = [f('ru'), f('en'), f('tr')]; LANG = 'tr'; return r; });
    if (ek[0] !== '1 ученик|2 ученика|4 ученика|5 учеников|11 учеников|12 учеников|21 ученик|22 ученика|25 учеников|111 учеников' || !ek[1].startsWith('1 student|2 students') || !ek[2].startsWith('1 öğrenci|2 öğrenci')) H.push('  ✗ öğrenci sayısı eki: ' + ek.join(' / '));
    p.hatalar.forEach(x => H.push('  ✗ sayfa hatası: ' + x));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} ekran, 360px, geniş yazı tipi, EN/RU` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
