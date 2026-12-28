import { bildirimHareketHtml } from './bildirim-kartlari.js';
import { bildirimGoruldu_isaretle, bildirimYeniSayi } from './bildirim-olaylari.js';
import { PAGE, ata_PAGE, ata_PREV_PAGE } from '../cekirdek/durum.js';
import { formatDate } from '../cekirdek/tarih.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { sifreTalepBasla, sifreTalepGecmisHtml, sifreTalepHtml, stBekleyen } from '../giris/sifre-talebi.js';
import { onayBekleyenlerimHtml, onayGecmisiHtml, onayPanelHtml } from '../onay/onay-listesi.js';
import { ONAY_LISTE, ata_ONAY_LISTE, onayKendiEposta } from '../onay/onay-talebi.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { setTopbar, showPage } from '../ortak/gezinme.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { drawerKapat } from '../uygulama/menu.js';
import { fsTumBelgeler } from '../yonetim/yedekleme.js';

let _adminNotifUnsub = null;
export function adminNotifBaslat() {
  const btn = document.getElementById('notif-btn');
  if (!btn) return;
  btn.style.display = 'flex';
  setInterval(() => {
    try {
      notifBadgeGuncelle();
    } catch (e) {}
  }, 5000); // yeni ödeme/öğrenci hareketleri geldikçe rozet güncellensin

  _adminNotifUnsub = db.collection('ogrenci_notlar').onSnapshot(
    snap => {
      _NOTIF_N = snap.docs.filter(d => !d.data().okundu).length;
      notifBadgeGuncelle();
    },
    err => console.warn('notif', err)
  );
  // Yeni (bekleyen) kayıt başvuruları da çanda sayılır
  try {
    db.collection('onay_talepleri').onSnapshot(
      snap => {
        const ben = onayKendiEposta();
        ata_ONAY_LISTE(snap.docs.map(d => ({ ...d.data(), id: d.id })));
        _NOTIF_O = ONAY_LISTE.filter(x => x.durum === 'bekliyor' && x.talepEden !== ben).length;
        notifBadgeGuncelle();
      },
      err => console.warn('notif-onay', err)
    );
  } catch (e) {}
  try {
    db.collection('kayit_basvurulari').onSnapshot(
      snap => {
        _NOTIF_B = snap.docs.filter(d => (d.data().durum || 'beklemede') === 'beklemede').length;
        notifBadgeGuncelle();
      },
      err => console.warn('notif-kayit', err)
    );
  } catch (e) {}
}
export let _NOTIF_N = 0,
  _NOTIF_B = 0,
  _NOTIF_O = 0,
  BILDIRIM_TAB = 'notlar';
