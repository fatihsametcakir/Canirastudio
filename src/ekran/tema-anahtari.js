import { cizimKur } from '../cekirdek/cizim.js';
import { L3, t } from '../dil/ceviri.js';
import { AKTİF_TEMA, temaUygula } from './tema.js';

export let __tswT;

/* Tema anahtarı: sürüklenebilir; nokta matris ay/güneş ilerlemeye (p: 0 koyu, 1 açık) bağlı dağılır/toplanır */

let N = 13,
  C = 6,
  TRAVEL = 72;
function ay() {
  var s = [];
  for (var y = 0; y < N; y++)
    for (var x = 0; x < N; x++) {
      var d = Math.hypot(x - C, y - C),
        k = Math.hypot(x - (C + 2.4), y - (C - 2.2));
      if (d <= 5.3 && k > 4.5) s.push([x, y]);
    }
  [
    [10, 1],
    [9, 2],
    [11, 2],
    [10, 3],
    [11, 6]
  ].forEach(function (p) {
    if (
      !s.some(function (q) {
        return q[0] === p[0] && q[1] === p[1];
      })
    )
      s.push(p);
  });
  return s;
}
function gunes() {
  var s = [],
    k = {};
  /** @param {number} x @param {number} y */
  function ekle(x, y) {
    var a = x + ',' + y;
    if (!k[a] && x >= 0 && y >= 0 && x < N && y < N) {
      k[a] = 1;
      s.push([x, y]);
    }
  }
  for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (Math.hypot(x - C, y - C) <= 2.5) ekle(x, y);
  for (var i = 0; i < 8; i++) {
    var a = (i * Math.PI) / 4,
      r = i % 2 ? 4.7 : 5.4;
    ekle(Math.round(C + r * Math.cos(a)), Math.round(C + r * Math.sin(a)));
  }
  return s;
}
let AY, GUNES;
/* sabit rastgele vektörler: sürüklerken simge geri-ileri taranabilsin */
let sd = 7;
function R() {
  sd = (sd * 16807) % 2147483647;
  return (sd - 1) / 2147483646;
}
let W0 = 100;
let VA;
let VB;
function karanlikMi() {
  return document.documentElement.dataset.acik !== '1';
}
/** @param {string} i */
function $(i) {
  return document.getElementById(i);
}
/** @param {number} q */
function ease(q) {
  return 1 - Math.pow(1 - q, 3);
}
let S = { p: 0, busy: false, tgt: 0, id: 0, drag: /** @type {any} */ (null), lbl: '' };
/** @param {number} p */
function ciz(p) {
  var c = $('tsw-cv');
  if (!c) return;
  var ctx = c.getContext('2d'),
    W = c.width,
    cell = W / N;
  ctx.clearRect(0, 0, W, W);
  var pa = Math.min(1, p / 0.45);
  if (pa < 1) {
    ctx.fillStyle = '#e9eaf5';
    ctx.globalAlpha = 1 - pa;
    var e = ease(pa);
    AY.forEach(function (/** @type {number[]} */ q, /** @type {number} */ i) {
      var o = VA[i],
        x = (q[0] + 0.5) * cell,
        y = (q[1] + 0.5) * cell;
      ctx.beginPath();
      ctx.arc(x + o.dx * W * e, y + o.dy * W * e + o.g * W * e * e, cell * 0.4 * (1 - 0.4 * pa), 0, 6.2832);
      ctx.fill();
    });
  }
  var pb = Math.max(0, (p - 0.3) / 0.7);
  if (pb > 0) {
    ctx.fillStyle = '#26262e';
    GUNES.forEach(function (/** @type {number[]} */ q, /** @type {number} */ i) {
      var o = VB[i],
        tx = (q[0] + 0.5) * cell,
        ty = (q[1] + 0.5) * cell,
        sx = o.sx * W,
        sy = o.sy * W,
        k = Math.max(0, Math.min(1, (pb - o.d) / (1 - o.d))),
        e = ease(k);
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.beginPath();
      ctx.arc(sx + (tx - sx) * e, sy + (ty - sy) * e, cell * 0.4, 0, 6.2832);
      ctx.fill();
    });
  }
  ctx.globalAlpha = 1;
}
/** @param {number} p */
function setP(p) {
  S.p = p;
  var kn = $('tsw-knob');
  if (!kn) return;
  kn.style.transform = 'translateX(' + p * TRAVEL + 'px)';
  $('tsw-kd').style.opacity = 1 - p;
  $('tsw-kl').style.opacity = p;
  $('tsw-l').style.opacity = p;
  ciz(p);
  var l = p > 0.5 ? 'tema_acik' : 'tema_koyu';
  if (l !== S.lbl) {
    S.lbl = l;
    var et = $('tsw-etiket');
    if (et) et.textContent = t(l);
  }
}
/** @param {number} tgt @param {any} [dur] */
function animateTo(tgt, dur) {
  var from = S.p,
    id = ++S.id;
  S.tgt = tgt;
  var rm = false;
  try {
    rm = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  } catch (e) {}
  if (rm || from === tgt) {
    S.busy = false;
    setP(tgt);
    return;
  }
  S.busy = true;
  var t0 = performance.now(),
    D = dur || 260 + Math.abs(tgt - from) * 560;
  (function kare(now) {
    if (id !== S.id) return;
    var q = Math.min(1, (now - t0) / D);
    setP(from + (tgt - from) * ease(q));
    if (q < 1) requestAnimationFrame(kare);
    else {
      S.busy = false;
      setP(tgt);
    }
  })(t0);
}
function gecis() {
  var h = document.documentElement;
  h.classList.add('tsw-gecis');
  clearTimeout(__tswT);
  __tswT = setTimeout(function () {
    h.classList.remove('tsw-gecis');
  }, 800);
}
/** @param {number} tgt */
function uygulaHedef(tgt) {
  var dark = tgt === 0;
  animateTo(tgt);
  if (dark !== karanlikMi()) {
    gecis();
    temaUygula(dark ? 'varsayilan' : 'white');
  }
}
export function temaSistemTikla() {
  gecis();
  temaUygula('sistem');
}
/** @param {HTMLElement} sw */
function baglaSurukle(sw) {
  sw.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    S.id++;
    S.busy = false;
    var n = performance.now();
    S.drag = { x0: e.clientX, p0: S.p, moved: false, lx: e.clientX, lt: n, v: 0 };
    try {
      sw.setPointerCapture(e.pointerId);
    } catch (x) {}
  });
  sw.addEventListener('pointermove', function (e) {
    var d = S.drag;
    if (!d) return;
    var dx = e.clientX - d.x0;
    if (Math.abs(dx) > 3) d.moved = true;
    if (!d.moved) return;
    var n = performance.now(),
      dt = n - d.lt;
    if (dt > 0) {
      d.v = 0.6 * d.v + 0.4 * ((e.clientX - d.lx) / dt);
      d.lx = e.clientX;
      d.lt = n;
    }
    setP(Math.max(0, Math.min(1, d.p0 + dx / TRAVEL)));
  });
  /** @param {PointerEvent} e @param {unknown} iptal */
  function bitir(e, iptal) {
    var d = S.drag;
    if (!d) return;
    S.drag = null;
    try {
      sw.releasePointerCapture(e.pointerId);
    } catch (x) {}
    var tgt;
    if (iptal) tgt = S.p > 0.5 ? 1 : 0;
    else if (!d.moved) tgt = karanlikMi() ? 1 : 0;
    else tgt = Math.abs(d.v) > 0.4 ? (d.v > 0 ? 1 : 0) : S.p > 0.5 ? 1 : 0;
    uygulaHedef(tgt);
  }
  sw.addEventListener('pointerup', function (e) {
    bitir(e, false);
  });
  sw.addEventListener('pointercancel', function (e) {
    bitir(e, true);
  });
  sw.addEventListener('keydown', function (e) {
    var k = e.key,
      tgt = null;
    if (k === 'Enter' || k === ' ') tgt = karanlikMi() ? 1 : 0;
    else if (k === 'ArrowRight') tgt = 1;
    else if (k === 'ArrowLeft') tgt = 0;
    if (tgt !== null) {
      e.preventDefault();
      uygulaHedef(tgt);
    }
  });
}
function sisCiz() {
  var c = $('tsw-sc');
  if (!c) return;
  var ctx = c.getContext('2d'),
    W = c.width,
    alan = W * 0.7,
    cell = alan / N,
    o = (W - alan) / 2;
  ctx.clearRect(0, 0, W, W);
  /** @param {number} a @param {number} b @param {number} x */
  function sm(a, b, x) {
    var q = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return q * q * (3 - 2 * q);
  }
  /** @param {number[]} p @param {string} renk @param {number} al */
  function nokta(p, renk, al) {
    if (al <= 0.01) return;
    ctx.globalAlpha = al;
    ctx.fillStyle = renk;
    ctx.beginPath();
    ctx.arc(o + (p[0] + 0.5) * cell, o + (p[1] + 0.5) * cell, cell * 0.4, 0, 6.2832);
    ctx.fill();
  }
  AY.forEach(function (/** @type {number[]} */ p) {
    var u = (p[0] + p[1]) / (2 * (N - 1));
    nokta(p, '#e9eaf5', 1 - sm(0.42, 0.58, u));
  });
  GUNES.forEach(function (/** @type {number[]} */ p) {
    var u = (p[0] + p[1]) / (2 * (N - 1));
    nokta(p, '#26262e', sm(0.42, 0.58, u));
  });
  ctx.globalAlpha = 1;
}
/* Ay ve güneşin noktaları ilk çizimde bir kez hazırlanır */
function noktalariHazirla() {
  AY = ay();
  GUNES = gunes();
  VA = AY.map(function () {
    var a = R() * 6.2832,
      v = 0.25 + R() * 0.7;
    return { dx: Math.cos(a) * v, dy: Math.sin(a) * v - 0.1, g: R() * 0.15 };
  });
  VB = GUNES.map(function () {
    var a = R() * 6.2832,
      v = 0.35 + R() * 0.6;
    return { sx: 0.5 + Math.cos(a) * v, sy: 0.5 + Math.sin(a) * v, d: R() * 0.3 };
  });
}
export function renderTemaGrid() {
  var g = $('tema-grid');
  if (!g) return;
  if (!AY) noktalariHazirla();
  var dark = karanlikMi(),
    tp = dark ? 0 : 1,
    sw = $('tsw');
  if (!sw) {
    var dpr = Math.min(3, window.devicePixelRatio || 1),
      cs = Math.round(52 * dpr);
    g.innerHTML =
      '<div class="tsw-satir"><div class="tsw-sol">' +
      '<div class="tsw" id="tsw" role="switch" tabindex="0" title="' +
      L3('Kaydırarak ya da dokunarak değiştir', 'Swipe or tap to switch', 'Проведите или нажмите') +
      '">' +
      '<span class="tsw-l" id="tsw-l"></span><span class="tsw-knob" id="tsw-knob"><span class="tsw-kd" id="tsw-kd"></span><span class="tsw-kl" id="tsw-kl"></span><canvas id="tsw-cv" width="' +
      cs +
      '" height="' +
      cs +
      '"></canvas></span></div>' +
      '<div class="tsw-etiket" id="tsw-etiket"></div></div>' +
      '<div class="tsw-sag" id="tsw-sag"><button class="tsw-sistem" id="tsw-sistem" type="button" onclick="temaSistemTikla()" title="' +
      t('tema_sistem') +
      '"><canvas id="tsw-sc" width="' +
      Math.round(76 * dpr) +
      '" height="' +
      Math.round(76 * dpr) +
      '"></canvas></button><div class="tsw-etiket" data-i18n="tema_sistem">' +
      t('tema_sistem') +
      '</div></div></div>';
    sw = $('tsw');
    S.lbl = '';
    S.busy = false;
    S.id++;
    baglaSurukle(sw);
    setP(tp);
    sisCiz();
  } else if (!S.drag) {
    if (S.busy) {
      if (S.tgt !== tp) animateTo(tp);
    } else if (Math.abs(S.p - tp) > 0.001) animateTo(tp);
  }
  sw.setAttribute('aria-checked', String(!dark));
  var et = $('tsw-etiket');
  if (et) et.textContent = t(S.p > 0.5 ? 'tema_acik' : 'tema_koyu');
  var sb = $('tsw-sistem');
  if (sb) {
    sb.classList.toggle('aktif', AKTİF_TEMA === 'sistem');
    var sg = $('tsw-sag');
    if (sg) sg.classList.toggle('aktif', AKTİF_TEMA === 'sistem');
  }
}

export function baslat() {
  cizimKur('tema', () => renderTemaGrid());
  if ($('tema-grid'))
    try {
      renderTemaGrid();
    } catch (e) {}
}
