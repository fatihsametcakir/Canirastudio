// Ders zinciri kuralları: ödeme sırası, geç ödeme, manuel ders, düşülen ders
import {
  PASIF_ARTI_KURAL_TARIHI,
  PASIF_SIFIR_TARIHI,
  pasifArtiManuel,
  pasifKesGun,
  pasifUzunMu
} from './pasif-kurallari.js';
import { bugunTarihDe } from './ders-saati.js';
import { sinifSonrakiDers } from './sinif-gunleri.js';
import { S } from '../cekirdek/durum.js';
import { tarihDondurulmusMu } from './dondurma-kurallari.js';

// ── KAYIT İŞLEM ────────────────────────────────────────
// Zincirde bir ödemenin paketinin NEREDEN başlayacağı. ESKİ ödemeler (zincirDevam bayrağı yok) birebir eski kuralla hesaplanır
// (mevcut ders haklarına dokunulmaz). YENİ girilen ödemelerde (zincirDevam:true) paket, ödeme gecikse de önceki paketin
// bittiği yerden devam eder; yalnızca öğrenci arada pasife alınmış/sınıftan çıkmışsa ya da 28 günden fazla gecikmişse ödeme gününden başlar.
// Manuel haklar önceki paketin hemen ardında durur ve ders günü geçtikçe tükenir. Yeni ödeme (manuelKural) onların yerini
// değiştirmez, arkalarına eklenir: ödeme eklenince/silinince manuel sayısı değişmez, geçmiş manuel geri gelmez.
/**
 * @param {ManuelDefter} D
 * @param {Kayit} k
 * @param {Odeme} od
 * @param {Date} zincirBitis
 * @param {Sinif} si
 * @param {GunDenetimi} gecersizFn
 * @param {TarihYazici} dsFn
 * @param {Aralik[]} pasifAr
 * @returns {Date}
 */
export function manuelTuket(D, k, od, zincirBitis, si, gecersizFn, dsFn, pasifAr) {
  if (!od || !od.manuelKural) return zincirBitis;
  D.kural = true;
  if (!zincirBitis) return zincirBitis;
  const ot = od.tarih || '';
  let kes = '',
    dur = '';
  (pasifAr || []).forEach(a => {
    if (!pasifUzunMu(a) || a[1] < PASIF_ARTI_KURAL_TARIHI) return;
    if (a[1] <= ot) {
      if (a[1] > kes) kes = a[1];
    } else if (!dur || pasifKesGun(a) < dur) dur = pasifKesGun(a);
  }); // sonraki uzun pasif: oradan itibaren manuel sıfırlanır
  let havuz = od.manuelHavuz || 0,
    azalt = 0,
    azGun = '';
  if (k) {
    // ödemeden SONRA verilen manuel ödemenin arkasında durur; sonra düşülen, geçmiş günlere dokunmaz (önce ileride duran manuelden, yoksa paketin sonundan)
    const sn = (k.manuelGecmis || []).filter(e => (e.zaman || 0) > /** @type {number} */ (od.manuelKural) && e.adet);
    const net = sn.reduce((t, e) => t + e.adet, 0);
    havuz = (kes ? pasifArtiManuel(k, kes) : k.manuelHak || 0) - net - D.kul.filter(x => x >= kes).length;
    if (net < 0) {
      azalt = -net;
      azGun = /** @type {Tarih} */ (
        sn
          .filter(e => e.adet < 0)
          .map(e => e.tarih || bugunTarihDe(new Date(/** @type {any} */ (e.zaman))))
          .sort()
          .pop()
      );
    }
  }
  /** @type {[Tarih, Date][]} */
  const gun = [];
  let t = sinifSonrakiDers(si, zincirBitis),
    g = 0;
  while (gun.length < havuz && g++ < 900) {
    const d = dsFn(t);
    if (dur && d >= dur) break;
    if (!gecersizFn(d)) gun.push([d, new Date(t.getFullYear(), t.getMonth(), t.getDate())]);
    t = sinifSonrakiDers(si, t);
  }
  while (azalt > 0 && gun.length && gun[gun.length - 1][0] >= azGun) {
    gun.pop();
    azalt--;
  }
  gun.forEach(x => D.kul.push(x[0]));
  return gun.length ? gun[gun.length - 1][1] : zincirBitis;
}
/**
 * @param {Odeme} od
 * @param {Date} zincirBitis
 * @param {Date} odemeIlkDers
 * @param {string} ogId
 * @param {string} siId
 * @param {GunDenetimi} gecersizFn
 * @param {TarihYazici} dateStrFn
 * @param {Aralik[]} pasifAr
 * @returns {Date}
 */
