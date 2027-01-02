import { bekleyenOdemeHtml } from './bekleyen-odeme-karti.js';
import { ozelEksikHtml } from './ozel-eksik-karti.js';
import { ozetKartlariniCiz } from './ozet-kartlari.js';
import { paketYenilemeHtml } from './paket-yenileme-karti.js';
import { getYaklasanlar } from './paket-yenileme.js';
import { pasifOneriHtml } from './pasif-onerisi.js';
import { t } from '../dil/ceviri.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { bugununAkisiCiz } from './bugunun-akisi.js';
import { miniGrafikCiz } from '../rapor/mini-grafik.js';

export function renderAnasayfa() {
  const yaklasanlar = getYaklasanlar();
  ozetKartlariniCiz(yaklasanlar);
  const el = document.getElementById('anasayfa-alerts');
  const html = paketYenilemeHtml(yaklasanlar) + bekleyenOdemeHtml(yaklasanlar) + pasifOneriHtml() + ozelEksikHtml();
  el.innerHTML =
    html ||
    '<div class="empty"><div class="empty-icon">✓</div><div class="empty-text">' +
      t('her_sey_yolunda') +
      '</div></div>';
  try {
    odemeSatirSigdir();
  } catch (e) {} // Özel ders eksik ödeme alt satırı tek satıra sığar
  bugununAkisiCiz();
  miniGrafikCiz();
}
