"""TÜM ekranlarda katmanlı derinlik tamamlama: hamburger menü ve alt ekran kartları (elevation; Fatih'in isteği 13 Aralık; yalnızca görünüm). Daha önce 70 numaralı yama yalnızca belirli sınıfları kapsıyordu; hamburger menü, alt ekranlar ve satır içi stilli kartlar dışarıda kalmıştı.
Bölüm kartları (`.acc-item`) ana kart gölgesi (`--el-g1`), hızlı düğmeler ve çerçeveli iç düğmeler hafif gölge (`--el-g2`) + 1px üst parlama (`--el-parla`) alır. Açık bölümün renkli ışıması korunur."""
CSS = """<style id="hamburger-derinlik">
:root:root:root .acc-item{box-shadow:inset 0 1px 0 var(--el-parla),var(--el-ic),var(--el-g1)!important}
:root:root:root .acc-item:has(.acc-body.open){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-ic),var(--el-g1),0 8px 22px -8px var(--ic)!important}
:root:root:root :is(.drawer-hizli .drawer-btn,#acc-excel .drawer-btn,#acc-yedek .drawer-btn,#acc-tema>.drawer-btn){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-g2)!important}
:root:root:root :is(.yen-bolum,.as-kart,.takvim-ders-kart,.om-kart,.og-gruplar-kutu,.og-filtre-kutu){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-ic),var(--el-g1)!important}
:root:root:root :is(.bol-kutu,.portal-not-item){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-g2)!important}
/* satır içi stille çizilen kartlar (alt ekranlar, Veri Kontrolü, pencere içi kartlar): çerçeve + zemin + yuvarlak köşe */
:root:root:root :is(.page,#veri-kontrol,.drawer,.sheet) div[style*="border-radius:var(--radius"][style*="border:1px solid"][style*="background"]:not([style*="border-radius:50%"]){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-g2)!important}
</style>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
