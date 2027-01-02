// Yöneticinin açık adı (e-posta → ad): Kullanıcılar listesindeki ad; sahipte tüm liste, diğerlerinde kendisi ve sahip okunabilir
let KISI_AD = {};
/** @param {string} eposta */
export function kisiAdi(eposta) {
  const k = String(eposta || '').trim();
  return KISI_AD[k.toLowerCase()] || k.split('@')[0];
}
/** @param {string} eposta @param {string} ad */
export function kisiAdYaz(eposta, ad) {
  if (!eposta || !ad) return;
  KISI_AD[String(eposta).toLowerCase()] = ad;
  try {
    localStorage.setItem('kisi_adlari', JSON.stringify(KISI_AD));
  } catch (e) {}
}

/** @param {typeof KISI_AD} v */
export function ata_KISI_AD(v) {
  return (KISI_AD = v);
}
