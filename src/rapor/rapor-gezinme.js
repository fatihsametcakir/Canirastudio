import { PAGE, ata_PAGE, ata_PREV_PAGE } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';
import { setTopbar, showPage } from '../ortak/gezinme.js';
import { GG_INLINE, MASAUSTU, ata_GG_INLINE, ggInline, inlineKaldir } from '../ortak/masaustu.js';
import { giderAyarlariTazele } from '../parametre/gider-ayarlari.js';
import { renderGelir } from './aylik-gelir.js';
import { renderGelirTrend } from './gelir-trendi.js';
import { renderGiderRapor } from './gider-raporu.js';
import { ata_DEVAMSIZ_SECIM, renderDevamsizPasif } from './pasif-ogrenciler.js';
import { renderRetention } from './tutma-orani.js';
import { ata_DEVAMSIZ_ACIK } from '../yoklama/devamsizlar.js';

// Gelir/Gider ekranındaki rapor kartları: popup yerine tam sayfa olarak açılır
// (mobil ve masaüstünde aynı — sadece geri tuşu/topbar back ile kapanır).
/** @param {string} id @param {string} i18nKey */
export function openRaporSayfa(id, i18nKey, renderFn) {
  if (MASAUSTU() && PAGE === 'gelirgider' && ggInline(id, renderFn)) return;
  if (GG_INLINE) {
    inlineKaldir(GG_INLINE);
    ata_GG_INLINE(null);
  }
  ata_PREV_PAGE(PAGE);
  ata_PAGE(id);
  showPage(id);
  setTopbar(true, t(i18nKey));
  const fab = document.getElementById('mainFab');
  if (fab) fab.style.display = 'none';
  if (renderFn) renderFn();
  // Kira/gider ayarları başka cihazda değişmiş ya da yüklenememiş olabilir: güncelini oku, değiştiyse yeniden çiz
  giderAyarlariTazele(true).then(ch => {
    if (ch && renderFn && PAGE === id) renderFn();
  });
}
export function openAylikGelir() {
  openRaporSayfa('aylik-gelir', 'aylik_gelir', renderGelir);
}
export function openGiderRaporu() {
  openRaporSayfa('gider-rapor', 'gider_raporu', renderGiderRapor);
}
export function openSinifDetaylari() {
  openRaporSayfa('sinif-detaylari', 'sinif_detaylari', renderGiderRapor);
}
export function openAylikGelirTrend() {
  openRaporSayfa('gelir-trend', 'aylik_gelir_trendi', renderGelirTrend);
}
export function openTutmaOrani() {
  openRaporSayfa('tutma-orani', 'ogrenci_tutma_orani', renderRetention);
}
export function openPasifOgrRapor() {
  ata_DEVAMSIZ_SECIM(new Set());
  ata_DEVAMSIZ_ACIK(new Set());
  openRaporSayfa('pasif-ogr', 'devamsiz_tab_pasif', renderDevamsizPasif);
}
export const RAPOR_SAYFA_ID_LISTESI = [
  'ders-dus',
  'islem',
  'yedek',
  'veri',
  'tehlike',
  'guvenlik',
  'doluluk',
  'dans-gelir',
  'tum-subeler',
  'studyolar',
  'subeler',
  'asistanlar',
  'aylik-gelir',
  'gider-rapor',
  'sinif-detaylari',
  'gelir-trend',
  'egitmen-panel',
  'egitmenler',
  'odeme-bilgi-ayar',
  'tutma-orani',
  'pasif-ogr',
  'tel-eksik',
  'ozel-saat',
  'devamsiz',
  'yoklama-log',
  'wa-sablon',
  'hata-log'
];
