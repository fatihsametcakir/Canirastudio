"""Premium görünüm paketi (Fatih'in isteği 13 Aralık; yalnızca görünüm, hesap/veri değişmez).
(1) SÜREKLİ KÖŞE (squircle / superellipse; CSS `corner-shape:squircle`): kart/pencere/panel köşeleri düz yay yerine yumuşak geçişli. Daire/hap/yuvarlak ok DEĞİŞMEZ (yalnızca dikdörtgen kutular). Desteklemeyen tarayıcıda eski köşe kalır (`@supports`).
(2) BAŞLIK YAZI TİPİ (typographic hierarchy): pencere başlığı, sınıf detayı adı, kart başlıkları açılış ekranındaki Cormorant Garamond; rakamlar ve gövde yazısı olduğu gibi (Fraunces). Sayfa büyük başlığı zaten Cormorant.
(3) PARA BİRİMİ TİPOGRAFİSİ (currency typography): büyük tutarlarda ₺ işareti küçük ve soluk (`.para-b`); metin içeriği aynı kalır (sayarak gelen rakam betiği bozulmaz).
(4) KENARDA SOLMA (edge fade mask): yatay kaydırılabilen ve gerçekten taşan alanlarda kaydırılabilen kenar yumuşakça solar (`.kf`, çerçeveli/zeminli kutular hariç).
(5) CAM KENAR IŞIĞI (specular edge / inner glow): koyu temada üst çubuk/alt menü ışığı belirgin, pencere (`.sheet`) ve hamburger paneline ince üst kenar ışığı.
(7) BUTONLAR: `.btn` ailesi hap yerine sürekli köşe (14px, `.btn-sm` 12px) + 3 boyutlu görünüm (3D / bevel + elevation: üst iç ışık, alt iç gölge, kısa temas gölgesi + yumuşak düşme gölgesi; basınca düzleşir). Yuvarlak ikon düğmeleri (hamburger, zil, ok) ve segment kapsülleri DEĞİŞMEZ.
(6) SICAK KÂĞIT AÇIK TEMA (warm paper): açık tema zemini #cfcbc1 → #f1ecdf, kart #dbd8ce → #faf7f0. Koyu tema değişmez."""

CSS = r"""
<style id="premium-gorunum">
/* (1) sürekli köşe */
@supports (corner-shape:squircle){
*{corner-shape:round}
:root:root :is(.card,.sinif-karti,.gg-card,.yk-kart,.stat-card,.gider-ozet-kart,.odeme-sinif-grup,.ozel-og-kart,.portal-card,.grad-card,.video-kart,.egitmen-pay-kart,.reten-kart,.bd-kart,.tu-kart,.acc-item,.yen-bolum,.as-kart,.takvim-ders-kart,.om-kart,.og-gruplar-kutu,.og-filtre-kutu,.pay-alert,.kart-acc-hazir,.og-ust-kart,.odg-ozet,.odeme-card,.ozel-paket,.sheet,#drawer,.drawer-hizli .drawer-btn,.bol-kutu,.portal-not-item,.cs-item,.eg-ogsatir,.odeme-gecmis-item,.ki-uyari,.yd-ozet,.dy-grup,.ara-kart,.ara-sonuc){corner-shape:squircle}
}
/* (2) başlıklar */
:root:root .sheet-title{font-family:'Cormorant Garamond','Fraunces',serif;font-weight:600;font-size:25px;line-height:1.1;letter-spacing:.01em}
:root:root .sinif-detay-adi{font-family:'Cormorant Garamond','Fraunces',serif;font-weight:600;font-size:27px;line-height:1.1;letter-spacing:.01em;white-space:nowrap;overflow:hidden;max-width:100%}
:root:root .gg-card-baslik,:root:root .odeme-sinif-adi,:root:root .takvim-ders-ad{font-family:'Cormorant Garamond','Fraunces',serif;font-weight:600;font-size:18px;letter-spacing:.01em}
/* (3) ₺ işareti */
.para-b{font-size:.6em;font-weight:500;opacity:.62;margin-left:.04em;letter-spacing:0}
.para-b.para-k{font-size:.8em;opacity:.7}
/* (4) kenarda solma */
.kf.kf-r:not(.kf-l){-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent)}
.kf.kf-l:not(.kf-r){-webkit-mask-image:linear-gradient(90deg,transparent,#000 30px);mask-image:linear-gradient(90deg,transparent,#000 30px)}
.kf.kf-l.kf-r{-webkit-mask-image:linear-gradient(90deg,transparent,#000 30px,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(90deg,transparent,#000 30px,#000 calc(100% - 30px),transparent)}
/* (5) cam kenar ışığı */
:root:not([data-acik="1"]){--cam-ic:rgba(255,255,255,.26);--cam-kenar:rgba(255,255,255,.18)}
:root:root .sheet::after,:root:root #drawer::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:3;box-shadow:inset 0 1px 0 var(--cam-ic)}
@supports (corner-shape:squircle){:root:root .sheet::after,:root:root #drawer::after{corner-shape:inherit}}
/* (7) butonlar: sürekli köşe + 3 boyutlu görünüm */
:root{--b3-p:.22;--b3-a:.20;--b3-1:.45;--b3-2:.55;--b3-rgb:0,0,0}
:root[data-acik="1"]{--b3-p:.6;--b3-a:.10;--b3-1:.20;--b3-2:.28;--b3-rgb:74,60,28}
:root:root .btn{border-radius:14px!important}
:root:root .btn.btn-sm{border-radius:12px!important}
:root:root :is(#og-cins-row,#og-siralama-row) button{border-radius:12px!important}
@supports (corner-shape:squircle){:root:root .btn,:root:root :is(#og-cins-row,#og-siralama-row) button{corner-shape:squircle}}
:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay) .btn{box-shadow:inset 0 1px 0 rgba(255,255,255,var(--b3-p)),inset 0 -2px 0 rgba(var(--b3-rgb),var(--b3-a)),0 1px 2px rgba(var(--b3-rgb),var(--b3-1)),0 6px 12px -6px rgba(var(--b3-rgb),var(--b3-2))!important}
:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay) .btn:active{box-shadow:inset 0 2px 4px rgba(var(--b3-rgb),.4)!important}
:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay) .btn:disabled{box-shadow:none!important}
@media(prefers-reduced-motion:reduce){.kf{-webkit-mask-image:none!important;mask-image:none!important}}
</style>
"""

