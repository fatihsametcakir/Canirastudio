import { odemeSatirSigdir } from '../ortak/sigdirma.js';

export let YEN_OZET_ACIK;

/** @param {PointerEvent} ev */
export function toggleYenBolum(ev) {
  YEN_OZET_ACIK = !YEN_OZET_ACIK;
  var a = YEN_OZET_ACIK;
  var o = document.getElementById('yen-ozet'),
    i = document.getElementById('yen-icerik'),
    c = document.getElementById('yen-chev'),
    s = document.getElementById('yen-sekmeler');
  if (o) o.style.display = a ? 'none' : 'block';
  if (i) i.style.display = a ? 'block' : 'none';
  if (s) s.style.display = a ? 'flex' : 'none';
  if (c) c.classList.toggle('open', a);
  try {
    odemeSatirSigdir();
  } catch (e) {}
}

export function baslat() {
  /* Ana Sayfa Paket Yenileme kartı aç/kapa (24-paket-yenileme-ozet): varsayılan kapalı, özet görünür */
  YEN_OZET_ACIK = false;
}
