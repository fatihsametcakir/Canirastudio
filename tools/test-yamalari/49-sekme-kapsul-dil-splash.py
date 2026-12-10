"""TEST (Fatih onaylayınca canlıya; yalnızca görünüm, hesaba/veriye dokunmaz): alt menüdeki kayan kapsül animasyonunun diğer yerlere uygulanması.
1) Segment sekmeleri: Öğrenciler (Aktif/Pasif/Donuk/Tümü), Yoklama (Yoklama/Günlük/Devamsız), Paket Yenileme + Bekleyen Ödeme (Sınıfa Göre/Süreye Göre):
   seçili sekmenin kutusu eskisinden yenisine KAYAR (≈460 ms, sinüs ivmesi). Yeniden çizilen sekme satırlarında da çalışır (önceki seçim hatırlanır).
2) Dil düğmesi (TR/EN/RU; yönetici, portal, eğitmen, asistan, giriş): yazı noktalara dağılıp yeni yazı olarak birleşir (≈760 ms). Düğmenin boyutu/konumu aynı.
3) Açılış ekranı logosu: logo işareti noktalardan birleşir (mevcut çizim animasyonu, süre ve konum aynen; noktalar üstüne biner ve söner)."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 49: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

BLOK = r"""
<style id="sekme-kapsul-css">
.og-seg,#yk-ust-tab,.grp-seg{position:relative}
.og-seg>button,.grp-seg>button{position:relative;z-index:1}
.sg-kap{position:absolute;left:0;top:0;pointer-events:none;box-sizing:border-box;will-change:transform,width;z-index:0}
#yk-ust-tab .sg-kap{z-index:2}
:root:root:root:root .sg-bekle.sg-bekle{background:none!important;background-color:transparent!important;border-color:transparent!important;box-shadow:none!important}
:root:root:root:root .lg-morph{color:transparent!important;-webkit-text-fill-color:transparent!important}
.lg-cv{position:fixed;pointer-events:none;z-index:2147483000}
.sp-nokta{position:absolute;pointer-events:none;z-index:2}
</style>
<script id="sekme-kapsul-js">
(function(){
var rm=false;try{rm=matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){}
if(rm)return;
function ease(q){return .5-.5*Math.cos(Math.PI*q);}
/* 1) Segment sekmeleri: kayan kapsül */
var MEM={};
function git(c,ob,nb){
  var cs=getComputedStyle(nb),from,fw;
  if(c.__sgd){c.__sgd.iptal();from=c.__sgd.x;fw=c.__sgd.w;}else{from=ob.offsetLeft;fw=ob.offsetWidth;}
  var g=document.createElement('span');g.className='sg-kap';
  g.style.backgroundColor=cs.backgroundColor;g.style.backgroundImage=cs.backgroundImage;
  g.style.border=cs.borderTopWidth+' '+cs.borderTopStyle+' '+cs.borderTopColor;
  g.style.boxShadow=cs.boxShadow;g.style.borderRadius=cs.borderTopLeftRadius;
  g.style.top=nb.offsetTop+'px';g.style.height=nb.offsetHeight+'px';
  c.insertBefore(g,c.firstChild);nb.classList.add('sg-bekle');
  var to=nb.offsetLeft,tw=nb.offsetWidth,t0=performance.now(),D=460,id=0,st={x:from,w:fw};
  st.iptal=function(){id=-1;if(g.parentNode)g.parentNode.removeChild(g);nb.classList.remove('sg-bekle');c.__sgd=null;};
  c.__sgd=st;
  (function kare(now){
    if(id<0)return;var q=Math.min(1,(now-t0)/D),e=ease(q);
    st.x=from+(to-from)*e;st.w=fw+(tw-fw)*e;
    g.style.width=st.w+'px';g.style.transform='translateX('+st.x+'px)';
    if(q<1)requestAnimationFrame(kare);else st.iptal();
  })(t0);
}
function tara(){
  var list=document.querySelectorAll('.og-seg,#yk-ust-tab,.grp-seg');
  for(var i=0;i<list.length;i++){
    var c=list[i],ab=null,idx=-1,bts=[];
    for(var k=0;k<c.children.length;k++){var ch=c.children[k];if(ch.tagName!=='BUTTON')continue;bts.push(ch);if(!ab&&(ch.classList.contains('active')||ch.classList.contains('act'))){ab=ch;idx=bts.length-1;}}
    if(!ab)continue;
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
    if(t.nodeType===1&&t.closest&&!t.closest('.bottom-nav')&&!(t.classList&&(t.classList.contains('sg-kap')||t.classList.contains('lg-cv')))){tara();return;}}
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
setTimeout(tara,0);
/* 2) Dil düğmesi: yazı noktalara dağılıp yeni yazıya birleşir */
var DPR=Math.min(3,window.devicePixelRatio||1);
function rnd(sd){return function(){sd=(sd*16807)%2147483647;return (sd-1)/2147483646;};}
function metinNokta(b,txt,W,H){
  var cs=getComputedStyle(b),c=document.createElement('canvas');c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);
  var x=c.getContext('2d');x.font=cs.fontWeight+' '+(parseFloat(cs.fontSize)*DPR)+'px '+cs.fontFamily;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#000';
  x.fillText(txt,c.width/2,c.height/2+DPR*.5);
  var d=x.getImageData(0,0,c.width,c.height).data,st=Math.max(1,Math.round(DPR*.9)),pts=[],R=rnd(7+txt.length*13);
  for(var y=0;y<c.height;y+=st)for(var xx=0;xx<c.width;xx+=st){
    var a=d[(y*c.width+xx)*4+3]/255;if(a>.3){var an=R()*6.2832,v=.5+R()*1;pts.push({x:xx/DPR,y:y/DPR,a:a,dx:Math.cos(an)*v,dy:Math.sin(an)*v*.7-.2,dl:R()*.3});}
  }
  return {pts:pts,col:cs.color};
}
function morph(b,eski,yeni){
  if(b.__lm)return;var r=b.getBoundingClientRect();if(r.width<4)return;b.__lm=1;
  var A=metinNokta(b,eski,r.width,r.height),B=metinNokta(b,yeni,r.width,r.height);
  var cv=document.createElement('canvas');cv.className='lg-cv';cv.width=Math.round(r.width*DPR);cv.height=Math.round(r.height*DPR);
  cv.style.left=r.left+'px';cv.style.top=r.top+'px';cv.style.width=r.width+'px';cv.style.height=r.height+'px';
  document.body.appendChild(cv);b.classList.add('lg-morph');
  var ctx=cv.getContext('2d'),t0=performance.now(),D1=340,D2=420,sc=Math.max(10,r.height*.7);
  function ciz(S,a,col){
    ctx.fillStyle=col;
    S.forEach(function(p){
      var q=Math.max(0,Math.min(1,(a-p.dl*.5)/(1-p.dl*.5)));q=1-Math.pow(1-q,2);
      ctx.globalAlpha=Math.max(0,(.5+.5*p.a)*(1-.85*q));
      ctx.beginPath();ctx.arc((p.x+p.dx*sc*q)*DPR,(p.y+p.dy*sc*q)*DPR,Math.max(.5,DPR*.55*(1-.3*q)),0,6.2832);ctx.fill();
    });
  }
  (function kare(now){
    var t=now-t0;ctx.clearRect(0,0,cv.width,cv.height);
    if(t<D1){ciz(A.pts,ease(t/D1),A.col);}
    else if(t<D1+D2){ciz(B.pts,1-ease((t-D1)/D2),B.col);}
    else{ctx.globalAlpha=1;if(cv.parentNode)cv.parentNode.removeChild(cv);b.classList.remove('lg-morph');b.__lm=0;return;}
    ctx.globalAlpha=1;requestAnimationFrame(kare);
  })(t0);
}
['langBtn','langBtnPortal','langBtnEg','langBtnAs','langBtnLogin'].forEach(function(id){
  var b=document.getElementById(id);if(!b)return;b.__lt=b.textContent;
  new MutationObserver(function(){
    var y=b.textContent;if(y===b.__lt)return;var e=b.__lt;b.__lt=y;
    if(!b.offsetParent&&getComputedStyle(b).position!=='fixed'&&getComputedStyle(b).position!=='absolute')return;
    try{morph(b,e,y);}catch(x){}
  }).observe(b,{childList:true,characterData:true,subtree:true});
});
/* 3) Açılış logosu: işaret noktalardan birleşir (mevcut çizim animasyonu, süre ve konum aynen) */
setTimeout(function(){
  var sp=document.getElementById('splash'),mk=sp&&sp.querySelector('.sp-mark');if(!mk)return;
  /* logonun kendi giriş animasyonu (döne döne yaklaşma) sürerken son yerleşim: animasyon anlık sona sarılıp ölçülür, aynı anda geri alınır (ekrana çizilmez) */
  var sr=sp.getBoundingClientRect(),an=(mk.getAnimations&&mk.getAnimations()[0])||null,q;
  if(an){var ct=an.currentTime;try{an.currentTime=an.effect.getComputedTiming().endTime;q=mk.getBoundingClientRect();}finally{an.currentTime=ct;}}else q=mk.getBoundingClientRect();
  if(!(q.width>10))return;var r={left:q.left,top:q.top,width:q.width,height:q.height};
  var acik=document.documentElement.getAttribute('data-acik')==='1',col=acik?'#9a6f1c':'#e8c36a';
  var m=mk.outerHTML.replace(/url\(#spg\)/g,'#c8963a').replace(/ width="[^"]*" height="[^"]*"/,'').replace(/^<svg/,'<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.round(r.width*2)+'" height="'+Math.round(r.height*2)+'"');
  var im=new Image();
  im.onload=function(){
    var W=Math.round(r.width*2),H=Math.round(r.height*2),c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');x.drawImage(im,0,0,W,H);
    var d=x.getImageData(0,0,W,H).data,pts=[],R=rnd(23),st=4;
    for(var y=0;y<H;y+=st)for(var xx=0;xx<W;xx+=st){if(d[(y*W+xx)*4+3]>110){
      var an=R()*6.2832,rad=.5+R()*1.1;pts.push({x:xx/2,y:y/2,sx:Math.cos(an)*rad*r.width*.9,sy:Math.sin(an)*rad*r.height*.9-r.height*.25,dl:R()*.3,rr:.7+R()*.7});}}
    var DP=Math.min(2,DPR),pad=Math.round(r.width*1.1),cv=document.createElement('canvas');
    cv.className='sp-nokta';cv.width=Math.round((r.width+pad*2)*DP);cv.height=Math.round((r.height+pad*2)*DP);
    cv.style.left=(r.left-sr.left-pad)+'px';cv.style.top=(r.top-sr.top-pad)+'px';cv.style.width=(r.width+pad*2)+'px';cv.style.height=(r.height+pad*2)+'px';
    sp.appendChild(cv);var ctx=cv.getContext('2d'),t0=performance.now(),TOP=1500,SON=2000;
    ctx.fillStyle=col;
    (function kare(now){
      var t=now-t0;if(!cv.isConnected||t>SON){if(cv.parentNode)cv.parentNode.removeChild(cv);return;}
      ctx.clearRect(0,0,cv.width,cv.height);
      var son=t<TOP?1:1-(t-TOP)/(SON-TOP);
      pts.forEach(function(p){
        var q=Math.max(0,Math.min(1,(t/1100-p.dl)/(1-p.dl)));q=1-Math.pow(1-q,3);
        ctx.globalAlpha=Math.min(1,(.15+q)*son)*.9;
        ctx.beginPath();ctx.arc((pad+p.x+p.sx*(1-q))*DP,(pad+p.y+p.sy*(1-q))*DP,p.rr*DP*(1+.5*(1-q)),0,6.2832);ctx.fill();
      });
      ctx.globalAlpha=1;requestAnimationFrame(kare);
    })(t0);
  };
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(m);
},250);
})();
</script>
"""

def uygula(s):
    i = s.rindex("</body>")
    return s[:i] + BLOK + s[i:]
