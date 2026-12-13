"""Kaydırınca küçülen büyük başlık (collapsing large title; Fatih 13 Aralık; yalnızca görünüm, test'te onay bekler): ana sekmelerde (Ana Sayfa, Öğrenciler, Sınıflar,
Özel Dersler, Ödemeler, Raporlar) sayfanın tepesinde büyük başlık durur; aşağı kaydırdıkça solup küçülür, aynı anda üst çubukta marka yazısının yerine küçük sayfa başlığı belirir
(çapraz geçiş). Başlık metni alt menü etiketinden okunur (dil değişince kendiliğinden çevrilir). Hesap/veri değişmez."""
JS = r"""
<style id="bb-stil">
.bb-baslik{font-family:'Cormorant Garamond','Fraunces',serif;font-weight:700;font-size:30px;line-height:1.1;letter-spacing:.01em;color:var(--text);padding:2px 2px 6px;margin:0 0 var(--bosluk,4px);white-space:nowrap;overflow:hidden;text-overflow:clip;transform-origin:left center;will-change:transform,opacity;}
.bb-yigin{display:grid;align-items:center;min-width:0;}
.bb-yigin>*{grid-area:1/1;}
.bb-mini{font-family:'Cormorant Garamond','Fraunces',serif;font-weight:700;font-size:17px;letter-spacing:.03em;line-height:1.1;color:var(--text);white-space:nowrap;opacity:0;pointer-events:none;will-change:opacity,transform;}
</style>
<script id="bb-js">
(function(){
  var SAYFALAR=['anasayfa','ogrenciler','siniflar','ozel','odemeler','gelirgider'];
  var yigin=null,mini=null,marka=null,raf=0;
  function kur(){
    if(yigin)return true;
    marka=document.querySelector('#topbar-brand .topbar-title');if(!marka||!marka.parentNode)return false;
    yigin=document.createElement('span');yigin.className='bb-yigin';
    marka.parentNode.insertBefore(yigin,marka);yigin.appendChild(marka);
    mini=document.createElement('div');mini.className='bb-mini';mini.setAttribute('aria-hidden','true');yigin.appendChild(mini);
    return true;
  }
  function metin(p){var e=document.getElementById('navlbl-'+p);return e?(e.textContent||'').trim():'';}
  function baslikEkle(){
    SAYFALAR.forEach(function(p){
      var pg=document.getElementById('pg-'+p);if(!pg)return;
      var b=null;for(var i=0;i<pg.children.length;i++){if(pg.children[i].classList.contains('bb-baslik')){b=pg.children[i];break;}}
      var m=metin(p);
      if(!b){b=document.createElement('div');b.className='bb-baslik';b.setAttribute('role','heading');b.setAttribute('aria-level','1');pg.insertBefore(b,pg.firstChild);}
      else if(pg.firstChild!==b){pg.insertBefore(b,pg.firstChild);}
      if(m&&b.textContent!==m)b.textContent=m;
    });
  }
  function guncelle(){
    raf=0;if(!kur())return;
    var aktif=document.querySelector('.page.active>.bb-baslik');
    var y=window.pageYOffset||document.documentElement.scrollTop||0;
    if(!aktif){marka.style.opacity='';marka.style.transform='';mini.style.opacity='0';return;}
    var p=Math.max(0,Math.min(1,y/44));
    aktif.style.opacity=String(1-p);
    aktif.style.transform=p>0?'translateY('+(-p*8).toFixed(1)+'px) scale('+(1-.2*p).toFixed(3)+')':'';
    var m=aktif.textContent;if(mini.textContent!==m)mini.textContent=m;
    mini.style.opacity=String(p);mini.style.transform=p<1?'translateY('+((1-p)*7).toFixed(1)+'px)':'';
    marka.style.opacity=String(1-p);marka.style.transform=p>0?'translateY('+(-p*7).toFixed(1)+'px)':'';
  }
  function iste(){if(!raf)raf=requestAnimationFrame(guncelle);}
  window.addEventListener('scroll',iste,{passive:true});
  window.addEventListener('resize',iste,{passive:true});
  function hepsi(){try{baslikEkle();}catch(e){}iste();}
  var sp=window.showPage;
  if(typeof sp==='function')window.showPage=function(){var r=sp.apply(this,arguments);hepsi();return r;};
  // Dil değişince / sayfa içeriği yeniden çizilince başlık metni ve yeri korunur
  try{
    var mo=new MutationObserver(function(){hepsi();});
    SAYFALAR.forEach(function(p){var pg=document.getElementById('pg-'+p);if(pg)mo.observe(pg,{childList:true});});
    document.querySelectorAll('.nav-label').forEach(function(e){mo.observe(e,{childList:true,characterData:true,subtree:true});});
  }catch(e){}
  hepsi();setTimeout(hepsi,600);setTimeout(hepsi,2000);
})();
</script>
"""
def uygula(s):
    assert 'id="bb-js"' not in s
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
