"""Açılış ekranında imza (Fatih Samet Çakır) AÇIK temada belirgin olsun (Fatih 16 Aralık 02:42: 'koyu temadaki gibi belirgin olmuyor; gold rengiyle oyna; başka hiçbir şey değişmesin').
Teknik adı: contrast adjustment / theme-specific color token. Yalnızca açık temada imza degradesinin (`#spr`, SVG stop) renkleri koyulaştırılır (açık altın → derin altın/bronz); koyu tema,
şekil, kalınlık, animasyon, süre, diğer öğeler aynen. Sıcak kâğıt zeminde (#f1ecdf) kontrast artar."""
CSS = """
<style id="acilis-isim-acik-css">
:root[data-acik="1"] #splash #spr stop:nth-child(1){stop-color:#a9781f}
:root[data-acik="1"] #splash #spr stop:nth-child(2){stop-color:#8a5f12}
:root[data-acik="1"] #splash #spr stop:nth-child(3){stop-color:#9c6d18}
:root[data-acik="1"] #splash #spr stop:nth-child(4){stop-color:#76500c}
:root[data-acik="1"] #splash #spr stop:nth-child(5){stop-color:#5f4008}
</style>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
