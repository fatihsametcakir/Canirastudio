"""Tek dersten PAKETE çevrilip henüz paket ödemesi girilmeyen öğrencide gecikme (−N) görünür (Fatih 16 Aralık; ÖDEME/HAK KURALI → önce test).
Eski: son ödemesi tek ders olan kayıt 'geldikçe öder' sayılıp gecikmesi hiç hesaplanmıyordu: pakete çevrilince 0 kalıyor, ders günleri geçse de −1/−2 çıkmıyordu.
Yeni: Kayıt İşlemleri'nde 'Pakete çevir' yapıldığı gün kayda `paketeGecis` (YYYY-MM-DD) yazılır; son ödemesi tek ders olsa da bu tarihten itibaren geçen ders günleri gecikme (−N) sayılır
(paket yenileme/bekleyen ödeme listesinde −N). Paket ödemesi girilince mevcut kural (99y) paketi ödeme gününden başlatır.
KIRMIZI ÇİZGİ: yalnızca bundan sonra pakete çevrilen kayıtlar (`paketeGecis` alanı olanlar); mevcut kayıtlar ve hakları aynen. Tek Ders'e geri çevirince alan temizlenir."""
A1 = "const kayitlar=si.kayitlar.map(x=>x.id!==CUR_KAYIT?x:{...x,tip:yeni});"
Y1 = "const kayitlar=si.kayitlar.map(x=>x.id!==CUR_KAYIT?x:{...x,tip:yeni,paketeGecis:(yeni==='paket'?bugunTarih():null)});"
A2 = "if(kalan===0&&!manuelYok&&(siraliOd[siraliOd.length-1].odTip!=='tekders'||siraliOd[siraliOd.length-1].hediye)){"
Y2 = "if(kalan===0&&!manuelYok&&(siraliOd[siraliOd.length-1].odTip!=='tekders'||siraliOd[siraliOd.length-1].hediye||k.paketeGecis)){"
A3 = "      tb=sinifSonrakiDers(si,tb);\n"
Y3 = ("      tb=sinifSonrakiDers(si,tb);\n"
      "      if(k.paketeGecis&&siraliOd[siraliOd.length-1].odTip==='tekders'&&!siraliOd[siraliOd.length-1].hediye){while(tb<bugun&&dateStr(tb)<k.paketeGecis)tb=sinifSonrakiDers(si,tb);} // pakete çevrilmeden önceki dersler gecikme sayılmaz\n")
def uygula(s):
    for a in (A1, A2, A3):
        assert s.count(a) == 1, '99z: bulunamadı/çoklu: %s (%d)' % (a[:50], s.count(a))
    return s.replace(A1, Y1, 1).replace(A2, Y2, 1).replace(A3, Y3, 1)
