import { LANG } from '../dil/ceviri.js';

// Toplam ders hakkının kaç tanesinin elle eklendiğini gösteren kısa etiket: " (+2 manuel)"
// '3 paket + 12 manuel = toplam 15' (manuel hak yoksa boş)
// Hak 0 ama paket bittikten sonra ders günleri geçmişse −N (gecikme) göster; aksi halde hakkı olduğu gibi yaz
export function hakGoster(h, gh) {
  return gh <= 0 && h && h.borc > 0 ? '−' + h.borc : gh;
}
function manuelHakDokum(h) {
  const m = h && h.manuel;
  if (!(m > 0) || h.hak == null) return '';
  const w = { en: ['package', 'manual', 'total'], ru: ['пакет', 'вручную', 'всего'] }[LANG] || [
    'paket',
    'manuel',
    'toplam'
  ];
  return Math.max(0, h.hak - m) + ' ' + w[0] + ' + ' + m + ' ' + w[1] + ' = ' + w[2] + ' ' + h.hak;
}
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
