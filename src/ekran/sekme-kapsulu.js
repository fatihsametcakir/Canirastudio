// Kayan seçim kapsülü. (Fatih 31 Aralık 12:45)
export function baslat() {
  var rm = false;
  try {
    rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  } catch (e) {}
  if (rm) return;
  /** @param {HTMLButtonElement} b */
  function AKT(b) {
    var l = b.classList;
    return l.contains('active') || l.contains('act') || l.contains('secili');
  }
  /* Segment sekmeleri: kayan kapsül */
  var MEM = {};
  var KLON = '#yk-ust-tab,.sg-r2,.hafta-gunler',
    ANINDA =
      KLON +
      ',.takvim-mod-row,.yen-bolum .grp-seg'; /* ANINDA: dokunuşta efektsiz; sürüklemede bırakınca oturur, sonra seçilir */
  /** @param {Oge} g @param {number} x @param {number} w */
  function ic(g, x, w) {
    if (!g || !g.__kl) return;
    var c = g.__c,
      bt = dugmeler(c),
      m = x + w / 2,
      en = 1e9,
      /** @type {any} */ hd = null;
    bt.forEach(function (b) {
      var d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - m);
      if (d < en) {
        en = d;
        hd = b;
      }
    });
    if (hd && g.__s !== hd) {
      g.__s = hd;
      g.innerHTML = hd.innerHTML;
    }
  }
  /** @param {HTMLElement} c @param {HTMLElement} nb */
  function yap(c, nb) {
    if (c.matches && c.matches(KLON)) {
      /* Gün butonları (Takvim, Sınıflar, Yoklama): hiçbir buton yerinden çıkmaz; sürüklerken İÇİ BOŞ yeşil çerçeve (halka) parmağı izler */
      var k = document.createElement('span'),
        hs = getComputedStyle(nb);
      k.setAttribute('aria-hidden', 'true');
      k.className = 'sg-kap sg-halka';
      k.__ring = 1;
      k.__c = c;
      k.__s = nb;
      k.style.cssText =
        'position:absolute;left:0;margin:0;box-sizing:border-box;transition:none;animation:none;pointer-events:none;z-index:2;background:transparent!important;border:2px solid var(--green);box-shadow:none;border-radius:' +
        hs.borderTopLeftRadius +
        ';top:' +
        nb.offsetTop +
        'px;height:' +
        nb.offsetHeight +
        'px;width:' +
        nb.offsetWidth +
        'px;transform:translateX(' +
        nb.offsetLeft +
        'px)';
      c.insertBefore(k, c.firstChild);
      return k;
    }
    var cs = getComputedStyle(nb),
      g = document.createElement('span');
    g.className = 'sg-kap';
    g.style.backgroundColor = cs.backgroundColor;
    g.style.backgroundImage = cs.backgroundImage;
    g.style.border = cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor;
    g.style.boxShadow = cs.boxShadow;
    g.style.borderRadius = cs.borderTopLeftRadius;
    g.style.top = nb.offsetTop + 'px';
    g.style.height = nb.offsetHeight + 'px';
    g.style.width = nb.offsetWidth + 'px';
    g.style.transform = 'translateX(' + nb.offsetLeft + 'px)';
    c.insertBefore(g, c.firstChild);
    return g;
  }
  /* Kapsül grafik işlemcisinde kayar (compositor animation): boyu bir kez son haline getirilir, aradaki yol yalnız transform
     (kaydırma + yatay ölçek) ile oynar; liste yeniden çizilirken de durmaz. Bulunduğu yer sorulunca animasyonun ilerlemesinden okunur */
  /** @param {number} tx @param {number} tw @param {number} D @param {Function} [bitti] */
  function yuru(g, st, tx, tw, D, bitti) {
    var fx = st.x,
      fw = st.w,
      W = tw || 1;
    g.style.width = W + 'px';
    g.style.transformOrigin = '0 50%';
    g.style.transform = 'translateX(' + tx + 'px)';
    var a = g.animate(
      [
        { transform: 'translateX(' + fx + 'px) scaleX(' + fw / W + ')' },
        { transform: 'translateX(' + tx + 'px) scaleX(1)' }
      ],
      { duration: D, easing: 'cubic-bezier(.37,0,.63,1)' }
    );
    st.oku = function () {
      var p = a.playState === 'running' ? a.effect.getComputedTiming().progress : 1;
      if (p === null || p === undefined) p = 1;
      st.x = fx + (tx - fx) * p;
      st.w = fw + (tw - fw) * p;
      return st;
    };
    st.dur = function () {
      st.oku();
      a.onfinish = null;
      a.cancel();
      st.oku = null;
      g.style.transform = 'translateX(' + st.x + 'px)';
      g.style.width = st.w + 'px';
    };
    a.onfinish = function () {
      st.x = tx;
      st.w = tw;
      st.oku = null;
      if (bitti) bitti();
    };
  }
  function kos(c, g, nb, from, fw, cb, dur) {
    var st = { x: from, w: fw };
    if (!g.__ring) nb.classList.add('sg-bekle');
    st.iptal = function () {
      if (st.oku) st.oku();
      if (g.parentNode) g.parentNode.removeChild(g);
      nb.classList.remove('sg-bekle');
      if (c.__sgd === st) c.__sgd = null;
    };
    c.__sgd = st;
    yuru(g, st, nb.offsetLeft, nb.offsetWidth, dur || 720, function () {
      st.iptal();
      if (cb) cb();
    });
  }
  /** @param {Oge} c @param {Oge} ob @param {HTMLElement} nb */
  function git(c, ob, nb) {
    var from = ob.offsetLeft,
      fw = ob.offsetWidth;
    if (c.__sgd) {
      var s0 = c.__sgd;
      if (s0.oku) s0.oku();
      from = s0.x;
      fw = s0.w;
      s0.iptal();
    }
    var g = yap(c, nb);
    kos(c, g, nb, from, fw);
  }
  /** @param {HTMLElement} c */
  function dugmeler(c) {
    return [].filter.call(c.children, function (ch) {
      return ch.tagName === 'BUTTON' && !ch.classList.contains('sg-kap');
    });
  }
  /** @param {HTMLDivElement} c */
  function aktifD(c) {
    var b = dugmeler(c);
    for (var i = 0; i < b.length; i++) if (AKT(b[i])) return b[i];
    return null;
  }
  /* Sürükleme: kapsül parmağı izler, bırakınca en yakın sekmeye oturur ve sekme seçilir */
  function surukle(c) {
    if (c.__sgs) return;
    c.__sgs = 1;
    /** @type {any} */
    var d = null;
    c.addEventListener('pointerdown', function (/** @type {PointerEvent} */ e) {
      if (e.button > 0) return;
      var ab = aktifD(c);
      if (!ab) return;
      d = { x0: e.clientX, moved: false, ab: ab, bt: dugmeler(c) };
      /* dokunulan sekmeye kapsül hemen kayar (seçim bırakınca değişir) */
      var tb = e.target && e.target.closest ? e.target.closest('button') : null;
      if (tb && tb !== ab && tb.parentNode === c && d.bt.indexOf(tb) >= 0 && !c.matches(ANINDA)) {
        if (c.__sgd) c.__sgd.iptal();
        var g = yap(c, ab);
        ab.classList.add('sg-bekle');
        var st = { x: ab.offsetLeft, w: ab.offsetWidth, dead: false };
        st.iptal = function () {
          st.dead = true;
          if (g.parentNode) g.parentNode.removeChild(g);
          ab.classList.remove('sg-bekle');
          if (c.__sgd === st) c.__sgd = null;
        };
        c.__sgd = st;
        d.g = g;
        d.st = st;
        d.pre = true;
        d.tb = tb;
        yuru(g, st, tb.offsetLeft, tb.offsetWidth, 170);
      }
    });
    c.addEventListener('pointermove', function (/** @type {PointerEvent} */ e) {
      if (!d) return;
      var dx = e.clientX - d.x0;
      if (!d.moved) {
        if (Math.abs(dx) < 8) return;
        d.moved = true;
        if (d.pre) {
          if (d.st.oku) d.st.dur();
          d.x = d.st.x - dx;
          d.w = d.st.w;
          try {
            c.setPointerCapture(e.pointerId);
          } catch (x) {}
        } else {
          if (c.__sgd) c.__sgd.iptal();
          d.g = yap(c, d.ab);
          if (!d.g.__ring) d.ab.classList.add('sg-bekle');
          d.x = d.ab.offsetLeft;
          d.w = d.ab.offsetWidth;
          var st = { x: d.x, w: d.w };
          st.iptal = function () {
            if (d && d.g && d.g.parentNode) d.g.parentNode.removeChild(d.g);
            d && d.ab.classList.remove('sg-bekle');
            if (c.__sgd === st) c.__sgd = null;
          };
          var g0 = d.g,
            ab0 = d.ab;
          st.iptal = function () {
            if (g0.parentNode) g0.parentNode.removeChild(g0);
            ab0.classList.remove('sg-bekle');
            if (c.__sgd === st) c.__sgd = null;
          };
          c.__sgd = st;
          d.st = st;
          try {
            c.setPointerCapture(e.pointerId);
          } catch (x) {}
        }
      }
      var f = d.bt[0],
        l = d.bt[d.bt.length - 1],
        mn = f.offsetLeft,
        mx = l.offsetLeft + l.offsetWidth - d.w,
        x = Math.max(mn, Math.min(mx, d.x + dx));
      d.st.x = x;
      d.g.style.transform = 'translateX(' + x + 'px)';
      ic(d.g, x, d.w);
    });
    /** @param {PointerEvent} e */
    function bit(e) {
      var dd = d;
      d = null;
      if (dd && dd.pre && !dd.moved) {
        /* kaydırmadan bırakıldı: tıklama seçimi değiştirir (kapsül oradan devam eder); değiştirmediyse eski yerine döner */
        setTimeout(function () {
          if (c.__sgd === dd.st && !dd.st.dead) {
            if (dd.st.oku) dd.st.dur();
            kos(c, dd.g, dd.ab, dd.st.x, dd.st.w);
          }
        }, 450);
        return;
      }
      if (!dd || !dd.moved) return;
      try {
        c.releasePointerCapture(e.pointerId);
      } catch (x) {}
      var ctr = dd.st.x + dd.w / 2,
        hd = dd.bt[0],
        en = 1e9;
      dd.bt.forEach(function (/** @type {HTMLElement} */ b) {
        var m = Math.abs(b.offsetLeft + b.offsetWidth / 2 - ctr);
        if (m < en) {
          en = m;
          hd = b;
        }
      });
      if (c.matches(ANINDA)) {
        if (hd === dd.ab) {
          kos(c, dd.g, dd.ab, dd.st.x, dd.w, null, 220);
        } else {
          kos(
            c,
            dd.g,
            hd,
            dd.st.x,
            dd.w,
            function () {
              dd.ab.classList.remove('sg-bekle');
              c.__sgj = 0;
              hd.click();
              c.__sgj = performance.now();
            },
            220
          );
        }
      } else if (hd === dd.ab) {
        kos(c, dd.g, dd.ab, dd.st.x, dd.w);
      } else {
        hd.click();
        if (c.__sgd === dd.st) {
          kos(c, dd.g, dd.ab, dd.st.x, dd.w);
        } /* seçim değişmediyse eski yerine döner */
      }
      c.__sgj = performance.now();
    }
    c.addEventListener('pointerup', bit);
    c.addEventListener('pointercancel', bit);
    c.addEventListener(
      'click',
      function (/** @type {PointerEvent} */ e) {
        if (c.__sgj && performance.now() - c.__sgj < 400) {
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true
    );
    /* Dokunma: sayfa/liste HEMEN değişir; kapsül kayması aynı anda başlar (tara → git), yavaş ve görünür */
    ['touchstart', 'touchend', 'touchmove'].forEach(function (o) {
      c.addEventListener(
        o,
        function (/** @type {Event} */ e) {
          e.stopPropagation();
        },
        { passive: true }
      );
    });
  }
  function tara() {
    var list = document.querySelectorAll('.og-seg,#yk-ust-tab,.grp-seg,.sg-r2,.hafta-gunler,.takvim-mod-row');
    for (var i = 0; i < list.length; i++) {
      var c = list[i],
        ab = null,
        idx = -1,
        bts = [];
      for (var k = 0; k < c.children.length; k++) {
        var ch = c.children[k];
        if (ch.tagName !== 'BUTTON' || ch.classList.contains('sg-kap')) continue;
        bts.push(ch);
        if (!ab && AKT(ch)) {
          ab = ch;
          idx = bts.length - 1;
        }
      }
      if (!ab) continue;
      surukle(c);
      var pid = c.closest('[id]'),
        key = c.id || 'p:' + (pid ? pid.id : '') + ':' + c.className;
      var onc = c.__sgi !== undefined ? c.__sgi : MEM[key];
      c.__sgi = idx;
      MEM[key] = idx;
      if (onc === undefined || onc === idx || !c.offsetParent || c.matches(ANINDA)) continue;
      var ob = bts[onc];
      if (!ob) continue;
      git(c, ob, ab);
    }
  }
  new MutationObserver(function (rec) {
    for (var i = 0; i < rec.length; i++) {
      var t = rec[i].target;
      if (
        t.nodeType === 1 &&
        t.closest &&
        !t.closest('.bottom-nav') &&
        !t.closest('#splash') &&
        !(t.classList && (t.classList.contains('sg-kap') || t.classList.contains('lg-cv')))
      ) {
        tara();
        return;
      }
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  setTimeout(tara, 0);
}
