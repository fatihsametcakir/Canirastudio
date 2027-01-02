import { kisiAdi } from '../yonetim/kisi-adi.js';
import { sarmala } from '../cekirdek/ekler.js';
import { asEsc } from '../asistan-paneli/ders-kartlari.js';
import { asZamanYaz } from '../asistan-paneli/asistan-hesaplari.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { onayDurumEtiket } from '../onay/onay-listesi.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { openModal } from '../ortak/pencere.js';
import { portalApiAnonim } from '../ortak/sunucu.js';
import { YETKI_SAHIP_MI } from '../cekirdek/yetki.js';
import { waHtmlEsc } from '../ortak/metin.js';

/* ═══════ ŞİFREMİ UNUTTUM → TALEP → GEÇİCİ ŞİFRE ═══════ */
export let SU_TIP = '',
  ST_LISTE = [],
  ST_BASLADI = false,
  /** @type {any} */ ST_AKTIF = null;
const suAd = () => L3('Şifremi Unuttum', 'Forgot My Password', 'Забыл(а) пароль');
/** @param {string} t */
export const stTipAd = t =>
  t === 'asistan'
    ? L3('Asistan', 'Assistant', 'Ассистент')
    : t === 'egitmen'
      ? L3('Eğitmen', 'Instructor', 'Преподаватель')
      : L3('Öğrenci', 'Student', 'Ученик');
/** @param {string} tip */
export function sifreUnuttumAc(tip) {
  SU_TIP = tip;
  const as = tip === 'asistan',
    kaynak = document.getElementById(as ? 'login-as-kullanici' : tip === 'egitmen' ? 'login-eg-tel' : 'login-tel');
  document.getElementById('m-sifre-talep-title').textContent = suAd();
  document.getElementById('m-sifre-talep-content').innerHTML =
    `<div class="field"><label>${as ? t('as_kullanici') : t('telefon_no')}</label><input class="eg-in" id="su-kimlik" type="${as ? 'text' : 'tel'}" maxlength="40" autocapitalize="none" autocorrect="off" spellcheck="false" oninput="suHata('')"/><div id="su-hata" role="alert"></div></div>
    <div class="as-form-not">${L3('Talebin yönetime gider. Onaylanınca yönetim sana geçici bir şifre iletir.', 'Your request goes to the studio management. Once approved, they will give you a temporary password.', 'Запрос уйдёт администрации студии. После одобрения вам сообщат временный пароль.')}</div>
    <div style="display:flex;gap:8px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-sifre-talep')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="su-gonder" onclick="sifreTalepGonder()">${L3('Talep Gönder', 'Send Request', 'Отправить')}</button></div>`;
  document.getElementById('su-kimlik').value = ((kaynak && kaynak.value) || '').trim();
  openModal('m-sifre-talep');
}
/** @param {string} m */
export const suHata = m => {
  const h = document.getElementById('su-hata');
  if (h && h.textContent !== m) h.textContent = m;
};
export async function sifreTalepGonder() {
  const kimlik = document.getElementById('su-kimlik').value.trim(),
    b = document.getElementById('su-gonder'),
    as = SU_TIP === 'asistan';
  if (b.disabled) return;
  if (as ? !kimlik : kimlik.replace(/\D/g, '').length < 10) {
    suHata(
      as
        ? L3('Kullanıcı adını yaz', 'Enter your username', 'Введите имя пользователя')
        : L3('Telefon numaranı yaz', 'Enter your phone number', 'Введите номер телефона')
    );
    return;
  }
  suHata('');
  b.disabled = true;
  try {
    await portalApiAnonim('sifre_talep', { tip: SU_TIP, kimlik });
    document.getElementById('m-sifre-talep-content').innerHTML =
      `<div class="su-sonuc"><b>${L3('Talep Gönderildi', 'Request Sent', 'Запрос отправлен')}</b>${L3('Talebin yönetime ulaştı. Geçici şifreni yönetimden al.', 'Your request has reached the management. Get your temporary password from them.', 'Запрос получен администрацией. Она сообщит вам временный пароль.')}</div><button class="btn btn-accent" style="width:100%;margin-top:12px;" onclick="closeModal('m-sifre-talep')">${L3('Tamam', 'OK', 'ОК')}</button>`;
  } catch (e) {
    suHata(e.message || 'Hata');
    b.disabled = false;
  }
}
// ── Yönetim (yalnızca sahip): çandaki talepler ──
export const stBekleyen = () =>
  ST_LISTE.filter(x => x.durum === 'bekliyor').sort((a, b) => (b.zaman || 0) - (a.zaman || 0));
