"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır): Öğrenciler listesi satırındaki düğmeler (⋯, ✏️, 🥶, Aktif/Pasif)
genel `.btn-sm{min-height:40px}` kuralı yüzünden 40px'e uzamıştı (satır 46 → 58px). Eski doğal yüksekliğe (≈22-25px, satır ≈46px) döner.
Yalnızca görünüm; hesap/veri değişmez."""
CSS = """
<style id="test-og-satir-buton">
:root:root:root .student-actions .btn.btn-sm{min-height:0;}
</style>
"""
def uygula(s):
    j = s.rindex('</body>')
    return s[:j] + CSS + s[j:]
