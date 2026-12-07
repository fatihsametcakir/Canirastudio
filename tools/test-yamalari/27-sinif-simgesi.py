# TEST: Sınıflar sekmesi simgesi "katmanlar" olur (yönetici alt menüsü + eğitmen paneli). Amaç: simgeler isimle özdeşleşsin, ileride isimler kaldırılabilsin.
import re
KATMAN = '<path d="M12 3.5l9 4.8-9 4.8-9-4.8 9-4.8z"/><path d="M3 12.6l9 4.8 9-4.8"/><path d="M3 16.8l9 4.7 9-4.7"/>'
def uygula(s):
    for onc in ('<button class="nav-item c-si" onclick="goTo(\'siniflar\',this)"><div class="nav-icon-wrap">', '<button class="nav-item c-si" id="egtab-siniflar" onclick="egTab(\'siniflar\')"><div class="nav-icon-wrap">'):
        i = s.find(onc)
        assert i >= 0, 'nav düğmesi bulunamadı: ' + onc[:60]
        a = s.index('<svg', i + len(onc)); b = s.index('>', a) + 1; e = s.index('</svg>', b)
        assert a - (i + len(onc)) < 12, 'svg beklenen yerde değil'
        s = s[:b] + KATMAN + s[e:]
    return s
