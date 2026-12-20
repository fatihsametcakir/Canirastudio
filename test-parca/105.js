
/* TEST: Ödemeler kartı hap satırı: sığmayan (iki satıra düşen) satırı tam genişliğe al */
(function(){
  function yerles(){
    document.querySelectorAll('.odeme-card .oc-alt').forEach(function(row){
      if(row.classList.contains('oc-alt-tam'))return;
      var card=row.closest('.odeme-card');if(!card||!row.offsetParent)return;
      var haps=row.querySelectorAll('.bil-hap');if(haps.length<2)return;
      if(haps[0].textContent.indexOf('(')>=0)return;          /* manuel/hediye dökümü: eski düzen */
      var tops={};haps.forEach(function(h){tops[Math.round(h.getBoundingClientRect().top)]=1;});
      if(Object.keys(tops).length<2)return;                    /* zaten tek satır */
      /* önce yerinde küçült: tutarın solundaki boşluğa sığana kadar (en çok %78'e) */
      row.style.setProperty('flex-wrap','nowrap','important');row.style.zoom='';
      var cw=row.clientWidth,sw=row.scrollWidth;
      if(sw<=cw+1)return;
      var z=cw/sw;
      if(z>=0.78){row.style.zoom=String(Math.floor(z*100)/100);if(row.scrollWidth<=row.clientWidth+1)return;}
      row.style.zoom='';row.style.removeProperty('flex-wrap');
      var ust=card.firstElementChild;if(!ust)return;
      row.classList.add('oc-alt-tam');row.style.marginTop='4px';
      ust.parentNode.insertBefore(row,ust.nextSibling);
    });
  }
  function sar(ad,gec){var o=window[ad];if(typeof o!=='function')return;window[ad]=function(){var r=o.apply(this,arguments);try{if(gec)setTimeout(yerles,gec);else yerles();}catch(e){}return r;};}
  sar('renderOdemeler');sar('toggleOdemeSinif',60);
  try{yerles();}catch(e){}
})();
