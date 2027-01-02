import { ekraniCiz } from '../cekirdek/cizim.js';
import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { dansAdCevir, dansListe, dansTuruId } from '../sinif/dans-turleri.js';

/* Öğrenciler: dans türü süzgeci (99xzg) */

/** @param {string} s */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}
/* Kayıtlı öğrencisi olan açık sınıfların dans türleri */
function turler() {
  var kul = {};
  S.siniflar.forEach(function (x) {
    if ((x.durum || 'aktif') === 'pasif') return;
    if (!(x.kayitlar || []).length) return;
    kul[dansTuruId(x)] = 1;
  });
  return kul;
}
function ogDansGoster() {
  return Object.keys(turler()).length > 1;
}
/** @param {string} v */
export function setOgDans(v) {
  ata_OG_DANS(v);
  ekraniCiz('ogrenciler');
}
export function ogDansKutu() {
  var kutu = document.getElementById('og-dans-kutu'),
    ds = document.getElementById('og-dans-sel');
  if (!kutu || !ds) return;
  var goster = ogDansGoster();
  if (!goster) ata_OG_DANS('hepsi');
  var kul = turler();
  if (OG_DANS !== 'hepsi' && !kul[OG_DANS]) ata_OG_DANS('hepsi');
  var html =
    '<option value="hepsi">' +
    esc(L3('Tüm dans türleri', 'All dance types', 'Все типы танца')) +
    '</option>' +
    dansListe()
      .filter(function (/** @type {{ ad: string, id: string }} */ d) {
        return kul[d.id];
      })
      .map(function (/** @type {{ ad: string, id: string }} */ d) {
        return '<option value="' + esc(d.id) + '">' + esc(dansAdCevir(d.ad)) + '</option>';
      })
      .join('');
  if (ds.__html !== html) {
    ds.innerHTML = html;
    ds.__html = html;
  }
  if (ds.value !== OG_DANS) ds.value = OG_DANS;
  var act = OG_DANS !== 'hepsi';
  if (ds.classList.contains('og-durum-act') !== act) ds.classList.toggle('og-durum-act', act);
  var d = goster ? 'block' : 'none';
  if (kutu.style.display !== d) kutu.style.display = d;
}

export let OG_DANS = 'hepsi';
// Başka modüllerden değiştirilebilen değerler
/** @param {string} v */
export function ata_OG_DANS(v) {
  return (OG_DANS = v);
}
