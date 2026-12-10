"""Bütün butonlara BASMA EFEKTİ (press feedback / pressed state; teknik: scale-down micro-interaction + spring release).
Dokunulunca buton küçülüp hafif kararır (90 ms), bırakılınca yaylanarak (spring easing) eski boyuna döner (220 ms).
Yalnızca görünüm. WAAPI (element.animate) ile 'scale' özelliği kullanılır: butonun kendi transform/transition kurallarıyla çakışmaz.
Hariç tutulanlar (kendi dokunma davranışı var): alt menüler, kayan kapsüllü sekme/segment satırları, tema anahtarı.
Hareket azaltmada kapalı. Eski zayıf '.btn:active{transform:scale(.96);opacity:.8}' kuralı kapatılır (çift efekt olmasın)."""
JS = r"""
<style id="basma-efekti-css">
.btn:active,.gider-ay-nav .btn:active{transform:none!important;opacity:1!important}
</style>
<script id="basma-efekti">
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(!Element.prototype.animate)return;
  var SEL='button,.btn,[role="button"],input[type="button"],input[type="submit"],.drawer-btn,.ph-daire,.ph-dil,.chev-btn,.tab-btn';
  var DISI='.bottom-nav,.og-seg,#yk-ust-tab,.grp-seg,.sg-r2,.hafta-gunler,.takvim-mod-row,.tsw,.nv-kaps';
  var aktif=null,guv=null;
  function hedef(t){
    var e=t&&t.closest?t.closest(SEL):null;
    if(!e||e.disabled||e.getAttribute('aria-disabled')==='true')return null;
    if(e.closest(DISI))return null;
    var d=getComputedStyle(e).display;if(d==='inline'||d==='contents'||d==='none')return null;
    return e;
  }
  function bas(e){
    if(aktif)birak(true);
    var r=e.getBoundingClientRect();
    var k=r.height>90?.972:r.width>220?.955:r.width>120?.93:.90; /* büyük kutu az, küçük düğme çok küçülür */
    var a=e.animate([{scale:'1'},{scale:String(k)}],{duration:110,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'});
    var f=e.animate([{filter:'brightness(1)'},{filter:'brightness(.78)'}],{duration:110,easing:'ease-out',fill:'forwards'});
    aktif={e:e,a:a,f:f,k:k,t:performance.now()};
    clearTimeout(guv);guv=setTimeout(function(){birak(true);},6000);
  }
  function birak(hemen){
    if(!aktif)return;var x=aktif;aktif=null;clearTimeout(guv);
    var bekle=hemen?0:Math.max(0,130-(performance.now()-x.t)); /* hızlı dokunuşta da efekt görünsün */
    var calis=function(){
      try{
        x.e.animate([{scale:String(x.k)},{scale:'1'}],{duration:340,easing:'cubic-bezier(.3,1.8,.5,1)'});
        x.e.animate([{filter:'brightness(.78)'},{filter:'brightness(1)'}],{duration:260,easing:'ease-out'});
      }catch(e){}
      x.a.cancel();x.f.cancel();
    };
    if(bekle)setTimeout(calis,bekle);else calis();
  }
  document.addEventListener('pointerdown',function(ev){
    if(ev.pointerType==='mouse'&&ev.button!==0)return;
    var e=hedef(ev.target);if(e)bas(e);
  },true);
  ['pointerup','pointercancel','dragstart','contextmenu'].forEach(function(n){document.addEventListener(n,function(){birak(false);},true);});
  document.addEventListener('pointerleave',function(ev){if(aktif&&ev.target===aktif.e)birak(false);},true);
  window.addEventListener('blur',function(){birak(true);});
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
