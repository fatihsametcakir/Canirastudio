import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarihDe } from './ders-saati.js';
import { donmaGun } from './dondurma-kurallari.js';
import { sinifSonrakiDers } from './sinif-gunleri.js';

// Bir öğrencinin bir sınıftaki kaydı için, "dondur"/"çöz" günlüğünden (bkz.
// toggleDondur → ogrenciOlayEkle) DONDURULMUŞ takvim aralıklarını çıkarır.
// Her aralık [baslangic, bitis) — baslangic dondurma tarihi (o günden itibaren
// ders sayılmaz), bitis ise çözme tarihi (o günden itibaren tekrar sayılır).
// Hâlâ dondurulmuş durumdaysa (son olay "dondur", eşleşen bir "çöz" yok) aralık
// ileriye doğru açık bırakılır — dondurma çözülene kadar hiçbir hafta sayılmaz.
// Bu sayede "kaç ders kaldı"/"bitiş tarihi" ve hakediş hesapları, dondurulan
// haftaları atlayıp devam ettiği yerden saymaya devam eder — dondurulan
// haftalar boyunca ders verilmiş/kazanılmış gibi görünmez, çözülünce de
// dönem/bitiş tarihi otomatik olarak dondurulan süre kadar ileri kayar.
// Pasif süresince hak donar (bkz. 17-pasif-hak-devam): öğrenci geçmişindeki pasif→aktif aralıkları. Yalnızca KURAL_TARIHI ve sonrasında kapanan ya da hâlâ açık aralıklar.
const PASIF_KURAL_TARIHI = '2026-12-10'; // çözme dersten sonraysa o günün dersi donuk kalır
/** @param {Aralik} a */
export function pasifKesGun(a) {
  return a.d0 ? donmaGun(a[0], 1) : a[0];
}
/** @param {Aralik} a */
export function pasifUzunMu(a) {
  return a[0] >= PASIF_SIFIR_TARIHI
    ? a[0] < a[1]
    : // @ts-expect-error: iki Date'in farkı (ms)
      Math.round((new Date(a[1] + 'T00:00:00') - new Date(a[0] + 'T00:00:00')) / 86400000) >= 28;
} // bu tarihten sonra pasife alınanın hakkı hemen, öncekilerin 4 haftada sıfırlanır
export const PASIF_SIFIR_TARIHI = '2026-12-25';
export const PASIF_ARTI_KURAL_TARIHI = '2026-12-13'; // artı ders sıfırlama kuralı: bu tarih ve sonrasında biten/süren uzun pasif aralıklar
/**
 * @param {Aralik[]} pasifAr
 * @param {TarihYazici} dsFn
 * @param {Date} bas
 * @param {Date} bitis
 * @param {Tarih} odT
 * @returns {Tarih}
 */
export function pasifArtiKesTarihi(pasifAr, dsFn, bas, bitis, odT) {
  // paket pasife alındığında hâlâ derslik, pasiflik 28 gün+ sürdü: kesim tarihi (pasife alınma günü), yoksa ''
  for (const a of pasifAr || []) {
    if (pasifUzunMu(a) && a[1] >= PASIF_ARTI_KURAL_TARIHI && String(odT || '') < a[1] && dsFn(bitis) >= a[1])
      return pasifKesGun(a);
  }
  return '';
}
/**
 * @param {Sinif} si
 * @param {Date} bas
 * @param {Tarih} kt
 * @param {GunDenetimi} gecersizFn
 * @param {TarihYazici} dsFn
 * @returns {Date}
 */
