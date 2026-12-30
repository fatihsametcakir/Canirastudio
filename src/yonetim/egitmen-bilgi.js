import { S } from '../cekirdek/durum.js';

export function egSecilir(dahil) {
  return S.egitmenler.filter(e => e.durum !== 'pasif' || (dahil || []).includes(e.id));
}
/** @param {string} x */
export function egNorm(x) {
  return String(x || '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}
export const EGL_ACIK = new Set();
