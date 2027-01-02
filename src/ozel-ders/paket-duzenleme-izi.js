import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { L3, t } from '../dil/ceviri.js';
import { onayTL } from '../onay/onay-talebi.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';

/* Özel ders paketinde değişen alanlar (eski → yeni); yalnız `yeni`de bulunan alanlara bakar */
export function ozelPaketFarklar(eski, yeni) {
  const r = [],
    sa = (/** @type {number} */ n) => String(Math.round((Number(n) || 0) * 10) / 10).replace('.', ','),
    ekle = (
      /** @type {string} */ k,
      /** @type {string} */ ad,
      /** @type {Function} */ f,
      /** @type {Function} */ esit
    ) => {
      if (k in yeni && !esit(eski[k], yeni[k])) r.push({ ad, eski: f(eski[k]), yeni: f(yeni[k]) });
    };
  const sayi = (/** @type {number} */ a, /** @type {number} */ b) => (Number(a) || 0) === (Number(b) || 0),
    yazi = (/** @type {string | undefined} */ a, /** @type {string} */ b) => String(a || '') === String(b || ''),
    eg = (/** @type {string[]} */ v) =>
      (v || [])
        .map(i => {
          const e = S.egitmenler.find(x => x.id === i);
          return e ? e.ad : '?';
        })
        .join(', ') || '—';
  ekle('tutar', t('onay_a_tutar'), onayTL, sayi);
  ekle('toplamSaat', L3('Toplam saat', 'Total hours', 'Всего часов'), sa, sayi);
  ekle('yapilanSaat', L3('Yapılan saat', 'Hours used', 'Проведено часов'), sa, sayi);
  ekle(
    'egitmenIds',
    L3('Eğitmen', 'Instructor', 'Преподаватель'),
    eg,
    (/** @type {string[]} */ a, /** @type {string[]} */ b) =>
      JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort())
  );
  ekle('tarih', t('onay_a_tarih'), (/** @type {string} */ v) => (v ? formatDate(v) : '—'), yazi);
  ekle(
    'yontem',
    t('onay_a_yontem'),
    (/** @type {unknown} */ v) => v || '—',
    (/** @type {unknown} */ a, /** @type {unknown} */ b) => String(a || 'nakit') === String(b || 'nakit')
  );
  ekle('not', t('onay_a_not'), (/** @type {string} */ v) => v || '—', yazi);
  return r;
}
/** @param {OzelPaket | undefined} p @param {{ ad: string, eski: string, yeni: string }[]} farklar */
export async function ozelPaketDuzenIzi(p, farklar) {
  if (p && p.ogrenciId && farklar.length)
    await ogrenciOlayEkle(p.ogrenciId, null, null, 'ozel_paket_duzenlendi', null, null, {
      paketId: p.id,
      detay: farklar
    });
}
