import { _rdAc, _rdKapat } from './sinif-donemleri.js';

export function baslat() {
  /* Çizim sırasında dönem/ödeme dizinleri önbelleğe alınır (99xb): tüm render* işlevleri sarılır, derinlik sayacı bitince önbellek silinir */

  /** @type {any} */
  var pencere = window;
  Object.getOwnPropertyNames(window).forEach(function (n) {
    if (!/^render[A-Z]/.test(n)) return;
    var f = pencere[n];
    if (typeof f !== 'function' || f.__rd) return;
    /** @type {any} */
    var w = /** @this {any} */ function () {
      _rdAc();
      try {
        return f.apply(this, arguments);
      } finally {
        _rdKapat();
      }
    };
    w.__rd = 1;
    try {
      Object.defineProperty(w, 'name', { value: n });
    } catch (e) {}
    pencere[n] = w;
  });
}
