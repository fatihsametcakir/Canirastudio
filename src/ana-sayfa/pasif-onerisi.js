export let PASIF_ONERI_ACIK;

/* Ana Sayfa pasife alma önerisi akordeonu (22-pasif-onerisi-karti) */
export function togglePasifOneri(){
  PASIF_ONERI_ACIK=!PASIF_ONERI_ACIK;
  var b=document.getElementById('pasif-oneri-body'),c=document.getElementById('pasif-oneri-chev');
  if(b)b.style.display=PASIF_ONERI_ACIK?'block':'none';
  if(c)c.classList.toggle('open',!!PASIF_ONERI_ACIK);
}
