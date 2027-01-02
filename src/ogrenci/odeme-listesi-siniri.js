import { ekraniCiz } from '../cekirdek/cizim.js';
import { sarmala } from '../cekirdek/ekler.js';

/* Ödemeler: 'Daha Eski Ödemeler' */
export let OG_ODE_LIM = 3;
export function ogOdeDahaFazla() {
  OG_ODE_LIM += 10;
  ekraniCiz('ogrenci-detayi');
}

export function baslat() {
  sarmala(
    'openOgDetay',
    (/** @type {Function} */ _o) =>
      function () {
        OG_ODE_LIM = 3;
        return _o.apply(this, arguments);
      }
  );
  sarmala(
    'ogDetayTab',
    (/** @type {Function} */ _t) =>
      function () {
        OG_ODE_LIM = 3;
        return _t.apply(this, arguments);
      }
  );
}
