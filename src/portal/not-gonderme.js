import { t } from '../dil/ceviri.js';
import { PORTAL_TOKEN } from './durum.js';
import { portalApi, portalVeriYukle } from './portal-sunucu.js';
import { db } from '../cekirdek/veritabani.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { renderPortalIcerik } from './portal.js';

/** @param {string} ogId @param {string} ad */
export async function portalNotGonder(ogId, ad) {
  const metin = document.getElementById('portal-not-metin')?.value.trim();
  if (!metin) {
    alert(t('mesaj_bos_olamaz'));
    return;
  }
  const btn = document.querySelector('#portal-icerik .btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = t('gonderiliyor');
  }
  try {
    if (PORTAL_TOKEN) {
      await portalApi('not', { mesaj: metin });
      await portalVeriYukle();
    } else {
      await db.collection('ogrenci_notlar').add({
        ogrenciId: ogId,
        ad,
        mesaj: metin,
        tarih: bugunTarih(),
        olusturma: Date.now(),
        okundu: false
      });
    }
    toastGoster('✓ ' + t('notunuz_iletildi'));
    document.getElementById('portal-not-metin').value = '';
    renderPortalIcerik(); // listeyi tazele
  } catch (e) {
    alert(t('gonderilemedi') + ': ' + e.message);
    if (btn) {
      btn.disabled = false;
      btn.textContent = t('gonder');
    }
  }
}
