// Gider Raporu: 'Eğitmenler İçin Ayrılacak Para' kartı (Fatih 28 Aralık 22:34): metin doğru, tutar tarihle değil ödemeyle değişir, üç dil, taşma yok
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }), o = {};
    for (const [gun, dil, acik] of [['2026-12-28', 'tr', 0], ['2026-12-28', 'tr', 1], ['2026-12-28', 'ru', 1], ['2026-12-28', 'en', 0], ['2026-12-30', 'tr', 0]]) { await bugunKur(p, gun);
      const r = await p.evaluate(async ([dil, acik]) => {
        _poll = () => { }; GIDER_AYARLARI_YUKLENDI = true; giderAyarlariTazele = async () => false; LANG = dil; applyLang(); temaUygula(acik ? 'white' : 'varsayilan');
        S.egitmenler = [{ id: 'c', ad: 'Can', basEgitmen: true }, { id: 'f', ad: 'Fatih' }, { id: 's', ad: 'Sidar' }];
        const kur = (kac, iki) => { const g = [['a', 'Fatih & Sidar Cuma 20.00', 'Cuma', '2026-12-25']].concat(iki ? [['b', 'Salsa Cumartesi', 'Cumartesi', '2026-12-26']] : []);
          S.ogrenciler = [...Array(kac)].map((x, i) => ({ id: 'o' + i, ad: 'A' + i, soyad: 'B', durum: 'aktif' })); S.odemeler = g.flatMap(([id, , , t]) => S.ogrenciler.map(x => ({ id: 'p' + id + x.id, ogrenciId: x.id, sinifId: id, tutar: 4000, tarih: t, aylar: ['d1'], paketTipi: true, yontem: 'nakit' })));
          S.siniflar = g.map(([id, ad, gun, t]) => ({ id, ad, gun, saat: '20:00', durum: 'aktif', egitmenId: 'f', egitmen2Id: 's', asistanPct: 25, asistan2Pct: 25, donemBaslangic: t, acilisTarihi: t, kayitlar: S.ogrenciler.map(x => ({ id: 'k' + x.id, ogrenciId: x.id, tip: 'paket' })) })); };
        const oku = async () => { openGiderRaporu(); await new Promise(z => setTimeout(z, 500)); const k = document.getElementById('gr-ayrilacak'); if (!k) return null; const d = k.children; const tas = [...k.querySelectorAll('*')].filter(x => x.getBoundingClientRect().right > k.getBoundingClientRect().right + .5).length; const m = x => x.textContent.replace(/\s+/g, ' ').trim(); return { bas: m(d[0].children[0]), tutar: m(d[0].children[1]).replace(/\D/g, ''), not: m(d[1]), sr: (r => { r.selectNodeContents(d[0].children[0]); return Math.round(r.getBoundingClientRect().height) < 30; })(document.createRange()), sat: [...d].slice(2).map(x => m(x.children[0])), tas }; };
        kur(8, true); const iki = await oku(); kur(8); const az = await oku(); kur(9); const cok = await oku(); const kasa = sinifDonemPayHesapla(S.siniflar[0], 0, 1); return { iki, az, cok, kasa: String(kasa.asistanOdeme + kasa.asistan2Odeme) }; }, [dil, acik]);
      o[gun + dil + acik] = r; if (resim) { await p.evaluate(() => document.getElementById('gr-ayrilacak').scrollIntoView({ block: 'center' })); await p.waitForTimeout(900); await p.screenshot({ path: resim + dil + acik + '.png' }); } }
    const t = o['2026-12-28tr0'], son = o['2026-12-30tr0'], nt = 'Yeni ödeme girildikçe artar.';
    esit('başlık', t.az.bas.replace(/^\W+/, x => x.replace(/[^E]/g, '')), 'Eğitmenler İçin Ayrılacak Para'); esit('tek gün', t.az.not, "Aralık giderine dahil değil. 22 Ocak'ta ödenecek, Ocak giderine yazılacak. " + nt); esit('farklı günler', t.iki.not, 'Aralık giderine dahil değil. Ocak ayında ödenecek, Ocak giderine yazılacak. ' + nt);
    esit('satır', t.iki.sat.map(x => x.replace('Dönem', 'Dönem ')), ['Fatih & Sidar Cuma 20.00 · 1. Dönem Ödeme: 22 Ocak', 'Salsa Cumartesi · 1. Dönem Ödeme: 23 Ocak']);
    // 32.000 (8 × 4.000) ders ücretinin yarısı 16.000 ve 36.000'in yarısı 18.000; kira girilmemiş
    esit('ödemeyle artar', [t.az.tutar, t.cok.tutar, t.kasa], ['16000', '18000', '18000']); esit('günle değişmez', [son.az.tutar, son.cok.tutar], [t.az.tutar, t.cok.tutar]);
    for (const k in o) for (const j of ['iki', 'az', 'cok']) esit('taşma ve tek satır başlık ' + k + j, [o[k][j].tas, o[k][j].sr], [0, true]);
    esit('RU', /[ğışİ]|Dönem|Ödeme/.test(JSON.stringify(o['2026-12-28ru1'].az)), false); esit('EN', /[ğışİ]|Dönem|Ödeme/.test(JSON.stringify(o['2026-12-28en0'].az)), false);
    if (resim) console.log(JSON.stringify([o['2026-12-28ru1'].az, o['2026-12-28en0'].iki], null, 1)); p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
