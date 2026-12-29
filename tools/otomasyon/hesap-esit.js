// İki sayfanın BÜTÜN para/hak hesaplarını aynı rastgele okullarda karşılaştırır (teknik adı: differential testing).
// Her okul: 5 sınıf, 14 öğrenci; paket/tek ders/hediye, geç ödeme, dondurma, pasif, iade, tatil, telafi, özel ders, kira, pratik, ek gider.
// Kullanım: node tools/otomasyon/hesap-esit.js [eski.html] [yeni.html] [okul sayısı]
const { tarayici, sayfaAc } = require('./ortak');
function sayfada([adet, bas]) {
  const out = [], say = { hak: 0, para: 0, dolu: 0, eksi: 0, hata: 0 }; let tohum = 1; const rnd = m => (tohum = (tohum * 48271) % 2147483647) % m, bir = l => l[rnd(l.length)];
  const G = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d, 12); }, ds = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), art = (t, k) => { const d = G(t); d.setDate(d.getDate() + k); return ds(d); };
  const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']; let simdi; simdikiZaman = () => new Date(simdi); _poll = () => {}; renderAll = () => {};
  const D = v => (v instanceof Date ? ds(v) : v), guvenli = f => { try { return JSON.stringify(f(), (k, v) => (v instanceof Set ? [...v] : v instanceof Map ? [...v] : k === 'si' || k === 'og' || k === 'sinif' || k === 'od' || k === 'egitmen' || k === 'egitmen2' ? v && v.id : v)); } catch (e) { say.hata++; return 'HATA ' + String(e.message).slice(0, 80); } };
  for (let i = bas; i < bas + adet; i++) {
    tohum = 7919 * (i + 1); const bugun = art('2026-11-20', rnd(120)); simdi = G(bugun).getTime() + (rnd(20) - 6) * 36e5; let no = 0, z = 1.7e12; const yeni = () => i + '_' + ++no, zaman = () => (z += 1000 + rnd(9e6));
    S.egitmenler = [{ id: 'e1', ad: 'Baş', tip: 'bas', basEgitmen: true, ozelPay: 100 }, { id: 'e2', ad: 'As', tip: 'asistan', basEgitmen: false, ozelPayPct: 40 }, { id: 'e3', ad: 'As2', tip: 'asistan', ozelPay: 0 }];
    S.ogrenciler = Array.from({ length: 14 }, (_, k) => ({ id: 'o' + k, ad: 'Ö' + k, soyad: 'S', durum: 'aktif', cinsiyet: bir(['e', 'k', '']), asistan: k === 13 }));
    S.siniflar = Array.from({ length: 5 }, (_, k) => { const ac = art('2026-06-01', rnd(150)); return { id: 's' + k, ad: 'Sınıf ' + k, gun: GUN[rnd(7)], saat: bir(['19:00', '20:00', '21:30', '']), durum: rnd(9) ? 'aktif' : 'pasif', kapanisTarihi: art('2026-11-10', rnd(60)), acilisTarihi: ac, ...(rnd(4) ? { donemBaslangic: ac } : {}), ucretPaket: 1500 + 250 * rnd(5), ucretTek: 500, egitmenId: bir(['e1', 'e2', 'e3']), egitmen2Id: bir(['', '', 'e2']), asistanPct: bir([20, 25, 30, 40]), asistan2Pct: bir([0, 10, 20]), iptalTarihleri: rnd(3) ? [] : [art('2026-10-01', rnd(120))], telafiler: [], kayitlar: [] }; });
    S.siniflar.forEach(si => { if (!rnd(3)) si.telafiler = [{ id: yeni(), tarih: art(bugun, rnd(40) - 25), saat: '18:00', tur: bir(['ayri', 'blok']) }]; });
    S.tatiller = rnd(2) ? [{ id: 't', tarih: art('2026-10-20', rnd(90)), ad: 'T' }] : []; S.odemeler = []; S.ogrenciGecmisi = []; S.yoklamalar = []; S.ozelPaketler = []; S.ozelSeanslar = [];
    S.ogrenciler.forEach(og => {
      for (const si of S.siniflar) { if (rnd(3)) continue; const k = { id: yeni(), ogrenciId: og.id, tip: rnd(6) ? 'paket' : 'tekders', manuelHak: rnd(6) ? 0 : 1 + rnd(3) }; if (k.manuelHak) k.manuelGecmis = [{ tur: 'ekle', adet: k.manuelHak, tarih: art('2026-10-01', rnd(100)), zaman: zaman() }]; si.kayitlar.push(k);
        let t = art('2026-08-01', rnd(130)), dn = 0; for (let n = rnd(6); n > 0; n--) { const h = !rnd(5), tek = k.tip === 'tekders' || (h && rnd(2)), a = tek ? 1 + rnd(3) : 4 * bir([1, 1, 1, 2, 3]), od = { id: yeni(), ogrenciId: og.id, sinifId: si.id, tutar: h ? 0 : tek ? 500 * a : 375 * a, tarih: t, yontem: 'nakit', odTip: tek ? 'tekders' : 'aylik', aylar: tek ? [] : Array.from({ length: a / 4 }, () => 'd' + ++dn), olusturma: zaman() };
          if (h) od.hediye = true; if (tek) od.dersSayisiOzel = a; if (rnd(4)) od.zincirDevam = true; if (rnd(2)) od.sinir4 = true; if (!rnd(12) && !h) od.iade = { tarih: art(t, 10), tutar: Math.round(od.tutar / 2), ders: Math.ceil(a / 2) }; if (t <= bugun) S.odemeler.push(od); t = art(t, 7 * a + rnd(24) - 6); }
        if (!rnd(5)) { const a = art('2026-10-15', rnd(80)), b = art(a, 7 + rnd(30)); if (a <= bugun) { S.ogrenciGecmisi.push({ id: yeni(), ogrenciId: og.id, sinifId: si.id, olay: 'dondur', tarih: a, olusturma: zaman(), ...(rnd(2) ? { donma: { bas: a, son: b, ders: 4 } } : {}) }); if (b <= bugun) S.ogrenciGecmisi.push({ id: yeni(), ogrenciId: og.id, sinifId: si.id, olay: 'coz', tarih: b, olusturma: zaman() }); else k.donduruldu = true; } } }
      if (!rnd(4)) { const a = art('2026-11-01', rnd(80)), b = art(a, 3 + rnd(50)); if (a <= bugun) { S.ogrenciGecmisi.push({ id: yeni(), ogrenciId: og.id, olay: 'pasif', tarih: a, olusturma: zaman() }); if (b <= bugun) S.ogrenciGecmisi.push({ id: yeni(), ogrenciId: og.id, olay: 'aktif', tarih: b, olusturma: zaman() }); else og.durum = 'pasif'; } }
      if (!rnd(3)) { const p = { id: yeni(), ogrenciId: og.id, egitmenIds: [bir(['e1', 'e2', 'e3'])], toplamSaat: bir([5, 10]), yapilanSaat: rnd(6), tutar: 1000 * (3 + rnd(9)), tarih: art('2026-09-01', rnd(110)), aktif: true, olusturma: zaman() }; p.odemeler = Array.from({ length: 1 + rnd(3) }, () => ({ id: yeni(), tutar: 1000 * (1 + rnd(3)), tarih: art(p.tarih, rnd(60)), yontem: 'nakit' })); S.ozelPaketler.push(p); } });
    GIDER_AYARLARI = { kira: 0, basEgitmenPayPct: 30, grupKiraGecmisi: [{ tarih: '2026-01-01', tutar: 19600 }, { tarih: art('2026-10-01', rnd(90)), tutar: 21000 }], pratikKiraGecmisi: [{ tarih: '2026-01-01', saat: 3, saatlikUcret: 2800, bol: rnd(3) > 0 }], pratikIptalTarihleri: [], ozelKiraGecmisi: [{ tarih: '2026-02-01', tutar: 6000, bol: rnd(2) > 0 }], ekGiderler: [{ id: 'g', ad: 'Reklam', gecmis: [{ tarih: '2026-05-01', tutar: 2500 }], kayitlar: [{ tarih: '2026-05-01', tutar: 2500 }] }], ekGelirler: [{ id: 'x', ad: 'Etkinlik', tutar: 900, tarih: art('2026-10-01', rnd(100)) }], egOdemeler: {} }; GIDER_AYARLARI_YUKLENDI = true; try { _ODX = null; _ODX_ARR = null; _SDB_MAP = null; } catch (e) { }
    const r = [];
    for (const si of S.siniflar) { for (const k of si.kayitlar) { const h = guvenli(() => hesaplaKayit(k.ogrenciId, si.id)); say.hak++; if (/"hak":[1-9]/.test(h)) say.dolu++; if (/"borc":[1-9]/.test(h)) say.eksi++; r.push([si.id + '/' + k.ogrenciId + ' hak', h], ['ders günleri', guvenli(() => hesaplaOdemeDersTarihleri(k.ogrenciId, si.id))], ['hareketler', guvenli(() => dersHareketleri(k.ogrenciId, si.id))], ['dönemler', guvenli(() => ogDonemZinciri(k.ogrenciId, si.id))]); }
      const g = guvenli(() => sinifGuncelDonemIndex(si)); for (let d = Math.max(0, (+g || 0) - 5); d <= (+g || 0) + 1; d++) { say.para++; r.push([si.id + ' dönem ' + d, guvenli(() => [sinifGelirDonemProrated(si, d), sinifDonemPayHesapla(si, d, 5)])]); } }
    for (const og of S.ogrenciler) r.push([og.id + ' iade', guvenli(() => ogrenciIadeHesapla(og.id))]);
    for (const ay of ['2026-10', '2026-11', '2026-12', '2027-01', '2027-02']) { say.para++; r.push([ay, guvenli(() => ayHesapla(ay, ayBilgiHazirla()))], [ay + ' özel', guvenli(() => ozelKomisyonAy(ay))]); }
    r.push(['ödeme bekleyen eğitmen', guvenli(() => egOdemeBekleyenler())], ['paket yenileme', guvenli(() => getYaklasanlar())], ['veri kontrolü', guvenli(() => veriKontrolHesapla())]); out.push(r);
  }
  return { out, say };
}
async function kos({ eski = 'kaynak-test.html', yeni = 'test.html', adet = 400 } = {}) {
  const b = await tarayici(), H = []; let n = 0; const T = { hak: 0, para: 0, dolu: 0, eksi: 0, hata: 0 };
  try {
    const p = await sayfaAc(b, eski), q = await sayfaAc(b, yeni); for (const x of [p, q]) await x.clock.setFixedTime(new Date('2026-12-28T09:00:00Z')).catch(() => {});
    for (let i = 0; i < adet; i++) { const a = [1, i], [x, y] = await Promise.all([p.evaluate(sayfada, a), q.evaluate(sayfada, a)]); for (const k in T) T[k] += x.say[k];
      x.out.forEach((r, j) => r.forEach(([ad, v], m) => { n++; if (y.out[j][m][1] !== v && H.length < 20) H.push(`  ✗ okul ${i + j} ${ad}\n      eski ${v.slice(0, 260)}\n      yeni ${y.out[j][m][1].slice(0, 260)}`); }));
      await Promise.all([p, q].map(z => z.evaluate(() => new Promise(r => setTimeout(r, 0))))); } // okullar arasında kısa süreli hesap önbelleği boşalır
    if (T.hata) H.push(`  ✗ ${T.hata} hesap hata verdi`); if (T.dolu < T.hak * .1 || !T.eksi) H.push('  ✗ üretilen veri anlamsız: ' + JSON.stringify(T));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${adet} rastgele okul, ${T.hak} ders hakkı (${T.dolu} artı, ${T.eksi} eksi), ${T.para} dönem/ay hesabı, ${n} sonuç birebir karşılaştırıldı` };
}
module.exports = { kos };
if (require.main === module) { const a = process.argv.slice(2), h = a.filter(x => x.endsWith('.html')); kos({ eski: h[0], yeni: h[1], adet: +a.find(x => /^\d+$/.test(x)) || 400 }).then(r => { console.log((r.hatalar.length ? r.hatalar.join('\n') + '\n' : 'tamam ') + r.ozet); process.exit(r.hatalar.length ? 1 : 0); }); }
