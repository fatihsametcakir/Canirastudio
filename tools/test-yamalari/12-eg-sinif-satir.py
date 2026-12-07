# Eğitmen paneli > Sınıflar: başlık satırında bilgi, Yoklama düğmesi ve ok arası boşluk; ok standart (⌄, 28px yuvarlak çerçeve).
CSS = r'''
:root:root #egitmen-screen .odeme-sinif-baslik{gap:10px;padding:10px 12px 10px 12px}
#egitmen-screen .odeme-sinif-baslik>div:first-child{flex:1 1 0;min-width:0}
#egitmen-screen .odeme-sinif-baslik .btn,#egitmen-screen .odeme-sinif-baslik .badge{flex:none;margin:0;white-space:nowrap}
#egitmen-screen .odeme-sinif-baslik .btn{min-width:84px;padding:0 12px}
#egitmen-screen .odeme-sinif-baslik .eg-chev{margin:0 0 0 2px}
'''
def uygula(s):
    a = "</style>\n<script>"
    assert s.count(a) == 1
    s = s.replace(a, CSS + a)
    e = '''<span class="eg-chev ${acik?'acik':''}">▼</span>'''
    assert s.count(e) >= 1
    return s.replace(e, '''<span class="eg-chev ${acik?'acik':''}">⌄</span>''')
