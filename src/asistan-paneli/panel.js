import { L3, LANG, t } from '../dil/ceviri.js';
import { portalApiAnonim, srvMsg } from '../egitmen-paneli/baglanti.js';
import { PORTAL_API } from '../portal/portal-baglanti.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { asIlkAcik, asKartGuncelle, asKaydetAcik, asKirli, asRender } from './ders-kartlari.js';
import { guvenliDeger } from '../cekirdek/guvenli-metin.js';

/* ═══════ ASİSTAN PANELİ ═══════
   Giriş: kullanıcı adı + şifre (sahip Yönetim → Asistanlar'dan tanımlar). Yalnızca BUGÜNÜN sınıflarının yoklaması alınır/güncellenir;
   tarihi sunucu belirler. Kayıtlar yönetim panelindeki yoklamayla aynı koleksiyona (yoklamalar) düşer. */
export let /** @type {any} */ AS_TOKEN = null,
  AS = { tarih: '', ad: '', siniflar: /** @type {any[]} */ ([]) },
  /** @type {any} */ AS_SEC = {},
  /** @type {any} */ AS_ORIJ = {},
  AS_ACIK = null,
  AS_ILK = true,
  AS_HATA = '',
  AS_KAYDEDILIYOR = false;
const AS_SRV = {
  'Kullanıcı adı ve şifre zorunludur.': [
    'Kullanıcı adı ve şifre zorunludur.',
    'Username and password are required.',
    'Укажите имя пользователя и пароль.'
  ],
  'Kullanıcı adı veya şifre hatalı.': [
    'Kullanıcı adı veya şifre hatalı.',
    'Incorrect username or password.',
    'Неверное имя пользователя или пароль.'
  ],
  'Bu hesap devre dışı. Stüdyo yönetimiyle iletişime geçin.': [
    'Bu hesap devre dışı. Stüdyo yönetimiyle iletişime geçin.',
    'This account is disabled. Please contact the studio management.',
    'Эта учётная запись отключена. Обратитесь в администрацию студии.'
  ],
  'Bugün bu sınıfın dersi yok.': [
    'Bugün bu sınıfın dersi yok.',
    'This class has no lesson today.',
    'Сегодня у этой группы нет занятия.'
  ],
  'Listede olmayan öğrenci seçildi.': [
    'Listede olmayan öğrenci seçildi.',
    'A student who is not on the list was selected.',
    'Выбран ученик, которого нет в списке.'
  ],
  'Sınıf bulunamadı.': ['Sınıf bulunamadı.', 'Class not found.', 'Группа не найдена.'],
  'Sınıf aktif değil.': ['Sınıf aktif değil.', 'This class is not active.', 'Группа не активна.']
};
/** @param {string} m */
export function asSrvMsg(m) {
  const x = AS_SRV[m];
  if (x) return L3(x[0], x[1], x[2]);
  return srvMsg(m);
}
export function asistanLoginKontrol() {
  try {
    const tk = sessionStorage.getItem('asistan_token') || localStorage.getItem('asistan_token');
    if (tk) {
      AS_TOKEN = tk;
      document.getElementById('login-screen').style.display = 'none';
      return true;
    }
  } catch (e) {}
  return false;
}
export let k;
/** @param {string} islem @param {any} [ekstra] */
export async function asApi(islem, ekstra) {
  let r;
  try {
    r = await fetch(PORTAL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ islem, token: AS_TOKEN, ...(ekstra || {}) })
    });
  } catch (e) {
    throw new Error(t('srv_ag_hata'));
  }
  let d = {};
  try {
    d = await r.json();
  } catch (e) {}
  if (!r.ok) {
    if (r.status === 401 && d.oturum === false) asOturumDustu();
    const err = new Error(asSrvMsg(d.hata) || t('srv_islem_basarisiz') + ' (' + r.status + ')');
    err.durum = r.status;
    throw err;
  }
  return d;
}
function asOturumDustu() {
  try {
    sessionStorage.removeItem('asistan_token');
    localStorage.removeItem('asistan_token');
  } catch (e) {}
  AS_TOKEN = null;
  location.reload();
}
export async function asistanLoginDene() {
  const kullanici = document.getElementById('login-as-kullanici').value.trim(),
    sifre = document.getElementById('login-as-sifre').value;
  const errEl = document.getElementById('login-error'),
    btn = document.getElementById('as-giris-btn');
  if (!kullanici || !sifre) {
    errEl.style.display = 'block';
    errEl.textContent = L3(
      'Kullanıcı adı ve şifre zorunludur.',
      'Username and password are required.',
      'Укажите имя пользователя и пароль.'
    );
    return;
  }
  btn.disabled = true;
  btn.textContent = t('kontrol_ediliyor');
  try {
    const hatirla = !!document.getElementById('as-beni-hatirla')?.checked;
    const d = await portalApiAnonim('asistan_giris', { kullanici, sifre, hatirla });
    AS_TOKEN = d.token;
    try {
      sessionStorage.removeItem('asistan_token');
      localStorage.removeItem('asistan_token');
      (hatirla ? localStorage : sessionStorage).setItem('asistan_token', d.token);
      if (hatirla) localStorage.setItem('asistan_kullanici', kullanici);
      else localStorage.removeItem('asistan_kullanici');
    } catch (e) {}
    document.getElementById('login-screen').style.display = 'none';
    asistanBaslat();
  } catch (e) {
    errEl.style.display = 'block';
    errEl.textContent = asSrvMsg(e.message) || e.message;
    setTimeout(() => (errEl.style.display = 'none'), 5000);
    btn.disabled = false;
    btn.textContent = t('giris_yap');
  }
}
export function asistanCikis() {
  if (AS_TOKEN) {
    try {
      fetch(PORTAL_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ islem: 'cikis', token: AS_TOKEN }),
        keepalive: true
      });
    } catch (e) {}
  }
  try {
    sessionStorage.removeItem('asistan_token');
    localStorage.removeItem('asistan_token');
  } catch (e) {}
  AS_TOKEN = null;
  location.reload();
}
export let AS_ILKG = false;
export function asSifreModal() {
  const alan = (id, ad, ac) =>
    `<div class="field"><label>${ad}</label><input class="eg-in" id="${id}" type="password" maxlength="60" autocomplete="${ac}"/></div>`;
  document.getElementById('m-kayit-islem-title').textContent = AS_ILKG ? t('sifre_belirle') : t('sifre_degistir');
  document.getElementById('m-kayit-islem-content').innerHTML =
    (AS_ILKG ? '' : alan('ass-eski', t('mevcut_sifre'), 'current-password')) +
    alan('ass-yeni', t('yeni_sifre'), 'new-password') +
    alan('ass-tekrar', t('tekrar'), 'new-password') +
    `<div class="as-form-not">${L3('En az 6 karakter. Diğer cihazlardaki oturumların kapanır.', 'At least 6 characters. You will be signed out on other devices.', 'Не короче 6 символов. На других устройствах сеансы завершатся.')}</div>
    <div style="display:flex;gap:8px;margin-top:14px;">${AS_ILKG ? '' : `<button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')">${t('btn_iptal')}</button>`}<button class="btn btn-accent" style="flex:1;" id="ass-kaydet" onclick="asSifreKaydet()">${t('btn_kaydet')}</button></div>`;
  openModal('m-kayit-islem');
}
export async function asSifreKaydet() {
  const v = id => (document.getElementById(id) || {}).value || '',
    eski = v('ass-eski'),
    yeni = v('ass-yeni'),
    b = document.getElementById('ass-kaydet');
  if (b.disabled) return;
  if (!AS_ILKG && !eski) {
    showToast(L3('Mevcut şifreni yaz', 'Enter your current password', 'Введите текущий пароль'), 'error');
    return;
  }
  if (yeni.length < 6) {
    showToast(t('en_az_6_uyari'), 'error');
    return;
  }
  if (yeni !== v('ass-tekrar')) {
    showToast(t('sifreler_eslesmiyor'), 'error');
    return;
  }
  b.disabled = true;
  try {
    await asApi('a_sifre', { eski, yeni });
    closeModal('m-kayit-islem');
    toastGoster('✓ ' + t('sifre_guncellendi'));
    if (AS_ILKG) {
      AS_ILKG = false;
      AS_ILK = true;
      await asYukle();
    }
  } catch (e) {
    showToast(e.message || 'Hata', 'error');
  }
  b.disabled = false;
}
// Geçici şifreyle giriş: şifre belirlenmeden ders listesi açılmaz
function asIlkGiris(ad) {
  const yeni = !AS_ILKG;
  AS_ILKG = true;
  AS.ad = ad || '';
  AS.tarih = '';
  AS.siniflar = [];
  AS_HATA = '';
  if (yeni) {
    asRender();
    asSifreModal();
  }
}
export const asIlkKart = () =>
  `<div class="as-bos"><div class="as-bos-ik">🔑</div><b>${L3('Geçici şifreyle girdin', 'You signed in with a temporary password', 'Вы вошли с временным паролем')}</b>${L3('Devam etmek için kendi şifreni belirle.', 'Set your own password to continue.', 'Чтобы продолжить, задайте свой пароль.')}<button class="btn btn-accent" style="margin-top:12px;width:100%;" onclick="asSifreModal()">${t('sifre_belirle')}</button></div>`;
