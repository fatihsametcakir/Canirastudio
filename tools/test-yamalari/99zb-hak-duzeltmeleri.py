"""Ders hakkı düzeltmeleri (Fatih 24 Aralık 13:39 tam kapsamlı test isteği; ÖDEME/HAK KURALI, önce test). Hepsini `tools/otomasyon/hak-tam.js` denetler.

1) KURAL: pasife alınan öğrencinin bütün hakkı (paket, hediye, manuel; iadeli ya da iadesiz) HEMEN sıfırlanır, eskisi gibi 28 gün beklenmez.
   Yalnızca PASIF_SIFIR_TARIHI ve sonrasında pasife alınanlar; aynı gün geri aktif edilirse (yanlış basma) hiçbir şey silinmez. Dondurma aynen dondurur.
2) HATA: uzun pasiften dönen öğrencide 2. ve sonraki ödeme/hediye öncekinin üstüne biniyordu (ders kayboluyordu); artık arkasına eklenir.
   Zaten girilmiş GEÇ ödemeler aynen kalır (kimsenin hakkı azalmaz).
3) HATA: hediye sayısı, yıllar önce bitmiş hediyeleri de sayıyordu ('3 hediye' yazıyor, aslında 3 ücretli); artık gerçekten kalan hediye dersleri.
4) HATA: aynı gün girilen paket + hediyede sıra veritabanının rastgele sırasıydı, iade tutarı değişiyordu; artık önce ücretli, sonra hediye paket, sonra hediye ders.
5) Veri Kontrolü → 'Manuel dersi olan öğrenciler' satırında 'Hediyeye Çevir': kalan manueli düşer, aynı sayıda hediye ders yazar; hak ya da bitiş değişecekse YAPMAZ.
6) KURAL: 4+ boş dersten sonra ödeme ders yakmaz, ödeme gününden başlar; 1-3 kaçıranda paket önceki bitişten sürer (−3 → ödeme → 1 ders).
Canlıya alırken: PASIF_SIFIR_TARIHI canlıya alınan günün ERTESİ GÜNÜ yapılır; hesap-uret.js'e PASIF_SIFIR_TARIHI ve odSirala eklenir; hesap.js yeniden üretilir.
"""


def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)


