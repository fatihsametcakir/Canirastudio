// Özel dersin durumu: geçti mi, kilitli mi, iptali onay bekliyor mu
import { ONAY_LISTE } from '../onay/onay-talebi.js';
import { formatDate } from '../cekirdek/tarih.js';
import { fmtSaat } from '../ortak/metin.js';
import { t } from '../dil/ceviri.js';
import { simdikiZaman } from '../cekirdek/saat.js';

// Saati geçmiş ders: silinmez, HER ZAMAN başka yöneticinin onayıyla iptal edilir (Onay Ayarları'ndan bağımsız)
/** @param {OzelSeans | undefined} s */
export const ozelDersKilitliMi = s => !!s && (!!s.dusuldu || otSeansGecmisMi(s));
/** @param {string} id */
export const ozelDersBekliyorMu = id =>
  ONAY_LISTE.some(x => x.durum === 'bekliyor' && x.anahtar === 'ozel_ders_iptal:' + id);
/** @param {OzelSeans} s */
export const dersOzet = s =>
  (s.tarih ? formatDate(s.tarih) : '—') + (s.saat ? ' ' + s.saat : '') + ' · ' + fmtSaat(s.sure || 1) + ' ' + t('saat');

/** @param {OzelSeans | undefined} s */
export function otSeansGecmisMi(s) {
  if (!s || !s.tarih) return false;
  const dt = new Date(s.tarih + 'T' + ozelSaatDuzelt(s.saat || '00:00') + ':00');
  return !isNaN(dt.getTime()) && dt.getTime() <= simdikiZaman().getTime();
}

// '9:00' gibi tek haneli saatleri '09:00' yapar (ISO tarih ayrıştırması tek haneli saati geçersiz sayabiliyor)
/** @param {string} sa */
export function ozelSaatDuzelt(sa) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(sa || ''));
  return m ? m[1].padStart(2, '0') + ':' + m[2] : String(sa || '');
}
