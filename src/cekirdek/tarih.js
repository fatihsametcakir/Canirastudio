import { simdikiZaman } from './saat.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';

export const AYLAR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık'
];
// helpers
/** @param {number} y @param {number} m */
export function ayKey(y, m) {
  return y + '-' + (m < 10 ? '0' : '') + m;
}
/** @param {string} k */
export function ayLabel(k) {
  if (!k) return '';
  const donemEs = /^d(\d+)$/.exec(k);
  if (donemEs) return parseInt(donemEs[1], 10) + 1 + '. Dönem'; // yeni sistem: dönem anahtarı (d0, d1, ...)
  const [y, m] = k.split('-');
  const d = new Date(parseInt(y), parseInt(m) - 1, 1);
  return d.toLocaleDateString(LC(), { month: 'long' }) + ' ' + y;
}
/** @param {string} s @param {number} d */
export function addDays(s, d) {
  const dt = new Date(s + 'T00:00:00');
  dt.setDate(dt.getDate() + d);
  return otTarihStr(dt);
}
/** @param {string | undefined} d */
export function formatDate(d) {
  if (!d) return '—';
  try {
    return new Date(d + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  } catch (e) {
    return d;
  }
}
/** @param {string | undefined} d */
export function formatDateUzun(d) {
  if (!d) return '—';
  try {
    return new Date(d + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  } catch (e) {
    return d;
  }
}
/** @param {string} d */
export function formatDateTamYil(d) {
  if (!d) return '—';
  try {
    return new Date(d + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long', year: 'numeric' });
  } catch (e) {
    return d;
  }
}
/** @param {string | undefined} d @param {any} [gecmisAyir] */
export function bitisCumle(d, gecmisAyir) {
  if (!d) return '—';
  try {
    const dt = new Date(d + 'T00:00:00');
    const gecti = d < bugunTarih(); // geçmişse "bitti"; geçmiş değilse "bitecek" (gecmisAyir) ya da "bitiyor"
    if (LANG === 'tr') {
      const ek = ['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'][dt.getMonth()];
      const ay = dt.toLocaleDateString('tr-TR', { month: 'long' });
      return dt.getDate() + ' ' + ay + "'" + ek + ' ' + (gecti ? 'bitti' : gecmisAyir ? 'bitecek' : 'bitiyor');
    }
    const tam = dt.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
    if (LANG === 'ru') return (gecti ? 'закончился ' : gecmisAyir ? 'закончится ' : 'до ') + tam;
    return (gecti ? 'ended ' : 'ends ') + tam;
  } catch (e) {
    return d;
  }
}
/** @param {string | undefined} d */
export function bitisEtiket(d) {
  const gecti = !!d && d < bugunTarih();
  return gecti ? L3('Bitti', 'Ended', 'Закончился') : t('bitis');
}
/** @param {string | undefined} d */
export function daysLeft(d) {
  if (!d) return 999;
  return Math.ceil((new Date(d + 'T00:00:00') - simdikiZaman()) / 864e5);
}
/** @param {string} ay */
export function ayDevamMi(ay) {
  const s = simdikiZaman();
  return ay === ayKey(s.getFullYear(), s.getMonth() + 1);
}
// ── YOKLAMA SİSTEMİ ────────────────────────────────────
export function bugunTarih() {
  const d = simdikiZaman();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
/** @param {Date} d */
export function otTarihStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Günler: Pzt=1, Sal=2, ..., Paz=7 (JS: 0=Paz, 1=Pzt, ...)
export const GUN_MAP = {
  pazartesi: 1,
  salı: 2,
  çarşamba: 3,
  perşembe: 4,
  cuma: 5,
  cumartesi: 6,
  pazar: 0
};

/** @param {Tarih} t @param {number} n */
export function donmaGun(t, n) {
  const d = new Date(t + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return _gunStr(d);
}

// bu aydan kaç ay ileri/geri
// Sınıfın ders günü JS dayOfWeek değeri
// ── SINIF GÜNÜ GEÇMİŞİ ─────────────────────────────────────────────────────
/** @param {Date} d */
export function _gunStr(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
