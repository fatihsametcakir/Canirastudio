import { ORTAM } from '../cekirdek/ortam.js';
import { S } from '../cekirdek/durum.js';
import { guvenliDeger } from '../cekirdek/guvenli-metin.js';
import { t } from '../dil/ceviri.js';
import { srvMsg } from '../egitmen-paneli/baglanti.js';
import { PORTAL_OG_ID, ata_PORTAL_OG_ID, portalAc, renderPortalIcerik } from './portal.js';
import { portalSifreDegistirModal } from './portal-sifre.js';

// Portal oturum kontrolü
// Güvenli portal: tüm işlemler sunucu fonksiyonundan geçer (veritabanına doğrudan erişim yok)
export const PORTAL_API = ORTAM.sunucu;
/** @type {any} */ export let PORTAL_TOKEN = null;
/** @param {string} islem @param {any} [ekstra] */
export async function portalApi(islem, ekstra) {
  let r;
  try {
    r = await fetch(PORTAL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ islem, token: PORTAL_TOKEN, ...(ekstra || {}) })
    });
  } catch (e) {
    throw new Error(t('srv_ag_hata'));
  }
  let d = {};
  try {
    d = await r.json();
  } catch (e) {}
  if (!r.ok) {
    if (r.status === 401 && d.oturum === false) {
      portalOturumDustu();
    }
    const err = new Error(srvMsg(d.hata) || t('srv_islem_basarisiz') + ' (' + r.status + ')');
    err.durum = r.status;
    throw err;
  }
  return d;
}
function portalOturumDustu() {
  try {
    sessionStorage.removeItem('portal_token');
    localStorage.removeItem('portal_token');
  } catch (e) {}
  PORTAL_TOKEN = null;
  ata_PORTAL_OG_ID(null);
  location.reload();
}
// Sunucudan yalnızca bu öğrencinin verisi gelir; S'ye yerleştirilir
export async function portalVeriYukle() {
  const d = await portalApi('veri');
  if (d.ilkGiris) return { ilkGiris: true };
  const g = guvenliDeger;
  for (const k of [
    'ogrenciler',
    'siniflar',
    'odemeler',
    'yoklamalar',
    'ozelPaketler',
    'ozelSeanslar',
    'ogrenciGecmisi',
    'tatiller',
    'egitmenler'
  ])
    S[k] = (d[k] || []).map(x => g(x));
  S._portalNotlar = (d.notlarim || []).map(x => g(x));
  S._portalHareket = d.hareketler ? g(d.hareketler) : null;
  S._portalOzel = d.ozel ? g(d.ozel) : null;
  return { ilkGiris: false };
}
export function portalLoginKontrol() {
  try {
    sessionStorage.removeItem('portal_og_id'); // eski biçim
    const tk = sessionStorage.getItem('portal_token') || localStorage.getItem('portal_token');
    if (tk) {
      PORTAL_TOKEN = tk;
      document.getElementById('login-screen').style.display = 'none';
      return true;
    }
  } catch (e) {}
  return false;
}
// Sayfa yenilenince / açılışta kayıtlı portal oturumunu sürdür
export async function portalOturumBaslat() {
  try {
    const r = await portalVeriYukle();
    const og = S.ogrenciler[0];
    if (r.ilkGiris) {
      portalIlkGirisAc('');
      return;
    }
    if (!og) throw new Error(t('srv_kayit_yok'));
    ata_PORTAL_OG_ID(og.id);
    portalAc();
  } catch (e) {
    portalOturumDustu();
  }
}
/** @param {string} ad */
export function portalIlkGirisAc(ad) {
  document.body.classList.add('portal-modu');
  document.getElementById('login-screen').style.display = 'none';
  const ps = document.getElementById('portal-screen');
  ps.style.display = 'flex';
  document.getElementById('portal-ad').textContent = t('merhaba') + (ad ? ', ' + ad : '') + '!';
  document.getElementById('portal-siniflar').textContent = '';
  // Şifre belirlenmeden veri gösterilmez; pencere kapatılsa bile ekranda belirgin bir düğme kalır
  document.getElementById('portal-icerik').innerHTML =
    '<div class="portal-card" style="text-align:center;padding:28px 18px;"><div style="font-size:34px;margin-bottom:8px;">🔑</div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">' +
    t('portal_devam_sifre') +
    '</div><div style="font-size:13px;color:var(--text3);margin-bottom:16px;line-height:1.5;">' +
    t('portal_devam_aciklama') +
    '</div><button class="btn" style="width:100%;padding:13px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalSifreDegistirModal(true)">' +
    t('sifre_belirle') +
    '</button></div>';
  document.querySelectorAll('.portal-tab-row,#portal-nav,#portal-sifre-btn').forEach(e => (e.style.display = 'none'));
  portalSifreDegistirModal(true);
}

// Başka modüllerden değiştirilebilen değerler
export function ata_PORTAL_TOKEN(v) {
  return (PORTAL_TOKEN = v);
}
export function ata_portalApi(v) {
  return (portalApi = v);
}

export function baslat() {
  setInterval(() => {
    // açık portalda veriyi tazele
    if (
      PORTAL_TOKEN &&
      PORTAL_OG_ID &&
      !document.hidden &&
      document.getElementById('portal-screen').style.display !== 'none'
    ) {
      portalVeriYukle()
        .then(r => {
          if (!r.ilkGiris) renderPortalIcerik();
        })
        .catch(() => {});
    }
  }, 60000);
}
