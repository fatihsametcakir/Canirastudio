// Yeni özel ders paketi girilen pasif öğrencinin aktife alınması
import { S } from '../cekirdek/durum.js';
import { ogAcikKayitlar } from './ogrenci-bilgi.js';
import { confirm_ } from '../ortak/pencere.js';
import { L3 } from '../dil/ceviri.js';
import { ogrenciAktifeAlYap } from './ogrenci-durumu.js';
import { showToast } from '../ortak/bildirim-kutusu.js';

// Pasif öğrenciye yeni özel ders paketi girildi: açık sınıfı yoksa aktife alınır; varsa grup dersleri de saymaya başlayacağı için sorulur
/** @param {string} ogId */
export async function ogOzelPaketAktifeAl(ogId) {
  const og = S.ogrenciler.find(o => o.id === ogId);
  if (!og || og.yildizli || (og.durum || 'aktif') !== 'pasif') return;
  const ad = ((og.ad || '') + ' ' + (og.soyad || '')).trim(),
    acik = ogAcikKayitlar(ogId);
  if (acik.length) {
    const s = acik.map(x => x.si.ad).join(', ');
    confirm_(
      L3('Aktife Alınsın mı?', 'Activate the Student?', 'Активировать ученика?'),
      L3(
        ad +
          ' pasif durumda ama yeni özel ders paketi aldı. Kayıtlı sınıfı da var (' +
          s +
          '): aktife alınınca grup dersleri de yeniden sayılmaya başlar.',
        ad +
          ' is inactive but has a new private lesson package. The student is also enrolled in a class (' +
          s +
          '): once activated, group lessons start counting again.',
        ad +
          ' неактивен, но куплен новый пакет частных уроков. Есть и запись в группу (' +
          s +
          '): после активации групповые уроки снова начнут учитываться.'
      ),
      () => ogrenciAktifeAlYap(ogId, 'Yeni özel ders paketi')
    );
    return;
  }
  if (await ogrenciAktifeAlYap(ogId, 'Yeni özel ders paketi, otomatik'))
    showToast(L3(ad + ' aktife alındı ✓', ad + ' is now active ✓', ad + ': снова активен ✓'), 'success');
}
