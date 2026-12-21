"""Ana Sayfa 'Aktif Sınıf' kartı: EN/RU başlık, sağdaki 'Bugün' yazısının üstüne biniyordu; yalnızca EN/RU'da yazı küçülür (Türkçe aynı).
Teknik adı: text overlap / responsive font size."""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + '<style id="aktif-sinif-etiket-ru">html[lang="ru"] #lbl-sinif{font-size:8.5px!important;letter-spacing:0!important;white-space:nowrap}html[lang="en"] #lbl-sinif{letter-spacing:.02em!important;white-space:nowrap}</style>\n' + s[i:]
