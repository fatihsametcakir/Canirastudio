// ORTAK VERİYE TEK YAZMA KAPISI (teknik adı: single source of truth / state store).
// S (ekrandaki veri), S_RAW (şube süzgecinden geçmemiş hali) ve S_IMZA'yı herkes okur, YALNIZ bu dosya değiştirir.
// Veritabanına yazmaz: önce db ile yazılır, başarılı olunca buradaki işlevle ekrandaki kopya güncellenir.
// `node tools/havuz-denetimi.js` başka yerden yazılırsa testi kırar.
import { S, S_IMZA, S_RAW } from './durum.js';

/* ── Kalıcı değişiklik ── */
// Listenin tamamını değiştirir (sunucudan yeni veri geldi)
/** @param {string} ad @param {any} liste */
export function listeYaz(ad, liste) {
  S[ad] = liste;
}
/** @param {string} ad @param {any[]} liste */
export function hamListeYaz(ad, liste) {
  S_RAW[ad] = liste;
}
/** @param {string} ad @param {string} imza */
export function imzaYaz(ad, imza) {
  S_IMZA[ad] = imza;
}
/** @param {string} ad @param {any} kayit */
export function kayitEkle(ad, kayit) {
  S[ad].push(kayit);
}
// Koşula uyan kayıtları listeden çıkarır
/** @param {string} ad @param {(kayit: any) => boolean} kosul */
export function kayitCikar(ad, kosul) {
  S[ad] = S[ad].filter(/** @param {any} x */ x => !kosul(x));
}
// Numarası verilen kaydın yerine, alanları değişmiş yeni bir kopya koyar; kayıt yoksa bir şey yapmaz
/** @param {string} ad @param {string | null | undefined} id @param {any} alanlar */
export function kayitYenile(ad, id, alanlar) {
  const i = S[ad].findIndex(/** @param {any} x */ x => x.id === id);
  if (i >= 0) S[ad][i] = { ...S[ad][i], ...alanlar };
}
// Eldeki kaydın alanlarını yerinde değiştirir (aynı kaydı tutan herkes yeni halini görür)
/** @template T @param {T} kayit @param {any} alanlar @returns {T} */
export function alanYaz(kayit, alanlar) {
  return Object.assign(/** @type {any} */ (kayit), alanlar);
}

/* ── "Şöyle olsaydı" denemesi: iş bitince ya da hata çıkınca veri her koşulda eski haline döner ── */
/** @template T @param {string} ad @param {any[]} gecici @param {() => T} is @returns {T} */
export function listeDene(ad, gecici, is) {
  const asil = S[ad];
  S[ad] = gecici;
  try {
    return is();
  } finally {
    S[ad] = asil;
  }
}
/** @template T @param {any} kayit @param {any} alanlar @param {() => T} is @returns {T} */
export function alanDene(kayit, alanlar, is) {
  const adlar = Object.keys(alanlar),
    asil = adlar.map(a => [a in kayit, kayit[a]]);
  Object.assign(kayit, alanlar);
  try {
    return is();
  } finally {
    adlar.forEach((a, i) => {
      if (asil[i][0]) kayit[a] = asil[i][1];
      else delete kayit[a];
    });
  }
}
