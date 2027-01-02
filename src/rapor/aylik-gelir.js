import { S } from '../cekirdek/durum.js';
import { ayDevamMi, ayLabel } from '../cekirdek/tarih.js';
import { LC, t } from '../dil/ceviri.js';
import { ayHesapla } from '../hesap/ay-hesabi.js';
import { ozelGelirKalemleri, ozelKalemKomisyon, ozelPaketAktifMi } from '../hesap/ozel-ders.js';
import { ayBilgiHazirla } from '../hesap/sinif-geliri.js';
import { openOdemeModal } from '../odeme/odeme-formu.js';
import { GELIR_ACIK } from '../odeme/odemeler-ekrani.js';
import { closeModal } from '../ortak/pencere.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { openOzelPaketModal } from '../ozel-ders/paket-formu.js';
import { openOzelOdemeModal } from '../ozel-ders/paket-odemesi.js';
import { SINIF_GUNLER, saatSiraDegeri } from '../sinif/siniflar-ekrani.js';
import { srRenk } from './gider-raporu.js';
import { ekGelirAdGoster, ekGelirlerListe } from '../hesap/ek-kalemler.js';
import { egEsc } from '../ortak/metin.js';

// Ayın sınıfları güne (Pazartesi → Pazar), sonra saate, sonra ada göre; günü bilinmeyen en sonda
/** @param {any[]} gruplar */
function gelirSinifSirala(gruplar) {
  /** @param {string} ad */
  const sira = ad => {
    const si = S.siniflar.find(x => x.ad === ad) || /** @type {Partial<Sinif>} */ ({});
    const g = SINIF_GUNLER.indexOf(/** @type {string} */ (si.gun));
    return [g < 0 ? 99 : g, saatSiraDegeri(si.saat)];
  };
  return Object.entries(gruplar)
    .map(x => /** @type {any[]} */ ([x, sira(x[0])]))
    .sort((a, b) => a[1][0] - b[1][0] || a[1][1] - b[1][1] || a[0][0].localeCompare(b[0][0], 'tr'))
    .map(x => x[0]);
}
/** @param {string} id */
export function toggleGelirSinif(id) {
  if (GELIR_ACIK.has(id)) GELIR_ACIK.delete(id);
  else GELIR_ACIK.add(id);
  renderGelir();
}
/** @param {Ay} key */
export function toggleGelirAy(key) {
  if (GELIR_ACIK.has(key)) GELIR_ACIK.delete(key);
  else GELIR_ACIK.add(key);
  const el = document.getElementById('gelir-detay-' + key);
  if (el) {
    el.classList.toggle('open', GELIR_ACIK.has(key));
    const hd = el.previousElementSibling,
      cv = hd && hd.querySelector('.chev-btn');
    if (cv) cv.style.transform = GELIR_ACIK.has(key) ? 'rotate(90deg)' : 'rotate(0deg)';
  }
}
export function renderGelir() {
  const el = document.getElementById('gelir-content');
  // Gelir = o ay KASAYA GİREN para. Ay listesi: tahsilat olan aylar.
  const _ayB = ayBilgiHazirla();
  const ayMap = {};
  const aySet = new Set();
  _ayB.forEach(b =>
    Object.keys(b.n).forEach(k => {
      if (Math.abs(b.n[k].toplam) > 0.5) aySet.add(k);
    })
  );
  ozelGelirKalemleri().forEach(p => {
    if (p.tarih) aySet.add(p.tarih.slice(0, 7));
  });
  ekGelirlerListe().forEach(g => {
    if (g.tarih && (Number(g.tutar) || 0) > 0) aySet.add(g.tarih.slice(0, 7));
  });
  aySet.forEach(key => {
    const hs = ayHesapla(key, _ayB);
    const gruplar = {};
    let adet = 0;
    const _devam = ayDevamMi(key);
    hs.siniflar.forEach(d => {
      if (d.sinifGelir !== 0 || _devam) {
        gruplar[d.si.ad] = d.sinifGelir;
        adet += /** @type {GelirKalemi[]} */ (d.kalemler).filter(x => !x.iade).length;
      }
    });
    ayMap[key] = { toplam: hs.toplamGelir, adet, gruplar, ozel: [], hesap: hs };
  });
  ozelGelirKalemleri().forEach(p => {
    if (!p.tarih) return;
    const k = p.tarih.slice(0, 7);
    const og = S.ogrenciler.find(o => o.id === p.ogrenciId);
    if (!ayMap[k]) return;
    ayMap[k].adet++;
    ayMap[k].ozel.push({
      ad: og ? og.ad + ' ' + (og.soyad || '') : '?',
      tutar: p.tutar || 0,
      ogrenciId: p.ogrenciId,
      paketId: p.id,
      egitmenIds: p.egitmenIds || []
    });
  });
  ekGelirlerListe().forEach(g => {
    if (!g.tarih || !((Number(g.tutar) || 0) > 0)) return;
    const k = g.tarih.slice(0, 7);
    if (!ayMap[k]) return;
    ayMap[k].adet++;
    (ayMap[k].ek = ayMap[k].ek || []).push(g);
  });
  if (!Object.keys(ayMap).length) {
    el.innerHTML =
      '<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">' +
      t('henuz_odeme_kaydi_yok') +
      '</div></div>';
    return;
  }
  const sirali = Object.entries(ayMap).sort((a, b) => b[0].localeCompare(a[0]));
  const toplamToplam = sirali.reduce((s, [, v]) => s + v.toplam, 0);
  // Net gelir hesapla: her ay kendi tarihinde GEÇERLİ OLAN kira + asistan eğitmen payı ile
  const aktifSiniflar = S.siniflar.filter(s => s.durum !== 'pasif');
  let html =
    '<div><div style="font-size:11px;color:var(--text3);background:var(--surface2);border-radius:8px;padding:8px 10px;margin-bottom:10px;line-height:1.5;">' +
    t('gg_not_aylik') +
    '</div>';
  sirali.forEach(([key, v]) => {
    const acik = GELIR_ACIK.has(key);
    const ayRenk = RENK_BAR[(parseInt(key.split('-')[1], 10) - 1) % RENK_BAR.length];
    const ayNet = v.hesap.net;
    const gruplar = v.gruplar || {};
    html += `<div class="gelir-row odeme-sinif-grup" style="--grup-renk:${ayRenk};">
      <div class="gelir-row-header" onclick="toggleGelirAy('${key}')">
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
          <div class="gelir-tarih-satir" style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
            <span class="gelir-ay">${ayLabel(key)}</span>
            <span class="gelir-adet">${v.adet} ${t('odeme')}</span>${ayDevamMi(key) ? '<span style="font-size:10.5px;color:var(--amber);font-weight:600;">' + t('gg_ay_devam_kisa') + '</span>' : ''}${v.hesap.gelecek ? '<span style="font-size:10.5px;color:var(--cyan);font-weight:600;">● gelecek ay · önceden alınan</span>' : ''}
          </div>
          <div style="display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;">
            <span style="font-size:16px;font-weight:600;color:var(--text);">${t('brut')}: ${v.toplam.toLocaleString(LC())} ₺</span>
            <span style="font-size:16px;color:${srRenk(ayNet)};${ayNet < 0 ? 'font-weight:700;' : 'font-weight:600;'}">${t('lbl_net')}: ${ayNet.toLocaleString(LC())} ₺</span>
          </div>
        </div>
        <span class="chev-btn" style="--kart-renk:${ayRenk};flex:none;margin-left:8px;${acik ? 'transform:rotate(90deg)' : ''}">›</span>
      </div>
      <div class="gelir-detay${acik ? ' open' : ''}" id="gelir-detay-${key}">
        ${gelirSinifSirala(gruplar)
          .map(([siAd, siToplam]) => {
            const si = /** @type {Sinif} */ (S.siniflar.find(s => s.ad === siAd));
            const siAcik = GELIR_ACIK.has(key + '_' + siAd);
            // O ay o sınıfa ait ödemeler
            const _sd = si ? v.hesap.siniflar.find((/** @type {PayDagilimi} */ x) => x.si.id === si.id) : null;
            const siOd = _sd
              ? _sd.kalemler.map((/** @type {GelirKalemi} */ kl) => {
                  const po = S.odemeler.find(x => x.id === kl.odemeId) || /** @type {Partial<Odeme>} */ ({});
                  return {
                    id: kl.odemeId,
                    ogrenciId: kl.ogrenciId,
                    sinifId: si.id,
                    yontem: kl.iade ? '↩ İade' : po.yontem,
                    tutar: Math.round(kl.tutar)
                  };
                })
              : [];
            const _net = _sd
              ? _sd.sinifGelir - _sd.kira - _sd.pratikPay - (_sd.bolunenPay || 0) - _sd.asistanOdeme - _sd.asistan2Odeme
              : null;
            const sinifId = key + '_' + siAd.replace(/['"]/g, '');
            return (
              '<div class="gelir-detay-item" style="cursor:pointer;user-select:none;" data-sid="' +
              sinifId +
              '" onclick="event.stopPropagation();toggleGelirSinif(this.dataset.sid)">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<div style="min-width:0;flex:1 1 auto;"><div style="display:flex;align-items:baseline;gap:6px;min-width:0;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
              siAd +
              '</span><span style="font-size:11px;color:var(--text3);flex:none;white-space:nowrap;">' +
              siOd.filter(
                (/** @type {{ id: string, ogrenciId: string, sinifId: string, tutar: number, yontem: string }} */ x) =>
                  x.yontem !== '↩ İade'
              ).length +
              ' ' +
              t('odeme') +
              '</span></div><div style="display:grid;grid-template-columns:116px 116px;column-gap:6px;margin-top:4px;"><span class="tek-satir-sigdir" style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,' +
              (siToplam < 0 ? srRenk(siToplam) : 'var(--text)') +
              ' 38%,transparent);background:color-mix(in srgb,' +
              (siToplam < 0 ? srRenk(siToplam) : 'var(--text)') +
              ' 12%,transparent);"><span style="color:var(--text3);">Brüt</span><span style="color:' +
              (siToplam < 0 ? srRenk(siToplam) : 'var(--text)') +
              ';font-weight:600;">' +
              siToplam.toLocaleString(LC()) +
              ' ₺</span></span><span class="tek-satir-sigdir" style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,' +
              srRenk(_net === null ? 0 : _net) +
              ' 38%,transparent);background:color-mix(in srgb,' +
              srRenk(_net === null ? 0 : _net) +
              ' 12%,transparent);"><span style="color:var(--text3);">Net</span><span style="color:' +
              srRenk(_net === null ? 0 : _net) +
              ';font-weight:600;">' +
              (_net === null ? 0 : _net).toLocaleString(LC()) +
              ' ₺</span></span></div></div>' +
              '<div style="display:flex;align-items:center;gap:6px;flex:none;white-space:nowrap;">' +
              '<span class="chev-btn chev-kucuk" style="transform:rotate(' +
              (siAcik ? 90 : 0) +
              'deg);">›</span>' +
              '</div>' +
              '</div>' +
              (siAcik
                ? '<div style="margin-top:6px;border-left:2px solid var(--border2);padding-left:10px;">' +
                  siOd
                    .map((/** @type {Odeme} */ od) => {
                      const og = S.ogrenciler.find(o => o.id === od.ogrenciId);
                      const odEl = document.createElement('div');
                      odEl.className = 'gelir-od-satir';
                      odEl.style.cssText =
                        'display:flex;justify-content:space-between;align-items:center;padding:5px 0;cursor:pointer;';
                      odEl.dataset.ogId = od.ogrenciId;
                      odEl.dataset.siId = od.sinifId;
                      odEl.dataset.odId = od.id;
                      odEl.onclick = function (e) {
                        e.stopPropagation();
                        closeModal('m-aylik-gelir');
                        openOdemeModal(this.dataset.ogId, this.dataset.siId, this.dataset.odId);
                      };
                      odEl.innerHTML =
                        '<div>' +
                        '<div style="font-size:13px;font-weight:500;">' +
                        (og ? og.ad + ' ' + (og.soyad || '') : '—') +
                        '</div>' +
                        '<div style="font-size:11px;color:var(--text2);">' +
                        (od.yontem || '—') +
                        '</div>' +
                        '</div>' +
                        '<div style="display:flex;align-items:center;gap:6px;">' +
                        '<span style="color:' +
                        ((od.tutar || 0) < 0 ? srRenk(od.tutar) : 'var(--text)') +
                        ';font-size:13px;font-weight:600;">' +
                        (od.tutar || 0).toLocaleString(LC()) +
                        ' ₺</span>' +
                        '<span class="chev-btn chev-kucuk chev-duzenle">✎</span>' +
                        '</div>';
                      return odEl.outerHTML;
                    })
                    .join('') +
                  '</div>'
                : '') +
              '</div>'
            );
          })
          .join('')}
        ${
          v.ozel && v.ozel.length
            ? (() => {
                const basEgitmenler = S.egitmenler.filter(e => e.basEgitmen);
                const gruplarOzel = {};
                const digerOzel = [];
                v.ozel.forEach(
                  (
                    /** @type {{ ad: string, egitmenIds: string[], ogrenciId: string, paketId: string, tutar: number }} */ o
                  ) => {
                    const atananBas = (o.egitmenIds || [])
                      .map((/** @type {string} */ id) => basEgitmenler.find(e => e.id === id))
                      .find(Boolean);
                    if (atananBas) {
                      if (!gruplarOzel[atananBas.id]) gruplarOzel[atananBas.id] = { ad: atananBas.ad, items: [] };
                      gruplarOzel[atananBas.id].items.push(o);
                    } else {
                      digerOzel.push(o);
                    }
                  }
                );
                const satirlar = [
                  ...Object.entries(gruplarOzel).map(([egId, g]) => ({
                    id: egId,
                    baslik: t('nin_ozel_dersleri').replace('{ad}', g.ad),
                    items: g.items
                  }))
                ];
                if (digerOzel.length)
                  satirlar.push({ id: 'diger', baslik: t('atanmamis_ozel_dersler'), items: digerOzel });
                return (
                  satirlar
                    .map(grp => {
                      const grpToplam = grp.items.reduce(
                        (
                          /** @type {number} */ s,
                          /** @type {{ ad: string, egitmenIds: string[], ogrenciId: string, paketId: string, tutar: number }} */ o
                        ) => s + (o.tutar || 0),
                        0
                      );
                      const grpAcik = GELIR_ACIK.has(key + '_ozel_' + grp.id);
                      const _oh = v.hesap;
                      const _kiraPay = satirlar.length === 1 ? _oh.ozelStudyoKira : 0; // kira bölünmez: tek özel ders grubu varsa düşülür, birden fazlaysa ayrı satırda gösterilir
                      const _komPay = grp.items.reduce(
                        (
                          /** @type {number} */ s,
                          /** @type {{ ad: string, egitmenIds: string[], ogrenciId: string, paketId: string, tutar: number }} */ o
                        ) => {
                          const pk = ozelGelirKalemleri().find(x => x.id === o.paketId);
                          const k = pk ? ozelKalemKomisyon(pk) : null;
                          return s + (k ? k.pay : 0);
                        },
                        0
                      );
                      const _ozNet = grpToplam - _kiraPay - _komPay;
                      const grpId = key + '_ozel_' + grp.id;
                      return (
                        '<div class="gelir-detay-item" style="cursor:pointer;user-select:none;color:var(--purple);" data-sid="' +
                        grpId +
                        '" onclick="event.stopPropagation();toggleGelirSinif(this.dataset.sid)">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                        '<div style="min-width:0;flex:1 1 auto;"><div style="display:flex;align-items:baseline;gap:6px;min-width:0;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">✦ ' +
                        grp.baslik +
                        '</span><span style="font-size:11px;color:var(--text3);flex:none;white-space:nowrap;">' +
                        grp.items.length +
                        ' ' +
                        t('odeme') +
                        '</span></div><div style="display:grid;grid-template-columns:116px 116px;column-gap:6px;margin-top:4px;"><span class="tek-satir-sigdir" style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,' +
                        (grpToplam < 0 ? srRenk(grpToplam) : 'var(--text)') +
                        ' 38%,transparent);background:color-mix(in srgb,' +
                        (grpToplam < 0 ? srRenk(grpToplam) : 'var(--text)') +
                        ' 12%,transparent);"><span style="color:var(--text3);">Brüt</span><span style="color:' +
                        (grpToplam < 0 ? srRenk(grpToplam) : 'var(--text)') +
                        ';font-weight:600;">' +
                        grpToplam.toLocaleString(LC()) +
                        ' ₺</span></span><span class="tek-satir-sigdir" style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,' +
                        srRenk(_ozNet) +
                        ' 38%,transparent);background:color-mix(in srgb,' +
                        srRenk(_ozNet) +
                        ' 12%,transparent);"><span style="color:var(--text3);">Net</span><span style="color:' +
                        srRenk(_ozNet) +
                        ';font-weight:600;">' +
                        _ozNet.toLocaleString(LC()) +
                        ' ₺</span></span></div></div>' +
                        '<div style="display:flex;align-items:center;gap:6px;">' +
                        '' +
                        '<span class="chev-btn chev-kucuk" style="transform:rotate(' +
                        (grpAcik ? 90 : 0) +
                        'deg);">›</span>' +
                        '</div>' +
                        '</div>' +
                        (grpAcik
                          ? '<div style="margin-top:6px;border-left:2px solid var(--border2);padding-left:10px;">' +
                            grp.items
                              .map(
                                (
                                  /** @type {{ ad: string, egitmenIds: any, ogrenciId: string, paketId: string, tutar: number }} */ o
                                ) => {
                                  const odEl = document.createElement('div');
                                  odEl.className = 'gelir-od-satir';
                                  odEl.style.cssText =
                                    'display:flex;justify-content:space-between;align-items:center;padding:5px 0;cursor:pointer;';
                                  odEl.dataset.ogId = o.ogrenciId || '';
                                  odEl.dataset.paketId = o.paketId || '';
                                  odEl.onclick = function (e) {
                                    e.stopPropagation();
                                    closeModal('m-aylik-gelir');
                                    const x = S.ozelPaketler.find(z => z.id === this.dataset.paketId);
                                    if (x && !ozelPaketAktifMi(x)) openOzelOdemeModal(x.id);
                                    else if (this.dataset.ogId)
                                      openOzelPaketModal(this.dataset.ogId, this.dataset.paketId);
                                  };
                                  odEl.innerHTML =
                                    '<div><div style="font-size:13px;font-weight:500;">' +
                                    o.ad +
                                    '</div></div>' +
                                    '<div style="display:flex;align-items:center;gap:6px;">' +
                                    '<span style="color:' +
                                    ((o.tutar || 0) < 0 ? srRenk(o.tutar) : 'var(--text)') +
                                    ';font-size:13px;font-weight:600;">' +
                                    (o.tutar || 0).toLocaleString(LC()) +
                                    ' ₺</span>' +
                                    '<span class="chev-btn chev-kucuk chev-duzenle">✎</span>' +
                                    '</div>';
                                  return odEl.outerHTML;
                                }
                              )
                              .join('') +
                            '</div>'
                          : '') +
                        '</div>'
                      );
                    })
                    .join('') +
                  (satirlar.length > 1 && v.hesap.ozelStudyoKira > 0
                    ? '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text3);padding:6px 2px 2px;"><span>🎓 Özel ders stüdyo kirası (bölünmez)</span><span style="color:var(--sr-neg);font-weight:600;">−' +
                      v.hesap.ozelStudyoKira.toLocaleString(LC()) +
                      ' ₺</span></div>'
                    : '')
                );
              })()
            : ''
        }
        ${(v.ek || []).map(g => `<div class="gelir-detay-item" style="color:var(--green);"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><div style="min-width:0;flex:1 1 auto;"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">➕ ${egEsc(ekGelirAdGoster(g))}</div>${g.aciklama ? `<div style="font-size:11px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${egEsc(g.aciklama)}</div>` : ''}</div><span style="font-size:13px;font-weight:600;flex:none;white-space:nowrap;color:var(--sr-pos);">${(Number(g.tutar) || 0).toLocaleString(LC())} ₺</span></div></div>`).join('')}
      </div>
    </div>`;
  });
  html += '</div>';
  el.innerHTML = html;
}
