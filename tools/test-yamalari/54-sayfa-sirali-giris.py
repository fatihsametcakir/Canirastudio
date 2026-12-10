"""Sekme/sayfa açılınca içerik yukarıdan aşağıya SIRAYLA belirir (premium giriş). Yalnızca görünüm, hesap/veri değişmez.
Eski tüm-sayfa kayma+bulanıklık (gec-ileri/gec-geri) ve nth-child kart girişi kapatılır; yerine ekrandaki ilk ~10 blok
70 ms arayla, 460 ms'lik kısa solma+hafif yükselme ile gelir (toplam ≈0,5 sn). Yalnızca sayfa değişiminde (goTo, menuSayfaAc) çalışır;
veri yenilemesi/yeniden çizim animasyonu TEKRARLAMAZ. Animasyon bitince sınıf kalkar (iz bırakmaz). Hareket azaltmada kapalı."""
CSS = r"""
<style id="sg-giris-css">
.page.active.gec-ileri,.page.active.gec-geri{animation:none!important}
.page.active.gec-ileri :is(.sinif-karti,.odeme-sinif-grup,.gg-card,.ozel-og-kart,.stat-card,.pay-alert),.page.active.gec-geri :is(.sinif-karti,.odeme-sinif-grup,.gg-card,.ozel-og-kart,.stat-card,.pay-alert){animation:none!important}
html.sg-ilk .page.active>*{opacity:0!important}
@keyframes sgGir{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:none;}}
.page.active .sg-gir{animation:sgGir .46s cubic-bezier(.22,1,.36,1) both!important;animation-delay:var(--sgd,0ms)!important}
@media(prefers-reduced-motion:reduce){.page.active .sg-gir{animation:none!important}}
</style>
"""
JS = r"""
<script>
/* Sayfa açılışında sıralı giriş (yalnızca sayfa değişiminde) */
(function(){
  var ADIM=70,MAXN=10;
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
    var h=innerHeight,out=[];topla(pg,0,out);document.documentElement.classList.remove('sg-ilk');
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
      if(window.__sgIlkIptal)window.__sgIlkIptal();var once=PAGE,r=o.apply(this,arguments);
      var pg=sayfaBul.apply(null,arguments);
      if(pg&&(ad==='menuSayfaAc'||PAGE!==once))requestAnimationFrame(function(){sirali(pg);});
      return r;
    };
  }
  /* Uygulama ilk açıldığında (açılış ekranı sönünce, veri oturunca) Ana Sayfa sıralı gelir; yalnızca bir kez.
     Veri yüklenirken ekran birkaç kez yeniden çizildiği için içerik o sürede gizli tutulur ('çift yüklenme' görünmesin);
     ekran 450 ms sakinleşince (en geç 4,5 sn sonra) sıralı giriş başlar. Güvenlik: 40 sn sonra gizleme her halükarda kalkar. */
  (function(){
    var h=document.documentElement,yapildi=false,n=0,gorundu=0,son=Date.now(),obs=null;
    function bitir(){yapildi=true;clearInterval(t);if(obs)obs.disconnect();h.classList.remove('sg-ilk');}
    h.classList.add('sg-ilk');
    try{obs=new MutationObserver(function(){son=Date.now();});obs.observe(document.getElementById('app')||document.body,{childList:true,subtree:true});}catch(e){}
    var t=setInterval(function(){
      if(yapildi)return;
      if(++n>400||azalt()){bitir();return;}
      var app=document.getElementById('app'),sp=document.getElementById('splash'),lg=document.getElementById('login-screen'),ld=document.getElementById('loading');
      if(!app||getComputedStyle(app).display==='none')return;
      if(ld&&getComputedStyle(ld).display!=='none')return;
      if(lg&&getComputedStyle(lg).display!=='none')return;
      if(sp&&document.body.contains(sp)&&getComputedStyle(sp).display!=='none'&&!sp.classList.contains('out'))return;
      if(!gorundu)gorundu=Date.now();
      if(Date.now()-son<450&&Date.now()-gorundu<4500)return;
      var pg=document.getElementById('pg-'+PAGE);bitir();
      if(pg)sirali(pg);
    },100);
    window.__sgIlkIptal=bitir; /* başka sekmeye geçilirse gizleme kalkar */
  })();
  sar('goTo',function(p){return document.getElementById('pg-'+p);});
  sar('menuSayfaAc',function(ms){return document.getElementById('pg-'+ms.pg);});
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
