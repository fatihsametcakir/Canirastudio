// Zil sayıları ve açık bildirim sekmesi

export let _NOTIF_N = 0,
  _NOTIF_B = 0,
  _NOTIF_O = 0,
  BILDIRIM_TAB = 'notlar';
// ── Hareket bildirimleri (Ödemeler / Öğrenciler): herkese düşer, işlemi yapan hariç; okundu durumu her kullanıcıda ayrı ──
export const BILDIRIM_BASLANGIC = Date.UTC(2026, 10, 28, 13, 40);

/** @param {number} v */
export function ata__NOTIF_N(v) {
  return (_NOTIF_N = v);
}

/** @param {number} v */
export function ata__NOTIF_O(v) {
  return (_NOTIF_O = v);
}

/** @param {number} v */
export function ata__NOTIF_B(v) {
  return (_NOTIF_B = v);
}

/** @param {string} v */
export function ata_BILDIRIM_TAB(v) {
  return (BILDIRIM_TAB = v);
}
