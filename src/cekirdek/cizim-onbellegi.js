import { _rdAc, _rdKapat } from '../hesap/sinif-donemleri.js';

export function baslat() {
  /* Çizim sırasında dönem/ödeme dizinleri önbelleğe alınır (99xb): tüm render* işlevleri sarılır, derinlik sayacı bitince önbellek silinir */

  Object.getOwnPropertyNames(window).forEach(function (n) {
    if (!/^render[A-Z]/.test(n)) return;
    var f = window[n];
    if (typeof f !== 'function' || f.__rd) return;
    var w = function () {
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
    window[n] = w;
  });
}
