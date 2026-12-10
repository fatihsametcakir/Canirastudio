"""Sekme/sayfa açılınca içerik yukarıdan aşağıya SIRAYLA belirir (premium giriş). Yalnızca görünüm, hesap/veri değişmez.
Eski tüm-sayfa kayma+bulanıklık (gec-ileri/gec-geri) ve nth-child kart girişi kapatılır; yerine ekrandaki ilk ~10 blok
48 ms arayla, 380 ms'lik kısa solma+hafif yükselme ile gelir (toplam ≈0,5 sn). Yalnızca sayfa değişiminde (goTo, menuSayfaAc) çalışır;
veri yenilemesi/yeniden çizim animasyonu TEKRARLAMAZ. Animasyon bitince sınıf kalkar (iz bırakmaz). Hareket azaltmada kapalı."""
CSS = r"""
<style id="sg-giris-css">
.page.active.gec-ileri,.page.active.gec-geri{animation:none!important}
.page.active.gec-ileri :is(.sinif-karti,.odeme-sinif-grup,.gg-card,.ozel-og-kart,.stat-card,.pay-alert),.page.active.gec-geri :is(.sinif-karti,.odeme-sinif-grup,.gg-card,.ozel-og-kart,.stat-card,.pay-alert){animation:none!important}
@keyframes sgGir{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:none;}}
.page.active .sg-gir{animation:sgGir .38s cubic-bezier(.22,1,.36,1) both!important;animation-delay:var(--sgd,0ms)!important}
@media(prefers-reduced-motion:reduce){.page.active .sg-gir{animation:none!important}}
</style>
"""
JS = r"""
<script>
/* Sayfa açılışında sıralı giriş (yalnızca sayfa değişiminde) */
(function(){
  var ADIM=48,MAXN=10;
  function azalt(){try{return matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){return false;}}
  function gorunur(c){
    if(!c||c.nodeType!==1||c.offsetHeight<2)return false;
    var cs=getComputedStyle(c);if(cs.position==='fixed'||cs.position==='sticky'||cs.display==='none'||cs.display==='contents')return false;
    return true;
  }
  function topla(el,d,out){
    var ch=[].slice.call(el.children).filter(gorunur);
    for(var i=0;i<ch.length;i++){
      var c=ch[i];
      if(d<2&&c.children.length>=4&&c.getBoundingClientRect().height>innerHeight*.6)topla(c,d+1,out);else out.push(c);
    }
  }
  function sirali(pg){
    if(!pg||azalt())return;
    var h=innerHeight,out=[];topla(pg,0,out);
    out=out.filter(function(c){var r=c.getBoundingClientRect();return r.bottom>0&&r.top<h;}).slice(0,MAXN);
    out.forEach(function(c,i){
      c.classList.remove('sg-gir');c.style.setProperty('--sgd',(i*ADIM)+'ms');void c.offsetWidth;c.classList.add('sg-gir');
      var bit=function(){c.classList.remove('sg-gir');c.style.removeProperty('--sgd');c.removeEventListener('animationend',bit);};
      c.addEventListener('animationend',bit);setTimeout(bit,1100);
    });
  }
  function sar(ad,sayfaBul){
    var o=window[ad];if(typeof o!=='function')return;
    window[ad]=function(){
      var once=PAGE,r=o.apply(this,arguments);
      var pg=sayfaBul.apply(null,arguments);
      if(pg&&(ad==='menuSayfaAc'||PAGE!==once))requestAnimationFrame(function(){sirali(pg);});
      return r;
    };
  }
  /* Uygulama ilk açıldığında (açılış ekranı sönünce) Ana Sayfa da sıralı gelir; yalnızca bir kez */
  (function(){
    var yapildi=false,n=0,t=setInterval(function(){
      if(yapildi||++n>400){clearInterval(t);return;}
      var app=document.getElementById('app'),sp=document.getElementById('splash'),lg=document.getElementById('login-screen'),ld=document.getElementById('loading');
      if(!app||app.style.display==='none'||getComputedStyle(app).display==='none')return;
      if(ld&&getComputedStyle(ld).display!=='none')return;
      if(lg&&getComputedStyle(lg).display!=='none')return;
      if(sp&&document.body.contains(sp)&&getComputedStyle(sp).display!=='none'&&!sp.classList.contains('out'))return;
      yapildi=true;clearInterval(t);
      setTimeout(function(){var pg=document.getElementById('pg-'+PAGE);if(pg)sirali(pg);},sp&&sp.classList.contains('out')?450:60);
    },100);
  })();
  sar('goTo',function(p){return document.getElementById('pg-'+p);});
  sar('menuSayfaAc',function(ms){return document.getElementById('pg-'+ms.pg);});
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
