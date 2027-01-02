import { nedenSor } from './iptal-nedeni.js';
import { NEDEN, gunluk, sahipMi } from './silme-kilidi-metin.js';
import { L3 } from '../dil/ceviri.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';

/* Geçmişe işlemiş tatil / kira / ek gelir: yalnız sahip, neden yazarak. Gelecekteki kayıt eskisi gibi kaldırılır */
/** @param {boolean} gecmis @param {string} ad */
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
/* Ders iptali ve telafi: günü/saati geçtiyse, girildiği gün bittikten sonra sahip dahil kimse kaldıramaz */
/** @param {boolean} gecmis @param {string} baslik @param {string} mesaj @param {Function} cb */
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

/* Geçmiş tarihe eklemeden önce uyarı (ortada) */
/** @param {Function} cb */
export function gecmiseEkleOnay(cb) {
  confirm_(
    L3('Geçmişe Kaydedilsin mi?', 'Save to a Past Date?', 'Сохранить прошедшей датой?'),
    L3(
      'Bu tarih geçti. Yanlış girdiyseniz yalnızca bugün kaldırabilirsiniz; bugünden sonra geri alınamaz.',
      'This date has passed. If it is a mistake, you can remove it only today; after today it cannot be undone.',
      'Эта дата прошла. Если это ошибка, убрать запись можно только сегодня; после этого отменить нельзя.'
    ),
    cb,
    false,
    L3('Kaydet', 'Save', 'Сохранить')
  );
}
