"""ÖDEME/HAK KURALI (önce test): 4 hafta (28 gün) ve daha uzun pasif kalan öğrencinin ARTI ders hakkı da aktife alınınca sıfırlanır
(eksi dersler için konan kuralın aynısı). Pasife alınma anındaki kalan dersler silinir; yeni ödeme kendi tarihinden başlar; gecikme (-N) aktife alındığı günden sayılır.
Kırmızı çizgi: yalnızca aktife alma tarihi PASIF_ARTI_KURAL_TARIHI ve sonrası olan ya da hâlâ pasif aralıklar; daha önce aktife alınmışların hakkı değişmez.
Kısa pasif (28 günden az) aynen devam eder. Elle (manuel) haklara dokunulmaz."""
def _r(s, a, b):
    assert s.count(a) == 1, ('bulunamadi/tekil degil', a[:70], s.count(a))
    return s.replace(a, b)

def uygula(s):
    # 1) yardımcılar
    s = _r(s, "function pasifBaslangicTahmin(og){",
"""const PASIF_ARTI_KURAL_TARIHI='2026-12-13'; // artı ders sıfırlama kuralı: bu tarih ve sonrasında biten/süren uzun pasif aralıklar
function pasifArtiKesTarihi(pasifAr,dsFn,bas,bitis,odT){ // paket pasife alındığında hâlâ derslik, pasiflik 28 gün+ sürdü: kesim tarihi (pasife alınma günü), yoksa ''
  for(const a of (pasifAr||[])){if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&String(odT||'')<a[1]&&dsFn(bitis)>=a[1])return a[0];}
  return '';
}
function pasifArtiSonDers(si,bas,kt,gecersizFn,dsFn){ // kesim tarihinden önceki son geçerli ders; yoksa başlangıçtan 1 gün önce
  let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()),son=null,g=0;
  while(g++<400&&dsFn(t)<kt){if(!gecersizFn(dsFn(t)))son=new Date(t);t=sinifSonrakiDers(si,t);}
  return son||new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()-1);
}
function pasifBaslangicTahmin(og){""")
    # 2) zincirDonemBasi: kesilmiş (artı hak sıfırlanmış) aralıktan sonra gelen ödeme sıfırdan başlar
    s = _r(s, "pasifAr.some(a=>pasifUzunMu(a)&&(a[0]>_zb||a[2])&&_od>=a[1])",
              "pasifAr.some(a=>pasifUzunMu(a)&&(a[0]>_zb||a[2]||a[1]>=PASIF_ARTI_KURAL_TARIHI)&&_od>=a[1])")
    # 3) hesaplaKayit
    s = _r(s, """    const donemBitis=nDersSonra(donemBas,dersSayisi);
    zincirBitis=donemBitis;
    toplamBitis=donemBitis;""",
"""    let donemBitis=nDersSonra(donemBas,dersSayisi);
    {const _kt=pasifArtiKesTarihi(pasifAr,dateStr,donemBas,donemBitis,od.tarih);if(_kt)donemBitis=pasifArtiSonDers(si,donemBas,_kt,gecersiz,dateStr);} // 4 hafta+ pasif: kalan artı dersler sıfırlanır
    zincirBitis=donemBitis;
    toplamBitis=donemBitis;""")
    # 4) hakediş ders tarihleri
    s = _r(s, """    const{liste,sonTarih}=nDersTarihleri(donemBas,dersSayisi);
    sonuc.push({od:(iadeUygula&&od.iade)?{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:liste});
    zincirBitis=sonTarih;""",
"""    let{liste,sonTarih}=nDersTarihleri(donemBas,dersSayisi);
    {const _kt=pasifArtiKesTarihi(pasifAr,dateStr,donemBas,sonTarih,od.tarih);if(_kt){liste=liste.filter(d=>d<_kt);sonTarih=pasifArtiSonDers(si,donemBas,_kt,gecersiz,dateStr);}} // 4 hafta+ pasif: sıfırlanan dersler hakedişe girmez
    sonuc.push({od:(iadeUygula&&od.iade)?{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:liste});
    zincirBitis=sonTarih;""")
    # 5) Veri Kontrolü açıklaması + çeviri
    eski = "Pasife alındığı anda ödenmiş dersi (+) kalan pasif öğrenciler, tarih sınırı yok. Dersleri pasif süresince donar; aktife alınınca kalan hakla devam eder (bilgi amaçlı)."
    yeni = "Pasife alındığı anda ödenmiş dersi (+) kalan pasif öğrenciler. 4 hafta ve daha uzun pasif kalanın hakkı sıfırlanır, listede görünmez. Dersleri pasif süresince donar; aktife alınınca kalan hakla devam eder (bilgi amaçlı)."
    s = _r(s, "    ['pasifArti','Pasif öğrenci: artı dersi olan','" + eski + "'", "    ['pasifArti','Pasif öğrenci: artı dersi olan','" + yeni + "'")
    s = _r(s, "const TX_EKSTRA=[",
"""const TX_EKSTRA=[
[`""" + yeni + """`,`Inactive students who still had paid lessons (+) when deactivated. Remaining lessons are reset after 4 weeks or more inactive, so they are not listed. Lessons stay frozen while inactive and continue when made active again (for information).`,`Неактивные студенты, у которых при отключении остались оплаченные занятия (+). Если неактивность длится 4 недели и более, остаток обнуляется, и они не отображаются. Занятия заморожены на время неактивности и продолжаются после повторной активации (для информации).`],""")
    return s
