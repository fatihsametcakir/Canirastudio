/* Alt menü: sürüklenebilir seçili sekme kapsülü.
   Dokunarak geçişte kapsül, rengi ve simgelerin noktalara dağılması telefonun GRAFİK İŞLEMCİSİNDE oynar (yalnız transform + opacity;
   compositor animation), sayfa hazırlanırken takılmaz (Fatih 31 Aralık). Dağılma aynı formülle önceden bir film şeridine çizilir
   (pre-rendered sprite). Parmakla sürüklemede kareler o an çizilir (dagit). */

/** @param {Oge} nav */
function navKur(nav) {
  if (!nav || nav.__nvKur) return;
  nav.__nvKur = 1;
  nav.classList.add('nv-var');
  var kp = document.createElement('span');
  kp.className = 'nv-kaps';
  nav.insertBefore(kp, nav.firstChild);
  var kr = document.createElement('span'); /* kapsülün renk katmanları */
  kr.style.cssText = 'position:absolute;inset:0;border-radius:inherit;display:none';
  kp.appendChild(kr);
  var S = {
    gpu: /** @type {any} */ (null),
    hz: /** @type {any} */ (0),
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
  /** @param {HTMLElement} b */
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
    seritHazirla();
  }
  /* Simgeler: SVG piksel örneklenir; kapsül geçerken noktalara dağılır, kapsül varınca yeniden birleşir */
  var DPR = Math.min(3, window.devicePixelRatio || 1),
    RS = 19;
  /** @param {number} sd */
  function rnd(sd) {
    return function () {
      sd = (sd * 16807) % 2147483647;
      return (sd - 1) / 2147483646;
    };
  }
  /** @param {Oge} b */
  function noktalaHazirla(b) {
    if (b._nv) return;
    b._nv = 1;
    var w = b.querySelector('.nav-icon-wrap'),
      sv = w && w.querySelector('svg');
    if (!sv) return;
    var m = sv.outerHTML
      .replace(/currentColor/g, '#000')
      .replace(/^<svg/, '<svg xmlns="http://www.w3.org/2000/svg" width="' + RS * 8 + '" height="' + RS * 8 + '"');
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
      var kt = document.createElement('span');
      kt.className = 'nv-film';
      kt.style.cssText =
        'position:absolute;left:50%;top:50%;width:72px;height:48px;transform:translate(-50%,-50%);overflow:hidden;pointer-events:none;display:none;z-index:0';
      w.insertBefore(kt, w.firstChild);
      w.style.transition = 'none'; /* renk film ile aynı anda değişsin */
      b._kutu = kt;
      b._pts = pts;
      b._cv = cv;
      b._sv = sv;
      b._im = im;
      seritHazirla();
    };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m);
  }
  /** @param {number} x */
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
      b._pts.forEach(
        function (/** @type {{ a: number, dl: number, dx: number, dy: number, x: number, y: number }} */ p) {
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
        }
      );
      ctx.fill(); /* tek yol, tek boyama */
      ctx.globalAlpha = 1;
    });
  }
  /* ---- Grafik işlemcisi yolu ---- */
  var KARE = 18,
    KW = 72,
    KH = 48;
  /** @param {number} i */
  function renkler(i) {
    var acik = document.documentElement.getAttribute('data-acik') === '1',
      c = S.col[i],
      f = acik ? 0.78 : 1; /* açık temada seçili simge rengi %22 koyu (alt-menu.css) */
    nav.appendChild(probe);
    probe.style.color = 'var(--text2)';
    var kapali = getComputedStyle(probe).color;
    nav.removeChild(probe);
    return ['rgb(' + c.map((/** @type {number} */ v) => Math.round(v * f)).join(',') + ')', kapali];
  }
  /* Bir simgenin bir yöne dağılmasının bütün kareleri yan yana: 0 = tam simge … orta = noktalar … son = tam simge */
  /** @param {Oge} b @param {number} i @param {number} side */
  function serit(b, i, side) {
    var rk = renkler(i),
      sz = parseFloat(getComputedStyle(b._sv).width) || 22,
      key = rk.join('|') + '|' + sz,
      ad = side > 0 ? '_sr' : '_sl',
      c = b[ad];
    if (c && c._key === key) return c;
    if (!c) {
      c = b[ad] = document.createElement('canvas');
      c.className = 'nv-serit';
      c.style.cssText = 'position:absolute;left:0;top:0;max-width:none;width:' + KW * KARE + 'px;height:' + KH + 'px';
      b._kutu.appendChild(c);
    }
    c._key = key;
    c.width = Math.round(KW * DPR) * KARE;
    c.height = Math.round(KH * DPR);
    var x = c.getContext('2d'),
      W = c.width / KARE,
      H = c.height,
      px = sz * DPR,
      k = px / RS,
      ox = W / 2 - px / 2,
      oy = H / 2 - px / 2,
      sc = sz * 0.8 * DPR,
      tmp = document.createElement('canvas');
    tmp.width = tmp.height = Math.ceil(px);
    var y = tmp.getContext('2d');
    for (var n = 0; n < KARE; n++) {
      var d = n / (KARE - 1),
        a = 1 - Math.abs(1 - 2 * d),
        P = Math.min(1, 1 - 1.5 * a),
        X = n * W,
        renk1 = rk[d < 0.5 ? 0 : 1];
      if (P > 0) {
        /* simge: kapsüle bakan taraftan başlayarak silinir */
        y.globalCompositeOperation = 'source-over';
        y.clearRect(0, 0, px + 1, px + 1);
        y.drawImage(b._im, 0, 0, px, px);
        y.globalCompositeOperation = 'source-in';
        y.fillStyle = renk1;
        y.fillRect(0, 0, px + 1, px + 1);
        if (P < 1) {
          var g = side > 0 ? y.createLinearGradient(0, 0, px, 0) : y.createLinearGradient(px, 0, 0, 0);
          g.addColorStop(Math.max(0, P - 0.14), '#000');
          g.addColorStop(P, 'rgba(0,0,0,0)');
          y.globalCompositeOperation = 'destination-in';
          y.fillStyle = g;
          y.fillRect(0, 0, px + 1, px + 1);
        }
        x.globalAlpha = 1;
        x.drawImage(tmp, X + ox, oy);
      }
      if (a < 0.004) continue;
      var rr = Math.max(0.4, k * 0.5 * 0.85 * (1 - 0.35 * a));
      x.save();
      x.beginPath();
      x.rect(X, 0, W, H);
      x.clip();
      x.fillStyle = renk1;
      x.globalAlpha = Math.max(0.15, 0.85 * (1 - 0.5 * a));
      x.beginPath();
      b._pts.forEach(
        function (/** @type {{ a: number, dl: number, dx: number, dy: number, x: number, y: number }} */ p) {
          var c1 = (side * ((p.x / RS) * 2 - 1) + 1) / 2,
            q = (1.5 * a - (1 - c1) - p.dl * 0.3) / 0.5;
          if (q <= 0) return;
          q = 1 - Math.pow(1 - Math.min(1, q), 1.6);
          var qx = X + ox + p.x * k + p.dx * sc * q,
            qy = oy + p.y * k + p.dy * sc * q;
          x.moveTo(qx + rr, qy);
          x.arc(qx, qy, rr, 0, 6.2832);
        }
      );
      x.fill();
      x.restore();
    }
    return c;
  }
  /* Şeritler boş zamanda, birer birer hazırlanır; dokunuşta beklenmez */
  function seritHazirla() {
    clearTimeout(S.hz);
    S.hz = setTimeout(function () {
      if (S.anim || S.drag) return seritHazirla();
      for (var i = 0; i < S.items.length; i++) {
        var b = S.items[i];
        if (!b._nv) noktalaHazirla(b);
        if (!b._pts || !S.col[i]) continue;
        for (var s = -1; s < 2; s += 2) {
          if ((s < 0 && i === 0) || (s > 0 && i === S.items.length - 1)) continue;
          if (b[s > 0 ? '_sr' : '_sl']) continue;
          serit(b, i, s);
          return seritHazirla();
        }
      }
    }, 60);
  }
  /** @param {number} x */
  function yer(x) {
    var n = S.cen.length,
      i = Math.max(0, Math.min(Math.max(0, n - 2), Math.floor(x))),
      j = Math.min(n - 1, i + 1);
    return S.cen[i] + (S.cen[j] - S.cen[i]) * (n > 1 ? x - i : 0) - S.w / 2;
  }
  /** @param {number} q */
  function egri(q) {
    return 0.82 * q + 0.18 * (1 - (1 - q) * (1 - q));
  }
  function konum() {
    var g = S.gpu;
    return g ? g.from + (g.t - g.from) * egri(Math.min(1, (performance.now() - g.t0) / g.D)) : S.x;
  }
  function gpuBirak() {
    var g = S.gpu;
    if (!g) return;
    S.x = konum();
    S.gpu = null;
    g.an.forEach(function (/** @type {Animation} */ a) {
      a.cancel();
    });
    g.og.forEach(function (/** @type {Oge} */ b) {
      b._kutu.style.display = 'none';
      b._sv.style.opacity = '';
    });
    kr.style.display = 'none';
  }
  /** @param {number} x */
  function yakinIsaretle(x) {
    var yak = Math.max(0, Math.min(S.cen.length - 1, Math.round(x)));
    if (yak === S.on) return;
    S.on = yak;
    S.items.forEach(function (it, k) {
      it.classList.toggle('nv-on', k === yak);
    });
  }
  /** @param {number} from @param {number} t @param {number} D @param {number} id */
  function gpuOynat(from, t, D, id, bitti) {
    var n = S.items.length,
      ic = [],
      lo = Math.min(from, t),
      hi = Math.max(from, t),
      uzak = hi - lo > 1.5,
      i;
    for (i = Math.floor(lo); i <= Math.ceil(hi); i++)
      if (!uzak || i === Math.round(lo) || i === Math.round(hi)) ic.push(i);
    for (i = 0; i < n; i++) if (!S.items[i]._pts) return false; /* simgeler henüz okunmadı: eski yol */
    var g = (S.gpu = {
        from: from,
        t: t,
        t0: performance.now(),
        D: D,
        an: /** @type {Animation[]} */ ([]),
        og: /** @type {any[]} */ ([])
      }),
      sur = { duration: D, fill: /** @type {const} */ ('both') },
      N = 16,
      o = [],
      j;
    for (j = 0; j <= N; j++) o.push({ o: j / N, x: from + (t - from) * egri(j / N) });
    /** @param {HTMLElement} el @param {{ offset?: number, transform?: string, opacity?: number }[]} kf */
    var oyna = function (el, kf) {
      g.an.push(el.animate(kf, sur));
    };
    kp.style.width = S.w + 'px';
    kp.style.height = S.h + 'px';
    kp.style.top = S.top + 'px';
    kp.style.opacity = '1';
    kp.style.background = 'none';
    kp.style.boxShadow = 'none';
    oyna(
      kp,
      o.map(function (p) {
        return { offset: p.o, transform: 'translateX(' + yer(p.x) + 'px)' };
      })
    );
    /* kapsülün rengi: her sekmenin renginde bir katman, üstünden geçerken belirir */
    kr.style.display = 'block';
    while (kr.children.length < n) kr.appendChild(document.createElement('span'));
    for (i = 0; i < kr.children.length; i++) {
      var el = /** @type {HTMLElement} */ (kr.children[i]),
        var1 = i >= Math.floor(lo) && i <= Math.ceil(hi);
      el.style.display = var1 ? 'block' : 'none';
      if (!var1) continue;
      var c = S.col[i].join(',');
      el.style.cssText =
        'display:block;position:absolute;inset:0;border-radius:inherit;background:rgba(' +
        c +
        ',.26);box-shadow:inset 0 0 0 1px rgba(' +
        c +
        ',.45)';
      oyna(
        el,
        o.map(function (p) {
          return { offset: p.o, opacity: Math.max(0, 1 - Math.abs(p.x - i)) };
        })
      );
    }
    S.items.forEach(function (b, k) {
      if (b._cv) b._cv.style.display = 'none';
      b._a = 0;
      b._sv.style.webkitMaskImage = b._sv.style.maskImage = '';
      if (ic.indexOf(k) < 0) return;
      var yon = [];
      if (lo < k) yon.push(-1);
      if (hi > k) yon.push(1);
      if (!yon.length) return;
      if (!b._kutu.firstChild) b._kutu.style.display = 'none';
      var olcek = (getComputedStyle(b._sv).transform.match(/matrix\(([\d.]+)/) || [0, 1])[1],
        son = k === t && nav.classList.contains('nv-drag') ? 1.14 : 1;
      [b._sl, b._sr].forEach(function (e) {
        if (e) e.style.display = 'none';
      });
      yon.forEach(function (side) {
        var sr = serit(b, k, side),
          kf = [],
          son1 = null,
          m = 240;
        sr.style.display = 'block';
        for (var j = 0; j <= m; j++) {
          var sg = from + (t - from) * egri(j / m) - k,
            d = Math.abs(sg),
            benim = sg === 0 ? yon[0] === side : sg * side > 0,
            /* öbür yöndeyken şerit kutunun dışında durur */
            tx = benim ? -KW * Math.round(Math.min(1, d) * (KARE - 1)) : KW;
          if (tx === son1) continue;
          if (son1 !== null) kf.push({ offset: j / m - 0.0001, transform: 'translateX(' + son1 + 'px)' });
          kf.push({ offset: j / m, transform: 'translateX(' + tx + 'px)' });
          son1 = tx;
        }
        if (kf[kf.length - 1].offset < 1) kf.push({ offset: 1, transform: 'translateX(' + son1 + 'px)' });
        oyna(sr, kf);
      });
      b._kutu.style.display = 'block';
      /** @param {number | string} v */
      var boy = function (v) {
        return 'translate(-50%,-50%) scale(' + v + ')';
      };
      b._kutu.style.transform = boy(son);
      if (Math.abs(+olcek - son) > 0.005) oyna(b._kutu, [{ transform: boy(olcek) }, { transform: boy(son) }]);
      b._sv.style.opacity = '0';
      g.og.push(b);
    });
    /* Yazıların rengi yolun ortasında değişir; ekrana başka hiçbir şey yazılmaz */
    (function izle() {
      if (S.gpu !== g) return;
      S.x = konum();
      yakinIsaretle(S.x);
      requestAnimationFrame(izle);
    })();
    g.an[0].onfinish = function () {
      if (S.gpu !== g || id !== S.id) return;
      gpuBirak();
      S.anim = false;
      setX(t);
      if (bitti) bitti();
    };
    return true;
  }
  function aktifIdx() {
    for (var i = 0; i < S.items.length; i++) if (S.items[i].classList.contains('active')) return i;
    return -1;
  }
  /** @param {number} x */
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
  /** @param {number} q */
  function ease(q) {
    return 0.5 - 0.5 * Math.cos(Math.PI * q);
  }
  function animateTo(t, dur, bitti) {
    gpuBirak();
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
    if (typeof kp.animate === 'function' && gpuOynat(from, t, D, id, bitti)) return;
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
  nav.addEventListener('pointerdown', function (/** @type {PointerEvent} */ e) {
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
  nav.addEventListener('pointermove', function (/** @type {PointerEvent} */ e) {
    var d = S.drag;
    if (!d) return;
    var dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < 7) return;
      gpuBirak(); /* parmak sürüklemeye başladı: kapsül bulunduğu yerden parmağı izler */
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
  /** @param {PointerEvent} e @param {boolean} iptal */
  function bitir(e, iptal) {
    var d = S.drag;
    S.drag = null;
    S.x = konum();
    if (d && !d.moved && d.dokun !== undefined) {
      /* kaydırmadan bırakıldı: tıklama sayfayı değiştirir; değiştirmediyse kapsül seçili sekmeye döner */
      setTimeout(function () {
        if (S.drag) return;
        S.x = konum();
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
  nav.addEventListener('pointerup', function (/** @type {PointerEvent} */ e) {
    bitir(e, false);
  });
  nav.addEventListener('pointercancel', function (e) {
    bitir(e, true);
  });
  nav.addEventListener(
    'click',
    function (/** @type {PointerEvent} */ e) {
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
