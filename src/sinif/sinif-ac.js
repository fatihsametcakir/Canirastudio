// Listeden sınıfa basınca detayın açılması
import { MASAUSTU, inlineKaldir } from '../ortak/masaustu.js';
import { PAGE, S, ata_CUR_SINIF, ata_PAGE, ata_PREV_PAGE } from '../cekirdek/durum.js';
import { ata_INLINE_SINIF, sinifInlineToggle } from './masaustu-detayi.js';
import { setTopbar, showPage } from '../ortak/gezinme.js';
import { renderSinifDetay } from './sinif-detayi.js';

/** @param {string} id */
export function openSinifDetay(id) {
  if (MASAUSTU() && PAGE === 'siniflar') {
    sinifInlineToggle(id);
    return;
  }
  inlineKaldir('sinif-detay');
  ata_INLINE_SINIF(null);
  ata_PREV_PAGE(PAGE);
  ata_PAGE('sinif-detay');
  ata_CUR_SINIF(id);
  showPage('sinif-detay');
  {
    const f = document.getElementById('mainFab');
    if (f) f.style.display = 'none';
  }
  const si = S.siniflar.find(s => s.id === id);
  setTopbar(true, si ? si.ad : 'Sınıf');
  renderSinifDetay(id);
}
