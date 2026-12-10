"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır): Ana Sayfa → Paket Yenileme sayaç bloklarında etiket ("Paketi Bitti"/"Son Ders Kaldı") rakamın YANINDA; üstteki Aktif Öğrenci / Aktif Sınıf kartlarının boşlukları daraltıldı. Yalnızca görünüm."""
CSS = """
<style id="test-ana-ust-sik">
/* Paket Yenileme: rakam + etiket yan yana */
:root:root:root #yen-ozet>div:first-child>div{display:flex!important;align-items:baseline!important;gap:8px!important;padding:6px 12px!important;}
:root:root:root #yen-ozet>div:first-child>div>div:first-child{flex:none;}
:root:root:root #yen-ozet>div:first-child>div>div:last-child{margin-top:0!important;flex:1 1 auto;min-width:0;}
/* Üst özet kartları */
:root:root:root #anasayfa-stats-row .stat-card{padding:10px 14px!important;min-height:68px!important;}
:root:root:root #anasayfa-stats-row .stat-card .stat-label{margin-bottom:0!important;}
:root:root:root .page .stats-row#anasayfa-stats-row{margin-bottom:6px!important;}
</style>
"""
def uygula(s):
    j = s.rindex('</body>')
    return s[:j] + CSS + s[j:]
