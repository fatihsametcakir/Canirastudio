import { S } from '../cekirdek/durum.js';
import { kayitCikar, kayitEkle } from '../cekirdek/havuz.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih, formatDate } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { yedegiGeriYukle, yedekAl } from '../yonetim/geri-alma.js';
import { gecmisIzin } from '../yonetim/gecmis-kayit-izni.js';

/** @param {string} id */
export async function tatilSil(id) {
  {
    const _t = S.tatiller.find(x => x.id === id);
    if (
      _t &&
      !(await gecmisIzin(
        _t.tarih < bugunTarih(),
        (_t.ad || L3('Tatil', 'Holiday', 'Выходной')) + ' · ' + formatDate(_t.tarih)
      ))
    )
      return;
  }
  setSyncing(true);
  try {
    const _y = yedekAl([['tatiller', id]]);
    await db.collection('tatiller').doc(id).delete();
    kayitCikar('tatiller', t => t.id === id);
    renderTatilListe();
    renderAll();
    if (_y.length) geriAlBildirimi('Tatil günü silindi', () => yedegiGeriYukle(_y, () => renderTatilListe()));
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
export function tatilEkleAc() {
  document.getElementById('tatil-tarih').value = bugunTarih();
  document.getElementById('tatil-ad').value = '';
  openModal('m-tatil');
}
export async function tatilEkle() {
  const tarih = document.getElementById('tatil-tarih').value;
  const ad = document.getElementById('tatil-ad').value.trim();
  if (!tarih) {
    alert('Tarih seçin.');
    return;
  }
  if (S.tatiller.find(t => t.tarih === tarih)) {
    alert('Bu tarih zaten ekli.');
    return;
  }
  setSyncing(true);
  try {
    const result = await db.collection('tatiller').add({ tarih, ad: ad || 'Tatil', olusturma: Date.now() });
    kayitEkle('tatiller', { tarih, ad: ad || 'Tatil', id: result.id });
    document.getElementById('tatil-tarih').value = '';
    document.getElementById('tatil-ad').value = '';
    closeModal('m-tatil');
    renderTatilListe();
    renderAll();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
export function renderTatilListe() {
  const el = document.getElementById('tatil-liste');
  if (!el) return;
  const sirali = [...S.tatiller].sort((a, b) => a.tarih.localeCompare(b.tarih));
  if (!sirali.length) {
    el.innerHTML =
      '<div style="font-size:13px;color:var(--text3);text-align:center;padding:8px;">' +
      t('tatil_gunu_eklenmedi') +
      '</div>';
    return;
  }
  el.innerHTML = sirali
    .map(tt => {
      const d = new Date(tt.tarih + 'T00:00:00');
      const fmt = d.toLocaleDateString(LC(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const gecti = d < simdikiZaman();
      return `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);">
      <div style="flex:1;">
        <div style="font-size:13px;font-weight:600;${gecti ? 'color:var(--text3)' : ''}">${tt.ad}</div>
        <div style="font-size:11px;color:var(--text3);">${fmt}${gecti ? ' · ' + t('gecti') : ''}</div>
      </div>
      <button onclick="tatilSil('${tt.id}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:18px;padding:4px;">✕</button>
    </div>`;
    })
    .join('');
}
