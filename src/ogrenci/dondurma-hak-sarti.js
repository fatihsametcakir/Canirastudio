import { sarmala } from '../cekirdek/ekler.js';
import { CUR_KAYIT, CUR_SINIF, S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { _rdAc, _rdKapat } from '../hesap/sinif-donemleri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { donmaHakBittiMetni, donmaHakBittiMi } from './dondurma-metni.js';

/* TEST: dondurma hak şartı (99xz) */

/** @param {string} ogId @param {string} siId */
function kayitBul(ogId, siId) {
  var si = S.siniflar.find(function (x) {
    return x.id === siId;
  });
  return (
    si &&
    (si.kayitlar || []).find(function (x) {
      return x.ogrenciId === ogId;
    })
  );
}
/* Kayıt bazında: Çöz her zaman serbest; tek ders serbest; paket kaydında kalan ders >= 1 şart */
/** @param {string} ogId @param {string} siId */
export function dondurulabilirMi(ogId, siId) {
  var k = kayitBul(ogId, siId);
  if (!k) return false;
  if (k.donduruldu) return true;
  if (donmaHakBittiMi(ogId, siId)) return false;
  if (k.tip !== 'paket') return true;
  var h = hesaplaKayit(ogId, siId);
  return !!h && (h.hak || 0) >= 1;
}
/* Öğrenci bazında düğme durumu: 'yok' | 'coz' (hepsi donuk) | 'ok' | 'kapali' (hiçbiri dondurulamaz ve donuk kayıt yok) */
/** @param {string} ogId */
export function ogDondurDurum(ogId) {
  var acik = [];
  S.siniflar.forEach(function (si) {
    if ((si.durum || 'aktif') === 'pasif') return;
    var k = (si.kayitlar || []).find(function (x) {
      return x.ogrenciId === ogId;
    });
    if (k) acik.push({ si: si, k: k });
  });
  if (!acik.length) return 'yok';
  if (
    acik.every(function (x) {
      return x.k.donduruldu;
    })
  )
    return 'coz';
  if (
    acik.some(function (x) {
      return x.k.donduruldu || dondurulabilirMi(ogId, x.si.id);
    })
  )
    return 'ok';
  return 'kapali';
}
/** @param {string} ogId @param {string} [siId] */
function uyari(ogId, siId) {
  var l = siId
    ? [siId]
    : S.siniflar
        .filter(function (si) {
          return (si.durum || 'aktif') !== 'pasif' && kayitBul(ogId, si.id);
        })
        .map(function (si) {
          return si.id;
        });
  var b = l.find(function (i) {
    var k = kayitBul(ogId, i),
      h = k && k.tip === 'paket' ? hesaplaKayit(ogId, i) : null;
    return k && donmaHakBittiMi(ogId, i) && (k.tip !== 'paket' || (h && (h.hak || 0) >= 1));
  });
  if (b) {
    showToast(donmaHakBittiMetni(ogId, b), 'error');
    return;
  }
  showToast(
    L3(
      'Dersi yok: dondurulamaz. Ödeme alın veya pasife alın.',
      'No lessons left: can’t freeze. Take a payment or make inactive.',
      'Занятий нет: заморозка невозможна. Примите оплату или переведите в неактивные.'
    ),
    'error'
  );
}
/* Korumalar (tüm yollar buradan geçer) */
/* Görünüm: kapalı düğmeler soluk (ekran yeniden çizilince işaretlenir; yalnızca sınıf ekler, çizimi tetiklemez) */
/** @param {boolean} kapali @param {HTMLElement} b */
function isle(b, kapali) {
  if (kapali !== b.classList.contains('dondur-kapali')) {
    b.classList.toggle('dondur-kapali', kapali);
    b.setAttribute('aria-disabled', kapali ? 'true' : 'false');
  }
}
let bekle = false;
function isaretle() {
  bekle = false;
  /* hız: çizim kapsamlı ödeme dizini (99xb) açık tutulur, 1000 öğrencide de hızlı kalır */
  var _kap = typeof _rdAc === 'function' && typeof _rdKapat === 'function';
  if (_kap) _rdAc();
  try {
    isaretleIc();
  } finally {
    if (_kap) _rdKapat();
  }
}
function isaretleIc() {
  document.querySelectorAll('button[onclick^="ogDetayDondur(\'"]').forEach(function (b) {
    var m = /ogDetayDondur\('([^']+)'\)/.exec(b.getAttribute('onclick') || '');
    if (!m) return;
    isle(b, ogDondurDurum(m[1]) === 'kapali');
  });
  document.querySelectorAll('button[onclick^="anaKayitDondur("]').forEach(function (b) {
    var m = /** @type {RegExpExecArray} */ (
      /anaKayitDondur\('([^']+)','([^']+)'\)/.exec(b.getAttribute('onclick') || '')
    );
    if (!m) return;
    var si = S.siniflar.find(function (x) {
      return x.id === m[1];
    });
    var k =
      si &&
      (si.kayitlar || []).find(function (x) {
        return x.id === m[2];
      });
    isle(b, !!k && !k.donduruldu && !dondurulabilirMi(k.ogrenciId, m[1]));
  });
  document.querySelectorAll('#dondur-sec-liste button[onclick*="ogDetayDondurKayit"]').forEach(function (b) {
    var m = /** @type {RegExpExecArray} */ (
      /ogDetayDondurKayit\('([^']+)','([^']+)'\)/.exec(b.getAttribute('onclick') || '')
    );
    if (!m) return;
    var si = S.siniflar.find(function (x) {
      return x.id === m[1];
    });
    var k =
      si &&
      (si.kayitlar || []).find(function (x) {
        return x.id === m[2];
      });
    isle(b, !!k && !k.donduruldu && !dondurulabilirMi(k.ogrenciId, m[1]));
  });
  var kb = document.querySelector('#m-kayit-islem-content button[onclick="toggleDondur()"]');
  if (kb) {
    var s2 = S.siniflar.find(function (s) {
      return s.id === CUR_SINIF;
    });
    var k2 =
      s2 &&
      (s2.kayitlar || []).find(function (x) {
        return x.id === CUR_KAYIT;
      });
    isle(kb, !!k2 && !k2.donduruldu && !dondurulabilirMi(k2.ogrenciId, CUR_SINIF));
  }
}

