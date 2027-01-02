import { kisiAdi } from '../yonetim/kisi-adi.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { ONAY_BASLIK_RENK } from './onay-ayarlari.js';
import { ONAY_ALANLAR, ONAY_LISTE, ONAY_TUM, ata_ONAY_LISTE, onayTL } from './onay-talebi.js';
import { farkSatiri } from '../ortak/fark-satiri.js';
import { giderFarkSatirlari } from '../yonetim/islem-kaydi-farki.js';
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { waHtmlEsc } from '../ortak/metin.js';
import { fsTumBelgeler } from '../cekirdek/firestore.js';

/** @param {unknown} d */
export function onayDurumEtiket(d) {
  return t('onay_d_' + d);
}
// Eski kayıtlı onay metinlerinde "13. Dönem" / "13. Dönem (sınıf)" yazar: hepsi SINIF dönemidir → açıkça belirt
/** @param {string} m */
function onayDonemMetni(m) {
  return String(m == null ? '' : m).replace(/(?<!dönemi )(\d+)\. Dönem(?: \(sınıf\))?/g, 'Sınıf dönemi $1');
}
/** @param {boolean} bekliyor */
export function onayKartHtml(x, bekliyor) {
  const ben = onayKendiEposta(),
    benim = x.talepEden === ben;
  const genel = x.tip === 'genel';
  const baslik = genel
    ? x.islem === 'kayit_silindi'
      ? '🗑 ' + (x.hedefAd || '')
      : '📋 ' + t('onay_i_' + x.islem)
    : x.tip === 'odeme_sil'
      ? '🗑 ' + t('onay_silme_talebi')
      : '✎ ' + t('onay_duzenleme_talebi');
  const renk = genel
    ? ONAY_BASLIK_RENK[x.islem] || 'var(--amber)'
    : x.tip === 'odeme_sil'
      ? 'var(--accent)'
      : 'var(--amber)';
  let detay = '';
  if (genel) {
    detay =
      (x.satirlar || [])
        .map((/** @type {string} */ z) =>
          /^Açıklama: /.test(z)
            ? `<div style="font-size:12.5px;color:var(--text);margin-top:4px;padding:6px 8px;border-left:3px solid var(--amber);background:var(--surface2);border-radius:var(--radius-sm);white-space:pre-line;">💬 ${waHtmlEsc(z.slice(10))}</div>`
            : `<div style="font-size:12.5px;color:var(--text2);margin-top:2px;">${waHtmlEsc(z)}</div>`
        )
        .join('') +
      (giderFarkSatirlari(x) || x.farklar || [])
        .map(
          (/** @type {{ ad: string, eski: string, yeni: string }} */ d) =>
            `<div style="font-size:12.5px;color:var(--text2);margin-top:3px;overflow-wrap:anywhere;">${farkSatiri(d.ad, onayDonemMetni(d.eski), onayDonemMetni(d.yeni))}</div>`
        )
        .join('');
  } else if (x.tip === 'odeme_sil') {
    detay = ONAY_ALANLAR.filter(al => al.k !== 'ogrenciId' && al.k !== 'sinifId' && al.f((x.eski || {})[al.k]) !== '—')
      .map(
        al =>
          `<div style="font-size:12.5px;color:var(--text2);margin-top:2px;">${t(al.a)}: <b style="color:var(--text);">${waHtmlEsc(al.f((x.eski || {})[al.k]))}</b></div>`
      )
      .join('');
    if (x.eski && x.eski.iptalNeden)
      detay += `<div style="font-size:12.5px;color:var(--text);margin-top:3px;">${L3('Neden', 'Reason', 'Причина')}: ${waHtmlEsc(x.eski.iptalNeden)}</div>`;
    if (x.eski && x.eski.iade)
      detay += `<div style="font-size:12px;color:var(--amber);margin-top:3px;">↩ ${onayTL(x.eski.iade.tutar)}</div>`;
  } else {
    detay = (x.farklar || [])
      .map(
        d =>
          `<div style="font-size:12.5px;color:var(--text2);margin-top:3px;overflow-wrap:anywhere;">${farkSatiri(d.ad, d.eski, d.yeni)}</div>`
      )
      .join('');
  }
  const alt = bekliyor
    ? benim
      ? `<div style="font-size:12px;color:var(--text3);margin-top:8px;">${t('onay_kendi')}</div><button class="btn btn-sm b-nt" style="width:100%;margin-top:6px;" onclick="onayKarar('${x.id}','geri')">${t('onay_geri_cek')}</button>`
      : `<div style="display:flex;gap:8px;margin-top:10px;"><button class="btn btn-sm b-ok" style="flex:1;" onclick="onayKarar('${x.id}','onayla')">✓ ${t('onay_onayla')}</button><button class="btn btn-sm b-no" style="flex:1;" onclick="onayKarar('${x.id}','reddet')">✕ ${t('onay_reddet')}</button></div>`
    : `<div style="font-size:11.5px;color:var(--text3);margin-top:6px;">${onayDurumEtiket(x.durum)}${x.karar && x.karar.kisi ? ' · ' + waHtmlEsc(kisiAdi(x.karar.kisi)) : ''}</div>`;
  return `<div class="portal-not-item" style="--k:${renk};cursor:default;">
    <div style="display:flex;align-items:center;gap:8px;"><div style="font-size:13px;font-weight:600;flex:1;color:${renk};">${baslik}</div><span style="font-size:11px;color:var(--text3);">${new Date(x.talepZaman || 0).toLocaleDateString(LC(), { day: 'numeric', month: 'long' })}</span></div>
    <div style="font-size:13.5px;font-weight:600;margin-top:4px;">${genel ? (x.islem === 'kayit_silindi' ? '' : waHtmlEsc(x.hedefAd || '')) : waHtmlEsc(x.ogrenciAd || '?') + ' · ' + waHtmlEsc(x.sinifAd || '?')}</div>
    ${detay}
    <div style="font-size:11.5px;color:var(--text3);margin-top:6px;">${t('onay_isteyen')}: ${waHtmlEsc(kisiAdi(x.talepEden) || '?')}</div>
    ${alt}
  </div>`;
}
export async function onayPanelHtml() {
  let liste = [];
  try {
    liste = await fsTumBelgeler('onay_talepleri');
    ata_ONAY_LISTE(liste);
  } catch (e) {
    liste = ONAY_LISTE;
  }
  const ben = onayKendiEposta();
  const hepsi = liste.filter(x => x.durum === 'bekliyor').sort((a, b) => (b.talepZaman || 0) - (a.talepZaman || 0));
  const bekleyen = hepsi.filter(x => x.talepEden !== ben),
    benimkiler = hepsi.filter(x => x.talepEden === ben);
  const biten = liste
    .filter(x => x.durum !== 'bekliyor')
    .sort(
      (a, b) => ((b.karar && b.karar.zaman) || b.talepZaman || 0) - ((a.karar && a.karar.zaman) || a.talepZaman || 0)
    )
    .slice(0, ONAY_TUM ? 300 : 10);
  let h = bekleyen.length
    ? bekleyen.map(x => onayKartHtml(x, true)).join('')
    : `<div class="empty" style="padding:24px 0;"><div class="empty-text">${t('onay_yok')}</div></div>`;
  if (biten.length)
    h +=
      `<div style="font-size:12px;color:var(--text3);margin:14px 0 6px;">${t('onay_son')}</div>` +
      biten.map(x => onayKartHtml(x, false)).join('') +
      (ONAY_TUM
        ? ''
        : `<button class="btn btn-sm btn-ghost" style="width:100%;margin-top:6px;" onclick="ONAY_TUM=true;bildirimlerAc()">${t('onay_tumu')}</button>`);
  return h;
}
// Çan > Bekleyen Onaylar: benim açtığım, henüz başkası tarafından karara bağlanmamış talepler
export async function onayBekleyenlerimHtml() {
  let liste = [];
  try {
    liste = await fsTumBelgeler('onay_talepleri');
    ata_ONAY_LISTE(liste);
  } catch (e) {
    liste = ONAY_LISTE;
  }
  const ben = onayKendiEposta();
  const benimkiler = liste
    .filter(x => x.durum === 'bekliyor' && x.talepEden === ben)
    .sort((a, b) => (b.talepZaman || 0) - (a.talepZaman || 0));
  if (!benimkiler.length)
    return `<div class="empty" style="padding:24px 0;"><div class="empty-text">${t('onay_bekleyen_yok')}</div></div>`;
  return benimkiler.map(x => onayKartHtml(x, true)).join('');
}
// Çan > Onay Geçmişi: sonuçlanmış tüm talepler (onaylanan, reddedilen, geri çekilen, geçersiz), yeni → eski
export async function onayGecmisiHtml() {
  let liste = [];
  try {
    liste = await fsTumBelgeler('onay_talepleri');
    ata_ONAY_LISTE(liste);
  } catch (e) {
    liste = ONAY_LISTE;
  }
  const biten = liste
    .filter(x => x.durum !== 'bekliyor')
    .sort(
      (a, b) => ((b.karar && b.karar.zaman) || b.talepZaman || 0) - ((a.karar && a.karar.zaman) || a.talepZaman || 0)
    )
    .slice(0, 300);
  if (!biten.length)
    return `<div class="empty" style="padding:24px 0;"><div class="empty-text">${t('onay_gecmisi_yok')}</div></div>`;
  return biten.map(x => onayKartHtml(x, false)).join('');
}
