"""YAZI TİPİ STANDARDI (Fatih 30 Aralık 08:58/09:21): iki yazı tipi. Başlık ve marka Cormorant Garamond, geri kalan her şey Inter
(Türkçe, Kiril ve ₺ aynı ailede). Fraunces ve DM Sans kalkar; açılıştaki el yazısı imza (Great Vibes) aynen. Yalnızca görünüm.
Teknik adı: typography system / font pairing."""
import re

ESKI_BAG = 'family=DM+Sans:wght@300;400;500;600&family=Fraunces:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,600&'
T = r"\\?'?"
KURAL = [
    (rf"({T}Cormorant Garamond{T}),(\s*){T}Fraunces{T},", r"\1,\2Georgia,"),
    (rf"{T}Fraunces{T},(\s*)Georgia,(\s*)serif", r"Inter,\1system-ui,\2sans-serif"),
    (rf"{T}DM Sans{T},(\s*)sans-serif", r"Inter,\1sans-serif"),
    (rf"{T}Fraunces{T},(\s*)serif", r"Inter,\1sans-serif"),
]

# Büyük başlıklar: sayfa adı, pencere başlığı, sınıf adı (eski 'tek yazı tipi' kuralı bunları da eziyordu; :not(#_#_#_) onu yener). Kart başlıkları Inter.
SON = "/* === /TEK YAZI TİPİ === */"
B = ":is(.bb-baslik,.bb-mini,.topbar-page-title,.sheet-title,.sinif-detay-adi):not(#_#_#_)"
BASLIK = f"""{B},{B} *{{font-family:'Cormorant Garamond',Georgia,serif!important;}}
:root:root .topbar-page-title,:root:root .bb-mini{{font-size:21px;letter-spacing:.01em;}}
:root:root .bb-baslik{{font-size:33px;}}
"""

# Dönem kutularındaki tarihler 360px'te EN'de 7 puntonun altına inmesin
YER = [
    ("minmax(0,1fr));gap:6px;margin-top:8px;container-type:inline-size;}", "minmax(0,1fr));gap:6px 4px;margin-top:8px;container-type:inline-size;}"),
    ("(var(--sut) - 1)*6px)/var(--sut) - 8px)/var(--en,10)));", "(var(--sut) - 1)*4px)/var(--sut) - 6px)/var(--en,10)));letter-spacing:-.02em;"),
    ("c.measureText(x).width))/100*1.05)", "c.measureText(x).width))/100*1.02)"),
    # Sınıf kartı: öğrenci sayısı rozeti ile seviye etiketi 360px'te birbirine binmesin
    (".cins-tire{display:inline-block;margin:0 7px;", ".cins-tire{display:inline-block;margin:0 4px;"),
    (".cins-k{margin-left:12px", ".cins-k{margin-left:8px"),
    (".sinif-karti>.sv-hap{position:absolute;", ".sinif-karti>.sv-hap{gap:4px;padding:0 8px;position:absolute;"),
    ('html[lang="en"] #lbl-sinif{font-size:9.5px', 'html[lang="en"] #lbl-sinif{font-size:9px'),
    ("#m-og-detay .detay-tab{flex:1 1 auto;padding:8px 3px;font-size:clamp(10px,3vw,12px)}", "#m-og-detay .detay-tab{flex:1 1 auto;padding:8px 2px;font-size:clamp(10px,3vw,12px);letter-spacing:-.03em}"),
    # Türkçe ve Kiril harflerin dosyası ilk kullanımda iniyor, başlık o an boy değiştiriyordu: açılışta hepsi istenir
    ("  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(zamanla);\n", """  if(document.fonts&&document.fonts.ready){['600 20px "Cormorant Garamond"','400 14px Inter'].forEach(function(y){document.fonts.load(y,'Aığşİ₺Яж').catch(function(){});});document.fonts.ready.then(zamanla);document.fonts.addEventListener('loadingdone',zamanla);}\n"""),
]


def degis(s):
    s = s.replace(ESKI_BAG, 'family=Inter:wght@300..800&').replace('=== TEK YAZI TİPİ: Fraunces (Sınıflar kartlarındaki gibi). Geri almak için bu bloğu sil. ===', '=== YAZI TİPİ STANDARDI: her yer Inter, başlık ve marka Cormorant Garamond ===')
    for e, y in KURAL:
        s = re.sub(e, y, s)
    return s


def uygula(s):
    assert s.count(ESKI_BAG) == 1
    s = degis(s)
    for e, y in YER + [(SON, BASLIK + SON)]:
        assert s.count(e) == 1, (s.count(e), e)
        s = s.replace(e, y)
    assert not re.search(r'Fraunces|DM Sans|DM\+Sans', s), re.search(r'.{40}(Fraunces|DM Sans|DM\+Sans).{40}', s).group(0)
    return s
