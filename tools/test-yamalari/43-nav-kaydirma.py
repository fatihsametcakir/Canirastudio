"""Alt menü (yönetici): seçili sekme kapsülü SÜRÜKLENEBİLİR (tema anahtarındaki gibi).
Kapsül parmağı izler, altından geçtiği simge öne çıkar, renk komşu sekmenin rengine karışır; bırakınca en yakın sekmeye
oturur (hızlı fırlatma yönü sayılır) ve sayfa o anda değişir. Dokunarak geçişte kapsül kayarak gider.
Yalnızca görünüm; sayfa geçişi mevcut goTo/click akışıyla. Sayfa geneli yatay kaydırma (touchend) çubuğun üstünde devre dışı."""

CSS = """<style id="nav-kaydirma-css">
.bottom-nav.nv-var{touch-action:none;-webkit-user-select:none;user-select:none}
.bottom-nav.nv-var .nav-item{z-index:1}
.nv-kaps{position:absolute;left:0;top:0;border-radius:16px;pointer-events:none;z-index:0;will-change:transform;opacity:0;box-sizing:border-box}
:root:root:root .bottom-nav.nv-var .nav-item.active .nav-icon-wrap{background:transparent!important;box-shadow:none!important}
:root:root:root .bottom-nav.nv-drag .nav-item:not(.nv-on) .nav-icon-wrap{color:var(--text2)!important}
:root:root:root .bottom-nav.nv-drag .nav-item:not(.nv-on) .nav-label{color:var(--text3)!important;font-weight:600!important}
:root:root:root .bottom-nav.nv-drag .nav-item.nv-on .nav-icon-wrap{color:var(--item-color,var(--accent))!important}
:root:root:root .bottom-nav.nv-drag .nav-item.nv-on .nav-label{color:var(--item-color,var(--accent))!important;font-weight:800!important}
:root[data-acik="1"]:root:root .bottom-nav.nv-drag .nav-item.nv-on .nav-icon-wrap,:root[data-acik="1"]:root:root .bottom-nav.nv-drag .nav-item.nv-on .nav-label{color:color-mix(in srgb,var(--item-color,var(--accent)) 78%,#000)!important}
.bottom-nav.nv-var .nav-item .nav-icon-wrap svg{transition:transform .2s ease}
.bottom-nav.nv-drag .nav-item.nv-on .nav-icon-wrap svg{transform:scale(1.14)}
.nv-pt{position:absolute;left:50%;top:50%;width:72px;height:48px;transform:translate(-50%,-50%);pointer-events:none;display:none;z-index:0}
</style>
"""

