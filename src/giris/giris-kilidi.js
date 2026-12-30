// Yanlış şifre denemelerinde bekletme

// ── Güvenlik: art arda hatalı girişte geçici kilit (5 hatadan sonra 1 dk, sonra katlanarak, en çok 15 dk) ──
/** @param {string} anahtar */
export function girisKilitSaniye(anahtar) {
  try {
    const k = JSON.parse(localStorage.getItem(anahtar) || '{}');
    if (k.until && Date.now() < k.until) return Math.ceil((k.until - Date.now()) / 1000);
  } catch (e) {}
  return 0;
}
/** @param {string} anahtar */
export function girisHataKaydet(anahtar) {
  try {
    const k = JSON.parse(localStorage.getItem(anahtar) || '{}');
    k.n = (k.n || 0) + 1;
    if (k.n >= 5) k.until = Date.now() + Math.min(15 * 60, 60 * Math.pow(2, k.n - 5)) * 1000;
    localStorage.setItem(anahtar, JSON.stringify(k));
  } catch (e) {}
}
/** @param {string} anahtar */
export function girisHataSifirla(anahtar) {
  try {
    localStorage.removeItem(anahtar);
  } catch (e) {}
}
/** @param {number} sn */
export function girisKilitMesaj(sn) {
  return (
    'Çok fazla hatalı deneme. ' + (sn > 60 ? Math.ceil(sn / 60) + ' dakika' : sn + ' saniye') + ' sonra tekrar deneyin.'
  );
}
