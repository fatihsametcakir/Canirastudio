import { L3 } from '../dil/ceviri.js';

/* İŞLEM KAYITLARI (append-only audit log): veritabanına giden her yazma TEK yerden (fsFetch) geçer. Burada yazmadan önceki hal okunur,
   eski → yeni farkı çıkarılır ve asıl yazmayla AYNI istekte (atomic commit) `islem_kayitlari`na eklenir: ya ikisi de yazılır ya hiçbiri.
   Kişisel bilgi (öğrenci adı, telefon, not) maskeli tutulur, ad ekranda öğrenci kaydından okunur: kayıt silinemediği için yıldızlama bozulmasın. */
export let IK = {
  konu: '',
  kayit: /** @type {any[]} */ ([]),
  son: null,
  bitti: false,
  ara: '',
  kisi: '',
  bas: '',
  bit: '',
  yuk: /** @type {string | boolean} */ (false),
  dokunus: 0,
  oto: 0,
  dur: 0,
  talep: '',
  is: '',
  isZ: 0,
  izin: false
};

/* Tarih aralığı: varsayılan son 7 gün, en fazla 1 yıl (bugün dahil) */
export const IK_GUN = 7,
  IK_EN_COK = 365,
  ikGunEkle = (/** @type {Tarih} */ g, /** @type {number} */ n) =>
    new Date(Date.parse(g + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10),
  ikBugun = () => new Date(Date.now() + 10800000).toISOString().slice(0, 10), // kayıt saati gerçektir: 'Test tarihi' buraya karışmaz
  ikSonGunler = (/** @type {number} */ n) => ({ bas: ikGunEkle(ikBugun(), 1 - n), bit: ikBugun() }),
  ikHazir = () => [
    [1, L3('Bugün', 'Today', 'Сегодня')],
    [7, L3('7 Gün', '7 Days', '7 дней')],
    [30, L3('30 Gün', '30 Days', '30 дней')],
    [365, L3('1 Yıl', '1 Year', '1 год')]
  ];
