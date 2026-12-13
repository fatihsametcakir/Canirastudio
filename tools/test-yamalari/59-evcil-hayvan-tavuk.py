"""Evcil hayvan Tavuk (Fatih 13 Aralık): alt menünün üstünde yürüyen/oturan/uyuyan kedi. Yalnızca görünüm; hesap/veri değişmez.
Sprite'lar pet/*.webp (kaynak: ChatGPT çizim sayfası, geçici; tools/pet-uret.py). Test'te onaylanınca index.html sonuna işlenir.
- Yalnızca yönetici uygulamasında (#app .bottom-nav görünürken); tıklamayı geçirir (pointer-events:none)
- Hamburger → Tema → 'Evcil hayvan' Açık/Kapalı (localStorage 'tavuk_acik', varsayılan açık)
- Hareket azaltmada yürümez, sadece oturur"""
JS = r"""
<style id="tavuk-css">
#tavuk{position:fixed;left:0;bottom:0;z-index:99;pointer-events:none;display:none;will-change:transform;contain:layout paint}
#tavuk img{display:block;width:100%;height:100%;user-select:none;-webkit-user-drag:none;transform-origin:50% 100%}
#tv-blok .yz-seg{grid-template-columns:repeat(2,1fr)}
#tv-blok .yz-seg button{font-size:14px}
</style>
<script id="tavuk-js">
(function(){
  if(window.__tavuk)return;window.__tavuk=1;
  var BASE='pet/',K=.58,KEY='tavuk_acik';
  /* [genişlik, yükseklik (saklanan px), doğal bakış yönü: 1 sağ, -1 sol, 0 önden] */
  var S={sit:[118,144,0],walk:[165,104,1],sleep:[123,79,1],loaf:[128,75,1],stretch:[101,120,-1]};
  var WALK=['walk0','walk1','walk2','walk3'];
  var L=function(tr,en,ru){return (typeof LANG!=='undefined'&&LANG==='en')?en:(LANG==='ru'?ru:tr);};
  function acikMi(){try{return localStorage.getItem(KEY)!=='0';}catch(e){return true;}}
  var reduced=false;try{reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
  var el=document.createElement('div');el.id='tavuk';el.setAttribute('aria-hidden','true');
  var im=document.createElement('img');im.alt='';im.draggable=false;el.appendChild(im);document.body.appendChild(el);
  ['sit'].concat(WALK,['sleep','loaf','stretch']).forEach(function(f){var i=new Image();i.src=BASE+f+'.webp';});

  var st='sit',t0=0,dur=4000,cx=90,dir=1,fr=0,ft=0,SPEED=55,FRAME=160,last=0,navR=null,curSrc='',navT=0;
  function rnd(a,b){return a+Math.random()*(b-a);}
  function bounds(){var w=S[st==='walk'?'walk':st][0]*K/2;var l=(navR?navR.left:0)+10+w,r=(navR?navR.right:innerWidth)-10-w;if(r<l)r=l;return [l,r];}
  function giris(s,now){
    st=s;t0=now;
    if(s==='sit')dur=rnd(3500,7500);
    else if(s==='walk'){dur=rnd(4500,9000);var b=bounds();var mid=(b[0]+b[1])/2;dir=(Math.random()<.75?(cx<mid?1:-1):(Math.random()<.5?1:-1));fr=0;ft=0;}
    else if(s==='sleep')dur=rnd(14000,26000);
    else if(s==='loaf')dur=rnd(7000,13000);
    else dur=3200;
    if(reduced)dur=1e9;
    var o=S[s==='walk'?'walk':s];el.style.width=(o[0]*K)+'px';el.style.height=(o[1]*K)+'px';
  }
  function sonraki(){
    var r=Math.random();
    if(reduced)return 'sit';
    if(st==='sit')return r<.55?'walk':r<.7?'loaf':r<.85?'stretch':'sleep';
    if(st==='loaf')return r<.5?'sleep':'sit';
    if(st==='sleep')return 'stretch';
    if(st==='stretch')return 'sit';
    return r<.8?'sit':'loaf';
  }
  function navBul(){
    var n=document.querySelector('#app .bottom-nav');
    if(!n||!n.getClientRects().length)return null;
    var r=n.getBoundingClientRect();if(r.width<50||r.height<30)return null;return r;
  }
  function gorunum(){
    var ok=acikMi();var r=ok?navBul():null;navR=r;
    if(!r){el.style.display='none';return false;}
    if(el.style.display!=='block')el.style.display='block';
    var b=document.documentElement.clientHeight-r.top-3;
    if(b!==navT){navT=b;el.style.bottom=b+'px';}
    return true;
  }
  function kare(now){
    requestAnimationFrame(kare);
    var dt=Math.min(100,now-(last||now));last=now;
    if(!gorunum())return;
    if(!t0)giris('sit',now);
    if(now-t0>dur)giris(sonraki(),now);
    var o=S[st==='walk'?'walk':st],src,b=bounds();
    if(st==='walk'){
      ft+=dt;if(ft>=FRAME){ft-=FRAME;fr=(fr+1)%4;}
      cx+=dir*SPEED*dt/1000;
      if(cx>=b[1]){cx=b[1];dir=-1;}else if(cx<=b[0]){cx=b[0];dir=1;}
      src=WALK[fr];
    }else src=st;
    if(cx<b[0])cx=b[0];if(cx>b[1])cx=b[1];
    var w=o[0]*K,flip=o[2]===0?1:dir*o[2];
    el.style.transform='translate3d('+Math.round(cx-w/2)+'px,0,0)';
    im.style.transform=flip<0?'scaleX(-1)':'none';
    if(src!==curSrc){curSrc=src;im.src=BASE+src+'.webp';}
  }
  requestAnimationFrame(kare);

  /* Hamburger → Tema: Evcil hayvan Açık/Kapalı */
  function toggleKur(){
    var g=document.getElementById('acc-tema');if(!g)return;
    var eski=document.getElementById('tv-blok');if(eski)eski.remove();
    var d=document.createElement('div');d.className='yz-blok';d.id='tv-blok';
    d.innerHTML='<div class="yz-et">'+L('Evcil hayvan (Tavuk)','Pet (Tavuk)','Питомец (Тавук)')+'</div><div class="yz-seg">'
      +'<button type="button" data-v="1">'+L('Açık','On','Вкл')+'</button><button type="button" data-v="0">'+L('Kapalı','Off','Выкл')+'</button></div>';
    var yz=document.getElementById('yz-blok');
    if(yz&&yz.nextSibling)g.insertBefore(d,yz.nextSibling);else g.appendChild(d);
    function isle(){var a=acikMi()?'1':'0';[].forEach.call(d.querySelectorAll('button'),function(b){b.classList.toggle('aktif',b.getAttribute('data-v')===a);});}
    d.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;try{localStorage.setItem(KEY,b.getAttribute('data-v'));}catch(x){}isle();});
    isle();
  }
  toggleKur();setTimeout(toggleKur,1200);
  var _al=window.applyLang;
  if(typeof _al==='function')window.applyLang=function(){var r=_al.apply(this,arguments);try{toggleKur();}catch(e){}return r;};
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
