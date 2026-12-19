"""Üst çubuk (header) sayfa aşağı kaydırılınca yavaşça solar, en üste yaklaşınca geri gelir
(Fatih 19 Aralık 16:40; yalnızca görünüm; teknik adı: scroll-linked fade / hide-on-scroll header).
Kayıtlı konuma bağlı (parmağı izler): 24 px'e kadar tam görünür, 140 px'te tamamen gider; yukarı çıkarken
yalnızca en üste yaklaşınca (≈140 px altı) geri belirir. Solarken hafifçe yukarı kayar (translate), tıklanamaz olur.
Kapsam: yönetici üst çubuğu (.topbar, sayfa kaydırması) + öğrenci portalı / eğitmen paneli başlığı (.portal-header,
kendi kaydırma kutusu). Hareket azaltmada da yalnızca opaklık değişir."""
JS = r"""
<script id="ust-cubuk-solar">
(function(){
  var E0=24,E1=140,raf=0,bekle=[];
  function oran(y){return Math.max(0,Math.min(1,1-(y-E0)/(E1-E0)));}
  function uygula(el,y){
    if(!el)return;var v=oran(y);
    if(v>=0.999){el.style.opacity='';el.style.translate='';el.style.pointerEvents='';return;}
    el.style.opacity=v.toFixed(3);
    el.style.translate='0 '+(-10*(1-v)).toFixed(1)+'px';
    el.style.pointerEvents=v<0.2?'none':'';
  }
  function yenile(){
    raf=0;
    var y=window.pageYOffset||document.documentElement.scrollTop||0;
    uygula(document.querySelector('.topbar'),y);
    ['portal-screen','egitmen-screen'].forEach(function(id){
      var sc=document.getElementById(id);if(!sc)return;
      uygula(sc.querySelector('.portal-header'),sc.scrollTop||0);
    });
  }
  function iste(){if(!raf)raf=requestAnimationFrame(yenile);}
  // Kaydırma olayı kabarcıklanmaz: kaydırılan kutular (portal/eğitmen) için yakalama aşamasında dinle
  document.addEventListener('scroll',iste,{capture:true,passive:true});
  window.addEventListener('resize',iste,{passive:true});
  // Sayfa/sekme/ekran değişimlerinde konum sıfırlanabilir; yeniden hesapla
  try{var mo=new MutationObserver(iste);
    document.querySelectorAll('.page').forEach(function(pg){mo.observe(pg,{attributes:true,attributeFilter:['class']});});
    ['portal-screen','egitmen-screen'].forEach(function(id){var e=document.getElementById(id);if(e)mo.observe(e,{attributes:true,attributeFilter:['style','class']});});
  }catch(e){}
  yenile();setTimeout(yenile,600);
})();
</script>
"""
def uygula(s):
    assert 'id="ust-cubuk-solar"' not in s
    assert 'class="topbar"' in s and '.portal-header{' in s
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
