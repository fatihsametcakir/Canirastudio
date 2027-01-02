import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { LC, t } from '../dil/ceviri.js';
import { otTarihStr } from '../cekirdek/tarih.js';
import { yokAnaId } from '../takvim/ders-oturumlari.js';

/** @param {Ogrenci} og @param {HTMLElement} el */
export function renderPortalYoklama(el, og) {
  const siniflar = S.siniflar.filter(s => (s.kayitlar || []).some(k => k.ogrenciId === og.id));

  if (!siniflar.length) {
    el.innerHTML =
      '<div class="empty" style="padding:32px 0;"><div class="empty-text">' +
      t('henuz_sinif_kaydi_yok') +
      '</div></div>';
    return;
  }

  let html = '';
  siniflar.forEach(si => {
    const kayitlar = S.yoklamalar.filter(y => yokAnaId(y.sinifId) === si.id && y.ogrenciId === og.id),
      dersSay = new Set(kayitlar.map(y => y.sinifId + y.tarih)).size;
    const tarihler = [...new Set(kayitlar.map(y => y.tarih))].sort((a, b) => b.localeCompare(a));

    // Son 30 gün katılım
    const son30 = [];
    for (let i = 29; i >= 0; i--) {
      const d = simdikiZaman();
      d.setDate(d.getDate() - i);
      son30.push(otTarihStr(d));
    }
    const gelenGunler = new Set(tarihler);
    const son30Katilim = son30.filter(t => gelenGunler.has(t)).length;
    const pct = Math.round((son30Katilim / 30) * 100);
    const renk = pct >= 70 ? 'var(--green)' : pct >= 40 ? 'var(--amber)' : 'var(--accent)';

    html += `<div class="portal-card" style="margin-bottom:12px;">
      <div style="font-family:Inter,sans-serif;font-size:16px;font-weight:600;margin-bottom:4px;">${si.ad}</div>
      <div style="font-size:11px;color:var(--text3);margin-bottom:12px;">${si.gun} · ${si.saat}</div>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px;">
        <div style="font-size:12px;color:var(--text2);">${t('son_30_gun_katilim')}</div>
        <div style="font-size:16px;font-weight:600;color:${renk};">${son30Katilim}/30</div>
      </div>
      <div class="portal-yoklama-bar"><div class="portal-yoklama-fill" style="width:${pct}%;background:${renk};box-shadow:0 0 8px ${renk};"></div></div>
      <div style="font-size:12px;color:var(--text3);margin-top:10px;">${t('toplam')} ${dersSay} ${t('ders_katilimi')}</div>
      ${
        tarihler.length
          ? `<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:10px;">
        <div style="font-size:11px;color:var(--text3);margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em;">${t('son_katilimlar')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">
          ${tarihler
            .slice(0, 10)
            .map(t => {
              const d = new Date(t + 'T00:00:00');
              return `<span class="badge badge-purple" style="font-size:10px;">${d.toLocaleDateString(LC(), { day: 'numeric', month: 'long' })}</span>`;
            })
            .join('')}
          ${tarihler.length > 10 ? `<span class="badge badge-gray" style="font-size:10px;">+${tarihler.length - 10}</span>` : ''}
        </div>
      </div>`
          : ''
      }
    </div>`;
  });

  el.innerHTML = html;
}
