// Dondurma ekranlarında ve geçmişte kullanılan metinler
import { L3, LANG, LC } from '../dil/ceviri.js';
import { donmaAktif, donmaBitisi, donmaDersSay, donmaKullanim, donmaPlan } from '../hesap/dondurma-kurallari.js';
import { bugunTarih, donmaGun, formatDateTamYil, formatDateUzun } from '../cekirdek/tarih.js';
import { uyeTuruAd } from './uye-turu.js';
import { S } from '../cekirdek/durum.js';
import { dersSiniri } from '../hesap/ders-saati.js';

/** @param {string} d */
export function donmaTarihUzun(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long', weekday: 'long' });
}
/** @param {number} n */
export function donmaDersYaz(n) {
  return LANG === 'en' ? n + ' Lesson' + (n === 1 ? '' : 's') : LANG === 'ru' ? n + ' ур.' : n + ' Ders';
}
/** @param {string} ogId @param {string} siId */
export function donmaKisa(ogId, siId) {
  // hap metni: donuksa/planlıysa tarihleri
  const g = donmaAktif(ogId, siId);
  if (!g) return '';
  return (
    (g.tarih > bugunTarih()
      ? L3('Planlı Dondurma', 'Planned Freeze', 'План заморозки')
      : L3('Dondurma', 'Freeze', 'Заморозка')) +
    ': ' +
    formatDateUzun(g.tarih) +
    ' – ' +
    formatDateUzun(donmaGun(/** @type {Donma} */ (g.donma).son, 1))
  );
}
/** @param {string} ogId @param {string} siId */
export function donmaHakMetni(ogId, siId) {
  const u = donmaKullanim(ogId, siId);
  return (
    L3('Dondurma Hakkı', 'Freeze Allowance', 'Право на заморозку') +
    ': ' +
    (u.kalan > 0 ? donmaDersYaz(u.kalan) + (u.ders ? ' / ' + u.hak : '') : L3('Kullanıldı', 'Used', 'Использовано'))
  );
}
// Dondurma hakkı bitmişse (planlı dondurma iptal edilebilir kalır) düğme kapanır
/** @param {string} ogId @param {string} siId */
export function donmaHakBittiMi(ogId, siId) {
  return donmaKullanim(ogId, siId).kalan < 1 && !donmaPlan(ogId, siId);
}
/** @param {string} ogId @param {string} siId */
export function donmaHakBittiMetni(ogId, siId) {
  return (
    L3(
      'Dondurma hakkı bitti. Yeni hak: ',
      'No freeze allowance left. Renews on: ',
      'Права на заморозку больше нет. Обновится: '
    ) + formatDateTamYil(donmaKullanim(ogId, siId).donem.bit)
  );
}
/** @param {GecmisOlay} g */
export const donmaCozAd = g =>
  g.otomatik
    ? L3('Dondurması Otomatik Çözüldü', 'Unfrozen Automatically', 'Разморожен автоматически')
    : L3('Dondurması Manuel Çözüldü', 'Unfrozen Manually', 'Разморожен вручную'); // zil
/** @param {GecmisOlay} g */
export function donmaOlayAlt(g) {
  // öğrenci geçmişi satırı
  if (g.olay === 'uye_turu_degisti' && g.uyeTuru) return uyeTuruAd(g.uyeTuru.eski) + ' → ' + uyeTuruAd(g.uyeTuru.yeni);
  if (g.olay === 'dondur' && g.donma)
    return (
      formatDateTamYil(g.tarih) +
      ' – ' +
      formatDateTamYil(donmaGun(g.donma.son, 1)) +
      ' · ' +
      donmaDersYaz(/** @type {number} */ (g.donma.ders)) +
      (g.donma.ogr ? ' · ' + L3('Öğrenci', 'Student Status', 'Учащийся') : '')
    );
  if (g.olay === 'coz' && g.otomatik)
    return L3(
      'Süresi doldu, kendiliğinden çözüldü',
      'Time was up, unfrozen automatically',
      'Срок истёк, разморожено автоматически'
    );
  if (g.olay === 'coz' && g.iptal)
    return L3('Planlı dondurma iptal edildi', 'Planned freeze cancelled', 'План заморозки отменён');
  return '';
}

/** @param {string} ogId @param {string} siId */
export function donmaCozMetni(ogId, siId) {
  // süreli dondurmada çözme onayına eklenir
  const g = donmaAktif(ogId, siId);
  if (!g) return '';
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === siId)),
    n = donmaDersSay(si, g.tarih, dersSiniri(si)),
    u = donmaKullanim(ogId, siId, g.tarih),
    top = u.ders - donmaDersSay(si, g.tarih, donmaBitisi(g)) + n;
  const kal = n && !u.ogr ? 0 : Math.max(0, u.hak - top);
  return (
    '\n' +
    L3(
      'Donan ders: ' + n + '. Çözünce kalan dondurma hakkı: ' + kal + ' ders.',
      'Frozen lessons: ' + n + '. Freeze allowance left after unfreezing: ' + kal + '.',
      'Заморожено уроков: ' + n + '. Останется права на заморозку: ' + kal + ' ур.'
    )
  );
}
