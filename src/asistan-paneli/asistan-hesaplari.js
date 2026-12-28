import { asEsc, k } from './panel.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { fsTumBelgeler } from '../yonetim/yedekleme.js';
import { YETKI_SAHIP_MI } from '../yonetim/yetkiler.js';

/* ═══════ YÖNETİM → ASİSTANLAR (yalnızca sahip) ═══════ */
let ASH = [],
  ASH_YUKLENDI = false,
  ASH_DUZ = null;
export async function asistanSayfaAc() {
  if (typeof YETKI_SAHIP_MI !== 'undefined' && !YETKI_SAHIP_MI) {
    showToast(
      L3(
        'Asistanları yalnızca işletme sahibi yönetebilir.',
        'Only the studio owner can manage assistants.',
        'Ассистентами может управлять только владелец студии.'
      ),
      'error'
    );
    return;
  }
  ASH_YUKLENDI = false;
  openRaporSayfa('asistanlar', 'asistanlar', asistanSayfaCiz);
  try {
    ASH = await fsTumBelgeler('asistan_hesaplar');
    ASH_YUKLENDI = true;
  } catch (e) {
    showToast(
      L3('Asistan listesi okunamadı: ', 'Could not load assistants: ', 'Не удалось загрузить ассистентов: ') +
        e.message,
      'error'
    );
  }
  asistanSayfaCiz();
}
export function asZamanYaz(ms) {
  try {
    return new Date(ms).toLocaleString(LC(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
}
export function asistanSayfaCiz() {
  const el = document.getElementById('asistanlar-content');
  if (!el) return;
  const ek = document.getElementById('as-ekle-btn');
  if (ek) ek.textContent = '＋ ' + L3('Asistan ekle', 'Add assistant', 'Добавить ассистента');
  const aciklama = `<div style="font-size:12.5px;color:var(--text3);margin:4px 0 14px;line-height:1.5;"><b>${L3('Asistanlar', 'Assistants', 'Ассистенты')}</b> — ${L3('giriş ekranındaki Asistan sekmesinden kullanıcı adı ve şifreyle girer; yalnızca o günün derslerinin yoklamasını alabilir. Şifreyi siz belirler ve asistana iletirsiniz.', 'sign in from the Assistant tab on the login screen with a username and password and can only take attendance for the classes of the current day. You set the password and pass it on to the assistant.', 'входят через вкладку «Ассистент» на экране входа по имени пользователя и паролю и могут отмечать посещаемость только занятий текущего дня. Пароль задаёте вы и передаёте ассистенту.')}</div>`;
  if (!ASH_YUKLENDI) {
    el.innerHTML = aciklama + '<div style="text-align:center;color:var(--text3);padding:20px 0;">…</div>';
    return;
  }
  const liste = ASH.slice().sort((a, b) => String(a.ad || '').localeCompare(String(b.ad || ''), 'tr'));
  el.innerHTML =
    aciklama +
    (liste.length
      ? liste
          .map(h => {
            const aktif = h.aktif !== false;
            return `<div class="as-hesap ${aktif ? '' : 'k-pasif'}"><div class="as-hs-ust"><div class="as-orta"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${asEsc(h.ad)}</b>
      <div class="as-alt">@${asEsc(h.kullanici)} · ${h.sonGiris ? L3('Son giriş', 'Last login', 'Последний вход') + ': ' + asEsc(asZamanYaz(h.sonGiris)) : L3('Henüz giriş yapmadı', 'Has not logged in yet', 'Ещё не входил(а)')}</div></div>
      <span class="as-rozet" style="--kc:${aktif ? 'var(--as-g)' : 'var(--as-n)'};">${aktif ? L3('Aktif', 'Active', 'Активен') : L3('Devre dışı', 'Disabled', 'Отключён')}</span></div>
      <div class="as-hs-btn"><button class="btn btn-ghost btn-sm" onclick="asHesapForm('${asEsc(h.id)}')">✎ ${L3('Düzenle', 'Edit', 'Изменить')}</button>
      <button class="btn btn-ghost btn-sm" onclick="asHesapForm('${asEsc(h.id)}',true)">🔑 ${L3('Şifre', 'Password', 'Пароль')}</button>
      <button class="btn btn-ghost btn-sm" onclick="asHesapDurum('${asEsc(h.id)}')">${aktif ? L3('Kapat', 'Disable', 'Отключить') : L3('Aç', 'Enable', 'Включить')}</button></div></div>`;
          })
          .join('')
      : `<div style="text-align:center;color:var(--text3);padding:26px 0;">${L3('Henüz asistan eklenmedi.', 'No assistants yet.', 'Ассистентов пока нет.')}</div>`);
}
export async function asSifreOzetle(sifre, tuz) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode(sifre), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(tuz), iterations: 100000 },
    k,
    256
  );
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export function asSifreOner() {
  const a = 'abcdefghjkmnpqrstuvwxyz',
    r = '23456789',
    x = n => {
      const b = new Uint32Array(1);
      crypto.getRandomValues(b);
      return b[0] % n;
    };
  let s = '';
  for (let i = 0; i < 6; i++) s += a[x(a.length)];
  for (let i = 0; i < 2; i++) s += r[x(r.length)];
  const i = document.getElementById('asf-sifre');
  if (i) {
    i.type = 'text';
    i.value = s;
  }
}
export function asHesapForm(id, sadeceSifre) {
  const h = id ? ASH.find(x => x.id === id) : null;
  ASH_DUZ = id || null;
  document.getElementById('m-asistan-title').textContent = sadeceSifre
    ? L3('Şifre belirle', 'Set password', 'Задать пароль')
    : h
      ? L3('Asistanı düzenle', 'Edit assistant', 'Изменить ассистента')
      : L3('Yeni asistan', 'New assistant', 'Новый ассистент');
  const kisimlar = [];
  if (!sadeceSifre) {
    kisimlar.push(
      `<div class="field"><label>${L3('Ad Soyad', 'Full name', 'Имя и фамилия')}</label><input class="eg-in" id="asf-ad" type="text" maxlength="40" value="${h ? asEsc(h.ad) : ''}" placeholder="${L3('Örn. Deniz Yılmaz', 'e.g. Deniz Yilmaz', 'Напр. Дениз Йылмаз')}"/></div>`
    );
    kisimlar.push(
      `<div class="field"><label>${L3('Kullanıcı adı', 'Username', 'Имя пользователя')}</label><input class="eg-in" id="asf-kullanici" type="text" maxlength="30" autocapitalize="none" autocorrect="off" spellcheck="false" value="${h ? asEsc(h.kullanici) : ''}" placeholder="deniz"/></div><div class="as-form-not" style="margin-top:-6px;">${L3('3–30 karakter: küçük harf, rakam, nokta, tire, alt çizgi. Büyük/küçük harf fark etmez.', '3–30 characters: letters, digits, dot, dash, underscore. Case does not matter.', '3–30 символов: буквы, цифры, точка, дефис, подчёркивание. Регистр не важен.')}</div>`
    );
  } else {
    kisimlar.push(
      `<div style="font-size:14px;font-weight:600;margin-bottom:10px;">${asEsc(h.ad)} <span style="font-weight:400;color:var(--text3);">@${asEsc(h.kullanici)}</span></div>`
    );
  }
  kisimlar.push(`<div class="field"><label>${h && !sadeceSifre ? L3('Yeni şifre (boş bırakırsan değişmez)', 'New password (leave empty to keep)', 'Новый пароль (пусто — без изменений)') : L3('Şifre', 'Password', 'Пароль')}</label><div class="as-sifre-satir"><input class="eg-in" id="asf-sifre" type="password" autocomplete="new-password" maxlength="100"/><button class="btn btn-ghost" type="button" onclick="asSifreOner()">${L3('Öner', 'Suggest', 'Подобрать')}</button></div></div>
    <div class="as-form-not">${L3('En az 6 karakter. Şifre kaydedildikten sonra bir daha görüntülenemez; asistana kaydetmeden önce iletin. Şifre değişince asistanın açık oturumları kapanır; ilk girişte kendi şifresini belirlemek zorundadır.', 'At least 6 characters. The password cannot be viewed again after saving, so pass it on first. Changing it signs the assistant out everywhere.', 'Не менее 6 символов. После сохранения пароль посмотреть нельзя — передайте его заранее. После смены пароля все сеансы ассистента завершаются.')}</div>`);
  document.getElementById('m-asistan-content').innerHTML =
    kisimlar.join('') +
    `<div style="display:flex;gap:8px;margin-top:6px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-asistan')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="asf-kaydet" onclick="asHesapKaydet(${sadeceSifre ? 'true' : 'false'})">${t('btn_kaydet')}</button></div>`;
  openModal('m-asistan');
}
export async function asHesapKaydet(sadeceSifre) {
  const h = ASH_DUZ ? ASH.find(x => x.id === ASH_DUZ) : null;
  const hata = m => {
    showToast(m, 'error');
  };
  const sifre = (document.getElementById('asf-sifre') || {}).value || '';
  let ad = h ? h.ad : '',
    kullanici = h ? h.kullanici : '';
  if (!sadeceSifre) {
    ad = ((document.getElementById('asf-ad') || {}).value || '').trim();
    kullanici = ((document.getElementById('asf-kullanici') || {}).value || '').trim().toLowerCase();
    if (!ad) {
      hata(L3('Ad soyad zorunlu.', 'Full name is required.', 'Укажите имя и фамилию.'));
      return;
    }
    if (!/^[a-z0-9._-]{3,30}$/.test(kullanici)) {
      hata(
        L3(
          'Kullanıcı adı 3–30 karakter olmalı (harf, rakam, . - _).',
          'Username must be 3–30 characters (letters, digits, . - _).',
          'Имя пользователя: 3–30 символов (буквы, цифры, . - _).'
        )
      );
      return;
    }
    if (ASH.some(x => x.kullanici === kullanici && x.id !== (h && h.id))) {
      hata(
        L3(
          'Bu kullanıcı adı başka bir asistanda kullanılıyor.',
          'This username is already used by another assistant.',
          'Это имя пользователя уже занято другим ассистентом.'
        )
      );
      return;
    }
  }
  if ((!h || sadeceSifre || sifre) && sifre.length < 6) {
    hata(
      L3(
        'Şifre en az 6 karakter olmalı.',
        'Password must be at least 6 characters.',
        'Пароль должен быть не короче 6 символов.'
      )
    );
    return;
  }
  const btn = document.getElementById('asf-kaydet');
  if (btn) btn.disabled = true;
  try {
    const veri = { ad, kullanici };
    if (sifre) {
      const tuz = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
      veri.tuz = tuz;
      veri.iter = 100000;
      veri.hash = await asSifreOzetle(sifre, tuz);
      veri.surum = ((h && h.surum) || 0) + 1;
      veri.gecici = true;
    }
    if (h) await db.collection('asistan_hesaplar').doc(h.id).update(veri);
    else await db.collection('asistan_hesaplar').add({ ...veri, aktif: true, olusturma: Date.now() });
    closeModal('m-asistan');
    toastGoster(
      '✓ ' +
        (h ? L3('Kaydedildi', 'Saved', 'Сохранено') : L3('Asistan eklendi', 'Assistant added', 'Ассистент добавлен'))
    );
    ASH = await fsTumBelgeler('asistan_hesaplar');
    asistanSayfaCiz();
  } catch (e) {
    showToast(e.message || 'Hata', 'error');
    if (btn) btn.disabled = false;
  }
}
export async function asHesapDurum(id) {
  const h = ASH.find(x => x.id === id);
  if (!h) return;
  const yeni = h.aktif === false;
  try {
    await db.collection('asistan_hesaplar').doc(id).update({ aktif: yeni });
    h.aktif = yeni;
    asistanSayfaCiz();
    toastGoster(
      yeni
        ? L3('Hesap açıldı', 'Account enabled', 'Учётная запись включена')
        : L3(
            'Hesap devre dışı; açık oturum kapanır',
            'Account disabled; open sessions end',
            'Учётная запись отключена; открытые сеансы завершатся'
          )
    );
  } catch (e) {
    showToast(e.message || 'Hata', 'error');
  }
}
function asHesapSil(id) {
  const h = ASH.find(x => x.id === id);
  if (!h) return;
  confirm_(
    L3('Asistanı sil', 'Delete assistant', 'Удалить ассистента'),
    h.ad +
      ' (@' +
      h.kullanici +
      ') ' +
      L3(
        'silinsin mi? Bu işlem geri alınamaz; yaptığı yoklama kayıtları durur.',
        'will be deleted. This cannot be undone; the attendance records already taken stay.',
        'будет удалён(а). Это нельзя отменить; уже сделанные отметки сохранятся.'
      ),
    async () => {
      try {
        await db.collection('asistan_hesaplar').doc(id).delete();
        ASH = ASH.filter(x => x.id !== id);
        asistanSayfaCiz();
        toastGoster(L3('Asistan silindi', 'Assistant deleted', 'Ассистент удалён'));
      } catch (e) {
        showToast(e.message || 'Hata', 'error');
      }
    }
  );
}
