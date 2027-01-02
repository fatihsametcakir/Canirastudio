import { sarmala } from '../cekirdek/ekler.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';

/* Yoklama: kart/günlük/pencere başlığı tek satır; sığmazsa puntosu küçülür */

let b;

export function baslat() {
  b = document.getElementById('m-kayit-islem-title');
  if (b) b.classList.add('tek-satir-sigdir');
  ['yoklama-content', 'ylog-content'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el)
      new MutationObserver(function () {
        try {
          odemeSatirSigdir();
        } catch (e) {}
      }).observe(el, { childList: true, subtree: true });
  });
  if (b)
    new MutationObserver(function () {
      try {
        odemeSatirSigdir();
      } catch (e) {}
    }).observe(b, { childList: true, characterData: true, subtree: true });
  sarmala(
    'openModal',
    (/** @type {Function} */ o) =>
      function () {
        var r = o.apply(this, arguments);
        try {
          odemeSatirSigdir();
          setTimeout(odemeSatirSigdir, 60);
        } catch (e) {}
        return r;
      }
  );
}
