import { ata_toastGoster, showToast } from './bildirim-kutusu.js';

export function baslat() {
  /* TEST: tek bildirim (toast) standardı — eski toastGoster artık showToast ile aynı kutuda, aynı süre ve aynı görünümle çıkar */
  if (typeof showToast !== 'function') return;
  ata_toastGoster(function (/** @type {string} */ msg) {
    var m = String(msg == null ? '' : msg);
    var hata = /^(⚠|✕|✗|❌|🔒)|hata|başarısız|silinemedi|yazılamadı|olamaz|yetkiniz/i.test(m);
    showToast(m, hata ? 'error' : 'success');
  });
}
