import { S } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';
import { portalAc, renderPortalIcerik } from './portal.js';
import { portalSifreDegistirModal } from './portal-sifre.js';
import { PORTAL_OG_ID, PORTAL_TOKEN, ata_PORTAL_OG_ID, ata_PORTAL_TOKEN } from './durum.js';
import { portalApi, portalOturumDustu, portalVeriYukle } from './portal-sunucu.js';

export function portalLoginKontrol() {
  try {
    sessionStorage.removeItem('portal_og_id'); // eski biçim
    const tk = sessionStorage.getItem('portal_token') || localStorage.getItem('portal_token');
    if (tk) {
      ata_PORTAL_TOKEN(tk);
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

export async function portalLoginDene() {
  const girilenTel = document.getElementById('login-tel').value;
  const sifre = document.getElementById('login-og-sifre').value.trim();
  const errEl = document.getElementById('login-error');
  if (!girilenTel.trim() || !sifre) {
    errEl.style.display = 'block';
    errEl.textContent = t('tel_sifre_zorunlu');
    return;
  }
  const btn = document.querySelector('#login-ogrenci-fields .btn');
  btn.disabled = true;
  btn.textContent = t('kontrol_ediliyor');
  try {
    const hatirla = !!document.getElementById('og-beni-hatirla')?.checked;
    const d = await portalApi('giris', { tel: girilenTel, sifre, hatirla });
    ata_PORTAL_TOKEN(d.token);
    // "Beni hatırla": şifre değil, sunucuda süreli oturum anahtarı saklanır (60 gün); telefon numarası forma otomatik yazılır
    try {
      sessionStorage.removeItem('portal_token');
      localStorage.removeItem('portal_token');
      (hatirla ? localStorage : sessionStorage).setItem('portal_token', d.token);
      if (hatirla) localStorage.setItem('portal_tel', girilenTel);
      else localStorage.removeItem('portal_tel');
    } catch (e) {}
    document.getElementById('login-screen').style.display = 'none';
    if (d.ilkGiris) {
      portalIlkGirisAc(d.ad);
      return;
    }
    const r = await portalVeriYukle();
    ata_PORTAL_OG_ID(S.ogrenciler[0].id);
    portalAc();
  } catch (e) {
    errEl.style.display = 'block';
    errEl.textContent = e.message || t('eg_giris_basarisiz');
    setTimeout(() => (errEl.style.display = 'none'), 5000);
    btn.disabled = false;
    btn.textContent = t('giris_yap');
  }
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
