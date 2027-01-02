import { kartOynat } from './kart-gpu.js';

export function baslat() {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!Element.prototype.animate) return;
  var CHEV = '[class*="chev"],[id*="chev"]',
    TIK = -1e9,
    PENCERE = 700;
  function sicak() {
    return performance.now() - TIK < PENCERE;
  }
  document.addEventListener(
    'click',
    function (ev) {
      if (!ev.isTrusted) return;
      var t = ev.target && ev.target.closest ? ev.target.closest('[onclick]') : null;
      if (!t) return;
      if (t.matches(CHEV) || t.querySelector(CHEV)) TIK = performance.now();
    },
    true
  );
  /** @param {HTMLElement} g */
  function temizle(g) {
    g.removeAttribute('id');
    [].forEach.call(g.querySelectorAll('[id]'), function (e) {
      e.removeAttribute('id');
    });
    [].forEach.call(g.querySelectorAll('input,textarea,select,button,a'), function (e) {
      e.tabIndex = -1;
    });
    g.setAttribute('inert', '');
    g.setAttribute('aria-hidden', 'true');
    g.setAttribute('data-kg', '');
    g.style.pointerEvents = 'none';
  }
  /* sheet kaydırma konumu (kapanınca display:none konumu sıfırlar) */
  document.addEventListener(
    'scroll',
    function (e) {
      var t = e.target;
      if (t && t.nodeType === 1 && t.parentElement && t.parentElement.classList.contains('overlay'))
        t.__st = t.scrollTop;
    },
    true
  );

  /* (1) kart daralması */
  /** @param {Oge} t @param {string | null} eskiStil @param {string | null} attr */
  function daral(t, eskiStil, attr) {
    if (t.__kg && performance.now() - t.__kg < 350) return;
    var g = t.cloneNode(true);
    if (attr === 'style') {
      var m = /display\s*:\s*([^;]+)/.exec(eskiStil || '');
      g.style.display = m ? m[1].trim() : '';
      if (g.style.display === 'none') return;
    } else {
      g.classList.add('open');
    }
    temizle(g);
    if (!t.parentNode) return;
    t.parentNode.insertBefore(g, t.nextSibling);
    var r = g.getBoundingClientRect(),
      h = r.height;
    if (h < 24 || r.width < 40) {
      g.remove();
      return;
    }
    t.__kg = performance.now();
    kartOynat({ kapa: [g] });
  }
  new MutationObserver(function (list) {
    list.forEach(function (r) {
      var t = r.target;
      if (!t || t.nodeType !== 1 || !t.closest || t.classList.contains('page') || t.classList.contains('overlay'))
        return;
      var acc = t.classList.contains('acc-body');
      if (!acc && (!sicak() || !t.closest('.page'))) return;
      if (t.matches && t.matches(CHEV)) return;
      var eski = r.oldValue || '',
        kapandi = false;
      if (r.attributeName === 'style') kapandi = !/display\s*:\s*none/.test(eski) && t.style.display === 'none';
      else if (r.attributeName === 'class') kapandi = /(^|\s)open(\s|$)/.test(eski) && !t.classList.contains('open');
      if (kapandi) daral(t, eski, r.attributeName);
    });
  }).observe(document.body, {
    attributes: true,
    attributeFilter: ['style', 'class'],
    attributeOldValue: true,
    subtree: true
  });

  /* (2) kısalan listeler: kapsayıcı yüksekliği eskiden yeniye süzülür */
  var D = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  if (D && D.set) {
    var onceki = D.set;
    Object.defineProperty(Element.prototype, 'innerHTML', {
      configurable: true,
      enumerable: D.enumerable,
      get: D.get,
      set: function (v) {
        var c = this,
          h0 = 0,
          y0 = 0,
          izle = false;
        try {
          izle =
            sicak() &&
            c.closest &&
            !c.classList.contains('page') &&
            c.closest('.page') &&
            !c.closest('.modal,.sheet,.sheet-overlay') &&
            !c.__kg2;
          if (izle) {
            if (D.get.call(c).length > 200) {
              h0 = c.getBoundingClientRect().height;
              y0 = window.scrollY;
            } else izle = false;
          }
        } catch (e) {
          izle = false;
        }
        onceki.call(c, v);
        if (izle && h0 > 40) {
          try {
            if (h0 - c.getBoundingClientRect().height >= 24) kartOynat({ uzat: [[c, h0]], y0 });
          } catch (e) {}
        }
      }
    });
  }

  /* (3) pencere / sheet kapanışı */
  /** @param {Oge} ov */
  function pencereKapan(ov) {
    if (ov.__pk && performance.now() - ov.__pk < 350) return;
    var g = ov.cloneNode(true);
    g.classList.add('open');
    temizle(g);
    var p0 = ov.querySelector(':scope>.sheet') || ov.firstElementChild;
    var p = g.querySelector(':scope>.sheet') || g.firstElementChild;
    if (!p || !p0) return;
    ov.__pk = performance.now();
    document.body.appendChild(g);
    var z = parseInt(getComputedStyle(g).zIndex, 10);
    if (z) g.style.zIndex = String(z - 1); /* yeni açılan pencerenin altında kalsın */
    if (p0.__st) p.scrollTop = p0.__st;
    try {
      g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
      var a = p.animate(
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translateY(-14px) scale(.975)' }
        ],
        { duration: 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }
      );
      a.onfinish = a.oncancel = function () {
        g.remove();
      };
      setTimeout(function () {
        if (g.parentNode) g.remove();
      }, 400);
    } catch (e) {
      g.remove();
    }
  }
  new MutationObserver(function (list) {
    list.forEach(function (r) {
      var t = r.target;
      if (!t.classList || !t.classList.contains('overlay')) return;
      if (!/(^|\s)open(\s|$)/.test(r.oldValue || '') || t.classList.contains('open')) return;
      pencereKapan(t);
    });
  }).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true });
}
