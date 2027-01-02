import { CUR_SINIF, S, SEG_TIP, ata_CUR_SINIF, ata_SEG_TIP } from '../cekirdek/durum.js';
import { kayitYenile } from '../cekirdek/havuz.js';
import { addDays, bugunTarih } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';
import { SO_MUSAIT, SO_SECILEN, ata_SO_MUSAIT, ata_SO_SECILEN } from '../ogrenci/sinif-degistirme.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { ogrenciOlayEkle } from '../ogrenci/olay-kaydi.js';

/** @param {string} id */
export function openSinifOgrenci(id) {
  ata_CUR_SINIF(id);
  ata_SEG_TIP('paket');
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === id));
  const kayitliIds = new Set((si.kayitlar || []).map(k => k.ogrenciId));
  ata_SO_MUSAIT(
    S.ogrenciler
      .filter(o => !kayitliIds.has(o.id) && ogSayilanAktifMi(o))
      .sort((a, b) => (a.ad + ' ' + (a.soyad || '')).localeCompare(b.ad + ' ' + (b.soyad || ''), 'tr'))
  );
  ata_SO_SECILEN([]);
  document.getElementById('so-search').value = '';
  document.getElementById('so-chips').style.display = 'none';
  document.getElementById('so-chips').innerHTML = '';
  soAra('');
  openModal('m-sinif-ogrenci');
}
export async function saveSinifOgrenci() {
  if (!SO_SECILEN.length || !CUR_SINIF) return;
  const btn = document.getElementById('btn-save-so');
  btn.disabled = true;
  setSyncing(true);
  const si = /** @type {Sinif} */ (S.siniflar.find(s => s.id === CUR_SINIF));
  const hak = 4;
  const bas = bugunTarih();
  const bit = addDays(bas, 28);
  const yeniKayitlar = SO_SECILEN.map((o, i) => ({
    id: 'k' + (Date.now() + i),
    ogrenciId: o.id,
    tip: SEG_TIP,
    hak,
    basTarih: bas,
    bitisTarih: bit
  }));
  // Firestore'daki güncel kayitlar'ı çek, sonra üzerine ekle (race condition önlemi)
  try {
    const fresh = await db.collection('siniflar').doc(CUR_SINIF).get();
    const mevcutKayitlar = fresh.exists ? fresh.data().kayitlar || [] : si.kayitlar || [];
    const zatenVar = new Set(mevcutKayitlar.map(k => k.ogrenciId));
    const kayitlar = [
      ...mevcutKayitlar,
      ...yeniKayitlar.filter(
        (k, i, a) => !zatenVar.has(k.ogrenciId) && a.findIndex(x => x.ogrenciId === k.ogrenciId) === i
      )
    ];
    await db.collection('siniflar').doc(CUR_SINIF).update({ kayitlar });
    // Local state güncelle
    kayitYenile('siniflar', CUR_SINIF, { kayitlar });
    Promise.all(yeniKayitlar.map(k => ogrenciOlayEkle(k.ogrenciId, CUR_SINIF, si ? si.ad : null, 'giris')));
    closeModal('m-sinif-ogrenci');
    renderAll();
    _poll('siniflar');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  btn.disabled = false;
  setSyncing(false);
}
/** @param {string} q */
export function soAra(q) {
  const liste = document.getElementById('so-liste');
  const filtre = q.trim().toLowerCase();
  const secilenIds = new Set(SO_SECILEN.map(o => o.id));
  const sonuc = (
    filtre ? SO_MUSAIT.filter(o => (o.ad + ' ' + (o.soyad || '')).toLowerCase().includes(filtre)) : SO_MUSAIT
  ).filter(o => !secilenIds.has(o.id));
  if (!sonuc.length) {
    liste.innerHTML =
      '<div style="padding:10px;text-align:center;font-size:13px;color:var(--text3);">' +
      (SO_MUSAIT.length ? 'Bulunamadı' : 'Eklenebilir öğrenci yok') +
      '</div>';
    return;
  }
  liste.innerHTML = sonuc
    .map(
      o =>
        `<div onclick="soSec('${o.id}','${(o.ad + ' ' + (o.soyad || '')).replace(/'/g, "\'")}')" style="padding:9px 12px;border-radius:6px;cursor:pointer;font-size:14px;" onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background=''">${o.ad} ${o.soyad || ''}</div>`
    )
    .join('');
}
/** @param {string} id @param {string} ad */
export function soSec(id, ad) {
  if (SO_SECILEN.find(o => o.id === id)) return;
  SO_SECILEN.push({ id, ad });
  document.getElementById('so-search').value = '';
  soChipsRender();
  soAra('');
}
/** @param {string} id */
export function soChipSil(id) {
  ata_SO_SECILEN(SO_SECILEN.filter(o => o.id !== id));
  soChipsRender();
  soAra(document.getElementById('so-search').value);
}
function soChipsRender() {
  const el = document.getElementById('so-chips');
  if (!SO_SECILEN.length) {
    el.style.display = 'none';
    el.innerHTML = '';
    return;
  }
  el.style.display = 'flex';
  el.innerHTML = SO_SECILEN.map(
    o =>
      `<div style="display:inline-flex;align-items:center;gap:5px;background:var(--purplebg);border:1px solid #a78bfa40;border-radius:20px;padding:4px 10px;font-size:13px;font-weight:600;color:var(--purple);">${o.ad}<button onclick="soChipSil('${o.id}')" style="background:none;border:none;color:var(--purple);cursor:pointer;font-size:14px;padding:0 0 0 2px;">✕</button></div>`
  ).join('');
}
