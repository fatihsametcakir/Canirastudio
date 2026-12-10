"""Hamburger -> Tema: Sistem/Koyu/Açık kartları yerine animasyonlu koyu/açık anahtarı.
Pikselli (nokta matris) ay/güneş simgesi parçalanıp dağılır, yeni simge toplanarak oluşur; düğme kayar,
sayfa renkleri yumuşakça geçer. 'Sistem' küçük bir hap olarak altta kalır. Yalnızca görünüm, tema mantığı (temaUygula) aynı."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 41: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

CSS = """<style id="tema-anahtar-css">
#tema-grid{display:flex!important;justify-content:center;padding:4px 0 2px}
.tsw-satir{display:flex;align-items:flex-start;justify-content:center;gap:12px;flex-wrap:nowrap}
.tsw-sol{display:flex;flex-direction:column;align-items:center;gap:6px}
.tsw{position:relative;width:148px;height:76px;border:none;padding:0;border-radius:24px;cursor:grab;background:#0d0d12;touch-action:pan-y;user-select:none;-webkit-user-select:none;
  box-shadow:inset 0 3px 10px #000c,inset 0 -1px 0 #ffffff12,0 0 0 1px #ffffff14;-webkit-tap-highlight-color:transparent;outline:none}
.tsw:active{cursor:grabbing}
.tsw:focus-visible{box-shadow:0 0 0 2px var(--accent)}
.tsw-l{position:absolute;inset:0;border-radius:24px;pointer-events:none;opacity:0;background:linear-gradient(90deg,#ececee 52%,#f3dcaa);
  box-shadow:inset 0 3px 8px #00000022,inset 0 -1px 0 #fff,0 0 0 1px #9a6f1c55}
.tsw-knob{position:absolute;top:6px;left:6px;width:64px;height:64px;pointer-events:none;will-change:transform}
.tsw-kd,.tsw-kl{position:absolute;inset:0;border-radius:19px}
.tsw-kd{background:linear-gradient(145deg,#454858,#2a2c37);box-shadow:0 0 0 1.5px #8fa0ff88,-4px 6px 16px -3px #6f7dffaa,0 6px 12px -4px #000c,inset 0 1px 0 #ffffff26}
.tsw-kl{opacity:0;background:linear-gradient(145deg,#ffffff,#e6e6e9);box-shadow:0 0 0 1.5px #e9a63c,6px 0 22px -2px #f2ac3acc,0 6px 12px -4px #00000040,inset 0 1px 0 #fff}
.tsw-knob canvas{position:absolute;left:6px;top:6px;width:52px;height:52px;display:block}
.tsw-etiket{font-size:13px;font-weight:600;color:var(--text2);text-align:center;white-space:nowrap;line-height:16px;height:16px}
.tsw-sistem{width:76px;height:76px;border-radius:24px;border:1.5px solid #d9ac52a6;background:var(--surface2);color:var(--text2);cursor:pointer;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:0 4px;font-family:inherit;font-size:11px;font-weight:600;white-space:nowrap;-webkit-tap-highlight-color:transparent}
.tsw-sistem svg{width:26px;height:26px;flex:none}
.tsw-sistem span{max-width:100%;overflow:hidden;text-overflow:clip}
.tsw-sistem.aktif{color:var(--green);background:var(--greenbg);border-color:#34d39990}
:root[data-acik="1"] .tsw-sistem{border-color:#9a6f1ca0}
:root[data-acik="1"] .tsw-sistem.aktif{border-color:#34d39990}
html.tsw-gecis *:not(.tsw):not(.tsw *),html.tsw-gecis *:not(.tsw):not(.tsw *)::before,html.tsw-gecis *:not(.tsw):not(.tsw *)::after{transition:background-color .5s ease,color .5s ease,border-color .5s ease,box-shadow .5s ease,fill .5s ease,stroke .5s ease!important}
</style>
"""

JS = r"""
<script>
/* Tema anahtarı: sürüklenebilir; nokta matris ay/güneş ilerlemeye (p: 0 koyu, 1 açık) bağlı dağılır/toplanır */
(function(){
var N=13,C=6,TRAVEL=66;
function ay(){var s=[];for(var y=0;y<N;y++)for(var x=0;x<N;x++){var d=Math.hypot(x-C,y-C),k=Math.hypot(x-(C+2.4),y-(C-2.2));if(d<=5.3&&k>4.5)s.push([x,y]);}
  [[10,1],[9,2],[11,2],[10,3],[11,6]].forEach(function(p){if(!s.some(function(q){return q[0]===p[0]&&q[1]===p[1];}))s.push(p);});return s;}
function gunes(){var s=[],k={};function ekle(x,y){var a=x+','+y;if(!k[a]&&x>=0&&y>=0&&x<N&&y<N){k[a]=1;s.push([x,y]);}}
  for(var y=0;y<N;y++)for(var x=0;x<N;x++)if(Math.hypot(x-C,y-C)<=2.5)ekle(x,y);
  for(var i=0;i<8;i++){var a=i*Math.PI/4,r=i%2?4.7:5.4;ekle(Math.round(C+r*Math.cos(a)),Math.round(C+r*Math.sin(a)));}return s;}
var AY=ay(),GUNES=gunes();
/* sabit rastgele vektörler: sürüklerken simge geri-ileri taranabilsin */
var sd=7;function R(){sd=(sd*16807)%2147483647;return (sd-1)/2147483646;}
var W0=100;
var VA=AY.map(function(){var a=R()*6.2832,v=.25+R()*.7;return {dx:Math.cos(a)*v,dy:Math.sin(a)*v-.1,g:R()*.15};});
var VB=GUNES.map(function(){var a=R()*6.2832,v=.35+R()*.6;return {sx:.5+Math.cos(a)*v,sy:.5+Math.sin(a)*v,d:R()*.3};});
function karanlikMi(){return document.documentElement.dataset.acik!=='1';}
function $(i){return document.getElementById(i);}
function ease(q){return 1-Math.pow(1-q,3);}
var S={p:0,busy:false,tgt:0,id:0,drag:null,lbl:''};
function ciz(p){
  var c=$('tsw-cv');if(!c)return;var ctx=c.getContext('2d'),W=c.width,cell=W/N;ctx.clearRect(0,0,W,W);
  var pa=Math.min(1,p/.45);
  if(pa<1){ctx.fillStyle='#e9eaf5';ctx.globalAlpha=1-pa;var e=ease(pa);
    AY.forEach(function(q,i){var o=VA[i],x=(q[0]+.5)*cell,y=(q[1]+.5)*cell;ctx.beginPath();ctx.arc(x+o.dx*W*e,y+o.dy*W*e+o.g*W*e*e,cell*.4*(1-.4*pa),0,6.2832);ctx.fill();});}
  var pb=Math.max(0,(p-.3)/.7);
  if(pb>0){ctx.fillStyle='#26262e';
    GUNES.forEach(function(q,i){var o=VB[i],tx=(q[0]+.5)*cell,ty=(q[1]+.5)*cell,sx=o.sx*W,sy=o.sy*W,k=Math.max(0,Math.min(1,(pb-o.d)/(1-o.d))),e=ease(k);
      ctx.globalAlpha=Math.min(1,k*2);ctx.beginPath();ctx.arc(sx+(tx-sx)*e,sy+(ty-sy)*e,cell*.4,0,6.2832);ctx.fill();});}
  ctx.globalAlpha=1;
}
function setP(p){
  S.p=p;var kn=$('tsw-knob');if(!kn)return;
  kn.style.transform='translateX('+(p*TRAVEL)+'px)';
  $('tsw-kd').style.opacity=1-p;$('tsw-kl').style.opacity=p;$('tsw-l').style.opacity=p;
  ciz(p);
  var l=p>.5?'tema_acik':'tema_koyu';if(l!==S.lbl){S.lbl=l;var et=$('tsw-etiket');if(et)et.textContent=t(l);}
}
function animateTo(tgt,dur){
  var from=S.p,id=++S.id;S.tgt=tgt;
  var rm=false;try{rm=window.matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){}
  if(rm||from===tgt){S.busy=false;setP(tgt);return;}
  S.busy=true;var t0=performance.now(),D=dur||(260+Math.abs(tgt-from)*560);
  (function kare(now){
    if(id!==S.id)return;
    var q=Math.min(1,(now-t0)/D);setP(from+(tgt-from)*ease(q));
    if(q<1)requestAnimationFrame(kare);else{S.busy=false;setP(tgt);}
  })(t0);
}
function gecis(){var h=document.documentElement;h.classList.add('tsw-gecis');clearTimeout(window.__tswT);window.__tswT=setTimeout(function(){h.classList.remove('tsw-gecis');},800);}
function uygulaHedef(tgt){
  var dark=tgt===0;animateTo(tgt);
  if(dark!==karanlikMi()){gecis();temaUygula(dark?'varsayilan':'white');}
}
window.temaSistemTikla=function(){gecis();temaUygula('sistem');};
function baglaSurukle(sw){
  sw.addEventListener('pointerdown',function(e){
    if(e.button>0)return;S.id++;S.busy=false;
    var n=performance.now();S.drag={x0:e.clientX,p0:S.p,moved:false,lx:e.clientX,lt:n,v:0};
    try{sw.setPointerCapture(e.pointerId);}catch(x){}
  });
  sw.addEventListener('pointermove',function(e){
    var d=S.drag;if(!d)return;var dx=e.clientX-d.x0;if(Math.abs(dx)>3)d.moved=true;if(!d.moved)return;
    var n=performance.now(),dt=n-d.lt;if(dt>0){d.v=.6*d.v+.4*((e.clientX-d.lx)/dt);d.lx=e.clientX;d.lt=n;}
    setP(Math.max(0,Math.min(1,d.p0+dx/TRAVEL)));
  });
  function bitir(e,iptal){
    var d=S.drag;if(!d)return;S.drag=null;
    try{sw.releasePointerCapture(e.pointerId);}catch(x){}
    var tgt;
    if(iptal)tgt=S.p>.5?1:0;
    else if(!d.moved)tgt=karanlikMi()?1:0;
    else tgt=Math.abs(d.v)>.4?(d.v>0?1:0):(S.p>.5?1:0);
    uygulaHedef(tgt);
  }
  sw.addEventListener('pointerup',function(e){bitir(e,false);});
  sw.addEventListener('pointercancel',function(e){bitir(e,true);});
  sw.addEventListener('keydown',function(e){
    var k=e.key,tgt=null;
    if(k==='Enter'||k===' ')tgt=karanlikMi()?1:0;else if(k==='ArrowRight')tgt=1;else if(k==='ArrowLeft')tgt=0;
    if(tgt!==null){e.preventDefault();uygulaHedef(tgt);}
  });
}
window.renderTemaGrid=function(){
  var g=$('tema-grid');if(!g)return;
  var dark=karanlikMi(),tp=dark?0:1,sw=$('tsw');
  if(!sw){
    var dpr=Math.min(3,window.devicePixelRatio||1),cs=Math.round(52*dpr);
    g.innerHTML='<div class="tsw-satir"><div class="tsw-sol">'
      +'<div class="tsw" id="tsw" role="switch" tabindex="0" title="'+L3('Kaydırarak ya da dokunarak değiştir','Swipe or tap to switch','Проведите или нажмите')+'">'
      +'<span class="tsw-l" id="tsw-l"></span><span class="tsw-knob" id="tsw-knob"><span class="tsw-kd" id="tsw-kd"></span><span class="tsw-kl" id="tsw-kl"></span><canvas id="tsw-cv" width="'+cs+'" height="'+cs+'"></canvas></span></div>'
      +'<div class="tsw-etiket" id="tsw-etiket"></div></div>'
      +'<button class="tsw-sistem" id="tsw-sistem" type="button" onclick="temaSistemTikla()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/></svg><span data-i18n="tema_sistem">'+t('tema_sistem')+'</span></button></div>';
    sw=$('tsw');S.lbl='';S.busy=false;S.id++;baglaSurukle(sw);setP(tp);
  }else if(!S.drag){
    if(S.busy){if(S.tgt!==tp)animateTo(tp);}
    else if(Math.abs(S.p-tp)>.001)animateTo(tp);
  }
  sw.setAttribute('aria-checked',String(!dark));
  var et=$('tsw-etiket');if(et)et.textContent=t(S.p>.5?'tema_acik':'tema_koyu');
  var sb=$('tsw-sistem');if(sb)sb.classList.toggle('aktif',AKTİF_TEMA==='sistem');
};
if($('tema-grid'))try{renderTemaGrid();}catch(e){}
})();
</script>
"""

def uygula(s):
    s = rep(s, '''        <button class="drawer-btn" style="margin-top:10px;opacity:.7;font-size:13px;" onclick="temaUygula('sistem')">↺ Varsayılana Dön</button>\n''', '')
    i = s.index('</head>')
    s = s[:i] + CSS + s[i:]
    j = s.rindex('</body>')
    return s[:j] + JS + s[j:]
