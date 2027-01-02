import { sarmala } from '../cekirdek/ekler.js';
import { CUR_SINIF, PAGE } from '../cekirdek/durum.js';
import { MASAUSTU } from '../ortak/masaustu.js';

export let __vtGecis;

export function baslat() {
  /* sınıf kartı <-> sınıf detayı ortak öğe geçişi */
  if (typeof document.startViewTransition !== 'function') return;
  var AZALT = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var KAYNAK = null,
    KT = 0;
  document.addEventListener(
    'click',
    function (e) {
      KAYNAK = e.target && e.target.closest ? e.target.closest('[onclick*="openSinifDetay("]') : null;
      clearTimeout(KT);
      KT = setTimeout(function () {
        KAYNAK = null;
      }, 400);
    },
    true
  );
  /** @param {HTMLElement[]} adlar */
  function bitir(adlar) {
    adlar.forEach(function (e) {
      if (e && e.style) e.style.viewTransitionName = '';
    });
    document.documentElement.classList.remove('vt-akt');
  }
  /** @param {Function} guncelle @param {HTMLElement} once @param {Function} sonra */
  function gec(guncelle, once, sonra) {
    var adlar = [];
    try {
      if (once) {
        once.style.viewTransitionName = 'sinif-kart';
        adlar.push(once);
      }
      document.documentElement.classList.add('vt-akt');
      var vt = document.startViewTransition(function () {
        __vtGecis = true;
        try {
          guncelle();
        } finally {
          __vtGecis = false;
        }
        var h = sonra();
        if (h) {
          h.style.viewTransitionName = 'sinif-kart';
          adlar.push(h);
        }
      });
      var son = function () {
        bitir(adlar);
      };
      vt.finished.then(son, son);
    } catch (e) {
      bitir(adlar);
      guncelle();
    }
  }

  {
    sarmala(
      'openSinifDetay',
      (/** @type {Function} */ asil) =>
        function (/** @type {string} */ id) {
          var kaynak = KAYNAK;
          KAYNAK = null;
          var ben = this,
            arg = arguments;
          var masaustu = false;
          try {
            masaustu = typeof MASAUSTU === 'function' && MASAUSTU() && PAGE === 'siniflar';
          } catch (e) {}
          if (!kaynak || AZALT || masaustu) return asil.apply(ben, arg);
          gec(
            function () {
              asil.apply(ben, arg);
            },
            kaynak,
            function () {
              return document.querySelector('#sinif-detay-content .sinif-detay-header');
            }
          );
        }
    );
  }

  {
    sarmala(
      'goBack',
      (/** @type {Function} */ geri) =>
        function () {
          var ben = this,
            arg = arguments,
            id = null,
            baslik = null;
          try {
            if (!AZALT && PAGE === 'sinif-detay') {
              id = CUR_SINIF;
              baslik = document.querySelector('#sinif-detay-content .sinif-detay-header');
            }
          } catch (e) {}
          if (!id || !baslik) return geri.apply(ben, arg);
          gec(
            function () {
              geri.apply(ben, arg);
            },
            baslik,
            function () {
              var k = document.querySelector('[onclick*="openSinifDetay(\'' + id + '\')"]');
              if (!k) return null;
              var r = k.getBoundingClientRect();
              return r.height > 0 && r.bottom > 0 && r.top < innerHeight ? k : null;
            }
          );
        }
    );
  }
}