export function asistanBaslat() {
  document.body.classList.add('portal-modu');
  document.getElementById('asistan-screen').style.display = 'flex';
  const lb = document.getElementById('langBtnAs');
  if (lb) lb.textContent = LANG.toUpperCase();
  asRender();
  asYukle();
}
const asHerhangiKirli = () => AS.siniflar.some(s => s.durum === 'acik' && asKirli(s.id));
export async function asYukle() {
  try {
    const d = await asApi('a_bugun');
    if (d.ilkGiris) {
      asIlkGiris(d.ad);
      return;
    }
    AS.tarih = d.tarih;
    AS.ad = d.ad;
    AS.siniflar = (d.siniflar || []).map(x => guvenliDeger(x));
    AS_HATA = '';
    AS.siniflar.forEach(s => {
      if (s.durum !== 'acik') return;
      const sunucu = new Set(s.gelenler || []);
      const kirliydi = AS_SEC[s.id] && asKirli(s.id);
      AS_ORIJ[s.id] = sunucu;
      if (!kirliydi) AS_SEC[s.id] = new Set(sunucu); // elle değiştirilmiş seçim yenilemede ezilmez
    });
    if (AS_ILK) {
      AS_ILK = false;
      AS_ACIK = asIlkAcik();
    }
  } catch (e) {
    AS_HATA = e.message || 'Hata';
  }
  asRender();
}
function asKartAc(id) {
  const s = AS.siniflar.find(x => x.id === id);
  if (!s || s.durum !== 'acik') return;
  AS_ACIK = AS_ACIK === id ? null : id;
  asRender();
  if (AS_ACIK === id) {
    const k = document.getElementById('as-k-' + id);
    if (k && k.scrollIntoView) k.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}
async function asKaydet(id) {
  const s = AS.siniflar.find(x => x.id === id);
  if (!s || AS_KAYDEDILIYOR || !asKaydetAcik(s)) return;
  AS_KAYDEDILIYOR = true;
  asKartGuncelle(id);
  try {
    await asApi('a_kaydet', { sinifId: id, gelenler: [...(AS_SEC[id] || [])] });
    AS_KAYDEDILIYOR = false;
    await asYukle();
    toastGoster('✓ ' + L3('Yoklama kaydedildi', 'Attendance saved', 'Посещаемость сохранена'));
    // Kaydedince sıradaki bekleyen derse geç
    const sira = AS.siniflar.filter(x => x.durum === 'acik');
    const i = sira.findIndex(x => x.id === id);
    const sonraki = sira
      .slice(i + 1)
      .concat(sira.slice(0, i))
      .find(x => !x.alindi);
    AS_ACIK = sonraki ? sonraki.id : null;
    asRender();
    if (sonraki) {
      const k = document.getElementById('as-k-' + sonraki.id);
      if (k && k.scrollIntoView) k.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const sc = document.getElementById('asistan-screen');
      if (sc && sc.scrollTo) sc.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } catch (e) {
    AS_KAYDEDILIYOR = false;
    showToast(e.message || 'Hata', 'error');
    asKartGuncelle(id);
  }
}
// Başka modüllerden değiştirilebilen değerler
/** @param {boolean} v */
export function ata_AS_ILK(v) {
  return (AS_ILK = v);
}
/** @param {string} v */
export function ata_AS_TOKEN(v) {
  return (AS_TOKEN = v);
}
export function ata_asApi(v) {
  return (asApi = v);
}
export function ata_asistanCikis(v) {
  return (asistanCikis = v);
}

export function baslat() {
  k = localStorage.getItem('asistan_kullanici');
  document.addEventListener('DOMContentLoaded', () => {
    const i = document.getElementById('login-as-kullanici');
    if (i && k) i.value = k;
  });
  document.addEventListener('click', e => {
    const scr = document.getElementById('asistan-screen');
    if (!scr || !scr.contains(e.target)) return;
    const og = e.target.closest('[data-og]');
    if (og) {
      const kart = og.closest('[data-sinif]'),
        id = kart.getAttribute('data-sinif'),
        o = og.getAttribute('data-og');
      const k = AS_SEC[id] || (AS_SEC[id] = new Set());
      if (k.has(o)) k.delete(o);
      else k.add(o);
      asKartGuncelle(id);
      return;
    }
    const h = e.target.closest('[data-hepsi]');
    if (h) {
      const id = h.getAttribute('data-hepsi'),
        s = AS.siniflar.find(x => x.id === id);
      AS_SEC[id] = new Set(s.ogrenciler.map(o => o.id));
      asKartGuncelle(id);
      return;
    }
    const tm = e.target.closest('[data-temizle]');
    if (tm) {
      const id = tm.getAttribute('data-temizle');
      AS_SEC[id] = new Set();
      asKartGuncelle(id);
      return;
    }
    const ky = e.target.closest('[data-kaydet]');
    if (ky) {
      asKaydet(ky.getAttribute('data-kaydet'));
      return;
    }
    const bas = e.target.closest('[data-bas]');
    if (bas) {
      asKartAc(bas.getAttribute('data-bas'));
    }
  });
  document.addEventListener('keydown', e => {
    if ((e.key === ' ' || e.key === 'Enter') && e.target && e.target.matches && e.target.matches('.as-og')) {
      e.preventDefault();
      e.target.click();
    }
  });
  // Otomatik yenileme: başka cihazda alınan yoklama görünsün; düzenleme sürerken yenilenmez
  setInterval(() => {
    const sc = document.getElementById('asistan-screen');
    if (AS_TOKEN && sc && sc.style.display === 'flex' && !document.hidden && !asHerhangiKirli() && !AS_KAYDEDILIYOR)
      asYukle();
  }, 45000);
  document.addEventListener('visibilitychange', () => {
    const sc = document.getElementById('asistan-screen');
    if (!document.hidden && AS_TOKEN && sc && sc.style.display === 'flex' && !asHerhangiKirli() && !AS_KAYDEDILIYOR)
      asYukle();
  });
}
