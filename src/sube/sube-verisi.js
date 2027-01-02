// Şube listesi, seçili şube ve verinin şubeye göre süzülmesi
import { S, S_RAW } from '../cekirdek/durum.js';
import { listeYaz } from '../cekirdek/havuz.js';

/* ── ŞUBE KATMANI ── ayarlar/subeler belgesinde 2+ şube varsa devreye girer; yoksa uygulama eskisi gibi çalışır.
   subeId'si olmayan eski kayıtlar listedeki İLK şubeye (Kadıköy) aittir. Öğrenci ve eğitmen kartları ortak havuzdadır. */
export const SUBE_KOLEKSIYON = ['siniflar', 'odemeler', 'ozelPaketler', 'ozelSeanslar', 'yoklamalar', 'videoSiniflar']; // onaylanınca çalışacak işlemler (ayrıntı: ÖDEME ONAY SİSTEMİ bölümü)
export let SUBE = {
  liste: /** @type {any[]} */ ([]),
  aktif: /** @type {any} */ (null)
}; /* son gelen verinin imzası: bellekteki nesneler yerinde değişse de aynı veri ekranı yeniden çizmez (pırpır) */
/** @param {any} id */
export function subeAktifYaz(id) {
  SUBE.aktif = id;
}
export function subeAktifMi() {
  return SUBE.liste.length >= 2 && !!SUBE.aktif;
}
export function subeVarsayilanId() {
  return SUBE.liste[0] ? SUBE.liste[0].id : null;
}
function subeKayitUygun(r) {
  return (r.subeId || subeVarsayilanId()) === SUBE.aktif;
}
/** @param {string} key @param {unknown} arr */
export function subeSuz(key, arr) {
  if (!subeAktifMi() || !Array.isArray(arr)) return arr;
  if (SUBE_KOLEKSIYON.includes(key)) return arr.filter(subeKayitUygun);
  if (key === 'ogrenciler') {
    const kayitli = new Set();
    (S_RAW.siniflar || [])
      .filter(subeKayitUygun)
      .forEach(si => (si.kayitlar || []).forEach(k => kayitli.add(k.ogrenciId)));
    const ilk = SUBE.aktif === subeVarsayilanId();
    return arr.filter(o =>
      Array.isArray(o.subeIds) ? o.subeIds.includes(SUBE.aktif) || kayitli.has(o.id) : kayitli.has(o.id) || ilk
    );
  }
  return arr;
}
export function subeYenidenUygula() {
  [...SUBE_KOLEKSIYON, 'ogrenciler'].forEach(k => {
    if (S_RAW[k]) listeYaz(k, subeSuz(k, S_RAW[k]));
  });
}
/** @param {boolean} yeni @param {string} col */
export function subeEtiketle(col, data, yeni) {
  if (!subeAktifMi() || !data || typeof data !== 'object') return data;
  if (SUBE_KOLEKSIYON.includes(col) && data.subeId === undefined) return { ...data, subeId: SUBE.aktif };
  if (yeni && col === 'ogrenciler' && data.subeIds === undefined) return { ...data, subeIds: [SUBE.aktif] };
  return data;
}
