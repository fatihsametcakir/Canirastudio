import { sarmala } from '../cekirdek/ekler.js';
import { PAGE } from '../cekirdek/durum.js';
import { LC } from '../dil/ceviri.js';
import { paraSusle } from './para-ve-kenar.js';

let azalt;
/* ---------- (6) Rakamlar sayarak gelir ---------- */
let IDS = ['st-ogrenci', 'st-sinif', 'st-odeme', 'st-net', 'st-yaklasan', 'gg-st-gelir', 'gg-st-net'];
let SURE = 700;
/** @param {string} t */
function ayir(t) {
  var m = String(t).match(/^([^\d]*?)([\d](?:[\d.,\s ]*\d)?)(.*)$/);
  if (!m) return null;
  var on = m[1],
    eksi = /[-−]/.test(on) ? /** @type {RegExpMatchArray} */ (on.match(/[-−]/))[0] : '';
  return {
    eksi: eksi,
    on: on.replace(/[-−]/g, ''),
    sayi: m[2],
    son: m[3],
    v: (eksi ? -1 : 1) * (parseInt(m[2].replace(/[^\d]/g, ''), 10) || 0),
    ayrac: /[.,\s ]/.test(m[2].trim())
  };
}
/** @param {{ ayrac: boolean, eksi: string, on: string, sayi: string, son: string, v: number }} p @param {number} v */
function bicim(p, v) {
  var a = Math.round(Math.abs(v));
  var s = p.ayrac ? a.toLocaleString((LC && LC()) || 'tr-TR') : String(a);
  return (v < 0 && a > 0 ? p.eksi || '-' : '') + p.on + s + p.son;
}
/** @param {string} txt @param {Oge} el */
function yaz(el, txt) {
  el.__yaz = txt;
  el.textContent = txt;
  if (paraSusle) paraSusle(el);
}
/** @param {number} from @param {Oge} el @param {{ ayrac: boolean, eksi: string, on: string, sayi: string, son: string, v: number }} p */
function say(el, p, from) {
  cancelAnimationFrame(el.__raf);
  var to = p.v;
  if (azalt || from === to || !el.offsetParent) {
    yaz(el, bicim(p, to));
    el.__v = to;
    return;
  }
  var t0 = performance.now();
  (function kare(now) {
    var q = Math.min(1, (now - t0) / SURE),
      e = 1 - Math.pow(1 - q, 3);
    el.__cur = from + (to - from) * e;
    yaz(el, bicim(p, q >= 1 ? to : el.__cur));
    if (q < 1) el.__raf = requestAnimationFrame(kare);
    else {
      el.__cur = to;
      el.__raf = 0;
    }
  })(t0);
  el.__v = to;
}
/** @param {Oge} el */
function degisti(el) {
  var t = el.textContent;
  if (t === el.__yaz) {
    if (paraSusle && !el.children.length) paraSusle(el);
    return;
  } // kendi yazdığımız kare (yeniden çizimde aynı metin gelince ₺ hemen küçük kalsın)
  var p = ayir(t);
  if (!p) {
    el.__v = undefined;
    return;
  }
  el.__son = t;
  el.__p = p;
  var from = el.__cur !== undefined && el.__raf ? el.__cur : el.__v === undefined ? 0 : el.__v;
  if (el.__v === p.v && !el.__raf) {
    el.__cur = p.v;
    return;
  } // aynı değer: dokunma
  say(el, p, from);
}
function kur() {
  IDS.forEach(function (id) {
    var el = document.getElementById(id);
    if (!el || el.__sk) return;
    el.__sk = 1;
    el.style.fontVariantNumeric = 'tabular-nums';
    new MutationObserver(function () {
      degisti(el);
    }).observe(el, { childList: true, characterData: true, subtree: true });
    degisti(el);
  });
}
/* sayfa her açılışında (Ana Sayfa, Gelir/Gider) rakamlar yeniden sayar */
/** @param {string} pgId */
function tekrar(pgId) {
  var pg = document.getElementById('pg-' + pgId);
  if (!pg || azalt) return;
  IDS.forEach(function (id) {
    var el = document.getElementById(id);
    if (!el || !pg.contains(el) || !el.__p) return;
    say(el, el.__p, 0);
  });
}
/* Açılış ekranından sonra Ana Sayfa ilk kez görününce (html.sg-ilk kalkınca) rakamlar o anda sayar */
let ilkYapildi = false;
/* ---------- (8) Kaldığın yerden devam ---------- */
let KONUM = {},
  JETON = 0;
function sayfaId() {
  var a = document.querySelector('.page.active');
  return a ? a.id.replace(/^pg-/, '') : null;
}
/* ---------- Çubuklar çizilerek açılır (Gelir Trendi) ---------- */
/** @param {HTMLElement} kok */
function cubuk(kok) {
  if (azalt || !kok || !kok.animate) return;
  var rs = kok.querySelectorAll('svg rect[rx="2"]');
  rs.forEach(function (r, i) {
    if (r.__ca) return;
    r.__ca = 1;
    r.style.transformBox = 'fill-box';
    r.style.transformOrigin = '50% 100%';
    r.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], {
      duration: 520,
      delay: Math.min(i, 24) * 18,
      easing: 'cubic-bezier(.22,.8,.3,1)',
      fill: 'backwards'
    });
  });
}
function kurCubuk() {
  var pg = document.getElementById('pg-gelir-trend');
  if (!pg || pg.__cg) return;
  pg.__cg = 1;
  new MutationObserver(function () {
    cubuk(pg);
  }).observe(pg, { childList: true, subtree: true });
}
function basla() {
  kur();
  kurCubuk();
}

export function baslat() {
  azalt = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  new MutationObserver(function () {
    var h = document.documentElement;
    if (ilkYapildi) return;
    if (h.__sgIlk && !h.classList.contains('sg-ilk')) {
      ilkYapildi = true;
      setTimeout(function () {
        try {
          tekrar('anasayfa');
        } catch (e) {}
      }, 60);
    }
    h.__sgIlk = h.classList.contains('sg-ilk');
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  document.documentElement.__sgIlk = document.documentElement.classList.contains('sg-ilk');
  ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (o) {
    window.addEventListener(
      o,
      function () {
        JETON++;
      },
      { passive: true, capture: true }
    );
  });
  sarmala(
    'showPage',
    (/** @type {Function} */ sp) =>
      function (/** @type {string} */ p) {
        var cur = sayfaId();
        if (cur && cur !== p) KONUM[cur] = window.scrollY || window.pageYOffset || 0;
        var r = sp.apply(this, arguments);
        if (p === 'anasayfa' || p === 'gelirgider')
          setTimeout(function () {
            tekrar(p);
          }, 30);
        return r;
      }
  );
  sarmala(
    'goBack',
    (/** @type {Function} */ gb) =>
      function () {
        var r = gb.apply(this, arguments);
        try {
          var hedef = PAGE,
            y = KONUM[hedef];
          if (y > 0) {
            var j = ++JETON;
            var dene = function () {
              if (j !== JETON) return;
              var mx = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
              try {
                window.scrollTo({ top: Math.min(y, mx), left: 0, behavior: 'instant' });
              } catch (e) {
                window.scrollTo(0, Math.min(y, mx));
              }
            };
            dene();
            [60, 160, 320, 600].forEach(function (ms) {
              setTimeout(dene, ms);
            });
          }
        } catch (e) {}
        return r;
      }
  );
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla);
  else basla();
}
