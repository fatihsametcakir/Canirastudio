import { LANG } from '../dil/ceviri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { renderAll } from '../cekirdek/cizim.js';

/** @param {string} tr @param {string} en @param {string} ru */
let L = function (tr, en, ru) {
  return typeof LANG !== 'undefined' && LANG === 'en' ? en : LANG === 'ru' ? ru : tr;
};
let bar = null;
function kur() {
  if (bar) return bar;
  bar = document.createElement('div');
  bar.id = 'bag-bar';
  bar.setAttribute('role', 'status');
  bar.innerHTML = '<span></span><button type="button"></button>';
  document.body.appendChild(bar);
  bar.querySelector('button').onclick = function () {
    if (navigator.onLine) {
      bar.classList.remove('goster');
      try {
        if (typeof renderAll === 'function') renderAll();
      } catch (e) {}
    } else {
      bar.querySelector('button').textContent = '…';
      setTimeout(function () {
        bar.querySelector('button').textContent = L('Tekrar dene', 'Retry', 'Повторить');
      }, 700);
    }
  };
  return bar;
}
function goster() {
  var b = kur();
  b.querySelector('span').textContent = L(
    'Bağlantı yok. Yaptığın değişiklikler kaydedilmeyebilir.',
    'No connection. Your changes may not be saved.',
    'Нет соединения. Изменения могут не сохраниться.'
  );
  b.querySelector('button').textContent = L('Tekrar dene', 'Retry', 'Повторить');
  b.classList.add('goster');
}
function gizle() {
  if (bar) bar.classList.remove('goster');
  if (typeof showToast === 'function')
    showToast(L('Bağlantı geri geldi ✓', 'Back online ✓', 'Соединение восстановлено ✓'));
}

export function baslat() {
  window.addEventListener('offline', goster);
  window.addEventListener('online', gizle);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) setTimeout(goster, 800);
}
