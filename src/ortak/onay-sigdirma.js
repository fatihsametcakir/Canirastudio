import { sarmala } from '../cekirdek/ekler.js';
import { odemeSatirSigdir } from './sigdirma.js';

export function baslat() {
  sarmala(
    'confirm_',
    (/** @type {Function} */ c) =>
      function () {
        var r = c.apply(this, arguments);
        try {
          setTimeout(function () {
            if (odemeSatirSigdir) odemeSatirSigdir();
          }, 30);
        } catch (e) {}
        return r;
      }
  );
}
