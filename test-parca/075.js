
/* bilgi haplari: yazı sığmazsa satırın puntosu birlikte küçülür (en çok %72'ye kadar), hap içinde "…" kalmaz */
(function(){
  var obs,zt=0;
  function kesik(row){var h=row.querySelectorAll('.bil-hap');for(var i=0;i<h.length;i++){if(h[i].scrollWidth>h[i].clientWidth+1)return true;}return false;}
  function sigdir(row){
    if(!row.offsetParent)return;
    if(row.__fs===undefined)row.__fs=parseFloat(getComputedStyle(row).fontSize)||11;
    var fs=row.__fs,alt=Math.max(8,fs*.72);
    row.style.setProperty('font-size',fs+'px','important');
    while(fs>alt&&kesik(row)){fs-=.5;row.style.setProperty('font-size',fs+'px','important');}
  }
  function hepsi(){
    try{document.querySelectorAll('.bil-satir,.bil-sutun').forEach(sigdir);}catch(e){}
    try{document.querySelectorAll('.sinif-detay-adi').forEach(function(el){
      if(!el.offsetParent)return;
      if(el.__fs===undefined)el.__fs=parseFloat(getComputedStyle(el).fontSize)||27;
      var fs=el.__fs,alt=fs*.6;el.style.fontSize=fs+'px';
      while(fs>alt&&el.scrollWidth>el.clientWidth+1){fs-=.5;el.style.fontSize=fs+'px';}
    });}catch(e){}
    if(obs)obs.takeRecords();
  }
  function zamanla(){if(zt)return;zt=setTimeout(function(){zt=0;hepsi();},150);}
  obs=new MutationObserver(function(ms){
    /* yeni eklenen bilgi satırları boyanmadan önce sığdırılır (titreme olmasın) */
    for(var i=0;i<ms.length;i++){var a=ms[i].addedNodes;if(!a)continue;for(var j=0;j<a.length;j++){var n=a[j];if(!n||n.nodeType!==1)continue;
      try{if(n.matches('.bil-satir,.bil-sutun'))sigdir(n);var r=n.querySelectorAll('.bil-satir,.bil-sutun');for(var q=0;q<r.length;q++)sigdir(r[q]);}catch(e){}}}
    zamanla();
  });
  obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style','class']});
  window.addEventListener('resize',zamanla);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(zamanla);
  window.addEventListener('load',function(){setTimeout(zamanla,500);});
})();
