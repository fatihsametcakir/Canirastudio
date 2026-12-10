"""YALNIZCA TEST (Fatih beğenirse index.html'e taşınır): Gelir/Gider → Sınıf Detayları kartındaki "Ödenmemiş eğitmen ücreti var / En eski ödeme N gün gecikmiş"
uyarı kutusunun (.eg-uyari-alan) çerçevesi küçülür: iç boşluk 8/10 → 4/8px, min yükseklik 44 → 0, köşe 12 → 10px, ünlem rozeti 22 → 18px, metin satırları arası sıkı.
Tıklama/uyarı mantığı aynı. Ayrıca kutu içeriğin genişliğine daralır (width:fit-content, sola yaslı); sağdaki boş alan kalkar. Yalnızca görünüm; hesap/veri değişmez."""
CSS = """
<style id="test-eg-uyari-kucuk">
:root:root:root:root .gg-card.eg-uyari .eg-uyari-alan{padding:4px 8px 4px 6px!important;min-height:0!important;border-radius:10px!important;gap:6px!important;margin-top:4px!important;width:fit-content!important;max-width:100%!important;justify-self:start!important;}
:root:root:root:root .gg-card.eg-uyari .eg-uyari-alan .eg-rozet{min-width:18px!important;height:18px!important;line-height:18px!important;font-size:11px!important;border-radius:9px!important;}
:root:root:root:root .gg-card.eg-uyari .eg-uyari-alan .eg-metin{line-height:1.2!important;}
:root:root:root:root .gg-card.eg-uyari .eg-uyari-alan .eg-gecikme{margin-top:0!important;}
</style>
"""
def uygula(s):
    j = s.rindex('</body>')
    return s[:j] + CSS + s[j:]
