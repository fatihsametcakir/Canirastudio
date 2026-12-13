"""Açılış ekranı görsel yenilemesi (Fatih 14 Aralık; teknik adı: splash screen polish / lighting): yalnızca AÇIK temada zemin;
üst ve alttaki koyu kahve bantlar ile logonun arkasındaki pembe-mor leke (çamurlu görünüyordu) yerine sıcak kâğıt zemin,
yukarıdan yumuşak altın ışık, logonun arkasında hafif altın parıltı ve kenarlara doğru çok hafif sıcak gölge (vignette).
Taçlar, logo, çerçeve, yazılar, imza, süre ve tüm animasyonlar AYNEN; koyu tema değişmez."""
CSS = """<style id="acilis-acik-zemin">
:root[data-acik="1"] #splash{background:
 radial-gradient(ellipse 120% 55% at 50% -6%,rgba(255,243,214,.95),rgba(255,243,214,0) 62%),
 radial-gradient(ellipse 70% 38% at 50% 40%,rgba(217,172,82,.16),rgba(217,172,82,0) 70%),
 radial-gradient(ellipse 130% 95% at 50% 48%,rgba(90,61,10,0) 58%,rgba(90,61,10,.15) 100%),
 linear-gradient(180deg,#f7f1e3 0%,#f1e9d8 60%,#ebe1cc 100%)!important}
</style>
"""
def uygula(s):
    return s.replace('</head>', CSS+'</head>', 1)
