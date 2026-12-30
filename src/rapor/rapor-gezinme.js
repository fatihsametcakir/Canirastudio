import { renderGelir } from './aylik-gelir.js';
import { renderGelirTrend } from './gelir-trendi.js';
import { renderGiderRapor } from './gider-raporu.js';
import { ata_DEVAMSIZ_SECIM, renderDevamsizPasif } from './pasif-ogrenciler.js';
import { renderRetention } from './tutma-orani.js';
import { ata_DEVAMSIZ_ACIK } from '../yoklama/devamsizlar.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';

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
