// Sınıf Detayları'nda '(Ödenmemiş eğitmen tutarı: 5.308 ₺)' tek satır, kutudan taşmaz (Fatih 25 Aralık 15:33: ₺ alt satıra düşüyordu)
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try {
    for (const dil of ['tr', 'en', 'ru']) for (const tema of ['varsayilan', 'white']) for (const tutar of [5308, 125308, 1250000]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }), et = `${dil}/${tema}/${tutar}`; await bugunKur(p, '2026-12-25');
      // gerçek yazı tipi ölçüsünden payla: harf aralığı biraz genişletilir
      await p.addStyleTag({ content: '.eg-odenmemis{letter-spacing:.35px}' });
      const r = await p.evaluate(async ([d, t, m]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t);
        S.egitmenler = [{ id: 'e', ad: 'Fatih Samet ÇAKIR', basEgitmen: false }, { id: 'e2', ad: 'Sidoş' }]; S.ogrenciler = [{ id: 'a', ad: 'A', soyad: 'B', durum: 'aktif' }];
        S.siniflar = [{ id: 's', ad: 'Fatih & Sidar Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', paket: 1500, egitmenId: 'e', egitmen2Id: 'e2', asistanPct: 30, donemBaslangic: '2026-06-05', acilisTarihi: '2026-06-05', kayitlar: [{ ogrenciId: 'a', tip: 'paket' }] }];
        S.odemeler = [{ id: 'p', ogrenciId: 'a', sinifId: 's', tutar: 17800, tarih: '2026-12-04', odTip: 'aylik', aylar: ['d6'], olusturma: 1 }]; egOdenmemisToplam = () => m;
        openSinifDetaylari(); await new Promise(r => setTimeout(r, 1500)); const B = () => { const k = document.querySelector('#pg-sinif-detaylari .gr-kart-baslik .eg-odenmemis'); if (!k) return null; const s = k.querySelector('.tek-satir-sigdir') || k, a = document.createRange(); a.selectNodeContents(s);
          return { satir: new Set([...a.getClientRects()].map(x => Math.round(x.top / 6))).size, tasma: s.scrollWidth > s.clientWidth + 1, kart: k.getBoundingClientRect().right > k.closest('.gr-kart-baslik').lastElementChild.getBoundingClientRect().left + 1, metin: s.textContent, punto: parseFloat(getComputedStyle(s).fontSize) }; };
        return B(); }, [dil, tema, tutar]);
      n++; if (!r) H.push(`  ✗ ${et} etiket çizilmedi`); else { if (r.satir !== 1 || r.tasma || r.kart) H.push(`  ✗ ${et} ${JSON.stringify(r)}`); if (!/₺\)$/.test(r.metin)) H.push(`  ✗ ${et} ₺ yok: ${r.metin}`); if (r.punto < 7.5) H.push(`  ✗ ${et} yazı çok küçük: ${r.punto}`); if (dil !== 'tr' && /Ödenmemiş/.test(r.metin)) H.push(`  ✗ ${et} Türkçe: ${r.metin}`); }
      H.push(...p.hatalar.map(x => `  ✗ ${et} ${x}`)); if (resim && tutar === 5308) await p.screenshot({ path: `${resim}_${dil}_${tema}.png` }); if (process.env.AYRINTI) console.log(et, JSON.stringify(r)); await p.context().close();
    }
    // Eksi kâr notu nedeni doğru söyler (Fatih 26 Aralık 02:13): 27.600−19.600−5.342=2.658 kaldı, 5.308 eğitmen ödemesi −2.650 yaptı
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 });
    const z = await p.evaluate(() => { const d = { sinifGelir: 27600, kira: 19600, pratikPay: 5342, bolunenPay: 0, basEgitmenKar: -2650 }; return ['tr', 'en', 'ru'].map(l => { LANG = l; return [zararNotu(d), /591 ₺.*30.000 ₺/.test(zararNotu({ ...d, sinifGelir: 24350, pratikPay: 5341, hakedis: 30000, basEgitmenKar: -591, donemIdx: '2026-12' })), !/değildir|Not a loss|не убыток/.test(zararNotu({ ...d, sinifGelir: 24350, pratikPay: 5341, hakedis: 24000, basEgitmenKar: -591, donemIdx: '2026-12' }))]; }); });
    n += 3; if (z[0][0] !== '(2.650 ₺ önceki aylarda giren paradan karşılandı)') H.push('  ✗ eksi notu ' + z[0][0]);
    z.forEach((x, i) => { if (!/2.650 ₺/.test(x[0]) || !x[1] || !x[2] || (i && /[ğış]/.test(x[0]))) H.push('  ✗ eksi notu ' + JSON.stringify(x)); }); await p.context().close();
    // Pratik payının parantezi gerçek tutarı verir: 3 saat × 400 × 4 Cumartesi = 4.800 (Fatih 26 Aralık 03:05)
    { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-31');
      const r = await p.evaluate(() => { const c = (id, x) => ({ id, ad: id, durum: 'aktif', acilisTarihi: '2026-01-02', donemBaslangic: '2026-01-02', kayitlar: [], ...x }), bas = new Date(2026, 11, 1), bit = new Date(2026, 11, 31), T = pay => pratikHesapNot(S.siniflar[0], bas, bit, 48000, pay).replace(/<[^>]*>/g, '').trim(); LANG = 'tr';
        S.siniflar = [c('a'), c('b'), c('c'), c('d')]; const o = [T(bolunmusPay(S.siniflar[0], bas, bit, 48000)), T(9999)]; S.siniflar = [c('a'), c('b', { acilisTarihi: '2026-12-22', donemBaslangic: '2026-12-22' })]; const g = sinifAcikGun(S.siniflar[0], bas, bit), h = sinifAcikGun(S.siniflar[1], bas, bit), q = bolunmusPay(S.siniflar[0], bas, bit, 48000); return [...o, T(q), g, h, q]; });
      const yeni = await p.evaluate(() => typeof pratikCmtPay === 'function'); // Cumartesi kuralı: parantezi pratik-cumartesi.js denetler
      n++; if (yeni ? r[0] !== '(4 Cumartesi × 12.000 ÷ 4 sınıf)' || r[1] !== '' : r[0] !== '(48.000 ÷ 4 sınıf)' || r[1] !== '' || r[2] !== `(48.000 × ${r[3]} ÷ ${r[3] + r[4]} gün)` || Math.abs(48000 * r[3] / (r[3] + r[4]) - r[5]) > 1) H.push('  ✗ pratik parantezi ' + JSON.stringify(r)); if (process.env.AYRINTI) console.log(r); await p.context().close(); }
    // Kart iki kutu: Eğitmen Hak Edişi (dönem) + Ay Kasası; her kutuda satırların toplamı sonucu verir (Fatih 26 Aralık 02:39)
    for (const dil of ['tr', 'en', 'ru']) for (const [ad, ek, tutar, kutu] of [['iki asistan', { egitmenId: 'e', egitmen2Id: 'e2', asistanPct: 50, asistan2Pct: 50 }, 28200, 2], ['asistan %30', { egitmenId: 'e', asistanPct: 30 }, 60000, 2], ['baş + asistan', { egitmenId: 'b', egitmen2Id: 'e2', asistan2Pct: 20 }, 1250000, 2], ['yalnız baş', { egitmenId: 'b' }, 28200, 1], ['baş, yetmeyen', { egitmenId: 'b' }, 20000, 1], ['iki baş, yetmeyen', { egitmenId: 'b', egitmen2Id: 'b2' }, 20000, 1], ['iki dönem', { egitmenId: 'e', asistanPct: 30, donemBaslangic: '2026-11-03', gun: 'Salı', acilisTarihi: '2026-11-03' }, 60000, 3]]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 900 }); await bugunKur(p, '2026-12-31');
      const r = await p.evaluate(async ([l, ek, tutar]) => {
        _poll = () => {}; LANG = l; applyLang(); window.sinifKiraTarihte = () => 19600; window.pratikKiraTarihte = () => ({ saat: 3, saatlikUcret: 400 });
        S.egitmenler = [{ id: 'b', ad: 'Can', basEgitmen: true }, { id: 'b2', ad: 'Irina', basEgitmen: true }, { id: 'e', ad: 'Fatih Samet' }, { id: 'e2', ad: 'Sidoş' }]; S.ogrenciler = [{ id: 'a', ad: 'A', soyad: 'B', durum: 'aktif' }];
        S.siniflar = [{ id: 's', ad: 'Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-11-27', acilisTarihi: '2026-11-27', kayitlar: [{ ogrenciId: 'a', tip: 'paket' }], ...ek }];
        S.odemeler = [1, 2, 3].map(i => ({ id: 'q' + i, ogrenciId: 'a', sinifId: 's', tutar, tarih: ['2026-11-03', '2026-12-01', '2026-12-31'][ek.donemBaslangic ? i - 1 : i - 1], odTip: 'aylik', aylar: ['d' + i], zincirDevam: true, olusturma: i })); if (!ek.donemBaslangic) S.odemeler = [{ ...S.odemeler[0], tarih: '2026-11-27' }, { ...S.odemeler[1], tarih: '2026-12-25' }];
        GIDER_RAPOR_ACIK.add('s'); openSinifDetaylari(); await new Promise(r => setTimeout(r, 1300));
        const say = x => { const m = x.replace(/[^\d−-]/g, '').replace('−', '-'); return Number(m); }, son = x => { const y = [...x.querySelectorAll('b,span')].filter(e => !e.children.length && /₺/.test(e.textContent)).pop() || x, m = y.textContent.match(/([−-]?[\d.,\s\u00a0\u202f]+)₺/g); return m ? say(m[m.length - 1]) : null; };
        return [...document.querySelectorAll('#pg-sinif-detaylari .hs-kutu')].map(k => ({ v: [...k.querySelectorAll('.gider-satir')].map(s => ({ n: son(s), top: s.classList.contains('hs-top') })), tas: [...k.querySelectorAll('*')].some(e => e.getBoundingClientRect().right > k.getBoundingClientRect().right + 1), m: k.innerText })); }, [dil, ek, tutar]);
      const et = `${dil} ${ad}`; n++; if (r.length !== kutu) H.push(`  ✗ ${et} kutu sayısı ${r.length}, beklenen ${kutu}`);
      r.forEach((k, i) => { if (k.tas) H.push(`  ✗ ${et} taşma`); if (dil !== 'tr' && /[ğışŞİ]|Kira|Kalan|Dönem/.test(k.m.replace(/Sidoş/g, ''))) H.push(`  ✗ ${et} Türkçe: ${k.m}`);
        const v = k.v.map(x => x.n), t = (a) => a.reduce((x, y) => x + y, 0);
        if (i === r.length - 1) { if (Math.abs(t(v.slice(0, -1)) - v[v.length - 1]) > 1) H.push(`  ✗ ${et} kasa ${v}`); }
        else { const kal = k.v.findIndex(x => x.top); if (Math.max(0, t(v.slice(0, kal))) !== v[kal] || v[kal] - t(v.slice(kal + 1, -1)) !== v[v.length - 1]) H.push(`  ✗ ${et} dönem ${v}`); } });
      if (process.env.AYRINTI) console.log(et, r.map(k => k.v.map(x => x.n).join(' '))); H.push(...p.hatalar.map(x => `  ✗ ${et} ${x}`)); await p.context().close();
    }
    // Eğitmene pay çıkmayan dönem de görünür: ne toplandı, ne kadar daha gerekiyor (Fatih 30 Aralık 13:30). Gider: 19.600 × 12 ÷ 13 = 18.092 + pratik 4 × 8.400 = 33.600 (tek sınıf) = 51.692
    for (const dil of ['tr', 'en', 'ru']) for (const tema of ['white', 'varsayilan']) for (const [ad, bugun, ay, tutar, durum, bek] of [['süren', '2026-12-30', '2027-01', 50000, 'aktif', ['50.000', '1.692', 'daha gerekiyor']], ['süren, ödeme yok', '2026-12-30', '2027-01', 0, 'aktif', ['0', '51.692', 'daha gerekiyor']], ['biten', '2027-01-25', '2027-01', 50000, 'aktif', ['50.000', '1.692', 'çıkmadı']], ['başlamamış', '2026-12-30', '2027-02', 0, 'aktif', null], ['kapalı sınıf', '2026-12-30', '2027-01', 50000, 'pasif', null], ['pay çıkan', '2026-12-30', '2027-01', 60000, 'aktif', null]]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 900 }), et = `${dil}/${tema} ${ad}`; await bugunKur(p, bugun);
      const r = await p.evaluate(async ([l, t, ay, tutar, durum]) => { _poll = () => {}; LANG = l; applyLang(); temaUygula(t); window.sinifKiraTarihte = () => 19600; window.pratikKiraTarihte = () => ({ saat: 6, saatlikUcret: 1400 });
        S.egitmenler = [{ id: 'e', ad: 'Fatih' }, { id: 'e2', ad: 'Sidoş' }]; S.ogrenciler = [{ id: 'a', ad: 'A', soyad: 'B', durum: 'aktif' }]; S.siniflar = [{ id: 's', ad: 'Cuma 20.00', gun: 'Cuma', saat: '20:00', durum, egitmenId: 'e', egitmen2Id: 'e2', asistanPct: 50, asistan2Pct: 50, donemBaslangic: '2026-12-25', acilisTarihi: '2026-12-25', kayitlar: [{ ogrenciId: 'a', tip: 'paket' }] }];
        S.odemeler = tutar ? [{ id: 'q', ogrenciId: 'a', sinifId: 's', tutar, tarih: '2026-12-25', odTip: 'aylik', aylar: ['d1'], zincirDevam: true, olusturma: 1 }] : [];
        document.body.insertAdjacentHTML('beforeend', '<div id="dnm" style="width:300px;position:fixed;top:0;z-index:99999;background:var(--surface)">' + egDonemBlokHtml(S.siniflar[0], ay) + '</div>'); await new Promise(z => setTimeout(z, 600)); const k = document.querySelector('#dnm .hs-payyok');
        return { pay: document.querySelectorAll('#dnm .hs-kutu').length, yok: k && { m: k.innerText, tas: [...k.querySelectorAll('*')].some(e => e.getBoundingClientRect().right > k.getBoundingClientRect().right + 1), t: [...k.querySelectorAll('.gider-satir>b,.gider-satir>:last-child')].map(x => Number(x.textContent.replace('−', '-').replace(/[^\d-]/g, ''))) } }; }, [dil, tema, ay, tutar, durum]);
      n++; if (!bek) { if (r.yok) H.push(`  ✗ ${et}: kutu çıkmamalı`); if (ad === 'pay çıkan' && r.pay !== 1) H.push(`  ✗ ${et}: hak ediş kutusu yok`); }
      else if (!r.yok) H.push(`  ✗ ${et}: kutu yok`);
      else { const rk = x => x.replace(/[.,\s\u00a0\u202f]/g, ''), not = rk(r.yok.m); if (!not.includes(rk(bek[0]) + '₺') || !not.includes(rk(bek[1]) + '₺')) H.push(`  ✗ ${et}: rakam ${r.yok.m}`); if (dil === 'tr' && !r.yok.m.includes(bek[2])) H.push(`  ✗ ${et}: metin ${r.yok.m}`); if (dil !== 'tr' && /[ğışŞİ]|Dönem|Kira|Aralık/.test(r.yok.m)) H.push(`  ✗ ${et}: Türkçe ${r.yok.m}`); if (r.yok.tas) H.push(`  ✗ ${et}: taşma`); if (r.yok.t[r.yok.t.length - 1] !== 0) H.push(`  ✗ ${et}: pay ${r.yok.t}`); }
      if (resim && ad === 'süren') await p.screenshot({ path: `${resim}_pay_${dil}_${tema}.png` }); H.push(...p.hatalar.map(x => `  ✗ ${et} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2], resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
