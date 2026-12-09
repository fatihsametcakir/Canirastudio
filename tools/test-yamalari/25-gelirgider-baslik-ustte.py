"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silindi): Gelir/Gider menü kartlarında başlık simgenin ÜSTÜNDE.
Kart ızgara olur: üst satırda başlık (solda) + standart ok (sağda), alt satırda simge; Sınıf Detayları'nda eğitmen uyarı kutusu simgenin yanında (alt satır).
Yalnızca yerleşim; tıklama/uyarı/rozet mantığı aynı (uyarı kutusu `.gg-card` doğrudan çocuğu olur). TR/EN/RU metinleri değişmedi."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)

CSS = """
<style id="test-gg-baslik-ustte">
:root:root:root #pg-gelirgider .gg-card{display:grid!important;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"t t o" "i a a";align-items:center;column-gap:14px;row-gap:8px;max-height:none!important;padding:12px 16px!important;}
:root:root:root #pg-gelirgider .gg-card .gg-card-baslik{grid-area:t;flex:none;min-width:0;}
:root:root:root #pg-gelirgider .gg-card .gg-card-ikon{grid-area:i;}
:root:root:root #pg-gelirgider .gg-card::after{grid-area:o;justify-self:end;align-self:center;margin-left:0;}
:root:root:root #pg-gelirgider .gg-card.eg-uyari .eg-uyari-alan{grid-area:a;margin-top:0!important;min-width:0;}
</style>
"""
def uygula(s):
    for ikon, baslik_html in [
        ('📊', '<div class="gg-card-baslik" data-i18n="aylik_gelir">Aylık Gelir</div>'),
        ('💰', '<div class="gg-card-baslik" data-i18n="gider_raporu">Gider Raporu</div>'),
        ('📈', '<div class="gg-card-baslik" data-i18n="aylik_gelir_trendi">Aylık Gelir Trendi</div>'),
        ('📉', '<div class="gg-card-baslik" data-i18n="ogrenci_tutma_orani">Öğrenci Tutma Oranı</div>'),
    ]:
        eski = '        <div class="gg-card-ikon">%s</div>\n        %s\n' % (ikon, baslik_html)
        yeni = '        %s\n        <div class="gg-card-ikon">%s</div>\n' % (baslik_html, ikon)
        s = rep(s, eski, yeni)
    eski = ('        <div class="gg-card-ikon">🎓</div>\n'
            '        <div class="gg-card-baslik"><span data-i18n="sinif_detaylari">Sınıf Detayları</span>'
            '<div class="eg-uyari-alan" role="button" tabindex="0" onclick="egBekleyenPopupAc(event)"><span class="eg-rozet"></span><div class="eg-metin"><div class="eg-alt" data-i18n="eg_ucret_var">Ödenmemiş eğitmen ücreti var</div></div></div></div>\n')
    yeni = ('        <div class="gg-card-baslik"><span data-i18n="sinif_detaylari">Sınıf Detayları</span></div>\n'
            '        <div class="gg-card-ikon">🎓</div>\n'
            '        <div class="eg-uyari-alan" role="button" tabindex="0" onclick="egBekleyenPopupAc(event)"><span class="eg-rozet"></span><div class="eg-metin"><div class="eg-alt" data-i18n="eg_ucret_var">Ödenmemiş eğitmen ücreti var</div></div></div>\n')
    s = rep(s, eski, yeni)
    j = s.rindex('</body>')
    return s[:j] + CSS + s[j:]
