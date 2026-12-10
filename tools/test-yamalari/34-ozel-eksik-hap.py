"""YALNIZCA TEST (Fatih beğenirse index.html'e taşınır): Ana Sayfa → Özel Ders · Eksik Ödemeler kapalı özetinde her satırda
öğrenci adı ve tutar AYRI haplarda (Paket Yenileme satırları gibi): ad hapı solda (26px, punto 12), tutar hapı sağda (kırmızı, 26px).
Yalnızca gösterim; hesap/veri değişmez."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)

CSS = """
<style id="test-ozel-eksik-hap">
:root:root:root:root #ozel-eksik-ozet>div:nth-child(n+3){min-height:26px!important;}
</style>
"""
def uygula(s):
    a = """<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box;min-height:30px;padding:0 14px;margin-bottom:var(--bosluk);border-radius:99px;border:1px solid color-mix(in srgb,var(--text3) 32%,transparent);background:color-mix(in srgb,var(--text) 4%,transparent);">
          <span style="font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${waHtmlEsc(x.ad)}</span>
          <span style="font-size:13px;font-weight:700;color:var(--accent);white-space:nowrap;flex-shrink:0;">${_para(x.ek)}</span></div>"""
    b = """<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;min-height:26px;margin-bottom:var(--bosluk);">
          <span style="display:flex;align-items:center;box-sizing:border-box;min-width:0;flex:1;height:26px;padding:0 12px;border-radius:99px;font-size:12px;color:var(--text);border:1px solid color-mix(in srgb,var(--text) 24%,transparent);background:color-mix(in srgb,var(--text) 5%,transparent);"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${waHtmlEsc(x.ad)}</span></span>
          <span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:74px;height:26px;padding:0 10px;border-radius:99px;font-size:12px;font-weight:700;font-family:'Fraunces',serif;white-space:nowrap;flex-shrink:0;color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);border:1px solid color-mix(in srgb,var(--accent) 50%,transparent);">${_para(x.ek)}</span></div>"""
    s = rep(s, a, b)
    j = s.rindex('</body>')
    return s[:j] + CSS + s[j:]
