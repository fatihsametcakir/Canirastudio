"""TEST: ay/tarih gezgini tek standart. Gider Raporu, Sınıf Detayları ve Gelir Trendi'ndeki siyah boş çerçeveli ay gezgini
kaldırıldı; Özel Dersler hafta gezgininin altın tonlu okları + ortada altın çerçeveli tarih kutusu her yerde aynı."""
CSS = r"""
/* Tarih gezgini standardı (Özel Dersler haftası ile aynı): altın tonlu iki ok + ortada altın çerçeveli tarih kutusu, dış çerçeve yok */
:root:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav{background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important;padding:0!important;margin:4px 0 8px!important;gap:6px!important;align-items:center}
:root:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav .btn{width:clamp(44px,13vw,64px)!important;height:44px!important;padding:0!important;font-size:24px!important;line-height:1!important;flex-shrink:0;border-radius:var(--radius-sm)!important;border:1.5px solid #d9ac52a6!important;background:linear-gradient(180deg,color-mix(in srgb,#d9ac52 26%,var(--surface2)),color-mix(in srgb,#d9ac52 14%,var(--surface2)))!important;color:var(--text)!important;box-shadow:inset 0 0 0 1px #d9ac5220!important}
:root:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav .btn[disabled]{opacity:.45!important}
:root:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-ad{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;height:44px;padding:0 4px;text-align:center;font-weight:700;font-size:clamp(10.5px,3.9vw,17px)!important;white-space:nowrap;overflow:hidden;color:var(--text);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);box-shadow:inset 0 0 0 1px #d9ac5220;background:linear-gradient(180deg,color-mix(in srgb,#d9ac52 26%,var(--surface2)),color-mix(in srgb,#d9ac52 14%,var(--surface2)))}
:root[data-acik="1"]:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav .btn,:root[data-acik="1"]:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-ad{background:linear-gradient(180deg,#dccfab,#d1bf91)!important;border-color:#9a6f1ca0!important;box-shadow:inset 0 0 0 1px #9a6f1c20!important}
/* eksik eğitmen ödemesi yönündeki ok: kırmızı çerçeve korunur */
:root:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav .btn.eg-yol{border-color:#c0392b!important}
:root[data-acik="1"]:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav .btn.eg-yol{border-color:#a8281c!important}
"""
def uygula(s):
    k = '</style>\n<script>'
    assert s.count(k) >= 1
    i = s.rindex(k)
    return s[:i] + CSS + s[i:]
