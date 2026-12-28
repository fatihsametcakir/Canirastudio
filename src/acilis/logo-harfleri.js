/* Açılış logosu: harfler soldan ve sağdan gelir */
(function () {
  try {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var lg = document.querySelector('#splash .sp-logo');
    if (!lg) return;
    lg.classList.add('sp-lt');
    function hx(c) {
      return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)];
    }
    function rn(stops, f) {
      for (var q = 1; q < stops.length; q++) {
        if (f <= stops[q][0] || q === stops.length - 1) {
          var A = stops[q - 1],
            B = stops[q],
            t = B[0] === A[0] ? 0 : Math.max(0, Math.min(1, (f - A[0]) / (B[0] - A[0]))),
            x = hx(A[1]),
            y = hx(B[1]);
          return (
            'rgb(' +
            [0, 1, 2]
              .map(function (k) {
                return Math.round(x[k] + (y[k] - x[k]) * t);
              })
              .join(',') +
            ')'
          );
        }
      }
    }
    var GD = [
        [0, '#f8e7ae'],
        [0.4, '#d9ac52'],
        [0.65, '#f4dc92'],
        [1, '#b0842f']
      ],
      GL = [
        [0, '#8a6112'],
        [0.4, '#b8872a'],
        [0.65, '#9a6f1c'],
        [1, '#6e4c0c']
      ],
      SD = [
        [0, '#fbeab4'],
        [0.38, '#e0b457'],
        [0.62, '#f6e19a'],
        [1, '#c8963a']
      ],
      SL = [
        [0, '#9a6f1c'],
        [0.4, '#c8963a'],
        [0.62, '#a87a22'],
        [1, '#7a540f']
      ];
    var sat = [
        [':scope>.sp-gold', 0.1, [GD, GL]],
        [':scope>span', 0.75, [SD, SL]],
        [':scope>em', 1.3]
      ],
      kayit = [];
    sat.forEach(function (a) {
      var el = lg.querySelector(a[0]);
      if (!el) return;
      var cs = getComputedStyle(el),
        bi = cs.backgroundImage,
        k = bi.lastIndexOf('linear-gradient('),
        base = k >= 0 ? bi.slice(k) : 'none';
      var orig = el.textContent,
        pr = el.getBoundingClientRect();
      var chars = Array.from(orig);
      el.textContent = '';
      chars.forEach(function (c) {
        if (c === ' ') {
          el.appendChild(document.createTextNode(' '));
          return;
        }
        var sp = document.createElement('span');
        sp.className = 'sp-h';
        sp.textContent = c;
        el.appendChild(sp);
      });
      var hs = el.querySelectorAll('.sp-h'),
        isEm = el.tagName === 'EM';
      hs.forEach(function (h, j) {
        var r = h.getBoundingClientRect(),
          dx = r.left + r.width / 2 - (pr.left + pr.width / 2),
          sol = dx <= 0;
        if (!isEm) {
          var f = (r.left + r.width / 2 - pr.left) / pr.width;
          f = Math.max(0, Math.min(1, f));
          var st = a[2];
          h.style.setProperty('--cd', rn(st[0], f));
          h.style.setProperty('--cl', rn(st[1], f));
        }
        var sira = (Math.abs(dx) / (pr.width / 2)) * 6;
        h.className = 'sp-h ' + (sol ? 'l' : 'r');
        h.style.animationDelay = a[1] + sira * 0.11 + 's';
      });
      kayit.push([el, orig]);
    });
    setTimeout(function () {
      kayit.forEach(function (x) {
        x[0].textContent = x[1];
      });
    }, 2100);
  } catch (e) {}
})();
