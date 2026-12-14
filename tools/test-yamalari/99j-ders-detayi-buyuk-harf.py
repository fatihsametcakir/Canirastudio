"""(1) Sınıf detayı öğrenci kartında alttaki hap 'Kalan ders: …' yerine yalnızca manuel hakkı varsa 'Ders Detayı: 4 Paket + 1 Manuel'
(kalan ders sayısı zaten sağ üstteki rozette); dondurulmuşta ayrıca kalan ders hapı yok (Fatih 14 Aralık).
(2) Kısa etiketlerde her kelimenin ilk harfi büyük (teknik adı: title case): rozetler (.badge), bilgi hapları (.bil-hap, .sd-hap),
P/T hapı; '3 Ders', 'Tek Ders', 'Kalan Ders: 1 (0 Paket + 1 Manuel)', 'Paketi Bitti', 'Son Ders Kaldı'. CSS text-transform,
dil Türkçe/İngilizce iken (html lang ile Türkçe İ/ı doğru); Rusça'da uygulanmaz (Rusçada başlık büyük harfi kullanılmaz)."""
A = """${(dokum||donduruldu)&&k.tip==='paket'?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap">'+kalanDersMetni(h,gh)+'</span></div>':''}"""
B = """${manuelKisa(h)&&k.tip==='paket'?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap">'+L3('Ders Detayı','Lesson Breakdown','Состав уроков')+': '+manuelKisa(h)+'</span></div>':''}"""
CSS = """<style id="baslik-harf-css">
html:not([lang="ru"]) :is(.badge,.bil-hap,.sd-hap,.oc-tip){text-transform:capitalize}
</style>
"""
def uygula(s):
    assert s.count(A)==1,s.count(A)
    s=s.replace(A,B)
    return s.replace('</head>',CSS+'</head>',1)
