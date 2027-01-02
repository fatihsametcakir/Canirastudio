// Eğitmen panelinin açık oturumu ve ekran durumu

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

/** @param {typeof EG_TOKEN} v */
export function ata_EG_TOKEN(v) {
  return (EG_TOKEN = v);
}

/** @param {typeof EG} v */
export function ata_EG(v) {
  return (EG = v);
}
