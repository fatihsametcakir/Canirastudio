import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, bugunTarih, formatDateTamYil } from '../cekirdek/tarih.js';
import { L3, LC } from '../dil/ceviri.js';
import { egEsc } from '../egitmen-paneli/baglanti.js';
import { bolKayitDeger } from '../hesap/gider-bolusumu.js';
import { geriAlBildirimi } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { GIDER_AYARLARI, giderAyarlariniKaydet, giderAyarlariniOnbellekleYukle } from './gider-ayarlari.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';

// ── EK GİDERLER ───────────────────────────────────────────────────────────────
export function ekGiderlerListe() {
  return (GIDER_AYARLARI && GIDER_AYARLARI.ekGiderler) || [];
}
// Bir ek giderin verilen ayda ('YYYY-MM') geçerli aylık tutarı: tarihi o aya (ya da öncesine) denk gelen son kayıt
/** @param {string} ay */
export function ekGiderTutarAyda(g, ay) {
  let tutar = 0;
  (g.gecmis || [])
    .slice()
    .sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''))
    .forEach(x => {
      if ((x.tarih || '').slice(0, 7) <= ay) tutar = Number(x.tutar) || 0;
    });
  return tutar;
}
/** @param {string} ay */
export function ekGiderAyToplami(ay) {
  const liste = ekGiderlerListe().map(g => ({ id: g.id, ad: g.ad, tutar: ekGiderTutarAyda(g, ay) }));
  return { liste, toplam: liste.reduce((s, x) => s + x.tutar, 0) };
}
function ekGiderBuAy() {
  const s = simdikiZaman();
  return ayKey(s.getFullYear(), s.getMonth() + 1);
}
// Düşmeye başlamış gider (bugüne kadarki herhangi bir ayda tutarı > 0 olmuş) silinemez; tutar kaydı da, başladıysa silinemez
function ekGiderBaslamisMi(g) {
  const buAy = ekGiderBuAy();
  return (g.gecmis || []).some(x => (Number(x.tutar) || 0) > 0 && (x.tarih || '').slice(0, 7) <= buAy);
}
export function renderEkGiderListe() {
  const el = document.getElementById('ga-ek-gider-liste');
  if (!el) return;
  const liste = ekGiderlerListe();
  if (!liste.length) {
    el.innerHTML = '<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi.</div>';
    return;
  }
  const simdi = simdikiZaman(),
    buAy = ayKey(simdi.getFullYear(), simdi.getMonth() + 1);
  el.innerHTML = liste
    .map(g => {
      const simdiki = ekGiderTutarAyda(g, buAy),
        baslamis = ekGiderBaslamisMi(g);
      const kayitlar = (g.gecmis || []).map((x, i) => ({ ...x, _i: i })).sort((a, b) => a.tarih.localeCompare(b.tarih));
      return `<div style="background:var(--surface2);border:1px solid var(--border2);border-radius:10px;padding:10px 10px 8px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <div style="min-width:0;"><div style="font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${egEsc(g.ad)}</div>
          <div style="font-size:11.5px;color:var(--text3);">${simdiki > 0 ? 'Bu ay: <b style="color:var(--text);">' + simdiki.toLocaleString(LC()) + ' ₺</b> / ay' : '<b style="color:var(--text2);">Şu an düşmüyor</b> (0 ₺)'}</div></div>
        <div style="display:flex;gap:2px;flex:none;">
          <button type="button" onclick="ekGiderAdDuzenle('${g.id}')" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 5px;" title="Adı değiştir">✎</button>
          ${baslamis ? '' : `<button type="button" onclick="ekGiderSil('${g.id}')" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 5px;" title="Gideri sil">✕</button>`}
        </div>
      </div>
      ${baslamis ? '<div style="font-size:10.5px;color:var(--text3);line-height:1.4;margin-bottom:4px;">Bu gider düşmeye başladığı için silinemez. Bitirmek için bitmesini istediğin tarihten itibaren 0 ₺ olan bir tutar kaydı ekle.</div>' : ''}
      ${kayitlar
        .map(
          x => `<div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--border2);padding:5px 0;font-size:12.5px;">
        <span style="cursor:pointer;" onclick="ekGiderTutarDuzenle('${g.id}',${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${(Number(x.tutar) || 0).toLocaleString(LC())} ₺</b>${bolKayitDeger('ek', x) ? '<span class="bol-etiket">' + L3('bölünür', 'split', 'делится') + '</span>' : ''}</span>
        <span style="display:flex;gap:2px;"><button type="button" onclick="ekGiderTutarDuzenle('${g.id}',${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        ${(x.tarih || '').slice(0, 7) <= buAy && baslamis ? '' : `<button type="button" onclick="ekGiderTutarSil('${g.id}',${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>`}</span></div>`
        )
        .join('')}
      <button class="btn btn-sm btn-ghost" style="width:100%;margin-top:6px;" onclick="ekGiderTutarEkle('${g.id}')">+ Tutar değişikliği ekle</button>
    </div>`;
    })
    .join('');
}
export async function ekGiderKaydetListe(liste) {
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
      liste
    );
    await giderAyarlariniOnbellekleYukle();
    renderEkGiderListe();
    renderAll();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
let EKG_MOD = null,
  EKG_ID = null,
  EKG_IDX = null;
/** @param {string} mod @param {string} baslik */
function ekGiderForm(mod, baslik, alanlar) {
  EKG_MOD = mod;
  document.getElementById('ekg-baslik').textContent = baslik;
  document.getElementById('ekg-ad-alan').style.display = alanlar.ad ? 'block' : 'none';
  document.getElementById('ekg-tarih-alan').style.display = alanlar.tutar ? 'block' : 'none';
  document.getElementById('ekg-bol-alan').style.display = alanlar.tutar ? 'block' : 'none';
  document.getElementById('ekg-tutar-alan').style.display = alanlar.tutar ? 'block' : 'none';
  document.getElementById('ekg-not').style.display = alanlar.tutar ? 'block' : 'none';
  openModal('m-ek-gider');
}
export function ekGiderYeni() {
  EKG_ID = null;
  EKG_IDX = null;
  document.getElementById('ekg-ad').value = '';
  document.getElementById('ekg-tarih').value = bugunTarih();
  document.getElementById('ekg-tutar').value = '';
  document.getElementById('ekg-bol').checked = false;
  ekGiderForm('yeni', 'Yeni Ek Gider', { ad: true, tutar: true });
}
export function ekGiderTutarEkle(id) {
  EKG_ID = id;
  EKG_IDX = null;
  document.getElementById('ekg-tarih').value = bugunTarih();
  document.getElementById('ekg-tutar').value = '';
  {
    const g = ekGiderlerListe().find(x => x.id === id);
    const l = ((g && g.gecmis) || []).slice().sort((a, b) => (a.tarih || '').localeCompare(b.tarih || ''));
    document.getElementById('ekg-bol').checked = l.length ? bolKayitDeger('ek', l[l.length - 1]) : false;
  }
  ekGiderForm('tutar', 'Tutar Değişikliği Ekle', { ad: false, tutar: true });
}
export function ekGiderTutarDuzenle(id, i) {
  const g = ekGiderlerListe().find(x => x.id === id);
  const k = g && (g.gecmis || [])[i];
  if (!k) return;
  EKG_ID = id;
  EKG_IDX = i;
  document.getElementById('ekg-tarih').value = k.tarih;
  document.getElementById('ekg-tutar').value = k.tutar;
  document.getElementById('ekg-bol').checked = bolKayitDeger('ek', k);
  ekGiderForm('tutar', 'Tutarı Düzenle', { ad: false, tutar: true });
}
export function ekGiderAdDuzenle(id) {
  const g = ekGiderlerListe().find(x => x.id === id);
  if (!g) return;
  EKG_ID = id;
  EKG_IDX = null;
  document.getElementById('ekg-ad').value = g.ad;
  ekGiderForm('ad', 'Gider Adını Değiştir', { ad: true, tutar: false });
}
export async function ekGiderKaydet() {
  const kopya = JSON.parse(JSON.stringify(ekGiderlerListe()));
  if (EKG_MOD === 'yeni' || EKG_MOD === 'ad') {
    const ad = document.getElementById('ekg-ad').value.trim();
    if (!ad) {
      alert('Lütfen gider adını yaz.');
      return;
    }
    if (EKG_MOD === 'ad') {
      const g = kopya.find(x => x.id === EKG_ID);
      if (g) g.ad = ad;
    }
  }
  if (EKG_MOD === 'yeni' || EKG_MOD === 'tutar') {
    const tarih = document.getElementById('ekg-tarih').value;
    if (!tarih) {
      alert('Lütfen bir tarih seç.');
      return;
    }
    const ts = document.getElementById('ekg-tutar').value,
      tutar = parseFloat(ts);
    if (ts === '' || isNaN(tutar) || tutar < 0) {
      alert('Lütfen geçerli bir tutar gir (bitirmek için 0).');
      return;
    }
    if (EKG_MOD === 'yeni') {
      kopya.push({
        id: 'eg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        ad: document.getElementById('ekg-ad').value.trim(),
        gecmis: [{ tarih, tutar, bol: document.getElementById('ekg-bol').checked }]
      });
    } else {
      const g = kopya.find(x => x.id === EKG_ID);
      if (!g) return;
      g.gecmis = (g.gecmis || []).filter((x, i) => i !== EKG_IDX && x.tarih !== tarih);
      g.gecmis.push({ tarih, tutar, bol: document.getElementById('ekg-bol').checked });
    }
  }
  closeModal('m-ek-gider');
  await ekGiderKaydetListe(kopya);
}
export async function ekGiderTutarSil(id, i) {
  const eski = JSON.parse(JSON.stringify(ekGiderlerListe())),
    yeni = JSON.parse(JSON.stringify(eski));
  const g = yeni.find(x => x.id === id);
  if (!g) return;
  if ((g.gecmis[i].tarih || '').slice(0, 7) <= ekGiderBuAy() && ekGiderBaslamisMi(g)) {
    alert('Geçmiş aya işlemiş tutar kaydı silinemez. Düzeltmek için kaydı düzenle ya da yeni tarihli bir kayıt ekle.');
    return;
  }
  g.gecmis.splice(i, 1);
  await ekGiderKaydetListe(yeni);
  geriAlBildirimi('Tutar kaydı silindi', () => ekGiderKaydetListe(eski));
}
export async function ekGiderSil(id) {
  const eski = JSON.parse(JSON.stringify(ekGiderlerListe()));
  const g = eski.find(x => x.id === id);
  if (!g) return;
  if (ekGiderBaslamisMi(g)) {
    alert(
      'Bu gider düşmeye başladığı için silinemez. Bitirmek için, bitmesini istediğin tarihten itibaren 0 ₺ olan bir tutar kaydı ekle.'
    );
    return;
  }
  confirm_(
    'Gider silinsin mi?',
    '"' + g.ad + '" ve tüm tutar geçmişi silinir; geçmiş aylardaki giderlerden de kalkar.',
    async () => {
      await ekGiderKaydetListe(eski.filter(x => x.id !== id));
      geriAlBildirimi('Gider silindi', () => ekGiderKaydetListe(eski));
    }
  );
}
