import { S } from '../cekirdek/durum.js';

export const RENK_BAR = ['#ff6b6b', '#a78bfa', '#22d3ee', '#34d399', '#f472b6', '#fbbf24'];
export const RENK_GC = ['gc-red', 'gc-purple', 'gc-cyan', 'gc-green', 'gc-pink', 'gc-amber'];
/** @param {string | undefined} id */
export function egitmenRenk(id) {
  if (!id) return '#5c5a78';
  const idx = S.egitmenler.findIndex(e => e.id === id);
  if (idx >= 0 && /^can(\s|$)/i.test((S.egitmenler[idx].ad || '').trim())) return '#ffffff'; // Can: parlak beyaz
  return OT_EGITMEN_PALET[(idx < 0 ? 0 : idx) % OT_EGITMEN_PALET.length];
}
// Eğitmen renkleri: cinsiyet renklerinden (pembe/mavi/turuncu) uzak tonlar
const OT_EGITMEN_PALET = ['#22c55e', '#a855f7', '#0d9488', '#64748b', '#84cc16', '#dc2626'];
