// Asistan paneli ekranı: telafi dersi kartı (Fatih 25 Aralık 15:43) ve şifre değiştirme penceresi (15:44); 360px, TR/EN/RU, koyu/açık
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    for (const dil of ['tr', 'en', 'ru']) for (const tema of ['varsayilan', 'white']) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }), et = `${dil}/${tema}`; await bugunKur(p, '2026-12-25');
      const r = await p.evaluate(async ([d, t]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t); AS_TOKEN = 'x'; window.__CAG = [];
        const o = [{ id: 'a', ad: 'Ayşe', soyad: 'Kaya', cinsiyet: 'k' }, { id: 'b', ad: 'Ali', soyad: 'Veli', cinsiyet: 'e' }];
        const s = (id, ad, saat, telafi) => ({ id, ad, saat, telafi, egitmenler: ['Fatih Samet ÇAKIR'], durum: 'acik', alindi: false, gelenler: [], ogrenciler: o });
        asApi = async (i, e) => { __CAG.push([i, e]); if (i === 'a_sifre') { if (e.eski === 'yanlis') throw new Error(asSrvMsg('Mevcut şifre hatalı.')); return { ok: true }; }
          return { tarih: '2026-12-25', ad: 'Deniz', siniflar: [s('1', 'Can & Ira Çarşamba 20.00', '19:30', { ek: false, saat: '19:30' }), s('2', 'Fatih & Sidar Cuma 20.00', '20:00', null), s('2~21:00', 'Fatih & Sidar Cuma 20.00', '21:00', { ek: false, saat: '21:00' }), s('3', 'Can & Ira Cuma 21.00', '21:00', null)] }; };
        asistanBaslat(); await new Promise(r => setTimeout(r, 900));
        const k = i => document.getElementById('as-k-' + i), ek = document.getElementById('asistan-screen');
        const ust = [...ek.querySelectorAll('.portal-header button')].map(x => x.getBoundingClientRect()), marka = ek.querySelector('.portal-marka').getBoundingClientRect();
        return { alt: [1, '2~21:00', 3].map(i => k(i).querySelector('.as-orta').textContent), saat: [1, '2~21:00', 3].map(i => k(i).querySelector('.as-saat').textContent), telafiGorunur: [1, '2~21:00'].every(i => { const e = k(i).querySelector('.as-telafi').getBoundingClientRect(), a = k(i).querySelector('.as-orta').getBoundingClientRect(); return e.width > 0 && e.right <= a.right + 1; }),
          tasma: ek.scrollWidth > 360, ustTasma: ust.some(x => x.right > 360 || x.left < marka.right - 1), ustBin: ust.some((x, i) => i && x.left < ust[i - 1].right - 1), sifre: typeof asSifreModal === 'function' };
      }, [dil, tema]);
      const ad = { tr: 'Telafi Dersi', en: 'Make-up Lesson', ru: 'Отработка' }[dil];
      ok(r.alt[0].includes(ad) && !r.alt[0].includes('19:30'), et + ' telafi yazısı: ' + r.alt[0]); ok(r.alt[1].includes(ad) && r.saat[1] === '21:00', et + ' 2. saat: ' + r.alt[1]); ok(!r.alt[2].includes(ad), et + ' normal derste telafi yazıyor');
      ok(r.saat[0] === '19:30', et + ' telafi saati'); ok(r.telafiGorunur, et + ' telafi yazısı kesik'); ok(!r.tasma && !r.ustTasma && !r.ustBin, et + ' taşma ' + JSON.stringify(r));
      if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}.png` });
      { // Yazılı 'Şifre Değiştir' düğmesi her zaman görünür, tek satır (Fatih 25 Aralık 17:46); ilk girişte gizli
        const d = await p.evaluate(() => { const olc = () => { const b = document.getElementById('as-sifre-btn'), q = b.getBoundingClientRect(), s = document.getElementById('as-selam').getBoundingClientRect(); return { m: b.textContent, h: q.height, sag: q.right, bin: s.right > q.left + 1, kes: b.scrollWidth > b.clientWidth + 1 }; }; const o = olc(); AS.ad = 'Muhammed Alperen Karaosmanoğlu'; asRender(); return new Promise(c => setTimeout(() => { const u = olc(); AS_ILKG = true; asRender(); const g = document.getElementById('as-sifre-btn').offsetWidth; AS_ILKG = false; AS.ad = 'Deniz'; document.getElementById('as-icerik').__ilk = null; asRender(); c({ o, u, g }); }, 600)); });
        const ad2 = { tr: 'Şifre Değiştir', en: 'Change Password', ru: 'Изменить пароль' }[dil];
        for (const x of [d.o, d.u]) ok(x.m.includes(ad2) && x.h <= 36 && x.h >= 28 && x.sag <= 345 && !x.bin && !x.kes, et + ' şifre düğmesi ' + JSON.stringify(x)); ok(d.g === 0, et + ' ilk girişte düğme görünüyor');
      }
      if (r.sifre) {
        await p.click('#asistan-screen button[onclick="asSifreModal()"]'); await p.waitForTimeout(400);
        const dene = async (e, y, t) => { await p.fill('#ass-eski', e); await p.fill('#ass-yeni', y); await p.fill('#ass-tekrar', t); await p.click('#ass-kaydet'); await p.waitForTimeout(200);
          return p.evaluate(() => ({ acik: document.getElementById('m-kayit-islem').classList.contains('open'), gonderi: __CAG.filter(x => x[0] === 'a_sifre').length })); };
        const g = await p.evaluate(() => { const s = document.querySelector('#m-kayit-islem .sheet'), B = [...s.querySelectorAll('button')]; return { ne: [s.scrollWidth, s.clientWidth, B.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent + x.scrollWidth + '/' + x.clientWidth)], tasma: s.scrollWidth > s.clientWidth + 1 || B.some(x => x.offsetWidth > 60 && x.scrollWidth > x.clientWidth + 1), metin: s.textContent }; });
        ok(!g.tasma, et + ' pencere taşıyor ' + JSON.stringify(g.ne)); if (dil !== 'tr') ok(!/[ğşıİ]/.test(g.metin), et + ' Türkçe kaldı: ' + g.metin);
        if (resim) await p.screenshot({ path: `${resim}_s_${dil}_${tema}.png` });
        let x = await dene('', 'yeni123', 'yeni123'); ok(x.acik && !x.gonderi, et + ' eski şifre boşken gönderdi');
        x = await dene('eski', '123', '123'); ok(x.acik && !x.gonderi, et + ' kısa şifre'); x = await dene('eski', 'yeni123', 'yeni124'); ok(x.acik && !x.gonderi, et + ' eşleşmeyen şifre');
        x = await dene('yanlis', 'yeni123', 'yeni123'); ok(x.acik && x.gonderi === 1, et + ' yanlış eski şifrede pencere kapandı'); x = await dene('eski', 'yeni123', 'yeni123'); ok(!x.acik && x.gonderi === 2, et + ' doğru şifrede kapanmadı');
      }
      H.push(...p.hatalar.map(x => `  ✗ ${et} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2], resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
