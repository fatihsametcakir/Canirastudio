"""Aşağı çekip yenileme marka animasyonu (Fatih 14 Aralık; teknik adı: branded pull-to-refresh): eski düz '↻' göstergesi yerine
cam daire içinde altın halka; aşağı çektikçe halka saat yönünde dolar (stroke-dashoffset), ortadaki altın elmas büyür; eşik
geçilince halka tam dolup hafif ışır ('bırak' anı); bırakınca halka dönerek (yükleniyor) sayfa yenilenir. Artık YALNIZCA iOS değil,
Android dahil tüm dokunmatik cihazlarda bizim gösterge çalışır; tarayıcının kendi çekip-yenile göstergesi kapatılır
(`overscroll-behavior-y:contain`), böylece tek ve markalı gösterge. Pencere/menü açıkken, form alanında, iç kaydırma alanı
yukarıda değilken ve yatay kaydırmada çalışmaz (eski kurallar). Yalnızca görünüm/gezinme."""
CSS = """<style id="marka-yenile-css">
html,body{overscroll-behavior-y:contain}
#ptr-gosterge{width:44px!important;height:44px!important;font-size:0!important;background:color-mix(in srgb,var(--surface) 82%,transparent)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid #d9ac5266!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 8px 20px -8px #000000b0!important}
#ptr-gosterge svg{width:34px;height:34px;display:block;overflow:visible}
#ptr-gosterge .pr-iz{fill:none;stroke:color-mix(in srgb,#d9ac52 22%,transparent);stroke-width:2.4}
#ptr-gosterge .pr-dolu{fill:none;stroke:url(#prAltin);stroke-width:2.6;stroke-linecap:round;stroke-dasharray:88;stroke-dashoffset:calc(88 - 88 * var(--pr,0));transform:rotate(-90deg);transform-origin:17px 17px}
#ptr-gosterge .pr-elmas{fill:url(#prAltin);transform-origin:17px 17px;transform:scale(calc(.35 + .65 * var(--pr,0))) rotate(45deg)}
#ptr-gosterge.hazir{box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 0 0 3px #d9ac5226,0 0 18px #d9ac5255,0 8px 20px -8px #000000b0!important}
#ptr-gosterge.don .pr-dolu{stroke-dasharray:30 58;animation:prDon .75s linear infinite}
@keyframes prDon{from{transform:rotate(-90deg)}to{transform:rotate(270deg)}}
#ptr-gosterge.don span{animation:none!important}
@media(prefers-reduced-motion:reduce){#ptr-gosterge.don .pr-dolu{animation:none}}
</style>
"""
SVG = "'<svg viewBox=\"0 0 34 34\" aria-hidden=\"true\"><defs><linearGradient id=\"prAltin\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f8e7ae\"/><stop offset=\".45\" stop-color=\"#d9ac52\"/><stop offset=\"1\" stop-color=\"#b0842f\"/></linearGradient></defs><circle class=\"pr-iz\" cx=\"17\" cy=\"17\" r=\"14\"/><circle class=\"pr-dolu\" cx=\"17\" cy=\"17\" r=\"14\"/><rect class=\"pr-elmas\" x=\"13.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.2\"/></svg>'"
R = [
 ("    if(!ios||!standalone)return;\n    const g=document.createElement('div');g.id='ptr-gosterge';g.innerHTML='<span>↻</span>';document.body.appendChild(g);",
  "    if(!('ontouchstart' in window))return; /* artık tüm dokunmatik cihazlarda (tarayıcının kendi göstergesi overscroll ile kapalı) */\n    const g=document.createElement('div');g.id='ptr-gosterge';g.innerHTML="+SVG+";document.body.appendChild(g);"),
 ("    const koy=d=>{g.style.opacity=Math.min(1,d/ESIK);g.style.transform='translate(-50%,'+(Math.min(d,ESIK*1.3)-70)+'px) rotate('+(d*3)+'deg)';};",
  "    const koy=d=>{const q=Math.min(1,d/(ESIK*0.8));g.style.opacity=Math.min(1,d/(ESIK*0.5));g.style.setProperty('--pr',q.toFixed(3));g.classList.toggle('hazir',q>=1);g.style.transform='translate(-50%,'+(Math.min(d,ESIK*1.3)-70)+'px)';};"),
 ("    const bitir=()=>{g.style.transition='transform .25s,opacity .25s';g.style.opacity=0;g.style.transform='translate(-50%,-70px)';g.classList.remove('don');mesgul=false;};",
  "    const bitir=()=>{g.style.transition='transform .25s,opacity .25s';g.style.opacity=0;g.style.transform='translate(-50%,-70px)';g.classList.remove('don','hazir');g.style.setProperty('--pr','0');mesgul=false;};"),
]
def uygula(s):
    for a,b in R:
        assert s.count(a)==1, a[:60]
        s=s.replace(a,b)
    return s.replace('</head>', CSS+'</head>', 1)
