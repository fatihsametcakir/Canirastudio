import { formatDateTamYil } from '../cekirdek/tarih.js';
import { LC, t } from '../dil/ceviri.js';
import { sinifAcilisBilgisi } from './sinif-acilisi.js';
import { seviyeHap } from './sinif-seviyesi.js';

/** @param {number | string} x */
function esc(x) {
  return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
  });
}
/** Başlık kartının bilgi hapları: gün, ücretler, açılış, hafta · ders, seviye @param {Sinif} si */
export function detayHaplari(si) {
  var h = document.querySelector('#sinif-detay-content .sinif-detay-header');
  if (!h) return;
  /** @param {number} [n] */
  var tl = function (n) {
    return (Number(n) || 0).toLocaleString(LC());
  };
  /** @param {string} ic @param {string} [c] */
  var hp = function (ic, c) {
    return '<span class="sd-hap' + (c ? ' ' + c : '') + '">' + ic + '</span>';
  };
  var a = [];
  a.push(hp(esc((si.gun || '') + (si.saat ? ' · ' + si.saat : '')), 'sd-g'));
  a.push(hp('<b>' + tl(si.paket) + ' ₺</b> ' + esc(t('paket'))));
  a.push(hp('<b>' + tl(si.tekders) + ' ₺</b> ' + esc(t('tek'))));
  var ab = sinifAcilisBilgisi(si);
  if (ab.durum === 'yok') a.push(hp('📅 ' + esc(t('acilis_yok')), 'sd-uzun'));
  else if (ab.durum === 'gelecek') {
    a.push(hp('📅 ' + esc(t('acilis_lbl')) + ': <b>' + esc(formatDateTamYil(ab.acilis)) + '</b>'));
    a.push(hp(esc(t('acilmadi_lbl'))));
  } else {
    var kaynak =
      ab.kaynak === 'ilk_odeme'
        ? ' (' + t('ilk_odeme_lbl') + ')'
        : ab.kaynak === 'ilk_yoklama'
          ? ' (' + t('ilk_yoklama_lbl') + ')'
          : '';
    a.push(
      '<span class="sd-hap" title="' +
        esc(kaynak.replace(/[()]/g, '').trim()) +
        '">📅 ' +
        esc(t('acilis_lbl')) +
        ': <b>' +
        esc(formatDateTamYil(ab.acilis)) +
        '</b></span>'
    );
    a.push(
      hp('<b>' + esc(ab.hafta) + '</b> ' + esc(t('hafta_lbl')) + ' · <b>' + esc(ab.ders) + '</b> ' + esc(t('ders')))
    );
    if (ab.kapanis) a.push(hp(esc(t('kapanis_lbl')) + ': <b>' + esc(formatDateTamYil(ab.kapanis)) + '</b>'));
  }
  a.push(seviyeHap(si)); // sınıf kartındaki etiketin aynısı, sağ altta
  h.querySelectorAll('.sinif-detay-alt').forEach(function (x) {
    x.remove();
  });
  h.querySelectorAll('.sd-hapler').forEach(function (x) {
    x.remove();
  });
  var k = document.createElement('div');
  k.className = 'sd-hapler';
  k.innerHTML = a.join('');
  h.appendChild(k);
}
