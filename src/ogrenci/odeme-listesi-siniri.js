import { sarmala } from '../cekirdek/ekler.js';
import { renderOgDetay } from './ogrenci-detayi.js';

/* Ödemeler: 'Daha Eski Ödemeler' */
export let OG_ODE_LIM = 3;
export function ogOdeDahaFazla() {
  OG_ODE_LIM += 10;
  renderOgDetay();
}

export function baslat() {
  sarmala(
    'openOgDetay',
    _o =>
      function () {
        OG_ODE_LIM = 3;
        return _o.apply(this, arguments);
      }
  );
  sarmala(
    'ogDetayTab',
    _t =>
      function () {
        OG_ODE_LIM = 3;
        return _t.apply(this, arguments);
      }
  );
}
