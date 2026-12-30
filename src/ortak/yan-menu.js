// Yan menünün açılıp kapanması
import { onayAyarYetkili } from '../onay/onay-durumu.js';
import { __sigdirHepsi } from '../ekran/kutuya-sigdirma.js';
import { waSablonYukle } from './whatsapp-sablonu.js';
import { renderTemaGrid } from '../ekran/tema-anahtari.js';

export function drawerAc() {
  try {
    const b = document.getElementById('drawerBtnOnayAyar');
    if (b) b.style.display = onayAyarYetkili() ? 'block' : 'none';
  } catch (e) {}
  document.getElementById('drawer').classList.add('open');
  try {
    if (__sigdirHepsi) __sigdirHepsi();
  } catch (e) {}
  document.getElementById('drawerOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
  waSablonYukle();
  renderTemaGrid();
}
// Menüden bir ekran/pencere açılınca, o kapanınca hamburger menüye geri dönülür
export let _DRAWER_FLAG = 0,
  _SAYFA_DRAWER = false;
export const _MODAL_DRAWER = new Set();
/** @param {boolean} [manuel] */
export function drawerKapat(manuel) {
  if (manuel !== true && document.getElementById('drawer').classList.contains('open')) _DRAWER_FLAG = Date.now();
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('drawerOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

// Başka modüllerden değiştirilebilen değerler
/** @param {number} v */
export function ata__DRAWER_FLAG(v) {
  return (_DRAWER_FLAG = v);
}
/** @param {boolean} v */
export function ata__SAYFA_DRAWER(v) {
  return (_SAYFA_DRAWER = v);
}
