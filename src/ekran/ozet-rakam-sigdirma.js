/* Özet kartı rakamları (Bu Ay Gelir / Net vb.): rakam ve ₺ simgesi her zaman tek satırda kalır; sığmazsa puntosu küçülür */

/** @param {Oge} e */
function sig(e) {
  if (!e.offsetParent) return;
  if (e.dataset.f0 === undefined) e.dataset.f0 = e.style.fontSize || '';
  var cur = parseFloat(getComputedStyle(e).fontSize) || 24;
  if (!e.__fb || e.style.fontSize === e.dataset.f0) e.__fb = cur;
  var kart = e.parentElement,
    cs = getComputedStyle(kart);
  function kul() {
    return kart.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  }
  function gen() {
    var r = document.createRange();
    r.selectNodeContents(e);
    return r.getBoundingClientRect().width;
  }
  // Denemeden hesaplar; yalnız sonuç değişirse yazar (pırpır yasağı)
  var w = (gen() * e.__fb) / cur,
    yer = kul(),
    yaz = w > yer + 0.5 && yer > 0 ? Math.max(10, Math.floor((e.__fb * yer) / w)) + 'px' : e.dataset.f0;
  if (e.style.fontSize !== yaz) e.style.fontSize = yaz;
}
function hepsi() {
  document.querySelectorAll('.stat-card .stat-val').forEach(sig);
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
      }, 50);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  window.addEventListener('resize', function () {
    try {
      hepsi();
    } catch (e) {}
  });
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(function () {
      try {
        hepsi();
      } catch (e) {}
    });
}
