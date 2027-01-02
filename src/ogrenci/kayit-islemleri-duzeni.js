import { __ktOk, ata___ktOk, kayitTipDegistir } from './kayit-turu.js';
import { kayitTurKilitUyari } from './kayit-turu-kilidi.js';

export let kiKartAc;

export function baslat() {
  /** @param {Oge} sw */
  function setP(sw, p) {
    sw.style.setProperty('--p', p);
    sw._p = p;
    var tek = p > 0.5;
    sw.classList.toggle('kt-tek', tek);
    var kt = sw.querySelector('.kt-ktxt');
    var v = tek ? sw.dataset.b : sw.dataset.a;
    if (kt && kt.textContent !== v) kt.textContent = v;
  }
  /** @param {number} to @param {Function} [cb] */
  function anim(sw, to, cb) {
    var from = sw._p,
      id = (sw._id = (sw._id || 0) + 1);
    var rm = false;
    try {
      rm = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    } catch (e) {}
    if (rm || from === to) {
      setP(sw, to);
      if (cb) cb();
      return;
    }
    var t0 = performance.now(),
      D = 220 + Math.abs(to - from) * 200;
    (function kare(now) {
      if (id !== sw._id) return;
      var q = Math.min(1, (now - t0) / D),
        e = 1 - Math.pow(1 - q, 3);
      setP(sw, from + (to - from) * e);
      if (q < 1) requestAnimationFrame(kare);
      else if (cb) cb();
    })(t0);
  }
  /** @param {Oge} sw @param {number} orig */
  function onay(sw, orig) {
    sw._bekle = true;
    ata___ktOk(0);
    var m = document.getElementById('m-confirm');
    var ob = new MutationObserver(function () {
      if (!m.classList.contains('open')) {
        ob.disconnect();
        setTimeout(function () {
          sw._bekle = false;
          if (!__ktOk && document.body.contains(sw)) anim(sw, orig);
        }, 0);
      }
    });
    ob.observe(m, { attributes: true, attributeFilter: ['class'] });
    try {
      kayitTipDegistir();
    } catch (e) {
      ob.disconnect();
      sw._bekle = false;
      anim(sw, orig);
    }
  }
  /** @param {number} tgt */
  function bitir(sw, tgt) {
    if (sw.classList.contains('kt-kilit')) {
      kayitTurKilitUyari();
      return;
    }
    var orig = +sw.dataset.p;
    if (sw._p == null) sw._p = orig;
    if (tgt === orig) {
      anim(sw, orig);
      return;
    }
    anim(sw, tgt, function () {
      onay(sw, orig);
    });
  }
  var kok = document.getElementById('m-kayit-islem-content');
  if (!kok) return;
  kok.addEventListener('click', function (e) {
    var sw = e.target.closest && e.target.closest('.kt-sw.kt-kilit');
    if (sw) kayitTurKilitUyari();
  });
  kok.addEventListener('pointerdown', function (e) {
    var sw = e.target.closest && e.target.closest('.kt-sw');
    if (!sw || sw._bekle || e.button > 0 || sw.classList.contains('kt-kilit')) return;
    if (sw._p == null) sw._p = +sw.dataset.p;
    sw._id = (sw._id || 0) + 1;
    var W = sw.clientWidth / 2 - 1;
    sw._d = { x0: e.clientX, p0: sw._p || 0, W: W, moved: false, lx: e.clientX, lt: performance.now(), v: 0 };
    try {
      sw.setPointerCapture(e.pointerId);
    } catch (x) {}
  });
  kok.addEventListener('pointermove', function (e) {
    var sw = e.target.closest && e.target.closest('.kt-sw');
    if (!sw || !sw._d) return;
    var d = sw._d,
      dx = e.clientX - d.x0;
    if (Math.abs(dx) > 3) d.moved = true;
    if (!d.moved) return;
    var n = performance.now(),
      dt = n - d.lt;
    if (dt > 0) {
      d.v = 0.6 * d.v + 0.4 * ((e.clientX - d.lx) / dt);
      d.lx = e.clientX;
      d.lt = n;
    }
    setP(sw, Math.max(0, Math.min(1, d.p0 + dx / d.W)));
  });
  /** @param {PointerEvent} e @param {boolean} iptal */
  function son(e, iptal) {
    var sw = e.target.closest && e.target.closest('.kt-sw');
    if (!sw || !sw._d) return;
    var d = sw._d;
    sw._d = null;
    try {
      sw.releasePointerCapture(e.pointerId);
    } catch (x) {}
    var tgt;
    if (iptal) tgt = sw._p > 0.5 ? 1 : 0;
    else if (!d.moved) tgt = d.p0 < 0.5 ? 1 : 0;
    else tgt = Math.abs(d.v) > 0.4 ? (d.v > 0 ? 1 : 0) : sw._p > 0.5 ? 1 : 0;
    bitir(sw, tgt);
  }
  kok.addEventListener('pointerup', function (e) {
    son(e, false);
  });
  kok.addEventListener('pointercancel', function (e) {
    son(e, true);
  });
  kok.addEventListener('keydown', function (e) {
    var sw = e.target.closest && e.target.closest('.kt-sw');
    if (!sw || sw._bekle) return;
    var k = e.key,
      tgt = null,
      o = +sw.dataset.p;
    if (k === 'Enter' || k === ' ') tgt = o ? 0 : 1;
    else if (k === 'ArrowRight') tgt = 1;
    else if (k === 'ArrowLeft') tgt = 0;
    if (tgt !== null) {
      e.preventDefault();
      bitir(sw, tgt);
    }
  });
  kiKartAc = function (/** @type {HTMLElement} */ b) {
    var k = b.closest('.ki-kart');
    if (!k) return;
    var a = k.classList.toggle('acik');
    var c = k.querySelector('.odeme-sinif-chevron');
    if (c) c.classList.toggle('open', a);
  };
}
