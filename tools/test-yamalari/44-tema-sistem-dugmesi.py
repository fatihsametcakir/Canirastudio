"""Tema -> Sistem düğmesi: yarı dolu daire simgesi yerine gece (ay) ve gündüz (güneş) noktalı simgelerinin çapraz (/) çizgiden
kesilip birleştirilmiş hali; sol-üst yarı koyu zemin + ay, sağ-alt yarı açık zemin + güneş, çizgide yumuşak geçiş.
'Sistem' etiketi düğmenin altında (anahtarın 'Koyu/Açık' etiketiyle aynı hizada). Yalnızca görünüm."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 44: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

CSS = """<style id="tema-sistem-css">
.tsw-sag{display:flex;flex-direction:column;align-items:center;gap:6px}
:root:root .tsw-sistem{position:relative;padding:0;overflow:hidden;display:block;border:1.5px solid #d9ac52a6;
  background:linear-gradient(135deg,#23252f 0%,#2e303c 36%,#d8d8de 64%,#f7f7f9 100%);
  box-shadow:inset 0 1px 0 #ffffff30,0 4px 12px -6px #000a}
:root:root .tsw-sistem.aktif{border-color:#34d399;box-shadow:0 0 0 1.5px #34d39966,0 0 18px -4px #34d399aa,inset 0 1px 0 #ffffff30}
:root[data-acik="1"]:root .tsw-sistem{border-color:#9a6f1ca0}
:root[data-acik="1"]:root .tsw-sistem.aktif{border-color:#15803d;box-shadow:0 0 0 1.5px #15803d55,0 0 18px -4px #15803d99,inset 0 1px 0 #ffffff60}
.tsw-sistem canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.tsw-sag.aktif .tsw-etiket{color:var(--green)}
:root[data-acik="1"] .tsw-sag.aktif .tsw-etiket{color:#15803d}
</style>
"""

def uygula(s):
    s = rep(s, """+'<button class="tsw-sistem" id="tsw-sistem" type="button" onclick="temaSistemTikla()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/></svg><span data-i18n="tema_sistem">'+t('tema_sistem')+'</span></button></div>';""",
      """+'<div class="tsw-sag" id="tsw-sag"><button class="tsw-sistem" id="tsw-sistem" type="button" onclick="temaSistemTikla()" title="'+t('tema_sistem')+'"><canvas id="tsw-sc" width="'+Math.round(76*dpr)+'" height="'+Math.round(76*dpr)+'"></canvas></button><div class="tsw-etiket" data-i18n="tema_sistem">'+t('tema_sistem')+'</div></div></div>';""")
    s = rep(s, "sw=$('tsw');S.lbl='';S.busy=false;S.id++;baglaSurukle(sw);setP(tp);",
      "sw=$('tsw');S.lbl='';S.busy=false;S.id++;baglaSurukle(sw);setP(tp);sisCiz();")
    s = rep(s, "var sb=$('tsw-sistem');if(sb)sb.classList.toggle('aktif',AKTİF_TEMA==='sistem');",
      "var sb=$('tsw-sistem');if(sb){sb.classList.toggle('aktif',AKTİF_TEMA==='sistem');var sg=$('tsw-sag');if(sg)sg.classList.toggle('aktif',AKTİF_TEMA==='sistem');}")
    s = rep(s, "window.renderTemaGrid=function(){",
      """function sisCiz(){
  var c=$('tsw-sc');if(!c)return;var ctx=c.getContext('2d'),W=c.width,alan=W*.7,cell=alan/N,o=(W-alan)/2;ctx.clearRect(0,0,W,W);
  function sm(a,b,x){var q=Math.max(0,Math.min(1,(x-a)/(b-a)));return q*q*(3-2*q);}
  function nokta(p,renk,al){if(al<=.01)return;ctx.globalAlpha=al;ctx.fillStyle=renk;ctx.beginPath();ctx.arc(o+(p[0]+.5)*cell,o+(p[1]+.5)*cell,cell*.4,0,6.2832);ctx.fill();}
  AY.forEach(function(p){var u=(p[0]+p[1])/(2*(N-1));nokta(p,'#e9eaf5',1-sm(.42,.58,u));});
  GUNES.forEach(function(p){var u=(p[0]+p[1])/(2*(N-1));nokta(p,'#26262e',sm(.42,.58,u));});
  ctx.globalAlpha=1;
}
window.renderTemaGrid=function(){""")
    i = s.index('</head>')
    return s[:i] + CSS + s[i:]
