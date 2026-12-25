// Yönetim → Yoklama ve Takvim'de telafi dersi (Fatih 25 Aralık 16:35 'canlıda hâlâ telafi dersini göremiyorum'); 360px, TR/EN/RU
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['en', 'white'], ['ru', 'white']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }), ad = { tr: 'Telafi Dersi', en: 'Make-up Lesson', ru: 'Отработка' }[dil]; await bugunKur(p, '2026-12-25');
      await p.evaluate(([d, t]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t);
        S.ogrenciler = [{ id: 'o', ad: 'Ayşe', soyad: 'Kaya', durum: 'aktif' }]; S.egitmenler = [{ id: 'e', ad: 'Fatih Samet ÇAKIR' }]; S.yoklamalar = []; S.ogrenciGecmisi = []; S.tatiller = [];
        const s = (id, ad, gun, saat, x) => ({ id, ad, gun, saat, durum: 'aktif', egitmenId: 'e', donemBaslangic: '2026-11-02', acilisTarihi: '2026-11-02', kayitlar: [{ ogrenciId: 'o', tip: 'paket' }], ...x });
        S.siniflar = [s('ayri', 'Can & Ira Çarşamba 20.00', 'Çarşamba', '20:00', { telafiler: [{ id: 't', tarih: '2026-12-25', saat: '18:30', tur: 'ayri' }] }), s('blok', 'Fatih & Sidar Cuma 20.00', 'Cuma', '20:00', { telafiler: [{ id: 't', tarih: '2026-12-25', saat: '21:00', tur: 'blok' }] }),
          s('duz', 'Mert Cuma 21.00', 'Cuma', '21:00', {}), s('iptel', 'Zeynep Cuma 19.00', 'Cuma', '19:00', { iptalTarihleri: ['2026-12-25'], telafiler: [{ id: 't', tarih: '2026-12-25', saat: '22:00', tur: 'ayri' }] }), s('ipt', 'Kemal Cuma 17.00', 'Cuma', '17:00', { iptalTarihleri: ['2026-12-25'] }),
          s('baska', 'Selin Salı 20.00', 'Salı', '20:00', { telafiler: [{ id: 't', tarih: '2026-12-26', saat: '18:30', tur: 'ayri' }] }), s('kapali', 'Derya Salı', 'Salı', '20:00', { durum: 'pasif', telafiler: [{ id: 't', tarih: '2026-12-25', saat: '18:30' }] })];
      }, [dil, tema]);
      const oku = sec => p.evaluate(s => [...document.querySelectorAll(s + ' .yk-kart')].map(k => ({ ad: k.querySelector('.yk-ad').textContent.replace('🚫', '').trim(), saat: k.querySelector('.yk-saat').textContent, tel: (k.querySelector('.yk-telafi') || {}).textContent || '', tik: k.getAttribute('onclick') || '', tasma: k.getBoundingClientRect().right > 360 || [...k.querySelectorAll('.yk-telafi,.badge')].some(x => x.scrollWidth > x.clientWidth + 1) })), sec);
      const bak = (L, yer, tatil) => {
        const k = a => L.find(x => x.ad.startsWith(a)) || {}, et = `${dil} ${yer}`;
        ok(k('Can & Ira').saat === '18:30' && k('Can & Ira').tel === ad && /yoklamaAlBaslat/.test(k('Can & Ira').tik), et + ' ayrı gün telafi ' + JSON.stringify(L));
        ok(tatil ? k('Fatih').saat === '21:00' && k('Fatih').tel === ad : k('Fatih').saat === '20:00' && k('Fatih').tel === ad + ' 21:00', et + ' 2. saat ' + JSON.stringify(k('Fatih')));
        ok(k('Zeynep').saat === '22:00' && k('Zeynep').tel === ad, et + ' iptal gününe telafi'); ok(!k('Selin').ad && !k('Derya').ad, et + ' yanlış sınıf'); ok(!L.some(x => x.tasma), et + ' taşma');
      };
      await p.evaluate(() => { YOK_SEC_TARIH = '2026-12-25'; showPage('yoklama'); renderYoklama(); }); await p.waitForTimeout(1300); let L = await oku('#yoklama-content'); bak(L, 'yoklama'); ok(L.length === 5 && !(L.find(x => x.ad.startsWith('Mert')) || { tel: 'yok' }).tel, dil + ' yoklama kart sayısı ' + JSON.stringify(L));
      if (resim) await p.screenshot({ path: `${resim}_${dil}_yoklama.png` });
      await p.evaluate(() => { S.tatiller = [{ id: 't', tarih: '2026-12-25', ad: 'Tatil' }]; renderYoklama(); }); await p.waitForTimeout(300); L = await oku('#yoklama-content'); bak(L, 'tatilde yoklama', true); ok(L.length === 3, dil + ' tatilde yalnız telafiler ' + L.length);
      await p.evaluate(() => { S.tatiller = []; TAK_SEL_GUN = '2026-12-25'; showPage('takvim'); renderTakvim(); }); await p.waitForTimeout(1300); L = await oku('#takvim-gun-detay'); bak(L, 'takvim'); ok(L.length === 4 && L[0].saat === '18:30', dil + ' takvim sırası ' + JSON.stringify(L.map(x => x.saat)));
      if (resim) await p.screenshot({ path: `${resim}_${dil}_takvim.png`, fullPage: true });
      await p.evaluate(() => yoklamaAlBaslat('ayri', '2026-12-25')); await p.waitForTimeout(400); ok(await p.locator('.yal-cb').count() === 1, dil + ' yoklama listesi');
      H.push(...p.hatalar.map(x => `  ✗ ${dil} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2], resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); }).catch(e => { console.error(e.message); process.exit(1); });
