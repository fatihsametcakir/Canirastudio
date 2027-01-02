import { sarmala } from '../cekirdek/ekler.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey } from '../cekirdek/tarih.js';
import { ayHesapla } from '../hesap/ay-hesabi.js';
import { ayBilgiHazirla } from '../hesap/sinif-geliri.js';

let onb = '';
function aylar() {
  var s = simdikiZaman(),
    y = s.getFullYear(),
    m = s.getMonth() + 1,
    o = [];
  for (var i = 6; i >= 1; i--) {
    var mm = m - i,
      yy = y;
    while (mm < 1) {
      mm += 12;
      yy--;
    }
    o.push(ayKey(yy, mm));
  }
  return o;
}
/** @param {number[]} vals @param {string} renk */
function svg(vals, renk) {
  var W = 48,
    H = 18,
    mn = Math.min.apply(null, vals),
    mx = Math.max.apply(null, vals);
  var sifir = mn < 0 && mx > 0;
  if (mx === mn) {
    mx = mn + 1;
  }
  var X = function (/** @type {number} */ i) {
      return (i * (W / (vals.length - 1))).toFixed(1);
    },
    Y = function (/** @type {number} */ v) {
      return (H - 2 - ((v - mn) / (mx - mn)) * (H - 4)).toFixed(1);
    };
  var pts = vals
    .map(function (v, i) {
      return X(i) + ',' + Y(v);
    })
    .join(' ');
  var son = vals.length - 1;
  return (
    '<svg class="spark" viewBox="0 0 ' +
    W +
    ' ' +
    H +
    '" aria-hidden="true">' +
    (sifir
      ? '<line x1="0" x2="' +
        W +
        '" y1="' +
        Y(0) +
        '" y2="' +
        Y(0) +
        '" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="2 3" stroke-width="1"/>'
      : '') +
    '<polyline points="' +
    pts +
    '" fill="none" stroke="' +
    renk +
    '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<circle cx="' +
    X(son) +
    '" cy="' +
    Y(vals[son]) +
    '" r="2.4" fill="' +
    renk +
    '"/></svg>'
  );
}
function ciz() {
  var g = document.getElementById('gg-st-gelir'),
    n = document.getElementById('gg-st-net');
  if (!g || !n) return;
  var b = ayBilgiHazirla(),
    ay = aylar(),
    gv = [],
    nv = [];
  ay.forEach(function (a) {
    var h = ayHesapla(a, b);
    gv.push(Math.round(h.toplamGelir || 0));
    nv.push(Math.round(h.net || 0));
  });
  var k = gv.join(',') + '|' + nv.join(',');
  [
    [g, gv, 'var(--green)'],
    [n, nv, 'var(--cyan,#22d3ee)']
  ].forEach(function (x) {
    var kart = x[0].closest('.stat-card');
    if (!kart) return;
    var eski = kart.querySelector(':scope>.spark');
    if (eski && onb === k) return;
    if (eski) eski.remove();
    kart.insertAdjacentHTML('beforeend', svg(x[1], x[2]));
  });
  onb = k;
}

export function baslat() {
  sarmala(
    'renderAnasayfa',
    (/** @type {Function} */ r) =>
      function () {
        var x = r.apply(this, arguments);
        try {
          ciz();
        } catch (e) {}
        return x;
      }
  );
}
