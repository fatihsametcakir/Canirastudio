// Günü/saati geçmiş ders iptali ve telafi kaldırılamaz, sahip dahil (Fatih 28 Aralık 22:58). 360px, TR/EN/RU
const { tarayici, sayfaAc, bugunKur } = require('./ortak'), fs = require('fs');
async function kos({ dosya = 'test.html', resim, font } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 });
    if (font) await p.addStyleTag({ content: `@font-face{font-family:"Fraunces";src:url(data:font/woff2;base64,${fs.readFileSync(font).toString('base64')});font-weight:100 900}` });
    const saat = h => p.evaluate(h => { window.simdikiZaman = () => new Date(2026, 11, 25, h, 0, 0); }, h); // 25 Aralık 2026 Cuma
    await p.evaluate(() => { _poll = () => {}; renderAll = () => {}; YETKI_SAHIP_MI = true; onayKendiEposta = () => 'fatih@x'; window.T = []; showToast = m => T.push(m); window.Y = 0; sinifOlayEkle = () => {};
      S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }]; S.ogrenciler = [{ id: 'o', ad: 'Ada', soyad: 'K', durum: 'aktif' }]; S.tatiller = [];
      window.kur = () => { S.siniflar = [{ id: 's', ad: 'Fatih & Sidar Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', egitmenId: 'e', donemBaslangic: '2026-11-20', acilisTarihi: '2026-11-20', kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket' }], iptalTarihleri: ['2026-12-18', '2026-12-25', '2027-01-01'],
        telafiler: [{ id: 't1', tarih: '2026-12-16', saat: '19:00', tur: 'ayri' }, { id: 't2', tarih: '2026-12-25', saat: '18:00', tur: 'ayri' }, { id: 't3', tarih: '2026-12-30', saat: '19:00', tur: 'ayri' }] }]; }; kur();
      db.collection = () => ({ doc: () => ({ get: async () => ({ exists: true, data: () => JSON.parse(JSON.stringify(S.siniflar[0])) }), update: async v => { Y++; Object.assign(S.siniflar[0], v); } }), add: async () => { Y++; return { id: 'x' }; } }); });
    const bak = () => p.evaluate(async () => { const m = x => x.textContent.replace(/\s+/g, ' ').trim(), bek = () => new Promise(z => setTimeout(z, 120)), o = {};
      const kes = u => [...u.querySelectorAll('.ip-ad,.ip-etiket,.tel-gecti,button')].filter(x => x.getBoundingClientRect().width && x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map(m);
      dersIptalAc('s'); await bek(); o.iptal = [...document.querySelectorAll('#m-ders-iptal .ip-var')].map(x => !!x.querySelector('button')); o.kes = kes(document.getElementById('m-ders-iptal')); o.yazi = m(document.getElementById('iptal-icerik')); const k = document.getElementById('iptal-icerik').getBoundingClientRect(); o.pay = Math.round(k.right - document.querySelector('.ip-var').getBoundingClientRect().right); return o; });
    const tel = () => p.evaluate(async () => { closeModal('m-ders-iptal'); telafiAc('s'); await new Promise(z => setTimeout(z, 120)); return [...document.querySelectorAll('#tel-icerik button[onclick^="telafiSil"]')].map(x => x.getAttribute('onclick').match(/'(t\d)'/)[1]); });
    await saat(12); let r = await bak(); esit('ders saatinden önce: bugünkü kaldırılır', r.iptal, [false, true, true]); esit('kaydırma çubuğu payı', r.pay >= 8, true); esit('telafi saatinden önce', await tel(), ['t3', 't2']);
    await saat(21); for (const l of ['tr', 'en', 'ru']) { await p.evaluate(l => { closeModal('m-telafi'); LANG = l; applyLang(); }, l); r = await bak(); esit('geçmişte düğme yok ' + l, r.iptal, [false, false, true]); esit('kesik yazı ' + l, r.kes, []); if (l !== 'tr') esit('çeviri ' + l, /Geçti|Kaldır/.test(r.yazi), false); if (resim) { await p.waitForTimeout(300); await p.screenshot({ path: resim + l + '.png' }); }
      esit('telafi ' + l, await tel(), ['t3']); if (resim) { await p.evaluate(() => { const x = document.querySelector('.tel-gecti'); x.scrollIntoView(); }); await p.waitForTimeout(300); await p.screenshot({ path: resim + 't' + l + '.png' }); } }
    // İşlev doğrudan çağrılsa da (sahip hesabıyla) hiçbir şey yazılmaz, pencere açılmaz
    const d = await p.evaluate(async () => { LANG = 'tr'; applyLang(); closeModal('m-telafi'); const bek = () => new Promise(z => setTimeout(z, 200)), o = {}; T.length = 0; Y = 0; dersIptalKaldir('s', '2026-12-18'); dersIptalKaldir('s', '2026-12-25'); telafiSil('s', 't1'); telafiSil('s', 't2'); await bek();
      o.gec = [Y, T.length, T[0], document.querySelectorAll('.overlay.open').length, S.siniflar[0].iptalTarihleri.length, S.siniflar[0].telafiler.length];
      const onay = async f => { f(); await bek(); const ac = !!document.querySelector('#m-confirm.open'); document.getElementById('confirm-ok').click(); await bek(); return ac; };
      o.ileri = [await onay(() => dersIptalKaldir('s', '2027-01-01')), S.siniflar[0].iptalTarihleri, await onay(() => telafiSil('s', 't3')), S.siniflar[0].telafiler.map(x => x.id)];
      kur(); const el = document.getElementById('tatil-liste'); renderTatilListe(); o.tatil = [...el.querySelectorAll('.tk-s')].map(x => !!x.querySelector('button')); return o; });
    esit('geçmiş hiç değişmez', d.gec, [0, 4, 'Geçmişe işlemiş kayıt kaldırılamaz.', 0, 3, 3]); esit('gelecek eskisi gibi kaldırılır', d.ileri, [true, ['2026-12-18', '2026-12-25'], true, ['t1', 't2']]); esit('Tatiller listesi', d.tatil, [false, false, true]);
    // En uzun ay adları da kesilmez
    for (const [g, ay] of [['2026-09-10', 'Ağustos'], ['2026-07-10', 'Haziran']]) { await bugunKur(p, g); r = await bak(); esit('uzun ay ' + ay, [r.yazi.includes(ay), r.kes], [true, []]); }
    p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3], font: process.argv[4] }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
