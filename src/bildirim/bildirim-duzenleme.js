import { S } from '../cekirdek/durum.js';
import { L3, LANG, t } from '../dil/ceviri.js';
import { TRANSLATIONS } from '../dil/sozluk.js';
import { farkSatiri } from '../ortak/fark-satiri.js';

/* Düzenleme kayıtları (Fatih 28 Aralık 17:17, Hannah: 17,5 ₺ → 17.500 ₺): grup/özel ders ödemesi, özel ders paketi, ders düşme */
const DUZENLE_OLAY = ['odeme_duzenlendi', 'ozel_odeme_duzenlendi', 'ozel_paket_duzenlendi', 'ders_dusuldu'];
/** @param {GecmisOlay} g */
export const duzenlemeMi = g => DUZENLE_OLAY.includes(g.olay);
/** @param {GecmisOlay} g */
export const duzenleAdi = g =>
  g.olay === 'ders_dusuldu'
    ? L3('Ders Düşüldü', 'Lessons Removed', 'Уроки списаны')
    : g.olay === 'ozel_paket_duzenlendi'
      ? L3('Paket Düzenlendi', 'Package Edited', 'Пакет изменён')
      : L3('Ödeme Düzenlendi', 'Payment Edited', 'Платёж изменён');
/* Kayıt, yazanın dilinde durur; ekranda bakanın dilinde gösterilir */
const DZ_SOZ = [
  ['Toplam saat', 'Total hours', 'Всего часов'],
  ['Yapılan saat', 'Hours used', 'Проведено часов'],
  ['Eğitmen', 'Instructor', 'Преподаватель'],
  ['Ders sayısı', 'Lesson count', 'Число уроков'],
  ['nakit', 'Cash', 'Наличные'],
  ['kart', 'Card', 'Карта'],
  ['havale', 'Bank transfer', 'Перевод'],
  ['Evet', 'Yes', 'Да'],
  ['Hayır', 'No', 'Нет'],
  ['Tek ders', 'Single lesson', 'Разовый урок'],
  ['Aylık paket', 'Monthly package', 'Месячный пакет']
];
/** @param {string} m */
function dzCevir(m) {
  m = String(m == null ? '—' : m);
  const s = DZ_SOZ.find(x => x.includes(m));
  if (LANG !== 'tr' && /^[−-]?\d+ ders$/.test(m)) return m.slice(0, -5);
  if (s)
    return m === 'nakit' || m === 'kart' || m === 'havale' ? L3(m[0].toUpperCase() + m.slice(1), s[1], s[2]) : L3(...s);
  const k = Object.keys(TRANSLATIONS.tr).find(
    k => k.startsWith('onay_a_') && ['tr', 'en', 'ru'].some(d => TRANSLATIONS[d][k] === m)
  );
  return k
    ? t(k)
    : m.replace(/Sınıf dönemi (\d+)/g, (_, n) => L3('Sınıf dönemi', 'Class period', 'Период группы') + ' ' + n);
}
/** @param {GecmisOlay} g */
export function duzenleDetay(g) {
  if (g.dusum)
    return [
      {
        ad: L3('Kalan ders', 'Lessons left', 'Осталось уроков'),
        eski: String(g.dusum.once),
        yeni: String(g.dusum.sonra)
      }
    ];
  return (Array.isArray(g.detay) ? g.detay : []).map(d => ({
    ad: dzCevir(d.ad),
    eski: dzCevir(d.eski),
    yeni: dzCevir(d.yeni)
  }));
}
/** @param {GecmisOlay} g */
export const duzenleTutari = g => {
  const d = duzenleDetay(g).find(d => /₺/.test(d.eski) && /₺/.test(d.yeni));
  return d ? d.yeni : '';
};
/** @param {{ ad: string, eski: string, yeni: string }} d */
export const duzenleSatir = d => farkSatiri(d.ad, d.eski, d.yeni);
/** @param {GecmisOlay} g */
export const duzenleNedeni = g => (g.dusum && g.dusum.neden) || '';
/* Eski 'ödeme eklendi' kartı da ödemenin sonradan düzenlendiğini göstersin: ödeme numarası → en son düzenleme */
export function bildirimDuzenHaritasi() {
  const m = new Map();
  (S.ogrenciGecmisi || []).forEach(g => {
    if (!g.odemeId || !['odeme_duzenlendi', 'ozel_odeme_duzenlendi'].includes(g.olay)) return;
    const e = m.get(g.odemeId),
      yeni = !e || (g.olusturma || 0) >= e.z;
    m.set(g.odemeId, {
      z: yeni ? g.olusturma || 0 : e.z,
      tutar: (yeni ? duzenleTutari(g) || (e && e.tutar) : e.tutar || duzenleTutari(g)) || ''
    });
  });
  return m;
}
