/* TUTAR KUTULARI (input parsing): noktadan ya da virgülden sonra TAM üç rakam varsa binlik ayırıcıdır: 17.500 ve 17,500 = 17500; 17,5 = 17.5.
   Kutunun `.value` değeri hep hesaplanabilir sayı döner, okuyan kodlar aynı kalır. Kodun yazdığı değer (kayıtlı tutar) yorumlanmaz, aynen döner. */
const TUTAR_KUTULARI = [
  'od-tutar',
  'op-tutar',
  'op-odenen',
  'oo-tutar',
  'si-paket',
  'si-tekders',
  'ekg-tutar',
  'ekgl-tutar',
  'gk-tutar',
  'pk-saatlik-ucret',
  'ok-tutar'
];
/** @param {string} yazi */
export function tutarOku(yazi) {
  const s = String(yazi == null ? '' : yazi).replace(/[\s₺]/g, '');
  if (!/^-?\d[\d.,]*$/.test(s)) return '';
  const p = s.replace(/[.,]+$/, '').split(/[.,]/),
    ayir = s.replace(/[^.,]/g, '');
  if (p.length === 1) return p[0];
  const son = p[p.length - 1],
    bas = p.slice(0, -1);
  // Son parça kuruş mu? Üç rakam değilse ya da başı 0 ise (0,500) kuruştur; '1.250,500' gibi iki ayrı işarette de kuruştur
  const kurus = son.length !== 3 || /^-?0+$/.test(p[0]) || (p.length > 2 && ayir[p.length - 2] !== ayir[0]);
  const tam = kurus ? bas : p;
  if (tam.slice(1).some(x => x.length !== 3) || (kurus && bas.length > 1 && ayir[p.length - 2] === ayir[0])) return '';
  return tam.join('') + (kurus ? '.' + son : '');
}
/** @param {string} id */
function tutarKutusuKur(id) {
  const e = document.getElementById(id),
    asil = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  if (!e) return;
  let kod = '';
  Object.defineProperty(e, 'value', {
    configurable: true,
    get() {
      const v = asil.get.call(e);
      return v === kod ? v : tutarOku(v);
    },
    set(v) {
      asil.set.call(e, v == null ? '' : v);
      kod = asil.get.call(e);
    }
  });
  e.addEventListener('beforeinput', x => {
    if (x.data && /[^\d.,\s₺-]/.test(x.data)) x.preventDefault();
  });
  e.addEventListener('change', () => {
    const v = e.value;
    if (v && v !== asil.get.call(e)) e.value = v;
  }); // kutudan çıkınca kaydedilecek sayı görünür
}

export function kur() {
  TUTAR_KUTULARI.forEach(tutarKutusuKur);
}
