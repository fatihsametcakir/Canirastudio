"""Raporlar mini grafik (Fatih 14 Aralık; teknik adı: sparkline): Raporlar sekmesindeki 'Bu Ay Gelir' ve 'Net' kartlarının sağ üst
köşesinde son 6 BİTMİŞ ayın (devam eden ay yok) gelir / net çizgisi (48x18 SVG, ince çizgi + son noktada küçük daire; gelir yeşil,
net cyan; eksiye düşen net için sıfır çizgisi soluk kesikli). Değerler `ayHesapla` ile; veri değişmezse yeniden çizilmez.
Yalnızca görünüm; koyu+açık."""
KOD = """<style id="sparkline-css">
#gelirgider-stats-row .stat-card,#pg-gelirgider .stat-card{position:relative}
.spark{position:absolute;top:11px;right:12px;width:48px;height:18px;pointer-events:none;overflow:visible}
#pg-gelirgider .stat-card:has(>.spark)>.stat-label{padding-right:54px;white-space:nowrap;overflow:hidden;text-overflow:clip}
</style>
<script id="sparkline-js">
(function(){try{
  var onb='';
  function aylar(){var s=simdikiZaman(),y=s.getFullYear(),m=s.getMonth()+1,o=[];for(var i=6;i>=1;i--){var mm=m-i,yy=y;while(mm<1){mm+=12;yy--;}o.push(ayKey(yy,mm));}return o;}
  function svg(vals,renk){
    var W=48,H=18,mn=Math.min.apply(null,vals),mx=Math.max.apply(null,vals);
    var sifir=mn<0&&mx>0;if(mx===mn){mx=mn+1;}
    var X=function(i){return (i*(W/(vals.length-1))).toFixed(1);},Y=function(v){return (H-2-((v-mn)/(mx-mn))*(H-4)).toFixed(1);};
    var pts=vals.map(function(v,i){return X(i)+','+Y(v);}).join(' ');
    var son=vals.length-1;
    return '<svg class="spark" viewBox="0 0 '+W+' '+H+'" aria-hidden="true">'
      +(sifir?'<line x1="0" x2="'+W+'" y1="'+Y(0)+'" y2="'+Y(0)+'" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="2 3" stroke-width="1"/>':'')
      +'<polyline points="'+pts+'" fill="none" stroke="'+renk+'" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>'
      +'<circle cx="'+X(son)+'" cy="'+Y(vals[son])+'" r="2.4" fill="'+renk+'"/></svg>';
  }
  function ciz(){
    var g=document.getElementById('gg-st-gelir'),n=document.getElementById('gg-st-net');if(!g||!n)return;
    var b=ayBilgiHazirla(),ay=aylar(),gv=[],nv=[];
    ay.forEach(function(a){var h=ayHesapla(a,b);gv.push(Math.round(h.toplamGelir||0));nv.push(Math.round(h.net||0));});
    var k=gv.join(',')+'|'+nv.join(',');
    [[g,gv,'var(--green)'],[n,nv,'var(--cyan,#22d3ee)']].forEach(function(x){
      var kart=x[0].closest('.stat-card');if(!kart)return;
      var eski=kart.querySelector(':scope>.spark');
      if(eski&&onb===k)return;
      if(eski)eski.remove();
      kart.insertAdjacentHTML('beforeend',svg(x[1],x[2]));
    });
    onb=k;
  }
  var r=window.renderAnasayfa;
  if(typeof r==='function')window.renderAnasayfa=function(){var x=r.apply(this,arguments);try{ciz();}catch(e){}return x;};
}catch(e){}})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + KOD + s[i:]
