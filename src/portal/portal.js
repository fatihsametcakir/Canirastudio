import { S } from '../cekirdek/durum.js';
import { kayitEkle } from '../cekirdek/havuz.js';
import { t } from '../dil/ceviri.js';
import { ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';
import { closeModal } from '../ortak/pencere.js';
import { renderPortalBilgiler } from './portal-bilgiler.js';
import { renderPortalNot } from './portal-not.js';
import { renderPortalOdemeler } from './portal-odemeler.js';
import { renderPortalTakvim } from './portal-takvim.js';
import { renderPortalYoklama } from './portal-yoklama.js';
import { PORTAL_OG_ID, PORTAL_TAB, PORTAL_TOKEN, ata_PORTAL_OG_ID, ata_PORTAL_TAB, ata_PORTAL_TOKEN } from './durum.js';
import { PORTAL_API } from '../ortak/sunucu.js';

export function demoGiris() {
  document.getElementById('demo-search').value = '';
  demoAra('');
  const dm = document.getElementById('m-demo-sec');
  dm.style.display = 'flex';
  dm.style.zIndex = '99999';
  document.body.style.overflow = 'hidden';
}
/** @param {string | null} ogId */
export function demoOgrenciSec(ogId) {
  closeModal('m-demo-sec');
  let og;
  if (!ogId) {
    og = /** @type {Ogrenci} */ ({ id: '__demo__', ad: 'Demo', soyad: 'Öğrenci', durum: 'aktif' });
    if (!S.ogrenciler.find(o => o.id === '__demo__')) kayitEkle('ogrenciler', og);
  } else {
    og = S.ogrenciler.find(o => o.id === ogId);
    if (!og) return;
  }
  document.body.classList.add('portal-modu');
  ata_PORTAL_OG_ID(og.id);
  const siniflar = S.siniflar.filter(s => (s.kayitlar || []).some(k => k.ogrenciId === og.id));
  document.getElementById('login-screen').style.display = 'none';
  const ps = document.getElementById('portal-screen');
  ps.style.display = 'flex';
  document.getElementById('portal-ad').textContent = t('merhaba') + ', ' + og.ad + ' ' + (og.soyad || '') + ' 👋';
  document.getElementById('portal-siniflar').textContent = ogId ? og.tel || '' : t('portal_demo');
  portalTab('bilgiler');
}
export function portalAc() {
  document.body.classList.add('portal-modu');
  const og = S.ogrenciler.find(o => o.id === PORTAL_OG_ID);
  if (!og) return;
  const siniflar = S.siniflar.filter(s => (s.kayitlar || []).some(k => k.ogrenciId === og.id));
  document.getElementById('portal-ad').textContent = t('merhaba') + ', ' + og.ad + ' ' + (og.soyad || '') + '!';
  document.getElementById('portal-siniflar').textContent = og.tel || '';
  document.getElementById('portal-screen').style.display = 'flex';
  portalTab('bilgiler');
  if (!PORTAL_TOKEN) portalIlkGirisSifreDegistirKontrol(og); // yalnız yönetici demo modunda
}
// İlk girişte şifre değiştirme isteği
/** @param {Ogrenci} og */
async function portalIlkGirisSifreDegistirKontrol(og) {
  // Yönetici demo modunda şifre belirleme istenmez (şifre kayıtları yalnızca sunucu fonksiyonu ve sahip tarafından okunur)
}
export function portalCikis() {
  if (PORTAL_TOKEN) {
    try {
      fetch(PORTAL_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ islem: 'cikis', token: PORTAL_TOKEN }),
        keepalive: true
      });
    } catch (e) {}
  }
  try {
    sessionStorage.removeItem('portal_token');
    localStorage.removeItem('portal_token');
  } catch (e) {}
  ata_PORTAL_TOKEN(null);
  ata_PORTAL_OG_ID(null);
  document.getElementById('portal-screen').style.display = 'none';
  location.reload();
}
// Portal sekme geçişi
/** @param {string} t */
export function portalTab(t) {
  ata_PORTAL_TAB(t);
  ['bilgiler', 'takvim', 'odemeler', 'yoklama', 'not'].forEach(tab => {
    document.getElementById('ptab-' + tab).classList.toggle('active', tab === t);
  });
  try {
    var _pn = document.getElementById('portal-nav');
    if (_pn && _pn.__nvWarm) _pn.__nvWarm();
  } catch (e) {}
  renderPortalIcerik();
}
export function renderPortalIcerik() {
  const el = document.getElementById('portal-icerik');
  const og = S.ogrenciler.find(o => o.id === PORTAL_OG_ID);
  if (!og || !el) return;

  try {
    if (PORTAL_TAB === 'bilgiler') {
      renderPortalBilgiler(el, og);
    } else if (PORTAL_TAB === 'takvim') {
      renderPortalTakvim(el, og);
    } else if (PORTAL_TAB === 'odemeler') {
      renderPortalOdemeler(el, og);
    } else if (PORTAL_TAB === 'yoklama') {
      renderPortalYoklama(el, og);
    } else if (PORTAL_TAB === 'not') {
      renderPortalNot(el, og);
    }
  } catch (e) {
    console.error(e);
    el.innerHTML =
      '<div class="portal-card" style="text-align:center;padding:22px;"><div style="font-size:14px;font-weight:600;margin-bottom:6px;">' +
      t('portal_bolum_yuklenemedi') +
      '</div><div style="font-size:12px;color:var(--text3);word-break:break-word;">' +
      String((e && e.message) || e).replace(/[<>&]/g, ' ') +
      '</div></div>';
  }
}
/** @param {string} q */
export function demoAra(q) {
  const liste = document.getElementById('demo-liste');
  const aktifler = S.ogrenciler.filter(ogSayilanAktifMi);
  const filtre = q.trim().toLowerCase();
  const sonuclar = filtre
    ? aktifler.filter(o => (o.ad + ' ' + (o.soyad || '')).toLowerCase().includes(filtre))
    : aktifler;
  let html = `<div onclick="demoOgrenciSec(null)" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border2);background:var(--surface2);cursor:pointer;">
    <div style="width:36px;height:36px;border-radius:50%;background:var(--purplebg);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;">🎭</div>
    <div><div style="font-size:14px;font-weight:600;">${t('demo_mod')}</div><div style="font-size:12px;color:var(--text3);">${t('gercek_veri_yok')}</div></div>
  </div>`;
  html += sonuclar
    .map(og => {
      const initials = (og.ad[0] + (og.soyad ? og.soyad[0] : '')).toUpperCase();
      const siniflar = S.siniflar.filter(s => (s.kayitlar || []).some(k => k.ogrenciId === og.id));
      return `<div onclick="demoOgrenciSec('${og.id}')" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border2);background:var(--surface);cursor:pointer;">
      <div><div style="font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet || ''}">${og.ad} ${og.soyad || ''}</span></div><div style="font-size:12px;color:var(--text3);">${siniflar.map(s => s.ad).join(', ') || t('sinif_yok')}</div></div>
    </div>`;
    })
    .join('');
  liste.innerHTML = html;
}
/** @param {Function} v */
export function ata_portalAc(v) {
  return (portalAc = v);
}
