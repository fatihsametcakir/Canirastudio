// Asistan panelinin açık oturumu ve ekran durumu
import { L3, t } from '../dil/ceviri.js';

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
export let k;
export let AS_ILKG = false;
export const asIlkKart = () =>
  `<div class="as-bos"><div class="as-bos-ik">🔑</div><b>${L3('Geçici şifreyle girdin', 'You signed in with a temporary password', 'Вы вошли с временным паролем')}</b>${L3('Devam etmek için kendi şifreni belirle.', 'Set your own password to continue.', 'Чтобы продолжить, задайте свой пароль.')}<button class="btn btn-accent" style="margin-top:12px;width:100%;" onclick="asSifreModal()">${t('sifre_belirle')}</button></div>`;
// Başka modüllerden değiştirilebilen değerler
/** @param {boolean} v */
export function ata_AS_ILK(v) {
  return (AS_ILK = v);
}
/** @param {string | null} v */
export function ata_AS_TOKEN(v) {
  return (AS_TOKEN = v);
}

/** @param {boolean} v */
export function ata_AS_ILKG(v) {
  return (AS_ILKG = v);
}

/** @param {string} v */
export function ata_AS_HATA(v) {
  return (AS_HATA = v);
}

export function ata_AS_ACIK(v) {
  return (AS_ACIK = v);
}

/** @param {boolean} v */
export function ata_AS_KAYDEDILIYOR(v) {
  return (AS_KAYDEDILIYOR = v);
}

/** @param {string | null} v */
export function ata_k(v) {
  return (k = v);
}
