// Rapor ve yönetim ekranlarını tam sayfa açar
import { GG_INLINE, MASAUSTU, ata_GG_INLINE, ggInline, inlineKaldir } from './masaustu.js';
import { PAGE, ata_PAGE, ata_PREV_PAGE } from '../cekirdek/durum.js';
import { setTopbar, showPage } from './gezinme.js';
import { t } from '../dil/ceviri.js';
import { giderAyarlariTazele } from '../parametre/gider-verisi.js';

// Gelir/Gider ekranındaki rapor kartları: popup yerine tam sayfa olarak açılır
// (mobil ve masaüstünde aynı — sadece geri tuşu/topbar back ile kapanır).
/** @param {string} id @param {string} i18nKey @param {Function | null} renderFn */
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
