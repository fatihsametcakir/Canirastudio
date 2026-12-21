
/* Ana Sayfa Paket Yenileme kartı aç/kapa (24-paket-yenileme-ozet): varsayılan kapalı, özet görünür */
window.YEN_ACIK=false;
function toggleYenBolum(ev){
  window.YEN_ACIK=!window.YEN_ACIK;var a=window.YEN_ACIK;
  var o=document.getElementById('yen-ozet'),i=document.getElementById('yen-icerik'),c=document.getElementById('yen-chev'),s=document.getElementById('yen-sekmeler');
  if(o)o.style.display=a?'none':'block';if(i)i.style.display=a?'block':'none';if(s)s.style.display=a?'flex':'none';if(c)c.classList.toggle('open',a);
  try{odemeSatirSigdir();}catch(e){}
}