export function baslat() {
  sarmala(
    'toggleDondur',
    (/** @type {Function} */ _t) =>
      async function () {
        var si = S.siniflar.find(function (s) {
          return s.id === CUR_SINIF;
        });
        var k =
          si &&
          (si.kayitlar || []).find(function (x) {
            return x.id === CUR_KAYIT;
          });
        if (k && !k.donduruldu && !dondurulabilirMi(k.ogrenciId, CUR_SINIF)) {
          uyari(k.ogrenciId, CUR_SINIF);
          return;
        }
        return _t.apply(this, arguments);
      }
  );
  sarmala(
    'ogDetayDondurKayit',
    (/** @type {Function} */ _k) =>
      function (/** @type {string} */ siId, /** @type {string} */ kayitId) {
        var si = S.siniflar.find(function (x) {
          return x.id === siId;
        });
        var k =
          si &&
          (si.kayitlar || []).find(function (x) {
            return x.id === kayitId;
          });
        if (k && !k.donduruldu && !dondurulabilirMi(k.ogrenciId, siId)) {
          uyari(k.ogrenciId, siId);
          return;
        }
        return _k.apply(this, arguments);
      }
  );
  sarmala(
    'anaKayitDondur',
    (/** @type {Function} */ _a) =>
      function (/** @type {string} */ siId, /** @type {string} */ kayitId) {
        var si = S.siniflar.find(function (x) {
          return x.id === siId;
        });
        var k =
          si &&
          (si.kayitlar || []).find(function (x) {
            return x.id === kayitId;
          });
        if (k && !k.donduruldu && !dondurulabilirMi(k.ogrenciId, siId)) {
          uyari(k.ogrenciId, siId);
          return;
        }
        return _a.apply(this, arguments);
      }
  );
  sarmala(
    'ogDetayDondur',
    (/** @type {Function} */ _o) =>
      function (/** @type {string} */ ogId) {
        if (ogDondurDurum(ogId) === 'kapali') {
          uyari(ogId);
          return;
        }
        return _o.apply(this, arguments);
      }
  );
  new MutationObserver(function () {
    if (!bekle) {
      bekle = true;
      requestAnimationFrame(isaretle);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
