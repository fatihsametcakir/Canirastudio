import { CUR_KAYIT, CUR_SINIF, S } from '../cekirdek/durum.js';

/* Dondurulmuş öğrencide 'Pasife Al' düğmeleri soluk (99xzw); görünüm: .dondur-kapali; basınca neden alınamadığını söyleyen uyarı */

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
  var donuk = {},
    aktif = {};
  S.siniflar.forEach(function (si) {
    if ((si.durum || 'aktif') === 'pasif') return;
    (si.kayitlar || []).forEach(function (k) {
      if (k.donduruldu) donuk[k.ogrenciId] = 1;
    });
  });
  S.ogrenciler.forEach(function (o) {
    if (o.durum === 'aktif') aktif[o.id] = 1;
  });
  /* pasif öğrencide aynı düğme 'Aktife Al' olur: o her zaman açık */
  /** @param {string} id */
  function kapaliMi(id) {
    return !!(donuk[id] && aktif[id]);
  }
  document
    .querySelectorAll('button[onclick^="toggleOgrenciDurum("],button[onclick^="ogDetayDurumDegistir("]')
    .forEach(function (b) {
      var m = /\('([^']+)'\)/.exec(b.getAttribute('onclick') || '');
      if (m) isle(b, kapaliMi(m[1]));
    });
  var kb = document.querySelector('#m-kayit-islem-content button[onclick="kayitOgrenciPasife()"]');
  if (kb) {
    var si = S.siniflar.find(function (s) {
      return s.id === CUR_SINIF;
    });
    var k =
      si &&
      (si.kayitlar || []).find(function (x) {
        return x.id === CUR_KAYIT;
      });
    isle(kb, !!k && kapaliMi(k.ogrenciId));
  }
}

export function baslat() {
  new MutationObserver(function () {
    if (!bekle) {
      bekle = true;
      requestAnimationFrame(isaretle);
    }
  }).observe(document.body, { childList: true, subtree: true });
}
