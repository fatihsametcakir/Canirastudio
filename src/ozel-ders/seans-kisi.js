import { S } from '../cekirdek/durum.js';

// Özel ders takviminde "öğrenci" yerine eğitmen de seçilebilir (id: 'eg:<egitmenId>') — asistan gibi davranır
/** @param {string | undefined} id */
export function seansKisi(id) {
  if (typeof id === 'string' && id.indexOf('eg:') === 0) {
    const e = S.egitmenler.find(x => x.id === id.slice(3));
    return e ? { id, ad: e.ad + ' ★', soyad: '', asistan: true, durum: 'aktif', _egitmen: true } : null;
  }
  return S.ogrenciler.find(o => o.id === id);
}
