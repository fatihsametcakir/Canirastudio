// ── Güvenlik: veritabanından gelen metinlerdeki HTML/JS enjeksiyonunu etkisizleştirir ──
// Uygulama birçok yerde veriyi innerHTML ile basıyor. Biri (ör. öğrenci notu) <script>, onerror=,
// tırnak kaçışı gibi bir şey yazarsa çalışmasın diye tehlikeli karakterler görsel olarak aynı
// görünen güvenli karşılıklarına çevrilir. Normal adlar/notlar etkilenmez.
// Şifre alanları ve ayarlar belgeleri HARİÇ (şifre karşılaştırması bozulmasın).
export const _GUVENLI_ATLA_KOLEKSIYON = ['ayarlar', 'ogrenci_hesaplar'];
const _GUVENLI_ATLA_ALAN = ['sifre', 'deger'];
/** @param {string} s */
function guvenliMetin(s) {
  return s
    .replace(
      /[<>"`\\']/g,
      c => ({ '<': '\uFF1C', '>': '\uFF1E', '"': '\uFF02', '`': '\uFF40', '\\': '\uFF3C', "'": '\u2019' })[c]
    )
    .replace(/&(?=#|[A-Za-z]+;)/g, '\uFF06');
}
/** @param {any} v @param {string} [k] @returns {any} */
export function guvenliDeger(v, k) {
  if (typeof v === 'string') return _GUVENLI_ATLA_ALAN.includes(/** @type {string} */ (k)) ? v : guvenliMetin(v);
  if (Array.isArray(v)) return v.map(x => guvenliDeger(x, k));
  if (v && typeof v === 'object') {
    const o = {};
    for (const kk in v) o[kk] = guvenliDeger(v[kk], kk);
    return o;
  }
  return v;
}
