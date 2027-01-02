// Saat: sunucu saati (telefonun/bilgisayarın saati değil), hep Türkiye saatiyle. SAAT_FARK = sunucu − cihaz (ms), saatEsitle doldurur
export let SAAT_FARK = 0;
export function simdikiZaman() {
  const x = new Date(Date.now() + SAAT_FARK);
  return new Date(x.getTime() + (180 + x.getTimezoneOffset()) * 60000);
}

// Başka modüllerden değiştirilebilen değerler
/** @param {Function} v */
export function ata_simdikiZaman(v) {
  return (simdikiZaman = v);
}

// Bir hesabı, sanki o andaymışız gibi çalıştırır (rapor ve denetimler için)
/** @param {string} an @param {Function} is */
export function belirliAnda(an, is) {
  const asil = simdikiZaman;
  simdikiZaman = () => new Date(an);
  try {
    return is();
  } finally {
    simdikiZaman = asil;
  }
}

/** @param {number} v */
export function ata_SAAT_FARK(v) {
  return (SAAT_FARK = v);
}
