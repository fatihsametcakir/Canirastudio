// Masaüstünde sınıf detayı listenin içinde açılır
import { S, ata_CUR_SINIF } from '../cekirdek/durum.js';
import { inlineKaldir, inlineYerlestir } from '../ortak/masaustu.js';
import { renderSinifDetay } from './sinif-detayi.js';
import { sarmala } from '../cekirdek/ekler.js';

let INLINE_SINIF = null;
function sinifInlineGoster() {
  const id = INLINE_SINIF;
  if (!id) return;
  const kart = document.querySelector('#sinif-list .sinif-karti[onclick*="\'' + id + '\'"]');
  if (!kart || !S.siniflar.some(x => x.id === id)) {
    INLINE_SINIF = null;
    inlineKaldir('sinif-detay');
    return;
  }
  ata_CUR_SINIF(id);
  inlineYerlestir('sinif-detay', kart, false);
  document.querySelectorAll('#sinif-list .sinif-karti').forEach(k => k.classList.toggle('inline-acik', k === kart));
  renderSinifDetay(id);
}
/** @param {string} id */
export function sinifInlineToggle(id) {
  if (INLINE_SINIF === id) {
    INLINE_SINIF = null;
    inlineKaldir('sinif-detay');
    document.querySelectorAll('#sinif-list .sinif-karti').forEach(k => k.classList.remove('inline-acik'));
    return;
  }
  inlineKaldir('sinif-detay');
  INLINE_SINIF = id;
  sinifInlineGoster();
  const sl = document.querySelector('.inline-slot');
  if (sl && sl.scrollIntoView) setTimeout(() => sl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
}
export function ata_INLINE_SINIF(v) {
  return (INLINE_SINIF = v);
}

export function baslat() {
  sarmala(
    'renderSiniflar',
    (/** @type {Function} */ _renderSiniflarOrj) =>
      function () {
        inlineKaldir('sinif-detay');
        _renderSiniflarOrj.apply(this, arguments);
        if (INLINE_SINIF) sinifInlineGoster();
      }
  );
}