JS = r"""
<script>
/* Alt menü: sürüklenebilir seçili sekme kapsülü */
(function(){
var nav=document.querySelector('.bottom-nav .c-home');nav=nav&&nav.closest('nav');if(!nav)return;
nav.classList.add('nv-var');
var kp=document.createElement('span');kp.className='nv-kaps';nav.insertBefore(kp,nav.firstChild);
var S={x:0,id:0,tgt:null,anim:false,drag:null,items:[],cen:[],col:[],w:52,h:32,top:0,sig:'',on:-1,just:0,tabW:60};
var probe=document.createElement('span');probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none';
function gor(){return Array.prototype.filter.call(nav.querySelectorAll('.nav-item'),function(b){return !b.classList.contains('yetki-gizli')&&b.offsetParent!==null;});}
function renk(b){
  var v=(getComputedStyle(b).getPropertyValue('--item-color')||'').trim()||'var(--accent)';
  b.appendChild(probe);probe.style.color='';probe.style.color=v;var c=getComputedStyle(probe).color;b.removeChild(probe);
  var m=c.match(/[\d.]+/g)||[200,200,200];return [+m[0],+m[1],+m[2]];
}
function olc(){
  S.items=gor();var nr=nav.getBoundingClientRect(),bl=nav.clientLeft,bt=nav.clientTop;
  S.cen=S.items.map(function(b){var w=b.querySelector('.nav-icon-wrap').getBoundingClientRect();return w.left+w.width/2-nr.left-bl;});
  if(S.items.length){var w0=S.items[0].querySelector('.nav-icon-wrap').getBoundingClientRect();S.w=w0.width;S.h=w0.height;S.top=w0.top-nr.top-bt;}
  S.tabW=S.cen.length>1?S.cen[1]-S.cen[0]:60;S.col=S.items.map(renk);
}
/* Simgeler: SVG piksel örneklenir; kapsül geçerken noktalara dağılır, kapsül varınca yeniden birleşir */
var DPR=Math.min(3,window.devicePixelRatio||1),RS=19;
function rnd(sd){return function(){sd=(sd*16807)%2147483647;return (sd-1)/2147483646;};}
function noktalaHazirla(b){
  if(b._nv)return;b._nv=1;
  var w=b.querySelector('.nav-icon-wrap'),sv=w&&w.querySelector('svg');if(!sv)return;
  var m=sv.outerHTML.replace(/currentColor/g,'#000').replace(/^<svg/,'<svg xmlns="http://www.w3.org/2000/svg" width="'+(RS*4)+'" height="'+(RS*4)+'"');
  var im=new Image();
  im.onload=function(){
    var c=document.createElement('canvas');c.width=c.height=RS*4;var x=c.getContext('2d');x.drawImage(im,0,0,RS*4,RS*4);
    var d=x.getImageData(0,0,RS*4,RS*4).data,pts=[],R=rnd(11+RS);
    for(var gy=0;gy<RS;gy++)for(var gx=0;gx<RS;gx++){
      var a=0;for(var yy=0;yy<4;yy++)for(var xx=0;xx<4;xx++)a+=d[((gy*4+yy)*RS*4+gx*4+xx)*4+3];a/=16*255;
      if(a>.18){var an=R()*6.2832,v=.4+R()*.9;pts.push({x:gx+.5,y:gy+.5,a:a,dx:Math.cos(an)*v,dy:Math.sin(an)*v*.6-.1,dl:R()*.25});}
    }
    var cv=document.createElement('canvas');cv.className='nv-pt';cv.width=Math.round(72*DPR);cv.height=Math.round(48*DPR);w.insertBefore(cv,w.firstChild);
    b._pts=pts;b._cv=cv;b._sv=sv;
  };
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m);
}
function dagit(x){
  S.items.forEach(function(b,i){
    if(!b._nv)noktalaHazirla(b);
    if(!b._pts)return;
    var d=Math.abs(x-i),a=d>=1?0:Math.sin(Math.PI*d);
    if(a<.004){if(b._a){b._a=0;b._cv.style.display='none';b._sv.style.opacity='';}return;}
    b._a=a;var cv=b._cv,ctx=cv.getContext('2d'),W=cv.width,H=cv.height,sz=b._sv.getBoundingClientRect().width||22,k=sz/RS*DPR,ox=W/2-RS*k/2,oy=H/2-RS*k/2;
    cv.style.display='block';b._sv.style.opacity=String(Math.max(0,1-a*8));cv.style.opacity=String(Math.min(1,a*8));
    ctx.clearRect(0,0,W,H);ctx.fillStyle=getComputedStyle(b.querySelector('.nav-icon-wrap')).color;
    var pw=Math.sqrt(a),sc=sz*.8*DPR;
    b._pts.forEach(function(p){
      var q=Math.max(0,Math.min(1,(a-p.dl*.5)/(1-p.dl*.5)));q=1-Math.pow(1-q,2);
      ctx.globalAlpha=Math.max(.15,(.45+.55*p.a)*(1-.5*a));
      ctx.beginPath();ctx.arc(ox+p.x*k+p.dx*sc*q,oy+p.y*k+p.dy*sc*q,Math.max(.4,k*.5*(.55+.5*p.a)*(1-.35*a)),0,6.2832);ctx.fill();
    });
    ctx.globalAlpha=1;
  });
}
function aktifIdx(){for(var i=0;i<S.items.length;i++)if(S.items[i].classList.contains('active'))return i;return -1;}
function setX(x){
  var n=S.cen.length;if(!n||S.w<=0)return;S.x=x;
  var i=Math.max(0,Math.min(Math.max(0,n-2),Math.floor(x))),j=Math.min(n-1,i+1),f=n>1?x-i:0;
  var px=S.cen[i]+(S.cen[j]-S.cen[i])*f,ff=Math.max(0,Math.min(1,f)),a=S.col[i],b=S.col[j];
  var r=Math.round(a[0]+(b[0]-a[0])*ff),g=Math.round(a[1]+(b[1]-a[1])*ff),bl=Math.round(a[2]+(b[2]-a[2])*ff);
  kp.style.width=S.w+'px';kp.style.height=S.h+'px';kp.style.top=S.top+'px';
  kp.style.transform='translateX('+(px-S.w/2)+'px)';
  kp.style.background='rgba('+r+','+g+','+bl+',.26)';kp.style.boxShadow='inset 0 0 0 1px rgba('+r+','+g+','+bl+',.45)';kp.style.opacity='1';
  dagit(x);
  var yak=Math.max(0,Math.min(n-1,Math.round(x)));
  if(yak!==S.on){S.on=yak;S.items.forEach(function(it,k){it.classList.toggle('nv-on',k===yak);});if(S.drag&&S.drag.moved){try{navigator.vibrate&&navigator.vibrate(8);}catch(e){}}}
}
function ease(q){var c1=1.1,c3=c1+1;return 1+c3*Math.pow(q-1,3)+c1*Math.pow(q-1,2);}
function animateTo(t,dur,bitti){
  var from=S.x,id=++S.id;S.tgt=t;
  var rm=false;try{rm=matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){}
  if(rm||from===t){S.anim=false;setX(t);if(bitti)bitti();return;}
  S.anim=true;var t0=performance.now(),D=dur||(240+Math.min(3,Math.abs(t-from))*90);
  (function kare(now){
    if(id!==S.id)return;var q=Math.min(1,(now-t0)/D);setX(from+(t-from)*ease(q));
    if(q<1)requestAnimationFrame(kare);else{S.anim=false;setX(t);if(bitti)bitti();}
  })(t0);
}
nav.addEventListener('pointerdown',function(e){
  if(e.button>0)return;olc();if(!S.items.length)return;
  if(!S.anim)setX(Math.max(0,aktifIdx()));
  S.drag={x0:e.clientX,xs:S.x,moved:false,lx:e.clientX,lt:performance.now(),v:0};
});
nav.addEventListener('pointermove',function(e){
  var d=S.drag;if(!d)return;var dx=e.clientX-d.x0;
  if(!d.moved){if(Math.abs(dx)<7)return;d.moved=true;S.id++;S.anim=false;nav.classList.add('nv-drag');try{nav.setPointerCapture(e.pointerId);}catch(x){}}
  var n=performance.now(),dt=n-d.lt;if(dt>0){d.v=.6*d.v+.4*((e.clientX-d.lx)/dt);d.lx=e.clientX;d.lt=n;}
  setX(Math.max(0,Math.min(S.cen.length-1,d.xs+dx/S.tabW)));
});
function bitir(e,iptal){
  var d=S.drag;S.drag=null;if(!d||!d.moved)return;
  try{nav.releasePointerCapture(e.pointerId);}catch(x){}
  var n=S.cen.length,x=S.x,t=Math.round(x);
  if(!iptal&&Math.abs(d.v)>.5)t=d.v>0?Math.ceil(x):Math.floor(x);
  t=Math.max(0,Math.min(n-1,t));
  var mevcut=aktifIdx();
  S.tgt=t;
  if(t!==mevcut&&S.items[t]){S.items[t].click();}
  S.just=performance.now();
  animateTo(t,null,function(){nav.classList.remove('nv-drag');});
}
nav.addEventListener('pointerup',function(e){bitir(e,false);});
nav.addEventListener('pointercancel',function(e){bitir(e,true);});
nav.addEventListener('click',function(e){if(S.just&&performance.now()-S.just<400){e.stopPropagation();e.preventDefault();}},true);
['touchstart','touchend','touchmove'].forEach(function(o){nav.addEventListener(o,function(e){e.stopPropagation();},{passive:true});});
new MutationObserver(function(){
  if(S.drag&&S.drag.moved)return;
  var it=gor(),a=-1;it.forEach(function(b,i){if(b.classList.contains('active'))a=i;});
  var sig=a+'|'+it.length;if(sig===S.sig)return;S.sig=sig;
  olc();if(a<0)return;
  if(S.anim&&S.tgt===a)return;
  if(S.x===0&&kp.style.opacity!=='1'){setX(a);return;}
  animateTo(a,320);
}).observe(nav,{attributes:true,attributeFilter:['class'],subtree:true});
if(window.ResizeObserver)new ResizeObserver(function(){
  if(S.drag&&S.drag.moved)return;olc();var a=aktifIdx();if(a>=0&&!S.anim)setX(a);
}).observe(nav);
})();
</script>
"""

def uygula(s):
    i = s.index('</head>')
    s = s[:i] + CSS + s[i:]
    j = s.rindex('</body>')
    return s[:j] + JS + s[j:]
