// FULL DERS HAKKI TESTİ (Fatih 24 Aralık): paket + hediye paket + hediye ders + manuel + dondurma + pasif + iade + tatil bütün birleşimleri.
// Uygulamanın hesabı, ondan TAMAMEN AYRI yazılmış basit bir defterle (gün gün yürüyen; `defter`) karşılaştırılır. İşlemler uygulamanın kendi işlevleriyle yapılır.
// Kullanım: node tools/otomasyon/hak-tam.js [test.html|index.html] [rastgele adet]
const { chromium } = require('playwright'); const path = require('path');
function sayfada([ADET, PI, PN]) {
  return (async () => {
    const H = {}, N = {}; const hata = (tur, m) => { (H[tur] = H[tur] || { n: 0, ornek: [] }).n++; if (H[tur].ornek.length < 3) H[tur].ornek.push(m); }; const say = t => { N[t] = (N[t] || 0) + 1; };
    let saat = 1e12, bugun = '2026-12-30', no = 0; Date.now = () => (saat += 1000);
    const G = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d, 12); }, ds = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const art = (t, k) => { const d = G(t); d.setDate(d.getDate() + k); return ds(d); }, fark = (a, b) => Math.round((G(b) - G(a)) / 864e5);
    simdikiZaman = () => G(bugun); _poll = () => {}; renderAll = () => {}; openKayitIslem = () => {}; renderOgDetay = () => {}; showToast = () => {}; setSyncing = () => {}; closeModal = () => {}; openModal = () => {}; kayitIslemAcikysaYenile = () => {};
    db = { atomik: async ops => ops.map(o => { if (!o.add) { const x = (S[o.col] || []).find(z => z.id === o.id); if (x) Object.assign(x, o.update); return o.id; } return 'at' + ++no; }), collection: c => ({ add: async v => ({ id: 'a' + ++no }), doc: id => ({ get: async () => { const x = (S[c] || []).find(z => z.id === id); return { exists: !!x, data: () => x }; }, update: async v => { const x = (S[c] || []).find(z => z.id === id); if (x) Object.assign(x, v); } }) }) };
    const GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
    const kur = gunNo => { S.ogrenciler = [{ id: 'o', ad: 'A', soyad: 'B', durum: 'aktif' }]; S.odemeler = []; S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = [];
      S.siniflar = [{ id: 's', ad: 'Sınıf', gun: GUN[gunNo], saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-05', iptalTarihleri: [], kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket', manuelHak: 0 }] }]; };
    const app = () => hesaplaKayit('o', 's') || {};
    // ——— uygulama işlemleri (gerçek işlevler) ———
    let donemNo = 0;
    const ode = (n, hediye, ek) => { const donem = n % 4 === 0; const d = { id: 'p' + ++no, ogrenciId: 'o', sinifId: 's', tutar: hediye ? 0 : 1000 * n, hediye: !!hediye, tarih: bugun, yontem: 'nakit', odTip: donem ? 'aylik' : 'tekders', aylar: donem ? Array.from({ length: n / 4 }, () => 'd' + ++donemNo) : [], olusturma: Date.now(), tip: 'grup', zincirDevam: true, ...(SIFIR ? { sinir4: true } : {}), ...(donem ? {} : { dersSayisiOzel: n }), ...ek }; manuelKuralEkle(d); S.odemeler.push(d); return d; };
    const man = a => { const k = S.siniflar[0].kayitlar[0]; k.manuelHak = (k.manuelHak || 0) + a; k.manuelGecmis = [...(k.manuelGecmis || []), { tur: 'ekle', adet: a, tarih: bugun, zaman: Date.now() }]; };
    const dondur = async () => { CUR_SINIF = 's'; CUR_KAYIT = 'k'; // süreli dondurma varsa: süresi uzak bir dondurma; elle çözme onaylı
      if (typeof donmaYaz === 'function') { if (!S.siniflar[0].kayitlar[0].donduruldu) return donmaYaz('s', 'k', { bas: bugun, son: '2099-12-31', ders: 99, ogr: true }); _DONMA_COZ_ONAY = true; }
      await toggleDondur(); };
    const pasif = async iade => { const pl = ogrenciIadeHesapla('o'); await ogrenciPasifeAlYap('o', iade && pl.toplam ? pl : null); return iade ? pl.toplam : 0; };
    const aktif = async () => { S.ogrenciler[0].durum = 'aktif'; await ogrenciOlayEkle('o', null, null, 'aktif'); };
    // ——— AYRI DEFTER: her gün yürür; ders günü akşamı 1 ders düşer; tatil/donuk/pasif günü düşmez ———
    const SIFIR = typeof PASIF_SIFIR_TARIHI !== 'undefined'; // yeni pasif kuralı bu dosyada var mı
    const DUS = typeof dersDusPlan === 'function'; // ders düşme bu dosyada var mı
    const defter = gunNo => ({ g: gunNo, q: [], borc: 0, ilkBorc: '', basladi: false, donuk: false, pasif: '', tatil: new Set(), pasifGun: new Set(), hepTek: false,
      hak() { return this.q.reduce((t, x) => t + x.n, 0); }, tur(k) { return this.q.filter(x => x.k === k).reduce((t, x) => t + x.n, 0); },
      dersGunu(t) { return G(t).getDay() === this.g; },
      ver(k, n, t, fiyat) { let kal = n; if (this.yeni) { this.borc = 0; this.yeni = false; } if (this.borc > 0) { let ilk = t; while (!this.dersGunu(ilk)) ilk = art(ilk, 1); let pg = 0; for (let d = this.ilkBorc; d < ilk; d = art(d, 1)) if (this.pasifGun.has(d)) pg++;
          if (SIFIR ? this.borc >= 4 : fark(this.ilkBorc, ilk) - pg > 28) { this.borc = 0; } else { const y = Math.min(kal, this.borc); kal -= y; this.borc -= y; if (this.borc > 0) { let c = this.ilkBorc, b = y; while (b > 0) { c = art(c, 7); if (!this.gecersiz(c)) b--; } this.ilkBorc = c; } } }
        this.basladi = true; if (kal > 0) { const r = k === 'ucretli' ? 0 : n % 4 ? 2 : 1, e = { k, n: kal, f: fiyat || 0, t, r }; let i = this.q.length; while (i > 0 && this.q[i - 1].t === t && this.q[i - 1].r > r) i--; this.q.splice(i, 0, e); } },
      // ders düşme (99zc): önce manuel, sonra ücretli paket, en son hediye; ders başı ücret değişmez
      dus(n) { this.dustu = true; for (const tur of ['manuel', 'ucretli', 'hediye']) for (let i = this.q.length - 1; i >= 0 && n > 0; i--) { const e = this.q[i]; if (e.k !== tur) continue; const al = Math.min(n, e.n); n -= al; e.n -= al; if (!e.n) this.q.splice(i, 1); } },
      gecersiz(t) { return this.tatil.has(t) || this.pasifGun.has(t) || (this._dg || new Set()).has(t); },
      aksam(t) { if (this.donuk) (this._dg = this._dg || new Set()).add(t); if (this.pasif) this.pasifGun.add(t); if (!this.dersGunu(t) || this.gecersiz(t) || !this.basladi) return;
        if (this.q.length) { if (--this.q[0].n === 0) this.q.shift(); } else { if (!this.borc) this.ilkBorc = t; this.borc++; } },
      bitis(t) { let n = this.hak(); if (!n) return null; let d = t; while (true) { if (this.dersGunu(d) && !this.tatil.has(d)) { if (--n === 0) return d; } d = art(d, 1); } } });
    const oz = d => ({ hak: d.hak(), h: d.tur('hediye'), m: d.tur('manuel'), borc: d.borc });
    const karsilastir = (D, ad, iz, { pasifMi } = {}) => { if (pasifMi && !SIFIR) return true; const a = app(), b = oz(D), x = () => `${ad} | bugün ${bugun} | defter ${JSON.stringify(b)} uygulama hak ${a.hak} hediye ${a.hediye || 0} manuel ${a.manuel || 0} borç ${a.borc || 0} bitiş ${a.bitisTarih} | ${iz.join(' > ')}`;
      // Ders Hareketleri (99zr): satırların toplamı da defterle aynı; 'Devreden Bakiye' farkı hiç çıkmamalı
      if (typeof dersHareketleri === 'function' && N.karsilastirma % 11 === 0 && !(pasifMi || D.donuk)) { say('hareket'); /* 11'de 1: süre */ const z = dersHareketleri('o', 's'), t = z.satirlar.reduce((q, r) => q + r.n, 0); if (z.fark || t !== (a.hak > 0 ? a.hak : -(a.borc || 0))) hata('DERS HAREKETİ', x() + ' | fark ' + z.fark + ' toplam ' + t + ' | ' + z.satirlar.map(r => r.t.slice(5) + r.tur + r.n).join(' ')); }
      say('karsilastirma'); if ((a.hak || 0) !== b.hak) { hata('KALAN DERS', x()); return false; }
      if (!pasifMi && !D.donuk && a.bitisTarih && (a.borc || 0) !== b.borc) { hata('GECİKME (−N)', x()); return false; }
      if (b.hak && (a.hediye || 0) !== b.h) hata('HEDİYE ETİKETİ', x()); if (b.hak && (a.manuel || 0) !== b.m) hata('MANUEL ETİKETİ', x());
      if (b.hak && !D.donuk && !pasifMi) { const e = D.bitis(bugun); if (a.bitisTarih !== e) hata('BİTİŞ TARİHİ', x() + ' beklenen bitiş ' + e); }
      const yen = getYaklasanlar().length > 0, by = !pasifMi && !D.donuk && b.hak <= 1 && D.basladi; if (yen !== by) hata('PAKET YENİLEME LİSTESİ', x());
      if (b.hak && !pasifMi) { const ucret = D.q.filter(z => z.k === 'ucretli').reduce((t, z) => t + z.n * z.f, 0), pl = ogrenciIadeHesapla('o').toplam; if (Math.abs(pl - ucret) > 2) hata('İADE TUTARI', x() + ` iade defter ${ucret} uygulama ${pl}`); }
      { const t = hesaplaOdemeDersTarihleri('o', 's').flatMap(z => z.tarihler); if (new Set(t).size !== t.length) hata('AYNI GÜN İKİ KEZ', x()); const gel = t.filter(z => z >= bugun).length, bek = b.hak - b.m; if (!pasifMi && gel !== bek) hata('EĞİTMEN DERS TARİHLERİ', x() + ` gelecek ${gel} beklenen ${bek}`); }
      return true; };
    const olayYap = async (D, o, iz) => { const h = D.hak(); iz.push(bugun.slice(5) + ' ' + o);
      const [ad, n] = o.split(':');
      if (ad === 'paket') { D.ver('ucretli', +n, bugun, 1000); ode(+n); }
      else if (ad === 'hpaket') { D.ver('hediye', 4, bugun); ode(4, true); }
      else if (ad === 'hders') { D.ver('hediye', +n, bugun); ode(+n, true); }
      else if (ad === 'manuel') { D.q.push({ k: 'manuel', n: +n }); man(+n); }
      else if (ad === 'dondur') { D.donuk = true; await dondur(); }
      else if (ad === 'coz') { D.donuk = false; await dondur(); }
      else if (ad === 'pasif') { D.pasif = bugun; D.iadeli = n === 'iade'; const _si = S.siniflar[0], _gl = () => Array.from({ length: 60 }, (_, i) => sinifGelirDonemProrated(_si, i)), _go = _gl(), _pl = ogrenciIadeHesapla('o').toplam, _dn = sinifDonemIndex(_si, bugun); if (SIFIR) { D.q = []; D.borc = 0; D.yeni = true; } else if (n === 'iade') { const p = D.q.some(z => z.k === 'ucretli'); if (p) D.q = D.q.filter(z => z.k === 'manuel'); } await pasif(n === 'iade');
        // hak ediş: geçmiş dönemler aynı; toplam = önceki − iade; gelecek dönemlere para kalmaz (kalan bakiye bugünün döneminde)
        if (/pasifKes/.test(_hodAsil.toString())) { const g1 = _gl(), tp = a => a.reduce((t, x) => t + x, 0); say('pasifHakedis'); if (g1.slice(0, _dn).some((x, i) => Math.abs(x - _go[i]) > 1) || Math.abs(tp(g1) - (tp(_go) - (n === 'iade' ? _pl : 0))) > 5 || tp(g1.slice(_dn + 1)) > 1) hata('PASİF HAK EDİŞ', `dönem ${_dn} iade ${n === 'iade' ? _pl : 0} | önce ${_go.slice(0, 12)} | sonra ${g1.slice(0, 12)} | ${iz.join(' > ')}`); } }
      else if (ad === 'aktif') { if (!SIFIR && fark(D.pasif, bugun) >= 28) { D.q = []; D.borc = 0; D.yeni = true; } if (SIFIR && D.pasif === bugun) return; D.pasif = ''; await aktif(); }
      else if (ad === 'dus') { D.dus(+n); const p = dersDusPlan('s', 'o', +n); if (!p || !p.uygun) { hata('DERS DÜŞME', `${h} dersten ${n} düşülemedi | bugün ${bugun} | ${iz.join(' > ')}`); return; } const si = S.siniflar[0], gelir = () => Array.from({ length: 60 }, (_, i) => sinifGelirDonemProrated(si, i)), dNo = sinifDonemIndex(si, bugun), once = gelir(), ucret = p.ods.reduce((t, x) => t + (S.odemeler.find(y => y.id === x.id).tutar ? x.al * 1000 : 0), 0); await dersDusYaz('s', 'o', +n, 'test'); say('dusme');
        // hak ediş: geçmiş dönemler aynı, toplam para aynı, düşülen dersin ücreti (1000/ders) BUGÜNÜN döneminde
        const sn = gelir(), tp = a => a.reduce((t, x) => t + x, 0); if (sn.slice(0, dNo).some((x, i) => Math.abs(x - once[i]) > 1) || Math.abs(tp(sn) - tp(once)) > 5) hata('HAK EDİŞ', `dönem ${dNo} | önce ${once} | sonra ${sn} | ${iz.join(' > ')}`); if (ucret && sn[dNo] < ucret - 1 && !iz.some(z => /pasif/.test(z))) hata('HAK EDİŞ DÖNEM', `${sn[dNo]} < ${ucret} | ${iz.join(' > ')}`); }
      else if (ad === 'tatil') { D.tatil.add(n); S.tatiller = [...S.tatiller, { id: n, tarih: n }]; } };
    // ——— A) TÜM KOMBİNASYONLAR: paket(4/8/12) × eklenen × eklendiği hafta × ara işlem × işlem haftası × ara süresi ———
    const ekler = [[], ['hders:1'], ['hders:2'], ['hders:3'], ['hpaket:4'], ['hpaket:4', 'hders:1'], ['hpaket:4', 'hders:3'], ['hpaket:4', 'hpaket:4'], ['paket:4'], ['paket:4', 'hders:2']];
    const aralar = ['yok', 'dondur', 'pasif:iadesiz', 'pasif:iade', 'tatil'];
    let kNo = 0; for (const gunNo of [3, 6]) for (const P of [4, 8, 12]) for (const ek of ekler) for (const ekH of [0, 2, P - 1, P, P + 2]) for (const ara of aralar) for (const araH of (ara === 'yok' ? [0] : [1, 3, 5])) for (const sure of (ara === 'yok' || ara === 'tatil' ? [1] : [1, 3, 5])) {
      if (kNo++ % PN !== PI) continue; // --parca: aynı kombinasyonlar bölünür, hiçbiri atlanmaz
      kur(gunNo); bugun = '2026-12-30'; while (G(bugun).getDay() !== gunNo) bugun = art(bugun, 1); const b0 = bugun, D = defter(gunNo), iz = []; await olayYap(D, 'paket:' + P, iz); say('kombinasyon'); let ok = true;
      for (let g = 0; g < 7 * 22 && ok; g++) { bugun = art(b0, g);
        if (g === 7 * ekH + 1) for (const e of ek) if (!D.pasif) await olayYap(D, e, iz);
        if (ara === 'tatil' && g === 7 * araH - 1) await olayYap(D, 'tatil:' + art(bugun, 1), iz);
        if (ara !== 'yok' && ara !== 'tatil') { if (g === 7 * araH + 2 && (ara !== 'dondur' || D.hak() >= 1)) await olayYap(D, ara, iz); else if (g === 7 * (araH + sure) + 2 && (D.donuk || D.pasif)) await olayYap(D, D.donuk ? 'coz' : 'aktif', iz); }
        if (g % 7 < 4) ok = karsilastir(D, `${GUN[gunNo]} ${P} ders + [${ek}] ${ekH}. hafta, ${ara} ${araH}. hafta ${sure} hafta`, iz, { pasifMi: !!D.pasif }); D.aksam(bugun); } }
    // ——— B) RASTGELE HAYAT: 26 hafta, 7 gün, her işlem her gün olabilir ———
    let tohum = 20261224; const rnd = m => (tohum = (tohum * 48271) % 2147483647) % m;
    for (let i = 0; i < ADET; i++) { if (i % PN !== PI) continue; tohum = 20261224 + 7919 * i; const gunNo = rnd(7); kur(gunNo); bugun = art('2026-12-28', rnd(7)); const b0 = bugun, D = defter(gunNo), iz = []; await olayYap(D, 'paket:4', iz); say('rastgele'); let ok = true;
      for (let g = 0; g < 182 && ok; g++) { bugun = art(b0, g);
        if (g && rnd(9) === 0) { let o = null; const z = rnd(DUS ? 14 : 12);
          if (D.pasif) { if (z < 5) o = 'aktif'; } else if (D.donuk) { if (z < 5) o = 'coz'; }
          else if (z < 4) o = 'paket:' + [4, 4, 8, 12][rnd(4)]; else if (z === 4) o = 'hpaket:4'; else if (z < 7) o = 'hders:' + (1 + rnd(3)); else if (z === 7 && D.hak() >= 1) o = 'dondur'; else if (z === 8) o = 'pasif:' + (rnd(2) ? 'iade' : 'iadesiz'); else if (z === 9) o = 'tatil:' + art(bugun, 1 + rnd(20)); else if (z === 10 && D.hak() > 0 && !D.dustu) o = 'manuel:1' ; /* +1 düğmesi kalktı */ else if (z > 11 && D.hak() > 0) o = 'dus:' + (1 + rnd(D.hak()));
          if (o === 'aktif' && D.pasif === bugun) o = null; if (o) await olayYap(D, o, iz); }
        ok = karsilastir(D, 'rastgele #' + i, iz, { pasifMi: !!D.pasif }); D.aksam(bugun); } }
    if (PI) return { H, N }; // aşağıdakiler kısa: yalnız ilk parçada
    // ——— C) Aynı gün girilen paket + hediye: kayıt sırası (veritabanı karışık verir) sonucu ve İADEYİ değiştirmemeli ———
    for (const [n, k] of [[4, 'hpaket'], [1, 'h1'], [2, 'h2'], [3, 'h3']]) for (let hafta = 0; hafta < 7; hafta++) { kur(3); bugun = '2026-12-30'; ode(4); ode(n, true); bugun = art('2026-12-30', 7 * hafta + 1); const f = () => { const a = app(), p = ogrenciIadeHesapla('o'); return JSON.stringify([a.hak, a.hediye || 0, a.bitisTarih, p.toplam]); }; const x = f(); S.odemeler.reverse(); const y = f(); say('sira'); if (x !== y) hata('AYNI GÜN KAYIT SIRASI', `${k}, ${hafta + 1} ders geçti: [hak, hediye, bitiş, iade TL] paket önce ${x}, hediye önce ${y}`); }
    // ——— E) −1/−2/−3'te ödeme: gerçek tarihle de, eski tarihe girilince de aynı hak (Fatih 24 Aralık: −3 → 1) ———
    for (const hed of [0, 1]) for (let kacan = 1; kacan <= 3; kacan++) for (const P of [4, 8]) for (let geri = 0; geri <= 7 * kacan; geri++) { kur(3); bugun = '2026-12-30'; ode(4); if (hed) ode(1, true); bugun = art('2027-01-20', 7 * (kacan + hed) + 1); const a = app().borc; ode(P, 0, { tarih: art(bugun, -geri) }); const h = app(); say('geri');
      if (a !== kacan || h.hak !== P - kacan) hata('GEÇ ÖDEME', `−${a} iken ${P} ders, tarih ${geri} gün geri: beklenen ${P - kacan}, gelen ${h.hak}`); }
    // ——— F) Adem Bey: elle düşülen manuellerin haftaları boş görünür; tarih geri alınınca ders eksiye düşmemeli ———
    if (SIFIR) for (const [t, bek] of [['2026-12-10', 3], ['2026-12-03', 2], ['2026-11-26', 0]]) { kur(4); bugun = '2026-12-24'; for (const [z, i] of [['2026-10-08', 0], [t, 1]]) S.odemeler.push({ id: 'z' + i, ogrenciId: 'o', sinifId: 's', tutar: 1, tarih: z, odTip: 'aylik', aylar: ['z' + i], zincirDevam: true, olusturma: i, ...(i ? { sinir4: true } : {}) }); S.siniflar[0].kayitlar[0].manuelHak = 1; const h = app(), x = h.hak || -(h.borc || 0); say('geri'); if (t !== '2026-11-26' && x !== bek) hata('ADEM BEY', `tarih ${t}: beklenen ${bek}, gelen ${x}`); if (t === '2026-11-26') N.adem3 = x; }
    // ——— D) Manueli hediyeye çevirme: hak ve bitiş ASLA değişmez ———
    if (typeof manuelHediyePlan === 'function') for (let i = 0; i < 2000; i++) { kur(rnd(7)); bugun = art('2026-12-20', rnd(7)); const eskiKural = rnd(2); if (rnd(8)) ode([4, 8, 12][rnd(3)], 0, eskiKural ? { zincirDevam: false } : {}); if (eskiKural) S.odemeler.forEach(o => { delete o.manuelKural; delete o.manuelHavuz; });
      man(1 + rnd(6)); if (rnd(3) === 0) S.tatiller = [{ id: 't', tarih: art(bugun, rnd(60)) }]; bugun = art(bugun, rnd(80)); if (rnd(3) === 0) { ode(4); if (rnd(2)) man(1 + rnd(3)); bugun = art(bugun, rnd(30)); }
      const a = app(), pl = manuelHediyePlan('s', 'o'); if (!(a.manuel > 0)) continue; say('cevirme'); if (!pl.uygun) { hata('HEDİYEYE ÇEVİRME', JSON.stringify([a, pl.sonra, bugun])); continue; }
      S.siniflar[0].kayitlar = pl.kayitlar; S.odemeler.push({ ...pl.od, id: 'c' }); for (let g = 0; g < 80; g += 7) { bugun = art(bugun, 7); const z = app(); if ((z.manuel || 0) > 0 || (z.hak || 0) !== Math.max(0, z.hak || 0)) hata('HEDİYEYE ÇEVİRME', 'sonradan manuel göründü'); } }
    return { H, N };
  })();
}
async function kos({ dosya = 'test.html', adet = 200, zorla = false, parca = [0, 1] } = {}) {
  const b = await chromium.launch(), hatalar = []; let r;
  try { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
    await p.route('**/*', q => (q.request().url().startsWith('file:') ? q.continue() : require('./ortak').yaziYolu(q))); await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && typeof manuelKuralEkle === 'function' && document.readyState === 'complete');
    if (!zorla && !await p.evaluate(() => typeof PASIF_SIFIR_TARIHI !== 'undefined')) return { hatalar, ozet: 'düzeltmeler bu dosyada henüz yok (onay bekliyor)' };
    r = await p.evaluate(sayfada, [adet, ...parca]);
  } finally { await b.close(); }
  for (const t in r.H) { hatalar.push(`  ✗ ${t}: ${r.H[t].n} kez`); r.H[t].ornek.forEach(o => hatalar.push('      ' + o.slice(0, 600))); }
  return { hatalar, ozet: `${r.N.kombinasyon} kombinasyon + ${r.N.rastgele} rastgele öğrenci, ${r.N.karsilastirma} karşılaştırma, ${r.N.cevirme || 0} manuel→hediye çevirme, ${r.N.dusme || 0} ders düşme, ${r.N.pasifHakedis || 0} pasif hak ediş, ${r.N.hareket || 0} ders hareketi dökümü` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', adet: +(process.argv[3] || 1500), zorla: true }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
