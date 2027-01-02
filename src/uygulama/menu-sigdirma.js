export let __drawerSigdir;

/* Hamburger hızlı düğmeleri (Kayıt Formu, Jack & Jill vb.): çevrilmiş ad kutuya sığmazsa puntosu küçülür, tek satır */

/** @param {Oge} e */
function sig(e) {
  if (!e || !e.offsetParent) return;
  var _k =
    e.textContent +
    '|' +
    e.parentElement.clientWidth +
    '|' +
    innerWidth +
    '|' +
    (document.fonts ? document.fonts.status : '');
  if (e.__dk === _k) return;
  e.__dk = _k;
  // Denemeden hesaplar (genişlik puntoyla orantılı); yalnız sonuç değişirse yazar (pırpır yasağı)
  var cur = parseFloat(getComputedStyle(e).fontSize) || 14;
  if (!e.style.fontSize || !e.__f0) e.__f0 = cur;
  var r = document.createRange();
  r.selectNodeContents(e);
  var w = (r.getBoundingClientRect().width * e.__f0) / cur,
    yer = e.clientWidth;
  var f = w > yer + 0.5 ? Math.max(8, Math.floor(((e.__f0 * yer) / w) * 2) / 2) : 0,
    yaz = f ? f + 'px' : '';
  if (e.style.fontSize !== yaz) e.style.fontSize = yaz;
}
function hepsi() {
  document.querySelectorAll('#drawer .drawer-btn .dh-tx').forEach(sig);
}

export function baslat() {
  __drawerSigdir = hepsi;
  document.addEventListener('DOMContentLoaded', function () {
    var d = document.getElementById('drawer');
    if (!d) return;
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () {
        try {
          hepsi();
        } catch (e) {}
      }, 30);
    }).observe(d, { childList: true, subtree: true, characterData: true });
  });
}
