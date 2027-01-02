import { ekraniCiz } from '../cekirdek/cizim.js';
import { t } from '../dil/ceviri.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { EG, EG_ARA, EG_FILTRE, EG_OG_ACIK } from './durum.js';
import { egEsc } from '../ortak/metin.js';
import { egAd, egAdSirala, egAvatar, egCins, egDurumRozet, egPasifMi, egTelHtml } from './ogrenci-satiri.js';

/** @param {HTMLElement} el */
export function egRenderOgrenciler(el) {
  const ara = EG_ARA.toLocaleLowerCase('tr');
  /** @param {string} k @param {string} ad */
  const chip = (k, ad) =>
    `<button class="eg-chip ${EG_FILTRE === k ? 'active' : ''}" onclick="EG_FILTRE='${k}';egRender()">${ad}</button>`;
  let html = `<input class="eg-in" placeholder="🔍 ${t('eg_ara')}" value="${egEsc(EG_ARA)}" oninput="EG_ARA=this.value;egAraYenile()" style="margin-bottom:10px;"/>
    <div style="display:flex;gap:6px;margin-bottom:14px;">${chip('hepsi', t('eg_hepsi'))}${chip('aktif', t('eg_aktif_c'))}${chip('pasif', t('eg_pasif_c'))}</div><div id="eg-liste">`;
  html += egOgrenciListeHtml(ara) + '</div>';
  el.innerHTML = html;
}
/** @param {string | null} id */
export const egSinifRenk = id =>
  RENK_BAR[
    Math.max(
      0,
      EG.siniflar.findIndex(x => x.id === id)
    ) % RENK_BAR.length
  ];
/** @param {string} id @param {boolean} suAnAcik */
export function egOgKartToggle(id, suAnAcik) {
  EG_OG_ACIK[id] = !suAnAcik;
  ekraniCiz('egitmen-paneli');
}
export function egAraYenile() {
  const l = document.getElementById('eg-liste');
  if (l) l.innerHTML = egOgrenciListeHtml(EG_ARA.toLocaleLowerCase('tr'));
}
/** @param {string} ara */
function egOgrenciListeHtml(ara) {
  let html = '',
    toplam = 0;
  [...EG.siniflar]
    .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
    .forEach(si => {
      const satirlar = [];
      EG.ogrenciler.forEach(o => {
        const k = (o.siniflar || []).find((/** @type {YoklamaKisisi} */ x) => x.id === si.id);
        if (!k) return;
        const pasif = egPasifMi(o, k);
        if (EG_FILTRE === 'aktif' && pasif) return;
        if (EG_FILTRE === 'pasif' && !pasif) return;
        if (ara && !((o.ad || '') + ' ' + (o.soyad || '')).toLocaleLowerCase('tr').includes(ara)) return;
        satirlar.push({ o, k });
      });
      if (!satirlar.length) return;
      toplam += satirlar.length;
      satirlar.sort((a, b) => egAdSirala(a.o, b.o));
      const acik = ara ? true : EG_OG_ACIK[si.id] !== undefined ? EG_OG_ACIK[si.id] : EG.siniflar.length === 1; // tek sınıf: açık; çok sınıf: kapalı başlar, istenirse açılır
      html +=
        `<div class="odeme-sinif-grup" style="--grup-renk:${egSinifRenk(si.id)};"><div class="odeme-sinif-baslik" onclick="egOgKartToggle('${si.id}',${acik})"><div style="flex:1;min-width:0;"><span class="odeme-sinif-adi">${egEsc(si.ad)}</span> <span style="font-size:12px;color:var(--text2);font-weight:400;">· ${satirlar.length} ${t('eg_kisi')}</span></div><span class="eg-chev ${acik ? 'acik' : ''}">⌄</span></div>` +
        (acik
          ? '<div style="padding:2px 12px 12px;">' +
            satirlar
              .map(
                ({ o, k }) =>
                  `<div class="eg-ogsatir ${egCins(o)}">${egAvatar(o)}<div style="flex:1;min-width:0;">${egAd(o)}${egTelHtml(o)}</div>${egDurumRozet(o, k)}</div>`
              )
              .join('') +
            '</div>'
          : '') +
        '</div>';
    });
  return (
    html ||
    '<div class="portal-card" style="text-align:center;color:var(--text3);">' + t('eg_gosterilecek_yok') + '</div>'
  );
}
