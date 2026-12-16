"""Haftalık Doluluk hücreleri daha belirgin (Fatih 16 Aralık 20:56; yalnızca görünüm; teknik adı: visual contrast / affordance):
boş hücre çerçevesi ve zemini koyulaşır, kısmen dolu ve dolu hücrelerin dolgusu/çerçevesi güçlenir, rakam daha kalın/büyük.
Hücre boyu (30px) DEĞİŞMEZ (kaydırma hesabı buna bağlı)."""
CSS = """
<style id="doluluk-belirgin-css">
#pg-doluluk .dl-h{border:1.5px dashed color-mix(in srgb,var(--text) 34%,transparent);background:color-mix(in srgb,var(--text) 6%,transparent)}
#pg-doluluk .dl-h.dl-part{border:1.5px solid color-mix(in srgb,var(--green) 90%,transparent);background:linear-gradient(to top,color-mix(in srgb,var(--green) 72%,transparent) var(--dl-o,50%),color-mix(in srgb,var(--green) 14%,transparent) var(--dl-o,50%));font-size:15px;font-weight:800}
#pg-doluluk .dl-h.dl-full{border:1.5px solid color-mix(in srgb,var(--accent,#c0504d) 95%,transparent);background:color-mix(in srgb,var(--accent,#c0504d) 62%,transparent);font-size:15px;font-weight:800}
#pg-doluluk .dl-not i.dl-k0{border:1.5px dashed color-mix(in srgb,var(--text) 34%,transparent);background:color-mix(in srgb,var(--text) 6%,transparent)}
#pg-doluluk .dl-not i.dl-k1{background:linear-gradient(to top,color-mix(in srgb,var(--green) 72%,transparent) 50%,color-mix(in srgb,var(--green) 14%,transparent) 50%);border:1.5px solid color-mix(in srgb,var(--green) 90%,transparent)}
#pg-doluluk .dl-not i.dl-k2{background:color-mix(in srgb,var(--accent,#c0504d) 62%,transparent);border:1.5px solid color-mix(in srgb,var(--accent,#c0504d) 95%,transparent)}
:root[data-acik="1"] #pg-doluluk .dl-h.dl-part,:root[data-acik="1"] #pg-doluluk .dl-h.dl-full{color:var(--text)}
</style>
"""
def uygula(s):
    assert 'id="doluluk-belirgin-css"' not in s
    i=s.rindex('</body>')
    return s[:i]+CSS+s[i:]
