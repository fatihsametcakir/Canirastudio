"""TEST-only: hızlı açılış ekranı. Öğeler aynı; animasyon ~2.6x hızlı (sık açılışta ~6x), blur/büyütme çıkışı yok,
kapanış 'sayfa yüklendi + en az süre' olunca (en geç 4 sn), Excel/QR kütüphaneleri sayfayı engellemeden yüklenir,
Google Fonts için preconnect. GERİ ALMAK: bu dosyayı sil, python3 tools/test-uret.py çalıştır."""
CSS = r'''
/* Hızlı açılış (Aralık 2026) */
@keyframes spRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
#splash{transition:opacity .3s ease!important}
#splash.out{opacity:0!important;filter:none!important;transform:none!important}
'''
OLD_BASLA = "<script>setTimeout(function(){var e=document.getElementById('splash');"
NEW_TIMER = r'''<script>
/* Hızlı açılış: hız ayarı + hazır olunca kapanış */
(function(){
  var sp=document.getElementById('splash');if(!sp)return;
  var t0=Date.now(),sicak=false;
  try{var son=+localStorage.getItem('spSon')||0;sicak=(t0-son)<30*60*1000;}catch(e){}
  var HIZ=sicak?6:2.6,MIN=sicak?600:1500,MAX=4000,yuklendi=document.readyState==='complete',bitti=false;
  function hizla(){try{document.getAnimations().forEach(function(a){var t=a.effect&&a.effect.target,it=a.effect&&a.effect.getComputedTiming&&a.effect.getComputedTiming().iterations;if(t&&sp.contains(t)&&it!==Infinity&&a.playbackRate!==HIZ)a.playbackRate=HIZ;});}catch(e){}}
  hizla();[30,120,400,900].forEach(function(ms){setTimeout(hizla,ms)});
  function kapat(){if(bitti)return;bitti=true;try{localStorage.setItem('spSon',String(Date.now()));}catch(e){}sp.classList.add('out');setTimeout(function(){sp.remove();},350);}
  function dene(){if(bitti)return;var gecen=Date.now()-t0;if(gecen>=MAX||(yuklendi&&gecen>=MIN))kapat();else setTimeout(dene,Math.max(30,Math.min(150,MIN-gecen)));}
  if(!yuklendi)window.addEventListener('load',function(){yuklendi=true;});
  setTimeout(dene,MIN>300?300:MIN);
})();
</script>'''
OLD_LIBS = '''<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js"></script>'''
NEW_LIBS = r'''<script>
/* Excel/QR kütüphaneleri: sayfa yüklemesini engellemeden, yüklendikten sonra */
(function(){var u=['https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js','https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
function yukle(){u.forEach(function(x){var s=document.createElement('script');s.src=x;s.async=true;document.head.appendChild(s);});}
if(document.readyState==='complete')setTimeout(yukle,0);else window.addEventListener('load',function(){setTimeout(yukle,0);});})();
</script>'''
PRE = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
def uygula(s):
    def r(a,b):
        assert s.count(a)==1,(s.count(a),a[:70])
        return s.replace(a,b)
    i=s.index(OLD_BASLA);assert s.count(OLD_BASLA)==1;j=s.index('</script>',i)+len('</script>')
    assert 'getAnimations' in s[i:j] and '2200' in s[i:j]
    s=s[:i]+NEW_TIMER+s[j:]
    s=r(OLD_LIBS,NEW_LIBS)
    s=r('<link href="https://fonts.googleapis.com/css2?family=DM+Sans',PRE+'<link href="https://fonts.googleapis.com/css2?family=DM+Sans')
    s=r('</style>\n<script>',CSS+'</style>\n<script>')
    return s
