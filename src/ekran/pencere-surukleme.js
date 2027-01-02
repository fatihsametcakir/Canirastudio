import { closeModal } from '../ortak/pencere.js';

let ESIK = 70,
  HIZ = 0.5,
  BOLGE = 72;
let m = null; // {sheet,ov,x0,y0,t0,mod:'bekle'|'surukle'|'iptal',dy}
/** @param {HTMLElement} t */
function sheetBul(t) {
  if (!t || !t.closest) return null;
  var s = t.closest('.overlay.open>.sheet');
  if (!s) return null;
  var ov = s.parentElement;
  if (getComputedStyle(ov).alignItems !== 'flex-start') return null; // ortadaki/alttaki pencereler kapsam dışı
  return s;
}
/** @param {HTMLElement} s */
function temizle(s) {
  s.style.transition = '';
  s.style.transform = '';
  s.style.opacity = '';
  s.classList.remove('sd-surukle');
}
/** @param {boolean} iptal */
function bitir(iptal) {
  if (!m) return;
  var k = m;
  m = null;
  if (k.mod !== 'surukle') {
    return;
  }
  var s = k.sheet,
    id = k.ov.id;
  var kapat = !iptal && (k.dy < -ESIK || k.v < -HIZ);
  if (kapat) {
    var h = s.getBoundingClientRect().height + 60;
    s.style.transition = 'transform .18s cubic-bezier(.4,0,1,1),opacity .18s linear';
    s.style.transform = 'translateY(' + -h + 'px)';
    s.style.opacity = '0';
    setTimeout(function () {
      try {
        closeModal(id);
      } catch (x) {}
      setTimeout(function () {
        temizle(s);
      }, 60);
    }, 180);
  } else {
    s.style.transition = 'transform .3s cubic-bezier(.2,1.25,.35,1),opacity .2s linear';
    s.style.transform = 'translateY(0)';
    s.style.opacity = '1';
    setTimeout(function () {
      temizle(s);
    }, 320);
  }
}

export function baslat() {
  document.addEventListener(
    'touchstart',
    function (e) {
      m = null;
      if (e.touches.length !== 1) return;
      var t = e.touches[0],
        s = sheetBul(e.target);
      if (!s) return;
      if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"],canvas')) return;
      var r = s.getBoundingClientRect();
      if (t.clientY - r.top > BOLGE) return;
      m = {
        sheet: s,
        ov: s.parentElement,
        x0: t.clientX,
        y0: t.clientY,
        t0: Date.now(),
        mod: 'bekle',
        dy: 0,
        sonY: t.clientY,
        sonT: Date.now(),
        v: 0
      };
    },
    { capture: true, passive: true }
  );
  document.addEventListener(
    'touchmove',
    function (e) {
      if (!m || m.mod === 'iptal') return;
      if (e.touches.length !== 1) {
        bitir(true);
        return;
      }
      var t = e.touches[0],
        dx = t.clientX - m.x0,
        dy = t.clientY - m.y0;
      if (m.mod === 'bekle') {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (dy < 0 && Math.abs(dy) > Math.abs(dx) * 1.2) {
          m.mod = 'surukle';
          m.sheet.classList.add('sd-surukle');
          m.sheet.style.transition = 'none';
        } else {
          m.mod = 'iptal';
          return;
        }
      }
      if (e.cancelable) e.preventDefault();
      var n = Date.now(),
        dt = Math.max(1, n - m.sonT);
      m.v = (t.clientY - m.sonY) / dt;
      m.sonY = t.clientY;
      m.sonT = n;
      m.dy = Math.min(0, dy);
      m.sheet.style.transform = 'translateY(' + m.dy + 'px)';
      m.sheet.style.opacity = String(Math.max(0.4, 1 - Math.abs(m.dy) / 260));
    },
    { capture: true, passive: false }
  );
  document.addEventListener(
    'touchend',
    function () {
      bitir(false);
    },
    { capture: true, passive: true }
  );
  document.addEventListener(
    'touchcancel',
    function () {
      bitir(true);
    },
    { capture: true, passive: true }
  );
}
