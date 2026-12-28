import { odemeSatirSigdir } from '../ortak/sigdirma.js';

export let OZEL_EKSIK_ACIK;

export function toggleOzelEksik(){
  OZEL_EKSIK_ACIK=!OZEL_EKSIK_ACIK;var a=OZEL_EKSIK_ACIK;
  var o=document.getElementById('ozel-eksik-ozet'),l=document.getElementById('ozel-eksik-liste'),c=document.getElementById('ozel-eksik-chev'),h=document.getElementById('ozel-eksik-hdr-top');
  if(o)o.style.display=a?'none':'block';if(l)l.style.display=a?'block':'none';if(h)h.style.display=a?'inline':'none';if(c)c.classList.toggle('open',a);
  try{odemeSatirSigdir();}catch(e){}
}

export function baslat() {
/* TEST: Özel Ders · Eksik Ödemeler kartı aç/kapa (varsayılan kapalı, özet görünür) */
OZEL_EKSIK_ACIK=false;
}
