import { ekraniCiz } from '../cekirdek/cizim.js';
import { ogrenciAdet } from '../ortak/metin.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { ayKey, daysLeft } from '../cekirdek/tarih.js';
import { L3, t } from '../dil/ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { odemeAyiKapsiyorMu } from '../hesap/odeme-ders-tarihleri.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';
import { bitisKisa, kalanDersMetni } from '../ortak/kalan-ders-metni.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { waBtnPopup } from '../ortak/whatsapp-dugmesi.js';

let BEK_GRUPLAMA = 'sure',
  BEK_ACIK = new Set();
/** @param {string} id */
export function toggleBekGrup(id) {
  if (BEK_ACIK.has(id)) BEK_ACIK.delete(id);
  else BEK_ACIK.add(id);
  const acik = BEK_ACIK.has(id);
  const body = document.getElementById('bek-body-' + id);
  const chev = document.getElementById('bek-chev-' + id);
  if (body) body.style.display = acik ? 'block' : 'none';
  if (chev) {
    chev.style.transform = '';
    chev.classList.toggle('open', acik);
  }
}
/** @param {string} tip */
export function setBekGruplama(tip) {
  BEK_GRUPLAMA = tip;
  BEK_ACIK.clear();
  ekraniCiz('ana-sayfa');
}
// Bekleyen Ödeme kartı
export function bekleyenOdemeHtml(yaklasanlar) {
  const bk = ayKey(simdikiZaman().getFullYear(), simdikiZaman().getMonth() + 1);
  let html = '';
  // Bekleyen Ödeme — sınıfa eklenmiş ama bu ay hiç ödemesi olmayan aktif paket öğrencileri
  const bekGruplar = {};
  const bekYeniKayit = [];
  const aktifOgrenciler = S.ogrenciler.filter(ogSayilanAktifMi);
  aktifOgrenciler.forEach(og => {
    const kayitliSiniflar = S.siniflar.filter(si => (si.kayitlar || []).some(k => k.ogrenciId === og.id));
    if (!kayitliSiniflar.length) {
      // Sadece özel ders öğrencisiyse (işaretli ya da en az bir özel paketi varsa) bekleyen ödeme listesine düşmesin
      const ozelDersOgrencisiMi = og.sadeceOzelDers || S.ozelPaketler.some(p => p.ogrenciId === og.id);
      if (!ozelDersOgrencisiMi) bekYeniKayit.push(og);
      return;
    }
    kayitliSiniflar.forEach(si => {
      if ((si.durum || 'aktif') === 'pasif') return; // kapalı sınıf için ödeme beklenmez
      const kayit = (si.kayitlar || []).find(k => k.ogrenciId === og.id);
      if (kayit && kayit.donduruldu) return;
      if (kayit && kayit.tip === 'tekders') return;
      const buAyOdendi = S.odemeler.some(
        o => o.ogrenciId === og.id && o.sinifId === si.id && odemeAyiKapsiyorMu(o, bk)
      );
      if (!buAyOdendi) {
        // Daha önce ödeme alınmış ve ders hakkı (manuel dahil) hâlâ sürüyorsa ödeme beklenmez
        const _hicOd = !S.odemeler.some(o => o.ogrenciId === og.id && o.sinifId === si.id);
        const _h = hesaplaKayit(og.id, si.id);
        if (!_hicOd && _h && (_h.hak || 0) > 0) return;
        if (!bekGruplar[si.ad]) bekGruplar[si.ad] = { si, ogList: [] };
        bekGruplar[si.ad].ogList.push(og);
      }
    });
  });
  const yaklasanOgSiSet = new Set(yaklasanlar.map(y => y.og.id + '_' + y.sinif.id));
  Object.values(bekGruplar).forEach(g => {
    g.ogList = g.ogList.filter((/** @type {Ogrenci} */ og) => !yaklasanOgSiSet.has(og.id + '_' + g.si.id));
  });
  const bekGrupSirali = Object.keys(bekGruplar).sort((a, b) => a.localeCompare(b, 'tr'));
  const herhangiVar = bekYeniKayit.length > 0 || bekGrupSirali.some(k => bekGruplar[k].ogList.length > 0);

  // Tüm bekleyenler düz liste
  /** @type {any[]} */ const tumBekleyenler = [];
  bekYeniKayit.forEach(og => tumBekleyenler.push({ og, si: null, hicOdeme: true, yeniKayit: true }));
  bekGrupSirali.forEach(siAd => {
    const { si, ogList } = bekGruplar[siAd];
    ogList.forEach((/** @type {Ogrenci} */ og) => {
      const hicOdemeYok = !S.odemeler.some(o => o.ogrenciId === og.id && o.sinifId === si.id);
      tumBekleyenler.push({ og, si, siAd, hicOdeme: hicOdemeYok, yeniKayit: false });
    });
  });

  /** @param {BekleyenSatir} item */
  function ogKarti(item) {
    const { og, si, siAd, hicOdeme, yeniKayit } = item;
    if (yeniKayit) {
      return `<div class="pay-alert soon" style="margin-bottom:8px;">
        <div class="cs-ust" style="align-items:flex-start;"><div style="min-width:0;flex:1;font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet || ''}">${og.ad} ${og.soyad || ''}</span></div><span class="cs-sag"><span class="badge badge-amber" style="white-space:nowrap;">${t('yeni_kayit')}</span></span></div>
        <div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;"><span class="bil-hap">${t('henuz_sinifa_eklenmedi')}</span></div>
        <div class="yen-btn-satir" style="margin-top:6px;">${waBtnPopup(og.tel, og.ad + ' ' + (og.soyad || ''))}<button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al', 'Deactivate', 'В пассив')}</button></div>
      </div>`;
    }
    const kayitX = (si.kayitlar || []).find((/** @type {Kayit} */ k) => k.ogrenciId === og.id);
    const alertCls = hicOdeme ? 'soon' : 'ok';
    const dotCls = hicOdeme ? 'gd-amber' : 'gd-orange';
    const badgeCls = hicOdeme ? 'badge-amber' : 'badge-orange';
    const badgeTxt = hicOdeme ? t('ilk_odeme') : t('bekliyor');
    const altTxt = hicOdeme ? t('ilk_odeme_bekleniyor') : t('bu_ay_odeme_girilmedi');
    return `<div class="pay-alert ${alertCls}" style="margin-bottom:8px;">
      <div class="cs-ust" style="align-items:flex-start;"><div style="min-width:0;flex:1;font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet || ''}">${og.ad} ${og.soyad || ''}</span></div><span class="cs-sag"><span class="badge ${badgeCls}" style="white-space:nowrap;">${badgeTxt}</span></span></div>
      <div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;"><span class="bil-hap">${siAd}</span>${(() => {
        if (hicOdeme) return '';
        let _h = null;
        try {
          _h = hesaplaKayit(og.id, si.id);
        } catch (e) {}
        if (!_h) return '';
        return (
          '<span class="bil-hap">' +
          kalanDersMetni(_h, _h.hak) +
          '</span>' +
          (_h.bitisTarih ? '<span class="bil-hap">' + bitisKisa(_h.bitisTarih) + '</span>' : '')
        );
      })()}</div>
      <div class="yen-btn-satir" style="margin-top:6px;">
        ${waBtnPopup(og.tel, og.ad + ' ' + (og.soyad || ''), siAd)}
        <button class="btn btn-accent btn-sm" onclick="openOdemeModal('${og.id}','${si.id}')">＋ ${L3('Ödeme', 'Payment', 'Оплата')}</button>
        <button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al', 'Deactivate', 'В пассив')}</button>
        ${kayitX ? `<button class="btn btn-cyan btn-sm" onclick="anaKayitDondur('${si.id}','${kayitX.id}')">${kayitX.donduruldu ? '▶ ' + L3('Devam', 'Resume', 'Возобн.') : '🥶 ' + L3('Dondur', 'Freeze', 'Заморозить')}</button>` : ''}
      </div>
    </div>`;
  }

  /** @param {string} grupId @param {string} baslik @param {BekleyenSatir[]} items */
  function accordionGrup(grupId, baslik, items, badgeHtml = '', renkBar = '') {
    const acik = BEK_ACIK.has(grupId);
    return `<div class="odeme-sinif-grup" style="margin-bottom:8px;overflow:hidden;${renkBar ? `--grup-renk:${renkBar};` : ''}">
      <div class="odeme-sinif-baslik" onclick="toggleBekGrup('${grupId}')" style="padding:12px 14px;">
        <div style="min-width:0;">
          <div style="font-size:14px;font-weight:600;color:var(--text);">${baslik}</div>
          ${badgeHtml}
        </div>
        <span class="odeme-sinif-chevron${acik ? ' open' : ''}" id="bek-chev-${grupId}">›</span>
      </div>
      <div id="bek-body-${grupId}" style="padding:8px 10px 4px;${acik ? 'display:block' : 'display:none'}">
        ${items.map(ogKarti).join('')}
      </div>
    </div>`;
  }

  if (herhangiVar) {
    html += `<div class="yen-bolum yen-bekleyen"><div class="sec-header" style="margin-top:0;">
      <span class="sec-title">${t('bekleyen_odeme')} <span style="color:var(--accent);font-family:Inter,sans-serif;">(${tumBekleyenler.length})</span></span>
      <div class="grp-seg">
        <button class="grp-seg-btn${BEK_GRUPLAMA === 'sinif' ? ' active' : ''}" onclick="setBekGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${BEK_GRUPLAMA === 'sure' ? ' active' : ''}" onclick="setBekGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>`;

    if (BEK_GRUPLAMA === 'sinif') {
      // Yeni kayıt grubu
      if (bekYeniKayit.length) {
        const items = bekYeniKayit.map(og => ({ og, si: null, yeniKayit: true, hicOdeme: true }));
        const badge = `<div style="margin-top:3px;"><span class="badge badge-amber" style="font-size:10px;">${ogrenciAdet(bekYeniKayit.length)}</span></div>`;
        html += accordionGrup('__yeni__', t('yeni_kayit'), items, badge, 'var(--amber)');
      }
      // Sınıf grupları — sınıf renk çubuğuyla
      bekGrupSirali.forEach((siAd, i) => {
        const { si, ogList } = bekGruplar[siAd];
        if (!ogList.length) return;
        const ilkOdemeBek = ogList.filter(
          (/** @type {Ogrenci} */ og) => !S.odemeler.some(o => o.ogrenciId === og.id && o.sinifId === si.id)
        ).length;
        const buAyBek = ogList.length - ilkOdemeBek;
        let badgeHtml = `<div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">`;
        if (ilkOdemeBek)
          badgeHtml += `<span class="badge badge-amber" style="font-size:10px;">${ilkOdemeBek} ${t('ilk_odeme_kucuk')}</span>`;
        if (buAyBek)
          badgeHtml += `<span class="badge badge-cyan" style="font-size:10px;">${buAyBek} ${t('bu_ay_bekliyor')}</span>`;
        badgeHtml += '</div>';
        const items = ogList.map((/** @type {Ogrenci} */ og) => {
          const hicOdemeYok = !S.odemeler.some(o => o.ogrenciId === og.id && o.sinifId === si.id);
          return { og, si, siAd, hicOdeme: hicOdemeYok, yeniKayit: false };
        });
        const renk = RENK_BAR[S.siniflar.findIndex(s => s.id === si.id) % RENK_BAR.length] || 'var(--cyan)';
        html += accordionGrup('sinif_' + si.id, siAd, items, badgeHtml, renk);
      });
    } else {
      // Süre bazlı gruplama
      const gruplama = [
        {
          id: 'sure_gecmis',
          baslik: t('son_ders_geldi_baslik'),
          items: /** @type {any[]} */ ([]),
          badge: 'badge-red',
          renk: 'var(--accent)'
        },
        { id: 'sure_doldu', baslik: t('sure_doldu'), items: [], badge: 'badge-amber', renk: 'var(--amber)' },
        { id: 'sure_1_3', baslik: t('gun_1_3_kaldi'), items: [], badge: 'badge-amber', renk: 'var(--amber)' },
        { id: 'sure_4_7', baslik: t('gun_4_7_kaldi'), items: [], badge: 'badge-cyan', renk: 'var(--cyan)' },
        {
          id: 'sure_ilk',
          baslik: t('ilk_odeme_bekleniyor_baslik'),
          items: [],
          badge: 'badge-amber',
          renk: 'var(--amber)'
        },
        { id: 'sure_ay', baslik: t('bu_ay_odeme_bekleniyor'), items: [], badge: 'badge-gray', renk: 'var(--text3)' }
      ];
      tumBekleyenler.forEach(item => {
        if (item.yeniKayit) {
          gruplama[4].items.push(item);
          return;
        }
        if (item.hicOdeme) {
          gruplama[4].items.push(item);
          return;
        }
        const kayit = (item.si.kayitlar || []).find(
          (/** @type {Kayit} */ k) => k.ogrenciId === item.og.id && k.tip === 'paket'
        );
        if (!kayit) {
          gruplama[5].items.push(item);
          return;
        }
        const h = hesaplaKayit(item.og.id, item.si.id);
        const gh = h ? h.hak : kayit.hak;
        const dl = daysLeft(h ? h.bitisTarih : kayit.bitisTarih);
        if (dl <= 0 && gh === 0) gruplama[0].items.push(item);
        else if (dl <= 0 && gh > 0) gruplama[1].items.push(item);
        else if (dl <= 3) gruplama[2].items.push(item);
        else if (dl <= 7) gruplama[3].items.push(item);
        else gruplama[5].items.push(item);
      });
      gruplama.forEach(g => {
        if (!g.items.length) return;
        const badge = `<div style="margin-top:3px;"><span class="badge ${g.badge}" style="font-size:10px;">${ogrenciAdet(g.items.length)}</span></div>`;
        html += accordionGrup(g.id, g.baslik, g.items, badge, g.renk);
      });
    }
    html += '</div>';
  }
  return html;
}
