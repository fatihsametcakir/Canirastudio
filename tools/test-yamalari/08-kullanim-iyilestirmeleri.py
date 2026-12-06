CSS = r'''
/* ── Bildirimler: bekleyen iş özeti, boş ekran, geri al çubuğu; bildirim ayrıntı pencereleri sade kart standardında ── */
#bildirimler-sayfa-content .bld-ozet{display:grid;grid-template-columns:1fr 1fr;gap:var(--bosluk);margin-bottom:10px}
#bildirimler-sayfa-content .bld-chip{min-width:0;min-height:46px;padding:0 14px;border-radius:var(--kart-r);background:color-mix(in srgb,var(--b-dk) 18%,var(--surface));border:1px solid var(--b-dk-k);color:var(--text);font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}
#bildirimler-sayfa-content .bld-chip b{font-size:16px;color:var(--text)}
#bildirimler-sayfa-content .bld-tamam{grid-column:1/-1;min-height:44px;border-radius:var(--kart-r);background:color-mix(in srgb,var(--b-ok) 14%,var(--surface));border:1px solid color-mix(in srgb,var(--b-ok-k) 55%,var(--border2));color:var(--text2);font-size:14px;display:flex;align-items:center;justify-content:center}
#bildirimler-sayfa-content .empty::before{content:"✓";display:flex;align-items:center;justify-content:center;width:52px;height:52px;margin:0 auto 12px;border-radius:50%;border:1px solid var(--border2);background:color-mix(in srgb,var(--sade-g) 12%,var(--surface));color:var(--text3);font-size:24px}
.bld-geri{position:fixed;left:12px;right:12px;bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:2147482000;display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;border-radius:var(--kart-r);background:var(--surface);border:1px solid var(--border2);border-left:4px solid var(--b-no-k);box-shadow:0 6px 18px #0006;color:var(--text);font-size:14.5px}
.bld-geri span{flex:1}
.bld-geri button{height:40px;padding:0 16px;border-radius:var(--radius-sm);background:var(--b-nt);border:1px solid var(--b-nt-k);color:var(--text);font-weight:700;font-size:14.5px;cursor:pointer}
#m-bld-detay{--bdm-x:0}
#m-bld-detay .bd-hero{--bdm:color-mix(in srgb,var(--bd-c) 56%,var(--sade-g));border-radius:var(--kart-r)!important;background:color-mix(in srgb,var(--bdm) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--bdm) 26%,var(--border2))!important;border-left:4px solid var(--bdm)!important;margin-bottom:var(--bosluk)!important}
#m-bld-detay .bd-emoji{border-radius:12px!important;background:color-mix(in srgb,var(--bdm) 16%,transparent)!important}
#m-bld-detay .bd-hero-baslik{color:var(--text)!important;font-size:18px!important}
#m-bld-detay .bd-hero-alt{font-size:13px!important}
#m-bld-detay .bd-kart{border:1px solid var(--border2)!important;border-radius:var(--kart-r)!important;background:color-mix(in srgb,var(--sade-g) 7%,var(--surface))!important;margin-bottom:var(--bosluk)!important;padding:4px 14px!important}
#m-bld-detay .bd-baslik{color:var(--text2)!important;font-size:12.5px!important;text-transform:uppercase;letter-spacing:.06em;margin:14px 4px 6px!important}
#m-bld-detay .bd-bos{border:1px dashed var(--border2)!important;border-radius:var(--kart-r)!important}
#m-bld-detay .bd-bilgi-deg{font-size:15px!important}
#m-bld-detay .bd-bilgi-et{font-size:12px!important}
#m-bld-detay .form-actions .btn{border:1px solid var(--border2)!important;border-radius:var(--radius-sm)!important}
'''
JS = r'''
<script>
(function(){
var L=function(tr,en,ru){return (typeof LANG!=='undefined'&&LANG==='en')?en:(LANG==='ru'?ru:tr);};
/* 1) Bekleyen iş özeti: çanın en üstünde dokunulabilir kısa liste */
var _ba=window.bildirimlerAc;
var PEND=null;
if(_ba)window.bildirimlerAc=async function(){
  var ozetOn={};try{ozetOn.odeme=bildirimYeniSayi('odeme');ozetOn.ogrenci=bildirimYeniSayi('ogrenci');}catch(e){}
  var r=await _ba.apply(this,arguments);
  try{var c=document.getElementById('bildirimler-sayfa-content');if(c){
    var not=(typeof _NOTIF_N!=='undefined'?_NOTIF_N:0)+(typeof _NOTIF_B!=='undefined'?_NOTIF_B:0),onay=(typeof _NOTIF_O!=='undefined'?_NOTIF_O:0);
    var ch=[];
    if(onay>0)ch.push(['onay','<b>'+onay+'</b> '+L('onay bekliyor','awaiting approval','ожидают одобрения')]);
    if(not>0)ch.push(['notlar','<b>'+not+'</b> '+L('yeni not','new notes','новых заметок')]);
    if(ozetOn.odeme>0)ch.push(['odeme','<b>'+ozetOn.odeme+'</b> '+L('yeni ödeme','new payments','новых платежей')]);
    if(ozetOn.ogrenci>0)ch.push(['ogrenci','<b>'+ozetOn.ogrenci+'</b> '+L('yeni öğrenci','new students','новых учеников')]);
    var d=document.createElement('div');d.className='bld-ozet';
    d.innerHTML=ch.length?ch.map(function(x){return '<button type="button" class="bld-chip" onclick="bildirimlerAc(\''+x[0]+'\')">'+x[1]+'</button>';}).join(''):'<div class="bld-tamam">'+L('Bekleyen iş yok ✓','Nothing pending ✓','Нет ожидающих дел ✓')+'</div>';
    c.insertBefore(d,c.firstElementChild.nextSibling);
    if(PEND){var b=c.querySelector('[onclick*="'+PEND.id+'"][onclick*="reddet"]');var k=b&&b.closest('.portal-not-item');if(k)k.style.display='none';}
  }}catch(e){}
  return r;};
/* 3) Reddet: 5 saniye geri alma süresi (süre dolunca ya da ekrandan çıkılınca işlem yapılır) */
var _ok=window.onayKarar;
function bitir(){if(!PEND)return;var p=PEND;PEND=null;clearTimeout(p.t);if(p.el)p.el.remove();try{_ok(p.id,'reddet');}catch(e){}}
if(_ok){window.onayKarar=function(id,karar){
  if(karar!=='reddet')return _ok.apply(this,arguments);
  bitir();
  var b=document.querySelector('[onclick*="'+id+'"][onclick*="reddet"]');var k=b&&b.closest('.portal-not-item');if(k)k.style.display='none';
  var el=document.createElement('div');el.className='bld-geri';
  el.innerHTML='<span>'+L('Talep reddedildi','Request rejected','Запрос отклонён')+'</span><button type="button">'+L('Geri al','Undo','Отменить')+'</button>';
  el.querySelector('button').onclick=function(){if(!PEND)return;clearTimeout(PEND.t);PEND.el.remove();PEND=null;if(k)k.style.display='';};
  document.body.appendChild(el);
  PEND={id:id,el:el,t:setTimeout(bitir,5000)};
  return Promise.resolve();};
  document.addEventListener('visibilitychange',function(){if(document.hidden)bitir();});
  window.addEventListener('pagehide',bitir);}
})();
</script>
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
