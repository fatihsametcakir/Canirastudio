"""Kalan ders metninde HEDİYE ders etiketi (Fatih 18 Aralık: 'Edaya hediye ders ekledik, detayı yazmıyor; manuel dersler yazardık, onlar eriyene
kadar kalsın; manueller bitince hediyeler hediye diye yazsın: paket ya da 1-2-3 ders'; yalnızca gösterim, hesap/hak DEĞİŞMEZ;
teknik adı: contextual label / breakdown pill): hediye ödemesi (hediye dönem ya da 1-3 hediye ders) zincirde son tüketilen ders olduğundan
kalan hakkın hediye payı = min(toplam hediye ders, kalan paket hakkı). Metin: 'Kalan ders: 3 (2 paket + 1 hediye ders)'; manuel hak
varsa öncekiyle aynı biçimde sonda '+ 1 manuel' yazılır, manuel erirken hediye etiketi kalır. hesaplaKayit SONUCUNA yalnız `hediye` alanı eklenir."""
JS = r"""
<script id="hediye-ders-etiketi">
(function(){
  var _hk=window.hesaplaKayit;
  window.hesaplaKayit=function(ogId,siId,manuelYok){
    var h=_hk.apply(this,arguments);
    try{
      if(!h||h.hak==null||!(h.hak>0))return h;
      var si=(S.siniflar||[]).find(function(s){return s.id===siId;});
      var k=si&&(si.kayitlar||[]).find(function(x){return x.ogrenciId===ogId;});
      if(!k||k.tip!=='paket')return h;
      var ods=(odemelerOgSinif(ogId,siId)||[]).filter(function(o){return o.hediye&&o.tarih;});
      if(!ods.length)return h;
      var G=0,donem=true;
      ods.forEach(function(o){
        var n=o.dersSayisiOzel!=null?o.dersSayisiOzel:((o.aylar||[]).length||1)*4;
        n-=((o.iade&&o.iade.ders)||0);if(n>0)G+=n;
        if(o.odTip==='tekders'||(o.dersSayisiOzel!=null&&o.dersSayisiOzel%4!==0))donem=false;
      });
      var zincir=h.hak-(h.manuel>0?h.manuel:0);
      var g=Math.min(G,Math.max(0,zincir));
      if(g>0){h.hediye=g;h.hediyeDonem=donem&&g%4===0;}
    }catch(e){}
    return h;
  };
  function hediyeKisa(h){
    var g=h.hediye;if(!(g>0))return'';
    if(h.hediyeDonem){var p=g/4;
      if(LANG==='en')return p+' gift '+(p>1?'packages':'package');
      if(LANG==='ru')return p+' подарочный пакет';
      return p+' hediye paket';}
    if(LANG==='en')return g+' gift '+(g>1?'lessons':'lesson');
    if(LANG==='ru')return g+' '+(g===1?'подарочный урок':(g<5?'подарочных урока':'подарочных уроков'));
    return g+' hediye ders';
  }
  window.manuelKisa=function(h,parantez){
    var m=h&&h.manuel>0?h.manuel:0,g=h&&h.hediye>0?h.hediye:0;
    if((!m&&!g)||!h||h.hak==null)return'';
    var w=({en:['package','manual'],ru:['пакет','вручную']})[LANG]||['paket','manuel'];
    var paket=Math.max(0,h.hak-m-g);
    var s=paket+' '+w[0];
    if(g)s+=' + '+hediyeKisa(h);
    if(m)s+=' + '+m+' '+w[1];
    return parantez?'('+s+')':s;
  };
})();
</script>
"""
def uygula(s):
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
