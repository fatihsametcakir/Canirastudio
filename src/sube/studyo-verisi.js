// Stüdyo listeleri, adları ve seçenekleri
import { SUBE } from './sube-verisi.js';
import { db } from '../cekirdek/veritabani.js';
import { renderAll } from '../cekirdek/cizim.js';
import { L3 } from '../dil/ceviri.js';

/* ── STÜDYOLAR ── her şubenin kendi stüdyo listesi (ayarlar/subeler içinde). Kayıt yoksa eski düzen: Stüdyo 1-2-3. */
export const STUDYO_VARSAYILAN = [
  { id: 1, ad: 'Stüdyo 1' },
  { id: 2, ad: 'Stüdyo 2' },
  { id: 3, ad: 'Stüdyo 3' }
];
export function studyoSube() {
  return SUBE.liste.find(b => b.id === SUBE.aktif) || SUBE.liste[0] || null;
}
/* Özel ders stüdyoları: şubeden bağımsız, ortak liste (ayarlar/ozelStudyolar). Kayıt yoksa eski Stüdyo 1-2-3 (eski seans kayıtları bozulmasın). */
let OZEL_STUDYO = null;
export function studyoListe() {
  return OZEL_STUDYO && OZEL_STUDYO.length ? OZEL_STUDYO : STUDYO_VARSAYILAN;
}
export async function ozelStudyoYukle() {
  try {
    const d = await db.collection('ayarlar').doc('ozelStudyolar').get();
    OZEL_STUDYO = d.exists && Array.isArray(d.data().liste) ? d.data().liste.filter(x => x && x.ad) : null;
    try {
      renderAll();
    } catch (e) {}
  } catch (e) {
    console.warn('Özel ders stüdyoları yüklenemedi', e);
  }
}
/** @param {SayiYaziOlabilir} id */
export function studyoAd(id) {
  if (subeStudyoMu(id)) {
    const y = subeStudyoBul(id);
    return y ? y.ad : 'Stüdyo ' + String(id).slice(1);
  }
  const x = studyoListe().find((/** @type {{ ad: string, id: number }} */ y) => String(y.id) === String(id));
  return x ? x.ad : 'Stüdyo ' + id;
}
const STUDYO_RENKLER = ['#34d399', '#facc15', '#22d3ee', '#f87171', '#a3e635', '#2dd4bf', '#e879f9', '#fde68a']; // takvimdeki cinsiyet/asistan/eğitmen renkleriyle (pembe, mavi, turuncu, mor) karışmasın
/** @param {number | string} id */
export function studyoRenk(id) {
  let i;
  if (subeStudyoMu(id)) {
    i = studyoListe().length + subeStudyolari().findIndex(y => String(y.id) === String(id).slice(1));
  } else i = studyoListe().findIndex((/** @type {{ ad: string, id: number }} */ y) => String(y.id) === String(id));
  return STUDYO_RENKLER[(i < 0 ? 0 : i) % STUDYO_RENKLER.length];
}
/** @param {number | string} id */
export function studyoKisa(id) {
  const ad = studyoAd(id);
  const m = /^Stüdyo\s*(\d+)$/i.exec(ad);
  if (subeStudyoMu(id)) return m ? 'B' + m[1] : ad.replace(/\s+/g, '').slice(0, 3);
  return m ? 'S' + m[1] : ad.replace(/\s+/g, '').slice(0, 3);
}
/* Şube stüdyoları (Yönetim → Stüdyolar): seansa 'b<id>' olarak yazılır, özel ders stüdyosu sayı kalır */
export function subeStudyolari() {
  const b = studyoSube();
  return b && Array.isArray(b.studyolar) && b.studyolar.length ? b.studyolar : [{ id: 1, ad: 'Stüdyo 1' }];
}
export function subeStudyolariAktif() {
  return subeStudyolari().filter(x => !x.pasif);
}
/** @param {number | string} id */
function subeStudyoMu(id) {
  return /^b\d+$/.test(String(id));
}
/** @param {number | string} id */
function subeStudyoBul(id) {
  const n = String(id).slice(1);
  return subeStudyolari().find(y => String(y.id) === n) || null;
}
export function studyoTumListe() {
  return studyoListe().concat(subeStudyolari().map(x => ({ id: 'b' + x.id, ad: x.ad })));
}
/** @param {string} [ilkHepsi] */
export function studyoSecenekleri(ilkHepsi) {
  /** @param {string} s */
  const esc = s => String(s).replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const b = studyoSube();
  return (
    (ilkHepsi || '') +
    '<optgroup label="' +
    esc(L3('Özel Ders Stüdyoları', 'Private Lesson Studios', 'Студии частных уроков')) +
    '">' +
    studyoListe()
      .map((/** @type {{ ad: string, id: number }} */ x) => '<option value="' + x.id + '">' + esc(x.ad) + '</option>')
      .join('') +
    '</optgroup>' +
    '<optgroup label="' +
    esc((b && b.ad ? b.ad + ' ' : '') + L3('Stüdyoları', 'Studios', 'Студии')) +
    '">' +
    subeStudyolariAktif()
      .map((/** @type {{ ad: string, id: number }} */ x) => '<option value="b' + x.id + '">' + esc(x.ad) + '</option>')
      .join('') +
    '</optgroup>'
  );
}
export function dpStudyoDeger() {
  const v = document.getElementById('dp-studyo').value;
  return subeStudyoMu(v) ? v : parseInt(v);
}

// Başka modüllerden değiştirilebilen değerler
/** @param {typeof OZEL_STUDYO} v */
export function ata_OZEL_STUDYO(v) {
  return (OZEL_STUDYO = v);
}
/** @param {Function} v */
export function ata_ozelStudyoYukle(v) {
  return (ozelStudyoYukle = v);
}
