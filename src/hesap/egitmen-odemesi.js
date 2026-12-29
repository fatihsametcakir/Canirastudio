import { sinifDonemPayHesapla } from './hak-edis.js';
import { egGuncelDonemIndex } from './sinif-donemleri.js';
import { S } from '../cekirdek/durum.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { GIDER_AYARLARI, GIDER_AYARLARI_YUKLENDI } from '../parametre/gider-ayarlari.js';

// Asistan eğitmen ödemesi: sınıfın açılış tarihinden itibaren 4'er haftalık dönemlerle; dönem bitince (5. haftadan itibaren) ödenir.
// Eğitmen dönem ödemesi ödendi işaretlenirken tutar da saklanır; sonradan tutar değişirse (iade, geç ödeme, taşıma) fark gösterilir
/** @param {string} siId @param {number} idx @param {string} egId @returns {number | null} */
export function egDonemKisiTutar(siId, idx, egId) {
  const si = S.siniflar.find(x => x.id === siId);
  if (!si) return null;
  const aktifSay = S.siniflar.filter(s => (s.durum || 'aktif') !== 'pasif').length;
  let d;
  try {
    d = sinifDonemPayHesapla(si, idx, aktifSay);
  } catch (e) {
    return null;
  }
  if (!d) return null;
  if (d.egitmen && d.egitmen.id === egId) return d.asistanOdeme;
  if (d.egitmen2 && d.egitmen2.id === egId) return d.asistan2Odeme;
  return null;
}
export function egTutarFarklari() {
  const tut = (GIDER_AYARLARI && GIDER_AYARLARI.egOdemeTutarlari) || {},
    ode = (GIDER_AYARLARI && GIDER_AYARLARI.egOdemeler) || {};
  /** @type {{ k: string, siId: string, siAd: string, idx: number, egId: string, ad: string, odenen: number, simdi: number, fark: number }[]} */
  const out = [];
  Object.keys(tut).forEach(k => {
    if (!ode[k]) return;
    const p = k.split('|'),
      siId = p[0],
      idx = +p[1],
      egId = p[2];
    const si = S.siniflar.find(x => x.id === siId);
    if (!si) return;
    const simdi = egDonemKisiTutar(siId, idx, egId);
    if (simdi === null) return;
    const odenen = Math.round(tut[k]),
      fark = Math.round(simdi) - odenen;
    if (Math.abs(fark) < 1) return;
    const eg = S.egitmenler.find(e => e.id === egId);
    out.push({ k, siId, siAd: si.ad, idx, egId, ad: eg ? eg.ad : '?', odenen, simdi: Math.round(simdi), fark });
  });
  return out;
}
// ── EĞİTMEN (asistan) ÖDEME BİLDİRİMİ ─────────────────────────────
// Her sınıfın 4 haftalık dönemi bitince, baş eğitmen olmayan eğitmenlere ödeme yapılır.
// Ödenmemiş biten dönemler Gelir/Gider sekmesinde uyarı çıkarır; tikler ayarlar/giderAyarlari*.egOdemeler'e yazılır.
export const EG_ODEME_BASLANGIC = '2026-11-01'; // bu tarihten önce biten dönemler için uyarı çıkarmaz
/** @type {EgitmenBekleyen[]} */
export let EG_BEKLEYEN = [];
/** @param {string} siId @param {number} idx @param {string} egId */
export function egOdemeAnahtar(siId, idx, egId) {
  return siId + '|' + idx + '|' + egId;
}
/** @param {string} siId @param {number} idx @param {string} egId */
export function egOdemeYapildiMi(siId, idx, egId) {
  return !!(GIDER_AYARLARI.egOdemeler || {})[egOdemeAnahtar(siId, idx, egId)];
}
export function egOdemeBekleyenler() {
  /** @type {EgitmenBekleyen[]} */
  const sonuc = [];
  if (!GIDER_AYARLARI_YUKLENDI) return sonuc;
  const bugun = bugunTarih();
  const aktifler = S.siniflar.filter(si => (si.durum || 'aktif') !== 'pasif');
  aktifler.concat(S.siniflar.filter(egKapaliBorcMu)).forEach(si => {
    let guncel;
    try {
      guncel = egGuncelDonemIndex(si);
    } catch (e) {
      return;
    }
    for (let idx = 0; idx < guncel; idx++) {
      let d;
      try {
        d = sinifDonemPayHesapla(si, idx, aktifler.length);
      } catch (e) {
        continue;
      }
      if (!d) continue;
      const bitisStr =
        d.donemAralik.bitis.getFullYear() +
        '-' +
        String(d.donemAralik.bitis.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(d.donemAralik.bitis.getDate()).padStart(2, '0');
      if (bitisStr >= bugun) continue;
      /** @type {EgitmenBekleyen['kisiler']} */
      const kisiler = [];
      if (d.egitmen && !d.egitmen.basEgitmen && d.asistanOdeme > 0)
        kisiler.push({ egId: d.egitmen.id, ad: d.egitmen.ad, tutar: d.asistanOdeme });
      if (d.egitmen2 && !d.egitmen2.basEgitmen && d.asistan2Odeme > 0)
        kisiler.push({ egId: d.egitmen2.id, ad: d.egitmen2.ad, tutar: d.asistan2Odeme });
      if (!kisiler.length) continue;
      kisiler.forEach(k => {
        k.odendi = egOdemeYapildiMi(si.id, idx, k.egId);
      });
      if (kisiler.every(k => k.odendi)) continue;
      sonuc.push({ siId: si.id, siAd: si.ad, idx, bas: d.donemAralik.bas, bitis: d.donemAralik.bitis, kisiler });
    }
  });
  return sonuc;
}
// Başka modüllerden değiştirilebilen değerler
/** @param {EgitmenBekleyen[]} v */
export function ata_EG_BEKLEYEN(v) {
  return (EG_BEKLEYEN = v);
}
const EG_KAPALI_BORC_TARIHI = '2026-12-26'; // bu tarihten itibaren kapanan sınıfın ödenmemiş dönemi uyarıda kalır (Fatih 26 Aralık 01:47)
/** @param {Sinif} si */
export function egKapaliBorcMu(si) {
  return si.durum === 'pasif' && (si.kapanisTarihi || '') >= EG_KAPALI_BORC_TARIHI;
}
