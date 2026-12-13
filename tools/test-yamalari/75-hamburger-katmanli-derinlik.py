"""TÜM ekranlarda katmanlı derinlik tamamlama: hamburger menü ve alt ekran kartları (elevation; Fatih'in isteği 13 Aralık; yalnızca görünüm). Daha önce 70 numaralı yama yalnızca belirli sınıfları kapsıyordu; hamburger menü, alt ekranlar ve satır içi stilli kartlar dışarıda kalmıştı.
Bölüm kartları (`.acc-item`) ana kart gölgesi (`--el-g1`), hızlı düğmeler ve çerçeveli iç düğmeler hafif gölge (`--el-g2`) + 1px üst parlama (`--el-parla`) alır. Açık bölümün renkli ışıması korunur."""
CSS = """<style id="tum-ekran-derinlik">
/* id içeren seçici: sayfa kimlikli (#pg-…) eski gölge kapatma kurallarını da geçsin */
:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay) :is(.card,.sinif-karti,.gg-card,.yk-kart,.stat-card,.gider-ozet-kart,.odeme-sinif-grup,.ozel-og-kart,.portal-card,.grad-card,.video-kart,.egitmen-pay-kart,.reten-kart,.bd-kart,.tu-kart,.acc-item,.yen-bolum,.as-kart,.takvim-ders-kart,.om-kart,.og-gruplar-kutu,.og-filtre-kutu,.pay-alert,.kart-acc-hazir,.og-ust-kart,.odg-ozet){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-ic),var(--el-g1)!important}
:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay) :is(.odeme-card,.ozel-paket,.drawer-hizli .drawer-btn,#acc-excel .drawer-btn,#acc-yedek .drawer-btn,#acc-tema>.drawer-btn,.bol-kutu,.portal-not-item,.cs-item,.eg-ogsatir,.odeme-gecmis-item,.ki-uyari,.yd-ozet,.om-filtre,.gg-baslik-seridi,.dy-grup){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-g2)!important}
:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay) div[style*="border-radius:var(--radius"][style*="solid"][style*="background"]:not([style*="border-radius:50%"]){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-g2)!important}
:root:root:root :is(#app,#drawer,#veri-kontrol,#portal-screen,#egitmen-screen,.overlay) .acc-item:has(.acc-body.open){box-shadow:inset 0 1px 0 var(--el-parla),var(--el-ic),var(--el-g1),0 8px 22px -8px var(--ic)!important}
</style>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
