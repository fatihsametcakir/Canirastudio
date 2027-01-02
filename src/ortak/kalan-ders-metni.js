import { L3, LC } from '../dil/ceviri.js';
import { manuelKisa } from '../hesap/hediye-etiketi.js';
import { hakGoster } from './hak-metni.js';

/** @param {string | undefined} d */
export function bitisKisa(d) {
  if (!d) return '—';
  try {
    const dt = new Date(d + 'T00:00:00');
    return L3('Bitiş: ', 'Ends: ', 'До ') + dt.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  } catch (e) {
    return d;
  }
}
/** @param {number} gh @param {HakSonucu | null} h */
export function kalanDersMetni(h, gh) {
  const mk = manuelKisa(h, true);
  return L3('Kalan ders', 'Lessons', 'Уроков') + ': ' + hakGoster(h, gh) + (mk ? ' ' + mk : '');
}
