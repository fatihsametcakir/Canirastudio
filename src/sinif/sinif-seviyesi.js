import { ekraniCiz } from '../cekirdek/cizim.js';
import { S } from '../cekirdek/durum.js';
import { L3 } from '../dil/ceviri.js';
import { sinifAcilisBilgisi } from './sinif-acilisi.js';

export function seviyeListe() {
  return [
    ['baslangic', L3('Başlangıç', 'Beginner', 'Начальный')],
    ['baslangic_orta', L3('Başlangıç Orta', 'Lower Intermediate', 'Базовый')],
    ['orta', L3('Orta', 'Intermediate', 'Средний')],
    ['orta_ileri', L3('Orta İleri', 'Upper Intermediate', 'Средний+')],
    ['ileri', L3('İleri', 'Advanced', 'Высокий')]
  ];
}
export const SEVIYE_TR = {
  baslangic: 'Başlangıç',
  baslangic_orta: 'Başlangıç Orta',
  orta: 'Orta',
  orta_ileri: 'Orta İleri',
  ileri: 'İleri'
};
/** @param {string | undefined} v */
export function seviyeAd(v) {
  const x = seviyeListe().find(a => a[0] === v);
  return x ? x[1] : '';
}
/** @param {string | undefined} v */
function seviyeCubuk(v) {
  const n = seviyeListe().findIndex(a => a[0] === v) + 1;
  return (
    '<span class="sv-cb" aria-hidden="true">' +
    [4, 5.5, 7, 8.5, 10]
      .map((h, i) => '<i' + (i < n ? ' class="on"' : '') + ' style="height:' + h + 'px"></i>')
      .join('') +
    '</span>'
  );
}
/** @param {Sinif} si */
export function sinifHaftaMetni(si) {
  try {
    const b = sinifAcilisBilgisi(si);
    if (!b || b.durum === 'yok' || b.durum === 'gelecek' || !(parseInt(b.hafta, 10) > 0)) return '';
    const n = parseInt(b.hafta, 10);
    return '(' + L3(n + ' Hafta', n + (n === 1 ? ' Week' : ' Weeks'), n + ' нед.') + ')';
  } catch (e) {
    return '';
  }
}
/** @param {Sinif} si */
export function seviyeHap(si) {
  const a = seviyeAd(si.seviye);
  return a ? '<span class="sv-hap">' + seviyeCubuk(si.seviye) + '<span>' + a + '</span></span>' : '';
}
export let SINIF_SEVIYE_FILTRE = 'hepsi';
/** @param {string} g */
function setSinifSeviyeFiltre(g) {
  SINIF_SEVIYE_FILTRE = g;
  ekraniCiz('siniflar');
}
/** @param {Sinif} s */
export function seviyeUygun(s) {
  return (
    SINIF_SEVIYE_FILTRE === 'hepsi' ||
    (SINIF_SEVIYE_FILTRE === 'yok' ? !seviyeAd(s.seviye) : s.seviye === SINIF_SEVIYE_FILTRE)
  );
}
/* 'Seviyesi Boş' seçeneği yalnızca seviyesi girilmemiş sınıf varken çıkar */
export function seviyeSecici() {
  const bos = S.siniflar.some(x => !seviyeAd(x.seviye)),
    d = document.createElement('select');
  d.className = 'tema-sel';
  d.setAttribute('aria-label', L3('Sınıf Seviyesi', 'Class Level', 'Уровень группы'));
  d.style.flex = '1 1 0';
  d.style.minWidth = '0';
  d.innerHTML =
    '<option value="hepsi">' +
    L3('Tüm seviyeler', 'All levels', 'Все уровни') +
    '</option>' +
    seviyeListe()
      .map(
        a =>
          '<option value="' + a[0] + '"' + (SINIF_SEVIYE_FILTRE === a[0] ? ' selected' : '') + '>' + a[1] + '</option>'
      )
      .join('') +
    (bos
      ? '<option value="yok"' +
        (SINIF_SEVIYE_FILTRE === 'yok' ? ' selected' : '') +
        '>' +
        L3('Seviyesi Boş', 'No Level Set', 'Без уровня') +
        '</option>'
      : '');
  if (SINIF_SEVIYE_FILTRE !== 'hepsi') d.classList.add('og-durum-act');
  d.onchange = function () {
    setSinifSeviyeFiltre(this.value);
  };
  return d;
}

// Başka modüllerden değiştirilebilen değerler
/** @param {string} v */
export function ata_SINIF_SEVIYE_FILTRE(v) {
  return (SINIF_SEVIYE_FILTRE = v);
}
