/* Ekler: bir ekranın işlevine, o dosyaya dokunmadan davranış eklemek için TEK yol (teknik adı: decorator).
 *   sarmala('renderOdemeler', asil => function () { const r = asil.apply(this, arguments); hapYerlestir(); return r; });
 * Sıra src/uygulama.js'teki başlatma sırasıdır; en son eklenen en dışta çalışır. Var olmayan ad derlemede hata verir.
 * Tarayıcı konsolunda ekler() yazınca hangi işlevin kaç ek aldığı görünür. */
const ZINCIR = new Map();

/** @param {string} ad @param {Function} yap */
export function sarmala(ad, yap) {
  const asil = window[ad];
  if (typeof asil !== 'function') {
    console.warn('sarmala: işlev yok', ad);
    return false;
  }
  window[ad] = yap(asil);
  ZINCIR.set(ad, (ZINCIR.get(ad) || 0) + 1);
  return true;
}
export function ekler() {
  return Object.fromEntries([...ZINCIR].sort((a, b) => b[1] - a[1]));
}
