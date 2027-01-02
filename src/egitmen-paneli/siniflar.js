import { t } from '../dil/ceviri.js';
import { egSinifRenk } from './ogrenciler.js';
import { EG, EG_ACIK } from './durum.js';
import { egAd, egAdSirala, egAvatar, egCins, egDurumRozet, egPasifMi, egTelHtml } from './ogrenci-satiri.js';
import { egEsc } from '../ortak/metin.js';

/** @param {HTMLElement} el */
export function egRenderSiniflar(el) {
  if (!EG.siniflar.length) {
    el.innerHTML =
      '<div class="portal-card" style="text-align:center;color:var(--text3);">' + t('eg_sinif_yok') + '</div>';
    return;
  }
  el.innerHTML = [...EG.siniflar]
    .sort((a, b) => (a.durum === 'pasif') - (b.durum === 'pasif') || a.ad.localeCompare(b.ad, 'tr'))
    .map(si => {
      const ogler = EG.ogrenciler
        .map(o => ({
          o,
          k: (o.siniflar || []).find((/** @type {YoklamaKisisi} */ x) => x.id === si.id)
        }))
        .filter(x => x.k && x.k.kayitli && !egPasifMi(x.o, x.k))
        .sort((a, b) => egAdSirala(a.o, b.o)); // sınıf listesinde pasif öğrenciler gösterilmez
      const aktifSayi = ogler.filter(x => !egPasifMi(x.o, x.k) && !x.o.asistan).length;
      const acik = !!EG_ACIK[si.id];
      const ortak = (si.egitmenAdlari || []).filter((/** @type {string} */ a) => a !== EG.egitmen.ad);
      return `<div class="odeme-sinif-grup" style="--grup-renk:${egSinifRenk(si.id)};${si.durum === 'pasif' ? 'opacity:.7;' : ''}">
      <div class="odeme-sinif-baslik" onclick="EG_ACIK['${si.id}']=!EG_ACIK['${si.id}'];egRender()">
        <div style="flex:1;min-width:0;"><div class="odeme-sinif-adi">${egEsc(si.ad)}</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px;">${egEsc(si.gun || '')} ${egEsc(si.saat || '')} · ${aktifSayi} ${t('eg_aktif_ogrenci')}${ortak.length ? ' · ' + t('eg_birlikte') + ': ' + egEsc(ortak.join(', ')) : ''}</div></div>
        ${si.durum === 'pasif' ? '<span class="badge badge-gray">' + t('eg_kapali') + '</span>' : `<button class="btn btn-cyan btn-sm" onclick="event.stopPropagation();egYoklamaAc('${si.id}')">✓ ${t('eg_yoklama')}</button>`}<span class="eg-chev ${acik ? 'acik' : ''}">⌄</span></div>
      ${acik ? '<div style="padding:2px 12px 12px;">' + (ogler.length ? ogler.map(({ o, k }) => `<div class="eg-ogsatir ${egCins(o)}">${egAvatar(o)}<div style="flex:1;min-width:0;">${egAd(o)}${egTelHtml(o)}</div>${egDurumRozet(o, k)}</div>`).join('') : '<div style="font-size:12px;color:var(--text3);">' + t('eg_kayitli_yok') + '</div>') + '</div>' : ''}
    </div>`;
    })
    .join('');
}
