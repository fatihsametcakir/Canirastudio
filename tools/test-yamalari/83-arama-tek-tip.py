"""Arama çubukları tek tip (Fatih 13 Aralık): Ana Sayfa araması (`#ara-input`) diğer 3 sekmenin (Öğrenciler, Sınıflar, Özel Dersler)
altın çerçeveli standardına alındı; iç boşluk 11px/36px hepsinde aynı. Yalnızca görünüm."""
CSS = """<style id="arama-tek-tip">
#ara-input{border:1.5px solid #d9ac52a6!important;box-shadow:inset 0 0 0 1px #d9ac5224,0 0 0 .5px #d9ac5226;padding:11px 36px 11px 36px!important}
:root[data-acik="1"] #ara-input{border-color:#9a6f1ca0!important;box-shadow:inset 0 0 0 1px #9a6f1c22,0 0 0 .5px #9a6f1c22}
#ara-input:focus{border-color:#f4dc92!important;box-shadow:0 0 0 3px #d9ac5233}
:root:root:root #og-arama,:root:root:root #si-arama,:root:root:root #ozel-arama{padding:11px 36px 11px 36px!important}
</style>
"""
def uygula(s):
    assert s.count('</head>') >= 1
    return s.replace('</head>', CSS + '</head>', 1)
