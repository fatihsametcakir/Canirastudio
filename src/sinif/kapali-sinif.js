import { sarmala } from '../cekirdek/ekler.js';
import { S } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';

/* Kapalı sınıf düğme düzeni (99xzf) */

export function baslat() {
  sarmala(
    'renderSinifDetay',
    (/** @type {Function} */ o) =>
      function (/** @type {string | null} */ siId) {
        var r = o.apply(this, arguments);
        try {
          var si = S.siniflar.find(function (x) {
            return x.id === siId;
          });
          var el = document.getElementById('sinif-detay-content');
          if (!si || si.durum !== 'pasif' || !el) return r;
          var ekle = el.querySelector('button[onclick^="openSinifOgrenci"]');
          if (ekle) {
            ekle.className = 'btn btn-green btn-sm';
            ekle.setAttribute('onclick', "sinifDurumToggle('" + si.id + "')");
            ekle.innerHTML = '✓ ' + t('sinifi_ac');
          }
          var qr = el.querySelector('button[onclick^="qrGoster"]');
          if (qr) {
            qr.disabled = true;
            qr.style.opacity = '.4';
            qr.style.pointerEvents = 'none';
          }
          var dg = document.getElementById('sd-diger-btn');
          if (dg) {
            dg.removeAttribute('aria-expanded');
            dg.removeAttribute('id');
            dg.setAttribute('onclick', "openSinifGecmisi('" + si.id + "')");
            dg.innerHTML = '📜 ' + t('gecmis');
          }
          var pn = document.getElementById('sd-diger');
          if (pn) pn.remove();
        } catch (e) {}
        return r;
      }
  );
}
