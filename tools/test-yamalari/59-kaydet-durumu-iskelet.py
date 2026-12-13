"""TEST (Fatih 13 Aralık, premium his 2. ve 3. madde; onaylanınca index.html sonuna işlenir, dosya silinir). Yalnızca görünüm; hesap/veri değişmez.
(2) Kaydet düğmesinin duruma dönüşmesi (button state morph / loading-to-success): çift basma kilidi (`sar`) olan kayıt düğmesine basınca yazı yerine
    küçük dönen halka (düğme genişliği sabit), kayıt bitip pencere kapanacağı anda yeşil ✓ (≈420 ms görünür, sonra pencere kapanır); hata/uyarıyla
    kapanmadıysa düğme eski haline döner. Hareket azaltmada halka yerine "…" (dönme yok).
(3) İskelet yükleme (skeleton screen): giriş sonrası veri gelene kadar 'Yükleniyor' çarkı yerine üst çubuk, kartlar ve alt menünün soluk iskeleti
    (animasyonsuz sabit bloklar; yanıp sönme/parıldama yok); veri gelince 250 ms'de solarak kalkar. Açılış ekranına (splash) dokunmaz."""
JS = r"""
<style id="km-isk-css">
/* ── Kaydet düğmesi durumu ── */
button.kaydediliyor.km-yuk{opacity:1!important;cursor:default}
.km-spin{display:inline-block;width:16px;height:16px;border-radius:50%;border:2px solid color-mix(in srgb,currentColor 28%,transparent);border-top-color:currentColor;animation:kmDon .7s linear infinite;vertical-align:middle}
@keyframes kmDon{to{transform:rotate(360deg)}}
button.km-ok{background:color-mix(in srgb,var(--green) 72%,var(--bg))!important;border-color:var(--green)!important;color:var(--bg)!important;opacity:1!important;box-shadow:none!important}
.km-tik{display:inline-block;font-weight:800;font-size:1.15em;line-height:1;animation:kmTik .26s cubic-bezier(.34,1.56,.64,1) both}
@keyframes kmTik{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion:reduce){.km-spin{animation:none;border-color:transparent;width:auto;height:auto}.km-spin::before{content:"…";font-weight:800}.km-tik{animation:none}}
/* ── İskelet yükleme ── */
#iskelet{position:fixed;inset:0;z-index:1000;background:var(--bg);opacity:1;transition:opacity .25s ease;pointer-events:none}
#iskelet.kapan{opacity:0}
#iskelet .is-kap{max-width:480px;margin:0 auto;position:relative;height:100%}
#iskelet .is-blok{background:color-mix(in srgb,var(--text) 7%,var(--surface));border:1px solid color-mix(in srgb,var(--text) 11%,transparent);border-radius:var(--radius)}
#iskelet .is-ust{position:absolute;top:max(10px,calc(env(safe-area-inset-top) + 4px));left:10px;right:10px;max-width:456px;margin:0 auto;height:56px;border-radius:999px}
#iskelet .is-alt{position:absolute;bottom:max(12px,calc(env(safe-area-inset-bottom) - 6px));left:10px;right:10px;max-width:456px;margin:0 auto;height:68px;border-radius:999px}
#iskelet .is-ic{position:absolute;left:14px;right:14px;top:calc(70px + env(safe-area-inset-top) + 8px);display:flex;flex-direction:column;gap:var(--bosluk)}
#iskelet .is-iki{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-bottom:10px}
#iskelet .is-iki .is-blok{height:68px}
#iskelet .is-baslik{height:14px;width:42%;border-radius:7px;margin:8px 2px 6px}
#iskelet .is-kart{height:132px;margin-bottom:10px}
#iskelet .is-satir{height:46px}
</style>
<script id="km-isk-js">
(function(){
  if(window.__kmIsk)return;window.__kmIsk=1;
  var azalt=false;try{azalt=matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
  /* ===== (2) Kaydet düğmesi ===== */
  var SON=new WeakSet();var AKT=null; /* {btn, html, w, bitti, modal} */
  function modalDe(btn){var o=btn.closest&&btn.closest('.overlay');return o?o.id:null;}
  function basla(btn){
    if(AKT&&AKT.btn===btn)return;
    if(AKT)geri(AKT);
    var r=btn.getBoundingClientRect();
    AKT={btn:btn,html:btn.innerHTML,w:btn.style.width,mw:btn.style.minWidth,bitti:false,modal:modalDe(btn)};
    btn.style.width=Math.round(r.width)+'px';btn.style.minWidth=Math.round(r.width)+'px';
    btn.classList.add('km-yuk');btn.setAttribute('aria-busy','true');
    btn.innerHTML='<span class="km-spin"></span>';
  }
  function geri(m){
    if(!m||!m.btn)return;var b=m.btn;
    b.classList.remove('km-yuk','km-ok');b.removeAttribute('aria-busy');
    b.innerHTML=m.html;b.style.width=m.w;b.style.minWidth=m.mw;
    if(AKT===m)AKT=null;
  }
  function basari(m){
    m.bitti=true;var b=m.btn;
    b.classList.remove('km-yuk');b.classList.add('km-ok');
    b.innerHTML='<span class="km-tik">✓</span>';
  }
  new MutationObserver(function(list){
    for(var i=0;i<list.length;i++){
      var m=list[i],t=m.target;
      if(!t||t.tagName!=='BUTTON')continue;
      var var_=t.classList.contains('kaydediliyor');
      if(!var_){SON.delete(t);}
      if(var_&&!SON.has(t)&&!(AKT&&AKT.btn===t))basla(t);
      else if(!var_&&AKT&&AKT.btn===t&&!AKT.bitti)geri(AKT); /* kayıt bitti ama pencere kapanmadı: uyarı/hata */
    }
  }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
  var cm=window.closeModal;
  if(typeof cm==='function')window.closeModal=function(id){
    var m=AKT;
    if(m&&!m.bitti&&m.modal&&m.modal===id){
      var el=document.getElementById(id);
      if(el&&el.contains(m.btn)){
        basari(m);var self=this,args=arguments;
        setTimeout(function(){cm.apply(self,args);SON.add(m.btn);geri(m);},azalt?120:420);
        return;
      }
    }
    return cm.apply(this,arguments);
  };
  /* ===== (3) İskelet yükleme ===== */
  var kapat;
  function iskeletAc(){
    if(document.getElementById('iskelet'))return;
    var d=document.createElement('div');d.id='iskelet';d.setAttribute('aria-hidden','true');
    var satirlar='';for(var i=0;i<5;i++)satirlar+='<div class="is-blok is-satir"></div>';
    d.innerHTML='<div class="is-kap"><div class="is-blok is-ust"></div>'
      +'<div class="is-ic"><div class="is-iki"><div class="is-blok"></div><div class="is-blok"></div></div>'
      +'<div class="is-blok is-kart"></div><div class="is-blok is-baslik"></div>'+satirlar+'</div>'
      +'<div class="is-blok is-alt"></div></div>';
    document.body.appendChild(d);
    var ld=document.getElementById('loading');
    var bitti=false;
    kapat=function(){
      if(bitti)return;bitti=true;
      try{ob.disconnect();}catch(e){}
      d.classList.add('kapan');setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d);},300);
    };
    var ob=new MutationObserver(function(){if(ld&&ld.style.display==='none')kapat();});
    if(ld)ob.observe(ld,{attributes:true,attributeFilter:['style']});
    setTimeout(kapat,15000); /* emniyet */
  }
  var sl=window.startListeners;
  if(typeof sl==='function')window.startListeners=function(){
    if(typeof PORTAL_OG_ID!=='undefined'&&PORTAL_OG_ID)return sl.apply(this,arguments);
    iskeletAc();
    return sl.apply(this,arguments);
  };
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
