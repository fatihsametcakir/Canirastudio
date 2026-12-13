"""Katmanlı derinlik (elevation): kartlara çok ince üst kenar parlaması + yumuşak gölge; renkler aynı kalır.
Üç seviye: 1 = kart (üst parlama + ince gölge), 2 = kart içindeki iç kart (daha hafif), 3 = pencere/sheet (belirgin gölge).
Satır listeleri (öğrenci satırı vb.) kapsam dışı: 4px aralıklı yoğun listede gölge ağır durur. Yalnızca görünüm; hesap/veri değişmez."""
JS = r"""
<style id="el-stil">
:root{--el-parla:rgba(255,255,255,.075);--el-g1:0 1px 2px rgba(0,0,0,.38),0 8px 16px -10px rgba(0,0,0,.55);--el-g2:0 1px 1px rgba(0,0,0,.28);--el-g3:0 24px 48px -16px rgba(0,0,0,.7),0 2px 6px rgba(0,0,0,.35);--el-parla3:rgba(255,255,255,.09)}
:root[data-acik="1"]{--el-parla:rgba(255,255,255,.95);--el-g1:0 1px 2px rgba(35,30,60,.10),0 8px 16px -10px rgba(35,30,60,.22);--el-g2:0 1px 1px rgba(35,30,60,.08);--el-g3:0 24px 48px -16px rgba(35,30,60,.32),0 2px 6px rgba(35,30,60,.12);--el-parla3:rgba(255,255,255,1)}
:root:root:root :is(.card,.sinif-karti,.gg-card,.yk-kart,.stat-card,.gider-ozet-kart,.odeme-sinif-grup,.ozel-og-kart,.portal-card,.grad-card,.video-kart,.egitmen-pay-kart,.reten-kart,.bd-kart,.tu-kart){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-g1)!important}
:root:root:root :is(.odeme-card,.ozel-paket,.odeme-sinif-grup .odeme-card){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-g2)!important}
:root:root:root .overlay.open>.sheet:not(.confirm-sheet),:root:root:root .overlay.open>.confirm-sheet{box-shadow:inset 0 1px 0 var(--el-parla3),var(--el-g3)!important}
</style>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
