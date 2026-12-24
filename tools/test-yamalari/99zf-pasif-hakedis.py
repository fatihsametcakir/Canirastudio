"""İadesiz pasife almada sıfırlanan derslerin parası, pasife alındığı günün dönemine eğitmen hak edişi olarak yazılır
(Fatih 24 Aralık 18:25: 'kalan hak ediş bakiyesini direkt mevcut bulunduğu dönemin içine yansıt'; HAK EDİŞ KURALI → onaya kadar yalnızca test).
Ders düşmedeki `dusum` düzeni (99zc) kullanılır: ders başı ücret değişmez, geçmiş dönemler değişmez, toplam = alınan para.
Yalnız PASIF_SIFIR_TARIHI (25 Aralık) ve sonrası pasife almalarda; öğrencinin ders hakkı hesabı DEĞİŞMEZ. Canlıya alırken hesap.js yeniden üretilir.
99zc ve 99ze'den sonra çalışır."""


def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)


def uygula(s):
    s = _de(s, "if(_kt){liste=liste.filter(d=>d<_kt);sonTarih=pasifArtiSonDers(si,donemBas,_kt,gecersiz,dateStr);}} // 4 hafta+ pasif: sıfırlanan dersler hakedişe girmez",
            "if(_kt){const _tum=liste.length;liste=liste.filter(d=>d<_kt);sonTarih=pasifArtiSonDers(si,donemBas,_kt,gecersiz,dateStr);\n"
            "      if(_kt>=PASIF_SIFIR_TARIHI&&_tum>liste.length){_pasifKes=true;_dus=(_dus||[]).concat(Array(_tum-liste.length).fill(od.tarih>_kt?od.tarih:_kt));}}} // sıfırlanan derslerin ücreti pasife alındığı günün dönemine yazılır (25 Aralık öncesi pasifler eskisi gibi)")
    s = _de(s, "    const _dus=od.dersDusum?", "    let _pasifKes=false,_dus=od.dersDusum?")
    s = _de(s, ",...(_dus?{dusum:_dus}:{})});", ",...(_dus?{dusum:_dus}:{}),...(_pasifKes?{pasifKes:true}:{})});")
    # dondurma çözülünce etiketleme, pasifte kesilen ödemenin ders sayısını kalıcı kısaltmasın (ücret geçmiş derslere kayardı)
    s = _de(s, "  for(const{od,tarihler} of dagilim){\n    if(!tarihler.length||od.iade)continue;", "  for(const{od,tarihler,pasifKes} of dagilim){\n    if(!tarihler.length||od.iade||pasifKes)continue;")
    # iadesiz adımında tutar yazsın + geçmiş
    s = _de(s, "  document.getElementById('pu-hak').textContent=hak;", "  var _he=Math.round((c.plan&&c.plan.toplam)||0);\n  document.getElementById('pu-hak').textContent=hak+(_he?'.\\n'+L3('Kalan '+_he.toLocaleString(LC())+' ₺ bugünün dönemine, eğitmen hak edişine yazılır.','The remaining '+_he.toLocaleString(LC())+' ₺ is credited to the instructor for today’s period.','Остаток '+_he.toLocaleString(LC())+' ₺ засчитывается педагогу в текущем периоде.'):'');")
    s = _de(s, "#m-pasif-uyari .pu-hak{", "#m-pasif-uyari .pu-hak{white-space:pre-line;")
    s = _de(s, "iade:plan?Math.round(plan.toplam||0):0};", "iade:plan?Math.round(plan.toplam||0):0,hakedis:plan?0:Math.round(ogrenciIadeHesapla(id).toplam||0)};")
    s = _de(s, "arti?L3('İade yapılmadı','No refund','Без возврата'):'';", "arti?L3('İade yapılmadı','No refund','Без возврата')+(p.hakedis?' · '+L3(Number(p.hakedis).toLocaleString(LC())+' ₺ hak edişe yazıldı',Number(p.hakedis).toLocaleString(LC())+' ₺ credited to instructor',Number(p.hakedis).toLocaleString(LC())+' ₺ засчитано педагогу'):''):'';")
    return s
