"""Ana Sayfa çerçeveli bölümler (Paket Yenileme, Bekleyen Ödeme, Özel Ders · Eksik Ödemeler; `.yen-bolum`; açık ve kapalı hali) 3 boyutlu
(Fatih 13 Aralık; elevation / bevel): eski `.yen-bolum{box-shadow:none!important}` kuralı gölgeyi siliyordu. Yalnızca görünüm."""
CSS = """<style id="yen-bolum-golge">
:root:root:root:root :is(#app) .yen-bolum{box-shadow:inset 0 1px 0 var(--el-parla),inset 0 -2px 0 rgba(var(--b3-rgb),var(--b3-a)),var(--el-g1)!important}
/* Koyu tema: siyah zeminde gölge görünmez; üst ışık çizgisi, iç ışık geçişi, alt kenar ışığı ve dış halka ile kabartma */
:root:not([data-acik="1"]):root:root:root:root :is(#app) .yen-bolum{background-image:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.015) 38%,transparent 70%)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.34),inset 0 -1px 0 rgba(255,255,255,.10),inset 0 18px 22px -16px rgba(255,255,255,.12),0 0 0 1px rgba(255,255,255,.06),0 2px 3px rgba(0,0,0,.9),0 14px 24px -8px rgba(0,0,0,1)!important}
</style>
"""
def uygula(s):
    assert s.count('</head>') >= 1
    return s.replace('</head>', CSS + '</head>', 1)
