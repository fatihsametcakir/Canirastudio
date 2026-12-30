import { kisiAdYaz } from './kisi-adi.js';
import { FS_KEY } from '../cekirdek/ortam.js';
import { AUTH } from '../cekirdek/oturum.js';
import { db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { setSyncing } from '../uygulama/veri-akisi.js';
import { fsTumBelgeler } from './yedekleme.js';
import { YETKI_EPOSTA, YETKI_SAHIP_MI } from './yetkiler.js';

export let _kullaniciListesi;

// ── Üst çubukta giriş yapan kullanıcının adı ──
export function topbarKullaniciAdi() {
  const e = document.getElementById('topbarSub');
  if (!e) return;
  let ad = '';
  try {
    ad = localStorage.getItem('kullanici_ad') || '';
  } catch (x) {}
  if (!ad) {
    let em = YETKI_EPOSTA || (AUTH && AUTH.email) || '';
    try {
      if (!em) em = localStorage.getItem('giris_email') || '';
    } catch (x) {}
    ad = (em || '').toLowerCase() === 'fatihsametcakir@gmail.com' ? 'Fatih Samet Çakır' : (em || '').split('@')[0];
  }
  e.textContent = ad;
  e.style.display = ad ? 'block' : 'none';
}
export function benimAdimiDoldur() {
  const i = document.getElementById('ben-ad'),
    b = document.getElementById('ben-ad-btn'),
    n = document.getElementById('ben-ad-not');
  if (!i) return;
  let ad = '';
  try {
    ad = localStorage.getItem('kullanici_ad') || '';
  } catch (x) {}
  i.value = ad;
  const sahip = !!YETKI_SAHIP_MI;
  i.disabled = !sahip;
  if (b) b.style.display = sahip ? '' : 'none';
  if (n) n.textContent = sahip ? '' : 'Adını hesap sahibi Kullanıcılar listesinden güncelleyebilir.';
}
export async function benimAdimiKaydet() {
  const ad = (document.getElementById('ben-ad').value || '').trim();
  if (!ad) {
    alert('Ad boş olamaz.');
    return;
  }
  setSyncing(true);
  try {
    await db.collection('ayarlar').doc('sahipProfil').set({ ad });
    try {
      localStorage.setItem('kullanici_ad', ad);
    } catch (x) {}
    topbarKullaniciAdi();
    toastGoster('✓ Adın güncellendi');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
export function kullaniciAdDuzenle(id) {
  const kutu = document.getElementById('ad-duzen-' + id);
  if (!kutu) return;
  if (kutu.dataset.acik === '1') {
    kutu.dataset.acik = '0';
    kutu.innerHTML = '';
    return;
  }
  const k = (_kullaniciListesi || []).find(x => x.id === id);
  if (!k) return;
  kutu.dataset.acik = '1';
  kutu.innerHTML = `<div style="display:flex;gap:6px;margin-top:8px;"><input id="ad-in-${id}" type="text" maxlength="40" value="${waHtmlEsc(k.ad || '')}" placeholder="Kullanıcı adı" style="flex:1;min-width:0;" onkeydown="if(event.key==='Enter')kullaniciAdKaydet('${id}')"/><button class="btn btn-purple btn-sm" onclick="kullaniciAdKaydet('${id}')">Kaydet</button></div>`;
  const i = document.getElementById('ad-in-' + id);
  if (i) i.focus();
}
export async function kullaniciAdKaydet(id) {
  const i = document.getElementById('ad-in-' + id);
  if (!i) return;
  const ad = i.value.trim();
  if (!ad) {
    alert('Ad boş olamaz.');
    return;
  }
  setSyncing(true);
  try {
    await db.collection('yoneticiler').doc(id).update({ ad });
    const k = (_kullaniciListesi || []).find(x => x.id === id);
    if (k) k.ad = ad;
    toastGoster('✓ Ad güncellendi');
    kullaniciListele();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
export async function kullaniciListele() {
  const kutu = document.getElementById('kullanici-liste');
  const ekle = document.getElementById('kullanici-ekle-alan');
  if (!kutu) return;
  if (!AUTH.refresh) {
    kutu.innerHTML =
      '<div style="font-size:12px;color:var(--amber);">Kullanıcı yönetimi için çıkış yapıp E-POSTA ile giriş yapmalısın.</div>';
    if (ekle) ekle.style.display = 'none';
    return;
  }
  if (!YETKI_SAHIP_MI) {
    kutu.innerHTML =
      '<div style="font-size:12px;color:var(--text3);">Kullanıcıları ve yetkileri yalnızca hesap sahibi yönetebilir.</div>';
    if (ekle) ekle.style.display = 'none';
    return;
  }
  if (ekle) ekle.style.display = 'block';
  kutu.innerHTML = '<div style="font-size:12px;color:var(--text3);">Yükleniyor…</div>';
  try {
    const liste = await fsTumBelgeler('yoneticiler');
    _kullaniciListesi = liste;
    liste.forEach(k => kisiAdYaz(k.email, k.ad));
    kutu.innerHTML = liste.length
      ? liste
          .map(
            k => `<div style="padding:9px 10px;margin-bottom:6px;background:var(--surface2);border:1px solid var(--border2);border-radius:10px;">
      <div style="display:flex;align-items:center;gap:8px;">
        <div style="flex:1;min-width:0;"><div class="tek-satir-sigdir" style="font-size:14px;font-weight:600;line-height:1.3;">${waHtmlEsc(k.ad || '—')}</div><div class="tek-satir-sigdir" style="font-size:11px;color:var(--text3);line-height:1.3;">${waHtmlEsc(k.email || '')}</div></div>${k.kapali ? '<span class="badge badge-red" style="flex:none;">Erişimi Kapalı</span>' : ''}
        <button class="btn btn-ghost btn-sm" title="${t('btn_duzenle_kisa')}" style="flex:none;width:28px;height:28px;min-height:0;padding:0;border-radius:50%;font-size:13px;line-height:1;" onclick="kullaniciAdDuzenle('${k.id}')">✏️</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px;">
        <button class="btn btn-purple btn-sm" style="grid-column:1/-1;width:100%;min-height:0;height:36px;padding:0 8px;font-size:13px;" onclick="yetkiPanelAc('${k.id}')">Yetkiler</button>
        <button class="btn btn-ghost btn-sm" style="width:100%;min-height:0;height:36px;padding:0 6px;font-size:12px;white-space:nowrap;overflow:hidden;" onclick="kullaniciSifreSifirla('${k.id}')"><span class="tek-satir-sigdir">Şifre e-postası</span></button>
        <button class="btn btn-danger btn-sm" style="width:100%;min-height:0;height:36px;padding:0 6px;font-size:12px;white-space:nowrap;overflow:hidden;" onclick="kullaniciErisim('${k.id}')"><span class="tek-satir-sigdir">${k.kapali ? 'Erişimi Aç' : 'Erişimi Kapat'}</span></button>
      </div>
      <div id="ad-duzen-${k.id}"></div>
      <div id="yetki-panel-${k.id}"></div>
    </div>`
          )
          .join('')
      : '<div style="font-size:12px;color:var(--text3);">Henüz ek kullanıcı yok.</div>';
  } catch (e) {
    kutu.innerHTML =
      '<div style="font-size:12px;color:var(--accent);">Liste alınamadı: ' + waHtmlEsc(e.message) + '</div>';
  }
}
/** @param {boolean} ac */
export function kullaniciEkleAc(ac) {
  const f = document.getElementById('ku-form'),
    b = document.getElementById('ku-ac-btn');
  if (!f || !b) return;
  if (ac === undefined) ac = f.style.display === 'none';
  f.style.display = ac ? 'block' : 'none';
  b.style.display = ac ? 'none' : '';
  if (ac) {
    f.style.marginTop = '4px';
    const i = document.getElementById('ku-ad');
    if (i) i.focus();
  }
}
export async function kullaniciEkle() {
  const ad = document.getElementById('ku-ad').value.trim();
  const email = document.getElementById('ku-email').value.trim().toLowerCase();
  const sifre = document.getElementById('ku-sifre').value;
  if (!ad || !email) {
    alert('Ad ve e-posta zorunlu.');
    return;
  }
  if (sifre.length < 6) {
    alert('Şifre en az 6 karakter olmalı.');
    return;
  }
  setSyncing(true);
  try {
    let uid = null;
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + FS_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: sifre, returnSecureToken: false })
    });
    const d = await r.json();
    if (r.ok && d.localId) uid = d.localId;
    else if (d.error && d.error.message === 'EMAIL_EXISTS') {
      // Hesap zaten var: girilen şifre doğruysa uid'sini al
      const r2 = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + FS_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: sifre, returnSecureToken: true })
      });
      const d2 = await r2.json();
      if (r2.ok && d2.localId) uid = d2.localId;
      else throw new Error('Bu e-posta zaten kayıtlı. Mevcut şifresini yazarsan listeye eklerim.');
    } else throw new Error((d.error && d.error.message) || 'Hesap oluşturulamadı');
    await db
      .collection('yoneticiler')
      .doc(uid)
      .set({ ad, email, ekleyen: AUTH.email || '', tarih: Date.now(), yazma: [] }); // yeni kullanıcı salt okunur başlar; yetkiyi sen açarsın
    ['ku-ad', 'ku-email', 'ku-sifre'].forEach(id => (document.getElementById(id).value = ''));
    toastGoster('✓ Kullanıcı eklendi');
    kullaniciEkleAc(false);
    kullaniciListele();
  } catch (e) {
    alert('Hata: ' + e.message);
  }
  setSyncing(false);
}
export function kullaniciKaldir(id) {
  confirm_('Kullanıcıyı kaldır', 'Bu kullanıcının uygulamaya erişimi kapatılacak. Emin misin?', async () => {
    try {
      await db.collection('yoneticiler').doc(id).delete();
      toastGoster('✓ Kaldırıldı');
      kullaniciListele();
    } catch (e) {
      alert('Hata: ' + e.message);
    }
  });
}
export async function kendiSifremiSifirla() {
  let email = AUTH.email;
  try {
    if (!email) email = localStorage.getItem('giris_email');
  } catch (e) {}
  if (!AUTH.refresh || !email) {
    alert('Bunun için önce çıkış yapıp E-POSTA ile giriş yapmalısın.');
    return;
  }
  try {
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + FS_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType: 'PASSWORD_RESET', email })
    });
    const d = await r.json();
    if (!r.ok) throw new Error((d.error && d.error.message) || 'Gönderilemedi');
    toastGoster('✓ ' + email + ' adresine şifre sıfırlama e-postası gönderildi');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
}
export async function kullaniciSifreSifirla(id) {
  try {
    const snap = await db.collection('yoneticiler').doc(id).get();
    const email = snap.exists && snap.data().email;
    if (!email) throw new Error('E-posta bulunamadı');
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + FS_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType: 'PASSWORD_RESET', email })
    });
    const d = await r.json();
    if (!r.ok) throw new Error((d.error && d.error.message) || 'Gönderilemedi');
    toastGoster('✓ Şifre sıfırlama e-postası gönderildi');
  } catch (e) {
    alert('Hata: ' + e.message);
  }
}
