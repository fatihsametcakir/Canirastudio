"""Özel Dersler → Öğrenciler liste sırası KURALA bağlandı (Fatih 15 Aralık: 'neye göre sıralıyoruz, bir kurala bağlayalım'; seçimi: 'ödemesi eksik olan üstte').
Eski: saati kalanlar üstte, kalan hepsi altta; grup içi ilk paketin oluşturulma sırası (kim ne zaman geldiyse).
Yeni: 1) ödemesi eksik olanlar (paketi bitmiş olsa da) 2) saati kalan paketi olanlar 3) paketi bitmiş/ödemesi tamam olanlar ('Aktif paketi olmayanlar' başlığı bu gruba gelir);
her grubun içinde ada göre A-Z (Türkçe sıralama, Ad + Soyad). Yalnızca gösterim sırası; veri/hesap değişmez."""
A1 = "const siraliHepsi=[...liste].sort((a,b)=>ilkPaketZamani(a)-ilkPaketZamani(b));"
Y1 = "const siraliHepsi=[...liste].sort((a,b)=>(((a.ad||'')+' '+(a.soyad||'')).localeCompare(((b.ad||'')+' '+(b.soyad||'')),'tr')));"
A2 = "const sirali=[...siraliHepsi.filter(aktifPaketliMi),...siraliHepsi.filter(og=>!aktifPaketliMi(og))].filter(aramaUyar).filter(og=>OZEL_OG_EG==='hepsi'||ozelOgEgitmenIds(og).includes(OZEL_OG_EG));"
Y2 = ("const ogEksikMi=og=>S.ozelPaketler.some(p=>p.ogrenciId===og.id&&ozelPaketEksikTutar(p)>0);"
      "const siraTaban=siraliHepsi.filter(aramaUyar).filter(og=>OZEL_OG_EG==='hepsi'||ozelOgEgitmenIds(og).includes(OZEL_OG_EG));"
      "const sirali=[...siraTaban.filter(ogEksikMi),...siraTaban.filter(og=>!ogEksikMi(og)&&aktifPaketliMi(og)),...siraTaban.filter(og=>!ogEksikMi(og)&&!aktifPaketliMi(og))];")
A3 = "const aktifSayisi=sirali.filter(aktifPaketliMi).length;"
Y3 = "const aktifSayisi=sirali.findIndex(og=>!ogEksikMi(og)&&!aktifPaketliMi(og));"
def uygula(s):
    for a in (A1, A2, A3):
        assert s.count(a) == 1, '99w: bulunamadı/çoklu: %s (%d)' % (a[:50], s.count(a))
    return s.replace(A1, Y1, 1).replace(A2, Y2, 1).replace(A3, Y3, 1)
