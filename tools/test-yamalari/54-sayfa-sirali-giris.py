"""Sekme/sayfa açılınca içerik yukarıdan aşağıya SIRAYLA belirir (premium giriş). Yalnızca görünüm, hesap/veri değişmez.
Eski tüm-sayfa kayma+bulanıklık (gec-ileri/gec-geri) ve nth-child kart girişi kapatılır; yerine ekrandaki ilk ~10 blok
70 ms arayla, 460 ms'lik kısa solma+hafif yükselme ile gelir (toplam ≈0,5 sn). Yalnızca sayfa değişiminde (goTo, menuSayfaAc) çalışır;
veri yenilemesi/yeniden çizim animasyonu TEKRARLAMAZ. Animasyon bitince sınıf kalkar (iz bırakmaz). Hareket azaltmada kapalı."""
CSS = r"""
<style id="sg-giris-css">
.page.active.gec-ileri,.page.active.gec-geri{animation:none!important}
.page.active.gec-ileri :is(.sinif-karti,.odeme-sinif-grup,.gg-card,.ozel-og-kart,.stat-card,.pay-alert),.page.active.gec-geri :is(.sinif-karti,.odeme-sinif-grup,.gg-card,.ozel-og-kart,.stat-card,.pay-alert){animation:none!important}
html.sg-ilk .page.active>*{opacity:0!important}
@keyframes sgSil{from{clip-path:inset(0 0 100% 0);opacity:.35;}to{clip-path:inset(0 0 0 0);opacity:1;}}
@keyframes sgGir{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:none;}}
/* özgüllük yüksek tutulur: eski '.page.active.gec-ileri :is(.sinif-karti,.odeme-sinif-grup,…){animation:none!important}' kuralı kartlarda animasyonu 800 ms boyunca eziyor, gec-ileri kalkınca animasyon BAŞTAN başlıyordu ('önce geliyor sonra tekrar geliyor') */
.page.active .sg-gir.sg-gir.sg-gir.sg-gir{animation:sgGir .46s cubic-bezier(.22,1,.36,1) both!important;animation-delay:var(--sgd,0ms)!important}
:is(#portal-screen,#egitmen-screen,#asistan-screen) .sg-gir.sg-gir.sg-gir.sg-gir{animation:sgGir .46s cubic-bezier(.22,1,.36,1) both!important;animation-delay:var(--sgd,0ms)!important}
.sg-bekle{opacity:0!important}
@media(prefers-reduced-motion:reduce){:is(#portal-screen,#egitmen-screen,#asistan-screen) .sg-gir.sg-gir.sg-gir.sg-gir{animation:none!important}}
.page.active .ot-grid.sg-gir.sg-gir.sg-gir.sg-gir{animation:sgSil .5s steps(var(--sgn,14),start) both!important;animation-delay:var(--sgd,0ms)!important}
@keyframes sgFon{from{background:transparent;border-color:transparent;box-shadow:none;}}
@keyframes sgHucre{from{opacity:0;}to{opacity:1;}}
/* takvimin kutusunun fonu/çerçevesi de satırlardan sonra gelir */
.page.active .yatay-kaydirma-alani.sg-fon{animation:sgFon .16s ease both!important;animation-delay:calc(var(--sgd,0ms) + .34s)!important}
/* takvimin arka planı (hücre çizgileri) satırlar geldikten SONRA belirir */
.page.active .ot-grid.sg-gir .ot-hucre{animation:sgHucre .16s ease both!important;animation-delay:calc(var(--sgd,0ms) + .34s)!important}
@media(prefers-reduced-motion:reduce){.page.active .sg-gir.sg-gir.sg-gir.sg-gir{animation:none!important}}
</style>
"""
JS = r"""
<script>
/* Sayfa açılışında sıralı giriş. Sayfa açıldıktan sonra içerik yeniden çizilirse (veri geç gelirse) yeni gelen bloklar aynı
   zaman çizelgesine katılır: zamanı gelmemişse gizli bekler, geçmişse hemen görünür, sürüyorsa kaldığı yerden devam eder (çift giriş yok). */
(function(){
  var ADIM=160,MAXN=24,SURE=460,PENCERE=2600,TOPLAM=1000; /* her sayfa en çok TOPLAM ms'de tamamlanır: adım = min(ADIM(en çok),(TOPLAM-SURE)/(blok-1)) */
  function azalt(){try{return matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){return false;}}
  function gorunur(c){
    if(!c||c.nodeType!==1||c.offsetHeight<2)return false;
    var cs=getComputedStyle(c);if(cs.position==='fixed'||cs.position==='sticky'||cs.display==='none'||cs.display==='contents')return false;
    return true;
  }
  /* Düz kapsayıcı (arka plansız, çerçevesiz, birden çok çocuklu ya da tek çocuklu sarmalayıcı) içine inilir: böylece içerik
     birkaç kez yeniden çizilse de her seferinde aynı ayrıntı düzeyinde (kart kart) bloklanır, tüm sayfa tek blok olmaz. */
  function kapsayici(c){
    if(c.children.length<1)return false;
    var cs=getComputedStyle(c);
    var yok=(cs.backgroundColor==='rgba(0, 0, 0, 0)'||cs.backgroundColor==='transparent')&&cs.backgroundImage==='none'&&parseFloat(cs.borderTopWidth)===0&&parseFloat(cs.borderLeftWidth)===0&&cs.boxShadow==='none';
    if(!yok)return false;
    var gc=[].slice.call(c.children).filter(gorunur);
    var dg=gc.filter(function(x){return /^(BUTTON|SELECT)$/.test(x.tagName);}).length;
    if(gc.length>=3&&dg>=gc.length*0.6)return false; /* düğme/seçici satırı (gün butonları vb.) tek blok */
    return gc.length>=2||(gc.length===1&&c.children.length===1);
  }
  function topla(el,d,out){
    var ch=[].slice.call(el.children).filter(gorunur);
    for(var i=0;i<ch.length;i++){
      var c=ch[i];
      if(c.classList&&c.classList.contains('og-gruplar-kutu')){ /* altın çerçeveli sınıf grupları: önce çerçeve, sonra içindeki gruplar tek tek */
        out.push(c);
        [].slice.call(c.children).filter(gorunur).forEach(function(g){out.push(g);});
        continue;
      }
      if(c.id==='ot-legend'){out.push(c);continue;} /* özel ders gösterge satırı tek blok */
      if(c.classList&&c.classList.contains('yatay-kaydirma-alani')&&c.querySelector('.ot-grid')){ /* özel ders takvimi: yukarıdan aşağıya açılır */
        var og=c.querySelector('.ot-grid');og.style.setProperty('--sgn',Math.max(4,Math.round(og.offsetHeight/40)));out.push(og);continue; /* saat satırı sayısı kadar adım: satır satır */
      }
      if(c.classList&&c.classList.contains('gg-grid')){ /* Raporlar menü kartları: ızgaradaki kartlar tek tek */
        [].slice.call(c.children).filter(gorunur).forEach(function(g){out.push(g);});
        continue;
      }
      if(c.classList&&c.classList.contains('gider-ozet-kart')){ /* Gider Raporu kartları: önce kart, sonra satırları tek tek */
        out.push(c);
        [].slice.call(c.children).filter(gorunur).forEach(function(g){out.push(g);});
        continue;
      }
      if(c.classList&&c.classList.contains('yen-bolum')){ /* Ana Sayfa kartları: önce kart, sonra başlık ve içindeki satırlar tek tek */
        out.push(c);
        [].slice.call(c.children).filter(gorunur).forEach(function(g){
          if(/ozet$/.test(g.id||'')){[].slice.call(g.children).filter(gorunur).forEach(function(r){out.push(r);});}
          else out.push(g);
        });
        continue;
      }
      if(d<3&&kapsayici(c))topla(c,d+1,out);else out.push(c);
    }
  }
  function bloklar(pg){
    var h=innerHeight,out=[];topla(pg,0,out);
    return out.filter(function(c){var r=c.getBoundingClientRect();return r.bottom>0&&r.top<h;}).slice(0,MAXN);
  }
  function uygula(c,gecikme){
    c.__sg=1;
    if(gecikme<=0&&c.__sgYeni)return; /* yeniden çizimde zamanı gelmiş blok: eskisi zaten görünürdü, tekrar solma yok */
    c.classList.remove('sg-gir');c.style.setProperty('--sgd',Math.round(gecikme)+'ms');void c.offsetWidth;c.classList.add('sg-gir');
    var bit=function(){c.classList.remove('sg-gir');c.style.removeProperty('--sgd');c.removeEventListener('animationend',bit);};
    c.addEventListener('animationend',bit);setTimeout(bit,Math.max(300,gecikme+SURE+300));
  }
  function sirali(pg){
    if(!pg||azalt()){document.documentElement.classList.remove('sg-ilk');return;}
    if(pg.__sgObs){try{pg.__sgObs.disconnect();}catch(e){}}
    var t0=performance.now();
    var LST=bloklar(pg);pg.__sgAdim=Math.min(ADIM,(TOPLAM-SURE)/Math.max(1,LST.length-1));
    LST.forEach(function(c,i){uygula(c,i*pg.__sgAdim);});
    LST.forEach(function(c,i){ /* özel ders takvimi: kutunun fonu da ızgarayla birlikte, en sona kalır */
      if(!(c.classList&&c.classList.contains('ot-grid')))return;
      var kt=c.closest('.yatay-kaydirma-alani');if(!kt)return;
      kt.style.setProperty('--sgd',Math.round(i*pg.__sgAdim)+'ms');kt.classList.remove('sg-fon');void kt.offsetWidth;kt.classList.add('sg-fon');
      setTimeout(function(){kt.classList.remove('sg-fon');kt.style.removeProperty('--sgd');},i*pg.__sgAdim+SURE+300);
    });
    document.documentElement.classList.remove('sg-ilk');
    try{
      var obs=new MutationObserver(function(){
        var el=performance.now()-t0;if(el>PENCERE){obs.disconnect();return;}
        var liste=bloklar(pg);liste.forEach(function(c,i){if(!c.__sg){c.__sgYeni=1;uygula(c,i*(pg.__sgAdim||ADIM)-el);}});
      });
      obs.observe(pg,{childList:true,subtree:true});pg.__sgObs=obs;
      setTimeout(function(){try{obs.disconnect();}catch(e){}},PENCERE+100);
    }catch(e){}
  }
  function sar(ad,sayfaBul){
    var o=window[ad];if(typeof o!=='function')return;
    window[ad]=function(){
      if(window.__sgIlkIptal)window.__sgIlkIptal();
      var ic=window.__sgIc>0;window.__sgIc=(window.__sgIc||0)+1;
      var once=PAGE,r;try{r=o.apply(this,arguments);}finally{window.__sgIc--;}
      if(ic)return r; /* iç içe çağrıda yalnızca en dıştaki başlatır */
      var pg=sayfaBul.apply(null,arguments);
      if(pg&&(ad==='menuSayfaAc'||PAGE!==once))sirali(pg); /* eşzamanlı: içerik bir kare bile tam görünüp sonra yeniden başlamaz */
      return r;
    };
  }
  /* Uygulama ilk açıldığında Ana Sayfa da sıralı gelir; yalnızca bir kez. İçerik, açılış ekranı sönüp sayfada içerik oluşana
     kadar gizli tutulur (en geç 5 sn; sekmeye geçilirse hemen kalkar). */
  (function(){
    var h=document.documentElement,yapildi=false,n=0,t;
    function bitir(){yapildi=true;clearInterval(t);h.classList.remove('sg-ilk');}
    h.classList.add('sg-ilk');
    t=setInterval(function(){
      if(yapildi)return;
      if(++n>400||azalt()){bitir();return;}
      var app=document.getElementById('app'),sp=document.getElementById('splash'),lg=document.getElementById('login-screen'),ld=document.getElementById('loading');
      if(!app||getComputedStyle(app).display==='none')return;
      if(ld&&getComputedStyle(ld).display!=='none')return;
      if(lg&&getComputedStyle(lg).display!=='none')return;
      if(sp&&document.body.contains(sp)&&getComputedStyle(sp).display!=='none'&&!sp.classList.contains('out'))return;
      var pg=document.getElementById('pg-'+PAGE);
      if(pg&&!bloklar(pg).length&&n<50)return; /* içerik henüz oluşmadı: en çok 5 sn bekle */
      yapildi=true;clearInterval(t);
      if(pg)sirali(pg);else h.classList.remove('sg-ilk');
    },100);
    window.__sgIlkIptal=bitir;
  })();
  /* Öğrenci portalı, eğitmen paneli ve asistan paneli (sayfa değil, ayrı ekranlar): açılışta ekranın gövdesi, sekme değişince içerik sıralı gelir */
  (function(){
    var EK=[['portal-screen','#portal-icerik'],['egitmen-screen','#eg-icerik'],['asistan-screen','#as-icerik']];
    EK.forEach(function(e){
      var scr=document.getElementById(e[0]);if(!scr)return;
      var gorunurMu=function(){return getComputedStyle(scr).display!=='none';};
      var kontrol=function(){
        var g=gorunurMu();
        if(!g){scr.__sgAcik=false;return;}
        if(scr.__sgAcik)return;
        scr.__sgAcik=true;
        var body=scr.querySelector('.portal-body'),ic=scr.querySelector(e[1]);
        if(!body||!ic||azalt())return;
        ic.classList.add('sg-bekle'); /* içerik gelene kadar gizli; veri geç gelirse (asistan) bekler */
        var n=0,t=setInterval(function(){
          n++;
          if(!gorunurMu()){clearInterval(t);ic.classList.remove('sg-bekle');return;}
          if(bloklar(ic).length||n>40){clearInterval(t);sirali(body);ic.classList.remove('sg-bekle');}
        },100);
      };
      try{new MutationObserver(kontrol).observe(scr,{attributes:true,attributeFilter:['style','class']});}catch(x){}
      kontrol();
    });
    function sekme(ad,scrId,icSel){
      var o=window[ad];if(typeof o!=='function')return;
      window[ad]=function(){
        var r=o.apply(this,arguments);
        var scr=document.getElementById(scrId);
        if(scr&&scr.__sgAcik){var ic=scr.querySelector(icSel);if(ic)sirali(ic);} /* açılış anındaki çağrı atlanır (gözlemci halleder) */
        return r;
      };
    }
    sekme('portalTab','portal-screen','#portal-icerik');
    sekme('egTab','egitmen-screen','#eg-icerik');
  })();
  sar('goTo',function(p){return document.getElementById('pg-'+p);});
  sar('openRaporSayfa',function(id){return document.getElementById('pg-'+id);});
  sar('menuSayfaAc',function(ms){return document.getElementById('pg-'+ms.pg);});
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