/** @param {() => void} gelince */
export function sifreTalepBasla(gelince) {
  if (ST_BASLADI || !YETKI_SAHIP_MI) return;
  ST_BASLADI = true;
  db.collection('sifre_talepleri').onSnapshot(
    (/** @type {{ docs: { data: Function, exists: boolean, id: string }[], empty: boolean }} */ s) => {
      ST_LISTE = s.docs.map((/** @type {{ data: Function, exists: boolean, id: string }} */ x) => ({
        ...x.data(),
        id: x.id
      }));
      gelince();
    },
    e => console.warn('sifre-talep', e)
  );
}
function sifreTalepKart(x) {
  const bekliyor = x.durum === 'bekliyor',
    e = waHtmlEsc;
  const alt = bekliyor
    ? `<div style="display:flex;gap:8px;margin-top:10px;"><button class="btn btn-sm b-ok" style="flex:1;" onclick="sifreTalepOnayla('${e(x.id)}')">✓ ${t('onay_onayla')}</button><button class="btn btn-sm b-no" style="flex:1;" onclick="sifreTalepReddet('${e(x.id)}')">✕ ${t('onay_reddet')}</button></div>`
    : `<div style="font-size:11.5px;color:var(--text3);margin-top:6px;">${onayDurumEtiket(x.durum)}${x.karar && x.karar.kisi ? ' · ' + e(kisiAdi(x.karar.kisi)) : ''}</div>`;
  return `<div class="portal-not-item st-kart" style="--k:var(--amber);cursor:default;"><div style="display:flex;align-items:center;gap:8px;"><div style="font-size:13px;font-weight:600;flex:1;color:var(--amber);">🔑 ${L3('Şifre Sıfırlama Talebi', 'Password Reset Request', 'Запрос на сброс пароля')}</div><span style="font-size:11px;color:var(--text3);">${asEsc(asZamanYaz(x.zaman))}</span></div>
    <div style="font-size:13.5px;font-weight:600;margin-top:4px;">${e(x.ad || '?')}</div><div style="font-size:12.5px;color:var(--text2);margin-top:2px;">${stTipAd(x.tip)} · ${e(x.kimlik || '')}</div>${alt}</div>`;
}
export const sifreTalepHtml = () => (YETKI_SAHIP_MI ? stBekleyen().map(sifreTalepKart).join('') : '');
export const sifreTalepGecmisHtml = () =>
  YETKI_SAHIP_MI
    ? ST_LISTE.filter(x => x.durum !== 'bekliyor')
        .sort((a, b) => ((b.karar || {}).zaman || 0) - ((a.karar || {}).zaman || 0))
        .slice(0, 20)
        .map(sifreTalepKart)
        .join('')
    : '';
export async function sifreKopyala() {
  const m = document.getElementById('st-sifre').textContent;
  try {
    await navigator.clipboard.writeText(m);
    toastGoster('✓ ' + L3('Şifre kopyalandı', 'Password copied', 'Пароль скопирован'));
  } catch (e) {
    showToast(
      L3('Kopyalanamadı, şifreyi elle yaz', 'Could not copy, type it manually', 'Не удалось скопировать'),
      'error'
    );
  }
}

// Dil değişince giriş ekranındaki bağlantılar

const ciz = () =>
  document.querySelectorAll('.su-link').forEach(b => {
    const a = suAd();
    if (b.textContent !== a) b.textContent = a;
  });

export function ata_ST_AKTIF(v) {
  return (ST_AKTIF = v);
}

export function baslat() {
  sarmala(
    'applyLang',
    (/** @type {Function} */ o) =>
      function () {
        const r = o.apply(this, arguments);
        ciz();
        return r;
      }
  );
  ciz();
}
