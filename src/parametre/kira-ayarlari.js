import { S } from '../cekirdek/durum.js';
import { alanYaz } from '../cekirdek/havuz.js';
import { bugunTarih, formatDate, formatDateTamYil } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { bolKayitDeger } from '../hesap/gider-bolusumu.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { giderAyarlariniKaydet } from './gider-ayarlari.js';
import { ekraniCiz, renderAll, setSyncing } from '../cekirdek/cizim.js';
import { gecmisIzin } from '../yonetim/gecmis-kayit-izni.js';
import { GIDER_AYARLARI, giderAyarlariniOnbellekleYukle } from './gider-verisi.js';

export async function tumLegacyKiralariTemizle() {
  const legacySiniflar = S.siniflar.filter(si => si.kira);
  if (!legacySiniflar.length) return;
  confirm_(
    'Eski Kira Kayıtlarını Temizle',
    `${legacySiniflar.length} sınıftaki sabit kira kaydı kaldırılacak, hepsi ortak kira geçmişini kullanmaya başlayacak.`,
    async () => {
      setSyncing(true);
      try {
        for (const si of legacySiniflar) {
          await db.collection('siniflar').doc(si.id).update({ kira: null });
          alanYaz(si, { kira: null });
        }
        _poll('siniflar');
        ekraniCiz('parametreler');
      } catch (e) {
        alert('Hata: ' + e.message);
      }
      setSyncing(false);
    }
  );
}
export function renderGaGrupKiraListe() {
  const el = document.getElementById('ga-grup-kira-liste');
  if (!el) return;
  const liste = (GIDER_AYARLARI.grupKiraGecmisi || [])
    .map((x, i) => ({ ...x, _i: i }))
    .sort((a, b) => a.tarih.localeCompare(b.tarih));
  if (!liste.length) {
    el.innerHTML =
      '<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi — hiçbir sınıfın kirası hesaba katılmaz.</div>';
    return;
  }
  el.innerHTML = liste
    .map(
      x => `
    <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:7px 10px;font-size:12.5px;">
      <span style="cursor:pointer;" onclick="gaGrupKiraDuzenle(${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${(x.tutar || 0).toLocaleString(LC())} ₺</b></span>
      <div style="display:flex;gap:2px;">
        <button type="button" onclick="gaGrupKiraDuzenle(${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        <button type="button" onclick="gaGrupKiraSil(${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>
      </div>
    </div>`
    )
    .join('');
}
/** @param {TarihliTutar[]} liste */
export async function gaGrupKiraKaydetListe(liste) {
  setSyncing(true);
  try {
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira || 0, GIDER_AYARLARI.basEgitmenPayPct || 0, liste);
    await giderAyarlariniOnbellekleYukle();
    renderGaGrupKiraListe();
    renderAll();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
let GK_DUZENLE_IDX = null;
export function gaGrupKiraEkle() {
  GK_DUZENLE_IDX = null;
  document.getElementById('gk-baslik').textContent = t('x_kira_ekle');
  document.getElementById('gk-tarih').value = bugunTarih();
  document.getElementById('gk-tutar').value = '';
  openModal('m-grup-kira');
}
/** @param {string | number} i */
export function gaGrupKiraDuzenle(i) {
  const mevcut = (GIDER_AYARLARI.grupKiraGecmisi || [])[i];
  if (!mevcut) return;
  GK_DUZENLE_IDX = i;
  document.getElementById('gk-baslik').textContent = t('x_kira_duzenle');
  document.getElementById('gk-tarih').value = mevcut.tarih;
  document.getElementById('gk-tutar').value = mevcut.tutar || '';
  openModal('m-grup-kira');
}
export async function gaGrupKiraKaydet() {
  const tarih = document.getElementById('gk-tarih').value;
  if (!tarih) {
    alert('Lütfen bir tarih seç.');
    return;
  }
  const tutarStr = document.getElementById('gk-tutar').value;
  const tutar = parseFloat(tutarStr);
  if (!tutarStr || isNaN(tutar)) {
    alert('Lütfen geçerli bir tutar gir.');
    return;
  }
  // Düzenleniyorsa o kaydı çıkar; hedef tarihte başka bir kayıt varsa onu da çıkar (üzerine yazılır)
  const liste = (GIDER_AYARLARI.grupKiraGecmisi || []).filter((x, idx) => idx !== GK_DUZENLE_IDX && x.tarih !== tarih);
  liste.push({ tarih, tutar });
  closeModal('m-grup-kira');
  await gaGrupKiraKaydetListe(liste);
}
/** @param {number} i */
export async function gaGrupKiraSil(i) {
  {
    const _k = (GIDER_AYARLARI.grupKiraGecmisi || [])[i];
    if (
      _k &&
      !(await gecmisIzin(
        _k.tarih <= bugunTarih(),
        L3('Grup dersleri kirası', 'Group class rent', 'Аренда групп') + ' · ' + formatDate(_k.tarih)
      ))
    )
      return;
  }
  const liste = (GIDER_AYARLARI.grupKiraGecmisi || []).slice();
  const _eski = (GIDER_AYARLARI.grupKiraGecmisi || []).slice();
  liste.splice(i, 1);
  await gaGrupKiraKaydetListe(liste);
  geriAlBildirimi('Kira kaydı silindi', () => gaGrupKiraKaydetListe(_eski));
}
export function renderGaOzelKiraListe() {
  const el = document.getElementById('ga-ozel-kira-liste');
  if (!el) return;
  const liste = (GIDER_AYARLARI.ozelKiraGecmisi || [])
    .map((x, i) => ({ ...x, _i: i }))
    .sort((a, b) => a.tarih.localeCompare(b.tarih));
  if (!liste.length) {
    el.innerHTML = `<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi${GIDER_AYARLARI.kira ? ' — eski sabit tutar (' + (GIDER_AYARLARI.kira || 0).toLocaleString(LC()) + ' ₺) kullanılıyor' : ' — hiçbir tutar hesaba katılmaz'}.</div>`;
    return;
  }
  el.innerHTML = liste
    .map(
      x => `
    <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:7px 10px;font-size:12.5px;">
      <span style="cursor:pointer;" onclick="gaOzelKiraDuzenle(${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${(x.tutar || 0).toLocaleString(LC())} ₺</b>${bolKayitDeger('ozel', x) ? '<span class="bol-etiket">' + L3('bölünür', 'split', 'делится') + '</span>' : ''}</span>
      <div style="display:flex;gap:2px;">
        <button type="button" onclick="gaOzelKiraDuzenle(${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        <button type="button" onclick="gaOzelKiraSil(${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>
      </div>
    </div>`
    )
    .join('');
}
/** @param {TarihliTutar[]} liste */
export async function gaOzelKiraKaydetListe(liste) {
  setSyncing(true);
  try {
    await giderAyarlariniKaydet(
      GIDER_AYARLARI.kira || 0,
      GIDER_AYARLARI.basEgitmenPayPct || 0,
      undefined,
      undefined,
      undefined,
      liste
    );
    await giderAyarlariniOnbellekleYukle();
    renderGaOzelKiraListe();
    renderAll();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
let OK_DUZENLE_IDX = null;
export function gaOzelKiraEkle() {
  OK_DUZENLE_IDX = null;
  document.getElementById('ok-baslik').textContent = t('x_kira_ekle');
  document.getElementById('ok-tarih').value = bugunTarih();
  document.getElementById('ok-tutar').value = GIDER_AYARLARI.kira || '';
  {
    const l = (GIDER_AYARLARI.ozelKiraGecmisi || []).slice().sort((a, b) => a.tarih.localeCompare(b.tarih));
    document.getElementById('ok-bol').checked = l.length ? bolKayitDeger('ozel', l[l.length - 1]) : false;
  }
  openModal('m-ozel-kira');
}
/** @param {string | number} i */
export function gaOzelKiraDuzenle(i) {
  const mevcut = (GIDER_AYARLARI.ozelKiraGecmisi || [])[i];
  if (!mevcut) return;
  OK_DUZENLE_IDX = i;
  document.getElementById('ok-baslik').textContent = t('x_kira_duzenle');
  document.getElementById('ok-tarih').value = mevcut.tarih;
  document.getElementById('ok-tutar').value = mevcut.tutar || '';
  document.getElementById('ok-bol').checked = bolKayitDeger('ozel', mevcut);
  openModal('m-ozel-kira');
}
export async function gaOzelKiraKaydet() {
  const tarih = document.getElementById('ok-tarih').value;
  if (!tarih) {
    alert('Lütfen bir tarih seç.');
    return;
  }
  const tutarStr = document.getElementById('ok-tutar').value;
  const tutar = parseFloat(tutarStr);
  if (!tutarStr || isNaN(tutar)) {
    alert('Lütfen geçerli bir tutar gir.');
    return;
  }
  const liste = (GIDER_AYARLARI.ozelKiraGecmisi || []).filter((x, idx) => idx !== OK_DUZENLE_IDX && x.tarih !== tarih);
  liste.push({ tarih, tutar, bol: document.getElementById('ok-bol').checked });
  closeModal('m-ozel-kira');
  await gaOzelKiraKaydetListe(liste);
}
/** @param {number} i */
export async function gaOzelKiraSil(i) {
  {
    const _k = (GIDER_AYARLARI.ozelKiraGecmisi || [])[i];
    if (
      _k &&
      !(await gecmisIzin(
        _k.tarih <= bugunTarih(),
        L3('Özel ders stüdyo kirası', 'Private studio rent', 'Аренда студии') + ' · ' + formatDate(_k.tarih)
      ))
    )
      return;
  }
  const liste = (GIDER_AYARLARI.ozelKiraGecmisi || []).slice();
  const _eski = (GIDER_AYARLARI.ozelKiraGecmisi || []).slice();
  liste.splice(i, 1);
  await gaOzelKiraKaydetListe(liste);
  geriAlBildirimi('Kira kaydı silindi', () => gaOzelKiraKaydetListe(_eski));
}
