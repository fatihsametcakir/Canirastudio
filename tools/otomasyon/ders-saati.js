// O günün dersi ders saatinde düşer (Fatih 25 Aralık 12:02). Beklenen değerler KURALDAN elle türetildi: 4 derslik paket (2.000 ₺) 9, 16, 23, 30 Aralık (Çarşamba 20:00).
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici();
  try {
    const p = await sayfaAc(b, dosya); const js = []; p.on('pageerror', e => js.push(e.message));
    if (!await p.evaluate(() => typeof dersSiniri === 'function')) return { hatalar: [], ozet: 'bu dosyada henüz yok (onay bekliyor)' };
    const r = await p.evaluate(async () => {
      const H = []; let n = 0; const esit = (ad, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y) && H.length < 25) H.push(`  ✗ ${ad}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      const asilSaat = simdikiZaman, asilDb = db; _poll = () => {}; showToast = () => {}; renderAllSonra = () => {}; renderAll = () => {}; ['siniflar', 'ogrenciGecmisi', 'tatiller'].forEach(k => S_IMZA[k] = 'x'); _hodCache = null; tasimaUyariAc = () => {}; AUTH.email = 'a@b.c'; yazabilir = () => true; alert = m => H.push('  ✗ alert ' + m);
      let no = 0, yerelKalsin = false; const kop = x => JSON.parse(JSON.stringify(x)), bul = (c, id) => (S[c] || []).find(x => x.id === id);
      db = { atomik: async ops => ops.map(o => { if (o.add) return o.id || 'n' + ++no; Object.assign(bul(o.col, o.id) || {}, kop(o.update)); return o.id; }),
        collection: c => ({ add: async v => { const id = 'n' + ++no; return { id }; }, doc: id => ({ get: async () => { const x = bul(c, id); return { exists: !!x, data: () => kop(x) }; }, set: async () => {}, update: async v => { if (yerelKalsin && c === 'siniflar') return; Object.assign(bul(c, id) || {}, kop(v)); } }) }) };
      const gun = (t, s = '12:00') => { const [y, m, d] = t.split('-').map(Number), [h, k] = s.split(':').map(Number); window.simdikiZaman = () => new Date(y, m - 1, d, h, k); };
      let sa = Date.now(); const dn = Date.now; Date.now = () => (sa += 1000);
      const kur = () => { _DONMA_ISTE.clear(); S.ogrenciler = [{ id: 'o', ad: 'A', soyad: 'B', durum: 'aktif', _ct: +new Date(2026, 9, 1) }]; S.tatiller = []; S.ogrenciGecmisi = []; S.yoklamalar = []; S.egitmenler = [];
        const s = (id, g, saat, k) => ({ id, ad: id, gun: g, saat, durum: 'aktif', donemBaslangic: '2026-09-02', kayitlar: k });
        S.siniflar = [s('s', 'Çarşamba', '20:00', [{ id: 'k', ogrenciId: 'o', tip: 'paket' }]), s('s2', 'Çarşamba', '19:00', []), s('s3', 'Cuma', '20:00', [])];
        S.odemeler = [{ id: 'p', ogrenciId: 'o', sinifId: 's', tarih: '2026-12-09', tutar: 2000, odTip: 'aylik', tip: 'grup', zincirDevam: true, sinir4: true, manuelKural: 1, manuelHavuz: 0, olusturma: 1, aylar: ['d1'] }]; };
      const hp = (s = 's') => { const h = hesaplaKayit('o', s); return [h.hak, h.borc || 0, h.bitisTarih]; }, iade = () => ogrenciIadeHesapla('o').toplam;
      const ders = (s = 's') => hesaplaOdemeDersTarihleri('o', s).map(x => x.tarihler);
      // 1) saatinden bir dakika önce / tam saatinde / gece
      kur(); gun('2026-12-23', '19:59'); esit('dersten önce', [hp(), iade()], [[2, 0, '2026-12-30'], 1000]); gun('2026-12-23', '20:00'); esit('ders saatinde düşer', [hp(), iade()], [[1, 0, '2026-12-30'], 500]);
      gun('2026-12-24', '00:01'); esit('gece 12den sonra aynı', [hp(), iade()], [[1, 0, '2026-12-30'], 500]); gun('2026-12-22', '23:00'); esit('ders günü değil, gece', hp(), [2, 0, '2026-12-30']);
      // 2) son ders ve gecikme
      gun('2026-12-30', '19:00'); esit('son ders önce', hp(), [1, 0, '2026-12-30']); gun('2026-12-30', '20:30'); esit('son ders sonra', hp(), [0, 0, '2026-12-30']); gun('2027-01-06', '19:00'); esit('gecikme önce', hp(), [0, 0, '2026-12-30']); gun('2027-01-06', '20:00'); esit('−1 ders saatinde', hp(), [0, 1, '2026-12-30']);
      // 3) tatil günü, saatsiz sınıf, telafi
      kur(); S.tatiller = [{ id: 't', tarih: '2026-12-23' }]; gun('2026-12-23', '21:00'); esit('tatilde düşmez', hp(), [2, 0, '2027-01-06']);
      kur(); S.siniflar[0].saat = ''; gun('2026-12-23', '23:00'); esit('saati girilmemiş sınıf gece 12yi bekler', hp()[0], 2);
      kur(); S.siniflar[0].telafiler = [{ id: 't', tarih: '2026-12-23', saat: '21:00', tur: 'blok' }]; gun('2026-12-23', '19:00'); esit('blok telafi önce', hp()[0], 2); gun('2026-12-23', '20:30'); esit('1. ders bitti', hp()[0], 1); gun('2026-12-23', '21:00'); esit('2. ders de', hp()[0], 0);
      // 4) dondurma
      const pl = (bas, son = '') => donmaPlanla(S.siniflar[0], S.siniflar[0].kayitlar[0], bas, son, false);
      const don = async bas => { const r = pl(bas); await donmaYaz('s', 'k', { bas, son: r.son, ders: r.ders, acik: r.acik, ogr: false }); return r; };
      kur(); gun('2026-12-23', '19:00'); esit('dersten önce bugün donar', [pl('2026-12-23').ders, pl('2026-12-23').donus], [4, '2027-01-20']); await don('2026-12-23'); esit('ders geri kalır', hp(), [2, 0, '2027-01-27']);
      kur(); gun('2026-12-23', '22:00'); esit('dersten sonra bugün donmaz', typeof pl('2026-12-23').hata, 'string'); await don('2026-12-24'); esit('girdiği ders düşmüş kalır', hp(), [1, 0, '2027-01-27']); gun('2026-12-24'); donmaEsitle(); await new Promise(r => setTimeout(r, 30)); esit('ertesi gün donuk', [S.siniflar[0].kayitlar[0].donduruldu, hp()], [true, [1, 0, '2027-01-27']]);
      // bitiş = ders günü (6 Ocak): gün başlarken çözülür, o akşamki ders sayılır (Fatih 25 Aralık 12:54)
      kur(); gun('2026-12-28'); { const r = pl('2026-12-28', '2027-01-13'); await donmaYaz('s', 'k', { bas: '2026-12-28', son: r.son, ders: r.ders, acik: r.acik, ogr: false }); }
      gun('2027-01-12', '23:59'); donmaEsitle(); await new Promise(r => setTimeout(r, 30)); esit('bitişten önceki gece donuk', [S.siniflar[0].kayitlar[0].donduruldu, hp()[0]], [true, 1]);
      gun('2027-01-13', '00:01'); donmaEsitle(); await new Promise(r => setTimeout(r, 30)); esit('bitiş günü gece 12de çözüldü', [S.siniflar[0].kayitlar[0].donduruldu, hp()], [false, [1, 0, '2027-01-13']]);
      gun('2027-01-13', '19:59'); esit('dersten önce duruyor', hp()[0], 1); gun('2027-01-13', '20:00'); esit('o akşamki ders sayıldı', hp()[0], 0);
      dondurmaAc('s', 'k'); kur(); gun('2026-12-23', '22:00'); dondurmaAc('s', 'k'); esit('pencerede en erken yarın', [document.getElementById('dnm-bas').min, document.getElementById('dnm-bas').value], ['2026-12-24', '2026-12-24']); closeModal('m-dondur');
      // internet kopunca: hata yazılmaz, 1 dk sonra kendisi dener ve çözer
      kur(); gun('2026-12-21'); await don('2026-12-21'); { const ce = console.error, st = setTimeout, at = db.atomik, log = []; let tekrar = null; console.error = (...a) => log.push(a.join(' ')); window.setTimeout = (f, ms) => (ms === 60000 ? (tekrar = f, 0) : st(f, ms)); const bekle = () => new Promise(r => st(r, 30));
        db.atomik = async () => { throw new TypeError('Failed to fetch'); }; gun('2027-01-20'); donmaEsitle(); await bekle(); esit('kopmada hata yazılmaz, çözme kaydı yok', [log.length, S.ogrenciGecmisi.some(g => g.olay === 'coz'), typeof tekrar], [0, false, 'function']);
        db.atomik = at; tekrar(); await bekle(); esit('sonra kendisi çözer, tek kayıt', S.ogrenciGecmisi.filter(g => g.olay === 'coz').map(g => [g.tarih, !!g.otomatik]), [['2027-01-20', true]]); console.error = ce; window.setTimeout = st; }
      // 5) dondurma dersten sonra çözülünce o günün dersi yanmaz
      const coz = async () => { CUR_SINIF = 's'; CUR_KAYIT = 'k'; _DONMA_COZ_ONAY = true; const e = openKayitIslem; openKayitIslem = () => {}; await toggleDondur(); openKayitIslem = e; };
      kur(); gun('2026-12-21'); await don('2026-12-21'); gun('2026-12-30', '22:00'); await coz(); esit('akşam çözüldü', [hp(), donmaKullanim('o', 's').ders], [[2, 0, '2027-01-13'], 2]);
      kur(); gun('2026-12-21'); await don('2026-12-21'); gun('2026-12-30', '18:00'); await coz(); esit('dersten önce çözüldü', [hp(), donmaKullanim('o', 's').ders], [[2, 0, '2027-01-06'], 1]);
      // 6) pasife alma: iadeli, iadesiz, aynı akşam geri alma, ertesi gün dönüş
      const pas = async plan => ogrenciPasifeAlYap('o', plan, null, ''), akt = async () => durumTekKayit('o', { durum: 'aktif' }, [ogrenciOlayKaydi('o', null, null, 'aktif', null, null, { dersYapildi: dersYapilanlar('o') })]);
      const dus = () => hesaplaOdemeDersTarihleri('o', 's').map(x => [x.tarihler.length, x.od.tutar, x.dusum || []]);
      // (pasifte sıfırlama 25 Aralık ve sonrası için: paket 23, 30 Aralık, 6, 13 Ocak)
      kur(); S.odemeler[0].tarih = '2026-12-23'; gun('2027-01-06', '22:00'); await pas(ogrenciIadeHesapla('o')); esit('akşam iadeli', [S.odemeler[0].iade.tutar, S.odemeler[0].iade.ders, dus()], [500, 1, [[3, 1500, []]]]);
      kur(); S.odemeler[0].tarih = '2026-12-23'; gun('2027-01-06', '18:00'); await pas(ogrenciIadeHesapla('o')); esit('dersten önce iadeli', [S.odemeler[0].iade.tutar, dus()], [1000, [[2, 1000, []]]]);
      kur(); S.odemeler[0].tarih = '2026-12-23'; gun('2027-01-06', '22:00'); await pas(null); esit('akşam iadesiz: 3 ders yapıldı, 1 ders ücreti bugünün dönemine', dus(), [[3, 2000, ['2027-01-06']]]); await akt(); esit('aynı akşam geri alındı: silinmez', hp(), [1, 0, '2027-01-13']); gun('2027-01-07'); esit('ertesi gün aynı', hp(), [1, 0, '2027-01-13']);
      kur(); S.odemeler[0].tarih = '2026-12-23'; gun('2027-01-06', '22:00'); await pas(null); gun('2027-01-07'); await akt(); esit('ertesi gün döndü: 0', [hp()[0], hp()[1], dus()], [0, 0, [[3, 2000, ['2027-01-06']]]]);
      kur(); S.odemeler[0].tarih = '2026-12-23'; gun('2027-01-06', '18:00'); await pas(null); esit('dersten önce iadesiz', dus(), [[2, 2000, ['2027-01-06', '2027-01-06']]]); gun('2027-01-13', '22:00'); await akt(); esit('dersten sonra aktif: o akşam −1 olmaz', hp().slice(0, 2), [0, 0]); gun('2027-01-20', '21:00'); esit('sonraki derste −1', hp().slice(0, 2), [0, 1]);
      // 7) sınıf değişikliği
      const tasi = async y => { yerelKalsin = true; await ogrenciSinifTasiOrtak('o', 's', y, 'k', null); yerelKalsin = false; }, top = () => S.odemeler.reduce((t, o) => t + o.tutar, 0), od = s => S.odemeler.filter(o => o.sinifId === s).map(o => [o.dersSayisiOzel, o.tutar, o.tarih]);
      kur(); gun('2026-12-23', '22:00'); await tasi('s3'); esit('akşam taşındı', [od('s'), od('s3'), hp('s3'), top()], [[[3, 1500, '2026-12-09']], [[1, 500, '2026-12-23']], [1, 0, '2026-12-25'], 2000]);
      kur(); gun('2026-12-23', '19:30'); await tasi('s2'); esit('yeni sınıfın bugünkü dersi geçmiş: yanmaz', [od('s'), hp('s2'), ders('s2')], [[[2, 1000, '2026-12-09']], [2, 0, '2027-01-06'], [['2026-12-30', '2027-01-06']]]);
      kur(); gun('2026-12-23', '18:00'); await tasi('s2'); esit('ikisi de geçmemiş', [od('s'), hp('s2')], [[[2, 1000, '2026-12-09']], [2, 0, '2026-12-30']]);
      kur(); gun('2026-12-21'); await don('2026-12-21'); gun('2026-12-23', '22:00'); await tasi('s3'); esit('donukken akşam taşındı: ders ve dondurma hakkı korunur', [hp('s3')[0], donmaKullanim('o', 's3').ders], [2, 4]);
      // 8) ders düşme
      kur(); gun('2026-12-23', '22:00'); { const q = dersDusPlan('s', 'o', 1); esit('akşam 1 düşülür', [q.uygun, q.once.hak, q.sonra.hak], [true, 1, 0]); esit('2 düşülmez', dersDusPlan('s', 'o', 2), null); }
      // 10) rastgele: ders saatinden sonraki sonuç = ertesi günün sonucu (eskiden gece 12de çıkan sayı); dersten önce = gün başı
      let t = 7; const R = m => { t = (t * 1103515245 + 12345) & 0x7fffffff; return (t >> 8) % m; }; const ek = (g, k) => donmaGun(g, k);
      const oz = () => { const h = hesaplaKayit('o', 's'); return [h.hak, h.borc || 0, h.bitisTarih, h.manuel || 0, h.hediye || 0, ogrenciIadeHesapla('o').toplam, ders()]; };
      for (let i = 0; i < 2500; i++) { kur(); const k = S.siniflar[0].kayitlar[0]; S.siniflar[0].gun = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'][R(7)]; if (!R(3)) S.tatiller = [{ id: 't', tarih: ek('2026-12-28', -R(60)) }]; if (!R(4)) k.manuelHak = 1 + R(3);
        S.odemeler = []; let d = ek('2026-12-28', -R(150)); for (let j = 0, m = 1 + R(4); j < m; j++) { const o = { id: 'p' + j, ogrenciId: 'o', sinifId: 's', tarih: d, tutar: 2000, odTip: 'aylik', tip: 'grup', olusturma: j + 1, aylar: ['d' + (j + 1)] }; if (R(2)) o.zincirDevam = true; if (R(2)) o.sinir4 = true; if (!R(5)) Object.assign(o, { hediye: true, tutar: 0 }); S.odemeler.push(o); d = ek(d, 14 + R(25)); if (d > '2026-12-28') d = '2026-12-28'; }
        if (!R(3)) { const f = ek('2026-12-20', -R(50)); S.ogrenciGecmisi.push({ id: 'f', ogrenciId: 'o', sinifId: 's', olay: 'dondur', tarih: f, olusturma: 1, ...(R(2) ? { donma: { son: ek(f, 13 + R(15)), ders: 2 } } : {}) }, { id: 'c', ogrenciId: 'o', sinifId: 's', olay: 'coz', tarih: ek(f, 14 + R(10)), olusturma: 2 }); }
        const g = ek('2026-12-28', R(40)); gun(g, '00:01'); const a = oz(); gun(g, '19:59'); esit('gün içinde değişmez ' + i, oz(), a); gun(g, '20:00'); const c = oz(); gun(ek(g, 1), '00:01'); esit('ders saati = ertesi gün ' + i, c, oz()); }
      // 11) saat: cihaz saati/saat dilimi ne olursa olsun Türkiye
      window.simdikiZaman = asilSaat; Date.now = () => Date.UTC(2026, 11, 25, 17, 30); SAAT_FARK = 0; esit('Türkiye saati', [bugunTarih(), simdikiZaman().getHours(), simdikiZaman().getMinutes()], ['2026-12-25', 20, 30]);
      fsFetch = async () => ({ json: async () => [{ readTime: '2026-12-25T21:10:00.123456Z' }] }); SAAT_ESIT = null; await saatEsitle(); esit('sunucu saati cihazın önünde', [bugunTarih(), simdikiZaman().getHours(), SAAT_ESIT], ['2026-12-26', 0, true]);
      fsFetch = async () => { throw new Error('ağ'); }; await saatEsitle(); esit('ağ yoksa son bilinen fark', bugunTarih(), '2026-12-26');
      Date.now = dn; db = asilDb; return { H, n };
    });
    if (js.length) r.H.push('  ✗ sayfa hatası: ' + js[0]);
    return { hatalar: r.H, ozet: r.n + ' denetim' };
  } finally { await b.close(); }
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') || '✓', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