JS = r"""
<script>
/* premium görünüm: (3) ₺ küçük, (4) kenarda solma */
(function(){
  var RX=/^([^₺]*?[\d])\s*₺\s*$/;
  window.paraSusle=function(el){
    if(!el||el.children.length)return;
    var m=RX.exec(el.textContent);if(!m)return;
    var d=document.createTextNode(m[1]+' '),b=document.createElement('span');
    b.className='para-b'+((parseFloat(getComputedStyle(el).fontSize)||0)<20?' para-k':'');b.textContent='₺';
    el.textContent='';el.appendChild(d);el.appendChild(b);
  };
  function paraTara(){
    document.querySelectorAll('.stat-val,.stat-val *,#pg-anasayfa .tek-satir-sigdir').forEach(function(e){
      if(e.children.length||e.querySelector('.para-b'))return;
      if(!/₺/.test(e.textContent)||e.textContent.length>20)return;
      var fs=parseFloat(getComputedStyle(e).fontSize);if(fs>=20)window.paraSusle(e);
    });
    /* Raporlar alt sayfaları: tüm tutarlar (14px ve üstü) */
    document.querySelectorAll('#pg-aylik-gelir *,#pg-gider-rapor *,#pg-sinif-detaylari *,#pg-gelir-trend *,#pg-gelirgider .stat-val').forEach(function(e){
      if(e.children.length||e.querySelector('.para-b'))return;
      var t=e.textContent;if(t.length>34||t.indexOf('₺')<0)return;
      if(parseFloat(getComputedStyle(e).fontSize)>=14)window.paraSusle(e);
    });
  }
  function kenarGuncelle(e){
    var l=e.scrollLeft>2,r=e.scrollLeft+e.clientWidth<e.scrollWidth-2;
    e.classList.toggle('kf-l',l);e.classList.toggle('kf-r',r);
  }
  function kenarTara(){
    document.querySelectorAll('.page.active div,.page.active nav,.overlay.open div').forEach(function(e){
      if(e.__kfKontrol===e.scrollWidth&&e.__kfGen===window.__kfGen)return;
      e.__kfKontrol=e.scrollWidth;e.__kfGen=window.__kfGen;
      if(e.scrollWidth<=e.clientWidth+2){if(e.classList.contains('kf')){e.classList.remove('kf','kf-l','kf-r');}return;}
      var cs=getComputedStyle(e);
      if(cs.overflowX!=='auto'&&cs.overflowX!=='scroll')return;
      if(parseFloat(cs.borderLeftWidth)>0||parseFloat(cs.borderTopWidth)>0)return;
      var bg=cs.backgroundColor;if(bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent')return;
      if(cs.backgroundImage&&cs.backgroundImage!=='none')return;
      if(e.classList.contains('yatay-kaydirma-alani'))return; // çerçeveli takvim kutusu
      e.classList.add('kf');kenarGuncelle(e);
      if(!e.__kfDin){e.__kfDin=1;e.addEventListener('scroll',function(){kenarGuncelle(e);},{passive:true});}
    });
  }
  window.__kfGen=0;
  var zt=0;
  function zamanla(){if(zt)return;zt=setTimeout(function(){zt=0;try{paraTara();}catch(x){}try{kenarTara();}catch(x){if(window.console)console.warn('kenarTara',x);}},180);}
  new MutationObserver(zamanla).observe(document.body,{childList:true,subtree:true,characterData:true});
  window.addEventListener('resize',function(){window.__kfGen++;zamanla();});
  window.addEventListener('load',function(){setTimeout(zamanla,600);});
})();
</script>
"""

def uygula(s):
    # (6) sıcak kâğıt açık tema
    eski = "bg:'#cfcbc1',surface:'#dbd8ce',surface2:'#c5c1b6',\n    border:'#00000010',border2:'#00000018',"
    yeni = "bg:'#f1ecdf',surface:'#faf7f0',surface2:'#ebe5d6',\n    border:'#4a3c1c1c',border2:'#4a3c1c2a',"
    assert s.count(eski) == 1, 'TEMALAR.white bulunamadi'
    s = s.replace(eski, yeni)
    eski = "renkler:['#cfcbc1','#dbd8ce','#ff6b6b','#c5c1b6']"
    assert s.count(eski) == 1
    s = s.replace(eski, "renkler:['#f1ecdf','#faf7f0','#ff6b6b','#ebe5d6']")
    # (3) sayarak gelen rakamlar ₺'yi her karede küçük yazsın
    eski = "function yaz(el,txt){el.__yaz=txt;el.textContent=txt;}"
    assert s.count(eski) == 1, 'yaz bulunamadi'
    s = s.replace(eski, "function yaz(el,txt){el.__yaz=txt;el.textContent=txt;if(window.paraSusle)paraSusle(el);}")
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
