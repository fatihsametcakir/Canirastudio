"""Ortak öğe geçişi (Fatih'in isteği 13 Aralık; yalnızca görünüm/gezinme, hesap/veri değişmez; teknik adı: shared element transition / View Transitions API / container transform).
Sınıflar listesinde (ya da Ana Sayfa aramasında) bir sınıf kartına basınca kart büyüyüp sınıf detayının başlık kartına dönüşür (380 ms); geri dönünce başlık kartı listedeki yerine küçülür.
`document.startViewTransition` + `view-transition-name:sinif-kart` (kaynak kart ↔ `.sinif-detay-header`). Desteklemeyen tarayıcıda, hareket azaltmada ya da kaynak kart bulunamazsa eski davranış (geçiş yok).
Geçiş sırasında sıralı giriş animasyonu (`.sg-gir`) kapatılır ki hedef kart saydam yakalanmasın."""

CSS = r"""
<style id="ortak-oge-gecisi">
html.vt-akt .sg-gir,html.vt-akt .sg-gir *{animation:none!important;opacity:1!important}
::view-transition-group(sinif-kart){animation-duration:380ms;animation-timing-function:cubic-bezier(.22,.8,.24,1)}
::view-transition-old(sinif-kart),::view-transition-new(sinif-kart){width:100%;height:100%;object-fit:cover;object-position:top left}
::view-transition-old(root),::view-transition-new(root){animation-duration:240ms}
@media(prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}}
</style>
"""

JS = r"""
<script>
/* sınıf kartı <-> sınıf detayı ortak öğe geçişi */
(function(){
  if(typeof document.startViewTransition!=='function')return;
  var AZALT=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var KAYNAK=null,KT=0;
  document.addEventListener('click',function(e){
    KAYNAK=e.target&&e.target.closest?e.target.closest('[onclick*="openSinifDetay("]'):null;
    clearTimeout(KT);KT=setTimeout(function(){KAYNAK=null;},400);
  },true);
  function bitir(adlar){adlar.forEach(function(e){if(e&&e.style)e.style.viewTransitionName='';});document.documentElement.classList.remove('vt-akt');}
  function gec(guncelle,once,sonra){
    var adlar=[];
    try{
      if(once){once.style.viewTransitionName='sinif-kart';adlar.push(once);}
      document.documentElement.classList.add('vt-akt');
      var vt=document.startViewTransition(function(){
        guncelle();
        var h=sonra();if(h){h.style.viewTransitionName='sinif-kart';adlar.push(h);}
      });
      var son=function(){bitir(adlar);};
      vt.finished.then(son,son);
    }catch(e){bitir(adlar);guncelle();}
  }
  var asil=window.openSinifDetay;
  if(typeof asil==='function'){
    window.openSinifDetay=function(id){
      var kaynak=KAYNAK;KAYNAK=null;var ben=this,arg=arguments;
      var masaustu=false;try{masaustu=typeof MASAUSTU==='function'&&MASAUSTU()&&PAGE==='siniflar';}catch(e){}
      if(!kaynak||AZALT||masaustu)return asil.apply(ben,arg);
      gec(function(){asil.apply(ben,arg);},kaynak,function(){return document.querySelector('#sinif-detay-content .sinif-detay-header');});
    };
  }
  var geri=window.goBack;
  if(typeof geri==='function'){
    window.goBack=function(){
      var ben=this,arg=arguments,id=null,baslik=null;
      try{if(!AZALT&&PAGE==='sinif-detay'){id=CUR_SINIF;baslik=document.querySelector('#sinif-detay-content .sinif-detay-header');}}catch(e){}
      if(!id||!baslik)return geri.apply(ben,arg);
      gec(function(){geri.apply(ben,arg);},baslik,function(){
        var k=document.querySelector('[onclick*="openSinifDetay(\''+id+'\')"]');
        if(!k)return null;var r=k.getBoundingClientRect();
        return (r.height>0&&r.bottom>0&&r.top<innerHeight)?k:null;
      });
    };
  }
})();
</script>
"""

def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
