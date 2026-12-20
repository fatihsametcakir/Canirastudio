
/* Özet kartı rakamları (Bu Ay Gelir / Net vb.): rakam ve ₺ simgesi her zaman tek satırda kalır; sığmazsa puntosu küçülür */
(function(){
  function sig(e){
    if(!e.offsetParent)return;
    e.style.whiteSpace='nowrap';
    if(e.dataset.f0===undefined)e.dataset.f0=e.style.fontSize||'';
    e.style.fontSize=e.dataset.f0;
    var f=parseFloat(getComputedStyle(e).fontSize)||24,g=0;
    var kart=e.parentElement,cs=getComputedStyle(kart);
    function kul(){return kart.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0);}
    function gen(){var r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width;}
    while(gen()>kul()+0.5&&f>10&&g++<40){f-=1;e.style.fontSize=f+'px';}
  }
  function hepsi(){document.querySelectorAll('.stat-card .stat-val').forEach(sig);}
  var t=null;
  document.addEventListener('DOMContentLoaded',function(){
    new MutationObserver(function(){clearTimeout(t);t=setTimeout(function(){try{hepsi();}catch(e){}},50);}).observe(document.body,{childList:true,subtree:true,characterData:true});
  });
  window.addEventListener('resize',function(){try{hepsi();}catch(e){}});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){try{hepsi();}catch(e){}});
})();