def uygula(s):
    # 1) pasife alınınca hemen sıfır
    i = s.index("function pasifUzunMu(a){return "); j = s.index("\n", i)
    s = s[:i] + "function pasifUzunMu(a){return a[0]>=PASIF_SIFIR_TARIHI?a[0]<a[1]:Math.round((new Date(a[1]+'T00:00:00')-new Date(a[0]+'T00:00:00'))/86400000)>=28;} // bu tarihten sonra pasife alınanın hakkı hemen, öncekilerin 4 haftada sıfırlanır\nconst PASIF_SIFIR_TARIHI='2026-12-24';" + s[j:]
    # 1b) hiç dersi yapılmamış paket sıfırlanınca zincir ders günü OLMAYAN bir güne kayıyordu (arkadaki pakette 1 ders kalıyordu); yeni kuralda önceki ders gününe döner
    s = _de(s, "  return son||new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()-1);\n", "  if(!son&&kt>=PASIF_SIFIR_TARIHI){son=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());while(dsFn(son)>=kt)son.setDate(son.getDate()-7);}\n  return son||new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()-1);\n")
    # 1c) ikinci kez pasife alınanda ilk pasiften sonra verilmiş manuel dersler kalıyordu
    s = _de(s, "  if(!_kesA1){ // kesilen", "  if(!_kesA1||(pasifAr||[]).some(a=>a[0]>=PASIF_SIFIR_TARIHI)){ // kesilen")
    # 2) üst üste binme
    s = _de(s, "(a[0]>_zb||a[2]||a[1]>=PASIF_ARTI_KURAL_TARIHI)&&_od>=a[1]))return odemeIlkDers;}", "(a[0]>_zb||a[2]||a[1]>=PASIF_ARTI_KURAL_TARIHI)&&_od>=a[1]&&(_zb<a[1]||(_od<PASIF_SIFIR_TARIHI&&odemeIlkDers>sonraki()))))return odemeIlkDers;}")
    # 4) aynı gün sırası
    s = _de(s, "const siraliOd=ods.filter(o=>o.tarih).sort((a,b)=>a.tarih.localeCompare(b.tarih));", "const siraliOd=ods.filter(o=>o.tarih).sort(odSirala);", 3)
    s = _de(s, "function hesaplaKayit(ogId,siId,manuelYok){", "// Tarih sırası; aynı günde önce ücretli, sonra hediye paket, sonra hediye ders\nfunction odSirala(a,b){const h=o=>!o.hediye?0:o.odTip==='tekders'?2:1;return a.tarih.localeCompare(b.tarih)||h(a)-h(b);}\nfunction hesaplaKayit(ogId,siId,manuelYok){")
    # 6) gerçek öğrenci -4'e düşmez (ödeme alınır ya da pasife alınır; Fatih 24 Aralık 14:10): önceki paketten sonra 4+ boş ders varsa ödeme gününden başlar, ders yakmaz.
    #    1-3 kaçırılan ders eskisi gibi pakete sayılır. Yalnız bu kuraldan sonra girilen ya da elle düzenlenen ödemeler (sinir4); tatil haftası kaçırılmış sayılmaz.
    s = _de(s, "  if(Math.round((odemeIlkDers-sn)/86400000)-_pg>28)return odemeIlkDers;", "  if(od.sinir4){let _k=0,_t=new Date(sn);while(_t<odemeIlkDers&&_k<4){if(!gecersizFn(dateStrFn(_t)))_k++;_t=sinifSonrakiDers(_si,_t);}if(_k>=4)return odemeIlkDers;}\n  else if(Math.round((odemeIlkDers-sn)/86400000)-_pg>28)return odemeIlkDers;")
    s = _de(s, "tip:'grup',zincirDevam:true}; // yeni girilen VE", "tip:'grup',zincirDevam:true,sinir4:true}; // yeni girilen VE")
    # 3) hediye etiketi
    i = s.index("      ods.forEach(function(o){\n        var n=o.dersSayisiOzel!=null"); j = s.index("      var zincir=h.hak-", i)
    s = s[:i] + """      var bg=bugunTarih();
      hesaplaOdemeDersTarihleri(ogId,siId).forEach(function(x){
        if(!x.od.hediye)return;var n=x.tarihler.filter(function(d){return d>=bg;}).length;if(!n)return;
        G+=n;if(x.od.odTip==='tekders'||(x.od.dersSayisiOzel!=null&&x.od.dersSayisiOzel%4!==0))donem=false;
      });
""" + s[j:]
    # pasife alma metinleri
    s = _de(s, "'Öğrenci pasif yapılacak.'+(kalanHaklar?' Kalan haklar (ödemesi alınmış ders olmadığı için iade yok): '+kalanHaklar+'.':'')", "L3('Öğrenci pasif yapılacak.','The student will be made inactive.','Ученик будет сделан неактивным.')+(kalanHaklar?' '+L3('Kalan dersleri SIFIRLANIR: ','Remaining lessons will be RESET: ','Оставшиеся уроки ОБНУЛЯТСЯ: ')+kalanHaklar+'. '+L3('Saklamak için dondurun.','Freeze to keep them.','Чтобы сохранить, заморозьте.'):'')")
    s = _de(s, "document.getElementById('pasif-iade-desc').textContent='Kalan ders hakkı var. Bugünden itibaren kalan dersler için iade tutarı sınıf sınıf aşağıda:';", "document.getElementById('pasif-iade-desc').textContent=L3('Pasife alınca iadeli de iadesiz de kalan bütün dersler (paket, hediye, manuel) sıfırlanır. Saklamak için dondurun. İade tutarı sınıf sınıf aşağıda:','Deactivating resets all remaining lessons (package, gift, manual), with or without a refund. Freeze to keep them. Refund per class below:','При отключении все оставшиеся уроки (пакет, подарок, ручные) обнуляются, с возвратом или без. Чтобы сохранить, заморозьте. Возврат по группам ниже:');")
    s = _de(s, "L3('Öğrencinin ders hakları var. Dondurma ile devam etmek isterseniz ilgili seçeneği seçiniz.','The student has lesson credits left. If you want to continue with freezing, choose the relevant option.','У ученика остались уроки. Если хотите продолжить с заморозкой, выберите соответствующий вариант.')", "L3('Pasife alırsanız kalan bütün dersleri sıfırlanır. Dersleri saklansın istiyorsanız dondurun.','If you deactivate, all remaining lessons are reset. Freeze to keep them.','При отключении все оставшиеся уроки обнулятся. Чтобы сохранить их, заморозьте.')")
    # 5) manuel -> hediye
    s = _de(s, "r.manuelListe.push({ad:ogAd(k.ogrenciId),sinif:si.ad+pas,not:su});", "r.manuelListe.push({ad:ogAd(k.ogrenciId),sinif:si.ad+pas,not:su,...(pas?{}:{islem:\"manuelHediyeyeCevir('\"+si.id+\"','\"+k.ogrenciId+\"')\",islemEtiket:L3('Hediyeye Çevir','Convert To Gift','Сделать подарком')})});")
    s = _de(s, "// Bir öğrencinin bir sınıftaki TÜM paket ödemelerine paketTipi:true işler —", """// Kalan manuel dersleri aynı sayıda HEDİYE derse çevirir. Önce bellekte dener: hak ya da bitiş değişiyorsa hiçbir şey yazmaz.
function manuelHediyePlan(siId,ogId){
  const si=S.siniflar.find(x=>x.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);if(!k)return null;
  const once=hesaplaKayit(ogId,siId),n=once&&once.manuel>0?once.manuel:0;if(!n)return null;
  const kayitlar=si.kayitlar.map(x=>x!==k?x:{...x,manuelHak:(x.manuelHak||0)-n,manuelGecmis:[...(x.manuelGecmis||[]),{tur:'hediyeye_cevrildi',adet:-n,tarih:bugunTarih(),zaman:Date.now()}]});
  const eskiK=si.kayitlar,eskiO=S.odemeler;let od,sonra;
  try{
    si.kayitlar=kayitlar;
    od={ogrenciId:ogId,sinifId:siId,tutar:0,hediye:true,tarih:bugunTarih(),yontem:'nakit',odTip:'tekders',aylar:[],dersSayisiOzel:n,not:L3('Manuel dersten çevrildi','Converted from manual lessons','Из ручных уроков'),olusturma:Date.now(),tip:'grup',zincirDevam:true};
    manuelKuralEkle(od);S.odemeler=[...eskiO,{...od,id:'_dene'}];sonra=hesaplaKayit(ogId,siId);
  }finally{si.kayitlar=eskiK;S.odemeler=eskiO;}
  return{si,k,n,once,sonra,kayitlar,od,uygun:!!sonra&&sonra.hak===once.hak&&sonra.bitisTarih===once.bitisTarih&&!(sonra.manuel>0)};
}
function manuelHediyeyeCevir(siId,ogId){
  if(!yazabilir('sinif')){showToast(YAZMA_RED_MESAJ,'error');return;}
  const p=manuelHediyePlan(siId,ogId);if(!p)return;
  if(!p.uygun){showToast(L3('Çevrilmedi: ders hakkı değişirdi.','Not converted: lessons would change.','Не изменено: число уроков изменилось бы.'),'error');return;}
  const o=S.ogrenciler.find(x=>x.id===ogId);
  confirm_(L3('Hediyeye Çevrilsin mi?','Convert To Gift?','Сделать подарком?'),((o?o.ad+' '+(o.soyad||''):'').trim())+' · '+p.si.ad+'\\n'+p.n+' '+L3('manuel ders → hediye ders. Toplam değişmez: ','manual → gift lessons. Total stays: ','ручных → подарочных. Всего без изменений: ')+p.once.hak+' '+t('ders')+' · '+bitisKisa(p.once.bitisTarih),async()=>{
    const q=manuelHediyePlan(siId,ogId);if(!q||!q.uygun)return;setSyncing(true);
    try{
      await db.collection('siniflar').doc(siId).update({kayitlar:q.kayitlar});
      let r;try{r=await db.collection('odemeler').add(q.od);}catch(e){await db.collection('siniflar').doc(siId).update({kayitlar:q.si.kayitlar});throw e;}
      q.si.kayitlar=q.kayitlar;S.odemeler.push({...q.od,id:r.id});
      await ogrenciOlayEkle(ogId,siId,q.si.ad,'hak_degisti',null,null,{ozet:q.n+' manuel ders hediye derse çevrildi',manuel:{tur:'cikar',adet:-q.n,once:q.k.manuelHak||0,sonra:(q.k.manuelHak||0)-q.n}});
      _poll('siniflar');_poll('odemeler');renderAll();showToast(L3('Hediyeye çevrildi ✓','Converted to gift ✓','Сделано подарком ✓'),'success');
    }catch(e){showToast(L3('Çevrilemedi: ','Not converted: ','Не удалось: ')+e.message,'error');}
    setSyncing(false);veriKontrolAc();
  });
}
// Bir öğrencinin bir sınıftaki TÜM paket ödemelerine paketTipi:true işler —""")
    return s
