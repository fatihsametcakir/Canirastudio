// Eğitmen panelinde öğrenci adı, rozeti ve telefonu
import { egEsc } from '../ortak/metin.js';
import { t } from '../dil/ceviri.js';

/** @param {Ogrenci} o */
export function egCins(o) {
  return o.cinsiyet === 'k' ? 'eg-k' : o.cinsiyet === 'e' ? 'eg-e' : '';
}
/** @param {Ogrenci} o */
export function egAvatar(o) {
  return '';
} // Eğitmen panelinde öğrenci isminin solundaki yuvarlak baş harf rozeti kaldırıldı (yönetici paneliyle aynı)
export function egTelHtml(o) {
  const d = String(o.tel || '').replace(/\D/g, '');
  if (!d) return '';
  return `<div style="font-size:12px;margin-top:2px;display:flex;gap:10px;align-items:center;"><a href="tel:+${d}" style="color:var(--cyan);text-decoration:none;">📞 +${d}</a><a href="https://wa.me/${d}" target="_blank" rel="noopener" style="color:var(--green);text-decoration:none;">💬 WhatsApp</a></div>`;
}
/** @param {Ogrenci} o */
export const egAd = o => egEsc((o.ad || '') + ' ' + (o.soyad || '')).trim();
/** @param {Ogrenci} a @param {Ogrenci} b */
export const egAdSirala = (a, b) =>
  ((a.ad || '') + (a.soyad || '')).localeCompare((b.ad || '') + (b.soyad || ''), 'tr');
/** @param {YoklamaKisisi} kayit @param {Ogrenci} o */
export function egDurumRozet(o, kayit) {
  if (o.asistan) return '<span class="badge badge-purple">' + t('eg_asistan') + '</span>';
  if (kayit && kayit.dondu) return '<span class="badge badge-cyan">' + t('donduruldu_kucuk') + '</span>';
  const pasif = o.durum === 'pasif' || (kayit && !kayit.kayitli);
  return pasif
    ? '<span class="badge badge-gray">' + t('eg_pasif') + '</span>'
    : '<span class="badge badge-green">' + t('eg_aktif') + '</span>';
}
/** @param {YoklamaKisisi} kayit */
export function egPasifMi(o, kayit) {
  return o.durum === 'pasif' || (kayit && !kayit.kayitli);
}
