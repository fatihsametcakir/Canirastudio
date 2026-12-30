/* Alt menü: sürüklenebilir seçili sekme kapsülü */

function navKur(nav) {
  if (!nav || nav.__nvKur) return;
  nav.__nvKur = 1;
  nav.classList.add('nv-var');
  var kp = document.createElement('span');
  kp.className = 'nv-kaps';
  nav.insertBefore(kp, nav.firstChild);
  var S = {
    x: 0,
    id: 0,
    tgt: /** @type {any} */ (null),
    anim: false,
    drag: /** @type {any} */ (null),
    items: /** @type {any[]} */ ([]),
    cen: /** @type {any[]} */ ([]),
    col: /** @type {any[]} */ ([]),
    w: 52,
    h: 32,
    top: 0,
    sig: '',
    on: -1,
    just: 0,
    tabW: 60
  };
  var probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
  function gor() {
    return Array.prototype.filter.call(nav.querySelectorAll('.nav-item'), function (b) {
      return !b.classList.contains('yetki-gizli') && b.offsetParent !== null;
    });
  }
  function renk(b) {
    var v = (getComputedStyle(b).getPropertyValue('--item-color') || '').trim() || 'var(--accent)';
    b.appendChild(probe);
    probe.style.color = '';
    probe.style.color = v;
    var c = getComputedStyle(probe).color;
    b.removeChild(probe);
    var m = c.match(/[\d.]+/g) || [200, 200, 200];
    return [+m[0], +m[1], +m[2]];
  }
  function olc() {
    S.items = gor();
    var nr = nav.getBoundingClientRect(),
      bl = nav.clientLeft,
      bt = nav.clientTop;
    S.cen = S.items.map(function (b) {
      var w = b.querySelector('.nav-icon-wrap').getBoundingClientRect();
      return w.left + w.width / 2 - nr.left - bl;
    });
    if (S.items.length) {
      var w0 = S.items[0].querySelector('.nav-icon-wrap').getBoundingClientRect();
      S.w = w0.width;
      S.h = w0.height;
      S.top = w0.top - nr.top - bt;
    }
    S.tabW = S.cen.length > 1 ? S.cen[1] - S.cen[0] : 60;
    S.col = S.items.map(renk);
  }
  /* Simgeler: SVG piksel örneklenir; kapsül geçerken noktalara dağılır, kapsül varınca yeniden birleşir */
  var DPR = Math.min(3, window.devicePixelRatio || 1),
    RS = 19;
  function rnd(sd) {
    return function () {
      sd = (sd * 16807) % 2147483647;
      return (sd - 1) / 2147483646;
    };
  }
  function noktalaHazirla(b) {
    if (b._nv) return;
    b._nv = 1;
    var w = b.querySelector('.nav-icon-wrap'),
      sv = w && w.querySelector('svg');
    if (!sv) return;
    var m = sv.outerHTML
      .replace(/currentColor/g, '#000')
      .replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg" width="' + RS * 4 + '" height="' + RS * 4 + '"');
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas');
      c.width = c.height = RS * 4;
      var x = c.getContext('2d');
      x.drawImage(im, 0, 0, RS * 4, RS * 4);
      var d = x.getImageData(0, 0, RS * 4, RS * 4).data,
        pts = [],
        R = rnd(11 + RS);
      for (var gy = 0; gy < RS; gy++)
        for (var gx = 0; gx < RS; gx++) {
          var a = 0;
          for (var yy = 0; yy < 4; yy++)
            for (var xx = 0; xx < 4; xx++) a += d[((gy * 4 + yy) * RS * 4 + gx * 4 + xx) * 4 + 3];
          a /= 16 * 255;
          if (a > 0.18) {
            var an = R() * 6.2832,
              v = 0.4 + R() * 0.9;
            pts.push({
              x: gx + 0.5,
              y: gy + 0.5,
              a: a,
              dx: Math.cos(an) * v,
              dy: Math.sin(an) * v * 0.6 - 0.1,
              dl: R() * 0.25
            });
          }
        }
      var cv = document.createElement('canvas');
      cv.className = 'nv-pt';
      cv.width = Math.round(72 * DPR);
      cv.height = Math.round(48 * DPR);
      w.insertBefore(cv, w.firstChild);
      b._pts = pts;
      b._cv = cv;
      b._sv = sv;
    };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m);
  }
  function dagit(x) {
    S.items.forEach(function (b, i) {
      if (!b._nv) noktalaHazirla(b);
      if (!b._pts) return;
      var xe = x,
        okIdx = true;
      if (S.rng) {
        xe = Math.max(S.rng.lo, Math.min(S.rng.hi, x));
        okIdx = i >= Math.floor(S.rng.lo) && i <= Math.ceil(S.rng.hi);
        if (S.anim && !(S.drag && S.drag.moved) && S.rng.hi - S.rng.lo > 1.5)
          okIdx =
            i === Math.round(S.rng.lo) ||
            i === Math.round(S.rng.hi); /* uzak geçişte aradaki simgeler dağılmaz: takılma olmasın */
      }
      var sg = xe - i,
        d = Math.abs(sg),
        a = !okIdx || d >= 1 ? 0 : 1 - Math.abs(1 - 2 * d),
        side = sg >= 0 ? 1 : -1;
      if (a < 0.004) {
        if (b._a) {
          b._a = 0;
          b._cv.style.display = 'none';
          b._sv.style.opacity = '';
          b._sv.style.webkitMaskImage = b._sv.style.maskImage = '';
        }
        return;
      }
      b._a = a;
      var cv = b._cv,
        ctx = cv.getContext('2d'),
        W = cv.width,
        H = cv.height,
        sz = b._szk === S.w ? b._sz : ((b._szk = S.w), (b._sz = b._sv.getBoundingClientRect().width || 22)),
        k = (sz / RS) * DPR,
        ox = W / 2 - (RS * k) / 2,
        oy = H / 2 - (RS * k) / 2;
      cv.style.display = 'block';
      cv.style.opacity = '1';
      b._sv.style.opacity = '';
      /* yönlü kumlaşma: kapsüle bakan taraf önce, kademeli; SVG yönlü maskeyle solar */
      var P = Math.max(0, Math.min(100, (1 - 1.5 * a) * 100)),
        F = 14,
        m =
          'linear-gradient(to ' +
          (side > 0 ? 'right' : 'left') +
          ',#000 ' +
          Math.max(0, P - F) +
          '%,transparent ' +
          P +
          '%)';
      if (P <= 0) b._sv.style.opacity = '0';
      if (P > 0) {
        b._sv.style.webkitMaskImage = b._sv.style.maskImage = m;
      } else {
        b._sv.style.webkitMaskImage = b._sv.style.maskImage = '';
      }
      ctx.clearRect(0, 0, W, H);
      var ck =
        (b.classList.contains('nv-on') ? 1 : 0) +
        (b.classList.contains('active') ? 1 : 0) +
        (b.parentNode && b.closest('.bottom-nav').classList.contains('nv-drag') ? 1 : 0) +
        (document.documentElement.getAttribute('data-acik') || '0');
      if (b._ck !== ck) {
        b._ck = ck;
        b._cr = getComputedStyle(b.querySelector('.nav-icon-wrap')).color;
      }
      ctx.fillStyle = b._cr; /* renk/ölçü her karede okunmaz */
      var sc = sz * 0.8 * DPR,
        rr = Math.max(0.4, k * 0.5 * 0.85 * (1 - 0.35 * a));
      ctx.globalAlpha = Math.max(0.15, 0.85 * (1 - 0.5 * a));
      ctx.beginPath();
      b._pts.forEach(function (p) {
        var u = (p.x / RS) * 2 - 1,
          c = (side * u + 1) / 2,
          q = (1.5 * a - (1 - c) - p.dl * 0.3) / 0.5;
        if (q <= 0) return;
        q = Math.min(1, q);
        q = 1 - Math.pow(1 - q, 1.6);
        var px = ox + p.x * k + p.dx * sc * q,
          py = oy + p.y * k + p.dy * sc * q;
        ctx.moveTo(px + rr, py);
        ctx.arc(px, py, rr, 0, 6.2832);
      });
      ctx.fill(); /* tek yol, tek boyama */
      ctx.globalAlpha = 1;
    });
  }
  function aktifIdx() {
    for (var i = 0; i < S.items.length; i++) if (S.items[i].classList.contains('active')) return i;
    return -1;
  }
  function setX(x) {
    var n = S.cen.length;
    if (!n || S.w <= 0) return;
    S.x = x;
    var i = Math.max(0, Math.min(Math.max(0, n - 2), Math.floor(x))),
      j = Math.min(n - 1, i + 1),
      f = n > 1 ? x - i : 0;
    var px = S.cen[i] + (S.cen[j] - S.cen[i]) * f,
      ff = Math.max(0, Math.min(1, f)),
      a = S.col[i],
      b = S.col[j];
    var r = Math.round(a[0] + (b[0] - a[0]) * ff),
      g = Math.round(a[1] + (b[1] - a[1]) * ff),
      bl = Math.round(a[2] + (b[2] - a[2]) * ff);
    kp.style.width = S.w + 'px';
    kp.style.height = S.h + 'px';
    kp.style.top = S.top + 'px';
    kp.style.transform = 'translateX(' + (px - S.w / 2) + 'px)';
    kp.style.background = 'rgba(' + r + ',' + g + ',' + bl + ',.26)';
    kp.style.boxShadow = 'inset 0 0 0 1px rgba(' + r + ',' + g + ',' + bl + ',.45)';
    kp.style.opacity = '1';
    dagit(x);
    var yak = Math.max(0, Math.min(n - 1, Math.round(x)));
    if (yak !== S.on) {
      S.on = yak;
      S.items.forEach(function (it, k) {
        it.classList.toggle('nv-on', k === yak);
      });
      if (S.drag && S.drag.moved) {
        try {
          navigator.vibrate && navigator.vibrate(8);
        } catch (e) {}
      }
    }
  }
  function ease(q) {
    return 0.5 - 0.5 * Math.cos(Math.PI * q);
  }
  function animateTo(t, dur, bitti) {
    var from = S.x,
      id = ++S.id;
    S.tgt = t;
    S.rng = { lo: Math.min(from, t), hi: Math.max(from, t) };
    var rm = false;
    try {
      rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    } catch (e) {}
    if (rm || from === t) {
      S.anim = false;
      setX(t);
      if (bitti) bitti();
      return;
    }
    S.anim = true;
    var t0 = performance.now(),
      ds = Math.abs(t - from),
      D = dur || 200 + Math.min(4, ds) * 70; /* süre mesafeyle az artar: 1 ikon ~270ms, en uzak ~480ms */
    (function kare(now) {
      if (id !== S.id) return;
      var q = Math.min(1, (now - t0) / D),
        e = 0.82 * q + 0.18 * (1 - (1 - q) * (1 - q));
      /* neredeyse sabit hız: baştan hızlı gider, sona doğru yavaşlama hissi yok, akıcı tek eğri (yakın/uzak ayrı dal yok) */ setX(
        from + (t - from) * e
      );
      if (q < 1) requestAnimationFrame(kare);
      else {
        S.anim = false;
        setX(t);
        if (bitti) bitti();
      }
    })(t0);
  }
  nav.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    olc();
    if (!S.items.length) return;
    if (!S.anim) setX(Math.max(0, aktifIdx()));
    S.drag = { x0: e.clientX, xs: S.x, moved: false, lx: e.clientX, lt: performance.now(), v: 0 };
    /* dokunulan sekme hemen aktif görünür (sayfa bırakınca değişir) */
    var hb = e.target && e.target.closest ? e.target.closest('.nav-item') : null,
      hi = hb ? S.items.indexOf(hb) : -1;
    if (hi >= 0) {
      S.drag.xs = hi;
      S.drag.dokun = hi;
      nav.classList.add('nv-drag');
      animateTo(hi);
    }
  });
  nav.addEventListener('pointermove', function (e) {
    var d = S.drag;
    if (!d) return;
    var dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < 7) return;
      d.moved = true;
      S.rng = null;
      S.id++;
      S.anim = false;
      nav.classList.add('nv-drag');
      try {
        nav.setPointerCapture(e.pointerId);
      } catch (x) {}
      if (d.dokun !== undefined) d.xs = S.x - dx / S.tabW; /* dokunuşta başlayan kayma sürerken kapsül zıplamasın */
    }
    var n = performance.now(),
      dt = n - d.lt;
    if (dt > 0) {
      d.v = 0.6 * d.v + 0.4 * ((e.clientX - d.lx) / dt);
      d.lx = e.clientX;
      d.lt = n;
    }
    setX(Math.max(0, Math.min(S.cen.length - 1, d.xs + dx / S.tabW)));
  });
  function bitir(e, iptal) {
    var d = S.drag;
    S.drag = null;
    if (d && !d.moved && d.dokun !== undefined) {
      /* kaydırmadan bırakıldı: tıklama sayfayı değiştirir; değiştirmediyse kapsül seçili sekmeye döner */
      setTimeout(function () {
        if (S.drag) return;
        var a = aktifIdx();
        if (a >= 0 && (Math.round(S.x) !== a || (S.anim && S.tgt !== a))) animateTo(a);
        if (!S.anim) nav.classList.remove('nv-drag');
      }, 450);
      setTimeout(function () {
        if (!S.drag && !S.anim) nav.classList.remove('nv-drag');
      }, 900);
      return;
    }
    if (!d || !d.moved) return;
    try {
      nav.releasePointerCapture(e.pointerId);
    } catch (x) {}
    var n = S.cen.length,
      x = S.x,
      t = Math.round(x);
    if (!iptal && Math.abs(d.v) > 0.5) t = d.v > 0 ? Math.ceil(x) : Math.floor(x);
    t = Math.max(0, Math.min(n - 1, t));
    var mevcut = aktifIdx();
    S.tgt = t;
    if (t !== mevcut && S.items[t]) {
      S.items[t].click();
    }
    S.just = performance.now();
    animateTo(t, null, function () {
      nav.classList.remove('nv-drag');
    });
  }
  nav.addEventListener('pointerup', function (e) {
    bitir(e, false);
  });
  nav.addEventListener('pointercancel', function (e) {
    bitir(e, true);
  });
  nav.addEventListener(
    'click',
    function (e) {
      if (S.just && performance.now() - S.just < 400) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true
  );
  ['touchstart', 'touchend', 'touchmove'].forEach(function (o) {
    nav.addEventListener(
      o,
      function (e) {
        e.stopPropagation();
      },
      { passive: true }
    );
  });
  new MutationObserver(function () {
    if (S.drag && S.drag.moved) return;
    var it = gor(),
      a = -1;
    it.forEach(function (b, i) {
      if (b.classList.contains('active')) a = i;
    });
    var sig = a + '|' + it.length;
    if (sig === S.sig) return;
    S.sig = sig;
    olc();
    if (a < 0) return;
    if (S.anim && S.tgt === a) return;
    if (S.x === 0 && kp.style.opacity !== '1') {
      setX(a);
      return;
    }
    animateTo(a);
  }).observe(nav, { attributes: true, attributeFilter: ['class'], subtree: true });
  if (window.ResizeObserver)
    new ResizeObserver(function () {
      if (S.drag && S.drag.moved) return;
      olc();
      var a = aktifIdx();
      if (a >= 0 && !S.anim) setX(a);
    }).observe(nav);
  // Menü ilk kez görünür olunca (portal/eğitmen panelleri açılışta gizli) kapsül aktif sekmeye yerleşsin;
  // böylece ilk sekme dokunuşu animasyonsuz zıplamaz, sonraki geçişler akıcı animasyonla olur.
  if (window.IntersectionObserver)
    new IntersectionObserver(function (es) {
      if (S.drag && S.drag.moved) return;
      for (var i = 0; i < es.length; i++) {
        if (es[i].isIntersecting) {
          olc();
          var a = aktifIdx();
          if (a >= 0 && !S.anim && kp.style.opacity !== '1') setX(a);
          break;
        }
      }
    }).observe(nav);
  // Panel açıldığında (portal/eğitmen) dışarıdan çağrılır: kapsülü aktif sekmeye yerleştirir (yalnız ilk kez),
  // böylece panel açılışından sonraki ilk sekme dokunuşu da akıcı animasyonla olur.
  nav.__nvWarm = function () {
    if ((S.drag && S.drag.moved) || kp.style.opacity === '1') return;
    var tr = 0;
    (function go() {
      if ((S.drag && S.drag.moved) || kp.style.opacity === '1') return;
      olc();
      var a = aktifIdx();
      if (a >= 0 && !S.anim && S.w > 0 && S.cen.length) {
        setX(a);
      } else if (tr++ < 12) {
        requestAnimationFrame(go);
      }
    })();
  };
}
let yn;
let en;

export function baslat() {
  yn = document.querySelector('.bottom-nav .c-home');
  navKur(yn && yn.closest('nav'));
  navKur(document.getElementById('portal-nav'));
  en = document.getElementById('egtab-ogrenciler');
  navKur(en && en.closest('nav'));
}
