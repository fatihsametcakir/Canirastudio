import { guvenliDeger } from '../cekirdek/guvenli-metin.js';
import { L3, t } from '../dil/ceviri.js';
import { egTab } from './panel.js';
import { toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { PORTAL_API } from '../portal/portal-baglanti.js';

// Sunucu (Türkçe) hata mesajlarını seçili dile çevirir
const SRV_MESAJLAR = {
  'Telefon ve şifre zorunludur.': 'tel_sifre_zorunlu',
  'Telefon numarası veya şifre hatalı.': 'srv_hatali_giris',
  'Oturum süresi doldu. Lütfen tekrar giriş yapın.': 'srv_oturum',
  'Kayıt bulunamadı.': 'srv_kayit_yok',
  'Eğitmen kaydı bulunamadı.': 'srv_kayit_yok',
  'Yeni şifre en az 6 karakter olmalı.': 'en_az_6_uyari',
  'Mevcut şifre hatalı.': 'srv_eski_hatali',
  'Yeni şifre telefon numaranızın son 4 hanesi olamaz.': 'srv_son4',
  'Önce şifrenizi değiştirin.': 'srv_once_sifre',
  'Mesaj boş olamaz.': 'srv_mesaj_bos',
  'Bugün için mesaj sınırına ulaştınız.': 'srv_mesaj_limit',
  'Yetkisiz.': 'srv_yetkisiz',
  'Sunucu hatası. Lütfen tekrar deneyin.': 'srv_sunucu',
  'Geçersiz istek.': 'srv_sunucu',
  'Bilinmeyen işlem.': 'srv_sunucu',
  'Yalnızca POST.': 'srv_sunucu',
  'Tarih ve saat geçerli olmalı.': 'srv_tarih_saat',
  'Süre 0,5 ile 4 saat arasında, yarım saat adımlarıyla olmalı.': 'srv_sure',
  'Geçmiş bir tarihe ders planlanamaz.': 'srv_gecmis',
  'Bu öğrencinin sizinle aktif bir özel ders paketi yok.': 'srv_paket_yok',
  'Bu saatte başka bir dersiniz var.': 'srv_cakisma',
  'Ders bulunamadı.': 'srv_ders_yok',
  'Paketten düşülmüş ders değiştirilemez.': 'srv_dusulmus'
};
/** @param {string} m */
export function srvMsg(m) {
  if (!m) return '';
  if (m === 'Yeni şifre geçici şifreyle aynı olamaz.')
    return L3(
      m,
      'The new password must differ from the temporary one.',
      'Новый пароль должен отличаться от временного.'
    );
  if (m === 'Telefon numaranızı yazın.') return L3(m, 'Enter your phone number.', 'Введите номер телефона.');
  if (m === 'Bu kullanıcı adı kayıtlı değil.')
    return L3(m, 'This username is not registered.', 'Такое имя пользователя не зарегистрировано.');
  if (m === 'Bu telefon numarası kayıtlı değil.')
    return L3(m, 'This phone number is not registered.', 'Этот номер телефона не зарегистрирован.');
  if (m === 'Kullanıcı adınızı yazın.') return L3(m, 'Enter your username.', 'Введите имя пользователя.');
  const k = SRV_MESAJLAR[m];
  if (k) return t(k);
  const x = /^Çok fazla hatalı deneme\. (\d+) (dakika|saniye)/.exec(m);
  if (x)
    return t('srv_kilit')
      .replace('{n}', x[1])
      .replace('{b}', t(x[2] === 'dakika' ? 'srv_dk' : 'srv_sn'));
  return m;
}
// ════════════════════════════════════════════════════════════
// EĞİTMEN PANELİ (sunucu fonksiyonu üzerinden; yalnızca kendi verisi gelir)
// ════════════════════════════════════════════════════════════
export let EG_GELIR_OFS = 0,
  EG_OG_ACIK = {};
export let /** @type {any} */ EG_TOKEN = null,
  EG = {
    gelir: /** @type {any} */ (null),
    egitmen: /** @type {any} */ (null),
    siniflar: /** @type {any[]} */ ([]),
    ogrenciler: /** @type {any[]} */ ([]),
    paketler: /** @type {any[]} */ ([]),
    seanslar: /** @type {any[]} */ ([]),
    ozelOgrenciler: /** @type {any[]} */ ([])
  },
  EG_TAB = 'ogrenciler',
  EG_FILTRE = 'aktif',
  EG_ARA = '',
  EG_ACIK = {},
  EG_DUZENLE = null;
export const egEsc = v =>
  String(v == null ? '' : v).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
export function egitmenLoginKontrol() {
  try {
    const tk = sessionStorage.getItem('egitmen_token') || localStorage.getItem('egitmen_token');
    if (tk) {
      EG_TOKEN = tk;
      document.getElementById('login-screen').style.display = 'none';
      return true;
    }
  } catch (e) {}
  return false;
}
/** @param {string} islem @param {any} [ekstra] */
export async function egApi(islem, ekstra) {
  let r;
  try {
    r = await fetch(PORTAL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ islem, token: EG_TOKEN, ...(ekstra || {}) })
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
      egOturumDustu();
    }
    const err = new Error(srvMsg(d.hata) || t('srv_islem_basarisiz') + ' (' + r.status + ')');
    err.durum = r.status;
    throw err;
  }
  return d;
}
function egOturumDustu() {
  try {
    sessionStorage.removeItem('egitmen_token');
    localStorage.removeItem('egitmen_token');
  } catch (e) {}
  EG_TOKEN = null;
  location.reload();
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
    EG_TOKEN = d.token;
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
/** @param {string} islem */
export async function portalApiAnonim(islem, ekstra) {
  // oturumsuz çağrı (giriş)
  let r;
  try {
    r = await fetch(PORTAL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ islem, ...(ekstra || {}) })
    });
  } catch (e) {
    throw new Error(t('srv_ag_hata'));
  }
  let d = {};
  try {
    d = await r.json();
  } catch (e) {}
  if (!r.ok) throw new Error(srvMsg(d.hata) || t('srv_islem_basarisiz') + ' (' + r.status + ')');
  return d;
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
export function egVeriYerlestir(d) {
  EG = {
    gelir: d.gelir || null,
    egitmen: d.egitmen,
    siniflar: (d.siniflar || []).map(x => guvenliDeger(x)),
    ogrenciler: (d.ogrenciler || []).map(x => guvenliDeger(x)),
    paketler: d.paketler || [],
    seanslar: (d.seanslar || []).map(x => guvenliDeger(x)),
    ozelOgrenciler: (d.ozelOgrenciler || []).map(x => guvenliDeger(x)),
    ozelGelir: d.ozelGelir ? guvenliDeger(d.ozelGelir) : null
  };
}
export async function egVeriTazele() {
  const d = await egApi('e_veri');
  if (d.ilkGiris) return d;
  egVeriYerlestir(d);
  return d;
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
  EG_TOKEN = null;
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

// Başka modüllerden değiştirilebilen değerler
export function ata_EG_DUZENLE(v) {
  return (EG_DUZENLE = v);
}
/** @param {number} v */
export function ata_EG_GELIR_OFS(v) {
  return (EG_GELIR_OFS = v);
}
/** @param {string} v */
export function ata_EG_TAB(v) {
  return (EG_TAB = v);
}
export function ata_egApi(v) {
  return (egApi = v);
}
export function ata_portalApiAnonim(v) {
  return (portalApiAnonim = v);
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
