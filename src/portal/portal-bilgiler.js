import { S } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';
import { RENK_BAR } from '../ortak/renkler.js';

/** @param {Ogrenci} og @param {HTMLElement} el */
export function renderPortalBilgiler(el, og) {
  const siniflar = S.siniflar.filter(si => (si.kayitlar || []).some(k => k.ogrenciId === og.id));

  // Kayıt detayları (tip, paket durumu)
  const kayitDetaylari = siniflar.map(si => {
    const kayit = (si.kayitlar || []).find(k => k.ogrenciId === og.id);
    return { si, kayit };
  });

  let html = ``;

  // Kayıtlı sınıflar
  if (siniflar.length) {
    html += `<div class="portal-card" style="margin-bottom:var(--bosluk,4px);">
      <div style="font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:12px;">${t('kayitli_siniflar')}</div>
      ${kayitDetaylari
        .map(({ si, kayit }, idx) => {
          const renk = RENK_BAR[idx % RENK_BAR.length];
          const tip = kayit?.tip === 'paket' ? t('paket') : t('tek_ders');
          const donduruldu = kayit?.donduruldu;
          return `<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);">
          <div style="width:4px;height:40px;border-radius:2px;background:${renk};box-shadow:0 0 6px ${renk};flex-shrink:0;"></div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:14px;font-weight:600;">${si.ad}</div>
            <div style="font-size:12px;color:var(--text3);margin-top:2px;">${si.gun} · ${si.saat}</div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <span class="badge ${donduruldu ? 'badge-gray' : 'badge-cyan'}" style="font-size:11px;">${donduruldu ? t('donduruldu') : tip}</span>
          </div>
        </div>`;
        })
        .join('')}
    </div>`;
  } else {
    html += `<div class="portal-card" style="margin-bottom:var(--bosluk,4px);text-align:center;padding:24px;">
      <div style="font-size:13px;color:var(--text3);">${t('henuz_sinif_kaydi_yok')}</div>
    </div>`;
  }

  // Not varsa göster
  if (og.not) {
    html += `<div class="portal-card" style="margin-bottom:var(--bosluk,4px);background:var(--amberbg);border-color:#fbbf2430;">
      <div style="font-size:11px;font-weight:600;color:var(--amber);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px;">${t('ogretmen_notu')}</div>
      <div style="font-size:13px;color:var(--text2);line-height:1.5;">${og.not}</div>
    </div>`;
  }

  el.innerHTML = html;
}
