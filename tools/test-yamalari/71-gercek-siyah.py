"""Gerçek siyah koyu tema (true black / OLED dark): koyu temanın zemini #0d0d14 → #000000; yüzeyler siyaha yakın kademeler
(#0b0b10 kart, #141419 iç kart) ve ince çerçeve biraz belirgin (kartlar siyah zeminde kaybolmasın). Açık tema DEĞİŞMEZ.
Android durum çubuğu rengi (`meta theme-color`) temayla birlikte değişir. Yalnızca görünüm; hesap/veri değişmez."""
JS = r"""

<script id="siyah-js">
(function(){
  // Koyu temanın renkleri TEMALAR içinde; tema, satır içi değişkenlerle uygulandığı için değerleri burada değiştirip temayı yeniden uygularız
  try{
    var K=TEMALAR.varsayilan;
    K.bg='#000000';K.surface='#0b0b10';K.surface2='#131318';K.border='#ffffff18';K.border2='#ffffff28';
    K.renkler=['#000000','#0b0b10',K.accent,'#a78bfa'];
    if(typeof temaUygula==='function'&&typeof AKTİF_TEMA!=='undefined')temaUygula(AKTİF_TEMA);
  }catch(e){}
  function renk(){
    try{
      var m=document.querySelector('meta[name="theme-color"]');if(!m)return;
      var c=(getComputedStyle(document.documentElement).getPropertyValue('--bg')||'').trim();
      if(c&&m.getAttribute('content')!==c)m.setAttribute('content',c);
    }catch(e){}
  }
  try{new MutationObserver(renk).observe(document.documentElement,{attributes:true,attributeFilter:["data-acik","style"]});}catch(e){}
  renk();setTimeout(renk,800);setTimeout(renk,3000);
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
