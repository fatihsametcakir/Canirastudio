"""Günü geçen manuel ders yeni ödemeyle GERİ GELMEZ (Fatih 23 Aralık 23:13; ÖDEME/HAK KURALI, önce test).

Yeni girilen ödeme `manuelKural` (giriş anı, ms) ve `manuelHavuz` (o anda duran manuel sayısı) alanlarıyla yazılır.
SIRA (Fatih 23 Aralık 23:49: ödeme eklemek/silmek manuel sayısını oynatmasın): manuel haklar yerinde durur, yeni ödeme
hep onların ARKASINA eklenir (FIFO). Böylece aynı gün ödeme varken de yokken de manuel sayısı aynıdır.
KIRMIZI ÇİZGİ: alanı olmayan (mevcut) ödemelerde kod yolu hiç çalışmaz; kimsenin şu anki hakkı değişmez.
Sınıf taşımada yalnızca KALAN manuel taşınır (kullanılmışlar yeni sınıfta yeniden canlanmasın).
"""


def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)


def uygula(s):
    s = _de(s, "function zincirDonemBasi(od,zincirBitis,odemeIlkDers,", """// Manuel haklar önceki paketin hemen ardında durur ve ders günü geçtikçe tükenir. Yeni ödeme (manuelKural) onların yerini
// değiştirmez, arkalarına eklenir: ödeme eklenince/silinince manuel sayısı değişmez, geçmiş manuel geri gelmez.
function manuelTuket(D,k,od,zincirBitis,si,gecersizFn,dsFn,pasifAr){
  if(!od||!od.manuelKural)return zincirBitis;
  D.kural=true;if(!zincirBitis)return zincirBitis;
  const ot=od.tarih||'';let kes='',dur='';
  (pasifAr||[]).forEach(a=>{if(!pasifUzunMu(a)||a[1]<PASIF_ARTI_KURAL_TARIHI)return;if(a[1]<=ot){if(a[1]>kes)kes=a[1];}else if(!dur||a[0]<dur)dur=a[0];}); // sonraki uzun pasif: oradan itibaren manuel sıfırlanır
  let havuz=od.manuelHavuz||0,azalt=0,azGun='';
  if(k){
    // ödemeden SONRA verilen manuel ödemenin arkasında durur; sonra düşülen, geçmiş günlere dokunmaz (önce ileride duran manuelden, yoksa paketin sonundan)
    const sn=(k.manuelGecmis||[]).filter(e=>(e.zaman||0)>od.manuelKural&&e.adet);
    const net=sn.reduce((t,e)=>t+e.adet,0);
    havuz=(kes?pasifArtiManuel(k,kes):(k.manuelHak||0))-net-D.kul.filter(x=>x>=kes).length;
    if(net<0){azalt=-net;azGun=sn.filter(e=>e.adet<0).map(e=>e.tarih||bugunTarihDe(new Date(e.zaman))).sort().pop();}
  }
  const gun=[];let t=sinifSonrakiDers(si,zincirBitis),g=0;
  while(gun.length<havuz&&g++<900){const d=dsFn(t);if(dur&&d>=dur)break;if(!gecersizFn(d))gun.push([d,new Date(t.getFullYear(),t.getMonth(),t.getDate())]);t=sinifSonrakiDers(si,t);}
  while(azalt>0&&gun.length&&gun[gun.length-1][0]>=azGun){gun.pop();azalt--;}
  gun.forEach(x=>D.kul.push(x[0]));
  return gun.length?gun[gun.length-1][1]:zincirBitis;
}
function zincirDonemBasi(od,zincirBitis,odemeIlkDers,""")
    # güncel dönem ödemesi
    s = _de(s, "  let zincirBitis=null;const gorulenDonem1=new Set();", "  let zincirBitis=null;const gorulenDonem1=new Set(),_mD={kul:[]};")
    s = _de(s, "      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),ogId,siId,x=>tatilSet.has(x),dateStr);",
            "      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,si,x=>tatilSet.has(x),dateStr);\n      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),ogId,siId,x=>tatilSet.has(x),dateStr);")
    # hesaplaKayit + hesaplaOdemeDersTarihleri: aynı zincir
    s = _de(s, "      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),ogId,siId,gecersiz,dateStr,pasifAr);",
            "      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,si,gecersiz,dateStr,pasifAr);\n      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),ogId,siId,gecersiz,dateStr,pasifAr);", 2)
    s = _de(s, "  let _kesDiz=null,_ix=-1;\n", "  let _kesDiz=null,_ix=-1,_mD={kul:[]};\n")
    s = _de(s, "  zincirBitis=null;toplamBitis=null;ilkDonemBas=null;_kesA1='';\n", "  zincirBitis=null;toplamBitis=null;ilkDonemBas=null;_kesA1='';_mD={kul:[]};\n")
    s = _de(s, "  let zincirBitis=null;const gorulenDonem3=new Set();", "  let zincirBitis=null;const gorulenDonem3=new Set(),_mD={kul:[]};")
    s = _de(s, "  const manuelHak=manuelYok?0:(_kesA1?pasifArtiManuel(k,_kesA1):(k.manuelHak||0));",
            "  const _mKul=_mD.kul.filter(x=>x>=_kesA1).length; // yeni ödemelerin ÖNÜNDE duran manueller (geçmiş + kalan)\n"
            "  const _mTaban=_kesA1?pasifArtiManuel(k,_kesA1):(k.manuelHak||0);\n"
            "  const manuelHak=manuelYok?0:_mTaban-_mKul;")
    s = _de(s, "  return{hak:hakSonuc,bitisTarih:bitisTarihSonuc,manuel:manuelHak>0?kalanManuel:manuelHak,borc};",
            "  return{hak:hakSonuc,bitisTarih:bitisTarihSonuc,manuel:(manuelHak>0?kalanManuel:(_mD.kural?0:manuelHak))+(manuelYok?0:_mD.kul.filter(x=>x>=_kesA1&&x>=dateStr(bugun)).length),borc,...(_mKul?{manuelKul:_mKul}:{})};")
    # bitişle aynı güne denk gelen yeni ödeme bir sonraki dersten başlar (gün iki kez sayılmasın)
    s = _de(s, "    if(odemeIlkDers.getTime()===zincirBitis.getTime())return new Date(zincirBitis);", "    if(odemeIlkDers.getTime()===zincirBitis.getTime())return od&&od.manuelKural?sonraki():new Date(zincirBitis);")
    # taşınan, henüz başlamamış yeni ödeme yeni sınıfta taşıma gününden başlar (tarihi değişmez, zincirBas yazılır)
    s = _de(s, "donemBas=ilkDersGunu(od.tarih);", "donemBas=ilkDersGunu(od.zincirBas&&od.zincirBas>od.tarih?od.zincirBas:od.tarih);", 3)
    s = _de(s, "      const _tamEk=subeArasi?{subeId:hedefSube}:{};", "      const _tamEk={...(subeArasi?{subeId:hedefSube}:{}),...(od.manuelKural?{zincirBas:degisimTarihStr}:{})};")
    s = _de(s, "paketTipi:true,dersSayisiOzel:tarihler.length,not:notT};}", "paketTipi:true,dersSayisiOzel:tarihler.length,not:notT,..._tamEk};}")
    # ödemeden sonra düşülen manuel, ileride manuel yoksa paketin SONUNDAN düşer (bitiş de öne gelir, geçmiş kaymaz)
    s = _de(s, "  let kalan=0,kalanManuel=0;\n  let tLoop=", "  if(manuelHak<0&&_mD.kural){let _t=new Date(ilkDonemBas.getFullYear(),ilkDonemBas.getMonth(),ilkDonemBas.getDate()),_l=[new Date(_t.getTime()-86400000)];while(_t<=toplamBitis){if(!gecersiz(dateStr(_t)))_l.push(new Date(_t));_t=sinifSonrakiDers(si,_t);}genisBitis=_l[Math.max(0,_l.length-1+manuelHak)];}\n  let kalan=0,kalanManuel=0;\n  let tLoop=")
    s = _de(s, "  const hakSonuc=Math.max(0,manuelHak<0?kalan+manuelHak:kalan);\n  const bitisTarihSonuc=manuelHak>0?", "  const hakSonuc=Math.max(0,manuelHak<0&&!_mD.kural?kalan+manuelHak:kalan);\n  const bitisTarihSonuc=manuelHak>0||(manuelHak<0&&_mD.kural)?")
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
