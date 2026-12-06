CSS = r'''
/* ── Yazı boyutu ayarı (Hamburger → Uygulama → Tema): varsayılan Normal ── */
:root{--yz:1}
.page,.drawer-body>*,.sheet,.confirm-sheet{zoom:var(--yz)}
.page,.sheet,.confirm-sheet,.drawer-body{--vh:calc(var(--vh0,1vh)/var(--yz))}
.yz-blok{margin:0 0 14px}
.yz-et{font-size:12.5px;color:var(--text2);margin:0 2px 6px;letter-spacing:.04em;text-transform:uppercase}
.yz-blok{zoom:calc(1/var(--yz))}
#tema-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}
#tema-grid>*{min-width:0}
.yz-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:var(--bosluk)}
.yz-seg button{height:46px;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--sade-g) 9%,var(--surface));border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2));color:var(--text2);font-weight:600;cursor:pointer;padding:0 2px;line-height:1.1}
.yz-seg button[data-v="0.92"]{font-size:12px}.yz-seg button[data-v="1"]{font-size:14px}.yz-seg button[data-v="1.12"]{font-size:16px}.yz-seg button[data-v="1.25"]{font-size:18px}
.yz-seg button.aktif{background:color-mix(in srgb,var(--b-dk) 30%,var(--surface));border-color:var(--b-dk-k);color:var(--text)}
'''
JS = r'''
<script>
(function(){
var KEY='yazi_boyutu',L=function(tr,en,ru){return (typeof LANG!=='undefined'&&LANG==='en')?en:(LANG==='ru'?ru:tr);};
function vh0(){try{var h=(window.visualViewport&&window.visualViewport.height)||window.innerHeight;document.documentElement.style.setProperty('--vh0',(h/100)+'px');}catch(e){}}
vh0();window.addEventListener('resize',vh0);window.addEventListener('orientationchange',vh0);if(window.visualViewport)window.visualViewport.addEventListener('resize',vh0);
function uygula(v){document.documentElement.style.setProperty('--yz',String(v));
  var b=document.querySelectorAll('.yz-seg button');for(var i=0;i<b.length;i++)b[i].classList.toggle('aktif',b[i].getAttribute('data-v')===String(v));}
var v='1';try{v=localStorage.getItem(KEY)||'1';}catch(e){}
if(['0.92','1','1.12','1.25'].indexOf(v)<0)v='1';
uygula(v);
function kur(){var g=document.getElementById('acc-tema');if(!g||document.getElementById('yz-blok'))return;
  var d=document.createElement('div');d.className='yz-blok';d.id='yz-blok';
  d.innerHTML='<div class="yz-et">'+L('Yazı boyutu','Text size','Размер текста')+'</div><div class="yz-seg">'
   +[['0.92',L('Küçük','Small','Мелкий')],['1',L('Normal','Normal','Обычный')],['1.12',L('Büyük','Large','Крупный')],['1.25',L('Çok büyük','Extra large','Очень крупный')]]
   .map(function(x){return '<button type="button" data-v="'+x[0]+'">'+x[1]+'</button>';}).join('')+'</div>';
  g.insertBefore(d,g.firstChild);
  d.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var n=b.getAttribute('data-v');try{localStorage.setItem(KEY,n);}catch(x){}uygula(n);});
  uygula(v);}
kur();
})();
</script>
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
