"""Ana Sayfa çerçeveli bölümler (Paket Yenileme, Bekleyen Ödeme, Özel Ders · Eksik Ödemeler; `.yen-bolum`; açık ve kapalı hali) 3 boyutlu
(Fatih 13 Aralık; elevation / bevel): eski `.yen-bolum{box-shadow:none!important}` kuralı gölgeyi siliyordu. Yalnızca görünüm."""
CSS = """<style id="yen-bolum-golge">
:root:root:root:root :is(#app) .yen-bolum{box-shadow:inset 0 1px 0 var(--el-parla),inset 0 -2px 0 rgba(var(--b3-rgb),var(--b3-a)),var(--el-g1)!important}
</style>
"""
def uygula(s):
    assert s.count('</head>') >= 1
    return s.replace('</head>', CSS + '</head>', 1)
