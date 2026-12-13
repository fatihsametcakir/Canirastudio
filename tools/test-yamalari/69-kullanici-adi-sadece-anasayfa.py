"""Üst çubuktaki kullanıcı adı (`#topbarSub`) yalnızca Ana Sayfa'da ve en üstteyken, stüdyo adıyla birlikte görünür.
Aşağı kaydırınca 40px içinde solar ve yüksekliği sıfıra iner (başlık dikeyde yumuşakça yeniden ortalanır); diğer sekmelerde hiç görünmez.
Yalnızca görünüm (scroll-linked fade + collapse); hesap/veri değişmez."""
JS = r"""
<style id="ka-stil">
:root:root #topbarSub{overflow:hidden!important;max-height:0;margin-top:0!important;opacity:0}
:root:root #topbarSub.ka-gec{transition:max-height .22s ease,margin-top .22s ease,opacity .22s ease}
html.ka-ust #topbarSub{pointer-events:none}
</style>
<script id="ka-js">
(function(){
  var raf=0,H=16,son='';
  function guncelle(){
    raf=0;var e=document.getElementById('topbarSub');if(!e)return;
    var ana=document.getElementById('pg-anasayfa');
    var aktif=!!(ana&&ana.classList.contains('active'));
    var y=window.pageYOffset||document.documentElement.scrollTop||0;
    var f=aktif?Math.max(0,Math.min(1,1-y/40)):0;
    e.style.maxHeight=(H*f).toFixed(1)+'px';
    e.style.marginTop=(2*f).toFixed(1)+'px';
    e.style.opacity=String(f);
  }
  function iste(){if(!raf)raf=requestAnimationFrame(guncelle);}
  function gecis(){var e=document.getElementById('topbarSub');if(!e)return;e.classList.add('ka-gec');setTimeout(function(){e.classList.remove('ka-gec');},300);}
  window.addEventListener('scroll',iste,{passive:true});
  window.addEventListener('resize',iste,{passive:true});
  var sp=window.showPage;
  if(typeof sp==='function')window.showPage=function(){var r=sp.apply(this,arguments);gecis();guncelle();iste();return r;};
  // Sayfa değişimini sınıf değişiminden yakala (goTo/showPage hangi yoldan çağrılırsa çağrılsın)
  try{var mo=new MutationObserver(function(){gecis();guncelle();iste();});document.querySelectorAll('.page').forEach(function(pg){mo.observe(pg,{attributes:true,attributeFilter:['class']});});}catch(e){}
  guncelle();setTimeout(guncelle,600);setTimeout(guncelle,2000);
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
