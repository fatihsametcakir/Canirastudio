import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { donmaPlan } from '../hesap/dondurma-kurallari.js';
import { showToast } from '../ortak/bildirim-kutusu.js';

/** @param {Ogrenci} og */
function donukKayitVar(og) {
  return S.siniflar.some(function (si) {
    return (
      (si.durum || 'aktif') !== 'pasif' &&
      (si.kayitlar || []).some(function (k) {
        return k.ogrenciId === og.id && (k.donduruldu || donmaPlan(og.id, si.id));
      })
    );
  });
}
/** @param {string} ogId @param {Kayit} k */
export function pasifDondurEngel(ogId, k) {
  var og = S.ogrenciler.find(function (o) {
    return o.id === ogId;
  });
  if (og && og.durum === 'pasif' && !(k && k.donduruldu)) {
    showToast(
      L3(
        'Pasif öğrenci dondurulamaz. Önce aktife alın.',
        'An inactive student can’t be frozen. Activate first.',
        'Неактивного ученика нельзя заморозить. Сначала активируйте.'
      ),
      'error'
    );
    return true;
  }
  return false;
}
/** Dondurulmuş öğrenci pasife alınamaz @param {Ogrenci} og */
export function donukPasifEngel(og) {
  if (!donukKayitVar(og)) return false;
  showToast(
    L3(
      'Dondurulmuş öğrenci pasife alınamaz. Önce çözün.',
      'A frozen student can’t be made inactive. Unfreeze first.',
      'Замороженного ученика нельзя сделать неактивным. Сначала разморозьте.'
    ),
    'error'
  );
  return true;
}
