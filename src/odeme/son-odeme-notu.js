import { sarmala } from '../cekirdek/ekler.js';
import { EDIT_ODEME, S } from '../cekirdek/durum.js';
import { L3, LC } from '../dil/ceviri.js';
import { OD_TIP } from './form-durumu.js';

export let odSonNotGuncelle;

/** @param {string} i */
function el(i) {
  return document.getElementById(i);
}
function guncelle() {
  var n = el('od-son-not');
  if (!n) return;
  var gizle = function () {
    n.style.display = 'none';
    n.innerHTML = '';
  };
  try {
    if (typeof EDIT_ODEME !== 'undefined' && EDIT_ODEME) return gizle();
    var h = el('od-hediye');
    if (h && h.checked) return gizle();
    var siId = (el('od-sinif') || {}).value,
      ogId = (el('od-ogrenci') || {}).value;
    if (!siId || !ogId) return gizle();
    var tip = typeof OD_TIP !== 'undefined' && OD_TIP === 'tekders' ? 'tekders' : 'aylik';
    var ods = (S.odemeler || []).filter(function (o) {
      return (
        o.ogrenciId === ogId &&
        o.sinifId === siId &&
        !o.hediye &&
        (o.tutar || 0) > 0 &&
        o.tarih &&
        (o.odTip === 'tekders' ? 'tekders' : 'aylik') === tip
      );
    });
    if (!ods.length) return gizle();
    ods.sort(function (a, b) {
      return a.tarih < b.tarih ? 1 : a.tarih > b.tarih ? -1 : 0;
    });
    var son = ods[0],
      tu = el('od-tutar'),
      cur = Number((tu && tu.value) || 0);
    if (Number(son.tutar) === cur) return gizle();
    var tut = Number(son.tutar).toLocaleString('tr-TR') + ' ₺';
    var tar = new Date(son.tarih + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
    n.innerHTML =
      '<span>' +
      L3('Son ödeme', 'Last payment', 'Последняя оплата') +
      ': <b>' +
      tut +
      '</b> (' +
      tar +
      ')</span><button type="button" class="od-son-kullan" data-t="' +
      son.tutar +
      '">' +
      L3('Bunu Kullan', 'Use This', 'Использовать') +
      '</button>';
    n.style.display = 'flex';
  } catch (e) {
    gizle();
  }
}

export function baslat() {
  odSonNotGuncelle = guncelle;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.od-son-kullan');
    if (!b) return;
    var tu = el('od-tutar');
    if (tu) {
      tu.value = b.getAttribute('data-t');
      tu.dispatchEvent(new Event('input', { bubbles: true }));
    }
    guncelle();
  });
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'od-tutar') guncelle();
  });
  ['openOdemeModal', 'odSinifChange', 'odOgrenciChange', 'setOdTip', 'odHediyeDegisti'].forEach(function (f) {
    var o = window[f];
    if (typeof o !== 'function') return;
    sarmala(
      f,
      (/** @type {Function} */ o) =>
        function () {
          var r = o.apply(this, arguments);
          try {
            setTimeout(guncelle, 0);
          } catch (e) {}
          return r;
        }
    );
  });
}
