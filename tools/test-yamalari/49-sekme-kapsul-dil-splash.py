"""TEST (Fatih onaylayınca canlıya; yalnızca görünüm, hesaba/veriye dokunmaz): alt menüdeki kayan kapsül animasyonunun diğer yerlere uygulanması.
1) Segment sekmeleri: Öğrenciler (Aktif/Pasif/Donuk/Tümü), Yoklama (Yoklama/Günlük/Devamsız), Paket Yenileme + Bekleyen Ödeme (Sınıfa Göre/Süreye Göre):
   seçili sekmenin kutusu eskisinden yenisine KAYAR (≈460 ms, sinüs ivmesi). Yeniden çizilen sekme satırlarında da çalışır (önceki seçim hatırlanır).
2) Dil düğmesi (TR/EN/RU; yönetici, portal, eğitmen, asistan, giriş): yazı noktalara dağılıp yeni yazı olarak birleşir (≈760 ms). Düğmenin boyutu/konumu aynı.
3) Açılış ekranı logosu: logo işareti noktalardan birleşir (net, gradyan renkli; sonra gerçek logoya geçer) (mevcut çizim animasyonu, süre ve konum aynen; noktalar üstüne biner ve söner)."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 49: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

BLOK = r"""
<style id="sekme-kapsul-css">
.og-seg,#yk-ust-tab,.grp-seg,.sg-r2,.hafta-gunler{position:relative;touch-action:pan-y}
.og-seg>button,.grp-seg>button{position:relative;z-index:1}
.sg-kap{position:absolute;left:0;top:0;pointer-events:none;box-sizing:border-box;will-change:transform,width;z-index:0}
#yk-ust-tab .sg-kap,.sg-r2 .sg-kap,.hafta-gunler .sg-kap{z-index:2}
:root:root:root:root .sg-bekle.sg-bekle{background:none!important;background-color:transparent!important;border-color:transparent!important;box-shadow:none!important}
:root:root:root:root .lg-morph{color:transparent!important;-webkit-text-fill-color:transparent!important}
.lg-cv{position:fixed;pointer-events:none;z-index:2147483000}
.sp-nokta{position:absolute;pointer-events:none;z-index:2}

