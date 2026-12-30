import { PAGE, S, ata_CUR_SINIF, ata_PAGE, ata_PREV_PAGE } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, daysLeft } from '../cekirdek/tarih.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { manuelKisa } from '../hesap/hediye-etiketi.js';
import { odemeAyiKapsiyorMu } from '../hesap/odeme-ders-tarihleri.js';
import { setTopbar, showPage } from '../ortak/gezinme.js';
import { hakGoster } from '../ortak/hak-metni.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { MASAUSTU, ata_INLINE_SINIF, inlineKaldir, sinifInlineToggle } from '../ortak/masaustu.js';
import { RENK_GC } from '../ortak/renkler.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { sinifAcilisMetni } from './sinif-acilisi.js';

export function openSinifDetay(id) {
  if (MASAUSTU() && PAGE === 'siniflar') {
    sinifInlineToggle(id);
    return;
  }
  inlineKaldir('sinif-detay');
  ata_INLINE_SINIF(null);
  ata_PREV_PAGE(PAGE);
  ata_PAGE('sinif-detay');
  ata_CUR_SINIF(id);
  showPage('sinif-detay');
  {
    const f = document.getElementById('mainFab');
    if (f) f.style.display = 'none';
  }
  const si = S.siniflar.find(s => s.id === id);
  setTopbar(true, si ? si.ad : 'Sınıf');
  renderSinifDetay(id);
}
// Sınıf detayı + Ödemeler sınıf listesi sırası: kalan ders azdan çoğa (−2, −1, 0, 1…), eşitse ada göre; hiç ödemesi olmayan 0'ların başında; ders sayısı olmayan Tek Ders en altta (Ödemeler aramasındaki eski kayıtlar onun da altında)
/** @param {string} siId */
export function sinifKalanSira(kayitlar, siId) {
  return kayitlar
    .map(k => {
      if (k._eski) return { k, ad: '', n: Infinity, hic: false, eski: 1 };
      const og = S.ogrenciler.find(o => o.id === k.ogrenciId) || /** @type {Partial<Ogrenci>} */ ({}),
        h = hesaplaKayit(k.ogrenciId, siId),
        hak = Number(h ? h.hak : k.hak) || 0;
      const hic = !S.odemeler.some(o => o.ogrenciId === k.ogrenciId && o.sinifId === siId);
      return {
        k,
        ad: (og.ad || '') + ' ' + (og.soyad || ''),
        n:
          k.tip !== 'paket' && !hic && !k.donduruldu
            ? Infinity
            : hak > 0
              ? hic
                ? 0
                : hak
              : -(Number(h && h.borc) || 0),
        hic
      };
    })
    .sort(
      (a, b) =>
        (a.n === b.n ? 0 : a.n - b.n) ||
        (a.eski || 0) - (b.eski || 0) ||
        b.hic - a.hic ||
        a.ad.localeCompare(b.ad, 'tr')
    )
    .map(x => x.k);
}
/** @param {string} siId */
export function renderSinifDetay(siId) {
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) {
    document.getElementById('sinif-detay-content').innerHTML = '';
    return;
  }
  const kayitlar = (si.kayitlar || []).filter((k, i, a) => a.findIndex(x => x.ogrenciId === k.ogrenciId) === i);
  const idx = S.siniflar.indexOf(si);
  const gc = RENK_GC[idx % RENK_GC.length];
  const bk = ayKey(simdikiZaman().getFullYear(), simdikiZaman().getMonth() + 1);
  const kHTML = kayitlar.length
    ? sinifKalanSira(kayitlar, siId)
        .map(k => {
          const og = S.ogrenciler.find(o => o.id === k.ogrenciId);
          if (!og || (og.durum || 'aktif') === 'pasif') return '';
          const donduruldu = !!k.donduruldu;
          const h = hesaplaKayit(k.ogrenciId, siId);
          const gh = h ? h.hak : k.hak,
            gb = h ? h.bitisTarih : k.bitisTarih;
          const dl = daysLeft(gb);
          const sinifKapali =
            ((S.siniflar.find(x => x.id === siId) || /** @type {Partial<Sinif>} */ ({})).durum || 'aktif') === 'pasif';
          const buAyOdendi = S.odemeler.some(
            o => o.ogrenciId === og.id && o.sinifId === siId && odemeAyiKapsiyorMu(o, bk)
          );
          const hicOdemeYok = !sinifKapali && !S.odemeler.some(o => o.ogrenciId === og.id && o.sinifId === siId); // kapalı sınıfta ödeme beklenmez
          const odendi = buAyOdendi || (k.tip === 'paket' && gh > 0) || sinifKapali;
          const dc =
            k.tip !== 'paket' &&
            !donduruldu &&
            !sinifKapali &&
            S.odemeler.some(o => o.ogrenciId === og.id && o.sinifId === siId)
              ? 'gd-cyan'
              : sinifKapali
                ? 'gd-cyan'
                : donduruldu
                  ? 'gd-amber'
                  : hicOdemeYok
                    ? 'gd-red'
                    : !odendi
                      ? 'gd-red'
                      : dl <= 0 && gh === 0
                        ? 'gd-red'
                        : dl <= 0 && gh > 0
                          ? 'gd-amber'
                          : dl <= 3
                            ? 'gd-amber'
                            : dl <= 7
                              ? 'gd-cyan'
                              : 'gd-green';
          const bc =
            k.tip !== 'paket' &&
            !donduruldu &&
            !sinifKapali &&
            S.odemeler.some(o => o.ogrenciId === og.id && o.sinifId === siId)
              ? 'badge-cyan'
              : sinifKapali
                ? 'badge-gray'
                : donduruldu
                  ? 'badge-amber'
                  : hicOdemeYok
                    ? 'badge-red'
                    : !odendi
                      ? 'badge-red'
                      : dl <= 0 && gh === 0
                        ? 'badge-red'
                        : dl <= 0 && gh > 0
                          ? 'badge-amber'
                          : dl <= 3
                            ? 'badge-amber'
                            : dl <= 7
                              ? 'badge-cyan'
                              : 'badge-green';
          const badgeText = donduruldu
            ? hakGoster(h, gh) + ' ' + t('ders')
            : hicOdemeYok
              ? t('odeme_bekleniyor')
              : k.tip !== 'paket'
                ? L3('Tek ders', 'Drop-in', 'Разовое')
                : hakGoster(h, gh) + ' ' + t('ders');
          const _tekD = k.tip !== 'paket' && !donduruldu && !hicOdemeYok && !sinifKapali;
          const dokum = !donduruldu && !hicOdemeYok ? manuelKisa(h) : '';
          return `<div class="cs-item" onclick="openKayitIslem('${si.id}','${k.id}')" style="cursor:pointer;${donduruldu ? 'opacity:.65;' : ''}">
      <div style="flex:1;min-width:0;">
        <div class="cs-ust"><div style="min-width:0;flex:1;font-size:13px;font-weight:500;">${donduruldu ? '🥶 ' : ''}<span class="og-ad-r og-ad-${og.cinsiyet || ''}" style="font-weight:600;">${og.ad} ${og.soyad || ''}</span></div><span class="cs-sag"><span class="oc-tip" title="${k.tip === 'paket' ? L3('Paket', 'Package', 'Пакет') : L3('Tek ders', 'Drop-in', 'Разовое')}">${k.tip === 'paket' ? L3('P', 'P', 'П') : L3('T', 'D', 'Р')}</span><span class="badge ${bc}" style="font-size:${hicOdemeYok ? '10' : '11'}px;">${badgeText}</span><button class="cs-menu" aria-label="${L3('İşlemler', 'Actions', 'Действия')}" onclick="event.stopPropagation();openKayitIslem('${si.id}','${k.id}')">⋯</button></span></div>
        <div class="bil-satir bil-sar" style="font-size:11px;">${
          donduruldu
            ? '<span class="bil-hap">' + t('donduruldu') + '</span>'
            : hicOdemeYok
              ? '<span class="bil-hap">' + t('henuz_odeme_yok') + '</span>'
              : k.tip === 'paket'
                ? '<span class="bil-hap">' + bitisKisa(gb) + '</span>'
                : (() => {
                    const _so = S.odemeler
                      .filter(o => o.ogrenciId === og.id && o.sinifId === siId && o.tarih)
                      .map(o => o.tarih)
                      .sort()
                      .pop();
                    return _so
                      ? '<span class="bil-hap">' +
                          L3('Son Ödeme', 'Last Payment', 'Последняя оплата') +
                          ': ' +
                          new Date(_so + 'T00:00:00').toLocaleDateString(LC(), { day: 'numeric', month: 'long' }) +
                          '</span>'
                      : '';
                  })()
        }${manuelKisa(h) && k.tip === 'paket' ? '<span class="bil-hap">' + L3('Ders Detayı', 'Lesson Breakdown', 'Состав уроков') + ': ' + manuelKisa(h) + '</span>' : ''}</div>
      </div>
    </div>`;
        })
        .join('')
    : '<div style="font-size:13px;color:var(--text3);padding:14px 0;text-align:center;">' +
      t('empty_ogrenci') +
      '</div>';
  document.getElementById('sinif-detay-content').innerHTML =
    `<div class="grad-card ${gc} sinif-detay-header"><div class="sinif-detay-adi">${si.ad}</div><div class="sinif-detay-alt"><span>${si.gun} · ${si.saat}</span><span>${(si.paket || 0).toLocaleString(LC())} ₺ ${t('paket')}</span><span>${(si.tekders || 0).toLocaleString(LC())} ₺ ${t('tek')}</span></div><div class="sinif-detay-alt" style="margin-top:6px;"><span>${sinifAcilisMetni(si)}</span></div></div><div style="display:flex;gap:8px;margin-bottom:10px;">
  <button class="btn btn-accent btn-sm" style="flex:1;" onclick="openSinifOgrenci('${si.id}')">${t('btn_ogrenci_ekle')}</button>
  <button class="btn btn-ghost btn-sm" onclick="openSinifModal('${si.id}')">${t('btn_duzenle')}</button>
</div>
<div style="display:flex;gap:8px;margin-bottom:var(--bosluk,4px);">
  <button class="btn btn-cyan btn-sm" style="flex:2;" onclick="qrGoster('${si.id}')">📱 ${t('qr_yoklama')}</button>
  <button class="btn btn-ghost btn-sm" style="flex:2;" onclick="yoklamaGecmis('${si.id}')">${t('yoklama_gecmisi')}</button>
  <button class="btn btn-ghost btn-sm" id="sd-diger-btn" style="flex:1;" onclick="sinifDigerToggle()" aria-expanded="${si.durum === 'pasif' ? 'true' : 'false'}">${L3('Diğer', 'More', 'Ещё')} ${si.durum === 'pasif' ? '▴' : '▾'}</button>
</div>
<div id="sd-diger" style="display:${si.durum === 'pasif' ? 'block' : 'none'};margin-bottom:10px;"><div style="display:flex;flex-direction:column;gap:var(--bosluk,4px);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:6px;background:var(--surface2);">
  <button class="btn ${si.durum === 'pasif' ? 'btn-green' : 'btn-amber'} btn-sm" onclick="sinifDurumToggle('${si.id}')">${si.durum === 'pasif' ? '✓ ' + t('sinifi_ac') : '🔒 ' + t('sinifi_kapat')}</button>
  <button class="btn btn-ghost btn-sm" ${si.durum === 'pasif' ? 'disabled style="opacity:.4;pointer-events:none;"' : ''} onclick="dersIptalAc('${si.id}')">🚫 Ders İptal</button>
  <button class="btn btn-ghost btn-sm" ${si.durum === 'pasif' ? 'disabled style="opacity:.4;pointer-events:none;"' : ''} onclick="telafiAc('${si.id}')">⏱ ${L3('Telafi Dersi', 'Make-up Lesson', 'Отработка')}</button>
  <button class="btn btn-ghost btn-sm" onclick="openSinifGecmisi('${si.id}')">📜 ${t('gecmis')}</button>
</div></div>
<div style="height:4px;"></div>
${String(kHTML).replace(/\s+/g, '') ? `<div class="card" style="padding:8px;">${kHTML}</div>` : ''}`;
  try {
    odemeSatirSigdir();
  } catch (e) {}
}
