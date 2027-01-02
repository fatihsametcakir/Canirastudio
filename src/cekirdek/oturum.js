import { FS_KEY } from './ortam.js';

// ── Firebase Authentication (REST) — yönetici girişi ──
// Giriş yapılınca Firestore isteklerine "Authorization: Bearer <token>" eklenir. Kurallar kilitlenince
// kimliği olmayan hiçbir istek veriye ulaşamaz. (Kurallar henüz açıkken de uygulama sorunsuz çalışır.)
export const AUTH = { idToken: null, refresh: /** @type {any} */ (null), exp: 0, email: /** @type {any} */ (null) };
/** @param {boolean} kalici @param {string} refresh */
export function authSakla(refresh, kalici) {
  AUTH.refresh = refresh;
  try {
    localStorage.removeItem('fb_refresh');
    sessionStorage.removeItem('fb_refresh');
    (kalici ? localStorage : sessionStorage).setItem('fb_refresh', refresh);
  } catch (e) {}
}
export function authTemizle() {
  AUTH.idToken = null;
  AUTH.refresh = null;
  AUTH.exp = 0;
  try {
    localStorage.removeItem('fb_refresh');
    sessionStorage.removeItem('fb_refresh');
  } catch (e) {}
}
/** @param {string} email @param {string} sifre */
export async function authGiris(email, sifre) {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + FS_KEY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: sifre, returnSecureToken: true })
  });
  const d = await r.json();
  if (!r.ok || !d.idToken) {
    const kod = (d.error && d.error.message) || 'HATA';
    const e = new Error(kod);
    e.kod = kod;
    throw e;
  }
  AUTH.idToken = d.idToken;
  AUTH.exp = Date.now() + (Number(d.expiresIn) || 3600) * 1000;
  AUTH.email = email;
  return d;
}
let _authYenileniyor = null;
export async function authToken() {
  if (AUTH.idToken && Date.now() < AUTH.exp - 60000) return AUTH.idToken;
  if (!AUTH.refresh) return null;
  if (!_authYenileniyor) {
    _authYenileniyor = fetch('https://securetoken.googleapis.com/v1/token?key=' + FS_KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(AUTH.refresh)
    })
      .then(r => r.json())
      .then(d => {
        if (d.id_token) {
          AUTH.idToken = d.id_token;
          if (!AUTH.email && typeof yetkiJwtEposta === 'function') AUTH.email = yetkiJwtEposta(d.id_token) || null;
          AUTH.exp = Date.now() + (Number(d.expires_in) || 3600) * 1000;
          if (d.refresh_token && d.refresh_token !== AUTH.refresh) {
            const kalici = !!localStorage.getItem('fb_refresh');
            authSakla(d.refresh_token, kalici);
          }
          return AUTH.idToken;
        }
        // Token gerçekten geçersizse (hesap silindi/devre dışı, token iptal) oturum biter; diğer hatalar geçicidir (iPhone arka plandan dönerken ağ henüz hazır olmayabilir)
        const kod = (d.error && d.error.message) || '';
        if (
          /INVALID_REFRESH_TOKEN|TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_GRANT_TYPE|MISSING_REFRESH_TOKEN/.test(
            kod
          )
        )
          AUTH.gecersiz = true;
        return null;
      })
      .catch(() => null)
      .finally(() => {
        _authYenileniyor = null;
      });
  }
  return _authYenileniyor;
}
// Kilitli veritabanı kimliksiz istekte 401/403 verir → eski (kimliksiz) oturumu kapatıp giriş ekranına dön
export function authGerekli() {
  try {
    if (AUTH.refresh && !AUTH.gecersiz) return; // kimlikli oturum: geçici ağ/token hatasında çıkış yapma
    if (sessionStorage.getItem('auth_yonlendirme') === '1') return;
    // Yalnızca eski (kimliksiz) bir yönetici oturumu açıkken yönlendir; giriş ekranındayken sayfayı yenileme
    if (sessionStorage.getItem('giris_yapildi') !== '1' && localStorage.getItem('giris_kalici') !== '1') return;
    if (AUTH.gecersiz) authTemizle(); // token gerçekten geçersiz: kayıtlı oturumu da sil
    sessionStorage.setItem('auth_yonlendirme', '1');
    sessionStorage.removeItem('giris_yapildi');
    localStorage.removeItem('giris_kalici');
    location.reload();
  } catch (e) {}
}

export function yetkiJwtUid(tk) {
  try {
    const p = JSON.parse(atob(tk.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(p.user_id || p.sub || '');
  } catch (e) {
    return '';
  }
}
/** @param {string} tk */
export function yetkiJwtEposta(tk) {
  try {
    const p = JSON.parse(atob(tk.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(p.email || '').toLowerCase();
  } catch (e) {
    return '';
  }
}

export function onayKendiEposta() {
  try {
    return (AUTH.idToken ? yetkiJwtEposta(AUTH.idToken) : '') || String(AUTH.email || '').toLowerCase();
  } catch (e) {
    return String(AUTH.email || '').toLowerCase();
  }
}

export function baslat() {
  (function () {
    try {
      AUTH.refresh = localStorage.getItem('fb_refresh') || sessionStorage.getItem('fb_refresh') || null;
    } catch (e) {}
  })();
}
