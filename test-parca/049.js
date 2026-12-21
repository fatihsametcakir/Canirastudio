
/* Ana Sayfa pasife alma önerisi akordeonu (22-pasif-onerisi-karti) */
function togglePasifOneri(){
  window.PASIF_ONERI_ACIK=!window.PASIF_ONERI_ACIK;
  var b=document.getElementById('pasif-oneri-body'),c=document.getElementById('pasif-oneri-chev');
  if(b)b.style.display=window.PASIF_ONERI_ACIK?'block':'none';
  if(c)c.classList.toggle('open',!!window.PASIF_ONERI_ACIK);
}
