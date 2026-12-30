import { t } from '../dil/ceviri.js';

// Ekranların yenilenmesi: veri kaydeden ya da süzgeç değiştiren modül ekranı adıyla çizdirir, ekran modülünü tanımaz.
// Ekranı çizen modül baslat() işlevinde cizimKur ile adını bildirir (teknik adı: dependency inversion)
/** @type {Record<string, () => void>} */
const CIZENLER = {};
/** @param {string} ad @param {() => void} is */
export function cizimKur(ad, is) {
  CIZENLER[ad] = is;
}
/** @param {string} ad */
export function ekraniCiz(ad) {
  if (CIZENLER[ad]) CIZENLER[ad]();
}
export function renderAll() {
  ekraniCiz('hepsi');
}

/** @param {boolean} v */
export function setSyncing(v) {
  const d = document.getElementById('syncDot'),
    tx = document.getElementById('syncText');
  if (v) {
    d.classList.add('syncing');
    tx.textContent = t('sync_saving');
  } else {
    d.classList.remove('syncing');
    tx.textContent = t('sync_live');
  }
}
// Veri yenilemelerinden (polling) gelen yeniden çizimler: art arda gelenleri tek çizimde birleştirir ve
// sayfa geçiş animasyonu sürerken çizmez (kartlar baştan animasyon oynatıp "pırpır" ediyordu).
let _RA_T = null,
  _RA_N = 0;
export function renderAllSonra() {
  clearTimeout(_RA_T);
  _RA_N = 0;
  const dene = () => {
    const pg = document.querySelector('.page.active');
    if (pg && (pg.classList.contains('gec-ileri') || pg.classList.contains('gec-geri')) && _RA_N++ < 10) {
      _RA_T = setTimeout(dene, 120);
      return;
    }
    _RA_T = null;
    renderAll();
  };
  _RA_T = setTimeout(dene, 150);
}
