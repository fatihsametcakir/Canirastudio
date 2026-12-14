"""Öğrenci adı rengi kuralı (Fatih 14 Aralık; yalnızca görünüm; teknik adı: design consistency / color coding):
öğrenci adı her yerde cinsiyet renginde (erkek mavi, kız pembe; cinsiyetsiz normal renk). Hap YALNIZCA liste satırlarında
(Öğrenciler, Sınıf detayı); kart başlığı olan yerlerde ad hapsız ama renkli: Ana Sayfa Paket Yenileme, Bekleyen Ödeme,
Pasife Alma Önerisi, Ödemeler (grup ve özel ders kartları)."""
N = "${og.ad} ${og.soyad||''}"
R = "<span class=\"og-ad-r og-ad-${og.cinsiyet||''}\">${og.ad} ${og.soyad||''}</span>"
HEDEF = [
 ('<div style="min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+N+'</div>',1),
 ('<div><div style="font-size:14px;font-weight:600;">'+N+'</div>',3),
 ('<div class="oc-ad" style="font-size:13px;font-weight:500;">'+N+'</div>',1),
 ('<div><div style="font-size:13px;font-weight:500;">'+N+'</div><div style="font-size:11px;color:var(--text2);">${ozelKalan',1),
]
CSS = """<style id="isim-renk-css">
:root:root .og-ad-r.og-ad-e{color:#86aee6}
:root:root .og-ad-r.og-ad-k{color:#dc93b2}
:root:root[data-acik="1"] .og-ad-r.og-ad-e{color:#2f60ad}
:root:root[data-acik="1"] .og-ad-r.og-ad-k{color:#a8466f}
</style>
"""
def uygula(s):
    for a,n in HEDEF:
        assert s.count(a)==n,(s.count(a),a[:60])
        s=s.replace(a,a.replace(N,R))
    return s.replace('</head>',CSS+'</head>',1)
