"""Genişletilebilen kartların PREMIUM AÇILIŞI (expand/collapse animation; teknik: accordion height transition + staggered children).
Kart açılınca içerik 'tak' diye değil: kutu yukarıdan aşağı yumuşakça uzar (height 0 -> içerik, ~340 ms) ve içindeki satırlar
tek tek (≈38 ms arayla, hafif yukarıdan kayarak) belirir. Yalnızca görünüm; veri/hesap değişmez.
İki yolu yakalar: (1) display/class ile açılan gövdeler (MutationObserver), (2) tıklamayla baştan çizilen listeler
(innerHTML sarmalayıcısı + eski/yeni DOM karşılaştırması: yalnızca YENİ eklenen bloklar canlanır).
Yalnızca bir 'ok' (chevron) içeren öğeye tıklandıktan sonraki 700 ms içinde çalışır. Hareket azaltmada kapalı.
Kapanış şimdilik anında (açılış canlanır)."""
JS = r"""
<script id="acilir-kart-anim">
(function(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(!Element.prototype.animate)return;
  var CHEV='[class*="chev"],[id*="chev"]',ACN=0,TIK=-1e9,SURE=340,ADIM=38,PENCERE=700;
  function sicak(){return performance.now()-TIK<PENCERE;}
  document.addEventListener('click',function(ev){
    if(!ev.isTrusted)return;
    var t=ev.target&&ev.target.closest?ev.target.closest('[onclick]'):null;
    if(!t)return;
    if(t.matches(CHEV)||t.querySelector(CHEV))TIK=performance.now();
  },true);
  function norm(h){return h.replace(/(class="[^"]*?)\s*\b(open|acik|aktif)\b/g,'$1').replace(/\s+"/g,'"');}
  function pxd(v){return parseFloat(v)||0;}
  /* Açılan kartın başlığı ekranın en üstüne (üst çubuğun hemen altına) gelir: sayfa yumuşakça kayar (scroll into view / scroll-to-top-of-card) */
  var YUK=-1;
  function baslik(el){
    for(var p=el.previousElementSibling;p;p=p.previousElementSibling){if(p.getBoundingClientRect().height>8)return p;}
    return el.parentElement;
  }
  function yukari(el){
    if(YUK===TIK||el.closest('#drawer')||!el.closest('.page'))return;
    var h=baslik(el);if(!h)return;YUK=TIK;
    var tb=document.querySelector('.topbar'),off=(tb?tb.getBoundingClientRect().bottom:60)+8;
    var sc=document.scrollingElement||document.documentElement;
    var y=sc.scrollTop+h.getBoundingClientRect().top-off;
    var mx=Math.max(0,Math.max(sc.scrollHeight,pxd(document.body.style.minHeight))-innerHeight);
    y=Math.max(0,Math.min(y,mx));
    if(Math.abs(y-sc.scrollTop)<4)return;
    try{window.scrollTo({top:y,behavior:'smooth'});}catch(e){window.scrollTo(0,y);}
  }
  function ac(el){
    if(!el||el.__acAnim||!el.isConnected)return;
    if(el.matches&&el.matches(CHEV))return;
    var r=el.getBoundingClientRect(),h=r.height;
    if(h<24||r.width<40)return;
    for(var p=el.parentElement;p;p=p.parentElement){if(p.__acAnim)return;}
    var cs=getComputedStyle(el),pt=pxd(cs.paddingTop),pb=pxd(cs.paddingBottom);
    var hedef=cs.boxSizing==='border-box'?h:h-pt-pb;
    var eski=el.style.overflow;el.style.overflow='hidden';el.__acAnim=true;
    /* sayfa en alttayken kutu 0'dan başlayınca sayfa kısalıp kaydırma yukarı kaçmasın: açılış boyunca sayfa yüksekliği sabit tutulur */
    var sc=document.scrollingElement||document.documentElement,sh=sc.scrollHeight;
    var bm=document.body.style.minHeight;document.body.style.minHeight=sh+'px';ACN++;
    var kf0={height:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:0},kf1={height:hedef+'px',paddingTop:pt+'px',paddingBottom:pb+'px',opacity:1};
    yukari(el);
    var a=el.animate([kf0,kf1],{duration:SURE,easing:'cubic-bezier(.22,.8,.2,1)'});
    var bitti=function(){el.style.overflow=eski;el.__acAnim=false;if(--ACN<=0){ACN=0;document.body.style.minHeight=bm;}};
    a.onfinish=bitti;a.oncancel=bitti;
    var kids=[].slice.call(el.children);
    for(var d=0;d<3&&kids.length===1&&kids[0].children.length;d++)kids=[].slice.call(kids[0].children);
    kids.slice(0,14).forEach(function(k,i){
      try{k.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],{duration:260,delay:50+i*ADIM,easing:'cubic-bezier(.22,.8,.2,1)',fill:'backwards'});}catch(e){}
    });
  }
  /* (1) display / class ile açılanlar */
  new MutationObserver(function(list){
    list.forEach(function(r){
      var t=r.target;if(!t||t.nodeType!==1||!t.closest)return;
      var acc=t.classList.contains('acc-body'); /* hamburger menü bölümleri her zaman canlanır */
      if(!acc&&(!sicak()||!t.closest('.page')))return;
      var eski=r.oldValue||'',acildi=false;
      if(r.attributeName==='style')acildi=/display\s*:\s*none/.test(eski)&&t.style.display!=='none';
      else if(r.attributeName==='class')acildi=!/(^|\s)open(\s|$)/.test(eski)&&t.classList.contains('open');
      if(acildi)ac(t);
    });
  }).observe(document.body,{attributes:true,attributeFilter:['style','class'],attributeOldValue:true,subtree:true});
  /* (2) tıklamayla baştan çizilen listeler: yalnızca yeni eklenen bloklar */
  function sayac(c){var m=new Map();var l=c.querySelectorAll('*');for(var i=0;i<l.length;i++){var k=norm(l[i].outerHTML);m.set(k,(m.get(k)||0)+1);}return m;}
  function yeniler(el,m,out){
    var n=norm(el.outerHTML);
    if(m.get(n)>0)return;
    var kids=el.children;
    if(!kids.length){out.push(el);return;}
    var degisen=false,ayni=false;
    for(var i=0;i<kids.length;i++){if(m.get(norm(kids[i].outerHTML))>0)ayni=true;else degisen=true;}
    if(ayni&&degisen){for(var j=0;j<kids.length;j++)yeniler(kids[j],m,out);}
    else if(ayni){return;}
    else out.push(el);
  }

  /* Sınıflar kartı (sınıf detay ekranı) ve Özel Ders → Öğrenciler/Takvim sekmesi: sayfa girişindeki sıralı gelişle açılır */
  var OZ=-1e9;
  document.addEventListener('click',function(ev){
    if(!ev.isTrusted)return;
    var t=ev.target&&ev.target.closest?ev.target.closest('[onclick*="ozelSekme"]'):null;
    if(t)OZ=performance.now();
  },true);
  function sar2(ad,bul,kosul){
    var o=window[ad];if(typeof o!=='function')return;
    window[ad]=function(){
      var r=o.apply(this,arguments);
      try{if(window.__sgSirali&&(!kosul||kosul())){var el=bul.apply(this,arguments);if(el)requestAnimationFrame(function(){window.__sgSirali(el);});}}catch(e){}
      return r;
    };
  }
  sar2('openSinifDetay',function(){return document.getElementById('pg-sinif-detay');},function(){return !(window.MASAUSTU&&MASAUSTU()&&window.PAGE==='siniflar');});
  sar2('ozelSekme',function(k){return document.getElementById(k==='takvim'?'ozel-takvim-blok':'ozel-list');},function(){return performance.now()-OZ<500;});
  var D=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
  if(!D||!D.set)return;
  Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,enumerable:D.enumerable,get:D.get,set:function(v){
    var c=this,izle=sicak()&&c.closest&&c.closest('.page')&&!c.closest('.modal,.sheet,.sheet-overlay');
    var m=null;
    if(izle){try{if(D.get.call(c).length>200)m=sayac(c);}catch(e){m=null;}}
    D.set.call(c,v);
    if(m){try{
      var out=[],k=c.children;
      for(var i=0;i<k.length;i++)yeniler(k[i],m,out);
      if(out.length&&out.length<=8)requestAnimationFrame(function(){out.forEach(ac);});
    }catch(e){}}
  }});
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
