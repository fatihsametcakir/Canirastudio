import { t } from '../dil/ceviri.js';
import { egTab } from './panel.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { EG_TAB, EG_TOKEN, ata_EG_TOKEN } from './durum.js';
import { PORTAL_API, portalApiAnonim } from '../ortak/sunucu.js';
import { egApi, egOturumDustu, egVeriTazele, egVeriYerlestir } from './sunucu.js';

export function egitmenLoginKontrol() {
  try {
    const tk = sessionStorage.getItem('egitmen_token') || localStorage.getItem('egitmen_token');
    if (tk) {
      ata_EG_TOKEN(tk);
      document.getElementById('login-screen').style.display = 'none';
      return true;
    }
  } catch (e) {}
  return false;
}
export async function egitmenLoginDene() {
  const tel = document.getElementById('login-eg-tel').value,
    sifre = document.getElementById('login-eg-sifre').value.trim();
  const errEl = document.getElementById('login-error'),
    btn = document.getElementById('eg-giris-btn');
  if (!tel.trim() || !sifre) {
    errEl.style.display = 'block';
    errEl.textContent = t('tel_sifre_zorunlu');
    return;
  }
  btn.disabled = true;
  btn.textContent = t('kontrol_ediliyor');
  try {
    const hatirla = !!document.getElementById('eg-beni-hatirla')?.checked;
    const d = await portalApiAnonim('egitmen_giris', { tel, sifre, hatirla });
    ata_EG_TOKEN(d.token);
    try {
      sessionStorage.removeItem('egitmen_token');
      localStorage.removeItem('egitmen_token');
      (hatirla ? localStorage : sessionStorage).setItem('egitmen_token', d.token);
      if (hatirla) localStorage.setItem('egitmen_tel', tel);
      else localStorage.removeItem('egitmen_tel');
    } catch (e) {}
    document.getElementById('login-screen').style.display = 'none';
    await egitmenBaslat(d.ilkGiris, d.ad);
  } catch (e) {
    errEl.style.display = 'block';
    errEl.textContent = e.message || t('eg_giris_basarisiz');
    setTimeout(() => (errEl.style.display = 'none'), 5000);
    btn.disabled = false;
    btn.textContent = t('giris_yap');
  }
}
/** @param {boolean} ilkGiris @param {any} [ad] */
export async function egitmenBaslat(ilkGiris, ad) {
  document.body.classList.add('portal-modu');
  document.getElementById('egitmen-screen').style.display = 'flex';
  if (ilkGiris === undefined) {
    // sayfa yenilendi: sunucudan öğren
    try {
      const d = await egApi('e_veri');
      if (d.ilkGiris) ilkGiris = true;
      else egVeriYerlestir(d);
    } catch (e) {
      egOturumDustu();
      return;
    }
  } else if (!ilkGiris) {
    await egVeriTazele();
  }
  if (ilkGiris) {
    document.getElementById('eg-baslik').textContent = t('merhaba') + (ad ? ', ' + ad : '') + '!';
    document.getElementById('eg-icerik').innerHTML =
      `<div class="portal-card" style="text-align:center;padding:28px 18px;"><div style="font-size:34px;margin-bottom:8px;">🔑</div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">${t('portal_devam_sifre')}</div><button class="btn btn-purple" style="margin-top:12px;" onclick="egSifreModal(true)">${t('sifre_belirle')}</button></div>`;
    document.querySelector('#egitmen-screen .bottom-nav').style.display = 'none';
    egSifreModal(true);
    return;
  }
  document.querySelector('#egitmen-screen .bottom-nav').style.display = 'flex';
  egTab(EG_TAB);
}
export function egitmenCikis() {
  if (EG_TOKEN) {
    try {
      fetch(PORTAL_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ islem: 'cikis', token: EG_TOKEN }),
        keepalive: true
      });
    } catch (e) {}
  }
  try {
    sessionStorage.removeItem('egitmen_token');
    localStorage.removeItem('egitmen_token');
  } catch (e) {}
  ata_EG_TOKEN(null);
  location.reload();
}
/** @param {boolean} ilk */
export function egSifreModal(ilk) {
  document.getElementById('m-kayit-islem-title').textContent = ilk ? t('sifre_belirle') : t('sifre_degistir');
  document.getElementById('m-kayit-islem-content').innerHTML =
    `<div style="font-size:13px;color:var(--text2);margin-bottom:14px;">${ilk ? t('eg_sifre_ilk_aciklama') : t('yeni_sifre_gir_mesaj')}</div>
    ${ilk ? '' : '<div class="field"><label>' + t('mevcut_sifre') + '</label><input class="eg-in" id="egs-eski" type="password" autocomplete="current-password"/></div>'}
    <div class="field"><label>${t('yeni_sifre')}</label><input class="eg-in" id="egs-yeni" type="password" autocomplete="new-password"/></div>
    <div class="field"><label>${t('tekrar')}</label><input class="eg-in" id="egs-tekrar" type="password" autocomplete="new-password"/></div>
    <div style="display:flex;gap:8px;margin-top:14px;">${ilk ? '' : '<button class="btn btn-ghost" style="flex:1;" onclick="closeModal(\'m-kayit-islem\')">' + t('btn_iptal') + '</button>'}<button class="btn btn-purple" style="flex:1;" onclick="egSifreKaydet(${ilk})">${t('btn_kaydet')}</button></div>`;
  openModal('m-kayit-islem');
}
/** @param {unknown} ilk */
export async function egSifreKaydet(ilk) {
  const yeni = document.getElementById('egs-yeni').value.trim(),
    tekrar = document.getElementById('egs-tekrar').value.trim();
  if (yeni.length < 6) {
    alert(t('en_az_6_uyari'));
    return;
  }
  if (yeni !== tekrar) {
    alert(t('sifreler_eslesmiyor'));
    return;
  }
  try {
    await egApi('e_sifre', { yeni, eski: document.getElementById('egs-eski')?.value || '' });
    closeModal('m-kayit-islem');
    toastGoster('✓ ' + t('sifre_guncellendi'));
    if (ilk) await egitmenBaslat(false);
  } catch (e) {
    alert(t('hata') + ': ' + e.message);
  }
}

export function baslat() {
  (function () {
    try {
      const t = localStorage.getItem('egitmen_tel');
      document.addEventListener('DOMContentLoaded', () => {
        const i = document.getElementById('login-eg-tel');
        if (i && t) i.value = t;
      });
    } catch (x) {}
  })();
}
