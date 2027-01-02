import { adet, ham } from './silme-kilidi-metin.js';
import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { yokAnaId } from '../takvim/ders-oturumlari.js';
import { GIDER_AYARLARI } from '../parametre/gider-verisi.js';

/* ═══ NEDEN SİLİNEMEZ? Boş dizi = hiç kullanılmamış, silinebilir ═══ */
/** @param {string | null} tur @param {string} id */
export function kullanimNedenleri(tur, id) {
  const r = [],
    say = (/** @type {number} */ n, /** @type {string} */ a) => {
      if (n) r.push(adet(n, a));
    },
    iptal = (/** @type {Function} */ f) => (S.ogrenciGecmisi || []).filter(g => g.iptal && f(g)).length;
  const YOK = L3('yoklama', 'attendance', 'посещений'),
    ODE = L3('ödeme', 'payments', 'платежей'),
    PAK = L3('özel ders paketi', 'private packages', 'пакетов'),
    OZD = L3('özel ders', 'private lessons', 'частных уроков'),
    IP = L3('iptal kaydı', 'cancelled records', 'отменённых записей');
  if (tur === 'ogrenci') {
    const o = ham('ogrenciler').find((/** @type {Ogrenci} */ x) => x.id === id) || {};
    say(ham('odemeler').filter((/** @type {Odeme} */ x) => x.ogrenciId === id).length, ODE);
    say(ham('ozelPaketler').filter((/** @type {OzelPaket} */ x) => x.ogrenciId === id).length, PAK);
    say(ham('ozelSeanslar').filter((/** @type {OzelSeans} */ x) => x.ogrenciId === id).length, OZD);
    say(
      ham('yoklamalar').filter(
        (
          /** @type {{ id: string, kaydeden: string, kaydedenId: string, ogrenciId: string, sinifId: string, tarih: Tarih }} */ x
        ) => x.ogrenciId === id
      ).length,
      YOK
    );
    say(
      iptal((/** @type {GecmisOlay} */ g) => g.ogrenciId === id),
      IP
    );
    if (o.kayitBasvuruId) r.push(L3('kayıt formu', 'registration form', 'анкета'));
  } else if (tur === 'sinif') {
    say(ham('odemeler').filter((/** @type {Odeme} */ x) => x.sinifId === id).length, ODE);
    say(
      ham('yoklamalar').filter(
        (
          /** @type {{ id: string, kaydeden: string, kaydedenId: string, ogrenciId: string, sinifId: string, tarih: Tarih }} */ x
        ) => yokAnaId(x.sinifId) === id
      ).length,
      YOK
    );
    say(
      iptal(g => g.sinifId === id),
      IP
    );
  } else if (tur === 'egitmen') {
    say(
      ham('siniflar').filter((/** @type {Sinif} */ x) => x.egitmenId === id || x.egitmen2Id === id).length,
      L3('sınıf', 'classes', 'групп')
    );
    say(ham('ozelPaketler').filter((/** @type {OzelPaket} */ x) => (x.egitmenIds || []).includes(id)).length, PAK);
    say(
      ham('ozelSeanslar').filter((/** @type {OzelSeans} */ x) => x.egitmenId === id || x.ogrenciId === 'eg:' + id)
        .length,
      OZD
    );
    say(
      ham('yoklamalar').filter(
        (
          /** @type {{ id: string, kaydeden: string, kaydedenId: string, ogrenciId: string, sinifId: string, tarih: Tarih }} */ x
        ) => x.kaydedenId === id
      ).length,
      YOK
    );
    say(
      Object.keys((GIDER_AYARLARI && GIDER_AYARLARI.egOdemeler) || {}).filter(k => k.split('|')[2] === id).length,
      L3('hak ediş ödemesi', 'paid fees', 'выплат')
    );
    say(
      iptal(
        (/** @type {GecmisOlay} */ g) =>
          g.iptal.veri && (g.iptal.veri.egitmenId === id || (g.iptal.veri.egitmenIds || []).includes(id))
      ),
      IP
    );
  } else if (tur === 'asistan')
    say(
      ham('yoklamalar').filter(
        (
          /** @type {{ id: string, kaydeden: string, kaydedenId: string, ogrenciId: string, sinifId: string, tarih: Tarih }} */ x
        ) => x.kaydedenId === id
      ).length,
      YOK
    );
  return r;
}
/** @param {string[]} l */
export const kilitMetni = l => '🔒 ' + l.join(', ');
