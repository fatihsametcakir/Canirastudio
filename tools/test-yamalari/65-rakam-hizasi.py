"""Rakam hizası (tabular numerals; Fatih 13 Aralık; yalnızca görünüm, test'te onay bekler): para ve ders sayıları sabit genişlikli rakamlarla çizilir
(`font-variant-numeric:tabular-nums`). Tutarlar alt alta tam hizalanır, sayarken rakamlar titremez. Yalnızca para/sayı yoğun ekranlar ve pencereler."""
CSS = """<style id="rakam-hizasi">
/* Rakam hizası: para/sayı yoğun ekranlar ve pencereler */
#pg-anasayfa,#pg-odemeler,#pg-gelirgider,#pg-aylik-gelir,#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend,#pg-ozel,#pg-sinif-detay,
#m-odeme,#m-son-odemeler,#m-og-detay,#m-kayit-islem,#m-ozel-paket,#m-eg-bekleyen,.stat-val,.badge{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
#pg-gelir-trend svg text{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
</style>
"""
def uygula(s):
    assert 'id="rakam-hizasi"' not in s
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
