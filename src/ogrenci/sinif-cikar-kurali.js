// Sınıftan çıkarma kuralı, düğmesi ve onay metni
import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';

/** Ders hakkı olan öğrenci çıkarılamaz (yalnız taşınır): kalan ders sayısı, çıkarılabiliyorsa 0 (teknik adı: guard clause)
 * @param {string} ogId @param {string} siId */
export function sinifCikarEngel(ogId, siId) {
  const si = S.siniflar.find(s => s.id === siId),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  if (!k || k.tip !== 'paket') return 0;
  const h = hesaplaKayit(ogId, siId);
  return Math.max(0, (h && h.hak) || 0);
}
/** @param {number} n */
export function sinifCikarEngelMetni(n) {
  return L3(
    `${n} dersi var: çıkarılamaz. Taşıyın ya da dersleri bitince çıkarın.`,
    `${n} lesson${n > 1 ? 's' : ''} left: can’t be removed. Move instead, or remove once used.`,
    `Осталось уроков: ${n}. Убрать нельзя: переведите или дождитесь окончания.`
  );
}
/** @param {string} ogId @param {string} siId */
export function sinifCikarDugme(ogId, siId, eylem) {
  const kapali = sinifCikarEngel(ogId, siId) > 0;
  return `<button type="button" class="btn btn-danger btn-sm tek-satir-sigdir sinif-cikar-btn${kapali ? ' dondur-kapali' : ''}" data-fix="1" aria-disabled="${kapali}" style="width:100%;margin-top:4px;white-space:nowrap;" onclick="${eylem}">${L3('Sınıftan Çıkar', 'Remove From Class', 'Убрать из группы')}</button>`;
}
/** @param {string} ogId @param {string} siId */
export function sinifCikarUyariMetni(ogId, siId) {
  const og = S.ogrenciler.find(o => o.id === ogId),
    si = S.siniflar.find(s => s.id === siId);
  const ad = og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : '?',
    sn = si ? si.ad : '?',
    h = hesaplaKayit(ogId, siId),
    borc = h && /** @type {number} */ (h.borc) > 0 ? h.borc : 0;
  return (
    L3(
      `${ad}, "${sn}" sınıfından çıkarılacak. Eski ödemeleri ve eğitmen payı aynen kalır.`,
      `${ad} will be removed from "${sn}". Past payments and the instructor share stay as they are.`,
      `${ad}: удаление из группы «${sn}». Прошлые оплаты и доля преподавателя не изменятся.`
    ) +
    (borc
      ? ' ' +
        L3(
          `Ödemesi bekleyen ${borc} dersi var (−${borc}); çıkarınca bu sayı silinir ve bekleyenler listesinden düşer.`,
          `${borc} unpaid lesson${borc > 1 ? 's' : ''} (−${borc}) will be cleared and the student leaves the pending list.`,
          `Неоплаченных уроков: ${borc} (−${borc}); после удаления они исчезнут из списка ожидания оплаты.`
        )
      : '')
  );
}
