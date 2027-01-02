import { S } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { t } from '../dil/ceviri.js';
import { PORTAL_TOKEN } from './durum.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';
import { waHtmlEsc } from '../ortak/metin.js';

/** @param {Ogrenci} og @param {HTMLElement} el */
export function renderPortalNot(el, og) {
  el.innerHTML = `<div class="portal-card" style="margin-bottom:12px;">
    <div style="font-size:14px;font-weight:600;margin-bottom:4px;">${t('egitime_not_gonder')}</div>
    <div style="font-size:13px;color:var(--text2);margin-bottom:14px;line-height:1.5;">${t('not_gonder_aciklama')}</div>
    <div class="field" style="margin-bottom:12px;">
      <label>${t('mesajiniz')}</label>
      <textarea id="portal-not-metin" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px 14px;color:var(--text);font-family:Inter,sans-serif;font-size:14px;outline:none;resize:none;height:110px;" placeholder="${t('mesajinizi_yazin')}"></textarea>
    </div>
    <button class="btn" style="width:100%;padding:13px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalNotGonder('${og.id}','${og.ad} ${og.soyad || ''}')">${t('gonder')}</button>
  </div>
  <div id="portal-onceki-notlar"></div>`;

  // Önceki notları yükle (sayfalama dahil, 300 sınırı yok)
  (PORTAL_TOKEN ? Promise.resolve(S._portalNotlar || []) : fsTumBelgeler('ogrenci_notlar'))
    .then(tumNotlar => {
      const notlar = tumNotlar
        .filter(n => n.ogrenciId === og.id)
        .sort((a, b) => b.olusturma - a.olusturma)
        .slice(0, 10);
      const notEl = document.getElementById('portal-onceki-notlar');
      if (!notEl) return;
      if (!notlar.length) {
        notEl.innerHTML = '';
        return;
      }
      notEl.innerHTML =
        `<div class="sec-title" style="margin-bottom:8px;">${t('gonderilen_notlar')}</div>` +
        notlar
          .map(
            n => `<div class="portal-not-item">
          <div style="font-size:13px;margin-bottom:4px;">${waHtmlEsc(n.mesaj)}</div>
          <div style="font-size:11px;color:var(--text3);">${formatDate(n.tarih)}</div>
        </div>`
          )
          .join('');
    })
    .catch(() => {});
}