// ── Hareket bildirimleri (Ödemeler / Öğrenciler): herkese düşer, işlemi yapan hariç; okundu durumu her kullanıcıda ayrı ──
export const BILDIRIM_BASLANGIC = Date.UTC(2026, 10, 28, 13, 40);
export function notifBadgeGuncelle() {
  sifreTalepBasla();
  const sayi =
      stBekleyen().length + _NOTIF_N + _NOTIF_B + _NOTIF_O + bildirimYeniSayi('odeme') + bildirimYeniSayi('ogrenci'),
    badge = document.getElementById('notif-badge');
  if (badge) {
    const _bd = sayi > 0 ? 'flex' : 'none',
      _bt = String(sayi > 9 ? '9+' : sayi);
    if (badge.style.display !== _bd) badge.style.display = _bd;
    if (badge.textContent !== _bt) badge.textContent = _bt;
  }
  const _nb = document.getElementById('notif-btn');
  if (_nb) _nb.classList.toggle('notif-yanip', sayi > 0);
}
export function bildirimlerAcBas() {
  let tab = 'notlar';
  if (stBekleyen().length) tab = 'onay';
  else if (bildirimYeniSayi('odeme') + bildirimYeniSayi('ogrenci') > 0) tab = 'tumu';
  else if (_NOTIF_N + _NOTIF_B > 0) tab = 'notlar';
  else if (_NOTIF_O > 0) tab = 'onay';
  else if (bildirimYeniSayi('odeme') > 0) tab = 'odeme';
  else if (bildirimYeniSayi('ogrenci') > 0) tab = 'ogrenci';
  bildirimlerAc(tab);
}
function closeDrawerIfOpen() {
  const d = document.getElementById('drawer');
  if (d && d.classList.contains('open') && typeof drawerKapat === 'function') drawerKapat(true);
}
export async function bildirimlerAc(tab) {
  if (typeof tab === 'string') BILDIRIM_TAB = tab;
  const tumNotlar = await fsTumBelgeler('ogrenci_notlar');
  const notlar = tumNotlar
    .filter(n => !n.okundu && !n.arsiv)
    .sort((a, b) => b.olusturma - a.olusturma)
    .slice(0, 50);
  let bekleyenBasvuru = 0;
  try {
    bekleyenBasvuru = (await fsTumBelgeler('kayit_basvurulari')).filter(
      b => (b.durum || 'beklemede') === 'beklemede'
    ).length;
  } catch (e) {}
  const basvuruKart = bekleyenBasvuru
    ? `<div class="portal-not-item" style="--k:var(--amber);cursor:pointer;" onclick="closeModal('m-bildirimler');drawerSayfaAc('kayit-taslak',{textContent:'📝 Kayıt Formu'})"><div style="display:flex;align-items:center;gap:8px;"><div style="font-size:13px;font-weight:600;flex:1;">📥 ${bekleyenBasvuru} yeni kayıt başvurusu bekliyor</div><span class="badge badge-purple" style="font-size:10px;">${t('yeni')}</span><span style="color:var(--text3);">›</span></div><div style="font-size:12px;color:var(--text2);margin-top:4px;">Kayıt Formu sayfasında incelemek için dokunun.</div></div>`
    : '';

  let html = basvuruKart;
  if (!notlar.length && !bekleyenBasvuru) {
    html = '<div class="empty" style="padding:24px 0;"><div class="empty-text">Okunmamış mesaj yok ✓</div></div>';
  } else {
    html += notlar
      .map(
        n => `<div class="portal-not-item${!n.okundu ? ' bld-yeni' : ''}" style="${!n.okundu ? '--k:var(--purple);' : ''}">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
        <div style="font-size:13px;font-weight:600;flex:1;">${waHtmlEsc(n.ad)}</div>
        ${!n.okundu ? `<span class="badge badge-purple" style="font-size:10px;">${t('yeni')}</span>` : ''}
        <span style="font-size:11px;color:var(--text3);">${formatDate(n.tarih)}</span>
      </div>
      <div style="font-size:13px;color:var(--text2);line-height:1.5;">${waHtmlEsc(n.mesaj)}</div>
      <div class="bld-ok"><button class="btn b-nt" onclick="ogrMesajOkundu('${n.id}')">✓ Okundu</button></div>
    </div>`
      )
      .join('');
  }

  const okunmamis = notlar.filter(n => !n.okundu).length;
  const ust = okunmamis
    ? `<button class="btn b-dk" style="width:100%;margin-bottom:var(--bosluk);" id="bildirim-okundu-btn" onclick="bildirimlerOkunduYap()">✓ ${t('okundu_yap')} (${okunmamis})</button>`
    : '';
  const sekme = (k, ad, n) =>
    `<button class="btn btn-sm" style="flex:1;${BILDIRIM_TAB === k ? 'background:var(--accent);color:#fff;' : 'background:var(--surface2);color:var(--text2);'}" onclick="bildirimlerAc('${k}')">${ad}${n > 0 ? '<span class="bld-n">' + n + '</span>' : ''}</button>`;
  const sekmeler = `<div class="bld-sekmeler" style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:12px;"><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('tumu', L3('Tümü', 'All', 'Все'), bildirimYeniSayi('odeme') + bildirimYeniSayi('ogrenci'))}${sekme('odeme', t('bld_odemeler'), bildirimYeniSayi('odeme'))}${sekme('ogrenci', t('bld_ogrenciler'), bildirimYeniSayi('ogrenci'))}</div><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('notlar', t('ogrenci_notlari'), _NOTIF_N + _NOTIF_B)}${sekme('onay', t('onay_bildirimleri'), _NOTIF_O + stBekleyen().length)}</div><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('bekleyenlerim', t('onay_bekleyenler'), ONAY_LISTE.filter(x => x.durum === 'bekliyor' && x.talepEden === onayKendiEposta()).length)}${sekme('onaygecmis', t('onay_gecmisi'), 0)}</div></div>`;
  let icerik =
    ust +
    html +
    '<button class="btn b-nt" style="width:100%;min-height:48px;margin-top:var(--bosluk,4px);" onclick="ogrMesajSayfaAc()">Tüm öğrenci mesajlarını yönet ›</button>';
  if (BILDIRIM_TAB === 'onay') {
    const st = sifreTalepHtml(),
      o = await onayPanelHtml();
    icerik = st + (st && !ONAY_LISTE.length ? '' : o);
  }
  if (BILDIRIM_TAB === 'onaygecmis') {
    const st = sifreTalepGecmisHtml(),
      o = await onayGecmisiHtml();
    icerik = st + (st && !ONAY_LISTE.some(x => x.durum !== 'bekliyor') ? '' : o);
  }
  if (BILDIRIM_TAB === 'bekleyenlerim') icerik = await onayBekleyenlerimHtml();
  if (BILDIRIM_TAB === 'odeme' || BILDIRIM_TAB === 'ogrenci' || BILDIRIM_TAB === 'tumu') {
    icerik = (BILDIRIM_TAB === 'tumu' ? sifreTalepHtml() : '') + bildirimHareketHtml(BILDIRIM_TAB);
  }
  document.getElementById('bildirimler-sayfa-content').innerHTML = sekmeler + icerik;
  if (PAGE !== 'bildirimler') {
    // modal yerine tam ekran sayfa olarak aç (geri → önceki ekran)
    closeDrawerIfOpen();
    ata_PREV_PAGE(PAGE);
    ata_PAGE('bildirimler');
    showPage('bildirimler');
    setTopbar(true, t('bildirimler_baslik'));
    const fab = document.getElementById('mainFab');
    if (fab) fab.style.display = 'none';
    window.scrollTo(0, 0);
  }
  if (BILDIRIM_TAB === 'odeme' || BILDIRIM_TAB === 'ogrenci') {
    bildirimGoruldu_isaretle(BILDIRIM_TAB);
    notifBadgeGuncelle();
  }
  if (BILDIRIM_TAB === 'tumu') {
    bildirimGoruldu_isaretle('odeme');
    bildirimGoruldu_isaretle('ogrenci');
    notifBadgeGuncelle();
  } // bu kullanıcı için okundu; diğerlerinde kalır
}
export async function bildirimlerOkunduYap() {
  const btn = document.getElementById('bildirim-okundu-btn');
  if (btn) btn.disabled = true;
  try {
    const tum = await fsTumBelgeler('ogrenci_notlar');
    const okunmayan = tum.filter(n => !n.okundu);
    if (okunmayan.length) {
      const batch = db.batch();
      okunmayan.forEach(n => batch.update(db.collection('ogrenci_notlar').doc(n.id), { okundu: true }));
      await batch.commit();
    }
    _NOTIF_N = 0;
    notifBadgeGuncelle();
    bildirimlerAc();
    toastGoster('✓ ' + t('okundu_yapildi'));
  } catch (e) {
    alert(t('hata') + ': ' + e.message);
    if (btn) btn.disabled = false;
  }
}
function notiOkundu(id, el) {
  el.style.setProperty('--k', 'var(--sade-g)');
  el.classList.remove('bld-yeni');
  const yeni = el.querySelector('.badge-purple');
  if (yeni) yeni.remove();
  db.collection('ogrenci_notlar')
    .doc(id)
    .update({ okundu: true })
    .catch(() => {});
}
