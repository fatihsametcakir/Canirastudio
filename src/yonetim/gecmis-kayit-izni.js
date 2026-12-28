import { nedenSor } from './iptal-nedeni.js';
import { NEDEN, gunluk, sahipMi } from './silme-kilidi-metin.js';
import { L3 } from '../dil/ceviri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';

/* Geçmişe işlemiş tatil / kira / ek gelir: yalnız sahip, neden yazarak. Gelecekteki kayıt eskisi gibi kaldırılır */
export async function gecmisIzin(gecmis, ad) {
  if (!gecmis) return true;
  if (!sahipMi()) {
    showToast(
      L3('Geçmişe işlemiş kayıt kaldırılamaz.', 'A past record cannot be removed.', 'Прошедшую запись нельзя убрать.'),
      'error'
    );
    return false;
  }
  const n = await nedenSor({
    baslik: L3('Geçmiş Kayıt İptal Edilsin mi?', 'Cancel This Past Record?', 'Отменить прошедшую запись?'),
    mesaj: ad,
    satirlar: [
      L3(
        'Geçmişteki dersleri ve tutarları değiştirebilir.',
        'It may change past lessons and amounts.',
        'Может изменить прошлые уроки и суммы.'
      )
    ]
  });
  if (n === null) return false;
  gunluk(L3('İptal edildi', 'Cancelled', 'Отменено') + ': ' + ad, [NEDEN() + ': ' + n]);
  return true;
}
/* Ders iptali ve telafi: günü/saati geçtiyse sahip dahil kimse kaldıramaz */
export function gecmisOnay(gecmis, baslik, mesaj, cb) {
  if (gecmis) {
    showToast(
      L3('Geçmişe işlemiş kayıt kaldırılamaz.', 'A past record cannot be removed.', 'Прошедшую запись нельзя убрать.'),
      'error'
    );
    return;
  }
  return confirm_(baslik, mesaj, cb);
}
