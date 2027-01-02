import { sarmala } from '../cekirdek/ekler.js';
import { t } from '../dil/ceviri.js';

export function baslat() {
  /* Selamlama tek satırda kalsın: punto denemeden hesaplanır, yalnız sonuç değişirse yazılır (pırpır yasağı) */
  var ad = document.getElementById('portal-ad'),
    yz = document.getElementById('portal-sifre-yazi');
  if (!ad || !yz) return;
  var TAM = 21,
    AZ = 14;
  function sig() {
    var m = t('sifre_degistir');
    if (yz.textContent !== m) yz.textContent = m;
    if (!ad.offsetWidth) return;
    var c = ad.cloneNode(true);
    c.removeAttribute('id');
    c.style.cssText =
      'position:absolute;visibility:hidden;white-space:nowrap;font-family:Inter,sans-serif;font-weight:600;font-size:' +
      TAM +
      'px';
    ad.parentNode.appendChild(c);
    var w = c.getBoundingClientRect().width;
    c.remove();
    var f = w > ad.clientWidth ? Math.floor(((TAM * (ad.clientWidth - 1)) / w) * 2) / 2 : TAM;
    if (f < AZ) f = 17; // çok uzun ad: iki satır
    var v = f + 'px';
    if (ad.style.fontSize !== v) ad.style.setProperty('font-size', v, 'important');
  }
  new MutationObserver(sig).observe(ad, { childList: true, characterData: true, subtree: true });
  window.addEventListener('resize', sig);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sig);
  sarmala(
    'applyLang',
    (/** @type {Function} */ o) =>
      function () {
        var r = o.apply(this, arguments);
        sig();
        return r;
      }
  );
}
