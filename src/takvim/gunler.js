import { LANG } from '../dil/ceviri.js';

// ── TAKVİM ────────────────────────────────────────────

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
const GUN_KISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const GUN_KISA_MAP = {
  tr: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
};
export function GUN_KISA_PAZ_BASI_F() {
  return GUN_KISA_MAP[LANG] || GUN_KISA_MAP.tr;
}
