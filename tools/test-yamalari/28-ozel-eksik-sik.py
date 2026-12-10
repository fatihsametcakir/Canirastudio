"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır): Ana Sayfa → Özel Ders · Eksik Ödemeler kartı (kapalı özet) dikey boşlukları daraltıldı. Yalnızca görünüm."""
CSS = """
<style id="test-ozel-eksik-sik">
:root:root #ozel-eksik-bolum{padding:8px 12px 4px!important;margin:10px 0 8px!important;}
:root:root #ozel-eksik-bolum .sec-header{margin:0 0 4px!important;}
:root:root #ozel-eksik-ozet{padding:0 2px 2px!important;}
:root:root #ozel-eksik-ozet>div:first-child span:first-child{line-height:1.05!important;}
:root:root #ozel-eksik-ozet>div:nth-child(2){margin:4px 0 6px!important;height:14px!important;}
:root:root #ozel-eksik-ozet>div:nth-child(n+3){min-height:28px!important;margin-bottom:3px!important;}
:root:root #ozel-eksik-ozet>div:last-child{margin-bottom:0!important;}
</style>
"""
def uygula(s):
    j = s.rindex('</body>')
    return s[:j] + CSS + s[j:]
