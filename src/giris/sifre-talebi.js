import { kisiAdi } from '../yonetim/kisi-adi.js';
import { sarmala } from '../cekirdek/ekler.js';
import { asEsc } from '../asistan-paneli/ders-kartlari.js';
import { asSifreOzetle, asZamanYaz } from '../asistan-paneli/asistan-hesaplari.js';
import { bildirimlerAc, notifBadgeGuncelle } from '../bildirim/bildirimler.js';
import { S } from '../cekirdek/durum.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { portalApiAnonim } from '../egitmen-paneli/baglanti.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { onayDurumEtiket } from '../onay/onay-listesi.js';
import { onayKendiEposta } from '../onay/onay-talebi.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { confirm_, openModal } from '../ortak/pencere.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { fsTumBelgeler } from '../yonetim/yedekleme.js';
import { YETKI_SAHIP_MI } from '../yonetim/yetkiler.js';

/* ═══════ ŞİFREMİ UNUTTUM → TALEP → GEÇİCİ ŞİFRE ═══════ */
export let SU_TIP = '',
  ST_LISTE = [],
  ST_BASLADI = false,
  /** @type {any} */ ST_AKTIF = null;
const suAd = () => L3('Şifremi Unuttum', 'Forgot My Password', 'Забыл(а) пароль');
const stTipAd = t =>
  t === 'asistan'
    ? L3('Asistan', 'Assistant', 'Ассистент')
    : t === 'egitmen'
      ? L3('Eğitmen', 'Instructor', 'Преподаватель')
      : L3('Öğrenci', 'Student', 'Ученик');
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
export function sifreTalepBasla() {
  if (ST_BASLADI || !YETKI_SAHIP_MI) return;
  ST_BASLADI = true;
  db.collection('sifre_talepleri').onSnapshot(
    s => {
      ST_LISTE = s.docs.map(x => ({ ...x.data(), id: x.id }));
      notifBadgeGuncelle();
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
/** @param {string} durum */
async function sifreTalepKarar(x, durum) {
  const karar = { kisi: onayKendiEposta(), zaman: Date.now() };
  await db.collection('sifre_talepleri').doc(x.id).update({ durum, karar });
  Object.assign(ST_LISTE.find(z => z.id === x.id) || {}, { durum, karar });
  notifBadgeGuncelle();
}
export function sifreTalepReddet(id) {
  const x = ST_LISTE.find(z => z.id === id);
  if (!x) return;
  confirm_(
    L3('Talep Reddedilsin mi?', 'Reject the Request?', 'Отклонить запрос?'),
    x.ad +
      ' · ' +
      stTipAd(x.tip) +
      '. ' +
      L3('Şifresi değişmez.', 'The password stays the same.', 'Пароль не изменится.'),
    async () => {
      try {
        await sifreTalepKarar(x, 'reddedildi');
        toastGoster(L3('Talep reddedildi', 'Request rejected', 'Запрос отклонён'));
        bildirimlerAc();
      } catch (e) {
        showToast(e.message || 'Hata', 'error');
      }
    }
  );
}
export function sifreTalepOnayla(id) {
  const x = ST_LISTE.find(z => z.id === id);
  if (!x) return;
  ST_AKTIF = x;
  document.getElementById('m-asistan-title').textContent = L3(
    'Geçici Şifre Belirle',
    'Set a Temporary Password',
    'Задать временный пароль'
  );
  document.getElementById('m-asistan-content').innerHTML =
    `<div style="font-size:14px;font-weight:600;padding-bottom:12px;">${waHtmlEsc(x.ad)} <span style="font-weight:400;color:var(--text3);">${stTipAd(x.tip)} · ${waHtmlEsc(x.kimlik)}</span></div>
    <div class="field"><label>${L3('Geçici şifre', 'Temporary password', 'Временный пароль')}</label><div class="as-sifre-satir"><input class="eg-in" id="asf-sifre" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="60"/><button class="btn btn-ghost" type="button" onclick="asSifreOner()">${L3('Öner', 'Suggest', 'Новый')}</button></div></div>
    <div class="as-form-not">${L3('En az 6 karakter. Kişi bu şifreyle girince kendi şifresini belirlemek zorunda; eski şifresi ve açık oturumları kapanır.', 'At least 6 characters. After signing in with it, the person must set their own password; the old password and open sessions stop working.', 'Не короче 6 символов. После входа нужно задать свой пароль; старый пароль и открытые сеансы перестанут действовать.')}</div>
    <div style="display:flex;gap:8px;margin-top:6px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-asistan')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="st-kaydet" onclick="sifreTalepKaydet()">${t('btn_kaydet')}</button></div>`;
  openModal('m-asistan');
}
export async function sifreTalepKaydet() {
  const x = ST_AKTIF,
    sifre = document.getElementById('asf-sifre').value.trim(),
    b = document.getElementById('st-kaydet');
  if (!x || b.disabled) return;
  if (sifre.length < 6) {
    showToast(
      L3(
        'Şifre en az 6 karakter olmalı.',
        'Password must be at least 6 characters.',
        'Пароль должен быть не короче 6 символов.'
      ),
      'error'
    );
    return;
  }
  b.disabled = true;
  try {
    const tuz = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''),
      veri = { hash: await asSifreOzetle(sifre, tuz), tuz, iter: 100000, gecici: true };
    if (x.tip === 'asistan') {
      const h = (await fsTumBelgeler('asistan_hesaplar')).find(z => z.id === x.hedefId);
      if (!h)
        throw new Error(
          L3(
            'Bu asistan hesabı artık yok.',
            'This assistant account no longer exists.',
            'Этой учётной записи больше нет.'
          )
        );
      await db
        .collection('asistan_hesaplar')
        .doc(h.id)
        .update({ ...veri, surum: (h.surum || 0) + 1 }); // sürüm artınca açık oturumlar düşer
    } else {
      const og = x.tip === 'ogrenci',
        kisi = (og ? S.ogrenciler : S.egitmenler).find(z => z.id === x.hedefId),
        alan = og ? 'ogrenciId' : 'egitmenId';
      await db
        .collection(og ? 'ogrenci_hesaplar' : 'egitmen_hesaplar')
        .doc(x.hedefId)
        .set({ ...veri, guncelleme: Date.now() });
      for (const o of (await fsTumBelgeler('portal_oturum')).filter(o => o[alan] === x.hedefId))
        await db.collection('portal_oturum').doc(o.id).delete();
      const t10 = String((kisi && kisi.tel) || x.kimlik || '')
        .replace(/\D/g, '')
        .slice(-10);
      if (t10)
        await db
          .collection('portal_kilit')
          .doc((og ? 'tel_' : 'etel_') + t10)
          .delete();
      if (og) await ogrenciOlayEkle(x.hedefId, null, null, 'sifre_gecici', null, null, { kisi: onayKendiEposta() });
    }
    await sifreTalepKarar(x, 'onaylandi');
    document.getElementById('m-asistan-title').textContent = L3(
      'Geçici Şifre Hazır',
      'Temporary Password Ready',
      'Временный пароль готов'
    );
    document.getElementById('m-asistan-content').innerHTML =
      `<div style="font-size:14px;color:var(--text2);line-height:1.5;">${L3('Bu şifreyi ilet:', 'Pass this password on to:', 'Передайте этот пароль:')} <b style="color:var(--text);">${waHtmlEsc(x.ad)}</b></div><div class="st-sifre" id="st-sifre"></div>
      <div class="as-form-not">${L3('Pencere kapanınca şifre bir daha görüntülenemez.', 'The password cannot be viewed again after closing.', 'После закрытия окна пароль больше не увидеть.')}</div>
      <div style="display:flex;gap:8px;"><button class="btn btn-ghost" style="flex:1;" onclick="sifreKopyala()">${L3('Kopyala', 'Copy', 'Копировать')}</button><button class="btn btn-accent" style="flex:1;" onclick="closeModal('m-asistan')">${L3('Tamam', 'OK', 'ОК')}</button></div>`;
    document.getElementById('st-sifre').textContent = sifre;
    bildirimlerAc();
  } catch (e) {
    showToast(e.message || 'Hata', 'error');
    b.disabled = false;
  }
}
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

export function baslat() {
  sarmala(
    'applyLang',
    o =>
      function () {
        const r = o.apply(this, arguments);
        ciz();
        return r;
      }
  );
  ciz();
}
