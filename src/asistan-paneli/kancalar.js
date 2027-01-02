import { asRender } from './ders-kartlari.js';
import { asistanSayfaCiz } from './asistan-hesaplari.js';
import { LANG, DIL_DEGISINCE } from '../dil/ceviri.js';

/*WRAP-BASLA*/
// Dil değişince ekran yeniden çizilir

export function baslat() {
  DIL_DEGISINCE.push(() => {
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
  });
}
