"""(1) Ana Sayfa Aktif Öğrenci / Aktif Sınıf kartları yukarı doğru küçüldü (Fatih 13 Aralık): min-height 88 → 0, 'Bugün' başlığı kart
başlığıyla aynı satırda (sağda), iki hap küçük ve alt alta; kart ≈72px. (2) Koyu temada `.yen-bolum` 3D belirgin: parlak üst kenar,
üstten aşağı hafif ışık geçişi, alt koyu bant, çerçeve dışında ince ışık halkası (siyah zeminde gölge görünmez). Yalnızca görünüm."""
CSS = """<style id="stat-kart-kucult">
:root:root #anasayfa-stats-row .stat-card{min-height:0!important;padding-top:10px!important;padding-bottom:10px!important}
:root:root #anasayfa-stats-row .stat-card.s2>#st-sinif-detay{grid-row:1/3;align-self:start;margin-top:0!important;display:flex;flex-direction:column;align-items:flex-end;gap:3px}
:root:root #anasayfa-stats-row .stat-card.s2>#st-sinif-detay>div:first-child{margin:0!important;line-height:1.2;font-size:10.5px}
:root:root #anasayfa-stats-row .stat-card.s2>#st-sinif-detay>div:not(:first-child){margin:0!important}
:root:root #anasayfa-stats-row .stat-card.s2>#st-sinif-detay .bil-hap{height:17px;padding:0 7px;font-size:10px}
:root:root #anasayfa-stats-row .stat-card.s2>.stat-label{grid-column:1}
:root:root:not([data-acik="1"]) :is(#app) .yen-bolum{
 background-image:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,0) 42%)!important;
 border-color:rgba(255,255,255,.2)!important;
 box-shadow:inset 0 1px 0 rgba(255,255,255,.34),inset 0 -3px 0 rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.9),0 1px 0 1px rgba(255,255,255,.09),0 10px 22px -8px rgba(255,255,255,.10)!important}
</style>
"""
def uygula(s):
    assert s.count('</head>') >= 1
    return s.replace('</head>', CSS + '</head>', 1)
