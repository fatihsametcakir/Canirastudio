import { ORTAM } from '../cekirdek/ortam.js';
import { t } from '../dil/ceviri.js';
import { PORTAL_OG_ID } from '../portal/portal.js';

// ── LISTENERS ──────────────────────────────────────────
// iOS'ta otomatik "Yükle" önerisi (beforeinstallprompt) desteklenmediği için,
// Safari'de ve henüz ana ekrana eklenmemişse kullanıcıya bunu kendiliğinden hatırlatan bir banner
export function iosInstallBanneriGoster() {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  if (!isIOS || isStandalone || PORTAL_OG_ID) return;
  const sonKapatma = localStorage.getItem('ios_install_banner_kapatildi');
  if (sonKapatma && Date.now() - Number(sonKapatma) < 14 * 24 * 60 * 60 * 1000) return;
  if (document.getElementById('ios-install-banner')) return;
  const banner = document.createElement('div');
  banner.id = 'ios-install-banner';
  banner.style.cssText =
    "position:fixed;left:12px;right:12px;bottom:96px;z-index:500;background:linear-gradient(135deg,#a78bfa,#22d3ee);color:#0d0d14;border-radius:16px;padding:12px 14px;box-shadow:0 10px 30px -8px rgba(0,0,0,.5);display:flex;align-items:center;gap:10px;font-family:'DM Sans',sans-serif;max-width:456px;margin:0 auto;";
  banner.innerHTML = `
    <div style="font-size:22px;flex-shrink:0;">📲</div>
    <div style="flex:1;font-size:12.5px;line-height:1.4;font-weight:600;">${t('ios_install_banner_metin')}</div>
    <button onclick="iosInstallBanneriKapat()" style="background:rgba(13,13,20,.15);border:none;border-radius:50%;width:26px;height:26px;font-size:14px;cursor:pointer;flex-shrink:0;color:#0d0d14;">✕</button>
  `;
  document.body.appendChild(banner);
}
export function iosInstallBanneriKapat() {
  localStorage.setItem('ios_install_banner_kapatildi', String(Date.now()));
  const b = document.getElementById('ios-install-banner');
  if (b) b.remove();
}
// ── PWA KURULUM ────────────────────────────────────────
// Android Chrome'da "Ana ekrana ekle" banner'ı yakala
let pwaInstallPrompt = null;
export function pwaKur() {
  if (pwaInstallPrompt) {
    pwaInstallPrompt.prompt();
  }
}

export function baslat() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    pwaInstallPrompt = e;
    // Ayarlar sayfasında buton göster
    const btn = document.getElementById('pwa-install-btn');
    if (btn) btn.style.display = 'flex';
  });
  window.addEventListener('appinstalled', () => {
    pwaInstallPrompt = null;
    const btn = document.getElementById('pwa-install-btn');
    if (btn) btn.style.display = 'none';
  });
  // Service Worker — offline cache
  if (ORTAM.servisCalisani && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
