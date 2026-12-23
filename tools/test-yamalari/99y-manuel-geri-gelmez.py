"""Günü geçen manuel ders yeni ödemeyle GERİ GELMEZ (Fatih 23 Aralık 23:13; ÖDEME/HAK KURALI, önce test).

Yeni girilen ödeme `manuelKural` (giriş anı, ms) ve `manuelHavuz` (o anda duran manuel sayısı) alanlarıyla yazılır.
Zincirde bu ödemeye gelindiğinde, önceki paketin bitişi ile ödemenin ilk dersi arasındaki ders günleri önce manuel
haklardan düşer (manuelTuket); paket, son kullanılan manuel dersten sonra devam eder; yalnızca kalan manuel sona eklenir.
KIRMIZI ÇİZGİ: alanı olmayan (mevcut) ödemelerde kod yolu hiç çalışmaz; kimsenin şu anki hakkı değişmez.
Sınıf taşımada yalnızca KALAN manuel taşınır (kullanılmışlar yeni sınıfta yeniden canlanmasın).
"""


def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)


def uygula(s):
    s = _de(s, "function zincirDonemBasi(od,zincirBitis,odemeIlkDers,", """// Manuel haklar bitiş gününden sonra ders günü geçtikçe tükenir; yeni ödeme (manuelKural) tükenenleri geri getirmez.
// Önceki paketin bitişi ile yeni ödemenin ilk dersi arasındaki geçerli ders günlerini manuelden düşer, zincirin yeni bitişini döndürür.
function manuelTuket(D,k,od,zincirBitis,ilkDers,si,gecersizFn,dsFn,pasifAr){
  if(!od||!od.manuelKural||!zincirBitis||ilkDers<=zincirBitis)return zincirBitis;
  let kes='';(pasifAr||[]).forEach(a=>{if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]<=(od.tarih||'')&&a[1]>kes)kes=a[1];});
  let havuz=od.manuelHavuz||0;
  if(k){
    const sonra=(k.manuelGecmis||[]).reduce((t,e)=>t+((e.zaman||0)>od.manuelKural?(e.adet||0):0),0); // ödemeden sonra verilen/düşülen bu boşluğa sayılmaz
    havuz=(kes?pasifArtiManuel(k,kes):(k.manuelHak||0))-sonra-D.kul.reduce((t,x)=>t+(x.tarih>=kes?x.n:0),0);
  }
  let t=sinifSonrakiDers(si,zincirBitis),son=null,n=0,g=0;
  while(n<havuz&&t<ilkDers&&g++<600){if(!gecersizFn(dsFn(t))){son=new Date(t.getFullYear(),t.getMonth(),t.getDate());n++;}t=sinifSonrakiDers(si,t);}
  if(n)D.kul.push({tarih:od.tarih||'',n});
  return son||zincirBitis;
}
function zincirDonemBasi(od,zincirBitis,odemeIlkDers,""")
    # güncel dönem ödemesi
    s = _de(s, "  let zincirBitis=null;const gorulenDonem1=new Set();", "  let zincirBitis=null;const gorulenDonem1=new Set(),_mD={kul:[]};")
    s = _de(s, "      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),ogId,siId,x=>tatilSet.has(x),dateStr);",
            "      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,ilkDersGunu(od.tarih),si,x=>tatilSet.has(x),dateStr);\n      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),ogId,siId,x=>tatilSet.has(x),dateStr);")
    # hesaplaKayit + hesaplaOdemeDersTarihleri: aynı zincir
    s = _de(s, "      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),ogId,siId,gecersiz,dateStr,pasifAr);",
            "      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,ilkDersGunu(od.tarih),si,gecersiz,dateStr,pasifAr);\n      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),ogId,siId,gecersiz,dateStr,pasifAr);", 2)
    s = _de(s, "  let _kesDiz=null,_ix=-1;\n", "  let _kesDiz=null,_ix=-1,_mD={kul:[]};\n")
    s = _de(s, "  zincirBitis=null;toplamBitis=null;ilkDonemBas=null;_kesA1='';\n", "  zincirBitis=null;toplamBitis=null;ilkDonemBas=null;_kesA1='';_mD={kul:[]};\n")
    s = _de(s, "  let zincirBitis=null;const gorulenDonem3=new Set();", "  let zincirBitis=null;const gorulenDonem3=new Set(),_mD={kul:[]};")
    s = _de(s, "  const manuelHak=manuelYok?0:(_kesA1?pasifArtiManuel(k,_kesA1):(k.manuelHak||0));",
            "  const _mKul=_mD.kul.reduce((t,x)=>t+(x.tarih>=_kesA1?x.n:0),0); // yeni ödemelerden önce kullanılmış manueller\n"
            "  const _mTaban=_kesA1?pasifArtiManuel(k,_kesA1):(k.manuelHak||0);\n"
            "  const manuelHak=manuelYok?0:(_mKul?Math.max(0,_mTaban-_mKul):_mTaban);")
    s = _de(s, "  return{hak:hakSonuc,bitisTarih:bitisTarihSonuc,manuel:manuelHak>0?kalanManuel:manuelHak,borc};",
            "  return{hak:hakSonuc,bitisTarih:bitisTarihSonuc,manuel:manuelHak>0?kalanManuel:manuelHak,borc,...(_mKul?{manuelKul:_mKul}:{})};")
    # yeni ödeme: kural alanları (düzenlemede eklenmez; mevcut ödemenin hesabı değişmez)
    s = _de(s, "      result=await db.collection('odemeler').add(data);\n      S.odemeler.push({...data,id:result.id});",
            "      manuelKuralEkle(data);\n      result=await db.collection('odemeler').add(data);\n      S.odemeler.push({...data,id:result.id});")
    s = _de(s, "async function saveOdemeDevam(siId,ogId,tutar){", """function manuelKuralEkle(data){
  const si=S.siniflar.find(x=>x.id===data.sinifId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===data.ogrenciId);
  const h=k?hesaplaKayit(data.ogrenciId,data.sinifId):null;
  data.manuelKural=Date.now();data.manuelHavuz=Math.max(0,((k&&k.manuelHak)||0)-((h&&h.manuelKul)||0));
  return data;
}
async function saveOdemeDevam(siId,ogId,tutar){""")
    # sınıf taşıma: yalnızca kalan manuel gider
    s = _de(s, "  const eskiKayit=eski&&(eski.kayitlar||[]).find(k=>eskiKayitId?k.id===eskiKayitId:k.ogrenciId===ogId);",
            "  let eskiKayit=eski&&(eski.kayitlar||[]).find(k=>eskiKayitId?k.id===eskiKayitId:k.ogrenciId===ogId);")
    s = _de(s, "  let _eskiHak=null;try{const _h0=hesaplaKayit(ogId,eskiSiId);_eskiHak=_h0?_h0.hak:null;}catch(e){}\n",
            """  let _eskiHak=null;try{const _h0=hesaplaKayit(ogId,eskiSiId);_eskiHak=_h0?_h0.hak:null;
    if(eskiKayit.tip==='paket'&&eskiKayit.manuelHak>0&&_h0&&_h0.manuel>=0&&_h0.manuel<eskiKayit.manuelHak){ // günü geçmiş manueller yeni sınıfta yeniden canlanmasın
      const _kul=eskiKayit.manuelHak-_h0.manuel;
      eskiKayit={...eskiKayit,manuelHak:_h0.manuel,manuelGecmis:[...(eskiKayit.manuelGecmis||[]),{tur:'kullanildi',adet:-_kul,tarih:bugunTarih(),zaman:Date.now(),sinifId:eskiSiId,sinifAdi:eski.ad}]};
    }}catch(e){}
""")
    s = _de(s, "    if(!e.adet)return;\n", "    if(!e.adet||e.tur==='kullanildi')return;\n")
    s = _de(s, "const cikan=olaylar.reduce(", "const kulT=kl.reduce((n,x)=>n+(x[1].manuelGecmis||[]).reduce((a,e)=>a+(e.tur==='kullanildi'?-(e.adet||0):0),0),0);\n  const cikan=kulT+olaylar.reduce(")
    # rapor: yeni kurallı ödemenin önündeki boşluk zaten düşülür
    s = _de(s, "const a=dg[i-1].tarihler,b=dg[i].tarihler[0],od=dg[i].od;if(", "const a=dg[i-1].tarihler,b=dg[i].tarihler[0],od=dg[i].od;if(!od.manuelKural&&")
    s = _de(s, "const o=dg[i-1].od;if(o.odTip==='tekders'&&!o.hediye)continue;", "const o=dg[i-1].od;if((o.odTip==='tekders'&&!o.hediye)||dg[i].od.manuelKural)continue;")
    return s
