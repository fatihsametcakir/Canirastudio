import { kullaniciListele } from './kullanicilar.js';
import { gunluk } from './silme-kilidi-metin.js';
import { db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';
import { _kullaniciListesi } from './kullanici-adi.js';

/* ═══ YÖNETİCİ: Kaldır yerine Erişimi Kapat ═══ */
/** @param {string} id */
export function kullaniciErisim(id) {
  const k = (_kullaniciListesi || []).find((/** @type {{ ad: string, email: string, id: string }} */ x) => x.id === id);
  if (!k) return;
  const kapat = !k.kapali;
  confirm_(
    kapat
      ? L3('Erişim Kapatılsın mı?', 'Close Access?', 'Закрыть доступ?')
      : L3('Erişim Açılsın mı?', 'Open Access?', 'Открыть доступ?'),
    (k.ad || k.email || '') +
      '\n' +
      (kapat
        ? L3(
            'Uygulamaya giremez. Kaydı ve geçmişi durur.',
            'They cannot use the app. The record and history stay.',
            'Не сможет войти. Запись и история останутся.'
          )
        : L3(
            'Eski yetkileriyle yeniden girer.',
            'They can sign in again with the same permissions.',
            'Сможет войти с прежними правами.'
          )),
    async () => {
      try {
        await db.collection('yoneticiler').doc(id).update({ kapali: kapat });
        k.kapali = kapat;
        gunluk(
          (kapat
            ? L3('Erişim kapatıldı', 'Access closed', 'Доступ закрыт')
            : L3('Erişim açıldı', 'Access opened', 'Доступ открыт')) +
            ': ' +
            (k.ad || k.email || '')
        );
        toastGoster(
          '✓ ' +
            (kapat
              ? L3('Erişim kapatıldı', 'Access closed', 'Доступ закрыт')
              : L3('Erişim açıldı', 'Access opened', 'Доступ открыт'))
        );
        kullaniciListele();
      } catch (e) {
        showToast(e.message, 'error');
      }
    },
    false,
    kapat ? L3('Erişimi Kapat', 'Close Access', 'Закрыть') : L3('Erişimi Aç', 'Open Access', 'Открыть')
  );
}
