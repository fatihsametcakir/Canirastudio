import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { L3, LC } from '../dil/ceviri.js';
import { sinifGunTarihte } from '../hesap/sinif-gunleri.js';
import { sinifAcikMi } from '../sinif/sinif-acilisi.js';

// O gün konmuş telafi dersi (yoksa null); normal ders de varsa (2. saat) `ek`
/** @param {Sinif} si @param {string} tarih */
export function gunTelafi(si, tarih) {
  const x = (si.telafiler || []).find(x => x && x.tarih === tarih);
  if (!x) return null;
  const normal =
    sinifGunTarihte(si, tarih) === new Date(tarih + 'T00:00:00').getDay() &&
    sinifAcikMi(si, tarih) &&
    !(si.iptalTarihleri || []).includes(tarih) &&
    !(S.tatiller || []).some(z => z.tarih === tarih);
  return { ek: normal, saat: x.saat || '' };
}
// O günün yoklaması ayrı alınan dersleri (sunucudaki gunOturumlari ile aynı): ilk dersin yoklama numarası sınıfın kendisi, aynı gün ikinci ders (telafi) `sınıf~saat`
/** @param {Sinif} si @param {string} tarih */
export function gunOturumlari(si, tarih) {
  const T = (si.telafiler || [])
    .filter(x => x && x.tarih === tarih)
    .sort((a, b) => String(a.saat || '').localeCompare(String(b.saat || '')));
  const L =
    !T.length || /** @type {any} */ (gunTelafi(si, tarih)).ek
      ? [{ id: si.id, si, saat: String(si.saat || ''), telafi: false }]
      : [];
  T.forEach(x =>
    L.push({
      id: L.length ? si.id + '~' + (x.saat || 'telafi') : si.id,
      si,
      saat: String(x.saat || si.saat || ''),
      telafi: true
    })
  );
  return L;
}
/** @param {string} id */
export const yokAnaId = id => String(id).split('~')[0];
/** @param {string} id */
export const yokAlan = id =>
  id === yokAnaId(id) ? { sinifId: id } : { sinifId: id, anaSinifId: yokAnaId(id), telafi: true };
export const telafiAd = () => L3('Telafi Dersi', 'Make-up Lesson', 'Отработка');
/** @param {string} yokId @param {Tarih} tarih */
export const yokOturum = (yokId, tarih) => {
  const si = S.siniflar.find(s => s.id === yokAnaId(yokId));
  return si
    ? gunOturumlari(si, tarih).find(o => o.id === yokId) || {
        id: yokId,
        si,
        saat: si.saat || '',
        telafi: yokId !== si.id
      }
    : null;
};
/** @param {string} yokId @param {Tarih} tarih */
export const yokBaslik = (yokId, tarih) => {
  const o = /** @type {any} */ (yokOturum(yokId, tarih));
  return (
    o.si.ad +
    ' — ' +
    new Date(tarih + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' }) +
    (o.telafi ? ' · ' + telafiAd() : '')
  );
};
// QR okutulunca hangi ders: başlamasına 15 dk kalan ya da başlamış SON ders; henüz yoksa ilki
/** @param {Sinif} si */
export function suAnkiOturum(si) {
  const L = gunOturumlari(si, bugunTarih()),
    n = simdikiZaman(),
    dk = n.getHours() * 60 + n.getMinutes();
  return (
    L.filter(o => {
      const m = /^(\d{1,2})[:.](\d{2})/.exec(o.saat);
      return !m || dk >= +m[1] * 60 + +m[2] - 15;
    }).pop() || L[0]
  );
}
/** @param {Sinif} si @param {string} tarih */
export function gunDersSaati(si, tarih) {
  const x = gunTelafi(si, tarih);
  return String((x && !x.ek && x.saat) || si.saat || '');
}
/** @param {{ id: string, saat: string, si: Sinif, telafi: boolean }} o */
export const telafiSatir = o => (o.telafi ? `<div class="yk-telafi">${telafiAd()}</div>` : '');
