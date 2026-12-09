"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Gider Raporu satırları daha sıkı (dikey dolgu 9px -> 5px)
ve satır ayırıcı çizgileri belirgin (kenarlık --border2 yerine yazı renginden türetilen çizgi; koyu ve açık temada kendiliğinden uyar).
Toplam satırlarının üst çizgisi daha kalın. Yalnızca #pg-gider-rapor; Sınıf Detayları ve diğer ekranlar değişmez."""
CSS = r"""
<style id="test-gider-satir-aralik">
/* Gider Raporu: sıkı + belirgin satır aralıkları */
:root:root:root #pg-gider-rapor #gider-rapor-content .gider-satir{padding:5px 0!important;border-bottom:1px solid color-mix(in srgb,var(--text) 26%,transparent)!important}
:root:root:root #pg-gider-rapor #gider-rapor-content .gider-satir:last-child{border-bottom:none!important}
:root:root:root #pg-gider-rapor #gider-rapor-content .gider-satir[style*="border-top"]{border-top:1.5px solid color-mix(in srgb,var(--text) 42%,transparent)!important;padding-top:7px!important;margin-top:2px!important}
:root:root:root #pg-gider-rapor #gider-rapor-content .gider-satir>span:last-child{border-left-color:color-mix(in srgb,var(--text) 26%,transparent)!important;padding-top:2px;padding-bottom:2px}
</style>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
