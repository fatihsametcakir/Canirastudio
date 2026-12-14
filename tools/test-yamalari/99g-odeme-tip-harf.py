"""Ödemeler öğrenci kartı: 'Paket' / 'tek' hapı kalktı; yerine sağ üstte durum rozetinin (Ödendi / Son ders kaldı…) solunda
küçük yuvarlak harf hapı: paket P, tek ders T (EN P/D, RU П/Р; basılı tutmadan, title'da tam adı) (Fatih 14 Aralık;
yalnızca görünüm; teknik adı: compact type indicator / monogram badge). Dondurulmuş kayıtta '🥶 Donduruldu' hapı kalır."""
A1 = "'<span class=\"bil-hap\">'+(donduruldu?'🥶 '+t('donduruldu'):k.tip==='paket'?t('paket'):t('tek'))+'</span>'"
B1 = "(donduruldu?'<span class=\"bil-hap\">🥶 '+t('donduruldu')+'</span>':'')"
A2 = '<div style="text-align:right;flex-shrink:0;">${statusBadge}'
B2 = '<div style="text-align:right;flex-shrink:0;"><div class="oc-ust-sag">${k._eski?\'\':`<span class="oc-tip" title="${k.tip===\'paket\'?L3(\'Paket\',\'Package\',\'Пакет\'):L3(\'Tek ders\',\'Drop-in\',\'Разовое\')}">${k.tip===\'paket\'?L3(\'P\',\'P\',\'П\'):L3(\'T\',\'D\',\'Р\')}</span>`}${statusBadge}</div>'
CSS = """<style id="oc-tip-css">
.oc-ust-sag{display:flex;align-items:center;justify-content:flex-end;gap:4px}
.oc-tip{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;box-sizing:border-box;border-radius:99px;font-size:11px;font-weight:700;line-height:1;color:var(--text2);background:color-mix(in srgb,var(--text) 7%,transparent);border:1px solid color-mix(in srgb,var(--text) 22%,transparent)}
</style>
"""
def uygula(s):
    for a,b in ((A1,B1),(A2,B2)):
        assert s.count(a)==1,(s.count(a),a[:60])
        s=s.replace(a,b)
    return s.replace('</head>',CSS+'</head>',1)
