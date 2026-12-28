import { PAGE } from '../cekirdek/durum.js';
import { RAPOR_SAYFA_ID_LISTESI, openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { ata__DRAWER_FLAG, ata__SAYFA_DRAWER, drawerAc, drawerKapat } from '../uygulama/menu.js';
import { renderEgitmenPanel, renderEgitmenlerSayfa } from './egitmenler.js';

// Hamburger menüdeki Yönetim ekranları: geri dönünce hamburger menü açılır
export function yonetimSayfaAc(fn){
  drawerKapat();
  const onceki=PAGE;fn();
  if(PAGE!==onceki&&typeof RAPOR_SAYFA_ID_LISTESI!=='undefined'&&RAPOR_SAYFA_ID_LISTESI.includes(PAGE)){ata__SAYFA_DRAWER(true);ata__DRAWER_FLAG(0);}
}
export function openEgitmenGiderler(){openRaporSayfa('egitmen-panel','parametreler',renderEgitmenPanel);}
export function openEgitmenlerSayfa(){openRaporSayfa('egitmenler','egitmenler',renderEgitmenlerSayfa);}
function goToAyarlar(){drawerAc();}

// Başka modüllerden değiştirilebilen değerler
export function ata_yonetimSayfaAc(v) { return (yonetimSayfaAc = v); }
