import { LANG } from '../dil/ceviri.js';

let KEY = 'yazi_boyutu',
  L = function (/** @type {unknown} */ tr, /** @type {unknown} */ en, /** @type {unknown} */ ru) {
    return typeof LANG !== 'undefined' && LANG === 'en' ? en : LANG === 'ru' ? ru : tr;
  };
function vh0() {
  try {
    var h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    document.documentElement.style.setProperty('--vh0', h / 100 + 'px');
  } catch (e) {}
}
/** @param {string} v */
function uygula(v) {
  document.documentElement.style.setProperty('--yz', String(v));
  var b = document.querySelectorAll('.yz-seg button');
  for (var i = 0; i < b.length; i++) b[i].classList.toggle('aktif', b[i].getAttribute('data-v') === String(v));
}
let v = '1';

export function baslat() {
  vh0();
  window.addEventListener('resize', vh0);
  window.addEventListener('orientationchange', vh0);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', vh0);
  /* Yazı boyutu ayarı KALDIRILDI (Fatih 13 Aralık): kayıtlı seçim silinir, boyut hep Normal */
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
  uygula(v);
}
