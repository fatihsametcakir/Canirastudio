import { S } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { hesaplaKayit } from './ders-hakki.js';
import { bugunTarihDe, dersSiniri, odBasGun, saatGeldiMi } from './ders-saati.js';
import { ogrenciDonukAraliklariniHesapla, tarihDondurulmusMu } from './dondurma-kurallari.js';
import {
  PASIF_ARTI_KURAL_TARIHI,
  PASIF_SIFIR_TARIHI,
  ogrenciPasifAraliklari,
  pasifArtiKesTarihi,
  pasifArtiManuel,
  pasifArtiSonDers,
  pasifKesGun,
  pasifUzunMu
} from './pasif-kurallari.js';
import { odemelerOgSinif } from './sinif-donemleri.js';
import { sinifGunNo, sinifGunTarihte, sinifIlkDers, sinifSonrakiDers } from './sinif-gunleri.js';
import { dusBosBitis, manuelTuket, odSirala, odemeDersSayisiTekil, zincirDonemBasi } from './ders-zinciri.js';

// ── DERS HAREKETLERİ (hesap hareketi gibi; yalnızca gösterim) ──────────
// hesaplaKayit ile AYNI zinciri kurar, ama her artı/eksiyi tarihli satır olarak döker. Satır: {t:tarih,tur,n:ders,b:bakiye,…}
/** @param {Sinif} si @param {string} oturum @param {Tarih} tarih @param {string} ogId */
function dersHareketYoklama(si, oturum, tarih, ogId) {
  // 'geldi' | 'gelmedi' | 'yok' (yoklama alınmamış: belirsiz)
  const l = (S.yoklamalar || []).filter(y => y.sinifId === oturum && y.tarih === tarih);
  if (l.some(y => y.ogrenciId === ogId)) return 'geldi';
  return l.some(y => y.kaydeden === 'yonetici' || y.kaydeden === 'egitmen' || y.kaydeden === 'asistan')
    ? 'gelmedi'
    : 'yok'; // yalnız QR okutanların olduğu derste kimin gelmediği bilinmez
}
/** @param {string} ogId @param {string} siId */
export function dersHareketleri(ogId, siId) {
  const si = (S.siniflar || []).find(s => s.id === siId);
  if (!si) return null;
  const k = (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  const ods = odemelerOgSinif(ogId, siId)
    .filter(o => o.tarih)
    .sort(odSirala);
  const bugunS = bugunTarih(),
    R = /** @type {Hareket[]} */ ([]),
    ekle =
      /** @param {Tarih} t @param {number} s @param {string} tur @param {number | null} n @param {Record<string, any>} [x] */ (
        t,
        s,
        tur,
        n,
        x
      ) => R.push({ t, s, tur, n, i: R.length, ...(x || {}) });
  const odEk = /** @param {Odeme} od */ od => ({
    tutar: od.tutar || 0,
    ...(od.hediye ? { hediye: od.hastalik ? 'hasta' : od.odTip === 'tekders' ? 'ders' : 'paket' } : {}),
    ...((od.not || '').indexOf('Sınıf değişikliği') >= 0 ? { tas: true } : {})
  });
  if (k ? k.tip !== 'paket' : !ods.some(o => o.paketTipi === true)) {
    // tek ders kaydı: ders bakiyesi tutulmaz, yalnız ödemeler
    ods.forEach(od => {
      ekle(od.tarih, 0, 'odeme', null, odEk(od));
      if (od.iade) ekle(od.iade.tarih || od.tarih, 4, 'iade', null, { tutar: od.iade.tutar || 0 });
    });
    R.sort((a, b) => a.t.localeCompare(b.t) || a.s - b.s || a.i - b.i);
    return { tek: true, satirlar: R, bakiye: null, fark: 0 };
  }
  if (!ods.length) return { satirlar: [], bakiye: 0, fark: 0 };
  const gn = sinifGunNo(si),
    dersGunu = gn >= 0 ? gn : 1,
    sinir = dersSiniri(si),
    dS = bugunTarihDe;
  /** @type {Record<Tarih, string>} */
  const tatilAd = {};
  (S.tatiller || []).forEach(x => {
    if (x.tarih) tatilAd[x.tarih] = x.ad || '';
  });
  const iptal = new Set(si.iptalTarihleri || []);
  const donuk = ogrenciDonukAraliklariniHesapla(ogId, siId),
    pasifAr = ogrenciPasifAraliklari(ogId, siId);
  const tatilMi = /** @param {Tarih} d */ d => tatilAd[d] !== undefined || iptal.has(d),
    gecersiz = /** @param {Tarih} d */ d =>
      tatilMi(d) || tarihDondurulmusMu(donuk, d) || tarihDondurulmusMu(pasifAr, d);
  const kopya = /** @param {Date} t */ t => new Date(t.getFullYear(), t.getMonth(), t.getDate()),
    sonraki = /** @param {Date} t */ t => {
      let d = sinifSonrakiDers(si, t),
        g = 0;
      while (gecersiz(dS(d)) && g++ < 900) d = sinifSonrakiDers(si, d);
      return d;
    };
  /** @type {{ paket: { od: Odeme, ham: number, gun: Tarih[], sifir: number, sifirT: Tarih }[], kul: Tarih[], ilk: Date, bitis: Date, kesA1: Tarih, kural: boolean }} */
  let Z = /** @type {any} */ (undefined);
  const kur = /** @param {number[] | null} kes */ kes => {
    Z = {
      paket: [],
      kul: [],
      ilk: /** @type {any} */ (null),
      bitis: /** @type {any} */ (null),
      kesA1: '',
      kural: false
    };
    const D = /** @type {ManuelDefter} */ ({ kul: [] }),
      gor = new Set();
    ods.forEach((od, ix) => {
      const tekil = odemeDersSayisiTekil(od, gor),
        ham = od.dersSayisiOzel != null ? od.dersSayisiOzel : tekil,
        n = ham - ((od.iade && od.iade.ders) || 0) - (kes ? kes[ix] || 0 : 0),
        bos = n === 0 && !!od.dersDusum;
      const P = { od, ham, gun: /** @type {Tarih[]} */ ([]), sifir: 0, sifirT: '' };
      Z.paket.push(P);
      if (n <= 0 && !bos) return;
      const ilkGun = sinifIlkDers(
        si,
        !Z.bitis && od.zincirBas && od.zincirBas > odBasGun(od) ? od.zincirBas : odBasGun(od),
        dersGunu
      );
      let bas;
      if (!Z.bitis) {
        bas = ilkGun;
        Z.ilk = kopya(bas);
      } else {
        Z.bitis = manuelTuket(D, /** @type {Kayit} */ (k), od, Z.bitis, si, gecersiz, dS, pasifAr);
        bas = zincirDonemBasi(od, Z.bitis, ilkGun, ogId, siId, gecersiz, dS, pasifAr);
      }
      if (bos) {
        Z.bitis = dusBosBitis(bas, gecersiz, dS);
        return;
      }
      let t = kopya(bas);
      if (gecersiz(dS(t))) t = sonraki(t);
      P.gun = [dS(t)];
      while (P.gun.length < n) {
        t = sonraki(t);
        P.gun.push(dS(t));
      }
      const kt = pasifArtiKesTarihi(pasifAr, dS, bas, t, od.tarih);
      if (kt) {
        const a = pasifAr.find(x => pasifKesGun(x) === kt) || [kt, ''];
        P.gun = P.gun.filter(d => d < kt);
        P.sifir = n - P.gun.length;
        P.sifirT = od.tarih > a[0] ? od.tarih : a[0];
        t = pasifArtiSonDers(si, bas, kt, gecersiz, dS);
        Z.kesA1 = a[1] || '';
      }
      Z.bitis = t;
    });
    Z.kul = D.kul;
    Z.kural = !!D.kural;
  };
  kur(null);
  // Telafi dersleri (hesaplaKayit ile aynı seçim): sondaki dersler yerine telafi günü düşer
  /** @type {Telafi[]} */
  let tel = [];
  if (Z.bitis && Array.isArray(si.telafiler) && si.telafiler.length) {
    const ib = dS(Z.ilk),
      tb = dS(Z.bitis);
    tel = si.telafiler.filter(
      x =>
        x &&
        x.tarih &&
        x.tarih >= ib &&
        x.tarih <= tb &&
        !tarihDondurulmusMu(donuk, x.tarih) &&
        !tarihDondurulmusMu(pasifAr, x.tarih)
    );
    if (tel.length) {
      let kk = tel.length;
      const say = Z.paket.map(p => Math.max(0, p.ham - ((p.od.iade && p.od.iade.ders) || 0))),
        kd = say.map(() => 0);
      for (let i = say.length - 1; i >= 0 && kk > 0; i--) {
        kd[i] = Math.min(kk, say[i]);
        kk -= kd[i];
      }
      kur(kd);
    }
  }
  const h = k ? hesaplaKayit(ogId, siId) : null,
    ders = /** @type {Map<Tarih, { ayni?: boolean }[]>} */ (new Map()),
    dersEkle = /** @param {Tarih} d @param {{ ayni?: boolean }} [x] */ (d, x) => {
      if (d < sinir) ders.set(d, (ders.get(d) || []).concat(x || {}));
    };
  Z.paket.forEach(p => {
    const od = p.od,
      dus = od.dersDusum || [];
    ekle(
      od.tarih,
      od.dersBas && od.dersBas > od.tarih ? 4 : 0,
      'odeme',
      p.ham + dus.reduce((t, x) => t + (x.adet || 0), 0),
      odEk(od)
    );
    dus.forEach(x => {
      if (x.adet) ekle(x.tarih || od.tarih, 5, 'dusum', -x.adet, x.neden ? { neden: x.neden } : {});
    });
    if (od.iade && od.iade.ders)
      ekle(od.iade.tarih || od.tarih, 4, 'iade', -Math.min(p.ham, od.iade.ders) || 0, { tutar: od.iade.tutar || 0 });
    if (p.sifir > 0) ekle(p.sifirT, 6, 'sifir', -p.sifir);
    p.gun.forEach(d => dersEkle(d));
  });
  tel.forEach(x => {
    if (x.tarih < bugunS || (x.tarih === bugunS && saatGeldiMi(x.saat || si.saat))) {
      const ot =
        !gecersiz(x.tarih) && sinifGunTarihte(si, x.tarih) === new Date(x.tarih + 'T00:00:00').getDay()
          ? siId + '~' + (x.saat || '')
          : siId;
      ekle(x.tarih, 3, 'telafi', -1, { y: dersHareketYoklama(si, ot, x.tarih, ogId) });
    }
  });
  let genis = Z.bitis;
  if (Z.bitis && k) {
    // manuel (elle verilmiş) dersler: giriş, tüketim, sıfırlanma
    if (!Z.kesA1 || pasifAr.some(a => a[0] >= PASIF_SIFIR_TARIHI))
      pasifAr.forEach(a => {
        if (pasifUzunMu(a) && a[1] >= PASIF_ARTI_KURAL_TARIHI && a[1] > Z.kesA1) Z.kesA1 = a[1];
      });
    const top = k.manuelHak || 0,
      taban = Z.kesA1 ? pasifArtiManuel(k, Z.kesA1) : top,
      eski = Z.kul.filter(d => d < Z.kesA1).length,
      arka = taban - (Z.kul.length - eski);
    let yazili = 0;
    (k.manuelGecmis || []).forEach(e => {
      if (!e.adet) return;
      yazili += e.adet;
      ekle(e.tarih || (e.zaman ? bugunTarihDe(new Date(e.zaman)) : dS(Z.ilk)), 1, 'manuel', e.adet);
    });
    if (top - yazili) ekle('', 0, 'manuelEski', top - yazili);
    if (top - taban - eski)
      ekle((pasifAr.find(a => a[1] === Z.kesA1) || [Z.kesA1])[0], 6, 'sifir', -(top - taban - eski));
    Z.kul.forEach(d => dersEkle(d));
    let t = Z.bitis;
    for (let i = 0; i < arka; i++) {
      t = sonraki(t);
      dersEkle(dS(t));
    }
    genis = t;
    if (h && /** @type {number} */ (h.borc) > 0) {
      let n = 0,
        g = 0,
        b = arka < 0 && Z.kural ? new Date(h.bitisTarih + 'T00:00:00') : genis;
      const R0 =
          pasifAr
            .filter(pasifUzunMu)
            .map(a => a[1])
            .sort()
            .pop() || '',
        gec =
          k.paketeGecis && ods[ods.length - 1].odTip === 'tekders' && !ods[ods.length - 1].hediye ? k.paketeGecis : '';
      while (n < /** @type {number} */ (h.borc) && g++ < 400) {
        b = sonraki(b);
        const d = dS(b);
        if (d >= sinir) break;
        if (d < R0 || d < gec) continue;
        n++;
        if (!ders.has(d)) dersEkle(d);
      }
    }
  }
  ders.forEach((l, d) =>
    l.forEach((x, i) =>
      ekle(d, 2, 'ders', -1, { y: dersHareketYoklama(si, siId, d, ogId), ...(i ? { ayni: true } : {}) })
    )
  );
  // Hakka dokunmayan günler: tatil/iptal, paketsiz geçen dersler, dondurma ve pasiflik
  if (Z.ilk) {
    let t = kopya(Z.ilk),
      g = 0,
      /** @type {{ t0: Tarih, t: Tarih, n: number } | null} */ bos = null;
    const kapat = () => {
        if (bos) ekle(bos.t, 2, 'bosluk', 0, { t0: bos.t0, adet: bos.n });
        bos = null;
      },
      son = (si.durum || 'aktif') === 'pasif' || !k ? dS(genis || Z.ilk) : '9999';
    while (dS(t) < sinir && dS(t) <= son && g++ < 1500) {
      const d = dS(t);
      if (tatilMi(d) && !tarihDondurulmusMu(donuk, d) && !tarihDondurulmusMu(pasifAr, d))
        ekle(d, 2, iptal.has(d) ? 'iptal' : 'tatil', 0, tatilAd[d] ? { ad: tatilAd[d] } : {});
      else if (!gecersiz(d)) {
        if (ders.has(d)) kapat();
        else bos = bos ? { t0: bos.t0, t: d, n: bos.n + 1 } : { t0: d, t: d, n: 1 };
      }
      t = sinifSonrakiDers(si, t);
    }
    kapat();
    const ilk = dS(Z.ilk);
    donuk.forEach(a => {
      if (a[0] <= bugunS && a[1] > a[0]) {
        ekle(a[0], 5, 'dondur', 0);
        if (a[1] <= bugunS) ekle(a[1], 0, 'coz', 0);
      }
    });
    pasifAr.forEach(a => {
      if (a[1] >= ilk && a[0] <= bugunS) {
        ekle(a[0], 5, 'pasif', 0);
        if (a[1] <= bugunS) ekle(a[1], 0, 'aktif', 0);
      }
    });
  }
  // Mutabakat: son bakiye ekrandaki hakla aynı olmak zorunda; değilse fark en başa 'Devreden Bakiye' yazılır
  const topla = R.reduce((t, x) => t + /** @type {number} */ (x.n), 0),
    hedef = h ? (h.hak > 0 ? h.hak : 0 - (h.borc || 0)) : topla,
    fark = hedef - topla;
  if (fark) ekle('', 0, 'devreden', fark);
  R.sort((a, b) => a.t.localeCompare(b.t) || a.s - b.s || a.i - b.i);
  let b = 0;
  R.forEach(x => {
    b += /** @type {number} */ (x.n);
    x.b = b;
    delete x.s;
    delete x.i;
  });
  return { satirlar: R, bakiye: b, fark, ...(h && h.hak > 0 ? { bitis: h.bitisTarih } : {}) };
}
