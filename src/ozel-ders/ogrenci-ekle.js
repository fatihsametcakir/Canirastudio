import { S } from '../cekirdek/durum.js';
import { LC, t } from '../dil/ceviri.js';
import { openOgrenciModal } from '../ogrenci/ogrenci-formu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { ozelDersPaketiVarMi } from './ozel-ogrenciler.js';
import { openOzelPaketModal } from './paket-formu.js';

// ── ÖZEL DERSE ÖĞRENCİ EKLE (birleşik model) ────────────
export function ozelEkleBaslat() {
  document.getElementById('oe-ara').value = '';
  document.getElementById('oe-ara-sonuc').innerHTML = '';
  openModal('m-ozel-ekle');
  setTimeout(() => document.getElementById('oe-ara')?.focus(), 300);
}
export function oeAraInput() {
  const q = document.getElementById('oe-ara').value.trim().toLocaleLowerCase(LC());
  const sonucEl = document.getElementById('oe-ara-sonuc');
  if (q.length < 2) {
    sonucEl.innerHTML = '';
    return;
  }
  const qDigits = q.replace(/\D/g, '');
  const eslesen = S.ogrenciler
    .filter(
      o =>
        ((o.ad || '') + ' ' + (o.soyad || '')).toLocaleLowerCase(LC()).includes(q) ||
        (qDigits.length >= 3 && (o.tel || '').replace(/\D/g, '').includes(qDigits))
    )
    .slice(0, 8);
  sonucEl.innerHTML = eslesen.length
    ? eslesen
        .map(o => {
          const paketVarMi = ozelDersPaketiVarMi(o.id);
          return `<div class="oog-ara-item" onclick="oeOgrenciSec('${o.id}')">
      <span>${o.ad} ${o.soyad || ''}${o.tel ? ' · ' + o.tel : ''}</span>
      <span class="oai-not">${paketVarMi ? t('zaten_ozel_ders') : t('sec_yonlendir')}</span>
    </div>`;
        })
        .join('')
    : '<div style="font-size:12px;color:var(--text3);padding:6px 2px;">' + t('eslesme_yok_yeni_devam') + '</div>';
}
/** @param {string} ogId */
export function oeOgrenciSec(ogId) {
  closeModal('m-ozel-ekle');
  setTimeout(() => openOzelPaketModal(ogId), 300);
}
export let OZEL_PAKET_SONRASI_ACILSIN = false;
export function oeYeniOgrenci() {
  closeModal('m-ozel-ekle');
  OZEL_PAKET_SONRASI_ACILSIN = true;
  setTimeout(() => openOgrenciModal(), 300);
}

// Başka modüllerden değiştirilebilen değerler
/** @param {boolean} v */
export function ata_OZEL_PAKET_SONRASI_ACILSIN(v) {
  return (OZEL_PAKET_SONRASI_ACILSIN = v);
}
