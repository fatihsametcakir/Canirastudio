import { S, S_RAW } from '../cekirdek/durum.js';
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { subeAktifMi } from '../sube/sube-verisi.js';
import { BILDIRIM_BASLANGIC } from './durum.js';

// 28 Kas 2026 16:40 (TR): bundan önceki hareketler bildirimde gösterilmez
const BILDIRIM_OLAYLAR = {
  odeme: [
    'odeme_eklendi',
    'ozel_odeme_eklendi',
    'odeme_iptal',
    'ozel_odeme_iptal',
    'ozel_paket_iptal',
    'odeme_duzenlendi',
    'ozel_odeme_duzenlendi',
    'ozel_paket_duzenlendi',
    'ders_dusuldu'
  ],
  ogrenci: ['ogrenci_eklendi', 'pasif', 'aktif', 'dondur', 'coz']
};
/** @param {GecmisOlay} g */
export const bildirimOdemeMi = g => BILDIRIM_OLAYLAR.odeme.includes(g.olay);
/** @param {string} tab */
function bildirimAnahtar(tab) {
  return 'bgoruldu_' + tab + '_' + String(onayKendiEposta() || '').toLowerCase();
}
/** @param {string} tab */
export function bildirimGoruldu(tab) {
  try {
    const a = bildirimAnahtar(tab);
    let v = localStorage.getItem(a);
    if (v === null) {
      localStorage.setItem(a, String(Date.now()));
      return Date.now();
    }
    return parseInt(v, 10) || 0;
  } catch (e) {
    return Date.now();
  }
}
/** @param {string} tab */
export function bildirimGoruldu_isaretle(tab) {
  try {
    localStorage.setItem(bildirimAnahtar(tab), String(Date.now()));
  } catch (e) {}
}
export let BLD_LIM = 60,
  BLD_ESKI = false;
/** @param {GecmisOlay} g */
function bildirimSubedeMi(g) {
  if (!subeAktifMi()) return true;
  try {
    if (g.sinifId && (S_RAW.siniflar || []).some(x => x.id === g.sinifId))
      return S.siniflar.some(x => x.id === g.sinifId);
    if (g.paketId && (S_RAW.ozelPaketler || []).some(x => x.id === g.paketId))
      return S.ozelPaketler.some(x => x.id === g.paketId);
    return S.ogrenciler.some(o => o.id === g.ogrenciId);
  } catch (e) {
    return true;
  }
}
/* İşlemi yapan, bakan kişinin kendisi mi: listede 'Siz' yazar, zil sayısına ve 'Yeni' işaretine girmez */
/** @param {GecmisOlay} g */
export function bildirimBenden(g) {
  const ben = String(onayKendiEposta() || '').toLowerCase();
  return !!ben && String(g.kullanici || '').toLowerCase() === ben;
}
/** @param {string} tab @param {boolean} [sinirsiz] */
export function bildirimOlaylari(tab, sinirsiz) {
  const lim = BLD_ESKI ? BILDIRIM_BASLANGIC : Math.max(Date.now() - 14 * 86400000, BILDIRIM_BASLANGIC);
  const l = (S.ogrenciGecmisi || [])
    .filter(
      g =>
        BILDIRIM_OLAYLAR[tab].includes(g.olay) &&
        (g.olay !== 'coz' || !g.iptal) &&
        (g.olusturma || 0) > lim &&
        bildirimSubedeMi(g)
    )
    .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
  return sinirsiz ? l : l.slice(0, BLD_LIM);
}
/** @param {string} tab */
export function bildirimDahaEskiVarMi(tab) {
  try {
    const ts = tab === 'tumu' ? ['odeme', 'ogrenci'] : [tab];
    let n = 0;
    ts.forEach(x => {
      n += bildirimOlaylari(x, true).length;
    });
    if (n > BLD_LIM) return true;
    if (!BLD_ESKI) {
      const _e = BLD_ESKI;
      BLD_ESKI = true;
      let m = 0;
      ts.forEach(x => {
        m += bildirimOlaylari(x, true).length;
      });
      BLD_ESKI = _e;
      return m > n;
    }
  } catch (e) {}
  return false;
}
/** @param {string} tab */
export function bildirimYeniSayi(tab) {
  try {
    const g = bildirimGoruldu(tab);
    return bildirimOlaylari(tab, true).filter(x => (x.olusturma || 0) > g && !bildirimBenden(x)).length;
  } catch (e) {
    return 0;
  }
}

/** @param {boolean} v */
export function ata_BLD_ESKI(v) {
  return (BLD_ESKI = v);
}

/** @param {number} v */
export function ata_BLD_LIM(v) {
  return (BLD_LIM = v);
}
