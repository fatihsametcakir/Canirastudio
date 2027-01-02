// Açık ödeme formunun durumu: tür, seçili dönemler, sıra

export let OD_TIP = 'aylik';

export let OD_AYLAR = [],
  OD_ONCEKI = new Set(),
  OD_ESKI_AYLAR = [],
  OD_BASKA = new Set();
export function ata_OD_AYLAR(v) {
  return (OD_AYLAR = v);
}

export let OD_SIRA = []; // yeni ödemede sırayla seçilebilen dönemler: [{key,no}]

// Başka modüllerden değiştirilebilen değerler
export function ata_OD_SIRA(v) {
  return (OD_SIRA = v);
}

export function ata_OD_ONCEKI(v) {
  return (OD_ONCEKI = v);
}

export function ata_OD_ESKI_AYLAR(v) {
  return (OD_ESKI_AYLAR = v);
}

export function ata_OD_BASKA(v) {
  return (OD_BASKA = v);
}

/** @param {string} v */
export function ata_OD_TIP(v) {
  return (OD_TIP = v);
}
