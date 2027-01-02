// Sunucu (Cloud Function) adresi ve hata metinleri
import { L3, t } from '../dil/ceviri.js';
import { ORTAM } from '../cekirdek/ortam.js';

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
  const s =
    /^Pakette ([\d.]+) saat kaldı, bu (ders|dersle birlikte planlı dersler) ([\d.]+) saat\. Önce yönetimin yeni paket girmesi gerekir\.$/.exec(
      m
    );
  if (s)
    return L3(
      m,
      s[2] === 'ders'
        ? `${s[1]} h left in the package, this lesson is ${s[3]} h. The studio must add a new package first.`
        : `${s[1]} h left in the package, planned lessons including this one: ${s[3]} h. The studio must add a new package first.`,
      s[2] === 'ders'
        ? `В пакете осталось ${s[1]} ч, этот урок: ${s[3]} ч. Сначала студия должна добавить новый пакет.`
        : `В пакете осталось ${s[1]} ч, запланировано вместе с этим уроком: ${s[3]} ч. Сначала студия должна добавить новый пакет.`
    );
  const x = /^Çok fazla hatalı deneme\. (\d+) (dakika|saniye)/.exec(m);
  if (x)
    return t('srv_kilit')
      .replace('{n}', x[1])
      .replace('{b}', t(x[2] === 'dakika' ? 'srv_dk' : 'srv_sn'));
  return m;
}

// Portal oturum kontrolü
// Güvenli portal: tüm işlemler sunucu fonksiyonundan geçer (veritabanına doğrudan erişim yok)
export const PORTAL_API = ORTAM.sunucu;

/** @param {string} islem @param {unknown} ekstra */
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
/** @param {Function} v */
export function ata_portalApiAnonim(v) {
  return (portalApiAnonim = v);
}