export function zincirDonemBasi(od, zincirBitis, odemeIlkDers, ogId, siId, gecersizFn, dateStrFn, pasifAr) {
  const _si = /** @type {Sinif} */ (S.siniflar.find(x => x.id === siId));
  const sonraki = () => {
    let d = sinifSonrakiDers(_si, zincirBitis);
    while (gecersizFn(dateStrFn(d))) d = sinifSonrakiDers(_si, d);
    return d;
  };
  // Normal TEK DERS ödemeleri (hediye olmayanlar) geldikçe ödenir: ödeme gününe sabit kalır, zincire geriye doğru yedirilmez
  if (!(od && od.zincirDevam) || (od.odTip === 'tekders' && !od.hediye)) {
    if (odemeIlkDers.getTime() === zincirBitis.getTime())
      return od && od.manuelKural ? sonraki() : new Date(zincirBitis);
    if (odemeIlkDers < zincirBitis) return sonraki();
    return odemeIlkDers;
  }
  if (pasifAr && pasifAr.length) {
    const _zb = dateStrFn(zincirBitis),
      _od = (od && od.tarih) || '';
    if (
      pasifAr.some(
        a =>
          pasifUzunMu(a) &&
          (a[0] > _zb || a[2] || a[1] >= PASIF_ARTI_KURAL_TARIHI) &&
          _od >= a[1] &&
          (_zb < a[1] || !(od.sinir4 || _od >= PASIF_SIFIR_TARIHI))
      )
    )
      return odemeIlkDers;
  } // üst üste binme düzeltmesi yalnız yeni girilen ödemede (mevcut haklar değişmez) // paket pasife alınmadan ÖNCE bitmişti, 4 haftadan uzun pasif kaldı: yeni ödeme sıfırdan başlar
  const sn = sonraki();
  if (odemeIlkDers <= sn) return sn;
  if ((od.tarih || '') >= '2026-12-16') {
    const _on = (S.odemeler || [])
      .filter(
        x => x.id !== od.id && x.ogrenciId === ogId && x.sinifId === siId && x.tarih && x.tarih < (od.tarih || '')
      )
      .sort((a, b) => a.tarih.localeCompare(b.tarih))
      .pop();
    if (_on && _on.odTip === 'tekders' && !_on.hediye) return odemeIlkDers;
  } // tek dersten pakete geçiş: ödeme gününden başlar
  let _pg = 0;
  if (pasifAr && pasifAr.length) {
    for (
      let d = new Date(sn.getFullYear(), sn.getMonth(), sn.getDate());
      d < odemeIlkDers;
      d.setDate(d.getDate() + 1)
    ) {
      if (tarihDondurulmusMu(pasifAr, dateStrFn(d))) _pg++;
    }
  } // pasifken geçen günler boşluğa sayılmaz
  if (od.sinir4) {
    let _k = 0,
      _t = new Date(sn);
    while (_t < odemeIlkDers && _k < 4) {
      if (!gecersizFn(dateStrFn(_t))) _k++;
      _t = sinifSonrakiDers(_si, _t);
    }
    if (_k >= 4) return odemeIlkDers;
    // @ts-expect-error: iki Date'in farkı (ms)
  } else if (Math.round((odemeIlkDers - sn) / 86400000) - _pg > 28) return odemeIlkDers;
  const bas = dateStrFn(zincirBitis),
    son = od.tarih || '';
  const ara = (S.ogrenciGecmisi || []).some(
    e =>
      e.ogrenciId === ogId &&
      e.tarih &&
      e.tarih > bas &&
      e.tarih <= son &&
      ((e.olay === 'pasif' && !(pasifAr && pasifAr.some(a => a[0] === e.tarih))) ||
        ((e.olay === 'cikis' || e.olay === 'giris') &&
          e.sinifId === siId &&
          !(e.cikarma && (od.olusturma || 0) < (e.olusturma || 0))))
  ); // cikarma: 'Sınıftan Çıkar' ödemeden SONRA yapıldıysa ödemenin ders günleri kaymaz
  return ara ? odemeIlkDers : sn;
}
// Bir ödemenin kapsadığı ders sayısı — AYNI dönem anahtarı (örn. d5) önceki bir ödemede zaten
// sayıldıysa tekrar sayılmaz. (Hatalı/tekrarlı "aylar" kaydı örn. '6. Dönem, 11. Dönem' ikinci
// ödemeye 4 ders fazla yazdırıp öğrenciye olmayan ders hakkı veriyordu.)
/** @param {Odeme} od @param {Set<string>} gorulen @returns {number} */
export function odemeDersSayisiTekil(od, gorulen) {
  if (od && od.odTip === 'tekders') return 1;
  const ay = (od && od.aylar) || [];
  if (!ay.length) return 4;
  let yeni = 0;
  ay.forEach((a, i) => {
    if (ay.indexOf(a) === i && !gorulen.has(a)) {
      gorulen.add(a);
      yeni++;
    }
  });
  return yeni * 4;
}
// Tarih sırası; aynı günde önce ücretli, sonra hediye paket, sonra hediye ders (eski günlerde sıra aynen: mevcut haklar değişmez)
/** @param {Odeme} a @param {Odeme} b */
export function odSirala(a, b) {
  const h = /** @param {Odeme} o */ o => (!o.hediye ? 0 : o.odTip === 'tekders' ? 2 : 1);
  return a.tarih.localeCompare(b.tarih) || (a.tarih >= PASIF_SIFIR_TARIHI ? h(a) - h(b) : 0);
}
/** @param {Date} bas @param {GunDenetimi} gecersizFn @param {TarihYazici} dsFn @returns {Date} */
export function dusBosBitis(bas, gecersizFn, dsFn) {
  // 0 derslik ödemenin bitişi: başlangıcından önceki son geçerli ders günü
  let g = 0;
  const d = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() - 7);
  while (g++ < 200 && gecersizFn(dsFn(d))) d.setDate(d.getDate() - 7);
  return d;
}
