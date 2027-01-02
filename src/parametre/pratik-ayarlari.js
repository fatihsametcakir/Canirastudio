import { bugunTarih, formatDate, formatDateTamYil } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { bolKayitDeger } from '../hesap/gider-bolusumu.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { giderAyarlariniKaydet } from './gider-ayarlari.js';
import { renderAll, setSyncing } from '../cekirdek/cizim.js';
import { gecmisIzin } from '../yonetim/gecmis-kayit-izni.js';
import { GIDER_AYARLARI, giderAyarlariniOnbellekleYukle } from './gider-verisi.js';

export function renderGaPratikKiraListe() {
  const el = document.getElementById('ga-pratik-kira-liste');
  if (!el) return;
  const liste = (GIDER_AYARLARI.pratikKiraGecmisi || [])
    .map((x, i) => ({ ...x, _i: i }))
    .sort((a, b) => a.tarih.localeCompare(b.tarih));
  if (!liste.length) {
    el.innerHTML =
      '<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi — pratik kirası payı hesaplanmıyor.</div>';
    return;
  }
  el.innerHTML = liste
    .map(
      x => `
    <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:7px 10px;font-size:12.5px;">
      <span style="cursor:pointer;" onclick="gaPratikKiraDuzenle(${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${x.saat || 0} ${L3('saat', 'h', 'ч')} × ${(x.saatlikUcret || 0).toLocaleString(LC())} ₺</b>${bolKayitDeger('pratik', x) ? '<span class="bol-etiket">' + L3('bölünür', 'split', 'делится') + '</span>' : ''}</span>
      <div style="display:flex;gap:2px;">
        <button type="button" onclick="gaPratikKiraDuzenle(${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        <button type="button" onclick="gaPratikKiraSil(${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>
      </div>
    </div>`
    )
    .join('');
}
/** @param {PratikKira[]} liste */
export async function gaPratikKiraKaydetListe(liste) {
  setSyncing(true);
  try {
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira || 0, GIDER_AYARLARI.basEgitmenPayPct || 0, undefined, liste);
    await giderAyarlariniOnbellekleYukle();
    renderGaPratikKiraListe();
    renderAll();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
let PK_DUZENLE_IDX = null;
export function gaPratikKiraEkle() {
  PK_DUZENLE_IDX = null;
  document.getElementById('pk-baslik').textContent = t('x_pratik_kira_ekle');
  document.getElementById('pk-tarih').value = bugunTarih();
  document.getElementById('pk-saat').value = '';
  document.getElementById('pk-saatlik-ucret').value = '';
  {
    const l = (GIDER_AYARLARI.pratikKiraGecmisi || []).slice().sort((a, b) => a.tarih.localeCompare(b.tarih));
    document.getElementById('pk-bol').checked = l.length ? bolKayitDeger('pratik', l[l.length - 1]) : true;
  }
  openModal('m-pratik-kira');
}
/** @param {string | number} i */
export function gaPratikKiraDuzenle(i) {
  const mevcut = (GIDER_AYARLARI.pratikKiraGecmisi || [])[i];
  if (!mevcut) return;
  PK_DUZENLE_IDX = i;
  document.getElementById('pk-baslik').textContent = t('x_pratik_kira_duzenle');
  document.getElementById('pk-tarih').value = mevcut.tarih;
  document.getElementById('pk-saat').value = mevcut.saat || '';
  document.getElementById('pk-saatlik-ucret').value = mevcut.saatlikUcret || '';
  document.getElementById('pk-bol').checked = bolKayitDeger('pratik', mevcut);
  openModal('m-pratik-kira');
}
export async function gaPratikKiraKaydet() {
  const tarih = document.getElementById('pk-tarih').value;
  if (!tarih) {
    alert('Lütfen bir tarih seç.');
    return;
  }
  const saatStr = document.getElementById('pk-saat').value;
  const saat = parseFloat(saatStr);
  if (!saatStr || isNaN(saat)) {
    alert('Lütfen geçerli bir saat gir.');
    return;
  }
  const ucretStr = document.getElementById('pk-saatlik-ucret').value;
  const saatlikUcret = parseFloat(ucretStr);
  if (!ucretStr || isNaN(saatlikUcret)) {
    alert('Lütfen geçerli bir saatlik ücret gir.');
    return;
  }
  const liste = (GIDER_AYARLARI.pratikKiraGecmisi || []).filter(
    (x, idx) => idx !== PK_DUZENLE_IDX && x.tarih !== tarih
  );
  liste.push({ tarih, saat, saatlikUcret, bol: document.getElementById('pk-bol').checked });
  closeModal('m-pratik-kira');
  await gaPratikKiraKaydetListe(liste);
}
/** @param {number} i */
export async function gaPratikKiraSil(i) {
  {
    const _k = (GIDER_AYARLARI.pratikKiraGecmisi || [])[i];
    if (
      _k &&
      !(await gecmisIzin(
        _k.tarih <= bugunTarih(),
        L3('Pratik kirası', 'Practice rent', 'Аренда практики') + ' · ' + formatDate(_k.tarih)
      ))
    )
      return;
  }
  const liste = (GIDER_AYARLARI.pratikKiraGecmisi || []).slice();
  const _eski = (GIDER_AYARLARI.pratikKiraGecmisi || []).slice();
  liste.splice(i, 1);
  await gaPratikKiraKaydetListe(liste);
  geriAlBildirimi('Pratik kirası silindi', () => gaPratikKiraKaydetListe(_eski));
}
export function renderGaPratikIptalListe() {
  const el = document.getElementById('ga-pratik-iptal-liste');
  if (!el) return;
  const liste = (GIDER_AYARLARI.pratikIptalTarihleri || []).slice().sort();
  if (!liste.length) {
    el.innerHTML =
      '<div style="font-size:11px;color:var(--text3);">Henüz işaretlenmedi — her dönemde tam 4 Cumartesi sayılır.</div>';
    return;
  }
  el.innerHTML = liste
    .map(tarih => {
      const gun = new Date(tarih + 'T00:00:00').getDay();
      const cumartesiDegil = gun !== 6;
      return `
    <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:7px 10px;font-size:12.5px;">
      <span style="min-width:0;">${formatDateTamYil(tarih)}${cumartesiDegil ? ' <span style="color:var(--amber);">(Cumartesi değil — hesaba etkisi olmaz)</span>' : ' — pratik yapılmadı'}${(GIDER_AYARLARI.pratikIptalAciklamalari || {})[tarih] ? '<div style="font-size:11px;color:var(--text2);margin-top:2px;">' + String((GIDER_AYARLARI.pratikIptalAciklamalari || {})[tarih]).replace(/</g, '&lt;') + '</div>' : ''}</span>
      <button type="button" onclick="gaPratikIptalSil('${tarih}')" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Kaldır">✕</button>
    </div>`;
    })
    .join('');
}
export function gaPratikIptalEkle() {
  document.getElementById('pi-tarih').value = bugunTarih();
  document.getElementById('pi-ad').value = '';
  openModal('m-pratik-iptal');
}
export function gaPratikIptalKaydetForm() {
  const tarih = document.getElementById('pi-tarih').value;
  if (!tarih) {
    alert('Lütfen bir tarih seç.');
    return;
  }
  closeModal('m-pratik-iptal');
  gaPratikIptalKaydet(tarih, document.getElementById('pi-ad').value.trim());
}
/** @param {string} tarih @param {string} ad */
export async function gaPratikIptalKaydet(tarih, ad) {
  const liste = (GIDER_AYARLARI.pratikIptalTarihleri || []).filter(x => x !== tarih);
  liste.push(tarih);
  const acik = { ...(GIDER_AYARLARI.pratikIptalAciklamalari || {}) };
  if (ad) acik[tarih] = ad;
  else delete acik[tarih];
  setSyncing(true);
  try {
    await giderAyarlariniKaydet(
      GIDER_AYARLARI.kira || 0,
      GIDER_AYARLARI.basEgitmenPayPct || 0,
      undefined,
      undefined,
      liste,
      undefined,
      acik
    );
    await giderAyarlariniOnbellekleYukle();
    renderGaPratikIptalListe();
    renderAll();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
/** @param {string} tarih */
export async function gaPratikIptalSil(tarih) {
  if (
    !(await gecmisIzin(
      tarih < bugunTarih(),
      L3('Pratik yapılmayan gün', 'No-practice day', 'День без практики') + ' · ' + formatDate(tarih)
    ))
  )
    return;
  const liste = (GIDER_AYARLARI.pratikIptalTarihleri || []).filter(x => x !== tarih);
  const acik = { ...(GIDER_AYARLARI.pratikIptalAciklamalari || {}) };
  delete acik[tarih];
  const _eskiL = (GIDER_AYARLARI.pratikIptalTarihleri || []).slice(),
    _eskiA = { ...(GIDER_AYARLARI.pratikIptalAciklamalari || {}) };
  setSyncing(true);
  try {
    await giderAyarlariniKaydet(
      GIDER_AYARLARI.kira || 0,
      GIDER_AYARLARI.basEgitmenPayPct || 0,
      undefined,
      undefined,
      liste,
      undefined,
      acik
    );
    await giderAyarlariniOnbellekleYukle();
    renderGaPratikIptalListe();
    renderAll();
    geriAlBildirimi('Gün silindi', async () => {
      await giderAyarlariniKaydet(
        GIDER_AYARLARI.kira || 0,
        GIDER_AYARLARI.basEgitmenPayPct || 0,
        undefined,
        undefined,
        _eskiL,
        undefined,
        _eskiA
      );
      await giderAyarlariniOnbellekleYukle();
      renderGaPratikIptalListe();
      renderAll();
    });
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