export function pasifArtiSonDers(si, bas, kt, gecersizFn, dsFn) {
  // kesim tarihinden önceki son geçerli ders; yoksa başlangıçtan 1 gün önce
  let t = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate()),
    son = null,
    g = 0;
  while (g++ < 400 && dsFn(t) < kt) {
    if (!gecersizFn(dsFn(t))) son = new Date(t);
    t = sinifSonrakiDers(si, t);
  }
  if (!son && kt >= PASIF_SIFIR_TARIHI) {
    son = new Date(bas.getFullYear(), bas.getMonth(), bas.getDate());
    while (dsFn(son) >= kt) son.setDate(son.getDate() - 7);
  }
  return son || new Date(bas.getFullYear(), bas.getMonth(), bas.getDate() - 1);
}
/** @param {Kayit} k @param {Tarih} a1 @returns {number} */
export function pasifArtiManuel(k, a1) {
  // uzun pasif sonrası: yalnızca aktife alma gününden SONRA verilen manuel haklar kalır (eskiler sıfırlanır)
  let t = 0;
  (k.manuelGecmis || []).forEach(e => {
    const d = e.tarih || (e.zaman ? bugunTarihDe(new Date(e.zaman)) : '');
    if (d && d >= a1) t += e.adet || 0;
  });
  return Math.max(0, Math.min(k.manuelHak || 0, t));
}
/** @param {Ogrenci} og @returns {Tarih | null} */
export function pasifBaslangicTahmin(og) {
  // pasife alınma tarihi kayıtlı olmayan eski pasif: son ödeme + 28 gün (en geç bugün−28), yoksa null
  const ds = /** @param {Date} t */ t =>
    t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  const ts = (S.odemeler || [])
    .filter(o => o.ogrenciId === og.id && o.tarih)
    .map(o => String(o.tarih).slice(0, 10))
    .sort();
  if (!ts.length) return null;
  const d = new Date(ts[ts.length - 1] + 'T00:00:00');
  d.setDate(d.getDate() + 28);
  const lim = simdikiZaman();
  lim.setHours(0, 0, 0, 0);
  lim.setDate(lim.getDate() - 28);
  const e = ds(d);
  return e <= ds(lim) ? e : null;
}
/** @param {string} ogId @param {string} [siId] @returns {Aralik[]} */
export function ogrenciPasifAraliklari(ogId, siId) {
  const og = (S.ogrenciler || []).find(x => x.id === ogId);
  if (!og) return [];
  const ds = /** @param {Date} t */ t =>
    t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  const ev = (S.ogrenciGecmisi || [])
    .filter(g => g.ogrenciId === ogId && (g.olay === 'pasif' || g.olay === 'aktif') && g.tarih)
    .sort((a, b) => a.tarih.localeCompare(b.tarih) || (a.olusturma || 0) - (b.olusturma || 0));
  /** @type {Aralik[]} */
  const ar = [];
  let acik = /** @type {Tarih | null} */ (null),
    _d0 = false;
  const _yap = /** @param {GecmisOlay} g */ g => !!siId && /** @type {string[]} */ (g.dersYapildi || []).includes(siId);
  let _bilK = false;
  const _pasifOlay = ev.some(g => g.olay === 'pasif');
  ev.forEach(g => {
    if (g.olay === 'pasif') {
      if (acik == null || g.tarih >= PASIF_SIFIR_TARIHI) {
        acik = g.tarih;
        _d0 = _yap(g);
      }
    } else if (acik != null) {
      const a = /** @type {Aralik} */ ([acik, g.tarih]);
      if (_d0) a.d0 = true;
      if (_yap(g) && acik < g.tarih) a.d1 = true;
      ar.push(a);
      acik = null;
      _d0 = false;
    } else if (!_pasifOlay && !_bilK) {
      _bilK = true;
      const t = pasifBaslangicTahmin(og);
      if (t && t < g.tarih) ar.push([t, g.tarih, true]);
    }
  }); // tarihsiz eski pasif aktife alındı: pasif olayı yok, tahmini başlangıç
  if ((og.durum || 'aktif') === 'pasif') {
    if (acik == null && og.pasifTarih) acik = ds(new Date(og.pasifTarih));
    let bil = false;
    if (acik == null && !ev.some(g => g.olay === 'pasif')) {
      const t = pasifBaslangicTahmin(og);
      if (t) {
        acik = t;
        bil = true;
      }
    }
    if (acik != null) {
      const y = simdikiZaman();
      y.setHours(0, 0, 0, 0);
      y.setDate(y.getDate() + 1);
      const a = /** @type {Aralik} */ (bil ? [acik, ds(y), true] : [acik, ds(y)]);
      if (_d0) a.d0 = true;
      ar.push(a);
    }
  }
  return ar.filter(a => a[1] >= PASIF_KURAL_TARIHI);
}
