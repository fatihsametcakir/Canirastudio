"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): ÖDEME/HAK KURALI — 4 haftadan uzun pasif kalan öğrencinin gecikmesi sıfırlanır.
Kural (Fatih, 10 Aralık): pasif kalma süresi 4 haftayı (28 gün) bulduysa, aktife alınınca eksi (gecikme) dersleri 0 olur ve öğrenci sıfırdan başlar:
 - gecikme (−N) yalnızca aktife alındığı günden itibaren sayılır (`hesaplaKayit` borç döngüsü);
 - aktife alındıktan sonra girilen ödeme önceki paketin bitişinden DEVAM ETMEZ, kendi tarihinden başlar (`zincirDonemBasi`).
4 haftadan kısa pasif kalan öğrenci kaldığı yerden devam eder (−1/−2/−3 korunur; yama 17 aynen).
Artı dersi olan öğrencide değişiklik yok (hak pasifken zaten donar). Kırmızı çizgi: yalnızca `PASIF_KURAL_TARIHI` ve sonrasında biten (ya da hâlâ süren) pasif aralıklara uygulanır (`ogrenciPasifAraliklari` süzgeci);
daha önce aktife alınmış öğrencilerin şu anki hakları değişmez. Canlıya alınırken `functions/hesap.js` yeniden üretilmeli (`zincirDonemBasi` içinde)."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)

def uygula(s):
    # 1) yardımcı: 4 hafta (28 gün) ve daha uzun pasif aralığı
    s = rep(s, "function ogrenciPasifAraliklari(ogId){",
      "function pasifUzunMu(a){return Math.round((new Date(a[1]+'T00:00:00')-new Date(a[0]+'T00:00:00'))/86400000)>=28;} // 4 hafta (bir dönem) ve üstü pasif kalma: gecikme sıfırlanır\nfunction ogrenciPasifAraliklari(ogId){")
    # 2) zincir: uzun pasiften sonra girilen ödeme önceki paketin bitişinden devam etmez
    s = rep(s, "  const sn=sonraki();\n  if(odemeIlkDers<=sn)return sn;",
      "  if(pasifAr&&pasifAr.length){const _zb=dateStrFn(zincirBitis),_od=(od&&od.tarih)||'';if(pasifAr.some(a=>pasifUzunMu(a)&&a[0]>_zb&&_od>=a[1]))return odemeIlkDers;} // paket pasife alınmadan ÖNCE bitmişti, 4 haftadan uzun pasif kaldı: yeni ödeme sıfırdan başlar\n  const sn=sonraki();\n  if(odemeIlkDers<=sn)return sn;")
    # 3) gecikme: uzun pasiften aktife alınma gününden önceki ders günleri sayılmaz
    s = rep(s, "      while(tb<bugun&&borc<60){if(!gecersiz(dateStr(tb)))borc++;tb=sinifSonrakiDers(si,tb);}",
      "      const _R=(pasifAr.filter(pasifUzunMu).map(a=>a[1]).sort().pop())||'';\n      while(tb<bugun&&borc<60){if(!gecersiz(dateStr(tb))&&dateStr(tb)>=_R)borc++;tb=sinifSonrakiDers(si,tb);}")
    return s
