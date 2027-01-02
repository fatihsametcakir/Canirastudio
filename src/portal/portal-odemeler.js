import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { LC, t } from '../dil/ceviri.js';
import { ogDonemNoG } from '../hesap/ogrenci-donemleri.js';

/** @param {Ogrenci} og @param {HTMLElement} el */
export async function renderPortalOdemeler(el, og) {
  const odemeler = S.odemeler
    .filter(o => o.ogrenciId === og.id)
    .sort((a, b) => (b.olusturma || 0) - (a.olusturma || 0));
  const toplam = odemeler.reduce((s, o) => s + (o.tutar || 0), 0);
  const obHtml = ''; // IBAN/QR ile ödeme alınmıyor: ödeme bilgileri kaldırıldı
  let html = `${obHtml}<div class="portal-card" style="background:linear-gradient(135deg,#a78bfa18,#a78bfa08);border-color:#a78bfa30;margin-bottom:14px;">
    <div style="font-size:11px;color:var(--text3);margin-bottom:2px;text-transform:uppercase;letter-spacing:.08em;">${t('toplam_odeme')}</div>
    <div style="font-family:Inter,sans-serif;font-size:26px;font-weight:600;color:var(--purple);">${toplam.toLocaleString(LC())} ₺</div>
    <div style="font-size:12px;color:var(--text3);margin-top:2px;">${odemeler.length} ${t('kayit')}</div>
  </div>`;

  if (!odemeler.length) {
    html +=
      '<div class="empty" style="padding:32px 0;"><div class="empty-text">' +
      t('henuz_odeme_kaydi_yok') +
      '</div></div>';
  } else {
    html += odemeler
      .map(od => {
        const si = S.siniflar.find(s => s.id === od.sinifId);
        return `<div class="portal-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span style="font-family:Inter,sans-serif;font-size:19px;font-weight:600;color:var(--green);">${(od.tutar || 0).toLocaleString(LC())} ₺</span>
          <span class="badge badge-amber" style="font-size:11px;">${od.yontem || '—'}</span>
        </div>
        <div style="font-size:12px;color:var(--text3);">${formatDate(od.tarih)}${od.aylar && od.aylar.length ? ' · ' + [...new Set(od.aylar.map(a => ogDonemNoG(a, od.ogrenciId, od.sinifId)))].join(', ') : ''}</div>
        ${si ? `<div style="font-size:11px;color:var(--purple);margin-top:4px;">${si.ad}</div>` : ''}
        ${od.not ? `<div style="font-size:12px;color:var(--text2);margin-top:4px;border-top:1px solid var(--border);padding-top:6px;">${od.not}</div>` : ''}
      </div>`;
      })
      .join('');
  }

  el.innerHTML = html;
}
