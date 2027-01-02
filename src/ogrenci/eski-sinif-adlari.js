// Öğrencinin ayrıldığı sınıfların bugünkü adları
import { S } from '../cekirdek/durum.js';
import { sinifBulTum } from '../sube/sube-siniflari.js';

/** @param {Ogrenci} og */
export function pasifOgrenciSinifAdlari(og) {
  // Önce hâlâ kayıtlı olduğu sınıflar; yoksa geçmişteki son "çıkış" kayıtlarındaki sınıf adları
  let adlar = S.siniflar.filter(si => (si.kayitlar || []).some(k => k.ogrenciId === og.id)).map(si => si.ad);
  if (!adlar.length) {
    const cikislar = (S.ogrenciGecmisi || [])
      .filter(g => g.ogrenciId === og.id && g.olay === 'cikis' && g.sinifAdi)
      .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || '') || (b.olusturma || 0) - (a.olusturma || 0));
    adlar = [...new Set(/** @type {string[]} */ (cikislar.map(g => sinifGuncelAd(g.sinifId, g.sinifAdi))))];
  }
  return adlar;
}
/* Geçmişteki sınıf adını bugünkü adına çevirir: kayıtta sınıf numarası (sinifId) varsa o sınıfın ŞU ANKİ adı;
   yoksa aynı eski adın başka bir geçmiş kaydında (ödeme, kayıt, taşıma…) geçen numaradan bulunur. Sınıf silinmişse eski ad kalır. */
let _SINIF_AD_HARITA = null,
  _SINIF_AD_HARITA_N = -1;
/** @param {string | undefined} sinifId @param {string | null | undefined} eskiAd */
function sinifGuncelAd(sinifId, eskiAd) {
  /** @param {string | undefined} id */
  const bul = id => (id ? sinifBulTum(id) : null);
  let si = bul(sinifId);
  if (!si && eskiAd) {
    const g = S.ogrenciGecmisi || [];
    if (_SINIF_AD_HARITA_N !== g.length + (S.odemeler || []).length) {
      _SINIF_AD_HARITA = {};
      _SINIF_AD_HARITA_N = g.length + (S.odemeler || []).length;
      g.forEach(x => {
        if (x.sinifId && x.sinifAdi)
          (_SINIF_AD_HARITA[x.sinifAdi] = _SINIF_AD_HARITA[x.sinifAdi] || new Set()).add(x.sinifId);
      });
      (S.odemeler || []).forEach(x => {
        if (x.sinifId && x.sinifAdi)
          (_SINIF_AD_HARITA[x.sinifAdi] = _SINIF_AD_HARITA[x.sinifAdi] || new Set()).add(x.sinifId);
      });
    }
    const ids = [...(_SINIF_AD_HARITA[eskiAd] || [])].filter(id => bul(id));
    if (ids.length === 1) si = bul(ids[0]);
  }
  return si ? si.ad : eskiAd;
}
