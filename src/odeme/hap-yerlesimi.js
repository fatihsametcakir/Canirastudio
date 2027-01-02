import { sarmala } from '../cekirdek/ekler.js';
/* TEST: Ödemeler kartı hap satırı: sığmayan (iki satıra düşen) satırı tam genişliğe al */
/* Hız: kartlar tek tek değil birlikte (önce hepsini oku, sonra hepsine yaz) */
function yerles() {
  var L = [];
  document.querySelectorAll('.odeme-card .oc-alt').forEach(function (row) {
    if (row.classList.contains('oc-alt-tam')) return;
    var card = row.closest('.odeme-card');
    if (!card || !row.offsetParent) return;
    var haps = row.querySelectorAll('.bil-hap');
    if (haps.length < 2) return;
    if (haps[0].textContent.indexOf('(') >= 0) return; /* manuel/hediye dökümü: eski düzen */
    var tops = {};
    haps.forEach(function (h) {
      tops[Math.round(h.getBoundingClientRect().top)] = 1;
    });
    if (Object.keys(tops).length < 2) return; /* zaten tek satır */
    L.push({ row: row, card: card });
  });
  if (!L.length) return;
  /* önce yerinde küçült: tutarın solundaki boşluğa sığana kadar (en çok %78'e) */
  L.forEach(function (x) {
    x.row.style.setProperty('flex-wrap', 'nowrap', 'important');
    x.row.style.zoom = '';
  });
  L.forEach(function (x) {
    x.cw = x.row.clientWidth;
    x.sw = x.row.scrollWidth;
    x.z = x.cw / x.sw;
  });
  L = L.filter(function (x) {
    return x.sw > x.cw + 1;
  });
  L.forEach(function (x) {
    if (x.z >= 0.78) x.row.style.zoom = String(Math.floor(x.z * 100) / 100);
  });
  L = L.filter(function (x) {
    return !(x.z >= 0.78 && x.row.scrollWidth <= x.row.clientWidth + 1);
  });
  L.forEach(function (x) {
    var row = x.row;
    row.style.zoom = '';
    row.style.removeProperty('flex-wrap');
    var ust = x.card.firstElementChild;
    if (!ust) return;
    row.classList.add('oc-alt-tam');
    row.style.marginTop = '4px';
    ust.parentNode.insertBefore(row, ust.nextSibling);
  });
}
/** @param {string} ad @param {number} [gec] */
function sar(ad, gec) {
  var o = window[ad];
  if (typeof o !== 'function') return;
  sarmala(
    ad,
    (/** @type {Function} */ o) =>
      function () {
        var r = o.apply(this, arguments);
        try {
          if (gec) setTimeout(yerles, gec);
          else yerles();
        } catch (e) {}
        return r;
      }
  );
}

export function baslat() {
  sar('renderOdemeler');
  sar('toggleOdemeSinif', 0);
  try {
    yerles();
  } catch (e) {}
}
