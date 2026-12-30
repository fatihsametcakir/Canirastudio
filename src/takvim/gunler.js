import { LANG } from '../dil/ceviri.js';

// ── TAKVİM ────────────────────────────────────────────

const GUN_KISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const GUN_KISA_MAP = {
  tr: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
};
export function GUN_KISA_PAZ_BASI_F() {
  return GUN_KISA_MAP[LANG] || GUN_KISA_MAP.tr;
}
