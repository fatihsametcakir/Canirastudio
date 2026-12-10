"""YALNIZCA TEST (Fatih beğenirse index.html'e taşınır): Öğrenciler listesi (düz + sınıfa göre gruplu) ve Sınıflar → sınıf kartı öğrenci satırlarında
öğrenci adı cinsiyete göre hap içinde: erkek (cinsiyet 'e') mavi, kız (cinsiyet 'k') pembe. Cinsiyeti kayıtlı olmayan öğrenci hapsız kalır.
Renkler mat/sakin (cırtlak değil): koyu mavi #86aee6 / pembe #dc93b2, açık mavi #2f60ad / pembe #a8466f; hap = %14 dolgu + %50 çerçeve, YAZI da aynı renkte.
Yalnızca gösterim; hesap/veri değişmez."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)

CSS = """
<style id="test-cinsiyet-hap">
.og-hap{--hc:var(--text3);display:inline-block;max-width:100%;box-sizing:border-box;padding:0 10px;border-radius:99px;line-height:1.15;vertical-align:middle;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text);}
.og-hap-e,.og-hap-k{color:var(--hc);border:1px solid color-mix(in srgb,var(--hc) 50%,transparent);background:color-mix(in srgb,var(--hc) 14%,transparent);}
:root:root .og-hap-e{--hc:#86aee6;}
:root:root .og-hap-k{--hc:#dc93b2;}
:root:root[data-acik="1"] .og-hap-e{--hc:#2f60ad;}
:root:root[data-acik="1"] .og-hap-k{--hc:#a8466f;}
</style>
"""
def uygula(s):
    s = rep(s, '<div class="student-name">${og.ad} ${og.soyad||\'\'}${pasifBadge}${notIcon}</div>',
               '<div class="student-name"><span class="og-hap og-hap-${og.cinsiyet===\'e\'?\'e\':og.cinsiyet===\'k\'?\'k\':\'yok\'}">${og.ad} ${og.soyad||\'\'}</span>${pasifBadge}${notIcon}</div>')
    s = rep(s, '''<div style="font-size:13px;font-weight:500;">${donduruldu?'🥶 ':''}${og.ad} ${og.soyad||''}</div>''',
               '''<div style="font-size:13px;font-weight:500;">${donduruldu?'🥶 ':''}<span class="og-hap og-hap-${og.cinsiyet==='e'?'e':og.cinsiyet==='k'?'k':'yok'}">${og.ad} ${og.soyad||''}</span></div>''')
    j = s.rindex('</body>')
    return s[:j] + CSS + s[j:]
