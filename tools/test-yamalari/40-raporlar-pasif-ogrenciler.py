"""Gelir/Gider sekmesi -> "Raporlar"; Pasif Öğrenciler (kampanya mesajı listesi) Yoklama -> Devamsız'dan
Raporlar sayfasına (Tutma Oranı'nın yanına) taşındı. Hesap/veri değişmez, yalnızca yerleşim + ad."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 40: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

CSS = """<style id="raporlar-pasif-css">
#pg-pasif-ogr>*{margin-bottom:var(--bosluk)}
#pg-pasif-ogr #pasif-rapor-content>div[style*="position:sticky"]{background:var(--bg)!important;top:78px!important}
/* Pasif liste: satırlar sıkı, liste gibi */
#pasif-rapor-content .odeme-sinif-body>div[style*="margin-bottom:7px"]{padding:4px 10px!important;margin-bottom:var(--bosluk)!important;gap:10px!important;min-height:0!important;border-radius:10px!important}
#pasif-rapor-content .odeme-sinif-body>div[style*="margin-bottom:7px"] input[type=checkbox]{width:16px!important;height:16px!important}
#pasif-rapor-content .odeme-sinif-body>div[style*="margin-bottom:7px"] [style*="font-size:14px"]{font-size:13.5px!important;line-height:1.25}
#pasif-rapor-content .odeme-sinif-body>div[style*="margin-bottom:7px"] button,#pasif-rapor-content .odeme-sinif-body>div[style*="margin-bottom:7px"] .wa-btn{min-height:0!important;padding:3px 10px!important;font-size:12px!important}
:root[data-acik="1"] #pg-gelirgider .gg-grid>.gg-card:nth-child(6){--gg-c:#a8690c!important;}
</style>
"""

KART = """      <button class="gg-card" style="--gg-c:var(--amber);" onclick="openPasifOgrRapor()">
        <div class="gg-card-baslik" data-i18n="devamsiz_tab_pasif">Pasif Öğrenciler</div>
        <div class="gg-card-ikon">💤</div>
      </button>
"""

SAYFA = """<div class="page" id="pg-pasif-ogr">
  <div id="pasif-rapor-content"></div>
</div>

"""

JS = """
function openPasifOgrRapor(){DEVAMSIZ_SECIM=new Set();DEVAMSIZ_ACIK=new Set();openRaporSayfa('pasif-ogr','devamsiz_tab_pasif',renderDevamsizPasif);}
"""

def uygula(s):
    # 1) Ad: Gelir/Gider -> Raporlar (alt menü kısa etiketi dahil)
    for tr, en, ru in [("nav_gelirgider_k:'Gelir/Gider'", "nav_gelirgider_k:'Finance'", "nav_gelirgider_k:'Финансы'")]:
        s = rep(s, tr, "nav_gelirgider_k:'Raporlar'")
        s = rep(s, en, "nav_gelirgider_k:'Reports'")
        s = rep(s, ru, "nav_gelirgider_k:'Отчёты'")
    s = rep(s, "nav_gelirgider:'Gelir/Gider'", "nav_gelirgider:'Raporlar'")
    s = rep(s, "nav_gelirgider:'Income/Expense'", "nav_gelirgider:'Reports'")
    s = rep(s, "nav_gelirgider:'Доходы/Расходы'", "nav_gelirgider:'Отчёты'")
    s = rep(s, "ad:'💰 Gelir/Gider (sekme ve ana sayfadaki gelir)'", "ad:'💰 Raporlar (sekme, ana sayfadaki gelir, pasif öğrenci listesi)'")
    s = rep(s, "/*TX_BEGIN*/\n", "/*TX_BEGIN*/\n[`💰 Raporlar (sekme, ana sayfadaki gelir, pasif öğrenci listesi)`,`💰 Reports (tab, income on home page, inactive students list)`,`💰 Отчёты (вкладка, доход на главной, список неактивных учеников)`],\n")

    # 2) CSS
    i = s.index('</head>')
    s = s[:i] + CSS + s[i:]

    # 3) Raporlar sayfasına kart (Tutma Oranı'nın yanına) + sayfa
    s = rep(s, """        <div class="gg-card-baslik" data-i18n="ogrenci_tutma_orani">Öğrenci Tutma Oranı</div>
        <div class="gg-card-ikon">📉</div>
      </button>
""", """        <div class="gg-card-baslik" data-i18n="ogrenci_tutma_orani">Öğrenci Tutma Oranı</div>
        <div class="gg-card-ikon">📉</div>
      </button>
""" + KART)
    s = rep(s, "<!-- AYLIK GELİR SAYFASI -->", SAYFA + "<!-- AYLIK GELİR SAYFASI -->")

    # 4) Yoklama -> Devamsız: Pasif sekmesi kalkar
    s = rep(s, """        <button class="tab-btn active" id="devamsiz-tab-pasif" onclick="devamsizTabSec('pasif')" data-i18n="devamsiz_tab_pasif">Pasif Öğrenciler</button>
        <button class="tab-btn" id="devamsiz-tab-2" onclick""", """        <button class="tab-btn active" id="devamsiz-tab-2" onclick""")
    s = rep(s, "  document.getElementById('devamsiz-tab-pasif').classList.toggle('active',tab==='pasif');\n", "")
    s = rep(s, "  if(DEVAMSIZ_TAB==='pasif'){renderDevamsizPasif();return;}\n", "")
    s = rep(s, "devamsizTabSec('pasif');}", "devamsizTabSec('2');}")
    s = rep(s, "function renderDevamsizPasif(){\n  const el=document.getElementById('devamsiz-content');", "function renderDevamsizPasif(){\n  const el=document.getElementById('pasif-rapor-content');if(!el)return;")

    # 5) Sayfa kayıtları
    s = rep(s, "function openTutmaOrani(){openRaporSayfa('tutma-orani','ogrenci_tutma_orani',renderRetention);}", "function openTutmaOrani(){openRaporSayfa('tutma-orani','ogrenci_tutma_orani',renderRetention);}" + JS.rstrip('\n'))
    s = rep(s, "'odeme-bilgi-ayar','tutma-orani','devamsiz','yoklama-log'", "'odeme-bilgi-ayar','tutma-orani','pasif-ogr','devamsiz','yoklama-log'")
    s = rep(s, "'egitmenler':'openEgitmenlerSayfa','tutma-orani':'openTutmaOrani'}", "'egitmenler':'openEgitmenlerSayfa','tutma-orani':'openTutmaOrani','pasif-ogr':'openPasifOgrRapor'}")
    s = rep(s, "'egitmenler':'renderEgitmenlerSayfa','tutma-orani':'renderRetention'}[PAGE]", "'egitmenler':'renderEgitmenlerSayfa','tutma-orani':'renderRetention','pasif-ogr':'renderDevamsizPasif'}[PAGE]")
    s = rep(s, "'egitmenler','odeme-bilgi-ayar','tutma-orani'].includes(PAGE)", "'egitmenler','odeme-bilgi-ayar','tutma-orani','pasif-ogr'].includes(PAGE)")
    return s
