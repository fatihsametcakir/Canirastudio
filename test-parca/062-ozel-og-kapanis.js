
/* Özel Dersler → Öğrenciler: kart kapanırken yumuşak daralma (kart baştan çizildiği için ayrı ele alınır) */
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(!Element.prototype.animate||typeof window.toggleOzelOgAcik!=='function')return;
  var asil=window.toggleOzelOgAcik;
  function kartBul(id){
    var h=document.querySelector('#ozel-list .ozel-og-header[onclick*="'+id+'"]');
    return h?h.closest('.ozel-og-kart'):null;
  }
  window.toggleOzelOgAcik=function(id){
    var kapaniyor=false,liste=document.getElementById('ozel-list'),k0=null,h0=0;
    try{
      kapaniyor=typeof OZEL_OG_ACIK!=='undefined'&&OZEL_OG_ACIK.has(id);
      if(kapaniyor){k0=kartBul(id);if(k0)h0=k0.getBoundingClientRect().height;}
    }catch(e){}
    if(kapaniyor&&liste)liste.__kg2=true; /* genel liste süzülmesi devre dışı; kartın kendi daralması var */
    var r=asil.apply(this,arguments);
    if(kapaniyor&&liste){
      try{
        var k1=kartBul(id);
        if(k1&&h0>0){
          var h1=k1.getBoundingClientRect().height;
          if(h0-h1>=16){
            var ov=k1.style.overflow;k1.style.overflow='hidden';
            var a=k1.animate([{height:h0+'px'},{height:h1+'px'}],{duration:280,easing:'cubic-bezier(.4,0,.2,1)'});
            var bit=function(){k1.style.overflow=ov;};
            a.onfinish=a.oncancel=bit;setTimeout(bit,600);
          }
        }
      }catch(e){}
      setTimeout(function(){liste.__kg2=false;},400);
    }
    return r;
  };
})();
