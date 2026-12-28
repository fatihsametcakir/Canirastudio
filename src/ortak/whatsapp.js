import { db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { closeModal, openModal } from './pencere.js';

// ── WhatsApp şablon sistemi ────────────────────────────
export const WA_VARSAYILAN = {
  doldu: `Merhaba {ad}, {sinif} ders paketinizin süresi dolmuştur. Devam etmek için yenileme yapabilirsiniz 🎶`,
  yakin: `Merhaba {ad}, {sinif} ders paketiniz {gun} gün içinde dolacak. Yenileme için uygun bir zaman belirleyelim 🎶`,
  hatirla: `Merhaba {ad}, {sinif} ders paketiniz {gun} gün içinde doluyor. Hatırlatmak istedik 🎶`,
  genel: `Merhaba {ad}, Can & Irina Studio'dan yazıyoruz 🎶`,
  kampanya: `Merhaba {ad}, Can & Irina Studio'dan yazıyoruz 🎶`
};
export let WA_SABLON = { ...WA_VARSAYILAN };
export async function waSablonYukle() {
  // Önce Firestore'dan dene (tüm cihazlarda ortak)
  try {
    const snap = await db.collection('ayarlar').doc('waSablon').get();
    if (snap.exists) {
      WA_SABLON = { ...WA_VARSAYILAN, ...snap.data() };
      localStorage.setItem('wa_sablon', JSON.stringify(WA_SABLON)); // yerel önbelleği de güncelle
    } else {
      // Firestore'da yok — bu cihazda daha önce özelleştirilmiş mi bak, varsa Firestore'a taşı
      let yerel = null;
      try {
        const k = localStorage.getItem('wa_sablon');
        if (k) yerel = JSON.parse(k);
      } catch (e) {}
      if (yerel) {
        WA_SABLON = { ...WA_VARSAYILAN, ...yerel };
        try {
          await db.collection('ayarlar').doc('waSablon').set(WA_SABLON);
        } catch (e) {}
      }
    }
  } catch (e) {
    // Firestore'a erişilemedi — yerel önbelleğe düş
    try {
      const k = localStorage.getItem('wa_sablon');
      if (k) WA_SABLON = { ...WA_VARSAYILAN, ...JSON.parse(k) };
    } catch (e2) {}
  }
  // Ayarlar sayfasındaki alanları doldur
  const el = id => document.getElementById(id);
  if (el('wa-tpl-doldu')) el('wa-tpl-doldu').value = WA_SABLON.doldu;
  if (el('wa-tpl-yakın')) el('wa-tpl-yakın').value = WA_SABLON.yakin;
  if (el('wa-tpl-hatirla')) el('wa-tpl-hatirla').value = WA_SABLON.hatirla;
  if (el('wa-tpl-genel')) el('wa-tpl-genel').value = WA_SABLON.genel;
  if (el('wa-tpl-kampanya')) el('wa-tpl-kampanya').value = WA_SABLON.kampanya;
}
export function openWaSablonModal() {
  waSablonYukle();
  openModal('m-wa-sablon');
}
export async function waSablonKaydet() {
  WA_SABLON.doldu = document.getElementById('wa-tpl-doldu').value || WA_VARSAYILAN.doldu;
  WA_SABLON.yakin = document.getElementById('wa-tpl-yakın').value || WA_VARSAYILAN.yakin;
  WA_SABLON.hatirla = document.getElementById('wa-tpl-hatirla').value || WA_VARSAYILAN.hatirla;
  WA_SABLON.genel = document.getElementById('wa-tpl-genel').value || WA_VARSAYILAN.genel;
  WA_SABLON.kampanya = document.getElementById('wa-tpl-kampanya').value || WA_VARSAYILAN.kampanya;
  const btn = event.target;
  const org = btn.textContent;
  btn.textContent = t('yedek_hazirlaniyor');
  try {
    await db.collection('ayarlar').doc('waSablon').set(WA_SABLON);
    localStorage.setItem('wa_sablon', JSON.stringify(WA_SABLON)); // yerel önbellek, çevrimdışı hız için
    btn.textContent = '✓ ' + t('kaydedildi');
    btn.style.background = 'var(--greenbg)';
    btn.style.color = 'var(--green)';
    btn.style.border = '1px solid #34d39930';
  } catch (e) {
    btn.textContent = '✕ Hata';
    btn.style.background = 'var(--accentbg)';
    btn.style.color = 'var(--accent)';
  }
  setTimeout(() => {
    btn.textContent = org;
    btn.style.background = '';
    btn.style.color = '';
    btn.style.border = '';
  }, 1800);
}
export function waReplaceVars(tpl, ad, sinif, gun) {
  return tpl
    .replace(/\{ad\}/g, ad)
    .replace(/\{sinif\}/g, sinif || '')
    .replace(/\{gun\}/g, gun != null ? gun : '');
}
// WhatsApp
export function telGecerliMi(tel) {
  if (!tel) return false;
  const c = String(tel).replace(/\D/g, '');
  return c.length >= 5;
}
export function waLink(tel, msg) {
  const c = tel.replace(/\D/g, '');
  const n = c.startsWith('0') ? '90' + c.slice(1) : c.startsWith('90') ? c : '90' + c;
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(msg);
}
function waNumaraUyari(tel) {
  const mesaj = tel ? t('wa_format_gecersiz') + ' (' + tel + ')' : t('wa_numara_yok');
  alert(mesaj);
}
function waBtnAlert(tel, ad, si, dl) {
  const tpl = dl <= 0 ? WA_SABLON.doldu : dl <= 3 ? WA_SABLON.yakin : WA_SABLON.hatirla;
  const msg = waReplaceVars(tpl, ad, si, dl);
  return waBR(tel, msg);
}
function waBtnG(tel, ad) {
  return waBR(tel, waReplaceVars(WA_SABLON.genel, ad, '', ''));
}
export function waHtmlEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
export function waTikla(btn) {
  const tel = btn.getAttribute('data-tel') || '';
  const msg = btn.getAttribute('data-msg') || '';
  if (telGecerliMi(tel)) {
    window.open(waLink(tel, msg), '_blank');
  } else {
    waNumaraUyari(tel);
  }
}
function waBR(tel, msg) {
  const gecerli = telGecerliMi(tel);
  return `<button class="wa-btn${gecerli ? '' : ' wa-btn-devre-disi'}" data-tel="${waHtmlEsc(tel || '')}" data-msg="${waHtmlEsc(msg || '')}" onclick="waTikla(this)"><svg width="13" height="13" viewBox="0 0 24 24" fill="${gecerli ? '#25D366' : '#5c5a78'}"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.125.554 4.12 1.524 5.847L.057 23.57l5.938-1.56C7.68 22.949 9.765 23.5 12 23.5 18.627 23.5 24 18.127 24 11.5S18.627 0 12 0zm0 21.5c-1.944 0-3.752-.545-5.28-1.484l-.379-.225-3.523.927.94-3.433-.246-.392A9.469 9.469 0 012.5 11.5C2.5 6.253 6.753 2 12 2s9.5 4.253 9.5 9.5S17.247 21.5 12 21.5z"/></svg>WA</button>`;
}
export function waBtnPopup(tel, ad, sinif, gun, startKey) {
  const gecerli = telGecerliMi(tel);
  return `<button class="wa-btn${gecerli ? '' : ' wa-btn-devre-disi'}" data-tel="${waHtmlEsc(tel || '')}" data-ad="${waHtmlEsc(ad || '')}" data-sinif="${waHtmlEsc(sinif || '')}" data-gun="${waHtmlEsc(gun != null ? gun : '')}" data-start="${waHtmlEsc(startKey || 'genel')}" onclick="waPopupAcBtn(this)"><svg width="13" height="13" viewBox="0 0 24 24" fill="${gecerli ? '#25D366' : '#5c5a78'}"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.125.554 4.12 1.524 5.847L.057 23.57l5.938-1.56C7.68 22.949 9.765 23.5 12 23.5 18.627 23.5 24 18.127 24 11.5S18.627 0 12 0zm0 21.5c-1.944 0-3.752-.545-5.28-1.484l-.379-.225-3.523.927.94-3.433-.246-.392A9.469 9.469 0 012.5 11.5C2.5 6.253 6.753 2 12 2s9.5 4.253 9.5 9.5S17.247 21.5 12 21.5z"/></svg>WA</button>`;
}
let WA_POPUP_TEL = '',
  WA_POPUP_AD = '',
  WA_POPUP_SINIF = '',
  WA_POPUP_GUN = '';
export function waPopupAcBtn(btn) {
  const tel = btn.getAttribute('data-tel') || '';
  const ad = btn.getAttribute('data-ad') || '';
  const sinif = btn.getAttribute('data-sinif') || '';
  const gun = btn.getAttribute('data-gun') || '';
  const startKey = btn.getAttribute('data-start') || 'genel';
  if (!telGecerliMi(tel)) {
    waNumaraUyari(tel);
    return;
  }
  waPopupAc(tel, ad, sinif, gun, startKey);
}
function waPopupAc(tel, ad, sinif, gun, startKey) {
  WA_POPUP_TEL = tel || '';
  WA_POPUP_AD = ad || '';
  WA_POPUP_SINIF = sinif || '';
  WA_POPUP_GUN = gun != null ? gun : '';
  document.getElementById('wa-popup-kime').textContent = ad || '';
  waPopupSablonSec(startKey || 'genel');
  // Kampanya (pasif öğrenci) mesajında diğer şablon sekmeleri gösterilmez
  const tabsEl = document.getElementById('wa-popup-tabs');
  if (tabsEl) tabsEl.style.display = startKey === 'kampanya' ? 'none' : '';
  openModal('m-wa-popup');
}
export function waPopupSablonSec(key) {
  document
    .querySelectorAll('#wa-popup-tabs .tab-btn')
    .forEach(b => b.classList.toggle('active', b.getAttribute('data-key') === key));
  const tpl = WA_SABLON[key] || WA_SABLON.genel;
  document.getElementById('wa-popup-metin').value = waReplaceVars(tpl, WA_POPUP_AD, WA_POPUP_SINIF, WA_POPUP_GUN);
}
export function waPopupGonder() {
  const msg = document.getElementById('wa-popup-metin').value;
  if (!telGecerliMi(WA_POPUP_TEL)) {
    waNumaraUyari(WA_POPUP_TEL);
    return;
  }
  window.open(waLink(WA_POPUP_TEL, msg), '_blank');
  closeModal('m-wa-popup');
}
