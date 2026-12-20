
/* Hamburger hızlı düğmeleri (Kayıt Formu, Jack & Jill vb.): çevrilmiş ad kutuya sığmazsa puntosu küçülür, tek satır */
(function(){
  function sig(e){
    if(!e||!e.offsetParent)return;
    var _k=e.textContent+'|'+e.parentElement.clientWidth+'|'+innerWidth+'|'+(document.fonts?document.fonts.status:'');if(e.__dk===_k)return;e.__dk=_k;
    e.style.whiteSpace='nowrap';e.style.overflow='hidden';if(e.style.fontSize)e.style.fontSize='';
    var f0=parseFloat(getComputedStyle(e).fontSize)||14,f=f0,g=0,kap=e.parentElement;
    function tasar(){return e.scrollWidth>e.clientWidth+0.5;}
    while(tasar()&&f>8&&g++<30){f-=0.5;e.style.fontSize=f+'px';}
  }
  function hepsi(){document.querySelectorAll('#drawer .drawer-btn .dh-tx').forEach(sig);}
  window.__drawerSigdir=hepsi;
  document.addEventListener('DOMContentLoaded',function(){
    var d=document.getElementById('drawer');if(!d)return;
    var t=null;new MutationObserver(function(){clearTimeout(t);t=setTimeout(function(){try{hepsi();}catch(e){}},30);}).observe(d,{childList:true,subtree:true,characterData:true});
  });
})();
