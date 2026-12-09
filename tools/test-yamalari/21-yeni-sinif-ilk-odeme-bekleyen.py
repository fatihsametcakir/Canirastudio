"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): öğrenci bir sınıfa eklenmiş ama o sınıfta HİÇ ödemesi yoksa
Ana Sayfa'da "Paket Yenileme"de ("paketi bitti") değil, "Bekleyen Ödeme"de "İlk ödeme bekleniyor" olarak görünür (yenilenecek paket yok).
Yalnızca liste/sayaç gösterimi (`getYaklasanlar`); ders hakkı ve borç hesabı değişmez."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)
def uygula(s):
    return rep(s, "if(!og||(og.durum||'aktif')==='pasif')return;const h=hesaplaKayit(k.ogrenciId,si.id);",
      "if(!og||(og.durum||'aktif')==='pasif')return;if(!S.odemeler.some(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===si.id))return;const h=hesaplaKayit(k.ogrenciId,si.id);")
