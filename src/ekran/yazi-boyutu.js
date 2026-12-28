import { LANG } from '../dil/ceviri.js';

let KEY = 'yazi_boyutu',
  L = function (tr, en, ru) {
    return typeof LANG !== 'undefined' && LANG === 'en' ? en : LANG === 'ru' ? ru : tr;
  };
function vh0() {
  try {
    var h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
    document.documentElement.style.setProperty('--vh0', h / 100 + 'px');
  } catch (e) {}
}
function uygula(v) {
  document.documentElement.style.setProperty('--yz', String(v));
  var b = document.querySelectorAll('.yz-seg button');
  for (var i = 0; i < b.length; i++) b[i].classList.toggle('aktif', b[i].getAttribute('data-v') === String(v));
}
let v = '1';
function kur() {
  var g = document.getElementById('acc-tema');
  if (!g || document.getElementById('yz-blok')) return;
  var d = document.createElement('div');
  d.className = 'yz-blok';
  d.id = 'yz-blok';
  d.innerHTML =
    '<div class="yz-et">' +
    L('Yazı boyutu', 'Text size', 'Размер текста') +
    '</div><div class="yz-seg">' +
    [
      ['0.92', L('Küçük', 'Small', 'Мелкий')],
      ['1', L('Normal', 'Normal', 'Обычный')],
      ['1.12', L('Büyük', 'Large', 'Крупный')],
      ['1.25', L('Çok büyük', 'Extra large', 'Очень крупный')]
    ]
      .map(function (x) {
        return '<button type="button" data-v="' + x[0] + '">' + x[1] + '</button>';
      })
      .join('') +
    '</div>';
  g.insertBefore(d, g.firstChild);
  d.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var n = b.getAttribute('data-v');
    try {
      localStorage.setItem(KEY, n);
    } catch (x) {}
    uygula(n);
  });
  uygula(v);
}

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
