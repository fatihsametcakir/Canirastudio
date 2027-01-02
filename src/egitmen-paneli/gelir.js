import { ekraniCiz } from '../cekirdek/cizim.js';
import { LC, t } from '../dil/ceviri.js';
import { egBugun } from './ozel-dersler.js';
import { EG, EG_GELIR_OFS, ata_EG_GELIR_OFS } from './durum.js';
import { egEsc } from '../ortak/metin.js';

// ── Gelir: yalnızca kendi payı, dönem dönem (geçmiş ve gelecek) ──
// Eğitmenin özel ders payı: ay bazlı, paket tutarı + kendi yüzdesi + payı (yalnız kendi paketleri)
let EG_OZEL_AY = null;
/** @param {number} d */
export function egOzelAyDegis(d) {
  const og = EG.ozelGelir;
  if (!og) return;
  const dt = new Date((EG_OZEL_AY || egBugun().slice(0, 7)) + '-01T00:00:00');
  dt.setMonth(dt.getMonth() + d);
  EG_OZEL_AY = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
  ekraniCiz('egitmen-paneli');
}
// Eğitmen Gelir: dönem ödeme durumu (sunucu functions/eg-odeme.js ile aynı alanlar)
/** @param {PanelDonemi} d */
function egDonemDurumHtml(d) {
  if (!d || (EG.egitmen && EG.egitmen.basEgitmen) || !(d.pay > 0)) return '';
  /** @param {number | undefined} n */
  const para = n => Math.abs(n || 0).toLocaleString(LC()) + ' ₺';
  let gun = '';
  try {
    const x = new Date(d.bitis + 'T00:00:00');
    x.setDate(x.getDate() + 1);
    gun = x.toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
  } catch (e) {}
  let h = '';
  if (d.durum === 'odendi') h = `<span class="eg-dd eg-dd-ok">✓ ${t('eg_odendi')}</span>`;
  else if (d.durum === 'bekliyor')
    h = `<span class="eg-dd eg-dd-bek">${t('eg_odeme_bekliyor')}</span><span class="eg-dd-gun">${t('eg_odeme_gunu')}: ${gun}</span>`;
  else if (gun) h = `<span class="eg-dd-gun">${t('eg_odeme_gunu')}: ${gun}</span>`;
  let f = '';
  if (d.durum === 'odendi' && typeof d.fark === 'number' && Math.abs(d.fark) >= 1) {
    f = `<div class="eg-dd-fark">⚠ ${t('eg_fark_baslik')}: ${t('eg_odenen')} ${para(d.odenen)} → ${t('eg_simdi')} ${para(d.pay)}. ${t(d.fark > 0 ? 'eg_fark_eksik' : 'eg_fark_fazla').replace('{n}', para(d.fark))}</div>`;
  }
  return `<div class="eg-dd-satir">${h}</div>${f}`;
}
function egOzelGelirHtml() {
  const og = EG.ozelGelir;
  if (!og) return '';
  /** @param {number} n */
  const para = n => (n || 0).toLocaleString(LC()) + ' ₺';
  const buAy = egBugun().slice(0, 7);
  const ay = EG_OZEL_AY || buAy;
  const enEski = og.aylar.length ? og.aylar[og.aylar.length - 1].ay : buAy;
  const g = og.aylar.find(x => x.ay === ay) || { tutar: 0, pay: 0, satirlar: [] };
  const ayAd = new Date(ay + '-01T00:00:00').toLocaleDateString(LC(), { month: 'long', year: 'numeric' });
  /** @param {unknown} ts */
  const fmtT = ts => {
    try {
      return new Date(ts + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
    } catch (e) {
      return ts;
    }
  };
  return `<div style="font-size:12px;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin:18px 0 8px;">🎓 ${t('eg_ozel_payim')}</div>
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
      <button class="btn btn-ghost btn-sm" ${ay <= enEski ? 'disabled' : ''} onclick="egOzelAyDegis(-1)">‹</button>
      <div style="font-size:14px;font-weight:600;">${ayAd}</div>
      <button class="btn btn-ghost btn-sm" ${ay >= buAy ? 'disabled' : ''} onclick="egOzelAyDegis(1)">›</button>
    </div>
    <div class="portal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:13px;color:var(--text2);">${t('eg_paket_tutari')}</span><span style="font-weight:600;">${para(g.tutar)}</span></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;border-top:1px solid var(--border2);padding-top:8px;"><span style="font-weight:700;">${egEsc(EG.egitmen.ad || '')} (%${og.pct})</span><span style="font-size:18px;font-weight:700;color:var(--green);">${para(g.pay)}</span></div>
    </div>
    ${g.satirlar.map(x => `<div class="portal-card" style="padding:10px 14px;"><div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:13.5px;">${egEsc(x.ogrenci)}</div><div style="font-size:11.5px;color:var(--text3);">${fmtT(x.tarih)} · ${para(x.tutar)}</div></div><div style="font-weight:700;color:var(--green);">${para(x.pay)}</div></div></div>`).join('')}`;
}
/** @param {HTMLElement} el */
export function egRenderGelir(el) {
  const g = EG.gelir;
  const ozelH = egOzelGelirHtml();
  if (!g || !(g.siniflar || []).length) {
    el.innerHTML =
      ozelH || '<div class="portal-card" style="text-align:center;color:var(--text3);">' + t('eg_gelir_yok') + '</div>';
    return;
  }
  const tumIdx = g.siniflar.flatMap(k => k.donemler.map((/** @type {PanelDonemi} */ d) => d.i - k.guncelIdx));
  const min = Math.min(...tumIdx),
    max = Math.max(...tumIdx);
  ata_EG_GELIR_OFS(Math.max(min, Math.min(max, EG_GELIR_OFS)));
  const ofs = EG_GELIR_OFS;
  const etiket =
    ofs === 0 ? t('eg_bu_donem') : ofs > 0 ? ofs + ' ' + t('eg_donem_sonra') : -ofs + ' ' + t('eg_donem_once');
  const satirlar = g.siniflar
    .map(k => ({
      k,
      d: k.donemler.find((/** @type {PanelDonemi} */ x) => x.i === k.guncelIdx + ofs)
    }))
    .filter(x => x.d);
  const toplam = satirlar.reduce((/** @type {number} */ s, x) => s + (x.d.pay || 0), 0);
  /** @param {Tarih} ts */
  const fmtTarih = ts => {
    try {
      return new Date(ts + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' });
    } catch (e) {
      return ts;
    }
  };
  /** @param {number} n */
  const para = n => (n || 0).toLocaleString(LC()) + ' ₺';
  el.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
      <button class="btn btn-ghost btn-sm" ${ofs <= min ? 'disabled' : ''} onclick="EG_GELIR_OFS--;egRender()">‹</button>
      <div style="font-size:14px;font-weight:600;">${etiket}</div>
      <button class="btn btn-ghost btn-sm" ${ofs >= max ? 'disabled' : ''} onclick="EG_GELIR_OFS++;egRender()">›</button>
    </div>
    <div class="portal-card" style="background:linear-gradient(135deg,var(--greenbg),transparent);border-color:#34d39940;">
      <div style="font-size:11px;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;">${t('eg_toplam_payim')}</div>
      <div style="font-size:28px;font-weight:700;color:var(--green);margin-top:4px;">${para(toplam)}</div>
      ${ofs > 0 ? `<div style="font-size:11px;color:var(--text3);margin-top:4px;">${t('eg_tahmini')}</div>` : ''}
    </div>
    ${satirlar
      .map(
        ({ k, d }) => `<div class="portal-card"><div style="display:flex;align-items:center;gap:8px;">
      <div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:14px;">${egEsc(k.ad)}</div>
      <div style="font-size:11.5px;color:var(--text3);margin-top:2px;">${d.i + 1}. ${t('eg_donem')} · ${fmtTarih(d.bas)} – ${fmtTarih(d.bitis)}</div></div>
      <div style="font-weight:700;color:${d.pay > 0 ? 'var(--green)' : 'var(--text3)'};">${para(d.pay)}</div></div>${egDonemDurumHtml(d)}</div>`
      )
      .join('')}
    ${ozelH}
    <div style="font-size:11px;color:var(--text3);line-height:1.5;margin-top:4px;">${t('eg_gelir_not')}${g.guncelleme ? ' ' + t('eg_son_guncelleme') + ': ' + new Date(g.guncelleme).toLocaleDateString(LC(), { day: 'numeric', month: 'long' }) : ''}</div>`;
}
