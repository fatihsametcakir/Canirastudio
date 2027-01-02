import { S } from '../cekirdek/durum.js';
import { t } from '../dil/ceviri.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { portalAc } from './portal.js';
import { PORTAL_TOKEN, ata_PORTAL_OG_ID } from './durum.js';
import { portalApi, portalVeriYukle } from './portal-sunucu.js';

// Portal şifre değiştir
/** @param {boolean} [ilkGiris] */
export function portalSifreDegistirModal(ilkGiris = false) {
  const mesaj = ilkGiris ? t('ilk_giris_mesaj') : t('yeni_sifre_gir_mesaj');

  const html = `<div style="font-size:13px;color:var(--text2);margin-bottom:16px;">${mesaj}</div>
    ${!ilkGiris && PORTAL_TOKEN ? `<div class="field"><label>${t('mevcut_sifre')}</label><input id="ps-eski" type="password" autocomplete="current-password" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px 14px;color:var(--text);font-size:15px;"/></div>` : ''}
    <div class="field"><label>${t('yeni_sifre')}</label><input id="ps-yeni" type="password" placeholder="${t('en_az_6')}" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px 14px;color:var(--text);font-family:Inter,sans-serif;font-size:15px;outline:none;"/></div>
    <div class="field"><label>${t('tekrar')}</label><input id="ps-tekrar" type="password" placeholder="${t('tekrar_girin')}" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px 14px;color:var(--text);font-family:Inter,sans-serif;font-size:15px;outline:none;"/></div>
    <div style="display:flex;gap:8px;margin-top:16px;">
      ${!ilkGiris ? `<button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')" data-i18n="btn_iptal">İptal</button>` : ''}
      <button class="btn" style="flex:1;padding:13px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalSifreKaydet(${ilkGiris})" data-i18n="btn_kaydet">Kaydet</button>
    </div>`;

  document.getElementById('m-kayit-islem-title').textContent = ilkGiris ? t('sifre_belirle') : t('sifre_degistir');
  document.getElementById('m-kayit-islem-content').innerHTML = html;
  openModal('m-kayit-islem');
  setTimeout(() => document.getElementById('ps-yeni')?.focus(), 300);
}
/** @param {unknown} ilkGiris */
export async function portalSifreKaydet(ilkGiris) {
  const yeni = document.getElementById('ps-yeni')?.value.trim();
  const tekrar = document.getElementById('ps-tekrar')?.value.trim();
  if (!yeni || yeni.length < 6) {
    alert(t('en_az_6_uyari'));
    return;
  }
  if (yeni !== tekrar) {
    alert(t('sifreler_eslesmiyor'));
    return;
  }
  try {
    if (PORTAL_TOKEN) {
      await portalApi('sifre', { yeni, eski: document.getElementById('ps-eski')?.value || '' });
      closeModal('m-kayit-islem');
      toastGoster('✓ ' + t('sifre_guncellendi'));
      if (ilkGiris) {
        document.querySelectorAll('.portal-tab-row,#portal-nav,#portal-sifre-btn').forEach(e => (e.style.display = ''));
        const r = await portalVeriYukle();
        ata_PORTAL_OG_ID(S.ogrenciler[0].id);
        portalAc();
      }
      return;
    }
    // Yönetici demo modu (gerçek öğrenci hesabı değiştirilmez)
    closeModal('m-kayit-islem');
    toastGoster(t('portal_demo_sifre'));
  } catch (e) {
    alert(t('hata') + ': ' + e.message);
  }
}
