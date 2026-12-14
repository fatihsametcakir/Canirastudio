"""Sınıf detayı öğrenci kartında yalnızca öğrenci adı (cinsiyet rengi) ve sağdaki kalan ders hapı renkli; Paket/Tek,
bitiş tarihi ve 'N paket + N manuel = toplam N' hapları RENKSİZ (nötr hap) (Fatih 14 Aralık; yalnızca görünüm;
teknik adı: visual noise reduction / neutral chip). Paket Yenileme kartındaki manuel hapı da nötr."""
A1 = """'</span><span class="bil-hap bil-bitis">'+(hicOdemeYok?"""
B1 = """'</span><span class="bil-hap">'+(hicOdemeYok?"""
A0 = """'<span class="bil-hap">'+t('donduruldu')+'</span><span class="bil-hap bil-bitis">'+hakGoster(h,gh)"""
B0 = """'<span class="bil-hap">'+t('donduruldu')+'</span><span class="bil-hap">'+hakGoster(h,gh)"""
A2 = """${dokum?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap bil-manuel">'+dokum"""
B2 = """${dokum?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap">'+dokum"""
A3 = """<span class="bil-hap bil-yen-manuel">"""
B3 = """<span class="bil-hap">"""
def uygula(s):
    for a,b in ((A0,B0),(A1,B1),(A2,B2)):
        assert s.count(a)==1,a
        s=s.replace(a,b)
    if A3 in s: s=s.replace(A3,B3)
    return s
