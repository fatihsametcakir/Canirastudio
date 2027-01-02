// Öğrenci portalının açık oturumu

// sinifId -> seçili dönem index (yoksa güncel dönem kullanılır)
export let /** @type {any} */ PORTAL_OG_ID = null,
  PORTAL_TAB = 'bilgiler';

// Başka modüllerden değiştirilebilen değerler
/** @param {string | null} v */
export function ata_PORTAL_OG_ID(v) {
  return (PORTAL_OG_ID = v);
}

/** @type {any} */
export let PORTAL_TOKEN = null;

// Başka modüllerden değiştirilebilen değerler
/** @param {typeof PORTAL_TOKEN} v */
export function ata_PORTAL_TOKEN(v) {
  return (PORTAL_TOKEN = v);
}

/** @param {string} v */
export function ata_PORTAL_TAB(v) {
  return (PORTAL_TAB = v);
}
