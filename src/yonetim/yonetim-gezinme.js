import { renderEgitmenPanel, renderEgitmenlerSayfa } from './egitmenler.js';
import { PAGE } from '../cekirdek/durum.js';
import { ata__DRAWER_FLAG, ata__SAYFA_DRAWER, drawerKapat, drawerAc } from '../ortak/yan-menu.js';
import { RAPOR_SAYFA_ID_LISTESI } from '../ortak/gezinme.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';
import { onayAyarAc } from '../onay/onay-ayarlari.js';
import { veriKontrolAc } from './veri-kontrolu.js';

// Hamburger menüdeki Yönetim ekranları: geri dönünce hamburger menü açılır
/** @param {Function} fn */
export function yonetimSayfaAc(fn) {
  drawerKapat();
  const onceki = PAGE;
  fn();
  if (PAGE !== onceki && typeof RAPOR_SAYFA_ID_LISTESI !== 'undefined' && RAPOR_SAYFA_ID_LISTESI.includes(PAGE)) {
    ata__SAYFA_DRAWER(true);
    ata__DRAWER_FLAG(0);
  }
  // Onay Ayarları ve Veri Kontrolü sayfa değil katmandır: kapanınca hamburger menüye dönülür
  const ov = document.getElementById('veri-kontrol');
  if (ov && (fn === onayAyarAc || fn === veriKontrolAc)) {
    const mo = new MutationObserver(() => {
      if (document.body.contains(ov)) return;
      mo.disconnect();
      if (!document.querySelector('.overlay.open')) drawerAc();
    });
    mo.observe(document.body, { childList: true });
  }
}
export function openEgitmenGiderler() {
  openRaporSayfa('egitmen-panel', 'parametreler', renderEgitmenPanel);
}
export function openEgitmenlerSayfa() {
  openRaporSayfa('egitmenler', 'egitmenler', renderEgitmenlerSayfa);
}
