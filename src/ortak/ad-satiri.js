// Parametre listelerinde düzenlenebilir ad satırı

// Ad satırı: salt okunur çubuk + ✎ (düzenle) + ✕ (sil). ✎'ye basınca çubuk düzenlenebilir olur, odak kaybolunca tekrar kilitlenir.
/** @param {string} dizi @param {number} i @param {string} silFn @param {string} ph @param {string} ad */
export function adSatirHtml(ad, dizi, i, silFn, ph) {
  const e = String(ad).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return (
    '<div style="display:flex;gap:8px;margin-bottom:8px;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="' +
    e +
    '" placeholder="' +
    ph +
    '" oninput="' +
    dizi +
    '[' +
    i +
    '].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="' +
    silFn +
    '(' +
    i +
    ')" aria-label="Sil">✕</button></div>'
  );
}
/** @param {HTMLElement} btn */
export function adSatirDuzenle(btn) {
  const inp = btn.parentNode.querySelector('input');
  if (!inp) return;
  inp.readOnly = false;
  inp.focus();
  try {
    inp.setSelectionRange(inp.value.length, inp.value.length);
  } catch (e) {}
  inp.addEventListener(
    'blur',
    () => {
      inp.readOnly = true;
    },
    { once: true }
  );
}
/** @param {string} kapId */
export function adSatirSonuDuzenle(kapId) {
  const b = document.querySelectorAll('#' + kapId + ' > div > button[aria-label="Düzenle"]');
  if (b.length) adSatirDuzenle(b[b.length - 1]);
}
