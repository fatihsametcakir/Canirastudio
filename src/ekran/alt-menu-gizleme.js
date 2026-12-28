import { sarmala } from '../cekirdek/ekler.js';
let son = new WeakMap(),
  gizli = false,
  PEEK = 14,
  ESIK = 8;
function navlar() {
  return Array.prototype.slice.call(document.querySelectorAll('.bottom-nav')).filter(function (n) {
    return n.offsetParent !== null || (getComputedStyle(n).position === 'fixed' && n.getClientRects().length);
  });
}
let P = 0,
  MES = 100;
function uygulaP(p, anim) {
  P = Math.max(0, Math.min(1, p));
  navlar().forEach(function (n) {
    var r = n.getBoundingClientRect(),
      bos = parseFloat(getComputedStyle(n).getPropertyValue('--nv-ty')) || 0;
    var tam = Math.max(0, Math.round(innerHeight - PEEK - (r.top - bos)));
    n.classList.toggle('nv-anim', !!anim);
    n.style.setProperty('--nv-ty', (P <= 0.001 ? 0 : Math.round(tam * P)) + 'px');
    n.style.opacity = P <= 0.001 ? '' : String(Math.max(0, 1 - P * 1.15).toFixed(3));
    n.classList.toggle('nv-gizli', P > 0.8);
  });
}
function ayarla(g) {
  if (g) uygulaP(1, true);
  else if (P !== 0) uygulaP(0, true);
  gizli = g;
}
function sayfaKaydirici(t) {
  if (t === document || t === document.documentElement || t === document.body) return true;
  if (!t || !t.closest) return false;
  if (t.closest('.overlay,.sheet,#veri-kontrol,#drawer,.cb-panel')) return false;
  return t.clientHeight >= innerHeight * 0.5;
}
function y(t) {
  return t === document || t === document.documentElement || t === document.body
    ? window.scrollY || document.documentElement.scrollTop || 0
    : t.scrollTop;
}
function dip(t) {
  return t === document || t === document.documentElement || t === document.body
    ? document.documentElement.scrollHeight - innerHeight - y(t)
    : t.scrollHeight - t.clientHeight - t.scrollTop;
}
// Yalnızca KULLANICI kaydırması sayılır (parmak sürükleme/tekerlek/ok tuşu + ardından gelen ataletli kayma);
// kart açılınca sayfanın kendiliğinden kayması ya da içerik boyu değişince konumun düzeltilmesi menüyü oynatmaz
let izinSon = 0,
  parmak = false,
  hareketli = false;

export function baslat() {
  document.addEventListener(
    'touchstart',
    function () {
      parmak = true;
      hareketli = false;
    },
    { passive: true, capture: true }
  );
  document.addEventListener(
    'touchmove',
    function () {
      hareketli = true;
      izinSon = Date.now() + 1200;
    },
    { passive: true, capture: true }
  );
  document.addEventListener(
    'touchend',
    function () {
      parmak = false;
      if (hareketli) izinSon = Date.now() + 1200;
    },
    { passive: true, capture: true }
  );
  document.addEventListener(
    'touchcancel',
    function () {
      parmak = false;
    },
    { passive: true, capture: true }
  );
  document.addEventListener(
    'wheel',
    function () {
      izinSon = Date.now() + 600;
    },
    { passive: true, capture: true }
  );
  document.addEventListener(
    'keydown',
    function (e) {
      if (/^(PageDown|PageUp|ArrowDown|ArrowUp|Home|End| )$/.test(e.key)) izinSon = Date.now() + 600;
    },
    true
  );
  document.addEventListener(
    'scroll',
    function (e) {
      var t = e.target;
      if (!sayfaKaydirici(t)) return;
      var key = t === document ? document.documentElement : t,
        yy = y(t),
        onceki = son.has(key) ? son.get(key) : 0;
      son.set(key, yy);
      if (!(parmak && hareketli) && Date.now() > izinSon) return;
      var d = yy - onceki;
      if (yy <= 40) {
        ayarla(false);
        return;
      }
      if (d !== 0) uygulaP(P + d / MES, false);
    },
    true
  );
  // sekme/sayfa değişince menü geri gelir
  ['goTo', 'showPage'].forEach(function (f) {
    var o = window[f];
    if (typeof o !== 'function') return;
    sarmala(
      f,
      o =>
        function () {
          ayarla(false);
          return o.apply(this, arguments);
        }
    );
  });
}
