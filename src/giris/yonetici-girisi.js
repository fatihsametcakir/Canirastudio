import { S } from '../cekirdek/durum.js';
import { FS_KEY } from '../cekirdek/ortam.js';
import { AUTH, authGiris, authSakla, authTemizle } from '../cekirdek/oturum.js';
import { _firebaseReady, db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { confirm_ } from '../ortak/pencere.js';
import { waSablonYukle } from '../ortak/whatsapp.js';
import { setSyncing, startListeners } from '../uygulama/veri-akisi.js';
import { urlYoklamaKontrol } from '../yoklama/qr.js';
import { fsTumBelgeler } from '../yonetim/yedekleme.js';

// ── LOGIN SİSTEMİ ──────────────────────────────────────
export function sifreGozToggle(id, btn) {
  const i = document.getElementById(id);
  if (!i) return;
  const gizli = i.type === 'password';
  i.type = gizli ? 'text' : 'password';
  if (btn) btn.textContent = gizli ? '🙈' : '👁';
}
function toggleSifreGoster() {
  const inp = document.getElementById('login-sifre');
  const btn = document.getElementById('sifre-goz');
  if (inp.type === 'password') {
    inp.type = 'text';
    btn.textContent = '🙈';
  } else {
    inp.type = 'password';
    btn.textContent = '👁';
  }
}
export function loginKontrol() {
  // Kimliksiz (eski) oturumlar geçersiz: e-postayla giriş zorunlu
  if (!AUTH.refresh) {
    try {
      localStorage.removeItem('giris_kalici');
      sessionStorage.removeItem('giris_yapildi');
    } catch (e) {}
    return false;
  }
  // Beni hatırla — localStorage'da kalıcı oturum
  if (localStorage.getItem('giris_kalici') === '1') {
    document.getElementById('login-screen').style.display = 'none';
    return true;
  }
  // Normal oturum — sekme kapatılınca sona erer
  if (sessionStorage.getItem('giris_yapildi') === '1') {
    document.getElementById('login-screen').style.display = 'none';
    return true;
  }
  return false;
}
// ── Güvenlik: art arda hatalı girişte geçici kilit (5 hatadan sonra 1 dk, sonra katlanarak, en çok 15 dk) ──
export function girisKilitSaniye(anahtar) {
  try {
    const k = JSON.parse(localStorage.getItem(anahtar) || '{}');
    if (k.until && Date.now() < k.until) return Math.ceil((k.until - Date.now()) / 1000);
  } catch (e) {}
  return 0;
}
export function girisHataKaydet(anahtar) {
  try {
    const k = JSON.parse(localStorage.getItem(anahtar) || '{}');
    k.n = (k.n || 0) + 1;
    if (k.n >= 5) k.until = Date.now() + Math.min(15 * 60, 60 * Math.pow(2, k.n - 5)) * 1000;
    localStorage.setItem(anahtar, JSON.stringify(k));
  } catch (e) {}
}
export function girisHataSifirla(anahtar) {
  try {
    localStorage.removeItem(anahtar);
  } catch (e) {}
}
export function girisKilitMesaj(sn) {
  return (
    'Çok fazla hatalı deneme. ' + (sn > 60 ? Math.ceil(sn / 60) + ' dakika' : sn + ' saniye') + ' sonra tekrar deneyin.'
  );
}
export async function loginDene() {
  const girilen = document.getElementById('login-sifre').value.trim();
  const hatirla = document.getElementById('beni-hatirla').checked;
  const errEl = document.getElementById('login-error');
  const btn = document.querySelector('#login-screen .btn-accent');
  if (!girilen) return;
  const kilit = girisKilitSaniye('giris_kilit_admin');
  if (kilit > 0) {
    errEl.textContent = girisKilitMesaj(kilit);
    errEl.style.display = 'block';
    setTimeout(() => {
      errEl.style.display = 'none';
      errEl.textContent = t('hatali_sifre');
    }, 4000);
    return;
  }
  btn.disabled = true;
  btn.textContent = t('kontrol_ediliyor');

  if (!_firebaseReady || !db) {
    await new Promise(r => setTimeout(r, 2000));
  }

  // Giriş yalnızca Firebase hesabıyla (e-posta + şifre)
  const eposta = (document.getElementById('login-email').value || '').trim();
  if (!eposta) {
    errEl.textContent = 'E-posta adresini yaz.';
    errEl.style.display = 'block';
    setTimeout(() => {
      errEl.style.display = 'none';
      errEl.textContent = t('hatali_sifre');
    }, 3000);
    btn.disabled = false;
    btn.textContent = t('giris_yap');
    document.getElementById('login-email').focus();
    return;
  }
  let fbBasarili = false;
  {
    try {
      const d = await authGiris(eposta, girilen);
      authSakla(d.refreshToken, hatirla);
      try {
        localStorage.setItem('giris_email', eposta);
      } catch (e) {}
      fbBasarili = true;
    } catch (e) {
      girisHataKaydet('giris_kilit_admin');
      errEl.textContent =
        e.kod === 'OPERATION_NOT_ALLOWED' || e.kod === 'CONFIGURATION_NOT_FOUND'
          ? "E-posta girişi Firebase'de etkin değil."
          : 'E-posta veya şifre hatalı.';
      errEl.style.display = 'block';
      document.getElementById('login-sifre').value = '';
      setTimeout(() => {
        errEl.style.display = 'none';
        errEl.textContent = t('hatali_sifre');
      }, 4000);
      btn.disabled = false;
      btn.textContent = t('giris_yap');
      return;
    }
  }
  if (fbBasarili) {
    girisHataSifirla('giris_kilit_admin');
    try {
      sessionStorage.removeItem('auth_yonlendirme');
    } catch (e) {}
    if (hatirla) localStorage.setItem('giris_kalici', '1');
    else sessionStorage.setItem('giris_yapildi', '1');
    document.getElementById('login-screen').style.display = 'none';
    waSablonYukle();
    startListeners();
    urlYoklamaKontrol();
    eskiSifreBelgesiniSil();
  }
}
// Eski (düz metin) yönetici şifresi belgesi artık kullanılmıyor — bir kez silinir
function eskiSifreBelgesiniSil() {
  try {
    if (localStorage.getItem('eski_sifre_silindi') === '1') return;
    db.collection('ayarlar')
      .doc('sifre')
      .delete()
      .then(() => {
        localStorage.setItem('eski_sifre_silindi', '1');
      })
      .catch(() => {});
  } catch (e) {}
}
export async function sifremiUnuttum() {
  const errEl = document.getElementById('login-error');
  const goster = (msg, iyi) => {
    errEl.textContent = msg;
    errEl.style.color = iyi ? 'var(--green)' : '';
    errEl.style.display = 'block';
    setTimeout(() => {
      errEl.style.display = 'none';
      errEl.style.color = '';
      errEl.textContent = t('hatali_sifre');
    }, 6000);
  };
  const email = (document.getElementById('login-email').value || '').trim();
  if (!email || email.indexOf('@') < 1) {
    goster('Önce yukarıdaki E-posta alanına e-posta adresini yaz, sonra tekrar dokun.', false);
    return;
  }
  try {
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + FS_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType: 'PASSWORD_RESET', email })
    });
    const d = await r.json();
    if (!r.ok) {
      const k = (d.error && d.error.message) || '';
      if (k.indexOf('EMAIL_NOT_FOUND') === 0) {
        goster('Bu e-posta ile kayıtlı bir hesap bulunamadı.', false);
        return;
      }
      if (k.indexOf('TOO_MANY_ATTEMPTS') === 0) {
        goster('Çok fazla deneme yapıldı, biraz bekleyip tekrar dene.', false);
        return;
      }
      throw new Error(k || 'Gönderilemedi');
    }
    goster('Şifre sıfırlama bağlantısı e-postana gönderildi. Spam klasörüne de bak.', true);
  } catch (e) {
    goster('Gönderilemedi: ' + e.message, false);
  }
}
export function cikisYap() {
  confirm_('Çıkış Yap', 'Oturumu kapatmak istiyor musunuz?', () => {
    sessionStorage.removeItem('giris_yapildi');
    localStorage.removeItem('giris_kalici');
    authTemizle();
    location.reload();
  });
}
export function adminSifreSifirla(ogId, ad) {
  confirm_(
    'Şifreyi Sıfırla',
    ad + ' adlı öğrencinin şifresi telefon numarasının son 4 hanesine döndürülecek. Emin misiniz?',
    async () => {
      setSyncing(true);
      try {
        await db.collection('ogrenci_hesaplar').doc(ogId).delete();
        // Açık/"beni hatırla" oturumlarını kapat ve hatalı deneme kilidini kaldır (sunucu tarafında tutulan kayıtlar)
        try {
          const oturumlar = (await fsTumBelgeler('portal_oturum')).filter(o => o.ogrenciId === ogId);
          for (const o of oturumlar) await db.collection('portal_oturum').doc(o.id).delete();
          const og = S.ogrenciler.find(x => x.id === ogId);
          const t10 = String((og && og.tel) || '')
            .replace(/\D/g, '')
            .slice(-10);
          if (t10)
            await db
              .collection('portal_kilit')
              .doc('tel_' + t10)
              .delete();
        } catch (e2) {
          console.warn('Oturum temizliği yapılamadı:', e2);
        }
        toastGoster('✓ ' + ad + ' şifresi sıfırlandı');
      } catch (e) {
        alert('Hata: ' + e.message);
      }
      setSyncing(false);
    }
  );
}

export function baslat() {
  (function () {
    try {
      const t = localStorage.getItem('portal_tel');
      document.addEventListener('DOMContentLoaded', () => {
        const i = document.getElementById('login-tel');
        if (i && t) i.value = t;
      });
    } catch (x) {}
  })();
  (function () {
    try {
      const e = localStorage.getItem('giris_email');
      document.addEventListener('DOMContentLoaded', () => {
        const i = document.getElementById('login-email');
        if (i && e) i.value = e;
      });
    } catch (x) {}
  })();
}
