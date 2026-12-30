import { bugunTarih, formatDate, formatDateTamYil } from '../cekirdek/tarih.js';
import { L3, LC } from '../dil/ceviri.js';
import { egEsc } from '../egitmen-paneli/baglanti.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { GIDER_AYARLARI, giderAyarlariniKaydet, giderAyarlariniOnbellekleYukle } from './gider-ayarlari.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';
import { gecmisIzin } from '../yonetim/gecmis-kayit-izni.js';

// ── Ek Gelirler (tek seferlik, girildiği ayın gelirine eklenir) ──
export function ekGelirlerListe() {
  return (GIDER_AYARLARI && GIDER_AYARLARI.ekGelirler) || [];
}
export function ekGelirAdGoster(g) {
  return g && g.ad ? g.ad : L3('Ek gelir', 'Extra income', 'Доп. доход');
}
/** @param {string} ay */
export function ekGelirAyToplami(ay) {
  const liste = ekGelirlerListe()
    .filter(g => (g.tarih || '').slice(0, 7) === ay && (Number(g.tutar) || 0) > 0)
    .map(g => ({
      id: g.id,
      ad: ekGelirAdGoster(g),
      tutar: Number(g.tutar) || 0,
      tarih: g.tarih,
      aciklama: g.aciklama || ''
    }))
    .sort((a, b) => a.tarih.localeCompare(b.tarih));
  return { liste, toplam: liste.reduce((s, x) => s + x.tutar, 0) };
}
export function renderEkGelirListe() {
  const el = document.getElementById('ga-ek-gelir-liste');
  if (!el) return;
  const liste = ekGelirlerListe()
    .slice()
    .sort((a, b) => (b.tarih || '').localeCompare(a.tarih || ''));
  if (!liste.length) {
    el.innerHTML =
      '<div style="font-size:11px;color:var(--text3);">' +
      L3('Henüz eklenmedi.', 'Nothing added yet.', 'Пока ничего не добавлено.') +
      '</div>';
    return;
  }
  el.innerHTML = liste
    .map(
      g => `<div style="background:var(--surface2);border:1px solid var(--border2);border-left:3px solid var(--green);border-radius:10px;padding:9px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <div style="min-width:0;flex:1;"><div style="font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${egEsc(ekGelirAdGoster(g))}</div>
        <div style="font-size:11.5px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${formatDateTamYil(g.tarih)}${g.aciklama ? ' · ' + egEsc(g.aciklama) : ''}</div></div>
      <div style="display:flex;align-items:center;gap:2px;flex:none;"><b style="color:var(--sr-pos);font-size:14px;margin-right:4px;white-space:nowrap;">+${(Number(g.tutar) || 0).toLocaleString(LC())} ₺</b>
        <button type="button" onclick="ekGelirDuzenle('${g.id}')" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 5px;" title="${L3('Düzenle', 'Edit', 'Изменить')}">✎</button>
        <button type="button" onclick="ekGelirSil('${g.id}')" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 5px;" title="${L3('Sil', 'Delete', 'Удалить')}">✕</button></div>
    </div>`
    )
    .join('');
}
export async function ekGelirKaydetListe(liste) {
  setSyncing(true);
  try {
    await giderAyarlariniKaydet(
      GIDER_AYARLARI.kira || 0,
      GIDER_AYARLARI.basEgitmenPayPct || 0,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      liste
    );
    await giderAyarlariniOnbellekleYukle();
    renderEkGelirListe();
    renderAll();
  } catch (e) {
    alert(L3('Hata: ', 'Error: ', 'Ошибка: ') + e.message);
  }
  setSyncing(false);
}
let EKGL_ID = null;
function ekGelirForm(baslik) {
  document.getElementById('ekgl-baslik').textContent = baslik;
  openModal('m-ek-gelir');
}
export function ekGelirYeni() {
  EKGL_ID = null;
  document.getElementById('ekgl-ad').value = '';
  document.getElementById('ekgl-tarih').value = bugunTarih();
  document.getElementById('ekgl-tutar').value = '';
  document.getElementById('ekgl-acik').value = '';
  ekGelirForm(L3('Yeni Ek Gelir', 'New Extra Income', 'Новый доп. доход'));
}
export function ekGelirDuzenle(id) {
  const g = ekGelirlerListe().find(x => x.id === id);
  if (!g) return;
  EKGL_ID = id;
  document.getElementById('ekgl-ad').value = g.ad || '';
  document.getElementById('ekgl-tarih').value = g.tarih || '';
  document.getElementById('ekgl-tutar').value = g.tutar;
  document.getElementById('ekgl-acik').value = g.aciklama || '';
  ekGelirForm(L3('Ek Geliri Düzenle', 'Edit Extra Income', 'Изменить доп. доход'));
}
export async function ekGelirKaydet() {
  const ad0 = document.getElementById('ekgl-ad').value.trim(),
    tarih0 = document.getElementById('ekgl-tarih').value;
  if (!ad0) {
    alert(L3('Lütfen gelir adını yaz.', 'Please enter the income name.', 'Введите название дохода.'));
    return;
  }
  if (!tarih0) {
    alert(L3('Lütfen bir tarih seç.', 'Please select a date.', 'Выберите дату.'));
    return;
  }
  const ts = document.getElementById('ekgl-tutar').value,
    tutar = parseFloat(ts);
  if (ts === '' || isNaN(tutar) || tutar <= 0) {
    alert(L3('Lütfen geçerli bir tutar gir.', 'Please enter a valid amount.', 'Введите корректную сумму.'));
    return;
  }
  const kopya = JSON.parse(JSON.stringify(ekGelirlerListe()));
  const kayit = { ad: ad0, tutar, tarih: tarih0, aciklama: document.getElementById('ekgl-acik').value.trim() };
  if (EKGL_ID) {
    const g = kopya.find(x => x.id === EKGL_ID);
    if (!g) return;
    Object.assign(g, kayit);
  } else kopya.push({ id: 'gl' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...kayit });
  closeModal('m-ek-gelir');
  await ekGelirKaydetListe(kopya);
}
export async function ekGelirSil(id) {
  const eski = JSON.parse(JSON.stringify(ekGelirlerListe()));
  const g = eski.find(x => x.id === id);
  if (!g) return;
  if ((g.tarih || '') <= bugunTarih()) {
    if (!(await gecmisIzin(true, ekGelirAdGoster(g) + ' · ' + formatDate(g.tarih)))) return;
  } else if (
    !confirm(
      L3(
        '"{}" silinsin mi? Girildiği ayın gelirinden de düşer.',
        'Delete "{}"? It will also be removed from that month\'s income.',
        'Удалить «{}»? Она также будет убрана из дохода этого месяца.'
      ).replace('{}', ekGelirAdGoster(g))
    )
  )
    return;
  await ekGelirKaydetListe(eski.filter(x => x.id !== id));
  geriAlBildirimi(L3('Gelir silindi', 'Income deleted', 'Доход удалён'), () => ekGelirKaydetListe(eski));
}
