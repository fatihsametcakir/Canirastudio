"""Hamburger menüden ve her yerden açılan pencere/ekranların (overlay + sheet, Veri Kontrolü/Onay Ayarları gibi tam ekran katmanlar,
onay pencereleri) PREMIUM AÇILIŞI (teknik: modal enter animation = backdrop fade + sheet slide/scale-in + staggered content).
Arka plan 200 ms yumuşakça belirir; pencere hafif yukarıdan kayıp/büyüyerek (300 ms) gelir; içindeki ilk ≤12 blok (başlık, sekmeler, liste...)
≈35 ms arayla sıralı belirir. Yalnızca görünüm. Kapanış şimdilik anında. Hareket azaltmada kapalı."""
JS = r"""
<script id="pencere-acilis">
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(!Element.prototype.animate)return;
  var EAS='cubic-bezier(.22,.8,.2,1)';
  function gir(ov,panel){
    if(!ov||!panel||ov.__mg)return;
    ov.__mg=true;setTimeout(function(){ov.__mg=false;},450);
    try{
      ov.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'});
      panel.animate([{opacity:0,transform:'translateY(-18px) scale(.97)'},{opacity:1,transform:'none'}],{duration:300,easing:EAS});
      var kids=[].slice.call(panel.children).filter(function(k){var r=k.getBoundingClientRect();return r.height>2&&r.width>2;});
      kids.slice(0,12).forEach(function(k,i){
        k.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:260,delay:80+i*35,easing:EAS,fill:'backwards'});
      });
    }catch(e){}
  }
  new MutationObserver(function(list){
    list.forEach(function(r){
      if(r.type==='attributes'){
        var t=r.target;
        if(!t.classList||!t.classList.contains('overlay'))return;
        if(/(^|\s)open(\s|$)/.test(r.oldValue||'')||!t.classList.contains('open'))return;
        gir(t,t.querySelector(':scope>.sheet')||t.firstElementChild);
      }else{
        [].forEach.call(r.addedNodes,function(n){
          if(n.nodeType!==1||n.parentNode!==document.body)return;
          var st=n.getAttribute('style')||'';
          if(n.id==='veri-kontrol'||(/position\s*:\s*fixed/.test(st)&&/inset\s*:\s*0/.test(st)))
            requestAnimationFrame(function(){gir(n,n.firstElementChild);});
        });
      }
    });
  }).observe(document.body,{attributes:true,attributeFilter:['class'],attributeOldValue:true,subtree:true,childList:true});
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
