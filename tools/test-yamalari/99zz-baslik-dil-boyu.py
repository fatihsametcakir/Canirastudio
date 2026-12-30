"""EN/RU'da üst çubuktaki 'Can & Irina Dance Studio' ve Ana Sayfa'daki 'Details / Детали' düğmesi Türkçedeki boyda kalır (Fatih 30 Aralık 15:54; yalnızca görünüm).
Aynısı src/dil içinde de var; onaylanınca kaynak.html'e işlenip bu dosya silinir."""
def deg(s, a, b, n=1):
    assert s.count(a) == n, (s.count(a), a)
    return s.replace(a, b)
def uygula(s):
    i = s.index('</head>')
    s = s[:i] + '<style>#anasayfa-stats-row .stat-card.s1>.og-bilgi-pil{justify-content:center;}</style>' + s[i:]
    s = deg(s, "return tw/olcek(el)>cw-1;", "return tw/olcek(el)>cw+(ic?-1:1); /* iç boşluğu yoksa tam oturması taşma değildir */")
    s = deg(s, "el.closest('svg,#toast-container,.toast,.drawer-hizli", "el.closest('svg,#toast-container,.toast,.topbar-title,.drawer-hizli")
    s = deg(s, "el.closest('svg,.drawer-hizli,.stat-val,#portal-hos-geldin,.bil-satir", "el.closest('svg,.topbar-title,.drawer-hizli,.stat-val,#portal-hos-geldin,.bil-satir")
    return deg(s, """    var v=n.nodeValue,o=TX_ORJ.get(n);
    if(o&&o.out===v)return o.tr;
    var tv=v.trim();if(!tv)return null;
""", """    var v=n.nodeValue,o=TX_ORJ.get(n),tv=v.trim();if(!tv)return null;
    // Aynı çeviri iki Türkçe metne denk gelebilir ('Details' = 'Detay' ve 'Dağılımı gör'): öğenin kendi çeviri anahtarı varsa onun Türkçesi esastır
    var ank=n.parentElement&&n.parentElement.getAttribute('data-i18n'),ta=ank&&TRANSLATIONS.tr[ank];
    if(typeof ta==='string'&&String(TRANSLATIONS[LANG][ank]).trim()===tv)return v.replace(tv,()=>ta.trim());
    if(o&&o.out===v)return o.tr;
""")
