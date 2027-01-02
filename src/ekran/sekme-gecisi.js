import { PAGE } from '../cekirdek/durum.js';
import { __swGecis } from './sekme-surukleme.js';
import { ata_goTo, goTo } from '../ortak/gezinme.js';

export function baslat() {
  var AZALT = false;
  try {
    AZALT = matchMedia('(prefers-reduced-motion:reduce)').matches;
  } catch (e) {}
  var KAYMA = 34,
    GIR = 340,
    CIK = 220,
    EGRI = 'cubic-bezier(.22,1,.36,1)';
  var g = goTo;
  if (typeof g !== 'function' || AZALT) return;
  ata_goTo(function (/** @type {string} */ p, /** @type {HTMLElement | undefined} */ btn) {
    var ok = false,
      yon = 1,
      eski = null,
      r0 = null;
    try {
      var navler = [].slice.call(document.querySelectorAll('.nav-item'));
      var ei = navler.findIndex(function (b) {
        return b.classList.contains('active');
      });
      var yi = btn ? navler.indexOf(btn) : -1;
      eski = document.querySelector('.page.active');
      ok =
        !__swGecis && p !== PAGE && eski && ei >= 0 && yi >= 0 && ei !== yi && !document.querySelector('.overlay.open');
      yon = yi > ei ? 1 : -1;
      if (ok) {
        r0 = eski.getBoundingClientRect();
        var kl = eski.cloneNode(true);
        kl.removeAttribute('id');
        [].forEach.call(kl.querySelectorAll('[id]'), function (x) {
          x.removeAttribute('id');
        });
        [].forEach.call(kl.querySelectorAll('input,textarea,select,button'), function (x) {
          x.tabIndex = -1;
        });
        kl.classList.remove('gec-ileri', 'gec-geri', 'gec-bitti');
        kl.classList.add('active');
        kl.style.cssText =
          'position:fixed;left:' +
          r0.left +
          'px;top:' +
          r0.top +
          'px;width:' +
          r0.width +
          'px;height:' +
          Math.min(r0.height, innerHeight * 1.5) +
          'px;overflow:hidden;margin:0;pointer-events:none;z-index:5;animation:none;';
        kl.setAttribute('aria-hidden', 'true');
        document.body.appendChild(kl);
        var a = kl.animate(
          [
            { transform: 'translateX(0)', opacity: 1 },
            { transform: 'translateX(' + -yon * KAYMA + 'px)', opacity: 0 }
          ],
          { duration: CIK, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }
        );
        a.onfinish = a.oncancel = function () {
          if (kl.parentNode) kl.parentNode.removeChild(kl);
        };
        setTimeout(function () {
          if (kl.parentNode) kl.parentNode.removeChild(kl);
        }, 600);
      }
    } catch (e) {
      ok = false;
    }
    var r = g.apply(this, arguments);
    if (ok) {
      try {
        var yeni = document.querySelector('.page.active');
        if (yeni && yeni.animate) {
          var h = document.documentElement,
            pr = h.style.overflowX;
          h.style.overflowX = 'clip';
          var b = yeni.animate(
            [
              { transform: 'translateX(' + yon * KAYMA + 'px)', opacity: 0.2 },
              { transform: 'translateX(0)', opacity: 1 }
            ],
            { duration: GIR, easing: EGRI }
          );
          var son = function () {
            h.style.overflowX = pr;
          };
          b.onfinish = son;
          b.oncancel = son;
          setTimeout(son, GIR + 150);
        }
      } catch (e) {}
    }
    return r;
  });
}
