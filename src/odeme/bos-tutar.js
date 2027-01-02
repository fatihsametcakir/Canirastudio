import { sarmala } from '../cekirdek/ekler.js';
import { EDIT_ODEME } from '../cekirdek/durum.js';
import { OD_BOS } from './odeme-formu.js';
import { OD_HEDIYE_ONCEKI_TUTAR } from './hediye-odeme.js';

/* TEST: grup ödemesinde tutar boş gelir */

let tu = function () {
  return document.getElementById('od-tutar');
};

export function baslat() {
  sarmala(
    'openOdemeModal',
    (/** @type {Function} */ _open) =>
      function (
        /** @type {string | null | undefined} */ preOg,
        /** @type {string | null | undefined} */ preSi,
        /** @type {string | undefined} */ editId
      ) {
        var r = _open.apply(this, arguments);
        if (!editId && !preOg && !preSi) {
          var e = tu();
          if (e) e.value = '';
        }
        return r;
      }
  );
  sarmala(
    'odSinifChange',
    (/** @type {Function} */ _sc) =>
      function () {
        var e = tu(),
          cur = e ? e.value : '';
        var r = _sc.apply(this, arguments);
        e = tu();
        if (e && OD_BOS && !EDIT_ODEME && !e.disabled) e.value = cur;
        return r;
      }
  );
  sarmala(
    'odHediyeDegisti',
    (/** @type {Function} */ _hd) =>
      function () {
        var e = tu(),
          oncekiDisabled = e && e.disabled,
          prev = OD_HEDIYE_ONCEKI_TUTAR;
        var r = _hd.apply(this, arguments);
        e = tu();
        if (e && oncekiDisabled && !e.disabled && OD_BOS && !EDIT_ODEME && !(prev && prev !== '0')) e.value = '';
        return r;
      }
  );
}
