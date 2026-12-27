
/* Yoklama: kart/günlük/pencere başlığı tek satır; sığmazsa puntosu küçülür */
(function(){
  var b=document.getElementById('m-kayit-islem-title');if(b)b.classList.add('tek-satir-sigdir');
  ['yoklama-content','ylog-content'].forEach(function(id){var el=document.getElementById(id);if(el)new MutationObserver(function(){try{odemeSatirSigdir();}catch(e){}}).observe(el,{childList:true,subtree:true});});
  if(b)new MutationObserver(function(){try{odemeSatirSigdir();}catch(e){}}).observe(b,{childList:true,characterData:true,subtree:true});
  var o=window.openModal;
  window.openModal=function(){var r=o.apply(this,arguments);try{odemeSatirSigdir();setTimeout(odemeSatirSigdir,60);}catch(e){}return r;};
})();
