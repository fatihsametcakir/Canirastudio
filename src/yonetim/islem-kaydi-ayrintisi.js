/* İşlem kaydı: pasife alma, aktife alma ve dondurmanın ders hakkı ayrıntısı */
import { ikHam, ikSi, ikTar, ikTl } from './islem-kaydi-alanlari.js';
import { ikOlayOz } from './islem-kaydi-yazma.js';
import { L3, LANG } from '../dil/ceviri.js';
import { ikGunEkle } from './islem-kaydi-durumu.js';

/** @param {string} k */
export const ikVar = (o, k) => o.a.find(x => x[0] === k);
/* Kayda eklenmiş ayrıntı; yoksa (eski kayıt ya da ayrı yazılan geçmiş) aynı andaki öğrenci geçmişi satırından okunur */
/** @param {string} ogId @param {string[]} olay */
export function ikAyr(o, ogId, olay) {
  const x = (o.d || []).find(y => y[0] === ogId && olay.includes(y[1].olay));
  if (x) return x[1];
  const g = ikHam('ogrenciGecmisi').find(
    (/** @type {GecmisOlay} */ y) =>
      y.ogrenciId === ogId &&
      olay.includes(y.olay) &&
      (o.c === 'ogrenciler' || y.sinifId === o.id) &&
      Math.abs((y.olusturma || 0) - (o.z || 0)) < 15000
  );
  return g ? ikOlayOz(g) : null;
}
/** @param {number} n */
const ikDersYaz = n =>
  LANG === 'en' ? n + ' Lesson' + (Math.abs(n) === 1 ? '' : 's') : LANG === 'ru' ? n + ' ур.' : n + ' Ders';
/** @param {any[]} l */
const ikHakYaz = l => l.map(([si, v]) => (v > 0 ? '+' : '−') + Math.abs(v) + ' · ' + ikSi(si));
/* Aktife alma başlığı ve satırları: mevcut dersiyle mi, dersi sıfırlanarak mı, 0 dersle mi */
/** @param {{ gun: Tarih[], hak: ((number | string)[])[], iade: number, olay: string, once: ((number | string)[])[] } | null} d */
export function ikAktifBas(d) {
  if (!d || !d.hak) return L3('Aktife Alındı', 'Made Active', 'Активирован');
  if (d.hak.length)
    return L3('Mevcut Dersiyle Aktife Alındı', 'Made Active, Lessons Kept', 'Активирован, уроки сохранены');
  if ((d.once || []).length && !(d.iade > 0))
    return L3('Dersi Sıfırlanarak Aktife Alındı', 'Made Active, Lessons Reset', 'Активирован, уроки обнулены');
  return L3('0 Dersle Aktife Alındı', 'Made Active With 0 Lessons', 'Активирован с 0 уроков');
}
/** @param {{ gun: Tarih[], hak: ((number | string)[])[], iade: number, olay: string, once: ((number | string)[])[] } | null} d */
export function ikAktifSat(d) {
  if (!d || !d.hak) return [];
  const once = d.once || [],
    ayni = JSON.stringify(once) === JSON.stringify(d.hak),
    ders = L3('Ders hakkı', 'Lessons', 'Уроки'),
    bir = d.gun && d.gun[0] === d.gun[1];
  return [
    ...(d.once && !ayni
      ? (once.length ? ikHakYaz(once) : ['0']).map((/** @type {string} */ x) => [
          L3('Pasife alınırken', 'When made inactive', 'При отключении'),
          '',
          x
        ])
      : []),
    ...(d.hak.length ? ikHakYaz(d.hak) : ['0']).map((/** @type {string} */ x) => [ders, '', x]),
    ...(d.gun
      ? [
          [
            L3('Pasife alındığı gün', 'Made inactive on', 'Отключён'),
            '',
            bir ? L3('Aynı gün', 'Same day', 'В тот же день') : ikTar(d.gun[0])
          ]
        ]
      : []),
    ...(d.iade > 0 ? [[L3('Yapılan iade', 'Refund made', 'Возврат'), '', ikTl(d.iade)]] : [])
  ];
}
export function ikPasifSat(d) {
  const l = d.hak || [];
  return [
    ...l.map(([si, v]) => [
      L3('Kalan ders', 'Lessons left', 'Осталось уроков'),
      '',
      (v > 0 ? '+' : '−') + Math.abs(v) + ' · ' + ikSi(si)
    ]),
    [
      L3('İade', 'Refund', 'Возврат'),
      '',
      d.iade > 0
        ? ikTl(d.iade)
        : l.some((/** @type {number} */ x) => x[1] > 0)
          ? L3('Yapılmadı', 'None', 'Не сделан')
          : L3('Yok (kalan dersi yoktu)', 'None (no lessons left)', 'Нет (уроков не осталось)')
    ],
    ...(d.hakedis > 0 && !(d.iade > 0)
      ? [[L3('Hak edişe yazılan', 'Credited to instructor', 'Засчитано педагогу'), '', ikTl(d.hakedis)]]
      : [])
  ];
}
/* Süre: açılacağı güne kadar geçen tam hafta (tatil haftaları dahil) ve donan ders sayısı */
/** @param {{ iptal?: boolean, olay: string, oto?: boolean, acik?: boolean, bas?: Tarih, ders?: number, ogr?: boolean, son?: Tarih } | null} d @param {string} bas @param {string} son */
export function ikDonmaSat(bas, son, d) {
  if (!bas || !son) return [];
  const ac = ikGunEkle(son, 1),
    h = Math.max(1, Math.floor((Date.parse(ac) - Date.parse(bas)) / 604800000)),
    hf = LANG === 'en' ? h + ' Week' + (h === 1 ? '' : 's') : LANG === 'ru' ? h + ' нед.' : h + ' Hafta';
  return [
    [L3('Süre', 'Duration', 'Срок'), '', hf + (d && d.ders ? ' · ' + ikDersYaz(d.ders) : '')],
    [L3('Başlangıç', 'From', 'С'), '', ikTar(bas)],
    [
      L3('Açılacağı gün', 'Reopens on', 'Откроется'),
      '',
      ikTar(ac) + (d && d.acik ? ' ' + L3('(bitiş seçilmedi)', '(no end date chosen)', '(без даты окончания)') : '')
    ],
    ...(d && d.ogr != null
      ? [
          [
            L3('Üye türü', 'Member type', 'Тип участника'),
            '',
            d.ogr ? L3('Öğrenci', 'Student', 'Учащийся') : L3('Standart Üye', 'Standard', 'Обычный')
          ]
        ]
      : [])
  ];
}
