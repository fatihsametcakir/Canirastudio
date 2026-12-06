CSS = r'''
/* ── Dokunma alanı: görünür boyut aynı, görünmez alan en az 44px ── */
.btn-sm{min-height:40px}
.dk::after{content:'';position:absolute;left:calc(-1px*var(--dkx,0));right:calc(-1px*var(--dkx,0));top:calc(-1px*var(--dky,0));bottom:calc(-1px*var(--dky,0));z-index:1}
input[type=checkbox],input[type=radio]{width:24px;height:24px;accent-color:var(--b-ok-k,#5f8f6e)}
'''
JS = r'''
<script>
(function(){
var SEC='button,a[href],[onclick],.btn,.tab-btn,.seg-btn,[role=button]',HEDEF=44;
var isl=new WeakSet(),RAPOR=[];
function ekran(e){var o=e.closest('.overlay[id],.page[id],.topbar,.bottom-nav');return o?(o.id||o.className):'?';}
function ad(e){return (e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')||e.tagName.toLowerCase();}
function tara(){
  var liste=[].slice.call(document.querySelectorAll(SEC)).filter(function(e){return e.tagName!=='INPUT';});
  var rects=liste.map(function(e){return e.getBoundingClientRect();});
  liste.forEach(function(e,i){
    if(isl.has(e))return;var r=rects[i];if(r.width<2||r.height<2)return;
    var cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return;
    isl.add(e);
    var gx=Math.max(0,(HEDEF-r.width)/2),gy=Math.max(0,(HEDEF-r.height)/2);
    if(!gx&&!gy)return;
    var kx=gx,ky=gy,kisit=false;
    for(var j=0;j<liste.length;j++){if(j===i)continue;var o=rects[j];if(o.width<2||o.height<2)continue;
      if(e.contains(liste[j])||liste[j].contains(e))continue;
      var yAra=o.top<r.bottom+ky&&o.bottom>r.top-ky,xAra=o.left<r.right+kx&&o.right>r.left-kx;
      if(yAra){var bos=o.left>=r.right?o.left-r.right:(o.right<=r.left?r.left-o.right:-1);if(bos>=0&&bos/2<kx){kx=bos/2;kisit=true;}}
      if(xAra){var bosy=o.top>=r.bottom?o.top-r.bottom:(o.bottom<=r.top?r.top-o.bottom:-1);if(bosy>=0&&bosy/2<ky){ky=bosy/2;kisit=true;}}
    }
    if(cs.position==='static')e.style.position='relative';
    e.classList.add('dk');e.style.setProperty('--dkx',kx.toFixed(1));e.style.setProperty('--dky',ky.toFixed(1));
    if(kisit&&(kx<gx-1||ky<gy-1))RAPOR.push({ekran:ekran(e),el:ad(e),metin:(e.innerText||e.title||'').trim().slice(0,24),w:Math.round(r.width),h:Math.round(r.height),elde:Math.round(r.width+2*kx)+'x'+Math.round(r.height+2*ky)});
  });
}
var t=null;function planla(){clearTimeout(t);t=setTimeout(tara,350);}
window.dokunmaRapor=function(){tara();return RAPOR;};
document.addEventListener('DOMContentLoaded',function(){tara();new MutationObserver(function(ml){for(var i=0;i<ml.length;i++){if(ml[i].addedNodes.length){planla();return;}}}).observe(document.body,{childList:true,subtree:true});document.addEventListener('click',planla,true);});
})();
</script>
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
