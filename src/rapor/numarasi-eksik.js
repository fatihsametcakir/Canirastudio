import { ogrenciAdet, waHtmlEsc } from '../ortak/metin.js';
import { S } from '../cekirdek/durum.js';
import { L3, t } from '../dil/ceviri.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { telGecerliMi } from '../ortak/whatsapp-dugmesi.js';
import { pasifOgrenciSinifAdlari } from '../ogrenci/eski-sinif-adlari.js';
import { openRaporSayfa } from '../ortak/tam-sayfa.js';

// ── NUMARASI EKSİK ÖĞRENCİLER (Veri Yönetimi) ─────────────────
let TEL_EKSIK_TAB = 'aktif',
  TEL_EKSIK_ACIK = new Set();
/** @param {string} durum */
function telEksikGrupla(durum) {
  const gruplar = {};
  S.ogrenciler
    .filter(o => !o.asistan && ((o.durum || 'aktif') === 'aktif') === (durum === 'aktif') && !telGecerliMi(o.tel))
    .forEach(og => {
      let adlar =
        durum === 'pasif'
          ? pasifOgrenciSinifAdlari(og)
          : S.siniflar.filter(si => (si.kayitlar || []).some(k => k.ogrenciId === og.id)).map(si => si.ad);
      if (!adlar.length)
        adlar = [
          S.ozelPaketler.some(p => p.ogrenciId === og.id) || og.sadeceOzelDers ? t('sadece_ozel_ders') : t('sinifsiz')
        ];
      adlar.forEach(ad => {
        (gruplar[ad] = gruplar[ad] || []).push(og);
      });
    });
  return Object.keys(gruplar)
    .sort((a, b) => a.localeCompare(b, 'tr'))
    .map(ad => ({
      ad,
      ogrenciler: gruplar[ad].sort((/** @type {Ogrenci} */ a, /** @type {Ogrenci} */ b) =>
        (a.ad + (a.soyad || '')).localeCompare(b.ad + (b.soyad || ''), 'tr')
      )
    }));
}
/** @param {string} durum */
function telEksikSayi(durum) {
  return new Set(telEksikGrupla(durum).flatMap(g => g.ogrenciler.map(o => o.id))).size;
}
export function openTelEksikRapor() {
  TEL_EKSIK_TAB = 'aktif';
  TEL_EKSIK_ACIK = new Set();
  openRaporSayfa('tel-eksik', 'tel_eksik_btn', renderTelEksik);
}
/** @param {string} tab */
export function telEksikTabSec(tab) {
  TEL_EKSIK_TAB = tab;
  renderTelEksik();
}
/** @param {unknown} key */
export function toggleTelEksikGrup(key) {
  if (TEL_EKSIK_ACIK.has(key)) TEL_EKSIK_ACIK.delete(key);
  else TEL_EKSIK_ACIK.add(key);
  const a = TEL_EKSIK_ACIK.has(key),
    body = document.getElementById('tel-eksik-body-' + key),
    chev = document.getElementById('tel-eksik-chev-' + key);
  if (body) body.classList.toggle('open', a);
  if (chev) chev.classList.toggle('open', a);
}
export function renderTelEksik() {
  const el = document.getElementById('tel-eksik-content');
  if (!el) return;
  const ta = document.getElementById('tel-eksik-tab-aktif'),
    tp = document.getElementById('tel-eksik-tab-pasif');
  ta.textContent = t('filter_aktif') + ' (' + telEksikSayi('aktif') + ')';
  tp.textContent = t('filter_pasif') + ' (' + telEksikSayi('pasif') + ')';
  ta.classList.toggle('active', TEL_EKSIK_TAB === 'aktif');
  tp.classList.toggle('active', TEL_EKSIK_TAB === 'pasif');
  /** @param {unknown} ad */
  const _tur = ad =>
    ad === t('sinifsiz') || ad === t('sadece_ozel_ders')
      ? 2
      : S.siniflar.some(x => x.ad === ad && x.durum !== 'pasif')
        ? 0
        : 1;
  const gruplar = telEksikGrupla(TEL_EKSIK_TAB)
    .map(g => Object.assign(g, { tur: _tur(g.ad) }))
    .sort((a, b) => a.tur - b.tur);
  if (!gruplar.length) {
    el.innerHTML =
      '<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">' +
      t('tel_eksik_yok') +
      '</div></div>';
    return;
  }
  const _ikili = new Set(gruplar.map(x => x.tur)).size > 1;
  const _turAd = [
    L3('Açık sınıflar', 'Active classes', 'Активные группы'),
    L3('Kapalı ve eski sınıflar', 'Closed and former classes', 'Закрытые и прежние группы'),
    L3('Diğer', 'Other', 'Другое')
  ];
  const st = el.scrollTop;
  el.innerHTML = gruplar
    .map((g, idx) => {
      const key = TEL_EKSIK_TAB + '_' + idx,
        acik = TEL_EKSIK_ACIK.has(key);
      const sinifObj = S.siniflar.find(si => si.ad === g.ad);
      const renk = sinifObj
        ? RENK_BAR[S.siniflar.indexOf(sinifObj) % RENK_BAR.length] || 'var(--border2)'
        : 'var(--border2)';
      const _bh =
        _ikili && (idx === 0 || gruplar[idx - 1].tur !== g.tur)
          ? `<div class="pasif-bolum-baslik">${_turAd[g.tur]} · ${gruplar.filter(x => x.tur === g.tur).length}</div>`
          : '';
      return (
        _bh +
        `<div class="odeme-sinif-grup">
      <div class="odeme-sinif-baslik" onclick="toggleTelEksikGrup('${key}')" style="--grup-renk:${renk};">
        <div><div class="odeme-sinif-adi">${waHtmlEsc(g.ad)}</div><div style="display:flex;gap:5px;margin-top:3px;"><span class="badge badge-amber" style="font-size:10px;">${ogrenciAdet(g.ogrenciler.length)}</span></div></div>
        <span class="odeme-sinif-chevron${acik ? ' open' : ''}" id="tel-eksik-chev-${key}">›</span>
      </div>
      <div class="odeme-sinif-body${acik ? ' open' : ''}" id="tel-eksik-body-${key}">
        ${g.ogrenciler
          .map(
            (
              /** @type {Ogrenci} */ og
            ) => `<div onclick="openOgrenciModal('${og.id}')" style="display:flex;align-items:center;gap:10px;padding:10px 11px;margin-bottom:7px;border-radius:var(--radius-sm);background:var(--surface2);border:1px solid var(--border);cursor:pointer;">
          <div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc(og.ad + ' ' + (og.soyad || ''))}</div><div style="font-size:11px;color:var(--amber);">${og.tel ? waHtmlEsc(og.tel) + ' · ' + t('tel_gecersiz_kisa') : t('tel_yok_kisa')}</div></div>
          <span style="color:var(--cyan);font-size:12px;">✎ ${t('btn_duzenle_kisa')}</span></div>`
          )
          .join('')}
      </div>
    </div>`
      );
    })
    .join('');
  el.scrollTop = st;
}
