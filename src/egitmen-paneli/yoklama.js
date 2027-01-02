import { LC, t } from '../dil/ceviri.js';
import { egSinifRenk } from './ogrenciler.js';
import { egBugun } from './ozel-dersler.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { openModal } from '../ortak/pencere.js';
import { telafiAd } from '../takvim/ders-oturumlari.js';
import { EG } from './durum.js';
import { egApi } from './sunucu.js';
import { egEsc } from '../ortak/metin.js';
import { egAd, egAvatar } from './ogrenci-satiri.js';

// ── Eğitmen yoklaması: yönetim panelindeki yoklama ekranının aynısı; sunucu üzerinden, yalnızca bugün ve geçmiş ──
let EG_YOK = { sinifId: /** @type {string | null} */ (null), tarihler: /** @type {any[]} */ ([]) };
/** @param {string} sinifId */
export async function egYoklamaAc(sinifId) {
  EG_YOK.sinifId = sinifId;
  const si = EG.siniflar.find(x => x.id === sinifId);
  document.getElementById('m-kayit-islem-title').textContent = (si ? si.ad : '') + ' — ' + t('eg_yoklama');
  document.getElementById('m-kayit-islem-content').innerHTML =
    '<div style="padding:24px 0;text-align:center;color:var(--text3);">…</div>';
  openModal('m-kayit-islem');
  try {
    const d = await egApi('e_yoklama_liste', { sinifId });
    EG_YOK.tarihler = d.tarihler || [];
    egYoklamaListeCiz();
  } catch (e) {
    document.getElementById('m-kayit-islem-content').innerHTML =
      '<div style="padding:20px 0;text-align:center;color:var(--red,#ff6b6b);">' + egEsc(e.message) + '</div>';
  }
}
/** @param {unknown} ts */
const egYokTarihFmt = ts => {
  try {
    return new Date(ts + 'T00:00:00').toLocaleDateString(LC(), { weekday: 'long', day: 'numeric', month: 'long' });
  } catch (e) {
    return ts;
  }
};
export function egYoklamaListeCiz() {
  const si = EG.siniflar.find(x => x.id === EG_YOK.sinifId);
  document.getElementById('m-kayit-islem-title').textContent = (si ? si.ad : '') + ' — ' + t('eg_yoklama');
  const bugun = egBugun();
  const h = EG_YOK.tarihler
    .map((x, i) => {
      const g = x.gelenler.length,
        n = x.ogrenciler.length;
      return `<div class="card" style="padding:0;margin-bottom:8px;overflow:hidden;cursor:pointer;" onclick="egYoklamaGun(${i})"><div style="height:3px;background:${egSinifRenk(EG_YOK.sinifId)};"></div>
      <div style="display:flex;align-items:center;gap:8px;padding:12px 14px;"><div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:14px;">${egYokTarihFmt(x.tarih)}${x.tarih === bugun ? ' <span style="font-size:11px;color:var(--cyan);">· ' + t('bugun') + '</span>' : ''}</div>
      ${x.telafi ? `<div style="font-size:11px;font-weight:600;color:var(--green);margin-top:2px;">⏱ ${telafiAd()}${x.saat ? ' ' + egEsc(x.saat) : ''}</div>` : ''}
      ${x.kaydeden ? `<div style="font-size:11px;color:var(--text3);margin-top:2px;">📝 ${egEsc(x.kaydeden)}</div>` : ''}</div>
      <span class="badge ${x.alindi ? (g === n ? 'badge-green' : 'badge-amber') : 'badge-gray'}">${x.alindi ? g + '/' + n : t('yoklama_henuz_alinmadi')}</span><span class="chev-btn">›</span></div></div>`;
    })
    .join('');
  document.getElementById('m-kayit-islem-content').innerHTML =
    `<div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('eg_yoklama_not')}</div>` +
    (h || `<div style="text-align:center;color:var(--text3);padding:20px 0;">${t('eg_yoklama_yok')}</div>`);
}
/** @param {number} i @param {any} [duzenle] */
export function egYoklamaGun(i, duzenle) {
  const x = EG_YOK.tarihler[i];
  if (!x) return;
  const si = EG.siniflar.find(s => s.id === EG_YOK.sinifId);
  document.getElementById('m-kayit-islem-title').textContent =
    (si ? si.ad : '') + ' — ' + egYokTarihFmt(x.tarih) + (x.telafi ? ' · ' + telafiAd() : '');
  const gelen = new Set(x.gelenler);
  const geri = `<button class="btn btn-ghost" style="width:100%;margin-top:8px;" onclick="egYoklamaListeCiz()">‹ ${t('eg_geri')}</button>`;
  if (x.alindi && !duzenle) {
    document.getElementById('m-kayit-islem-content').innerHTML =
      `<div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('eg_yoklama_alindi')}</div>
      ${x.kaydeden ? `<div style="font-size:11.5px;color:var(--text2);margin:-6px 0 12px;">📝 ${egEsc(x.kaydeden)}</div>` : ''}
      ${x.ogrenciler
        .map((/** @type {Ogrenci} */ og) => {
          const geldi = gelen.has(og.id);
          return `<div style="display:flex;align-items:center;gap:10px;padding:12px 10px;margin-bottom:7px;border-radius:var(--radius-sm);background:${geldi ? '#34d39922' : '#ff6b6b22'};border:1.5px solid ${geldi ? '#34d399' : '#ff6b6b'};">
        ${egAvatar(og)}<span style="flex:1;font-size:14px;font-weight:600;color:${geldi ? '#34d399' : '#ff6b6b'};">${egAd(og)}</span>
        <span style="width:26px;height:26px;border-radius:50%;background:${geldi ? '#34d399' : '#ff6b6b'};color:#0d0d14;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:800;flex-shrink:0;">${geldi ? '✓' : '✕'}</span></div>`;
        })
        .join('')}
      <button class="btn btn-ghost" style="width:100%;margin-top:10px;" onclick="egYoklamaGun(${i},true)">✎ ${t('duzenle')}</button>${geri}`;
    return;
  }
  document.getElementById('m-kayit-islem-content').innerHTML =
    `<div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('yoklama_al_aciklama')}</div>
    ${x.ogrenciler.map((/** @type {Ogrenci} */ og) => `<label class="eg-check-row" style="padding:11px 2px;"><input type="checkbox" class="egy-cb" value="${og.id}" ${gelen.has(og.id) ? 'checked' : ''}/>${egAvatar(og)}<span style="flex:1;">${egAd(og)}</span></label>`).join('')}
    <button class="btn btn-accent" style="width:100%;margin-top:14px;" id="egy-kaydet" onclick="egYoklamaKaydet(${i})">✓ ${t('yoklama_al_buton')}</button>${geri}`;
}
/** @param {string | number} i */
export async function egYoklamaKaydet(i) {
  const x = EG_YOK.tarihler[i];
  if (!x) return;
  const btn = document.getElementById('egy-kaydet');
  if (btn) btn.disabled = true;
  const gelenler = [...document.querySelectorAll('.egy-cb')].filter(c => c.checked).map(c => c.value);
  try {
    await egApi('e_yoklama_kaydet', { sinifId: EG_YOK.sinifId, tarih: x.tarih, ders: x.ders || '', gelenler });
    const d = await egApi('e_yoklama_liste', { sinifId: EG_YOK.sinifId });
    EG_YOK.tarihler = d.tarihler || [];
    const j = EG_YOK.tarihler.findIndex(z => z.tarih === x.tarih && (z.ders || '') === (x.ders || ''));
    toastGoster('✓ ' + t('yoklama_kaydedildi'));
    if (j >= 0) egYoklamaGun(j);
    else egYoklamaListeCiz();
  } catch (e) {
    alert(e.message);
    if (btn) btn.disabled = false;
  }
}
