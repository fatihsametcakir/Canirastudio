import { L3, LC } from '../dil/ceviri.js';
import { manuelKisa } from '../hesap/hediye-etiketi.js';
import { hakGoster } from './hak-metni.js';

export function bitisKisa(d) {
  if (!d) return '—';
  try {
    const dt = new Date(d + 'T00:00:00');
    return L3('Bitiş', 'Ends', 'Окончание') + ': ' + dt.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  } catch (e) {
    return d;
  }
}
export function kalanDersMetni(h, gh) {
  const mk = manuelKisa(h, true);
  return L3('Kalan ders', 'Lessons left', 'Осталось уроков') + ': ' + hakGoster(h, gh) + (mk ? ' ' + mk : '');
}
