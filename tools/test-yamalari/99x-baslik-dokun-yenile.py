"""Üst çubukta stüdyo adına (Can & Irina Dance Studio + kullanıcı adı) dokununca sayfa yenilenir (Fatih 15 Aralık).
Dokununca üstte dönen ↻ göstergesi çıkar (iOS çek-yenile göstergesiyle aynı), hafif titreşim; kayıt sürüyorsa
(senkron noktası 'kaydediliyor') bitene kadar en çok 4 sn bekler, sonra location.reload(). Pencere/menü açıkken çalışmaz.
Yalnızca yönetici üst çubuğu; veri/hesap değişmez."""
KOD = r"""<script>
/* Üst çubukta stüdyo adına dokununca sayfa yenilenir */
(function(){
  var b=document.getElementById('topbar-brand');if(!b)return;
  b.style.cursor='pointer';var mesgul=false;
  b.addEventListener('click',function(){
    if(mesgul||document.querySelector('.overlay.open,.drawer-overlay.open'))return;
    mesgul=true;
    var g=document.getElementById('ptr-gosterge');
    if(!g){g=document.createElement('div');g.id='ptr-gosterge';g.innerHTML='<span>↻</span>';document.body.appendChild(g);}
    g.style.transition='transform .2s,opacity .2s';g.style.opacity=1;g.style.transform='translate(-50%,35px)';g.classList.add('don');
    try{navigator.vibrate&&navigator.vibrate(8);}catch(_){}
    var t0=Date.now();
    (function bekle(){var d=document.getElementById('syncDot');if(d&&d.classList.contains('syncing')&&Date.now()-t0<4000){setTimeout(bekle,150);return;}setTimeout(function(){location.reload();},250);})();
  });
})();
</script>
"""
def uygula(s):
    i = s.rfind('</body>')
    assert i > 0, '99x: </body> bulunamadı'
    return s[:i] + KOD + s[i:]
