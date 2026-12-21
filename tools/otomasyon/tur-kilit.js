// Kayıt türü kilidi (Fatih 22 Aralık): paketinde dersi olanda anahtar soluk, dokunma/kaydırma/klavye/doğrudan çağrı onay penceresi açmaz, uyarı çıkar;
// paketi bitmiş ve tek ders kaydında anahtar çalışır (onay penceresi açılır). TR/EN/RU × koyu/açık metin taşması.
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = [];
  try {
    const p = await sayfaAc(b, dosya); await bugunKur(p, '2026-12-17');
    await p.evaluate(() => {
      const K = (o, tip) => ({ id: 'k' + o, ogrenciId: o, tip, hak: 4 });
      S.ogrenciler = ['o1', 'o2', 'o3'].map(id => ({ id, ad: 'Ad ' + id, soyad: 'T', tel: '5' + id, durum: 'aktif' })); S.ogrenciGecmisi = []; S.tatiller = []; S.yoklamalar = [];
      S.siniflar = [{ id: 's1', ad: 'Sınıf', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', kayitlar: [K('o1', 'paket'), K('o2', 'paket'), K('o3', 'tekders')] }];
      const od = (o, tarih) => ({ id: 'p' + o, ogrenciId: o, sinifId: 's1', tarih, tutar: 3500, yontem: 'nakit', odTip: 'aylik', tip: 'grup', zincirDevam: true, olusturma: 1, aylar: [tarih.slice(0, 7)] });
      S.odemeler = [od('o1', '2026-12-02'), od('o2', '2026-11-04')]; // o1: 1 ders kaldı; o2: paketi bitmiş, eksi
      window.__u = []; window.showToast = m => { __u.push(m); };
    });
    const dene = async (o, nasil) => {
      await p.evaluate(o => { closeModal('m-confirm'); __u.length = 0; openKayitIslem('s1', 'k' + o); document.getElementById('kt-sw').scrollIntoView({ block: 'center' }); }, o); await p.waitForTimeout(150);
      const r = await p.evaluate(() => { const r = document.getElementById('kt-sw').getBoundingClientRect(); return [r.left, r.top + r.height / 2, r.width]; });
      const bas = await p.evaluate(() => document.getElementById('kt-sw').style.getPropertyValue('--p'));
      if (nasil === 'dokun') await p.mouse.click(r[0] + r[2] * .75, r[1]);
      if (nasil === 'kaydir') { await p.mouse.move(r[0] + r[2] * .25, r[1]); await p.mouse.down(); await p.mouse.move(r[0] + r[2] * .8, r[1], { steps: 6 }); await p.mouse.up(); }
      if (nasil === 'klavye') { await p.focus('#kt-sw'); await p.keyboard.press('ArrowRight'); }
      if (nasil === 'cagri') await p.evaluate(() => kayitTipDegistir());
      await p.waitForTimeout(250);
      return p.evaluate(bas => { const s = document.getElementById('kt-sw'); return { soluk: s.classList.contains('kt-kilit'), onay: document.getElementById('m-confirm').classList.contains('open'), uyari: __u.length, kaydi: s.style.getPropertyValue('--p') !== bas }; }, bas);
    };
    for (const n of ['dokun', 'kaydir', 'klavye', 'cagri']) { const r = await dene('o1', n); if (!r.soluk || r.onay || r.uyari !== 1 || r.kaydi) hatalar.push(`  ✗ dersi olan, ${n}: ${JSON.stringify(r)}`); }
    for (const o of ['o2', 'o3']) { const r = await dene(o, 'dokun'); if (r.soluk || !r.onay || r.uyari) hatalar.push(`  ✗ ${o === 'o2' ? 'paketi bitmiş' : 'tek ders'}: ${JSON.stringify(r)}`); }
    for (const dil of ['tr', 'en', 'ru']) for (const tema of ['varsayilan', 'white']) {
      const s = await p.evaluate(async ([d, t]) => { closeModal('m-confirm'); LANG = d; applyLang(); temaUygula(t); openKayitIslem('s1', 'ko1'); await new Promise(r => setTimeout(r, 300));
        const n = document.querySelector('#m-kayit-islem .kt-not'); return [...document.querySelectorAll('#m-kayit-islem .kt-not,#m-kayit-islem .kt-ktxt')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length || (d !== 'tr' && /[ğşı]/.test(n.textContent)); }, [dil, tema]);
      if (s) hatalar.push(`  ✗ ${dil}/${tema}: taşma ya da çevrilmemiş not`);
    }
    if (p.hatalar.length) hatalar.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar, ozet: 'dokunma, kaydırma, klavye' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : 'tamam'); process.exit(r.hatalar.length ? 1 : 0); });
