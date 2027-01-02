export function baslat() {
  var rm = false;
  try {
    rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  } catch (e) {}
  if (rm) return;
  /** @param {number} q */
  function ease(q) {
    return 0.5 - 0.5 * Math.cos(Math.PI * q);
  }
  /* Dil düğmesi: yazı noktalara dağılıp yeni yazıya birleşir */
  var DPR = Math.min(3, window.devicePixelRatio || 1);
  /** @param {number} sd */
  function rnd(sd) {
    return function () {
      sd = (sd * 16807) % 2147483647;
      return (sd - 1) / 2147483646;
    };
  }
  var MC = {};
  /** @param {HTMLElement} b @param {string} txt @param {number} W @param {number} H */
  function metinNokta(b, txt, W, H) {
    var cs = getComputedStyle(b),
      key = txt + '|' + cs.fontWeight + cs.fontSize + cs.fontFamily + '|' + W + 'x' + H;
    if (MC[key]) return { pts: MC[key], col: cs.color };
    var c = document.createElement('canvas');
    c.width = Math.round(W * DPR);
    c.height = Math.round(H * DPR);
    var x = c.getContext('2d');
    x.font = cs.fontWeight + ' ' + parseFloat(cs.fontSize) * DPR + 'px ' + cs.fontFamily;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#000';
    x.fillText(txt, c.width / 2, c.height / 2 + DPR * 0.5);
    var d = x.getImageData(0, 0, c.width, c.height).data,
      st = Math.max(1, Math.round(DPR * 0.9)),
      pts = [],
      R = rnd(7 + txt.length * 13);
    for (var y = 0; y < c.height; y += st)
      for (var xx = 0; xx < c.width; xx += st) {
        var a = d[(y * c.width + xx) * 4 + 3] / 255;
        if (a > 0.3) {
          var an = R() * 6.2832,
            v = 0.5 + R() * 1;
          pts.push({
            x: xx / DPR,
            y: y / DPR,
            a: a,
            dx: Math.cos(an) * v,
            dy: Math.sin(an) * v * 0.7 - 0.2,
            dl: R() * 0.3
          });
        }
      }
    MC[key] = pts;
    return { pts: pts, col: cs.color };
  }
  /** @param {CanvasRenderingContext2D} ctx @param {{ a: number, dl: number, dx: number, dy: number, x: number, y: number }[]} S @param {number} a @param {string} col @param {number} sc */
  function ciz(ctx, S, a, col, sc) {
    ctx.fillStyle = col;
    S.forEach(function (p) {
      var q = Math.max(0, Math.min(1, (a - p.dl * 0.5) / (1 - p.dl * 0.5)));
      q = 1 - Math.pow(1 - q, 2);
      ctx.globalAlpha = Math.max(0, (0.5 + 0.5 * p.a) * (1 - 0.85 * q));
      ctx.beginPath();
      ctx.arc(
        (p.x + p.dx * sc * q) * DPR,
        (p.y + p.dy * sc * q) * DPR,
        Math.max(0.5, DPR * 0.55 * (1 - 0.3 * q)),
        0,
        6.2832
      );
      ctx.fill();
    });
  }
  /* Tıklama anında yazı dağılmaya başlar (dil değişimi ağır olsa da gecikme hissi olmaz); yeni yazı gelince birleşir */
  /** @param {Oge} b @param {string} eski */
  function baslat(b, eski) {
    if (b.__lm) return;
    var r = b.getBoundingClientRect();
    if (r.width < 4 || (!b.offsetParent && getComputedStyle(b).position === 'static')) return;
    var cv = document.createElement('canvas');
    cv.className = 'lg-cv';
    cv.width = Math.round(r.width * DPR);
    cv.height = Math.round(r.height * DPR);
    cv.style.left = r.left + 'px';
    cv.style.top = r.top + 'px';
    cv.style.width = r.width + 'px';
    cv.style.height = r.height + 'px';
    var m = {
      cv: cv,
      ctx: cv.getContext('2d'),
      A: metinNokta(b, eski, r.width, r.height),
      B: /** @type {any} */ (null),
      t0: 0,
      el: 0,
      son: 0,
      t1: 0,
      r: r
    };
    b.__lm = m;
    document.body.appendChild(cv);
    b.classList.add('lg-morph');
    var D1 = 340,
      D2 = 420,
      sc = Math.max(10, r.height * 0.7);
    (function kare(now) {
      if (b.__lm !== m) return;
      if (m.son) m.el += Math.min(34, now - m.son);
      m.son = now;
      var t = m.el;
      m.ctx.clearRect(0, 0, cv.width, cv.height);
      if (!m.B) {
        if (t > 1800) {
          bitir(b);
          return;
        }
        ciz(m.ctx, m.A.pts, ease(Math.min(1, t / D1)), m.A.col, sc);
      } else {
        var u = t - m.t1;
        if (u < 0) ciz(m.ctx, m.A.pts, ease(Math.min(1, t / D1)), m.A.col, sc);
        else if (u < D2) ciz(m.ctx, m.B.pts, 1 - ease(u / D2), m.B.col, sc);
        else {
          bitir(b);
          return;
        }
      }
      m.ctx.globalAlpha = 1;
      requestAnimationFrame(kare);
    })(performance.now());
  }
  /** @param {Oge} b */
  function bitir(b) {
    var m = b.__lm;
    if (!m) return;
    b.__lm = null;
    if (m.cv.parentNode) m.cv.parentNode.removeChild(m.cv);
    b.classList.remove('lg-morph');
  }
  /** @param {Oge} b @param {string} y */
  function yeni(b, y) {
    var m = b.__lm;
    if (!m) return;
    var r = m.r;
    m.B = metinNokta(b, y, r.width, r.height);
    m.t1 = Math.max(m.el, 340);
  }
  ['langBtn', 'langBtnPortal', 'langBtnEg', 'langBtnAs', 'langBtnLogin'].forEach(function (id) {
    var b = document.getElementById(id);
    if (!b) return;
    b.__lt = b.textContent;
    new MutationObserver(function () {
      var y = b.textContent;
      if (y === b.__lt) return;
      var e = b.__lt;
      b.__lt = y;
      try {
        if (!b.__lm) baslat(b, e);
        yeni(b, y);
      } catch (x) {
        bitir(b);
      }
    }).observe(b, { childList: true, characterData: true, subtree: true });
  });
  /* ön ısınma: üç dilin yazıları önceden noktalanır (ilk basışta takılma olmasın) */
  setTimeout(function () {
    ['langBtn', 'langBtnPortal', 'langBtnEg', 'langBtnAs', 'langBtnLogin'].forEach(function (id) {
      var b = document.getElementById(id);
      if (!b || !b.offsetParent) return;
      var r = b.getBoundingClientRect();
      if (r.width < 4) return;
      ['TR', 'EN', 'RU'].forEach(function (t) {
        try {
          metinNokta(b, t, r.width, r.height);
        } catch (x) {}
      });
    });
  }, 2500);
}
