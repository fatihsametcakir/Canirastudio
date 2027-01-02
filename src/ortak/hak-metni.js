import { L3, LANG } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { S } from '../cekirdek/durum.js';

// Toplam ders hakkının kaç tanesinin elle eklendiğini gösteren kısa etiket: " (+2 manuel)"
// '3 paket + 12 manuel = toplam 15' (manuel hak yoksa boş)
// Hak 0 ama paket bittikten sonra ders günleri geçmişse −N (gecikme) göster; aksi halde hakkı olduğu gibi yaz
/** @param {number} gh */
export function hakGoster(h, gh) {
  return gh <= 0 && h && h.borc > 0 ? '−' + h.borc : gh;
}
/** @param {boolean} [uzun] @param {HakSonucu | null} h */
export function manuelHakEtiketi(h, uzun) {
  const m = h && h.manuel;
  if (!m) return '';
  // Manuel hak varsa: kaç ders ödemeli paketten, kaç ders manuel, toplam kaç ders — açıkça yazılır
  if (m > 0 && h.hak != null) {
    const paket = Math.max(0, h.hak - m);
    const w = { en: ['package', 'manual', 'total'], ru: ['пакет', 'вручную', 'всего'] }[LANG] || [
      'paket',
      'manuel',
      'toplam'
    ];
    return ` (${paket} ${w[0]} + ${m} ${w[1]} = ${w[2]} ${h.hak})`;
  }
  const sayi = (m > 0 ? '+' : '−') + Math.abs(m);
  return uzun ? ` (${sayi} manuel hak dahil)` : ` (${sayi} manuel)`;
}

/** @param {string} ogId @param {string} siId */
export function ogDetayHak(ogId, siId) {
  var h = hesaplaKayit(ogId, siId);
  if (!h) return '';
  var _si = S.siniflar.find(function (x) {
      return x.id === siId;
    }),
    _k =
      _si &&
      (_si.kayitlar || []).find(function (x) {
        return x.ogrenciId === ogId;
      });
  if (_k && _k.tip !== 'paket')
    return L3(
      'Tek ders',
      'Drop-in',
      'Разовое занятие'
    ); /* tek ders kaydında paket hakkı yok; eski k.hak değeri '4 ders kaldı' diye görünüyordu */
  var n = h.hak || 0;
  if (n <= 0 && /** @type {number} */ (h.borc) > 0)
    return L3('Ödeme bekliyor (−' + h.borc + ')', 'Payment due (−' + h.borc + ')', 'Ждёт оплаты (−' + h.borc + ')');
  return L3(n + ' ders kaldı', n + ' lesson' + (n === 1 ? '' : 's') + ' left', 'Осталось занятий: ' + n);
}
