import { sarmala } from '../cekirdek/ekler.js';
import { PORTAL_OG_ID } from '../portal/durum.js';

export let __kmIsk;

export function baslat() {
  if (__kmIsk) return;
  __kmIsk = 1;
  var azalt = false;
  try {
    azalt = matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}
  /* ===== (2) Kaydet düğmesi ===== */
  var SON = new WeakSet();
  var AKT = null; /* {btn, html, w, bitti, modal} */
  /** @param {HTMLElement} btn */
  function modalDe(btn) {
    var o = btn.closest && btn.closest('.overlay');
    return o ? o.id : null;
  }
  /** @param {HTMLElement} btn */
  function basla(btn) {
    if (AKT && AKT.btn === btn) return;
    if (AKT) geri(AKT);
    var r = btn.getBoundingClientRect();
    AKT = {
      btn: btn,
      html: btn.innerHTML,
      w: btn.style.width,
      mw: btn.style.minWidth,
      bitti: false,
      modal: modalDe(btn)
    };
    btn.style.width = Math.round(r.width) + 'px';
    btn.style.minWidth = Math.round(r.width) + 'px';
    btn.classList.add('km-yuk');
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span class="km-spin"></span>';
  }
  /** @param {{ bitti: boolean, btn: HTMLElement, html: string, modal: string, mw: string, w: string }} m */
  function geri(m) {
    if (!m || !m.btn) return;
    var b = m.btn;
    b.classList.remove('km-yuk', 'km-ok');
    b.removeAttribute('aria-busy');
    b.innerHTML = m.html;
    b.style.width = m.w;
    b.style.minWidth = m.mw;
    if (AKT === m) AKT = null;
  }
  function basari(m) {
    m.bitti = true;
    var b = m.btn;
    b.classList.remove('km-yuk');
    b.classList.add('km-ok');
    b.innerHTML = '<span class="km-tik">✓</span>';
  }
  new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i],
        t = m.target;
      if (!t || t.tagName !== 'BUTTON') continue;
      var var_ = t.classList.contains('kaydediliyor');
      if (!var_) {
        SON.delete(t);
      }
      if (var_ && !SON.has(t) && !(AKT && AKT.btn === t)) basla(t);
      else if (!var_ && AKT && AKT.btn === t && !AKT.bitti)
        geri(AKT); /* kayıt bitti ama pencere kapanmadı: uyarı/hata */
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

  sarmala(
    'closeModal',
    (/** @type {Function} */ cm) =>
      function (/** @type {string} */ id) {
        var m = AKT;
        if (m && !m.bitti && m.modal && m.modal === id) {
          var el = document.getElementById(id);
          if (el && el.contains(m.btn)) {
            basari(m);
            var self = this,
              args = arguments;
            setTimeout(
              function () {
                cm.apply(self, args);
                SON.add(m.btn);
                geri(m);
              },
              azalt ? 120 : 420
            );
            return;
          }
        }
        return cm.apply(this, arguments);
      }
  );
  /* ===== (3) İskelet yükleme ===== */
  var kapat;
  function iskeletAc() {
    if (document.getElementById('iskelet')) return;
    var d = document.createElement('div');
    d.id = 'iskelet';
    d.setAttribute('aria-hidden', 'true');
    var satirlar = '';
    for (var i = 0; i < 5; i++) satirlar += '<div class="is-blok is-satir"></div>';
    d.innerHTML =
      '<div class="is-kap"><div class="is-blok is-ust"></div>' +
      '<div class="is-ic"><div class="is-iki"><div class="is-blok"></div><div class="is-blok"></div></div>' +
      '<div class="is-blok is-kart"></div><div class="is-blok is-baslik"></div>' +
      satirlar +
      '</div>' +
      '<div class="is-blok is-alt"></div></div>';
    document.body.appendChild(d);
    var ld = document.getElementById('loading');
    var bitti = false;
    kapat = function () {
      if (bitti) return;
      bitti = true;
      try {
        ob.disconnect();
      } catch (e) {}
      d.classList.add('kapan');
      setTimeout(function () {
        if (d.parentNode) d.parentNode.removeChild(d);
      }, 300);
    };
    var ob = new MutationObserver(function () {
      if (ld && ld.style.display === 'none') kapat();
    });
    if (ld) ob.observe(ld, { attributes: true, attributeFilter: ['style'] });
    setTimeout(kapat, 15000); /* emniyet */
  }

  sarmala(
    'startListeners',
    (/** @type {Function} */ sl) =>
      function () {
        if (typeof PORTAL_OG_ID !== 'undefined' && PORTAL_OG_ID) return sl.apply(this, arguments);
        iskeletAc();
        return sl.apply(this, arguments);
      }
  );
}
