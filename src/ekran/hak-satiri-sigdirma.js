/* Hak satırı ("3 ders kaldı (0 paket + 3 manuel = toplam 3)"): kutuya sığmazsa içindeki yazılar birlikte küçülür, tek satır */

/** @param {HTMLElement} e */
function sig(e) {
  if (!e.offsetParent) return;
  var ch = [].slice.call(e.children);
  ch.forEach(function (c) {
    if (!c.dataset.f0) c.dataset.f0 = parseFloat(getComputedStyle(c).fontSize) || 13;
  });
  var k = 1,
    g = 0;
  function ayarla() {
    ch.forEach(function (c) {
      c.style.fontSize = parseFloat(c.dataset.f0) * k + 'px';
    });
  }
  ayarla();
  while (e.scrollWidth > e.clientWidth + 0.5 && k > 0.55 && g++ < 40) {
    k -= 0.02;
    ayarla();
  }
}
function hepsi() {
  document.querySelectorAll('.hak-sigdir').forEach(sig);
}
let t = null;

export function baslat() {
  document.addEventListener('DOMContentLoaded', function () {
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () {
        try {
          hepsi();
        } catch (e) {}
      }, 40);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  window.addEventListener('resize', function () {
    try {
      hepsi();
    } catch (e) {}
  });
}