</style>
<script id="sekme-kapsul-js">
(function(){
var rm=false;try{rm=matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){}
if(rm)return;
function AKT(b){var l=b.classList;return l.contains('active')||l.contains('act')||l.contains('secili');}
function ease(q){return .5-.5*Math.cos(Math.PI*q);}
/* 1) Segment sekmeleri: kayan kapsül */
var MEM={};
function yap(c,nb){
  var cs=getComputedStyle(nb),g=document.createElement('span');g.className='sg-kap';
  g.style.backgroundColor=cs.backgroundColor;g.style.backgroundImage=cs.backgroundImage;
  g.style.border=cs.borderTopWidth+' '+cs.borderTopStyle+' '+cs.borderTopColor;
  g.style.boxShadow=cs.boxShadow;g.style.borderRadius=cs.borderTopLeftRadius;
  g.style.top=nb.offsetTop+'px';g.style.height=nb.offsetHeight+'px';g.style.width=nb.offsetWidth+'px';
  g.style.transform='translateX('+nb.offsetLeft+'px)';
  c.insertBefore(g,c.firstChild);return g;
}
function kos(c,g,nb,from,fw,cb){
  var to=nb.offsetLeft,tw=nb.offsetWidth,D=720,id=0,st={x:from,w:fw},el=0,son=0;
  nb.classList.add('sg-bekle');
  st.iptal=function(){id=-1;if(g.parentNode)g.parentNode.removeChild(g);nb.classList.remove('sg-bekle');if(c.__sgd===st)c.__sgd=null;};
  c.__sgd=st;
  (function kare(now){
    if(id<0)return;
    /* ağır yeniden çizim (takılma) animasyonu yutmasın: kare başına en çok 34 ms ilerler */
    if(son)el+=Math.min(34,now-son);son=now;
    var q=Math.min(1,el/D),e=ease(q);
    st.x=from+(to-from)*e;st.w=fw+(tw-fw)*e;
    g.style.width=st.w+'px';g.style.transform='translateX('+st.x+'px)';
    if(q<1)requestAnimationFrame(kare);else{st.iptal();if(cb)cb();}
  })(performance.now());
}
function git(c,ob,nb){
  var from=ob.offsetLeft,fw=ob.offsetWidth;
  if(c.__sgd){var s0=c.__sgd;from=s0.x;fw=s0.w;s0.iptal();}
  var g=yap(c,nb);kos(c,g,nb,from,fw);
}
function dugmeler(c){return [].filter.call(c.children,function(ch){return ch.tagName==='BUTTON';});}
function aktifD(c){var b=dugmeler(c);for(var i=0;i<b.length;i++)if(AKT(b[i]))return b[i];return null;}
/* Sürükleme: kapsül parmağı izler, bırakınca en yakın sekmeye oturur ve sekme seçilir */
function surukle(c){
  if(c.__sgs)return;c.__sgs=1;var d=null;
  c.addEventListener('pointerdown',function(e){
    if(e.button>0)return;var ab=aktifD(c);if(!ab)return;d={x0:e.clientX,moved:false,ab:ab,bt:dugmeler(c)};
  });
  c.addEventListener('pointermove',function(e){
    if(!d)return;var dx=e.clientX-d.x0;
    if(!d.moved){
      if(Math.abs(dx)<8)return;d.moved=true;if(c.__sgd)c.__sgd.iptal();
      d.g=yap(c,d.ab);d.ab.classList.add('sg-bekle');d.x=d.ab.offsetLeft;d.w=d.ab.offsetWidth;
      var st={x:d.x,w:d.w};st.iptal=function(){if(d&&d.g&&d.g.parentNode)d.g.parentNode.removeChild(d.g);d&&d.ab.classList.remove('sg-bekle');if(c.__sgd===st)c.__sgd=null;};
      var g0=d.g,ab0=d.ab;st.iptal=function(){if(g0.parentNode)g0.parentNode.removeChild(g0);ab0.classList.remove('sg-bekle');if(c.__sgd===st)c.__sgd=null;};
      c.__sgd=st;d.st=st;try{c.setPointerCapture(e.pointerId);}catch(x){}
    }
    var f=d.bt[0],l=d.bt[d.bt.length-1],mn=f.offsetLeft,mx=l.offsetLeft+l.offsetWidth-d.w,x=Math.max(mn,Math.min(mx,d.x+dx));
    d.st.x=x;d.g.style.transform='translateX('+x+'px)';
  });
  function bit(e){
    var dd=d;d=null;if(!dd||!dd.moved)return;
    try{c.releasePointerCapture(e.pointerId);}catch(x){}
    var ctr=dd.st.x+dd.w/2,hd=dd.bt[0],en=1e9;
    dd.bt.forEach(function(b){var m=Math.abs(b.offsetLeft+b.offsetWidth/2-ctr);if(m<en){en=m;hd=b;}});
    if(hd===dd.ab){kos(c,dd.g,dd.ab,dd.st.x,dd.w);}
    else{
      hd.click();
      if(c.__sgd===dd.st){kos(c,dd.g,dd.ab,dd.st.x,dd.w);}   /* seçim değişmediyse eski yerine döner */
    }
    c.__sgj=performance.now();
  }
  c.addEventListener('pointerup',bit);c.addEventListener('pointercancel',bit);
  c.addEventListener('click',function(e){if(c.__sgj&&performance.now()-c.__sgj<400){e.stopPropagation();e.preventDefault();}},true);
  /* Dokunma: sayfa/liste HEMEN değişir; kapsül kayması aynı anda başlar (tara → git), yavaş ve görünür */
  ['touchstart','touchend','touchmove'].forEach(function(o){c.addEventListener(o,function(e){e.stopPropagation();},{passive:true});});
}
function tara(){
  var list=document.querySelectorAll('.og-seg,#yk-ust-tab,.grp-seg,.sg-r2,.hafta-gunler');
  for(var i=0;i<list.length;i++){
    var c=list[i],ab=null,idx=-1,bts=[];
    for(var k=0;k<c.children.length;k++){var ch=c.children[k];if(ch.tagName!=='BUTTON')continue;bts.push(ch);if(!ab&&(AKT(ch))){ab=ch;idx=bts.length-1;}}
    if(!ab)continue;surukle(c);
    var pid=c.closest('[id]'),key=c.id||('p:'+(pid?pid.id:'')+':'+c.className);
    var onc=(c.__sgi!==undefined)?c.__sgi:MEM[key];
    c.__sgi=idx;MEM[key]=idx;
    if(onc===undefined||onc===idx||!c.offsetParent)continue;
    var ob=bts[onc];if(!ob)continue;
    git(c,ob,ab);
  }
}
new MutationObserver(function(rec){
  for(var i=0;i<rec.length;i++){var t=rec[i].target;
    if(t.nodeType===1&&t.closest&&!t.closest('.bottom-nav')&&!t.closest('#splash')&&!(t.classList&&(t.classList.contains('sg-kap')||t.classList.contains('lg-cv')))){tara();return;}}
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
setTimeout(tara,0);
/* 2) Dil düğmesi: yazı noktalara dağılıp yeni yazıya birleşir */
var DPR=Math.min(3,window.devicePixelRatio||1);
function rnd(sd){return function(){sd=(sd*16807)%2147483647;return (sd-1)/2147483646;};}
var MC={};
function metinNokta(b,txt,W,H){
  var cs=getComputedStyle(b),key=txt+'|'+cs.fontWeight+cs.fontSize+cs.fontFamily+'|'+W+'x'+H;
  if(MC[key])return {pts:MC[key],col:cs.color};
  var c=document.createElement('canvas');c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);
  var x=c.getContext('2d');x.font=cs.fontWeight+' '+(parseFloat(cs.fontSize)*DPR)+'px '+cs.fontFamily;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#000';
  x.fillText(txt,c.width/2,c.height/2+DPR*.5);
  var d=x.getImageData(0,0,c.width,c.height).data,st=Math.max(1,Math.round(DPR*.9)),pts=[],R=rnd(7+txt.length*13);
  for(var y=0;y<c.height;y+=st)for(var xx=0;xx<c.width;xx+=st){
    var a=d[(y*c.width+xx)*4+3]/255;if(a>.3){var an=R()*6.2832,v=.5+R()*1;pts.push({x:xx/DPR,y:y/DPR,a:a,dx:Math.cos(an)*v,dy:Math.sin(an)*v*.7-.2,dl:R()*.3});}
  }
  MC[key]=pts;return {pts:pts,col:cs.color};
}
function ciz(ctx,S,a,col,sc){
  ctx.fillStyle=col;
  S.forEach(function(p){
    var q=Math.max(0,Math.min(1,(a-p.dl*.5)/(1-p.dl*.5)));q=1-Math.pow(1-q,2);
    ctx.globalAlpha=Math.max(0,(.5+.5*p.a)*(1-.85*q));
    ctx.beginPath();ctx.arc((p.x+p.dx*sc*q)*DPR,(p.y+p.dy*sc*q)*DPR,Math.max(.5,DPR*.55*(1-.3*q)),0,6.2832);ctx.fill();
  });
}
/* Tıklama anında yazı dağılmaya başlar (dil değişimi ağır olsa da gecikme hissi olmaz); yeni yazı gelince birleşir */
function baslat(b,eski){
  if(b.__lm)return;var r=b.getBoundingClientRect();if(r.width<4||(!b.offsetParent&&getComputedStyle(b).position==='static'))return;
  var cv=document.createElement('canvas');cv.className='lg-cv';cv.width=Math.round(r.width*DPR);cv.height=Math.round(r.height*DPR);
  cv.style.left=r.left+'px';cv.style.top=r.top+'px';cv.style.width=r.width+'px';cv.style.height=r.height+'px';
  var m={cv:cv,ctx:cv.getContext('2d'),A:metinNokta(b,eski,r.width,r.height),B:null,t0:0,el:0,son:0,t1:0,r:r};
  b.__lm=m;document.body.appendChild(cv);b.classList.add('lg-morph');
  var D1=340,D2=420,sc=Math.max(10,r.height*.7);
  (function kare(now){
    if(b.__lm!==m)return;if(m.son)m.el+=Math.min(34,now-m.son);m.son=now;var t=m.el;m.ctx.clearRect(0,0,cv.width,cv.height);
    if(!m.B){
      if(t>1800){bitir(b);return;}
      ciz(m.ctx,m.A.pts,ease(Math.min(1,t/D1)),m.A.col,sc);
    }else{
      var u=t-m.t1;
      if(u<0)ciz(m.ctx,m.A.pts,ease(Math.min(1,t/D1)),m.A.col,sc);
      else if(u<D2)ciz(m.ctx,m.B.pts,1-ease(u/D2),m.B.col,sc);
      else{bitir(b);return;}
    }
    m.ctx.globalAlpha=1;requestAnimationFrame(kare);
  })(performance.now());
}
function bitir(b){var m=b.__lm;if(!m)return;b.__lm=null;if(m.cv.parentNode)m.cv.parentNode.removeChild(m.cv);b.classList.remove('lg-morph');}
function yeni(b,y){
  var m=b.__lm;if(!m)return;var r=m.r;m.B=metinNokta(b,y,r.width,r.height);m.t1=Math.max(m.el,340);
}
['langBtn','langBtnPortal','langBtnEg','langBtnAs','langBtnLogin'].forEach(function(id){
  var b=document.getElementById(id);if(!b)return;b.__lt=b.textContent;
  b.addEventListener('click',function(){baslat(b,b.textContent);},true);
  new MutationObserver(function(){
    var y=b.textContent;if(y===b.__lt)return;var e=b.__lt;b.__lt=y;
    try{if(!b.__lm)baslat(b,e);yeni(b,y);}catch(x){bitir(b);}
  }).observe(b,{childList:true,characterData:true,subtree:true});
});
/* ön ısınma: üç dilin yazıları önceden noktalanır (ilk basışta takılma olmasın) */
setTimeout(function(){
  ['langBtn','langBtnPortal','langBtnEg','langBtnAs','langBtnLogin'].forEach(function(id){
    var b=document.getElementById(id);if(!b||!b.offsetParent)return;var r=b.getBoundingClientRect();if(r.width<4)return;
    ['TR','EN','RU'].forEach(function(t){try{metinNokta(b,t,r.width,r.height);}catch(x){}});
  });
},2500);
})();
</script>
"""

def uygula(s):
    i = s.rindex("</body>")
    return s[:i] + BLOK + s[i:]
