import { sarmala } from '../cekirdek/ekler.js';
import { CUR_KAYIT, CUR_SINIF, S } from '../cekirdek/durum.js';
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
function pasifDondurEngel(ogId, k) {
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

export function baslat() {
  sarmala(
    'ogrenciPasifeAlAkis',
    (/** @type {Function} */ _p) =>
      function (/** @type {string} */ id) {
        var og = S.ogrenciler.find(function (o) {
          return o.id === id;
        });
        if (og && donukKayitVar(og)) {
          showToast(
            L3(
              'Dondurulmuş öğrenci pasife alınamaz. Önce çözün.',
              'A frozen student can’t be made inactive. Unfreeze first.',
              'Замороженного ученика нельзя сделать неактивным. Сначала разморозьте.'
            ),
            'error'
          );
          return;
        }
        return _p.apply(this, arguments);
      }
  );
  sarmala(
    'toggleDondur',
    (/** @type {Function} */ _t) =>
      async function () {
        var si = S.siniflar.find(function (s) {
          return s.id === CUR_SINIF;
        });
        var k =
          si &&
          si.kayitlar.find(function (x) {
            return x.id === CUR_KAYIT;
          });
        if (k && pasifDondurEngel(k.ogrenciId, k)) return;
        return _t.apply(this, arguments);
      }
  );
  sarmala(
    'ogDetayDondurKayit',
    (/** @type {Function} */ _d) =>
      function (/** @type {string} */ siId, /** @type {string} */ kayitId) {
        var si = S.siniflar.find(function (x) {
          return x.id === siId;
        });
        var k =
          si &&
          si.kayitlar.find(function (x) {
            return x.id === kayitId;
          });
        if (k && pasifDondurEngel(k.ogrenciId, k)) return;
        return _d.apply(this, arguments);
      }
  );
}
