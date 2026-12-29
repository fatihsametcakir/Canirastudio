import { S, S_RAW } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih } from '../cekirdek/tarih.js';
import { donmaGun } from './dondurma-kurallari.js';
import { sinifGunTarihte } from './sinif-gunleri.js';

/** @param {Date} t */
export function bugunTarihDe(t) {
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
}
// ── DERS SAATİ ── o günün dersi, sınıfın ders saati gelince yapılmış sayılır
/** @param {string | undefined} s */
function dersDk(s) {
  const m = /^(\d{1,2})[:.](\d{2})/.exec(String(s || '').trim());
  return m ? +m[1] * 60 + +m[2] : null;
}
/** @param {string | undefined} saat @returns {boolean} */
export function saatGeldiMi(saat) {
  const d = dersDk(saat),
    n = simdikiZaman();
  return d != null && n.getHours() * 60 + n.getMinutes() >= d;
}
/** @param {Sinif} si @returns {Tarih} */
export function dersSiniri(si) {
  // henüz yapılmamış derslerin başladığı gün: bugün; bugünkü dersin saati geldiyse yarın
  const b = bugunTarih();
  return si && saatGeldiMi(si.saat) && sinifGunTarihte(si, b) === new Date(b + 'T00:00:00').getDay()
    ? donmaGun(b, 1)
    : b;
}
/** @param {string} ogId */
export function dersYapilanlar(ogId) {
  // öğrencinin bugün dersi yapılmış sınıfları (pasif/aktif olayına yazılır)
  const b = bugunTarih(),
    l = /** @type {Record<string, number>} */ ({});
  [...S.siniflar, ...((typeof S_RAW !== 'undefined' && S_RAW && S_RAW.siniflar) || [])].forEach(si => {
    if ((si.kayitlar || []).some(k => k.ogrenciId === ogId) && dersSiniri(si) > b) l[si.id] = 1;
  });
  return Object.keys(l);
}
/** @param {GecmisOlay} g @returns {Tarih} */
export function cozGun(g) {
  return g.dersYapildi ? donmaGun(g.tarih, 1) : g.tarih;
} // pasife alma dersten sonraysa o günün dersi yapılmıştır
/** @param {Odeme} od @returns {Tarih} */
export function odBasGun(od) {
  return od.dersBas && od.dersBas > od.tarih ? od.dersBas : od.tarih;
}
