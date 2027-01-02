import { ekraniCiz } from '../cekirdek/cizim.js';
import { ogrenciAdet, waHtmlEsc } from '../ortak/metin.js';
import { YEN_OZET_ACIK } from './paket-yenileme-ozeti.js';
import { yenHak, yenSay } from './paket-yenileme.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { L3, t } from '../dil/ceviri.js';
import { manuelHakEtiketi } from '../ortak/hak-metni.js';
import { bitisKisa, kalanDersMetni } from '../ortak/kalan-ders-metni.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { waBtnPopup } from '../ortak/whatsapp-dugmesi.js';

let YEN_GRUPLAMA = 'sinif',
  YEN_ACIK = new Set();
/** @param {string} id */
export function toggleYenGrup(id) {
  if (YEN_ACIK.has(id)) YEN_ACIK.delete(id);
  else YEN_ACIK.add(id);
  const acik = YEN_ACIK.has(id);
  const body = document.getElementById('yen-body-' + id);
  const chev = document.getElementById('yen-chev-' + id);
  if (body) body.style.display = acik ? 'block' : 'none';
  if (chev) {
    chev.style.transform = '';
    chev.classList.toggle('open', acik);
  }
}
/** @param {string} tip */
export function setYenGruplama(tip) {
  YEN_GRUPLAMA = tip;
  YEN_ACIK.clear();
  ekraniCiz('ana-sayfa');
}
// Paket Yenileme kartı: paketi biten ve son dersi kalan öğrenciler
/** @param {any[]} yaklasanlar */
export function paketYenilemeHtml(yaklasanlar) {
  // ── Paket Yenileme Zamanı ──────────────────────────────
  let html = '';

  // Gün sırası (Süreye Göre): Pazartesi→Pazar
  const YEN_GUNLER = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar'];
  /** @param {Sinif} si */
  function yenGunIdx(si) {
    const i = YEN_GUNLER.indexOf(
      String((si && si.gun) || '')
        .toLocaleLowerCase('tr')
        .trim()
    );
    return i < 0 ? 99 : i;
  }
  /** @param {(YenilemeSatiri)[]} items */
  function yenGunSirala(items) {
    return items
      .slice()
      .sort(
        (a, b) =>
          yenGunIdx(a.sinif) - yenGunIdx(b.sinif) ||
          String(a.sinif.saat || '').localeCompare(String(b.sinif.saat || '')) ||
          String(a.sinif.ad || '').localeCompare(String(b.sinif.ad || ''), 'tr') ||
          (a.og.ad + ' ' + (a.og.soyad || '')).localeCompare(b.og.ad + ' ' + (b.og.soyad || ''), 'tr')
      );
  }
  /** @param {boolean} ilk */
  function yenGunBaslikHtml(si, ilk) {
    const g = yenGunIdx(si) < 99 ? si.gun : L3('Gün belirtilmemiş', 'No day set', 'День не указан');
    return (
      '<div class="yen-gun-baslik" style="display:flex;align-items:center;gap:8px;padding:' +
      (ilk ? '0' : '6px') +
      ' 2px 4px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);"><span>' +
      g +
      '</span><span style="flex:1;height:1px;background:color-mix(in srgb,var(--text) 18%,transparent);"></span></div>'
    );
  }

  // Yenileme accordion helper
  /** @param {string} grupId @param {string} baslik @param {string} badgeHtml @param {string} renkBar @param {any[]} items */
  function yenAccordion(grupId, baslik, items, badgeHtml, renkBar) {
    const acik = YEN_ACIK.has(grupId);
    const _gunlu = grupId === 'yen_bitti' || grupId === 'yen_son';
    if (_gunlu) items = yenGunSirala(items);
    let _sonGun = null;
    const kartlar = items
      .map(({ og, kayit, sinif, dl, hesap }) => {
        let _gb = '';
        if (_gunlu) {
          const _gi = yenGunIdx(sinif);
          if (_gi !== _sonGun) {
            _gb = yenGunBaslikHtml(sinif, _sonGun === null);
            _sonGun = _gi;
          }
        }
        const gh = hesap ? hesap.hak : kayit.hak,
          gb = hesap ? hesap.bitisTarih : kayit.bitisTarih;
        const bitti = gh <= 0;
        const cls = bitti ? 'urgent' : 'soon';
        const dc = bitti ? 'gd-red' : 'gd-amber';
        const bc = bitti ? 'badge-red' : 'badge-amber';
        const dt = bitti ? t('paket_bitti') : t('son_ders_kaldi');
        return (
          _gb +
          `<div class="pay-alert ${cls}" style="margin-bottom:6px;padding:8px 10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
            <div class="glow-dot ${dc}" style="flex-shrink:0;"></div>
            <div style="min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><span class="og-ad-r og-ad-${og.cinsiyet || ''}">${og.ad} ${og.soyad || ''}</span></div>
          </div>
          <span class="badge ${bc}" style="flex-shrink:0;white-space:nowrap;font-size:10px;">${dt}</span>
        </div>
        <div class="yen-kart-bilgi">${(() => {
          const _m = manuelHakEtiketi(hesap)
            ? manuelHakEtiketi(hesap)
                .trim()
                .replace(/^\(|\)$/g, '')
            : '';
          const _d =
            '<span class="bil-hap ' +
            (bitti ? 'bil-yen-bitti' : 'bil-yen-son') +
            '">' +
            kalanDersMetni(hesap, gh) +
            '</span>';
          const _t = '<span class="bil-hap">' + bitisKisa(gb) + '</span>';
          return (
            '<div class="bil-satir" style="font-size:11px;"><span class="bil-hap">' +
            sinif.ad +
            '</span></div>' +
            '<div class="bil-satir bil-sar" style="font-size:11px;">' +
            _d +
            _t +
            '</div>'
          );
        })()}</div>
        <div class="yen-btn-satir">${waBtnPopup(og.tel, og.ad + ' ' + (og.soyad || ''), sinif.ad, dl, dl <= 0 ? 'doldu' : dl <= 3 ? 'yakin' : 'hatirla')}<button class="btn btn-green btn-sm" onclick="openOdemeModal('${og.id}','${sinif.id}')">＋ ${L3('Ödeme', 'Payment', 'Оплата')}</button><button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al', 'Deactivate', 'В пассив')}</button><button class="btn btn-cyan btn-sm" onclick="anaKayitDondur('${sinif.id}','${kayit.id}')">${kayit.donduruldu ? '▶ ' + L3('Devam', 'Resume', 'Возобн.') : '🥶 ' + L3('Dondur', 'Freeze', 'Заморозить')}</button></div>
      </div>`
        );
      })
      .join('');
    return `<div class="odeme-sinif-grup" style="margin-bottom:8px;overflow:hidden;${renkBar ? `--grup-renk:${renkBar};` : ''}">
      <div class="odeme-sinif-baslik" onclick="toggleYenGrup('${grupId}')" style="padding:12px 14px;">
        <div style="min-width:0;">
          <div style="font-size:14px;font-weight:600;color:var(--text);">${baslik}</div>
          ${badgeHtml}
        </div>
        <span class="odeme-sinif-chevron${acik ? ' open' : ''}" id="yen-chev-${grupId}">›</span>
      </div>
      <div id="yen-body-${grupId}" style="padding:8px 10px 4px;${acik ? 'display:block' : 'display:none'}">
        ${kartlar}
      </div>
    </div>`;
  }

  if (yaklasanlar.length) {
    const _yAc = !!YEN_OZET_ACIK;
    const _yT = yenSay(yaklasanlar);
    const _yMap = {};
    yaklasanlar.forEach(it => {
      const m = (_yMap[it.sinif.id] = _yMap[it.sinif.id] || { si: it.sinif, b: 0, s: 0 });
      if (yenHak(it) <= 0) m.b++;
      else m.s++;
    });
    /** @param {unknown} n @param {unknown} renk */
    const _yHap = (n, renk) =>
      `<span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:34px;height:30px;border-radius:99px;font-size:12px;font-weight:700;font-family:Inter,sans-serif;${n ? `color:${renk};background:color-mix(in srgb,${renk} 14%,transparent);border:1px solid color-mix(in srgb,${renk} 50%,transparent);` : 'color:var(--text3);background:color-mix(in srgb,var(--text3) 8%,transparent);border:1px solid color-mix(in srgb,var(--text3) 32%,transparent);'}">${n || '–'}</span>`;
    /** @param {SayiYaziOlabilir} n @param {string} renk @param {string} et @param {SayiYaziOlabilir} w */
    const _yHap2 = (n, renk, et, w) =>
      `<span class="tek-satir-sigdir" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:${w}px;height:26px;padding:0 6px;border-radius:99px;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;font-family:Inter,sans-serif;${n ? `color:${renk};background:color-mix(in srgb,${renk} 14%,transparent);border:1px solid color-mix(in srgb,${renk} 50%,transparent);` : 'color:var(--text3);background:color-mix(in srgb,var(--text3) 8%,transparent);border:1px solid color-mix(in srgb,var(--text3) 32%,transparent);'}">${n ? n + ' ' + et : '–'}</span>`;
    const _yEtB = L3('Paket Bitti', 'Finished', 'Закончен'),
      _yEtS = L3('Son Ders', 'Last Lesson', 'Посл. урок');
    const _yTop = `<div class="yen-top" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;"><span style="flex:1;"></span><span style="display:flex;gap:6px;flex-shrink:0;">${_yHap2(_yT.bitti, 'var(--accent)', _yEtB, 84)}${_yHap2(_yT.son, 'var(--amber)', _yEtS, 74)}</span></div>`;
    const _ySatir = Object.values(_yMap)
      .sort(
        (a, b) =>
          yenGunIdx(a.si) - yenGunIdx(b.si) ||
          String(a.si.saat || '').localeCompare(String(b.si.saat || '')) ||
          a.si.ad.localeCompare(b.si.ad, 'tr')
      )
      .map(m => {
        const _bg = yenGunIdx(m.si) === (simdikiZaman().getDay() + 6) % 7;
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:var(--bosluk,4px);">
        <span class="tek-satir-sigdir${_bg ? ' yen-bugun' : ''}" style="display:flex;align-items:center;box-sizing:border-box;min-width:0;flex:1;height:26px;padding:0 12px;border-radius:99px;font-size:12px;white-space:nowrap;color:var(--text);border:1px solid color-mix(in srgb,var(--text) 24%,transparent);background:color-mix(in srgb,var(--text) 5%,transparent);">${waHtmlEsc(m.si.ad)}</span>
        <span style="display:flex;gap:6px;flex-shrink:0;">${_yHap2(m.b, 'var(--accent)', _yEtB, 84)}${_yHap2(m.s, 'var(--amber)', _yEtS, 74)}</span></div>`;
      })
      .join('');
    /** @param {unknown} n @param {unknown} etiket @param {unknown} renk */
    const _yBlok = (
      n,
      etiket,
      renk
    ) => `<div style="flex:1 1 0;min-width:0;box-sizing:border-box;padding:8px 12px;border-radius:12px;border:1px solid color-mix(in srgb,${renk} 45%,transparent);border-left:3px solid ${renk};background:color-mix(in srgb,${renk} 9%,transparent);">
        <div style="font-family:Inter,sans-serif;font-size:28px;font-weight:600;line-height:1.1;color:${renk};">${n}</div>
        <div class="tek-satir-sigdir" style="font-size:11px;letter-spacing:.03em;color:var(--text2);margin-top:2px;white-space:nowrap;">${etiket}</div></div>`;
    html += `<div class="yen-bolum" id="yen-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleYenBolum(event)">
      <span class="sec-title">${t('lbl_paket_yenileme')}</span>
      <span class="odeme-sinif-chevron${_yAc ? ' open' : ''}" id="yen-chev">›</span>
      <div class="grp-seg" id="yen-sekmeler" style="display:${_yAc ? 'flex' : 'none'};cursor:default;" onclick="event.stopPropagation()">
        <button class="grp-seg-btn${YEN_GRUPLAMA === 'sinif' ? ' active' : ''}" onclick="setYenGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${YEN_GRUPLAMA === 'sure' ? ' active' : ''}" onclick="setYenGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>
    <div id="yen-ozet" style="display:${_yAc ? 'none' : 'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleYenBolum(event)">
      <div hidden style="display:none!important;"></div>
      ${_ySatir}${_yTop}
    </div>
    <div id="yen-icerik" style="display:${_yAc ? 'block' : 'none'};">`;

    if (YEN_GRUPLAMA === 'sinif') {
      // Sınıf bazlı
      const sinifMap = {};
      yaklasanlar.forEach(item => {
        const siAd = item.sinif.ad;
        if (!sinifMap[siAd]) sinifMap[siAd] = { si: item.sinif, items: [] };
        sinifMap[siAd].items.push(item);
      });
      Object.entries(sinifMap)
        .sort(
          (a, b) =>
            yenGunIdx(a[1].si) - yenGunIdx(b[1].si) ||
            String(a[1].si.saat || '').localeCompare(String(b[1].si.saat || '')) ||
            a[0].localeCompare(b[0], 'tr')
        )
        .forEach(([siAd, { si, items }]) => {
          const acilIdx = S.siniflar.findIndex(s => s.id === si.id);
          const renk = RENK_BAR[acilIdx % RENK_BAR.length] || 'var(--cyan)';
          const _ys = yenSay(items);
          let badge = `<div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">`;
          if (_ys.bitti)
            badge += `<span class="badge badge-red" style="font-size:10px;">${_ys.bitti} ${t('paket_bitti_kucuk')}</span>`;
          if (_ys.son)
            badge += `<span class="badge badge-amber" style="font-size:10px;">${_ys.son} ${t('son_ders_kucuk')}</span>`;
          badge += '</div>';
          html += yenAccordion('yen_sinif_' + si.id, siAd, items, badge, renk);
        });
    } else {
      // Süre bazlı
      const gruplar = [
        { id: 'yen_bitti', baslik: t('paket_bitti_baslik'), items: /** @type {any[]} */ ([]), renk: 'var(--accent)' },
        { id: 'yen_son', baslik: t('son_ders_baslik'), items: [], renk: 'var(--amber)' }
      ];
      yaklasanlar.forEach((/** @type {YenilemeSatiri} */ item) => {
        gruplar[yenHak(item) <= 0 ? 0 : 1].items.push(item);
      });
      gruplar.forEach(g => {
        if (!g.items.length) return;
        const badge = `<div style="margin-top:3px;"><span class="badge badge-${g.id === 'yen_bitti' ? 'red' : 'amber'}" style="font-size:10px;">${ogrenciAdet(g.items.length)}</span></div>`;
        html += yenAccordion(g.id, g.baslik, g.items, badge, g.renk);
      });
    }
    html += '</div></div>';
  } else {
    html +=
      '<div class="yen-bolum"><div class="sec-header" style="margin-top:0;"><span class="sec-title">' +
      t('lbl_paket_yenileme') +
      '</span></div><div class="empty" style="padding:14px 0 10px;"><div class="empty-icon" style="font-size:26px;">✓</div><div class="empty-text">' +
      t('yaklasan_yok') +
      '</div></div></div>';
  }
  return html;
}
