"""Öğrenci Detayı → Ödemeler: eski öğrencide liste uzamasın (Fatih 17 Aralık 23:00; yalnızca görünüm, veri/hesap değişmez;
teknik adı: pagination (load more) / progressive disclosure): en yeni 3 ödeme görünür (Fatih 23:07: 3. kayıttan sonra), altta 'Daha Fazla Göster (N)' düğmesi 10'ar açar."""
A = "      html+=odemeler.map(od=>{\n        const si=S.siniflar.find(s=>s.id===od.sinifId);\n        return `<div class=\"odeme-gecmis-item\""
B = "      }).join('');\n    }\n  } else if(OG_DETAY_TAB==='siniflar'){"
JS = r"""
<script>
/* Ödemeler: 'Daha Eski Ödemeler' */
var OG_ODE_LIM=3;
(function(){
  var _o=window.openOgDetay;window.openOgDetay=function(){OG_ODE_LIM=3;return _o.apply(this,arguments);};
  var _t=window.ogDetayTab;window.ogDetayTab=function(){OG_ODE_LIM=3;return _t.apply(this,arguments);};
})();
function ogOdeDahaFazla(){OG_ODE_LIM+=10;renderOgDetay();}
</script>
"""
def uygula(s):
    assert s.count(A)==1 and s.count(B)==1
    s=s.replace(A,A.replace("odemeler.map","odemeler.slice(0,OG_ODE_LIM).map"))
    s=s.replace(B,"      }).join('');\n      if(odemeler.length>OG_ODE_LIM)html+=`<button class=\"btn btn-sm\" style=\"width:100%;margin-top:4px;\" onclick=\"ogOdeDahaFazla()\">${L3('Daha Fazla Göster','Show More','Показать ещё')} (${odemeler.length-OG_ODE_LIM})</button>`;\n    }\n  } else if(OG_DETAY_TAB==='siniflar'){")
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
