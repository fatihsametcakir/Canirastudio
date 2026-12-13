"""Alt menü kaydırınca iner (Fatih 13 Aralık; teknik adı: hide-on-scroll / auto-hiding bottom navigation bar): sayfa aşağı kaydırılırken
alt menü aşağı iner, yalnızca üst kenarı (≈14px, altın çerçeve çizgisi) ekranda kalır (tamamen yok olmadığı anlaşılsın);
yukarı kaydırınca (ya da sayfa başında, sekme değişince) geri çıkar. Üç alt menü (yönetici, öğrenci portalı, eğitmen).
Yalnızca görünüm; `translate` özelliği kullanılır (menünün kendi `transform`'una dokunmaz). Hareket azaltmada geçiş yok."""
KOD = """<style id="nav-iner-css">
.bottom-nav{translate:0 var(--nv-ty,0px);transition:translate .3s cubic-bezier(.2,.7,.2,1)}
.bottom-nav.nv-gizli{pointer-events:none}
@media(prefers-reduced-motion:reduce){.bottom-nav{transition:none}}
</style>
<script id="nav-iner-js">
(function(){try{
  var son=new WeakMap(),gizli=false,PEEK=14,ESIK=8;
  function navlar(){return Array.prototype.slice.call(document.querySelectorAll('.bottom-nav')).filter(function(n){return n.offsetParent!==null||getComputedStyle(n).position==='fixed'&&n.getClientRects().length});}
  function ayarla(g){
    if(g===gizli)return;gizli=g;
    navlar().forEach(function(n){
      if(g){
        var r=n.getBoundingClientRect(),bos=parseFloat(getComputedStyle(n).getPropertyValue('--nv-ty'))||0;
        var dinlenme=r.top-bos;n.style.setProperty('--nv-ty',Math.max(0,Math.round((innerHeight-PEEK)-dinlenme))+'px');n.classList.add('nv-gizli');
      }else{n.style.setProperty('--nv-ty','0px');n.classList.remove('nv-gizli');}
    });
  }
  function sayfaKaydirici(t){
    if(t===document||t===document.documentElement||t===document.body)return true;
    if(!t||!t.closest)return false;
    if(t.closest('.overlay,.sheet,#veri-kontrol,#drawer,.cb-panel'))return false;
    return t.clientHeight>=innerHeight*.5;
  }
  function y(t){return(t===document||t===document.documentElement||t===document.body)?(window.scrollY||document.documentElement.scrollTop||0):t.scrollTop;}
  function dip(t){return(t===document||t===document.documentElement||t===document.body)?(document.documentElement.scrollHeight-innerHeight-y(t)):(t.scrollHeight-t.clientHeight-t.scrollTop);}
  // Yalnızca KULLANICI kaydırması sayılır (parmak sürükleme/tekerlek/ok tuşu + ardından gelen ataletli kayma);
  // kart açılınca sayfanın kendiliğinden kayması ya da içerik boyu değişince konumun düzeltilmesi menüyü oynatmaz
  var izinSon=0,parmak=false,hareketli=false;
  document.addEventListener('touchstart',function(){parmak=true;hareketli=false;},{passive:true,capture:true});
  document.addEventListener('touchmove',function(){hareketli=true;izinSon=Date.now()+1200;},{passive:true,capture:true});
  document.addEventListener('touchend',function(){parmak=false;if(hareketli)izinSon=Date.now()+1200;},{passive:true,capture:true});
  document.addEventListener('touchcancel',function(){parmak=false;},{passive:true,capture:true});
  document.addEventListener('wheel',function(){izinSon=Date.now()+600;},{passive:true,capture:true});
  document.addEventListener('keydown',function(e){if(/^(PageDown|PageUp|ArrowDown|ArrowUp|Home|End| )$/.test(e.key))izinSon=Date.now()+600;},true);
  document.addEventListener('scroll',function(e){
    var t=e.target;if(!sayfaKaydirici(t))return;
    var key=(t===document?document.documentElement:t),yy=y(t),onceki=son.has(key)?son.get(key):0;son.set(key,yy);
    if(!(parmak&&hareketli)&&Date.now()>izinSon)return;
    var d=yy-onceki;
    if(yy<=40){ayarla(false);return;}
    if(d>ESIK)ayarla(true);else if(d<-ESIK)ayarla(false);
  },true);
  // sekme/sayfa değişince menü geri gelir
  ['goTo','showPage'].forEach(function(f){var o=window[f];if(typeof o!=='function')return;window[f]=function(){ayarla(false);return o.apply(this,arguments);};});
}catch(e){}})();
</script>
"""
def uygula(s):
    assert s.count('</body>') >= 1
    i = s.rindex('</body>')
    return s[:i] + KOD + s[i:]
