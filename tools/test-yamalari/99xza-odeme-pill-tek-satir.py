"""YALNIZCA TEST (Fatih onaylayınca canlıya alınır, sonra bu dosya silinir): Ödemeler öğrenci kartında bilgi hapları tek satır.
Fatih 20 Aralık 13:33 (ekran görüntüsüyle): 'Kalan Ders / Bitiş üstte tek satırda, Ada'da iki satıra çıkıyor; manuel dersi olunca iki satır olsun, diğerlerinde tek satır.'
Sebep: haplar sol sütunda, sağ sütun (P + durum rozeti + tutar) rozet uzunluğuna göre genişliyor ('Son Ders Kaldı' > 'Paketi Bitti') ve sol sütun daralınca ikinci hap alta düşüyordu.
Çözüm: manuel hakkı YOKSA hap satırı sol sütundan çıkıp kartın tam genişliğinde (isim satırının altında) tek satır olur; manuel hakkı VARSA eski yerinde kalır (sarabilir).
Yalnızca görünüm; hesap/hak DEĞİŞMEZ. Teknik adı: layout / full-width row (responsive wrap).
"""
BAS = '<div class="bil-satir bil-sar oc-alt" style="font-size:11px;">'
def uygula(s):
    i = s.index(BAS)
    j = s.index("</div></div>\n          </div>", i)          # hap satırı + sol sütun kapanışı
    satir = s[i:j] + "</div>"                                    # hap satırı (tam)
    # sol sütun: yalnızca manuel varsa
    yeni_sol = "${_ocMan?`" + satir + "`:''}</div>"
    s = s[:i] + yeni_sol + s[j+len("</div></div>"):]
    # sağ blok kapandıktan sonra başlık satırı biter; hap satırını tam genişlikte ekle
    k = s.index('<div class="oc-aksiyon"', i)
    ek = "${_ocMan?'':`" + satir.replace('class="bil-satir bil-sar oc-alt" style="font-size:11px;"', 'class="bil-satir oc-alt oc-alt-tam" style="font-size:11px;flex-wrap:nowrap!important;margin-top:4px;"') + "`}\n        "
    s = s[:k] + ek + s[k:]
    # değişken: kayıt başında hesaplanır
    a = s.index("html+=`<div class=\"odeme-card oc-${")
    s = s[:a] + "const _ocMan=!!(h&&!donduruldu&&k.tip==='paket'&&manuelKisa(h));\n      " + s[a:]
    css = '<style id="oc-alt-tam-css">.oc-alt-tam{max-width:100%}.oc-alt-tam>.bil-hap{min-width:0}</style>\n'
    b = s.rindex('</body>')
    return s[:b] + css + s[b:]
