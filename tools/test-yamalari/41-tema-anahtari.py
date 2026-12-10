"""Hamburger -> Tema: Sistem/Koyu/Açık kartları yerine animasyonlu koyu/açık anahtarı.
Pikselli (nokta matris) ay/güneş simgesi parçalanıp dağılır, yeni simge toplanarak oluşur; düğme kayar,
sayfa renkleri yumuşakça geçer. 'Sistem' küçük bir hap olarak altta kalır. Yalnızca görünüm, tema mantığı (temaUygula) aynı."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 41: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

CSS = """<style id="tema-anahtar-css">
#tema-grid{display:flex!important;flex-direction:column;align-items:center;gap:10px;padding:4px 0 2px}
.tsw{position:relative;width:148px;height:76px;border:none;padding:0;border-radius:24px;cursor:pointer;background:#0d0d12;
  box-shadow:inset 0 3px 10px #000c,inset 0 -1px 0 #ffffff12,0 0 0 1px #ffffff14;transition:background .55s ease,box-shadow .55s ease;-webkit-tap-highlight-color:transparent;outline:none}
.tsw:focus-visible{box-shadow:0 0 0 2px var(--accent)}
.tsw.acik{background:linear-gradient(90deg,#ececee 52%,#f3dcaa);box-shadow:inset 0 3px 8px #00000022,inset 0 -1px 0 #fff,0 0 0 1px #9a6f1c55}
.tsw-knob{position:absolute;top:6px;left:6px;width:64px;height:64px;border-radius:19px;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(145deg,#454858,#2a2c37);
  box-shadow:0 0 0 1.5px #8fa0ff88,-4px 6px 16px -3px #6f7dffaa,0 6px 12px -4px #000c,inset 0 1px 0 #ffffff26;
  transition:transform .62s cubic-bezier(.34,1.35,.5,1),background .55s ease,box-shadow .55s ease}
.tsw.acik .tsw-knob{transform:translateX(66px);background:linear-gradient(145deg,#ffffff,#e6e6e9);
  box-shadow:0 0 0 1.5px #e9a63c,6px 0 22px -2px #f2ac3acc,0 6px 12px -4px #00000040,inset 0 1px 0 #fff}
.tsw-knob canvas{width:52px;height:52px;display:block}
.tsw-satir{display:flex;align-items:center;gap:10px;flex-wrap:nowrap}
.tsw-etiket{font-size:13px;font-weight:600;color:var(--text2);min-width:64px;text-align:center;white-space:nowrap}
.tsw-sistem{border:1.5px solid #d9ac52a6;background:var(--surface2);color:var(--text2);border-radius:999px;padding:5px 14px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;font-family:inherit}
.tsw-sistem.aktif{color:var(--green);background:var(--greenbg);border-color:#34d39950}
:root[data-acik="1"] .tsw-sistem{border-color:#9a6f1ca0}
html.tsw-gecis *:not(.tsw):not(.tsw *),html.tsw-gecis *:not(.tsw):not(.tsw *)::before,html.tsw-gecis *:not(.tsw):not(.tsw *)::after{transition:background-color .5s ease,color .5s ease,border-color .5s ease,box-shadow .5s ease,fill .5s ease,stroke .5s ease!important}
@media (prefers-reduced-motion:reduce){.tsw,.tsw-knob{transition:none}}
</style>
"""

JS = r"""
<script>
/* Tema anahtarı: nokta matris ay/güneş, parçalanıp yeniden toplanır */
(function(){
var N=13,C=6;
function ay(){var s=[];for(var y=0;y<N;y++)for(var x=0;x<N;x++){var d=Math.hypot(x-C,y-C),k=Math.hypot(x-(C+2.4),y-(C-2.2));if(d<=5.3&&k>4.5)s.push([x,y]);}
  [[10,1],[9,2],[11,2],[10,3],[11,6]].forEach(function(p){if(!s.some(function(q){return q[0]===p[0]&&q[1]===p[1];}))s.push(p);});return s;}
function gunes(){var s=[],k={};function ekle(x,y){var a=x+','+y;if(!k[a]&&x>=0&&y>=0&&x<N&&y<N){k[a]=1;s.push([x,y]);}}
  for(var y=0;y<N;y++)for(var x=0;x<N;x++)if(Math.hypot(x-C,y-C)<=2.5)ekle(x,y);
  for(var i=0;i<8;i++){var a=i*Math.PI/4,r=i%2?4.7:5.4;ekle(Math.round(C+r*Math.cos(a)),Math.round(C+r*Math.sin(a)));}return s;}
var AY=ay(),GUNES=gunes();
function karanlikMi(){return document.documentElement.dataset.acik!=='1';}
function renkDe(dark){return dark?'#e9eaf5':'#26262e';}
function cv(){return document.getElementById('tsw-cv');}
function cizSabit(dark){var c=cv();if(!c)return;var ctx=c.getContext('2d'),W=c.width,cell=W/N;ctx.clearRect(0,0,W,W);ctx.fillStyle=renkDe(dark);
  (dark?AY:GUNES).forEach(function(p){ctx.beginPath();ctx.arc((p[0]+.5)*cell,(p[1]+.5)*cell,cell*.4,0,6.2832);ctx.fill();});}
var ANIM=0;
function anim(eskiDark,yeniDark){
  var c=cv();if(!c)return;var rm=false;try{rm=window.matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){}
  if(rm){cizSabit(yeniDark);return;}
  var ctx=c.getContext('2d'),W=c.width,cell=W/N,R=function(){return Math.random();};
  var A=(eskiDark?AY:GUNES).map(function(p){var x=(p[0]+.5)*cell,y=(p[1]+.5)*cell,a=Math.atan2(y-W/2,x-W/2)+(R()-.5)*1.4,v=W*(.25+R()*.7);return {x:x,y:y,dx:Math.cos(a)*v,dy:Math.sin(a)*v-W*.1,g:R()*W*.15};});
  var B=(yeniDark?AY:GUNES).map(function(p){var tx=(p[0]+.5)*cell,ty=(p[1]+.5)*cell,a=R()*6.2832,v=W*(.35+R()*.6);return {tx:tx,ty:ty,sx:W/2+Math.cos(a)*v,sy:W/2+Math.sin(a)*v,d:R()*.3};});
  var cA=renkDe(eskiDark),cB=renkDe(yeniDark),t0=performance.now(),DUR=900,id=++ANIM;
  function ease(q){return 1-Math.pow(1-q,3);}
  function kare(now){
    if(id!==ANIM)return;
    var p=Math.min(1,(now-t0)/DUR);ctx.clearRect(0,0,W,W);
    var pa=Math.min(1,p/.45);
    if(pa<1){ctx.fillStyle=cA;ctx.globalAlpha=1-pa;var e=ease(pa);A.forEach(function(o){ctx.beginPath();ctx.arc(o.x+o.dx*e,o.y+o.dy*e+o.g*e*e,cell*.4*(1-.4*pa),0,6.2832);ctx.fill();});}
    var pb=Math.max(0,(p-.3)/.7);
    if(pb>0){ctx.fillStyle=cB;B.forEach(function(o){var q=Math.max(0,Math.min(1,(pb-o.d)/(1-o.d))),e=ease(q);ctx.globalAlpha=Math.min(1,q*2);ctx.beginPath();ctx.arc(o.sx+(o.tx-o.sx)*e,o.sy+(o.ty-o.sy)*e,cell*.4,0,6.2832);ctx.fill();});}
    ctx.globalAlpha=1;
    if(p<1)requestAnimationFrame(kare);else cizSabit(yeniDark);
  }
  requestAnimationFrame(kare);
}
window.temaAnahtarTikla=function(){
  var h=document.documentElement;h.classList.add('tsw-gecis');clearTimeout(window.__tswT);window.__tswT=setTimeout(function(){h.classList.remove('tsw-gecis');},800);
  temaUygula(karanlikMi()?'white':'varsayilan');
};
window.temaSistemTikla=function(){var h=document.documentElement;h.classList.add('tsw-gecis');clearTimeout(window.__tswT);window.__tswT=setTimeout(function(){h.classList.remove('tsw-gecis');},800);temaUygula('sistem');};
window.renderTemaGrid=function(){
  var g=document.getElementById('tema-grid');if(!g)return;
  var dark=karanlikMi(),sw=document.getElementById('tsw');
  if(!sw){
    var dpr=Math.min(3,window.devicePixelRatio||1);
    g.innerHTML='<button class="tsw" id="tsw" type="button" role="switch" onclick="temaAnahtarTikla()" title="'+L3('Temayı değiştir','Switch theme','Сменить тему')+'"><span class="tsw-knob"><canvas id="tsw-cv" width="'+Math.round(52*dpr)+'" height="'+Math.round(52*dpr)+'"></canvas></span></button>'
      +'<div class="tsw-satir"><div class="tsw-etiket" id="tsw-etiket"></div><button class="tsw-sistem" id="tsw-sistem" type="button" onclick="temaSistemTikla()" data-i18n="tema_sistem">'+t('tema_sistem')+'</button></div>';
    sw=document.getElementById('tsw');sw._dark=undefined;
  }
  sw.classList.toggle('acik',!dark);sw.setAttribute('aria-checked',String(!dark));
  var et=document.getElementById('tsw-etiket');if(et)et.textContent=t(dark?'tema_koyu':'tema_acik');
  var sb=document.getElementById('tsw-sistem');if(sb)sb.classList.toggle('aktif',AKTİF_TEMA==='sistem');
  if(sw._dark===undefined)cizSabit(dark);else if(sw._dark!==dark)anim(sw._dark,dark);
  sw._dark=dark;
};
if(document.getElementById('tema-grid'))try{renderTemaGrid();}catch(e){}
})();
</script>
"""

def uygula(s):
    i = s.index('</head>')
    s = s[:i] + CSS + s[i:]
    j = s.rindex('</body>')
    return s[:j] + JS + s[j:]
