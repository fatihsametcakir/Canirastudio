// Öğrenci geçmişine olay yazma
import { bugunTarih } from '../cekirdek/tarih.js';
import { AUTH } from '../cekirdek/oturum.js';
import { db } from '../cekirdek/veritabani.js';
import { L3 } from '../dil/ceviri.js';
import { S } from '../cekirdek/durum.js';
import { alanYaz, kayitEkle, kayitYenile } from '../cekirdek/havuz.js';

// Kayıt geçmişi günlüğü — dondurma/çözme/çıkış olaylarını tarihiyle birlikte kaydeder.
// Mevcut "kayitlar" yapısına dokunmaz, ayrı ve ek bir alan olarak tutulur.
// Öğrenci geçmişi günlüğü — dondurma/çözme/çıkış/giriş/pasif/aktif gibi tüm olayları tek merkezi koleksiyonda tutar
/** @param {string | null} ogrenciId @param {string | null} sinifId @param {string | null} sinifAdi @param {string} olay @param {string | null | undefined} eskiDeger @param {string | null | undefined} yeniDeger @param {unknown} ek */
export function ogrenciOlayKaydi(ogrenciId, sinifId, sinifAdi, olay, eskiDeger, yeniDeger, ek) {
  return {
    ogrenciId,
    sinifId: sinifId || null,
    sinifAdi: sinifAdi || null,
    olay,
    eskiDeger: eskiDeger ?? null,
    yeniDeger: yeniDeger ?? null,
    tarih: bugunTarih(),
    olusturma: Date.now(),
    kullanici: (typeof AUTH !== 'undefined' && AUTH && AUTH.email) || null,
    ...(ek || {})
  };
}
// Öğrenci durumu + geçmiş olayları (+ iade) tek seferde; yazılamazsa ekrandaki veri de değişmez
/** @param {string} id @param {any} [odemeler] @param {{ durum: Durum, pasifTarih?: number }} alan @param {any[]} olaylar */
export async function durumTekKayit(id, alan, olaylar, odemeler) {
  const ops = [
    { col: 'ogrenciler', id, update: alan },
    ...(odemeler || []).map((/** @type {{ iade: Iade, id: string }} */ x) => ({
      col: 'odemeler',
      id: x.id,
      update: { iade: x.iade }
    })),
    ...olaylar.map((/** @type {any[]} */ o) => ({ col: 'ogrenciGecmisi', add: o }))
  ];
  let ids;
  try {
    ids = await db.atomik(ops);
  } catch (e) {
    throw new Error(
      L3(
        'Kaydedilemedi, hiçbir şey değişmedi. İnternetinizi kontrol edip tekrar deneyin.',
        'Could not be saved, nothing was changed. Check your connection and try again.',
        'Не удалось сохранить, ничего не изменено. Проверьте интернет и попробуйте снова.'
      ) +
        ' (' +
        (e.message || e) +
        ')'
    );
  }
  const bas = ops.length - olaylar.length;
  olaylar.forEach((/** @type {any[]} */ o, /** @type {number} */ i) => {
    if (!S.ogrenciGecmisi.some(g => g.id === ids[bas + i])) kayitEkle('ogrenciGecmisi', { ...o, id: ids[bas + i] });
  });
  (odemeler || []).forEach((/** @type {{ iade: Iade, id: string }} */ x) => {
    kayitYenile('odemeler', x.id, { iade: x.iade });
  });
  const o = S.ogrenciler.find(z => z.id === id);
  if (o) alanYaz(o, alan);
}
/** @param {string | null} ogrenciId @param {string | null} sinifId @param {string | null} sinifAdi @param {string} olay @param {string | null} [eskiDeger] @param {string | null} [yeniDeger] @param {any} [ek] */
export async function ogrenciOlayEkle(ogrenciId, sinifId, sinifAdi, olay, eskiDeger, yeniDeger, ek) {
  try {
    const yeniKayit = ogrenciOlayKaydi(ogrenciId, sinifId, sinifAdi, olay, eskiDeger, yeniDeger, ek);
    const result = await db.collection('ogrenciGecmisi').add(yeniKayit);
    kayitEkle('ogrenciGecmisi', { ...yeniKayit, id: result.id });
    return true;
  } catch (e) {
    /* günlük tutulamazsa ana işlemi engellemez */ return false;
  }
}
