import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih } from '../cekirdek/tarih.js';

// ── Sınıfın KENDİ dönemi (takvim ayı değil) ─────────────────────────
// Eğitmen ödeme dönemleri, sınıfın "Dönem Başlangıç Tarihi" alanından itibaren
// 4'er haftalık (28 gün) bloklar halinde ilerler. Böylece ayın sonunda açılan
// bir sınıfın ilk paketi "takvim ayı sona erdi" diye yapay şekilde bölünmez —
// sınıfın kendi 1. dönemi, açıldığı günden itibaren tam 4 hafta sürer.
export const DONEM_GUN = 28;
export let _RD = 0,
  /** @type {Map<string, Odeme[]>} */ _ODX = /** @type {any} */ (null),
  /** @type {Odeme[] | null} */ _ODX_ARR = null,
  _ODX_LEN = -1,
  /** @type {Map<string, Tarih>} */ _SDB_MAP = /** @type {any} */ (null);
export function _rdAc() {
  _RD++;
}
export function _rdKapat() {
  if (--_RD <= 0) {
    _RD = 0;
    _ODX = /** @type {any} */ (null);
    _ODX_ARR = null;
    _SDB_MAP = /** @type {any} */ (null);
  }
}
// Bir öğrencinin bir sınıftaki ödemeleri (S.odemeler sırasıyla). Çizim sürerken dizinden, aksi halde eski yoldan.
/** @param {string} ogId @param {string} siId @returns {Odeme[]} */
export function odemelerOgSinif(ogId, siId) {
  if (_RD > 0) {
    const A = S.odemeler || [];
    if (_ODX === null || _ODX_ARR !== A || _ODX_LEN !== A.length) {
      const m = new Map();
      for (let i = 0; i < A.length; i++) {
        const o = A[i],
          k = o.ogrenciId + '\u0001' + o.sinifId,
          g = m.get(k);
        if (g) g.push(o);
        else m.set(k, [o]);
      }
      _ODX = m;
      _ODX_ARR = A;
      _ODX_LEN = A.length;
    }
    const g = _ODX.get(ogId + '\u0001' + siId);
    return g ? g.slice() : [];
  }
  return S.odemeler.filter(o => o.ogrenciId === ogId && o.sinifId === siId);
}
/** @param {Sinif} si @returns {Tarih} */
export function sinifDonemBaslangic(si) {
  if (si.donemBaslangic) return si.donemBaslangic;
  // Alan boşsa (eski sınıflar), sabit bir tarihe ihtiyaç var — her seferinde
  // "bugün" kullanırsak dönemler her gün kayar. Onun yerine o sınıfın en eski
  // ödeme tarihini kullanıyoruz; hiç ödeme yoksa bugünün tarihine düşüyoruz.
  if (_RD > 0) {
    if (!_SDB_MAP) {
      const m = new Map();
      (S.odemeler || []).forEach(o => {
        if (o.sinifId && o.tarih) {
          const c = m.get(o.sinifId);
          if (c === undefined || o.tarih < c) m.set(o.sinifId, o.tarih);
        }
      });
      _SDB_MAP = m;
    }
    const en = _SDB_MAP.get(si.id);
    if (en !== undefined) return en;
    return bugunTarih();
  }
  const ods = S.odemeler.filter(o => o.sinifId === si.id && o.tarih);
  if (ods.length) {
    return ods.reduce((min, o) => (o.tarih < min ? o.tarih : min), ods[0].tarih);
  }
  return bugunTarih();
}
const _TMS = new Map();
/** @param {Tarih} str */
function _tarihMs(str) {
  // 'YYYY-AA-GG' → yerel gece yarısı (ms); saf işlev, kalıcı önbellek
  let v = _TMS.get(str);
  if (v === undefined) {
    v = new Date(str + 'T00:00:00').getTime();
    if (_TMS.size > 6000) _TMS.clear();
    _TMS.set(str, v);
  }
  return v;
}
/** @param {Sinif} si @param {Tarih} tarihStr @returns {number} */
export function sinifDonemIndex(si, tarihStr) {
  const bas = _tarihMs(sinifDonemBaslangic(si));
  const t = _tarihMs(tarihStr);
  const gunFarki = Math.floor((t - bas) / 864e5);
  return Math.floor(gunFarki / DONEM_GUN);
}
// ── Ders günü değişen sınıfta EĞİTMEN dönemi ──: yeni gündeki ilk ders (donemGunKayma) sonrasındaki dönemler, aynı takvim haftasında yeni günde başlar.
// Öğrenci hesapları bunu kullanmaz (sinifDonemIndex / sinifDonemAraligi aynen).
/** @param {Sinif} si @param {number} idx */
function egDonemBas(si, idx) {
  const b = sinifDonemAraligi(si, idx).bas,
    L = (si.donemGunKayma || []).filter(Boolean).slice().sort();
  if (idx < 1) return b;
  for (let i = L.length - 1; i >= 0; i--) {
    const g = new Date(L[i] + 'T00:00:00'),
      y = new Date(b);
    y.setDate(y.getDate() - ((y.getDay() + 6) % 7) + ((g.getDay() + 6) % 7));
    if (y >= g) return y;
  }
  return b;
}
/** @param {Sinif} si @param {number} idx @returns {DonemAralik} */
export function egDonemAraligi(si, idx) {
  if (!(si.donemGunKayma || []).length) return sinifDonemAraligi(si, idx);
  const bitis = egDonemBas(si, idx + 1);
  bitis.setDate(bitis.getDate() - 1);
  return { bas: egDonemBas(si, idx), bitis };
}
/** @param {Sinif} si @param {Tarih} tarihStr @returns {number} */
export function egDonemIndex(si, tarihStr) {
  const i = sinifDonemIndex(si, tarihStr);
  if (i < 0 || !(si.donemGunKayma || []).length) return i;
  const t = _tarihMs(tarihStr);
  if (t < egDonemBas(si, i).getTime()) return i - 1;
  return t >= egDonemBas(si, i + 1).getTime() ? i + 1 : i;
}
/** @param {Sinif} si @returns {number} */
export function egGuncelDonemIndex(si) {
  return egDonemIndex(si, bugunTarih());
}
/** @param {Sinif} si @param {number} idx @returns {DonemAralik} */
export function sinifDonemAraligi(si, idx) {
  const bas = new Date(sinifDonemBaslangic(si) + 'T00:00:00');
  const donemBas = new Date(bas);
  donemBas.setDate(donemBas.getDate() + idx * DONEM_GUN);
  const donemBitis = new Date(donemBas);
  donemBitis.setDate(donemBitis.getDate() + DONEM_GUN - 1);
  return { bas: donemBas, bitis: donemBitis };
}
/** @param {Sinif} si @returns {number} */
export function sinifGuncelDonemIndex(si) {
  const simdi = simdikiZaman();
  const s =
    simdi.getFullYear() +
    '-' +
    String(simdi.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(simdi.getDate()).padStart(2, '0');
  return sinifDonemIndex(si, s);
}
// ── GRUP ÖDEME ─────────────────────────────────────────
/** @param {string} ogId @param {string} siId */
export function ogSiOd(ogId, siId) {
  return odemelerOgSinif(ogId, siId);
}

// Başka modüllerden değiştirilebilen değerler
/** @param {Map<string, Odeme[]>} v */
export function ata__ODX(v) {
  return (_ODX = v);
}
/** @param {Odeme[]} v */
export function ata__ODX_ARR(v) {
  return (_ODX_ARR = v);
}
/** @param {Map<string, Tarih>} v */
export function ata__SDB_MAP(v) {
  return (_SDB_MAP = v);
}
