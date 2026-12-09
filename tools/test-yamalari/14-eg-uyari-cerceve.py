"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Gelir/Gider → Sınıf Detayları kartındaki ünlem + "Ödenmemiş eğitmen ücreti var /
En eski ödeme N gün gecikmiş" uyarısı mat kırmızı ince çerçeveli, hafif tonlu kutuya alındı (tek dokunma alanı aynı, 44px+). Koyu ve açık temada renk metin rengini izler."""
CSS = r"""
<style id="test-eg-uyari-cerceve">
:root:root:root .gg-card.eg-uyari .eg-uyari-alan{margin-top:8px;padding:8px 10px 8px 8px;min-height:44px;box-sizing:border-box;border:1px solid color-mix(in srgb,var(--accent) 55%,transparent);border-radius:12px;background:color-mix(in srgb,var(--accent) 9%,transparent);max-width:100%;gap:8px;overflow:hidden;}
:root:root:root .gg-card.eg-uyari .eg-uyari-alan .eg-alt{white-space:nowrap;font-size:11px;}
:root:root:root .gg-card.eg-uyari .eg-uyari-alan:active{background:color-mix(in srgb,var(--accent) 16%,transparent);}
</style>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
