import { L3 } from '../dil/ceviri.js';

export const durumAdi = x => (x.pasif ? L3('Pasif', 'Inactive', 'Неактивно') : L3('Aktif', 'Active', 'Активно'));
// Şube/stüdyo listelerinde ekleme-silme-yeniden adlandırma farkı (id'ye göre)
/** @param {string} etiket */
export function listeFarklari(eski, yeni, etiket) {
  const r = [],
    e = new Map((eski || []).map(x => [String(x.id), x.ad])),
    y = new Map((yeni || []).map(x => [String(x.id), x.ad]));
  for (const [id, ad] of y) {
    if (!e.has(id)) r.push({ ad: etiket, eski: '—', yeni: ad + ' (yeni)' });
    else if (e.get(id) !== ad) r.push({ ad: etiket, eski: e.get(id), yeni: ad });
  }
  for (const [id, ad] of e) {
    if (!y.has(id)) r.push({ ad: etiket, eski: ad, yeni: '— (silindi)' });
  }
  return r;
}
