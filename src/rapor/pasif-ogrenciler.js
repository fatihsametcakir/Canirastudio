import { ogrenciAdet, waHtmlEsc } from '../ortak/metin.js';
import { S } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { DEVAMSIZ_ACIK } from '../yoklama/devamsizlar.js';
import { pasifOgrenciSinifAdlari } from '../ogrenci/eski-sinif-adlari.js';
import { telGecerliMi, waBtnPopup } from '../ortak/whatsapp-dugmesi.js';

// ── PASİF ÖĞRENCİLER: sınıf gruplu liste, çoklu seçim, WhatsApp kampanya mesajı ──────────
export let DEVAMSIZ_SECIM = new Set();
export function pasifOgrencileriGrupla() {
  const gruplar = {};
  S.ogrenciler
    .filter(o => o.durum === 'pasif' && !o.asistan && !o.yildizli)
    .forEach(og => {
      const adlar = pasifOgrenciSinifAdlari(og);
      (adlar.length ? adlar : [t('sinifsiz')]).forEach(ad => {
        (gruplar[ad] = gruplar[ad] || []).push(og);
      });
    });
  /** @param {string} ad */
  const turDe = ad => (ad === t('sinifsiz') ? 2 : S.siniflar.some(x => x.ad === ad && x.durum !== 'pasif') ? 0 : 1);
  const sirali = Object.keys(gruplar)
    .map(ad => ({
      ad,
      tur: turDe(ad),
      kapali: turDe(ad) === 1,
      ogrenciler: gruplar[ad].sort((/** @type {Ogrenci} */ a, /** @type {Ogrenci} */ b) =>
        (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr')
      )
    }))
    .sort((a, b) => a.tur - b.tur || a.ad.localeCompare(b.ad, 'tr'));
  const tekil = new Map();
  sirali.forEach(g => g.ogrenciler.forEach(o => tekil.set(o.id, o)));
  return { gruplar: sirali, tekil: [...tekil.values()] };
}
/** @param {string} ogId @param {unknown} secili */
export function devamsizPasifSecimDegis(ogId, secili) {
  if (secili) DEVAMSIZ_SECIM.add(ogId);
  else DEVAMSIZ_SECIM.delete(ogId);
  renderDevamsizPasif();
}
/** @param {number} idx @param {boolean} secili */
export function devamsizPasifGrupSec(idx, secili) {
  const g = pasifOgrencileriGrupla().gruplar[idx];
  if (!g) return;
  g.ogrenciler.forEach(o => {
    if (secili) DEVAMSIZ_SECIM.add(o.id);
    else DEVAMSIZ_SECIM.delete(o.id);
  });
  renderDevamsizPasif();
}
/** @param {unknown} secili */
export function devamsizPasifTumunuSec(secili) {
  const { tekil } = pasifOgrencileriGrupla();
  tekil.forEach(o => {
    if (secili) DEVAMSIZ_SECIM.add(o.id);
    else DEVAMSIZ_SECIM.delete(o.id);
  });
  renderDevamsizPasif();
}
export function renderDevamsizPasif() {
  const el = document.getElementById('pasif-rapor-content');
  if (!el) return;
  const { gruplar, tekil } = pasifOgrencileriGrupla();
  // Artık pasif olmayan öğrencileri seçimden temizle
  const idler = new Set(tekil.map(o => o.id));
  DEVAMSIZ_SECIM.forEach(id => {
    if (!idler.has(id)) DEVAMSIZ_SECIM.delete(id);
  });
  if (!tekil.length) {
    el.innerHTML =
      '<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">' +
      t('pasif_ogrenci_yok') +
      '</div></div>';
    return;
  }
  const hepsiSecili = tekil.length > 0 && tekil.every(o => DEVAMSIZ_SECIM.has(o.id));
  const secilenSayi = DEVAMSIZ_SECIM.size;
  let html =
    '<div style="position:sticky;top:0;z-index:5;background:var(--surface);padding:8px 2px 10px;display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--border);margin-bottom:8px;">' +
    '<label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;flex:1;min-width:0;"><input type="checkbox" ' +
    (hepsiSecili ? 'checked' : '') +
    ' onchange="devamsizPasifTumunuSec(this.checked)" style="width:18px;height:18px;accent-color:var(--green);"/><span>' +
    t('tumunu_sec') +
    ' <span style="color:var(--text3);">(' +
    tekil.length +
    ')</span></span></label>' +
    '<button class="btn btn-sm" ' +
    (secilenSayi ? '' : 'disabled ') +
    'onclick="waKuyrukBaslat()" style="background:var(--greenbg);color:var(--green);border:1px solid #34d39940;font-weight:600;' +
    (secilenSayi ? '' : 'opacity:.45;') +
    '">📤 ' +
    t('secililere_gonder') +
    ' (' +
    secilenSayi +
    ')</button>' +
    '</div>';
  html += gruplar
    .map((g, idx) => {
      const key = 'pasif_' + idx;
      const acik = DEVAMSIZ_ACIK.has(key);
      const grupSecili = g.ogrenciler.every(o => DEVAMSIZ_SECIM.has(o.id));
      const sinifObj = S.siniflar.find(si => si.ad === g.ad);
      const grupRenk = sinifObj
        ? RENK_BAR[S.siniflar.indexOf(sinifObj) % RENK_BAR.length] || 'var(--border2)'
        : 'var(--border2)';
      const ikili = new Set(gruplar.map(x => x.tur)).size > 1;
      const turAd = [
        L3('Açık sınıflar', 'Active classes', 'Активные группы'),
        L3('Kapalı ve eski sınıflar', 'Closed and former classes', 'Закрытые и прежние группы'),
        L3('Sınıfsız', 'No class', 'Без группы')
      ];
      const baslikHtml =
        ikili && g.tur < 2 && (idx === 0 || gruplar[idx - 1].tur !== g.tur)
          ? `<div class="pasif-bolum-baslik">${turAd[g.tur]} · ${gruplar.filter(x => x.tur === g.tur).length}</div>`
          : '';
      return (
        baslikHtml +
        `<div class="odeme-sinif-grup">
      <div class="odeme-sinif-baslik" onclick="toggleDevamsizGrup('${key}')" style="--grup-renk:${grupRenk};">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <input type="checkbox" ${grupSecili ? 'checked' : ''} onclick="event.stopPropagation()" onchange="devamsizPasifGrupSec(${idx},this.checked)" style="width:18px;height:18px;accent-color:var(--green);flex-shrink:0;"/>
          <div><div class="odeme-sinif-adi">${waHtmlEsc(g.ad)}</div><div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;"><span class="badge badge-gray" style="font-size:10px;">${ogrenciAdet(g.ogrenciler.length)}</span></div></div>
        </div>
        <span class="odeme-sinif-chevron${acik ? ' open' : ''}" id="devamsiz-chev-${key}">›</span>
      </div>
      <div class="odeme-sinif-body${acik ? ' open' : ''}" id="devamsiz-body-${key}">
        ${g.ogrenciler
          .map((/** @type {Ogrenci} */ og) => {
            const sec = DEVAMSIZ_SECIM.has(og.id);
            const sinifMetni = pasifOgrenciSinifAdlari(og).join(', ');
            return `<div style="display:flex;align-items:center;gap:10px;padding:10px 11px;margin-bottom:7px;border-radius:var(--radius-sm);background:${sec ? 'var(--greenbg)' : 'var(--surface2)'};border:1px solid ${sec ? '#34d39950' : 'var(--border)'};">
            <input type="checkbox" ${sec ? 'checked' : ''} onchange="devamsizPasifSecimDegis('${og.id}',this.checked)" style="width:18px;height:18px;accent-color:var(--green);flex-shrink:0;"/>
            <div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc(og.ad + ' ' + (og.soyad || ''))}</div>${telGecerliMi(og.tel) ? '' : '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px;"><span style="font-size:11px;color:var(--amber);">' + t('tel_yok_kisa') + '</span></div>'}</div>
            ${waBtnPopup(og.tel, og.ad, sinifMetni, null, 'kampanya')}
          </div>`;
          })
          .join('')}
      </div>
    </div>`
      );
    })
    .join('');
  const scrollEl = el;
  const st = scrollEl.scrollTop;
  el.innerHTML = html;
  scrollEl.scrollTop = st;
}

// Başka modüllerden değiştirilebilen değerler
/** @param {Set<any>} v */
export function ata_DEVAMSIZ_SECIM(v) {
  return (DEVAMSIZ_SECIM = v);
}
