import { sarmala } from '../cekirdek/ekler.js';
import { asRender } from './ders-kartlari.js';
import { asistanSayfaCiz } from './asistan-hesaplari.js';
import { LANG, t } from '../dil/ceviri.js';

/*WRAP-BASLA*/
// Dil değişince ekran yeniden çizilir

export function baslat() {
  sarmala(
    'applyLang',
    (/** @type {Function} */ o) =>
      function () {
        const r = o.apply(this, arguments);
        try {
          const lb = document.getElementById('langBtnAs');
          if (lb) lb.textContent = LANG.toUpperCase();
          const sc = document.getElementById('asistan-screen');
          if (sc && sc.style.display === 'flex') asRender();
          if (
            document.getElementById('pg-asistanlar') &&
            document.getElementById('pg-asistanlar').classList.contains('active')
          )
            asistanSayfaCiz();
        } catch (e) {}
        return r;
      }
  );
  // Giriş ekranı: Asistan sekmesi
  (function () {
    sarmala(
      'loginModeSet',
      (/** @type {Function} */ o) =>
        function (/** @type {string} */ mod) {
          o(mod);
          const f = document.getElementById('login-asistan-fields');
          if (f) f.style.display = mod === 'asistan' ? 'block' : 'none';
          const b = document.getElementById('lmode-asistan');
          if (b) b.classList.toggle('active', mod === 'asistan');
          if (mod === 'asistan') document.getElementById('login-sub-text').textContent = t('as_panel');
        }
    );
  })();
}
