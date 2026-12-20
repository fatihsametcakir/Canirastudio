"""YALNIZCA TEST (Fatih onaylayınca canlıya alınır, sonra bu dosya silinir): Üst çubuk yöne duyarlı solar/belirir.
Fatih 20 Aralık 14:00: 'Aşağı inerken header yavaşça gizleniyor; yukarı çıkarken görünmesi için en üste çıkmam gerekiyor. En üste çıkmayı beklemeden, yukarı çıkmaya başlayınca yavaşça yine belirsin.'
Eski: görünürlük yalnızca kaydırma KONUMUNA (24-140px) bağlıydı. Yeni: konuma değil kaydırma YÖNÜNE ve miktarına bağlı; aşağı kaydırdıkça (116px'de tam) solar, yukarı kaydırdıkça (116px'de tam) geri gelir; en üste (24px) gelince tam görünür.
Yalnızca görünüm; hesap/veri DEĞİŞMEZ. Teknik adı: direction-aware scroll-linked reveal (hide on scroll down / show on scroll up, 'headroom' deseni)."""
YENI = r"""function yenile(){
    raf=0;
    var y=window.pageYOffset||document.documentElement.scrollTop||0;
    vTop=adim(vTop,y,'t');uygula2(document.querySelector('.topbar'),vTop);
    ['portal-screen','egitmen-screen'].forEach(function(id){
      var sc=document.getElementById(id);if(!sc)return;
      var k=sc.scrollTop||0;var h=sc.querySelector('.portal-header');
      V[id]=adim(V[id]==null?1:V[id],k,id);uygula2(h,V[id]);
    });
  }
  var vTop=1,V={},SON={};
  function adim(v,y,an){
    var son=SON[an];SON[an]=y;
    if(y<=E0)return 1;
    if(son==null)return Math.min(v,oran(y));
    var d=y-son;
    return Math.max(0,Math.min(1,v-d/(E1-E0)));
  }
  function uygula2(el,v){
    if(!el)return;
    if(v>=0.999){el.style.opacity='';el.style.translate='';el.style.pointerEvents='';return;}
    el.style.opacity=v.toFixed(3);
    el.style.translate='0 '+(-10*(1-v)).toFixed(1)+'px';
    el.style.pointerEvents=v<0.2?'none':'';
  }
  """
def uygula(s):
    a = s.index('<script id="ust-cubuk-solar">')
    i = s.index('function yenile(){', a)
    j = s.index('function iste()', i)
    return s[:i] + YENI + s[j:]
