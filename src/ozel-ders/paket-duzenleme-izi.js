import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { L3, t } from '../dil/ceviri.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { onayTL } from '../onay/onay-talebi.js';

/* Özel ders paketinde değişen alanlar (eski → yeni); yalnız `yeni`de bulunan alanlara bakar */
export function ozelPaketFarklar(eski, yeni) {
  const r = [],
    sa = n => String(Math.round((Number(n) || 0) * 10) / 10).replace('.', ','),
    ekle = (k, ad, f, esit) => {
      if (k in yeni && !esit(eski[k], yeni[k])) r.push({ ad, eski: f(eski[k]), yeni: f(yeni[k]) });
    };
  const sayi = (a, b) => (Number(a) || 0) === (Number(b) || 0),
    yazi = (a, b) => String(a || '') === String(b || ''),
    eg = v =>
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
    (a, b) => JSON.stringify([...(a || [])].sort()) === JSON.stringify([...(b || [])].sort())
  );
  ekle('tarih', t('onay_a_tarih'), v => (v ? formatDate(v) : '—'), yazi);
  ekle(
    'yontem',
    t('onay_a_yontem'),
    v => v || '—',
    (a, b) => String(a || 'nakit') === String(b || 'nakit')
  );
  ekle('not', t('onay_a_not'), v => v || '—', yazi);
  return r;
}
/** @param {OzelPaket | undefined} p */
export async function ozelPaketDuzenIzi(p, farklar) {
  if (p && p.ogrenciId && farklar.length)
    await ogrenciOlayEkle(p.ogrenciId, null, null, 'ozel_paket_duzenlendi', null, null, {
      paketId: p.id,
      detay: farklar
    });
}
