"""Parametreler: kart başlığındaki kira tutarı önizlemesi kaldırılır (Fatih 21 Aralık 00:17: 'Burada kirayı göstermene gerek yok, içine girince zaten görüyoruz').
Teknik adı: redundant information / progressive disclosure. Grup kirası, Özel ders stüdyo kirası ve Cumartesi pratik kirası başlıkta tutar göstermez;
'Pratik Yapılmayan Günler' sayısı kalır. Yalnızca görünüm, hesap/veri DEĞİŞMEZ."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "    ['x_grup_kira_baslik',function(){return para(sinifKiraTarihte({},bugun));}],\n", "")
    s = _de(s, "    ['ozel_ders_studyo_kirasi',function(){return para(ozelStudyoKiraTarihte(bugun));}],\n", "")
    s = _de(s, "    ['x_pratik_kira_baslik',function(){var p=pratikKiraTarihte(bugun);return p.saat+' '+sa+' · '+para(p.saatlikUcret)+'/'+sa;}],\n", "")
    return s
