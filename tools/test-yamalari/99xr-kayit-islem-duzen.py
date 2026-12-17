"""Kayıt İşlemleri penceresi (Fatih 17 Aralık 20:29; yalnızca arayüz, hesap/veri değişmez; teknik adı: accordion / toggle switch + confirmation step):
(1) 'Ödeme Ekle' düğmesi kaldırıldı. (2) 'Hak düzeltme' kapalı kart (başlık + standart ok; açılınca uyarı ve +1/−1). (3) 'Kayıt türü' tema anahtarı gibi kaydırılır/dokunulur anahtar;
bırakınca değişiklik varsa mevcut onay penceresi sorulur, vazgeçilirse anahtar eski yerine döner."""
CSS = r"""
<style id="ki-duzen-css">
#m-kayit-islem .ki-kart{border:1.5px solid #d9ac5266;border-radius:var(--radius-sm);background:var(--surface2);padding:10px;margin-bottom:var(--bosluk)!important;}
#m-kayit-islem .ki-kart-bas{display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;min-height:28px;}
#m-kayit-islem .ki-kart-bas .ki-baslik{margin:0;}
#m-kayit-islem .ki-kart-govde{display:none;margin-top:8px;}
#m-kayit-islem .ki-kart.acik .ki-kart-govde{display:block;}
#m-kayit-islem .ki-kart-govde .ki-uyari{margin-bottom:var(--bosluk);}
.kt-sw{position:relative;height:46px;border-radius:14px;border:1.5px solid color-mix(in srgb,var(--text) 16%,var(--border2));background:var(--bg);box-shadow:inset 0 2px 6px #0000004d;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none;outline:none;-webkit-tap-highlight-color:transparent;margin:6px 0 4px;}
.kt-sw:active{cursor:grabbing}
.kt-sw:focus-visible{box-shadow:0 0 0 2px var(--accent)}
.kt-l{position:absolute;top:0;bottom:0;width:50%;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:var(--text3);white-space:nowrap;overflow:hidden;padding:0 6px;box-sizing:border-box;pointer-events:none;}
.kt-l.a{left:0}.kt-l.b{right:0}
.kt-knob{position:absolute;top:3px;bottom:3px;left:calc(3px + var(--p,0)*(50% - 1px));width:calc(50% - 5px);border-radius:11px;box-sizing:border-box;pointer-events:none;display:flex;align-items:center;justify-content:center;padding:0 6px;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;
  border:1.5px solid var(--cyan);color:var(--cyan);background:color-mix(in srgb,var(--cyan) 18%,var(--surface2));box-shadow:0 3px 8px -3px #0008,inset 0 1px 0 #ffffff1f;will-change:left;}
.kt-sw.kt-tek .kt-knob{border-color:var(--purple);color:var(--purple);background:color-mix(in srgb,var(--purple) 18%,var(--surface2));}
:root[data-acik="1"] .kt-sw{box-shadow:inset 0 2px 5px #00000024;}
:root[data-acik="1"] .kt-knob{color:color-mix(in srgb,var(--cyan) 70%,#000);}
:root[data-acik="1"] .kt-sw.kt-tek .kt-knob{color:color-mix(in srgb,var(--purple) 70%,#000);}
.kt-not{font-size:11.5px;color:var(--text3);line-height:1.3;}
</style>
"""
JS = r"""
<script id="ki-duzen-js">
(function(){
function setP(sw,p){
  sw.style.setProperty('--p',p);sw._p=p;var tek=p>.5;sw.classList.toggle('kt-tek',tek);
  var kt=sw.querySelector('.kt-ktxt');var v=tek?sw.dataset.b:sw.dataset.a;if(kt&&kt.textContent!==v)kt.textContent=v;
}
function anim(sw,to,cb){
  var from=sw._p,id=(sw._id=(sw._id||0)+1);
  var rm=false;try{rm=window.matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(e){}
  if(rm||from===to){setP(sw,to);if(cb)cb();return;}
  var t0=performance.now(),D=220+Math.abs(to-from)*200;
  (function kare(now){if(id!==sw._id)return;var q=Math.min(1,(now-t0)/D),e=1-Math.pow(1-q,3);setP(sw,from+(to-from)*e);if(q<1)requestAnimationFrame(kare);else if(cb)cb();})(t0);
}
function onay(sw,orig){
  sw._bekle=true;window.__ktOk=0;
  var m=document.getElementById('m-confirm');
  var ob=new MutationObserver(function(){
    if(!m.classList.contains('open')){ob.disconnect();setTimeout(function(){sw._bekle=false;if(!window.__ktOk&&document.body.contains(sw))anim(sw,orig);},0);}
  });
  ob.observe(m,{attributes:true,attributeFilter:['class']});
  try{kayitTipDegistir();}catch(e){ob.disconnect();sw._bekle=false;anim(sw,orig);}
}
function bitir(sw,tgt){
  var orig=+sw.dataset.p;
  if(tgt===orig){anim(sw,orig);return;}
  anim(sw,tgt,function(){onay(sw,orig);});
}
var kok=document.getElementById('m-kayit-islem-content');if(!kok)return;
kok.addEventListener('pointerdown',function(e){
  var sw=e.target.closest&&e.target.closest('.kt-sw');if(!sw||sw._bekle||e.button>0)return;
  sw._id=(sw._id||0)+1;
  var W=sw.clientWidth/2-1;sw._d={x0:e.clientX,p0:sw._p||0,W:W,moved:false,lx:e.clientX,lt:performance.now(),v:0};
  try{sw.setPointerCapture(e.pointerId);}catch(x){}
});
kok.addEventListener('pointermove',function(e){
  var sw=e.target.closest&&e.target.closest('.kt-sw');if(!sw||!sw._d)return;var d=sw._d,dx=e.clientX-d.x0;
  if(Math.abs(dx)>3)d.moved=true;if(!d.moved)return;
  var n=performance.now(),dt=n-d.lt;if(dt>0){d.v=.6*d.v+.4*((e.clientX-d.lx)/dt);d.lx=e.clientX;d.lt=n;}
  setP(sw,Math.max(0,Math.min(1,d.p0+dx/d.W)));
});
function son(e,iptal){
  var sw=e.target.closest&&e.target.closest('.kt-sw');if(!sw||!sw._d)return;var d=sw._d;sw._d=null;
  try{sw.releasePointerCapture(e.pointerId);}catch(x){}
  var tgt;
  if(iptal)tgt=sw._p>.5?1:0;
  else if(!d.moved)tgt=d.p0<.5?1:0;
  else tgt=Math.abs(d.v)>.4?(d.v>0?1:0):(sw._p>.5?1:0);
  bitir(sw,tgt);
}
kok.addEventListener('pointerup',function(e){son(e,false);});
kok.addEventListener('pointercancel',function(e){son(e,true);});
kok.addEventListener('keydown',function(e){
  var sw=e.target.closest&&e.target.closest('.kt-sw');if(!sw||sw._bekle)return;var k=e.key,tgt=null,o=+sw.dataset.p;
  if(k==='Enter'||k===' ')tgt=o?0:1;else if(k==='ArrowRight')tgt=1;else if(k==='ArrowLeft')tgt=0;
  if(tgt!==null){e.preventDefault();bitir(sw,tgt);}
});
window.kiKartAc=function(b){var k=b.closest('.ki-kart');if(!k)return;var a=k.classList.toggle('acik');var c=k.querySelector('.odeme-sinif-chevron');if(c)c.classList.toggle('open',a);};
})();
</script>
"""
def uygula(s):
    # 1-3) HTML: Hak düzeltme (kapalı kart, Ödeme Ekle yok) + Kayıt türü anahtarı
    bas = '    <div style="border:1.5px solid #d9ac5266;border-radius:var(--radius-sm);background:var(--surface2);padding:10px;margin-bottom:14px;">\n      <div class="ki-baslik">Hak düzeltme</div>'
    son = '    <div class="divider"></div>\n    ${tasHTML}'
    i = s.index(bas); j = s.index(son, i)
    assert s.count(bas) == 1 and j - i < 3000
    yeni = r"""    <div class="ki-kart" id="ki-hak-kart">
      <div class="ki-kart-bas" onclick="kiKartAc(this)"><div class="ki-baslik">${L3('Hak düzeltme','Adjust lessons','Корректировка уроков')}</div><span class="odeme-sinif-chevron">›</span></div>
      <div class="ki-kart-govde">
        <div class="ki-uyari">⚠ Bu butonlar yalnızca hata düzeltmek içindir. Ders eklemek için ödeme girin (paket ya da tek ders).</div>
        <div style="display:flex;gap:6px;align-items:center;">
          <button class="btn btn-green btn-sm" style="flex:1;padding:6px 10px;font-size:12.5px;" onclick="hakDuzeltOnay(1)">＋1 Hak</button>
          <button class="btn btn-ghost btn-sm" style="flex:1;padding:6px 10px;font-size:12.5px;" onclick="hakDuzeltOnay(-1)">－1 Hak</button>
        </div>
      </div>
    </div>
    <div class="ki-kart">
      <div class="ki-baslik">${L3('Kayıt türü','Enrollment type','Тип записи')}</div>
      <div class="kt-sw${k.tip==='paket'?'':' kt-tek'}" id="kt-sw" role="switch" tabindex="0" aria-checked="${k.tip==='paket'?'false':'true'}" data-p="${k.tip==='paket'?0:1}" data-a="${L3('4 Haftalık Paket','4-Week Package','4-недельный пакет')}" data-b="${L3('Tek Ders','Single Lesson','Разовое занятие')}" style="--p:${k.tip==='paket'?0:1}">
        <span class="kt-l a">${L3('4 Haftalık Paket','4-Week Package','4-недельный пакет')}</span><span class="kt-l b">${L3('Tek Ders','Single Lesson','Разовое занятие')}</span>
        <span class="kt-knob"><span class="kt-ktxt">${k.tip==='paket'?L3('4 Haftalık Paket','4-Week Package','4-недельный пакет'):L3('Tek Ders','Single Lesson','Разовое занятие')}</span></span>
      </div>
      <div class="kt-not">${L3('Kaydırın ya da dokunun; değişiklik onayınızla yapılır.','Swipe or tap; the change is made after you confirm.','Проведите или нажмите; изменение — после подтверждения.')}</div>
    </div>
"""
    s = s[:i] + yeni + s[j:]
    # sıra: Sınıf taşıma (kapalı kart) > Hak düzeltme > Kayıt türü > Dondur > Pasife Al
    assert s.count("    ${dondurBtn}\n"+bas) == 0 or True
    a1 = "    ${dondurBtn}\n    <div class=\"ki-kart\" id=\"ki-hak-kart\">"
    assert s.count(a1) == 1
    s = s.replace(a1, "    ${tasHTML}\n    <div class=\"ki-kart\" id=\"ki-hak-kart\">")
    assert s.count(son) == 1
    s = s.replace(son, '    <div class="divider"></div>\n    ${dondurBtn}')
    t0 = s.index("const tasHTML=")
    t1 = s.index("\n", t0)
    yeniTas = r"""const tasHTML=(diger.length||digerSubeSinifleri().length)?`<div class="ki-kart" id="ki-tasi-kart"><div class="ki-kart-bas" onclick="kiKartAc(this)"><div class="ki-baslik">Taşınacak Sınıf</div><span class="odeme-sinif-chevron">›</span></div><div class="ki-kart-govde"><div class="field"><select id="ki-sinif" onchange="document.getElementById('ki-tasi-btn').disabled=!this.value"><option value="" selected>Sınıf seçin…</option>${buSubeSecenekHtml(diger)}${digerSubeSecenekHtml()}</select></div><button class="btn btn-purple" id="ki-tasi-btn" disabled style="width:100%;" onclick="tasiKayit()">Bu Sınıfa Taşı →</button></div></div>`:'';"""
    s = s[:t0] + yeniTas + s[t1:]
    # onay kabul edildiğinde anahtar geri dönmesin
    a = "{...x,tip:yeni,paketeGecis:(yeni==='paket'?bugunTarih():null)});"
    assert s.count(a) == 1
    k0 = s.index("const yeni=k.tip==='paket'?'tekders':'paket';")
    ac = s.index("async()=>{\n    setSyncing(true);", k0)
    assert ac - k0 < 1200
    s = s[:ac] + "async()=>{window.__ktOk=1;\n    setSyncing(true);" + s[ac+len("async()=>{\n    setSyncing(true);"):]
    k = s.rindex('</body>')
    return s[:k] + CSS + JS + s[k:]
