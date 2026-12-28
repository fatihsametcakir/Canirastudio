import { _kullaniciListesi, kullaniciListele } from './kullanicilar.js';
import { gunluk } from './silme-kilidi-metin.js';
import { authTemizle } from '../cekirdek/oturum.js';
import { db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { confirm_, uyariPencere } from '../ortak/pencere.js';

/* ═══ YÖNETİCİ: Kaldır yerine Erişimi Kapat ═══ */
export function kullaniciErisim(id) {
  const k = (_kullaniciListesi || []).find(x => x.id === id);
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
export async function erisimKapandi() {
  // kapatılan yönetici açık oturumdaysa çıkar
  await uyariPencere({
    baslik: L3('Erişiminiz Kapatıldı', 'Your Access Is Closed', 'Доступ закрыт'),
    mesaj: L3('Stüdyo sahibiyle görüşün.', 'Please contact the studio owner.', 'Свяжитесь с владельцем студии.')
  });
  sessionStorage.removeItem('giris_yapildi');
  localStorage.removeItem('giris_kalici');
  authTemizle();
  location.reload();
}
