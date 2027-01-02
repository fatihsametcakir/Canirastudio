import { sarmala } from '../cekirdek/ekler.js';

export function baslat() {
  /* Açılır liste (combo box) asılı kalma düzeltmesi */
  function blurSel() {
    var a = document.activeElement;
    if (a && a.tagName === 'SELECT') {
      try {
        a.blur();
      } catch (e) {}
    }
  }
  try {
    var d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    if (d && d.set && d.configurable) {
      Object.defineProperty(Element.prototype, 'innerHTML', {
        get: d.get,
        configurable: true,
        enumerable: d.enumerable,
        set: function (v) {
          var a = document.activeElement;
          if (a && a.tagName === 'SELECT' && a !== this && this.contains(a)) {
            try {
              a.blur();
            } catch (e) {}
          }
          return d.set.call(this, v);
        }
      });
    }
  } catch (e) {}
  ['showPage', 'goBack', 'drawerAc', 'drawerKapat', 'openModal', 'closeModal', 'goTo'].forEach(function (n) {
    var f = window[n];
    if (typeof f !== 'function') return;
    sarmala(
      n,
      (/** @type {Function} */ f) =>
        function () {
          blurSel();
          return f.apply(this, arguments);
        }
    );
  });
  document.addEventListener('visibilitychange', blurSel);
  window.addEventListener('pagehide', blurSel);
  window.addEventListener('pageshow', blurSel);
  window.addEventListener('popstate', blurSel);
  window.addEventListener('blur', blurSel);
  document.addEventListener(
    'touchstart',
    function (e) {
      var a = document.activeElement;
      if (a && a.tagName === 'SELECT' && e.target !== a && !(e.target.closest && e.target.closest('select'))) {
        try {
          a.blur();
        } catch (x) {}
      }
    },
    { passive: true, capture: true }
  );
}
