// OTOMATİK ÜRETİLDİ — elle düzenlemeyin. Kaynak: index.html (tools/hesap-uret.js ile yeniden üretilir)
'use strict';
process.env.TZ = 'Europe/Istanbul'; // uygulama stüdyonun yerel saatine göre hesaplar
let S = { odemeler: [], egitmenler: [], ogrenciler: [], siniflar: [], tatiller: [], ogrenciGecmisi: [], ozelPaketler: [], yoklamalar: [] };
let GIDER_AYARLARI = {};
const LANG = 'tr';
function t(k) { return k; }

let SAAT_FARK=0;

function simdikiZaman(){const x=new Date(Date.now()+SAAT_FARK);return new Date(x.getTime()+(180+x.getTimezoneOffset())*60000);}

function manuelTuket(D,k,od,zincirBitis,si,gecersizFn,dsFn,pasifAr){
  if(!od||!od.manuelKural)return zincirBitis;
  D.kural=true;if(!zincirBitis)return zincirBitis;
  const ot=od.tarih||'';let kes='',dur='';
  (pasifAr||[]).forEach(a=>{if(!pasifUzunMu(a)||a[1]<PASIF_ARTI_KURAL_TARIHI)return;if(a[1]<=ot){if(a[1]>kes)kes=a[1];}else if(!dur||pasifKesGun(a)<dur)dur=pasifKesGun(a);}); // sonraki uzun pasif: oradan itibaren manuel sıfırlanır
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

function zincirDonemBasi(od,zincirBitis,odemeIlkDers,ogId,siId,gecersizFn,dateStrFn,pasifAr){
  const _si=S.siniflar.find(x=>x.id===siId);
  const sonraki=()=>{let d=sinifSonrakiDers(_si,zincirBitis);while(gecersizFn(dateStrFn(d)))d=sinifSonrakiDers(_si,d);return d;};
  // Normal TEK DERS ödemeleri (hediye olmayanlar) geldikçe ödenir: ödeme gününe sabit kalır, zincire geriye doğru yedirilmez
  if(!(od&&od.zincirDevam)||(od.odTip==='tekders'&&!od.hediye)){
    if(odemeIlkDers.getTime()===zincirBitis.getTime())return od&&od.manuelKural?sonraki():new Date(zincirBitis);
    if(odemeIlkDers<zincirBitis)return sonraki();
    return odemeIlkDers;
  }
  if(pasifAr&&pasifAr.length){const _zb=dateStrFn(zincirBitis),_od=(od&&od.tarih)||'';if(pasifAr.some(a=>pasifUzunMu(a)&&(a[0]>_zb||a[2]||a[1]>=PASIF_ARTI_KURAL_TARIHI)&&_od>=a[1]&&(_zb<a[1]||!(od.sinir4||_od>=PASIF_SIFIR_TARIHI))))return odemeIlkDers;} // üst üste binme düzeltmesi yalnız yeni girilen ödemede (mevcut haklar değişmez) // paket pasife alınmadan ÖNCE bitmişti, 4 haftadan uzun pasif kaldı: yeni ödeme sıfırdan başlar
  const sn=sonraki();
  if(odemeIlkDers<=sn)return sn;
  if((od.tarih||'')>='2026-12-16'){const _on=(S.odemeler||[]).filter(x=>x.id!==od.id&&x.ogrenciId===ogId&&x.sinifId===siId&&x.tarih&&x.tarih<(od.tarih||'')).sort((a,b)=>a.tarih.localeCompare(b.tarih)).pop();if(_on&&_on.odTip==='tekders'&&!_on.hediye)return odemeIlkDers;} // tek dersten pakete geçiş: ödeme gününden başlar
  let _pg=0;if(pasifAr&&pasifAr.length){for(let d=new Date(sn.getFullYear(),sn.getMonth(),sn.getDate());d<odemeIlkDers;d.setDate(d.getDate()+1)){if(tarihDondurulmusMu(pasifAr,dateStrFn(d)))_pg++;}} // pasifken geçen günler boşluğa sayılmaz
  if(od.sinir4){let _k=0,_t=new Date(sn);while(_t<odemeIlkDers&&_k<4){if(!gecersizFn(dateStrFn(_t)))_k++;_t=sinifSonrakiDers(_si,_t);}if(_k>=4)return odemeIlkDers;}
  else if(Math.round((odemeIlkDers-sn)/86400000)-_pg>28)return odemeIlkDers;
  const bas=dateStrFn(zincirBitis),son=od.tarih||'';
  const ara=(S.ogrenciGecmisi||[]).some(e=>e.ogrenciId===ogId&&e.tarih&&e.tarih>bas&&e.tarih<=son&&((e.olay==='pasif'&&!(pasifAr&&pasifAr.some(a=>a[0]===e.tarih)))||((e.olay==='cikis'||e.olay==='giris')&&e.sinifId===siId&&!(e.cikarma&&(od.olusturma||0)<(e.olusturma||0)))));
  return ara?odemeIlkDers:sn; // cikarma: 'Sınıftan Çıkar' ödemeden SONRA yapıldıysa ödemenin ders günleri kaymaz
}

const PASIF_KURAL_TARIHI='2026-12-10';

function bugunTarihDe(t){return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');}

function dersDk(s){const m=/^(\d{1,2})[:.](\d{2})/.exec(String(s||'').trim());return m?+m[1]*60+ +m[2]:null;}

function saatGeldiMi(saat){const d=dersDk(saat),n=simdikiZaman();return d!=null&&n.getHours()*60+n.getMinutes()>=d;}

function dersSiniri(si){ // henüz yapılmamış derslerin başladığı gün: bugün; bugünkü dersin saati geldiyse yarın
  const b=bugunTarih();return si&&saatGeldiMi(si.saat)&&sinifGunTarihte(si,b)===new Date(b+'T00:00:00').getDay()?donmaGun(b,1):b;
}

function cozGun(g){return g.dersYapildi?donmaGun(g.tarih,1):g.tarih;}

function pasifKesGun(a){return a.d0?donmaGun(a[0],1):a[0];}

function odBasGun(od){return od.dersBas&&od.dersBas>od.tarih?od.dersBas:od.tarih;}

function pasifUzunMu(a){return a[0]>=PASIF_SIFIR_TARIHI?a[0]<a[1]:Math.round((new Date(a[1]+'T00:00:00')-new Date(a[0]+'T00:00:00'))/86400000)>=28;}

const PASIF_SIFIR_TARIHI='2026-12-25';

const PASIF_ARTI_KURAL_TARIHI='2026-12-13';

function pasifArtiKesTarihi(pasifAr,dsFn,bas,bitis,odT){ // paket pasife alındığında hâlâ derslik, pasiflik 28 gün+ sürdü: kesim tarihi (pasife alınma günü), yoksa ''
  for(const a of (pasifAr||[])){if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&String(odT||'')<a[1]&&dsFn(bitis)>=a[1])return pasifKesGun(a);}
  return '';
}

function pasifArtiSonDers(si,bas,kt,gecersizFn,dsFn){ // kesim tarihinden önceki son geçerli ders; yoksa başlangıçtan 1 gün önce
  let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()),son=null,g=0;
  while(g++<400&&dsFn(t)<kt){if(!gecersizFn(dsFn(t)))son=new Date(t);t=sinifSonrakiDers(si,t);}
  if(!son&&kt>=PASIF_SIFIR_TARIHI){son=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());while(dsFn(son)>=kt)son.setDate(son.getDate()-7);}
  return son||new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()-1);
}

function pasifArtiManuel(k,a1){ // uzun pasif sonrası: yalnızca aktife alma gününden SONRA verilen manuel haklar kalır (eskiler sıfırlanır)
  let t=0;(k.manuelGecmis||[]).forEach(e=>{const d=e.tarih||(e.zaman?bugunTarihDe(new Date(e.zaman)):'');if(d&&d>=a1)t+=(e.adet||0);});
  return Math.max(0,Math.min(k.manuelHak||0,t));
}

function pasifBaslangicTahmin(og){ // pasife alınma tarihi kayıtlı olmayan eski pasif: son ödeme + 28 gün (en geç bugün−28), yoksa null
  const ds=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
  const ts=(S.odemeler||[]).filter(o=>o.ogrenciId===og.id&&o.tarih).map(o=>String(o.tarih).slice(0,10)).sort();
  if(!ts.length)return null;
  const d=new Date(ts[ts.length-1]+'T00:00:00');d.setDate(d.getDate()+28);
  const lim=simdikiZaman();lim.setHours(0,0,0,0);lim.setDate(lim.getDate()-28);
  const e=ds(d);return e<=ds(lim)?e:null;
}

function ogrenciPasifAraliklari(ogId,siId){
  const og=(S.ogrenciler||[]).find(x=>x.id===ogId);if(!og)return[];
  const ds=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
  const ev=(S.ogrenciGecmisi||[]).filter(g=>g.ogrenciId===ogId&&(g.olay==='pasif'||g.olay==='aktif')&&g.tarih)
    .sort((a,b)=>a.tarih.localeCompare(b.tarih)||(a.olusturma||0)-(b.olusturma||0));
  const ar=[];let acik=null,_d0=false;const _yap=g=>!!siId&&(g.dersYapildi||[]).includes(siId);
  let _bilK=false;const _pasifOlay=ev.some(g=>g.olay==='pasif');
  ev.forEach(g=>{if(g.olay==='pasif'){if(acik==null||g.tarih>=PASIF_SIFIR_TARIHI){acik=g.tarih;_d0=_yap(g);}}else if(acik!=null){const a=[acik,g.tarih];if(_d0)a.d0=true;if(_yap(g)&&acik<g.tarih)a.d1=true;ar.push(a);acik=null;_d0=false;}
    else if(!_pasifOlay&&!_bilK){_bilK=true;const t=pasifBaslangicTahmin(og);if(t&&t<g.tarih)ar.push([t,g.tarih,true]);}}); // tarihsiz eski pasif aktife alındı: pasif olayı yok, tahmini başlangıç
  if((og.durum||'aktif')==='pasif'){
    if(acik==null&&og.pasifTarih)acik=ds(new Date(og.pasifTarih));
    let bil=false;if(acik==null&&!ev.some(g=>g.olay==='pasif')){const t=pasifBaslangicTahmin(og);if(t){acik=t;bil=true;}}
    if(acik!=null){const y=simdikiZaman();y.setHours(0,0,0,0);y.setDate(y.getDate()+1);const a=bil?[acik,ds(y),true]:[acik,ds(y)];if(_d0)a.d0=true;ar.push(a);}
  }
  return ar.filter(a=>a[1]>=PASIF_KURAL_TARIHI);
}

function donmaGun(t,n){const d=new Date(t+'T00:00:00');d.setDate(d.getDate()+n);return _gunStr(d);}

function ogrenciDonukAraliklariniHesapla(ogId,siId){
  const olaylar=S.ogrenciGecmisi
    .filter(g=>g.ogrenciId===ogId&&g.sinifId===siId&&(g.olay==='dondur'||g.olay==='coz'||g.olay==='cikis')&&g.tarih)
    .sort((a,b)=>a.tarih.localeCompare(b.tarih)||(a.olusturma||0)-(b.olusturma||0));
  const araliklar=[];
  let acikBaslangic=null,sonGun=null; // sonGun: süreli dondurmanın son donuk günü (eski, süresiz dondurmada null)
  const kapat=t=>{const b=sonGun?donmaGun(sonGun,1):t;araliklar.push([acikBaslangic,b<t?b:t]);acikBaslangic=null;sonGun=null;};
  olaylar.forEach(g=>{
    if(g.olay==='dondur'){
      if(sonGun&&sonGun<g.tarih)kapat(g.tarih); // süresi dolmuş, sonra yeniden dondurulmuş
      if(acikBaslangic==null)acikBaslangic=g.tarih; // zaten dondurulmuşsa yinelenen olayı yok say
      if(g.donma&&g.donma.son)sonGun=g.donma.son;
    } else if(acikBaslangic!=null&&(g.olay==='coz'||sonGun))kapat(cozGun(g)); // süreli dondurma sınıftan ayrılınca da biter
  });
  if(acikBaslangic!=null&&sonGun)kapat('9999-12-31');
  if(acikBaslangic!=null){
    // Hâlâ dondurulmuş (çözülmemiş) — ileriye açık, ama nDersSonra/nDersTarihleri'nin
    // haftalık arama döngüsü sonsuza kadar (yıl 9999'a kadar!) dönmesin diye makul
    // bir ufuk (bugünden 2 yıl) ile sınırlıyoruz. Çözüldüğü an gerçek "çöz" tarihi
    // bu sınırın yerini alır ve tarihler doğru şekilde yeniden hesaplanır.
    const simdi=simdikiZaman();
    const sinir=new Date(simdi.getFullYear()+2,simdi.getMonth(),simdi.getDate());
    const sinirStr=sinir.getFullYear()+'-'+String(sinir.getMonth()+1).padStart(2,'0')+'-'+String(sinir.getDate()).padStart(2,'0');
    araliklar.push([acikBaslangic,sinirStr]);
  }
  return araliklar;
}

function tarihDondurulmusMu(araliklar,tarihStr){
  return araliklar.some(a=>(tarihStr>=a[0]&&tarihStr<a[1]&&!(a.d0&&tarihStr===a[0]))||(a.d1&&tarihStr===a[1]));
}

function odemeDersSayisiTekil(od,gorulen){
  if(od&&od.odTip==='tekders')return 1;
  const ay=(od&&od.aylar)||[];
  if(!ay.length)return 4;
  let yeni=0;
  ay.forEach((a,i)=>{if(ay.indexOf(a)===i&&!gorulen.has(a)){gorulen.add(a);yeni++;}});
  return yeni*4;
}

function odSirala(a,b){const h=o=>!o.hediye?0:o.odTip==='tekders'?2:1;return a.tarih.localeCompare(b.tarih)||(a.tarih>=PASIF_SIFIR_TARIHI?h(a)-h(b):0);}

function dusBosBitis(bas,gecersizFn,dsFn){ // 0 derslik ödemenin bitişi: başlangıcından önceki son geçerli ders günü
  let g=0;const d=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()-7);while(g++<200&&gecersizFn(dsFn(d)))d.setDate(d.getDate()-7);return d;
}

function hesaplaKayit(ogId,siId,manuelYok){
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return null;
  const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  if(!k)return null;
  const ods=odemelerOgSinif(ogId,siId);

  if(k.tip!=='paket')return{hak:k.hak,bitisTarih:k.bitisTarih};
  if(!ods.length)return{hak:0,bitisTarih:k.bitisTarih};

  const gunNoTespit=sinifGunNo(si);
  const dersGunu=gunNoTespit>=0?gunNoTespit:1;
  const bugun=new Date(dersSiniri(si)+'T00:00:00'); // bugünkü dersin saati geldiyse yarın: o ders yapılmış sayılır
  const tatilSet=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);
  const donukAraliklari=ogrenciDonukAraliklariniHesapla(ogId,siId);
  const pasifAr=ogrenciPasifAraliklari(ogId,siId);

  function dateStr(t){
    const y=t.getFullYear(),m=String(t.getMonth()+1).padStart(2,'0'),d=String(t.getDate()).padStart(2,'0');
    return y+'-'+m+'-'+d;
  }
  function gecersiz(tarihStr){return tatilSet.has(tarihStr)||tarihDondurulmusMu(donukAraliklari,tarihStr)||tarihDondurulmusMu(pasifAr,tarihStr);}
  function ilkDersGunu(tarihStr){return sinifIlkDers(si,tarihStr,dersGunu);}

  function nDersSonra(bas,n){
    let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());
    let sayac=1;
    while(gecersiz(dateStr(t))){t=sinifSonrakiDers(si,t);}
    while(sayac<n){
      t=sinifSonrakiDers(si,t);
      if(!gecersiz(dateStr(t)))sayac++;
    }
    return t;
  }

  const siraliOd=ods.filter(o=>o.tarih).sort(odSirala);
  if(!siraliOd.length)return{hak:0,bitisTarih:k.bitisTarih};

  let zincirBitis=null,toplamBitis=null,ilkDonemBas=null,_kesA1='';let gorulenDonem2=new Set();
  let _kesDiz=null,_ix=-1,_mD={kul:[]};
  const _zincirKur=function(){
  zincirBitis=null;toplamBitis=null;ilkDonemBas=null;_kesA1='';_mD={kul:[]};
  for(const od of siraliOd){_ix++;
    const aySayisi=(od.aylar||[]).length>0?od.aylar.length:1;
    // Normalde bir ödeme her zaman TAM dönem(ler) (4'er ders) kapsar, o yüzden
    // "kaç ders" = dönem sayısı × 4. AMA sınıf değiştirme/birleştirmede bölünen
    // ödemeler (bkz. ogrenciSinifDegistirOdemeleriBol) tam dönem kapsamayabilir
    // (örn. kalan 2 ders yeni sınıfın dönem sınırını ortadan kesebilir, bu da
    // "aylar" alanına 2 farklı dönem anahtarı düşürüp 4×2=8 gibi yanlış bir
    // sayı üretebilir). Böyle durumlarda ödeme kaydı üzerindeki dersSayisiOzel
    // gerçek ders sayısını override eder.
    const dersSayisiTekil=odemeDersSayisiTekil(od,gorulenDonem2);
    const dersSayisiHam=od.dersSayisiOzel!=null?od.dersSayisiOzel:dersSayisiTekil;
    const dersSayisi=dersSayisiHam-((od.iade&&od.iade.ders)||0)-(_kesDiz?(_kesDiz[_ix]||0):0); // iade edilen dersler düşülür; telafi dersleri sondaki dönemlerden düşülür
    const _bosDus=dersSayisi===0&&!!od.dersDusum; // dersleri elle tamamen düşülmüş
    if(dersSayisi<=0&&!_bosDus)continue; // tamamen iade edilmiş ödeme
    let donemBas;
    if(!zincirBitis){
      donemBas=ilkDersGunu(od.zincirBas&&od.zincirBas>odBasGun(od)?od.zincirBas:odBasGun(od));
      ilkDonemBas=new Date(donemBas);
    } else {
      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,si,gecersiz,dateStr,pasifAr);
      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(odBasGun(od)),ogId,siId,gecersiz,dateStr,pasifAr);
    }
    if(_bosDus){zincirBitis=toplamBitis=dusBosBitis(donemBas,gecersiz,dateStr);continue;}
    let donemBitis=nDersSonra(donemBas,dersSayisi);
    {const _kt=pasifArtiKesTarihi(pasifAr,dateStr,donemBas,donemBitis,od.tarih);if(_kt){donemBitis=pasifArtiSonDers(si,donemBas,_kt,gecersiz,dateStr);_kesA1=(pasifAr.find(a=>pasifKesGun(a)===_kt)||[])[1]||'';}} // 4 hafta+ pasif: kalan artı dersler sıfırlanır
    zincirBitis=donemBitis;
    toplamBitis=donemBitis;
  }
  };
  _zincirKur();
  // TELAFİ: sınıfa kayıtlı telafi dersleri paketli öğrencinin hakkından 1'er ders düşer; paket bitişi o kadar ders geri gelir
  let _telUygun=[];
  if(toplamBitis&&Array.isArray(si.telafiler)&&si.telafiler.length){
    const _ib=dateStr(ilkDonemBas),_tb=dateStr(toplamBitis);
    _telUygun=si.telafiler.filter(x=>x&&x.tarih&&x.tarih>=_ib&&x.tarih<=_tb&&!tarihDondurulmusMu(donukAraliklari,x.tarih)&&!tarihDondurulmusMu(pasifAr,x.tarih));
    if(_telUygun.length){
      const _g=new Set();
      const _say=siraliOd.map(od=>{const t=odemeDersSayisiTekil(od,_g);const h=od.dersSayisiOzel!=null?od.dersSayisiOzel:t;return Math.max(0,h-((od.iade&&od.iade.ders)||0));});
      let _kk=_telUygun.length;const _kd=new Array(_say.length).fill(0);
      for(let i=_say.length-1;i>=0&&_kk>0;i--){const al=Math.min(_kk,_say[i]);_kd[i]=al;_kk-=al;}
      _kesDiz=_kd;_ix=-1;gorulenDonem2=new Set();
      _zincirKur();
    }
  }

  if(!toplamBitis)return{hak:0,bitisTarih:k.bitisTarih}; // tüm ödemeler iade edilmiş
  const bitisTarih=dateStr(toplamBitis);
  // Manuel (+) haklar ödenen paketin SONUNA eklenen ekstra ders günleridir (tatil/iptal/donukluk günleri atlanır).
  // Ders günü geçtikçe bu haklar da diğer haklar gibi tükenir; sabit bir sayı olarak kalmaz.
  if(!_kesA1||(pasifAr||[]).some(a=>a[0]>=PASIF_SIFIR_TARIHI)){ // kesilen paket yoksa da (paket pasiften önce bitmiş / ödemesiz kayıt) uzun pasif sonrası eski manuel haklar sıfırlanır
    (pasifAr||[]).forEach(a=>{if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]>_kesA1)_kesA1=a[1];});
  }
  const _mKul=_mD.kul.filter(x=>x>=_kesA1).length; // yeni ödemelerin ÖNÜNDE duran manueller (geçmiş + kalan)
  const _mTaban=_kesA1?pasifArtiManuel(k,_kesA1):(k.manuelHak||0);
  const manuelHak=manuelYok?0:_mTaban-_mKul;
  let genisBitis=new Date(toplamBitis.getFullYear(),toplamBitis.getMonth(),toplamBitis.getDate());
  if(manuelHak>0){
    for(let i=0;i<manuelHak;i++){
      genisBitis=sinifSonrakiDers(si,genisBitis);
      while(gecersiz(dateStr(genisBitis)))genisBitis=sinifSonrakiDers(si,genisBitis);
    }
  }
  if(manuelHak<0&&_mD.kural){let _t=new Date(ilkDonemBas.getFullYear(),ilkDonemBas.getMonth(),ilkDonemBas.getDate()),_l=[new Date(_t.getTime()-86400000)];while(_t<=toplamBitis){if(!gecersiz(dateStr(_t)))_l.push(new Date(_t));_t=sinifSonrakiDers(si,_t);}genisBitis=_l[Math.max(0,_l.length-1+manuelHak)];}
  let kalan=0,kalanManuel=0;
  let tLoop=new Date(ilkDonemBas.getFullYear(),ilkDonemBas.getMonth(),ilkDonemBas.getDate());
  while(tLoop<=genisBitis){
    if(!gecersiz(dateStr(tLoop))&&tLoop>=bugun){kalan++;if(tLoop>toplamBitis)kalanManuel++;}
    tLoop=sinifSonrakiDers(si,tLoop);
  }
  if(_telUygun.length){const _bs=bugunTarih();kalan+=_telUygun.filter(x=>x.tarih>_bs||(x.tarih===_bs&&!saatGeldiMi(x.saat||si.saat))).length;} // henüz yapılmamış telafi dersleri de kalan hak sayılır
  // Negatif manuel hak (nadir) eski davranışla düşülür
  const hakSonuc=Math.max(0,manuelHak<0&&!_mD.kural?kalan+manuelHak:kalan);
  const bitisTarihSonuc=manuelHak>0||(manuelHak<0&&_mD.kural)?dateStr(genisBitis):bitisTarih;
  // Gecikme (borç): paket bitmiş, yeni ödeme girilmemiş ve ders günleri geçmişse kaç ders geçti (hak 0 kalır; ekranlarda −N gösterilir)
  let borc=0;
  if(kalan===0&&!manuelYok&&(siraliOd[siraliOd.length-1].odTip!=='tekders'||siraliOd[siraliOd.length-1].hediye||k.paketeGecis)){ // son ödemesi tek ders olanlar (geldikçe ödeyenler) gecikmiş sayılmaz
    const og0=S.ogrenciler.find(x=>x.id===ogId);
    if(og0&&(og0.durum||'aktif')==='aktif'&&!k.donduruldu&&(si.durum||'aktif')!=='pasif'){
      let tb=new Date(genisBitis.getFullYear(),genisBitis.getMonth(),genisBitis.getDate());
      tb=sinifSonrakiDers(si,tb);
      if(k.paketeGecis&&siraliOd[siraliOd.length-1].odTip==='tekders'&&!siraliOd[siraliOd.length-1].hediye){while(tb<bugun&&dateStr(tb)<k.paketeGecis)tb=sinifSonrakiDers(si,tb);} // pakete çevrilmeden önceki dersler gecikme sayılmaz
      const _R=(pasifAr.filter(pasifUzunMu).map(a=>a[1]).sort().pop())||'';
      while(tb<bugun&&borc<60){if(!gecersiz(dateStr(tb))&&dateStr(tb)>=_R)borc++;tb=sinifSonrakiDers(si,tb);}
    }
  }
  return{hak:hakSonuc,bitisTarih:bitisTarihSonuc,manuel:(manuelHak>0?kalanManuel:(_mD.kural?0:manuelHak))+(manuelYok?0:_mD.kul.filter(x=>x>=_kesA1&&x>=dateStr(bugun)).length),borc,...(_mKul?{manuelKul:_mKul}:{})};
}

function dersHareketYoklama(si,oturum,tarih,ogId){ // 'geldi' | 'gelmedi' | 'yok' (yoklama alınmamış: belirsiz)
  const l=(S.yoklamalar||[]).filter(y=>y.sinifId===oturum&&y.tarih===tarih);
  if(l.some(y=>y.ogrenciId===ogId))return'geldi';
  return l.some(y=>y.kaydeden==='yonetici'||y.kaydeden==='egitmen'||y.kaydeden==='asistan')?'gelmedi':'yok'; // yalnız QR okutanların olduğu derste kimin gelmediği bilinmez
}

function dersHareketleri(ogId,siId){
  const si=(S.siniflar||[]).find(s=>s.id===siId);if(!si)return null;
  const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  const ods=odemelerOgSinif(ogId,siId).filter(o=>o.tarih).sort(odSirala);
  const bugunS=bugunTarih(),R=[],ekle=(t,s,tur,n,x)=>R.push({t,s,tur,n,i:R.length,...(x||{})});
  const odEk=od=>({tutar:od.tutar||0,...(od.hediye?{hediye:od.hastalik?'hasta':od.odTip==='tekders'?'ders':'paket'}:{}),...((od.not||'').indexOf('Sınıf değişikliği')>=0?{tas:true}:{})});
  if(k?k.tip!=='paket':!ods.some(o=>o.paketTipi===true)){ // tek ders kaydı: ders bakiyesi tutulmaz, yalnız ödemeler
    ods.forEach(od=>{ekle(od.tarih,0,'odeme',null,odEk(od));if(od.iade)ekle(od.iade.tarih||od.tarih,4,'iade',null,{tutar:od.iade.tutar||0});});
    R.sort((a,b)=>a.t.localeCompare(b.t)||a.s-b.s||a.i-b.i);return{tek:true,satirlar:R,bakiye:null,fark:0};
  }
  if(!ods.length)return{satirlar:[],bakiye:0,fark:0};
  const gn=sinifGunNo(si),dersGunu=gn>=0?gn:1,sinir=dersSiniri(si),dS=bugunTarihDe;
  const tatilAd={};(S.tatiller||[]).forEach(x=>{if(x.tarih)tatilAd[x.tarih]=x.ad||'';});const iptal=new Set(si.iptalTarihleri||[]);
  const donuk=ogrenciDonukAraliklariniHesapla(ogId,siId),pasifAr=ogrenciPasifAraliklari(ogId,siId);
  const tatilMi=d=>tatilAd[d]!==undefined||iptal.has(d),gecersiz=d=>tatilMi(d)||tarihDondurulmusMu(donuk,d)||tarihDondurulmusMu(pasifAr,d);
  const kopya=t=>new Date(t.getFullYear(),t.getMonth(),t.getDate()),sonraki=t=>{let d=sinifSonrakiDers(si,t),g=0;while(gecersiz(dS(d))&&g++<900)d=sinifSonrakiDers(si,d);return d;};
  let Z;
  const kur=kes=>{
    Z={paket:[],kul:[],ilk:null,bitis:null,kesA1:'',kural:false};const D={kul:[]},gor=new Set();
    ods.forEach((od,ix)=>{
      const tekil=odemeDersSayisiTekil(od,gor),ham=od.dersSayisiOzel!=null?od.dersSayisiOzel:tekil,n=ham-((od.iade&&od.iade.ders)||0)-(kes?kes[ix]||0:0),bos=n===0&&!!od.dersDusum;
      const P={od,ham,gun:[],sifir:0,sifirT:''};Z.paket.push(P);
      if(n<=0&&!bos)return;
      const ilkGun=sinifIlkDers(si,!Z.bitis&&od.zincirBas&&od.zincirBas>odBasGun(od)?od.zincirBas:odBasGun(od),dersGunu);let bas;
      if(!Z.bitis){bas=ilkGun;Z.ilk=kopya(bas);}
      else{Z.bitis=manuelTuket(D,k,od,Z.bitis,si,gecersiz,dS,pasifAr);bas=zincirDonemBasi(od,Z.bitis,ilkGun,ogId,siId,gecersiz,dS,pasifAr);}
      if(bos){Z.bitis=dusBosBitis(bas,gecersiz,dS);return;}
      let t=kopya(bas);if(gecersiz(dS(t)))t=sonraki(t);P.gun=[dS(t)];while(P.gun.length<n){t=sonraki(t);P.gun.push(dS(t));}
      const kt=pasifArtiKesTarihi(pasifAr,dS,bas,t,od.tarih);
      if(kt){const a=pasifAr.find(x=>pasifKesGun(x)===kt)||[kt,''];P.gun=P.gun.filter(d=>d<kt);P.sifir=n-P.gun.length;P.sifirT=od.tarih>a[0]?od.tarih:a[0];t=pasifArtiSonDers(si,bas,kt,gecersiz,dS);Z.kesA1=a[1]||'';}
      Z.bitis=t;
    });
    Z.kul=D.kul;Z.kural=!!D.kural;
  };
  kur(null);
  // Telafi dersleri (hesaplaKayit ile aynı seçim): sondaki dersler yerine telafi günü düşer
  let tel=[];
  if(Z.bitis&&Array.isArray(si.telafiler)&&si.telafiler.length){
    const ib=dS(Z.ilk),tb=dS(Z.bitis);tel=si.telafiler.filter(x=>x&&x.tarih&&x.tarih>=ib&&x.tarih<=tb&&!tarihDondurulmusMu(donuk,x.tarih)&&!tarihDondurulmusMu(pasifAr,x.tarih));
    if(tel.length){let kk=tel.length;const say=Z.paket.map(p=>Math.max(0,p.ham-((p.od.iade&&p.od.iade.ders)||0))),kd=say.map(()=>0);for(let i=say.length-1;i>=0&&kk>0;i--){kd[i]=Math.min(kk,say[i]);kk-=kd[i];}kur(kd);}
  }
  const h=k?hesaplaKayit(ogId,siId):null,ders=new Map(),dersEkle=(d,x)=>{if(d<sinir)ders.set(d,(ders.get(d)||[]).concat(x||{}));};
  Z.paket.forEach(p=>{
    const od=p.od,dus=od.dersDusum||[];
    ekle(od.tarih,od.dersBas&&od.dersBas>od.tarih?4:0,'odeme',p.ham+dus.reduce((t,x)=>t+(x.adet||0),0),odEk(od));
    dus.forEach(x=>{if(x.adet)ekle(x.tarih||od.tarih,5,'dusum',-x.adet,x.neden?{neden:x.neden}:{});});
    if(od.iade&&od.iade.ders)ekle(od.iade.tarih||od.tarih,4,'iade',-Math.min(p.ham,od.iade.ders)||0,{tutar:od.iade.tutar||0});
    if(p.sifir>0)ekle(p.sifirT,6,'sifir',-p.sifir);
    p.gun.forEach(d=>dersEkle(d));
  });
  tel.forEach(x=>{if(x.tarih<bugunS||(x.tarih===bugunS&&saatGeldiMi(x.saat||si.saat))){const ot=!gecersiz(x.tarih)&&sinifGunTarihte(si,x.tarih)===new Date(x.tarih+'T00:00:00').getDay()?siId+'~'+(x.saat||''):siId;ekle(x.tarih,3,'telafi',-1,{y:dersHareketYoklama(si,ot,x.tarih,ogId)});}});
  let genis=Z.bitis;
  if(Z.bitis&&k){ // manuel (elle verilmiş) dersler: giriş, tüketim, sıfırlanma
    if(!Z.kesA1||pasifAr.some(a=>a[0]>=PASIF_SIFIR_TARIHI))pasifAr.forEach(a=>{if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]>Z.kesA1)Z.kesA1=a[1];});
    const top=k.manuelHak||0,taban=Z.kesA1?pasifArtiManuel(k,Z.kesA1):top,eski=Z.kul.filter(d=>d<Z.kesA1).length,arka=taban-(Z.kul.length-eski);
    let yazili=0;(k.manuelGecmis||[]).forEach(e=>{if(!e.adet)return;yazili+=e.adet;ekle(e.tarih||(e.zaman?bugunTarihDe(new Date(e.zaman)):dS(Z.ilk)),1,'manuel',e.adet);});
    if(top-yazili)ekle('',0,'manuelEski',top-yazili);
    if(top-taban-eski)ekle((pasifAr.find(a=>a[1]===Z.kesA1)||[Z.kesA1])[0],6,'sifir',-(top-taban-eski));
    Z.kul.forEach(d=>dersEkle(d));
    let t=Z.bitis;for(let i=0;i<arka;i++){t=sonraki(t);dersEkle(dS(t));}genis=t;
    if(h&&h.borc>0){let n=0,g=0,b=arka<0&&Z.kural?new Date(h.bitisTarih+'T00:00:00'):genis;const R0=pasifAr.filter(pasifUzunMu).map(a=>a[1]).sort().pop()||'',gec=k.paketeGecis&&ods[ods.length-1].odTip==='tekders'&&!ods[ods.length-1].hediye?k.paketeGecis:'';
      while(n<h.borc&&g++<400){b=sonraki(b);const d=dS(b);if(d>=sinir)break;if(d<R0||d<gec)continue;n++;if(!ders.has(d))dersEkle(d);}}
  }
  ders.forEach((l,d)=>l.forEach((x,i)=>ekle(d,2,'ders',-1,{y:dersHareketYoklama(si,siId,d,ogId),...(i?{ayni:true}:{})})));
  // Hakka dokunmayan günler: tatil/iptal, paketsiz geçen dersler, dondurma ve pasiflik
  if(Z.ilk){
    let t=kopya(Z.ilk),g=0,bos=null;const kapat=()=>{if(bos)ekle(bos.t,2,'bosluk',0,{t0:bos.t0,adet:bos.n});bos=null;},son=(si.durum||'aktif')==='pasif'||!k?dS(genis||Z.ilk):'9999';
    while(dS(t)<sinir&&dS(t)<=son&&g++<1500){const d=dS(t);
      if(tatilMi(d)&&!tarihDondurulmusMu(donuk,d)&&!tarihDondurulmusMu(pasifAr,d))ekle(d,2,iptal.has(d)?'iptal':'tatil',0,tatilAd[d]?{ad:tatilAd[d]}:{});
      else if(!gecersiz(d)){if(ders.has(d))kapat();else bos=bos?{t0:bos.t0,t:d,n:bos.n+1}:{t0:d,t:d,n:1};}
      t=sinifSonrakiDers(si,t);}
    kapat();
    const ilk=dS(Z.ilk);
    donuk.forEach(a=>{if(a[0]<=bugunS&&a[1]>a[0]){ekle(a[0],5,'dondur',0);if(a[1]<=bugunS)ekle(a[1],0,'coz',0);}});
    pasifAr.forEach(a=>{if(a[1]>=ilk&&a[0]<=bugunS){ekle(a[0],5,'pasif',0);if(a[1]<=bugunS)ekle(a[1],0,'aktif',0);}});
  }
  // Mutabakat: son bakiye ekrandaki hakla aynı olmak zorunda; değilse fark en başa 'Devreden Bakiye' yazılır
  const topla=R.reduce((t,x)=>t+x.n,0),hedef=h?(h.hak>0?h.hak:0-(h.borc||0)):topla,fark=hedef-topla;
  if(fark)ekle('',0,'devreden',fark);
  R.sort((a,b)=>a.t.localeCompare(b.t)||a.s-b.s||a.i-b.i);let b=0;R.forEach(x=>{b+=x.n;x.b=b;delete x.s;delete x.i;});
  return{satirlar:R,bakiye:b,fark,...(h&&h.hak>0?{bitis:h.bitisTarih}:{})};
}

function hesaplaOdemeDersTarihleri(ogId,siId,iadeUygula=true){
  if(typeof _hodCache!=='undefined'&&_hodCache){const _k=ogId+'|'+siId+'|'+iadeUygula;return _hodCache[_k]||(_hodCache[_k]=_hodAsil(ogId,siId,iadeUygula));}
  return _hodAsil(ogId,siId,iadeUygula);
}

function _hodAsil(ogId,siId,iadeUygula=true){
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return[];
  const ods=odemelerOgSinif(ogId,siId);
  const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  // Öğrenci bu sınıftan ayrılmış olabilir (sınıf değiştirme/birleştirme sonrası
  // kayıt kaldırılır), ama GEÇMİŞ ödemeleri hâlâ bu sınıfa ait ve hakediş
  // hesaplarında (sinifGelirDonemProrated/sinifGelirAyProrated) doğru şekilde
  // sayılmaya devam etmeli. Böyle durumlarda ogrenciSinifDegistirOdemeleriBol'un
  // ödeme kaydına işlediği paketTipi bayrağına bakılır.
  const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
  if(!paketMi)return[]; // paket dışı kayıtlarda ders bazlı tarih takibi yok

  const siraliOd=ods.filter(o=>o.tarih).sort(odSirala);
  if(!siraliOd.length)return[];

  const gunNoTespit=sinifGunNo(si);
  const dersGunu=gunNoTespit>=0?gunNoTespit:1;
  const tatilSet=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);
  const donukAraliklari=ogrenciDonukAraliklariniHesapla(ogId,siId);
  const pasifAr=ogrenciPasifAraliklari(ogId,siId);

  function dateStr(t){
    const y=t.getFullYear(),m=String(t.getMonth()+1).padStart(2,'0'),d=String(t.getDate()).padStart(2,'0');
    return y+'-'+m+'-'+d;
  }
  function gecersiz(tarihStr){return tatilSet.has(tarihStr)||tarihDondurulmusMu(donukAraliklari,tarihStr)||tarihDondurulmusMu(pasifAr,tarihStr);}
  function ilkDersGunu(tarihStr){return sinifIlkDers(si,tarihStr,dersGunu);}
  // nDersSonra ile birebir aynı ilerleme mantığı, ama sadece son tarihi değil
  // yol boyunca geçtiği TÜM geçerli (tatil olmayan VE dondurulmamış) ders
  // tarihlerini toplar.
  function nDersTarihleri(bas,n){
    const liste=[];
    let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());
    while(gecersiz(dateStr(t))){t=sinifSonrakiDers(si,t);}
    liste.push(dateStr(t));
    let sayac=1;
    while(sayac<n){
      t=sinifSonrakiDers(si,t);
      if(!gecersiz(dateStr(t))){sayac++;liste.push(dateStr(t));}
    }
    return{liste,sonTarih:new Date(t.getFullYear(),t.getMonth(),t.getDate())};
  }

  const sonuc=[];
  let zincirBitis=null;const gorulenDonem3=new Set(),_mD={kul:[]};
  for(const od of siraliOd){
    const aySayisi=(od.aylar||[]).length>0?od.aylar.length:1;
    // bkz. hesaplaKayit'teki aynı isimli yorum — bölünmüş ödemelerde dönem
    // sayısı × 4 gerçek ders sayısını yansıtmayabilir, dersSayisiOzel varsa
    // onu kullan.
    const dersSayisiTekil3=odemeDersSayisiTekil(od,gorulenDonem3);
    const dersSayisiHam=od.dersSayisiOzel!=null?od.dersSayisiOzel:dersSayisiTekil3;
    // İade edilmiş kalan dersler (bkz. ogrenciIadeHesapla): ödemenin kapsadığı
    // ders sayısından düşülür, tutardan da iade tutarı düşülür — böylece ders
    // başı ücret aynı kalır, ama iade edilen dersler hakedişe hiç yansımaz.
    const iadeDers=(iadeUygula&&od.iade&&od.iade.ders)||0;
    const dersSayisi=dersSayisiHam-iadeDers;
    const _bosDus=dersSayisi===0&&!!od.dersDusum;
    if(dersSayisi<=0&&!_bosDus)continue; // tamamen iade edilmiş ödeme: ders de gelir de yok
    let donemBas;
    if(!zincirBitis){
      donemBas=ilkDersGunu(od.zincirBas&&od.zincirBas>odBasGun(od)?od.zincirBas:odBasGun(od));
    } else {
      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,si,gecersiz,dateStr,pasifAr);
      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(odBasGun(od)),ogId,siId,gecersiz,dateStr,pasifAr);
    }
    let _pasifKes=false,_dus=od.dersDusum?od.dersDusum.flatMap(x=>Array(x.adet||0).fill(x.tarih)):null; // elle düşülen dersler: ücreti düşüldüğü günün dönemine yazılır
    if(_bosDus){sonuc.push({od:(iadeUygula&&od.iade)?{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:[],dusum:_dus});zincirBitis=dusBosBitis(donemBas,gecersiz,dateStr);continue;}
    let{liste,sonTarih}=nDersTarihleri(donemBas,dersSayisi);
    {const _kt=pasifArtiKesTarihi(pasifAr,dateStr,donemBas,sonTarih,od.tarih);if(_kt){const _tum=liste.length;liste=liste.filter(d=>d<_kt);sonTarih=pasifArtiSonDers(si,donemBas,_kt,gecersiz,dateStr);
      if(_kt>=PASIF_SIFIR_TARIHI&&_tum>liste.length){_pasifKes=true;const _kg=(pasifAr.find(a=>pasifKesGun(a)===_kt)||[_kt])[0];_dus=(_dus||[]).concat(Array(_tum-liste.length).fill(od.tarih>_kg?od.tarih:_kg));}}} // sıfırlanan derslerin ücreti pasife alındığı günün dönemine yazılır (25 Aralık öncesi pasifler eskisi gibi)
    sonuc.push({od:(iadeUygula&&od.iade)?{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:liste,...(_dus?{dusum:_dus}:{}),...(_pasifKes?{pasifKes:true}:{})});
    zincirBitis=sonTarih;
  }
  return sonuc;
}

function sinifIlgiliOgrenciIdleri(si){
  const set=new Set((si.kayitlar||[]).map(k=>k.ogrenciId));
  S.odemeler.forEach(o=>{if(o.sinifId===si.id)set.add(o.ogrenciId);});
  return set;
}

function sinifKiraTarihte(si,tarihStr){
  if(si.kira)return si.kira;
  const gecmis=(GIDER_AYARLARI&&GIDER_AYARLARI.grupKiraGecmisi)||[];
  if(!gecmis.length)return 0;
  const siralı=gecmis.slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));
  let uygun=null;
  for(const g of siralı){ if(g.tarih<=tarihStr)uygun=g; else break; }
  return uygun?(uygun.tutar||0):(siralı[0].tutar||0);
}

function ozelStudyoKiraTarihte(tarihStr){
  const gecmis=(GIDER_AYARLARI&&GIDER_AYARLARI.ozelKiraGecmisi)||[];
  if(!gecmis.length)return (GIDER_AYARLARI&&GIDER_AYARLARI.kira)||0;
  const siralı=gecmis.slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));
  let uygun=null;
  for(const g of siralı){ if(g.tarih<=tarihStr)uygun=g; else break; }
  return uygun?(uygun.tutar||0):(siralı[0].tutar||0);
}

function pratikKiraTarihte(tarihStr){
  const gecmis=(GIDER_AYARLARI&&GIDER_AYARLARI.pratikKiraGecmisi)||[];
  if(!gecmis.length)return {saat:0,saatlikUcret:0};
  const siralı=gecmis.slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));
  let uygun=null;
  for(const g of siralı){ if(g.tarih<=tarihStr)uygun=g; else break; }
  const kayit=uygun||siralı[0];
  return {saat:kayit.saat||0,saatlikUcret:kayit.saatlikUcret||0};
}

function pratikCumartesiSayisi(bas,bitis){
  const iptaller=new Set((GIDER_AYARLARI&&GIDER_AYARLARI.pratikIptalTarihleri)||[]);
  let sayac=0;
  const d=new Date(bas);
  while(d<=bitis){
    if(d.getDay()===6){
      const ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      if(!iptaller.has(ds))sayac++;
    }
    d.setDate(d.getDate()+1);
  }
  return sayac;
}

const DONEM_GUN=28;

var _RD=0,_ODX=null,_ODX_ARR=null,_ODX_LEN=-1,_SDB_MAP=null;

function odemelerOgSinif(ogId,siId){
  if(_RD>0){
    const A=S.odemeler||[];
    if(_ODX===null||_ODX_ARR!==A||_ODX_LEN!==A.length){
      const m=new Map();
      for(let i=0;i<A.length;i++){const o=A[i],k=o.ogrenciId+'\u0001'+o.sinifId,g=m.get(k);if(g)g.push(o);else m.set(k,[o]);}
      _ODX=m;_ODX_ARR=A;_ODX_LEN=A.length;
    }
    const g=_ODX.get(ogId+'\u0001'+siId);return g?g.slice():[];
  }
  return S.odemeler.filter(o=>o.ogrenciId===ogId&&o.sinifId===siId);
}

function sinifDonemBaslangic(si){
  if(si.donemBaslangic)return si.donemBaslangic;
  // Alan boşsa (eski sınıflar), sabit bir tarihe ihtiyaç var — her seferinde
  // "bugün" kullanırsak dönemler her gün kayar. Onun yerine o sınıfın en eski
  // ödeme tarihini kullanıyoruz; hiç ödeme yoksa bugünün tarihine düşüyoruz.
  if(_RD>0){
    if(!_SDB_MAP){
      const m=new Map();
      (S.odemeler||[]).forEach(o=>{if(o.sinifId&&o.tarih){const c=m.get(o.sinifId);if(c===undefined||o.tarih<c)m.set(o.sinifId,o.tarih);}});
      _SDB_MAP=m;
    }
    const en=_SDB_MAP.get(si.id);
    if(en!==undefined)return en;
    return bugunTarih();
  }
  const ods=S.odemeler.filter(o=>o.sinifId===si.id&&o.tarih);
  if(ods.length){
    return ods.reduce((min,o)=>o.tarih<min?o.tarih:min,ods[0].tarih);
  }
  return bugunTarih();
}

const _TMS=new Map();

function _tarihMs(str){ // 'YYYY-AA-GG' → yerel gece yarısı (ms); saf işlev, kalıcı önbellek
  let v=_TMS.get(str);
  if(v===undefined){v=new Date(str+'T00:00:00').getTime();if(_TMS.size>6000)_TMS.clear();_TMS.set(str,v);}
  return v;
}

function sinifDonemIndex(si,tarihStr){
  const bas=_tarihMs(sinifDonemBaslangic(si));
  const t=_tarihMs(tarihStr);
  const gunFarki=Math.floor((t-bas)/864e5);
  return Math.floor(gunFarki/DONEM_GUN);
}

function egDonemBas(si,idx){
  const b=sinifDonemAraligi(si,idx).bas,L=(si.donemGunKayma||[]).filter(Boolean).slice().sort();
  if(idx<1)return b;
  for(let i=L.length-1;i>=0;i--){
    const g=new Date(L[i]+'T00:00:00'),y=new Date(b);
    y.setDate(y.getDate()-(y.getDay()+6)%7+(g.getDay()+6)%7);
    if(y>=g)return y;
  }
  return b;
}

function egDonemAraligi(si,idx){
  if(!(si.donemGunKayma||[]).length)return sinifDonemAraligi(si,idx);
  const bitis=egDonemBas(si,idx+1);bitis.setDate(bitis.getDate()-1);
  return{bas:egDonemBas(si,idx),bitis};
}

function egDonemIndex(si,tarihStr){
  const i=sinifDonemIndex(si,tarihStr);
  if(i<0||!(si.donemGunKayma||[]).length)return i;
  const t=_tarihMs(tarihStr);
  if(t<egDonemBas(si,i).getTime())return i-1;
  return t>=egDonemBas(si,i+1).getTime()?i+1:i;
}

function egGuncelDonemIndex(si){return egDonemIndex(si,bugunTarih());}

function sinifDonemAraligi(si,idx){
  const bas=new Date(sinifDonemBaslangic(si)+'T00:00:00');
  const donemBas=new Date(bas);donemBas.setDate(donemBas.getDate()+idx*DONEM_GUN);
  const donemBitis=new Date(donemBas);donemBitis.setDate(donemBitis.getDate()+DONEM_GUN-1);
  return{bas:donemBas,bitis:donemBitis};
}

function sinifIadeEtkisiDonem(si,donemIdx){
  const kalemler=[];
  sinifIlgiliOgrenciIdleri(si).forEach(ogId=>{
    const ods=odemelerOgSinif(ogId,si.id);
    if(!ods.some(o=>o.iade))return;
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
    const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
    if(!paketMi)return;
    const pay=(iadeUygula)=>{
      let t=0;
      hesaplaOdemeDersTarihleri(ogId,si.id,iadeUygula).forEach(({od,tarihler,dusum})=>{
        if(dusum)tarihler=tarihler.concat(dusum);
        if(!tarihler.length)return;
        const n=tarihler.filter(d=>egDonemIndex(si,d)===donemIdx).length;
        if(n>0)t+=(od.tutar||0)*(n/tarihler.length);
      });
      return t;
    };
    const fark=Math.round(pay(false)-pay(true));
    if(fark>0){
      const og=S.ogrenciler.find(o=>o.id===ogId);
      kalemler.push({ad:og?((og.ad||'')+' '+((og.soyad||'')[0]||'')+'.').trim():'?',tutar:fark});
    }
  });
  return{toplam:kalemler.reduce((a,x)=>a+x.tutar,0),kalemler};
}

function sinifGelirDonemProrated(si,donemIdx){
  let toplam=0;
  sinifIlgiliOgrenciIdleri(si).forEach(ogId=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
    const ods=odemelerOgSinif(ogId,si.id);
    const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
    if(!paketMi){
      ods.forEach(o=>{
        if(!o.tarih)return;
        if(egDonemIndex(si,o.tarih)===donemIdx)toplam+=(o.tutar||0);
      });
      return;
    }
    const dagilim=hesaplaOdemeDersTarihleri(ogId,si.id);
    dagilim.forEach(({od,tarihler,dusum})=>{
      if(dusum)tarihler=tarihler.concat(dusum);
      if(!tarihler.length)return;
      const buDonemSayisi=tarihler.filter(d=>egDonemIndex(si,d)===donemIdx).length;
      if(buDonemSayisi>0)toplam+=(od.tutar||0)*(buDonemSayisi/tarihler.length);
    });
  });
  return Math.round(toplam);
}

var _hodCache=null;

const BOL_YENI_BASLANGIC='2026-12-01';

function bolKayitDeger(tip,k){return (k&&k.bol!==undefined&&k.bol!==null)?!!k.bol:(tip==='pratik');}

function gecerliKayit(liste,tarihStr){
  const s=(liste||[]).slice().sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||''));
  let u=null;for(const k of s){if((k.tarih||'')<=tarihStr)u=k;else break;}
  return u||s[0]||null;
}

function pratikBolunurMu(tarihStr){const l=(GIDER_AYARLARI&&GIDER_AYARLARI.pratikKiraGecmisi)||[];if(!l.length)return true;return bolKayitDeger('pratik',gecerliKayit(l,tarihStr));}

function ozelKiraBolunurMu(tarihStr){const l=(GIDER_AYARLARI&&GIDER_AYARLARI.ozelKiraGecmisi)||[];if(!l.length)return false;return bolKayitDeger('ozel',gecerliKayit(l,tarihStr));}

function ekGiderBolunurAyda(id,ay){
  const g=ekGiderlerListe().find(x=>x.id===id);if(!g)return false;
  let u=null;(g.gecmis||[]).slice().sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')).forEach(x=>{if((x.tarih||'').slice(0,7)<=ay)u=x;});
  return u?bolKayitDeger('ek',u):false;
}

function sinifAcikGun(si,bas,bit){
  if((si.durum||'aktif')==='pasif'&&!si.kapanisTarihi)return 0;
  const a=si.acilisTarihi?new Date(si.acilisTarihi+'T00:00:00'):new Date(1900,0,1);
  const k=si.kapanisTarihi?new Date(si.kapanisTarihi+'T00:00:00'):null;
  const bs=a>bas?a:bas,bt=(k&&k<bit)?k:bit;
  const gun=Math.round((bt-bs)/86400000)+1;
  return gun>0?gun:0;
}

const PRATIK_CMT_ZAMAN=new Date('2026-12-26T13:45:00+03:00').getTime();

function pratikCmtPay(si,bas,bit,cmtTutar){
  const say=S.siniflar.map(c=>({id:c.id,p:0}));let top=0;
  for(const d=new Date(bas);d<=bit;d.setDate(d.getDate()+1)){
    if(d.getDay()!==6||!pratikCumartesiSayisi(d,d))continue;
    const g=new Date(d.getFullYear(),d.getMonth(),d.getDate()),ac=say.filter((x,i)=>sinifAcikGun(S.siniflar[i],g,g)>0);
    if(!ac.length)continue;top+=cmtTutar;ac.forEach(x=>{x.p+=cmtTutar/ac.length;});
  }
  let kal=Math.round(top);say.forEach(x=>{x.t=Math.floor(x.p+1e-6);x.f=x.p-x.t;kal-=x.t;});
  say.slice().sort((a,b)=>b.f-a.f).slice(0,Math.max(0,kal)).forEach(x=>x.t++);
  const m=say.find(x=>x.id===si.id);return m?m.t:0;
}

function pratikEskiKural(si,idx,bit){
  const o=(GIDER_AYARLARI&&GIDER_AYARLARI.egOdemeler)||{},on=si.id+'|'+idx+'|';
  if(Object.keys(o).some(k=>k.startsWith(on)&&o[k]&&Number(o[k])<PRATIK_CMT_ZAMAN))return true;
  const e1=S.egitmenler.find(e=>e.id===si.egitmenId),e2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  return !((e1&&!e1.basEgitmen)||(e2&&!e2.basEgitmen&&(si.asistan2Pct||0)>0))&&bit.getTime()+86400000<=PRATIK_CMT_ZAMAN;
}

function bolunmusPay(si,bas,bit,tutar){
  tutar=Math.round(tutar||0);
  const ws=S.siniflar.map(c=>({id:c.id,w:sinifAcikGun(c,bas,bit)})).filter(x=>x.w>0);
  const sg=ws.reduce((s,x)=>s+x.w,0);if(!(sg>0))return null;
  let dagit=0;const pay=ws.map(x=>{const p=Math.floor(tutar*x.w/sg);dagit+=p;return{id:x.id,p,fr:tutar*x.w/sg-p};});
  pay.slice().sort((a,b)=>b.fr-a.fr).slice(0,Math.max(0,tutar-dagit)).forEach(x=>x.p++);
  const m=pay.find(x=>x.id===si.id);return m?m.p:0;
}

function bolunenDonemKalemleri(donemBasStr){
  const ay=donemBasStr.slice(0,7),out=[];
  const ozelIlk=ozelGelirKalemleri().reduce((mm,p)=>(p.tarih&&(!mm||p.tarih.slice(0,7)<mm))?p.tarih.slice(0,7):mm,null);
  if(ozelIlk&&ozelIlk<=ay&&ozelKiraBolunurMu(ay+'-01')){const a=ozelStudyoKiraTarihte(ay+'-01');if(a>0)out.push({ad:'Özel ders stüdyo kirası',tutar:Math.round(a*12/13)});}
  ekGiderlerListe().forEach(g=>{const a=ekGiderTutarAyda(g,ay);if(a>0&&ekGiderBolunurAyda(g.id,ay))out.push({ad:g.ad,tutar:Math.round(a*12/13)});});
  return out;
}

function ozelPaketOdemeleri(p){
  if(Array.isArray(p.odemeler))return p.odemeler;
  return (Number(p.tutar)||0)>0?[{id:'legacy',tarih:p.tarih,tutar:Number(p.tutar)||0,yontem:p.yontem||'nakit'}]:[];
}

function ozelGelirKalemleri(){
  const r=[];
  S.ozelPaketler.forEach(p=>ozelPaketOdemeleri(p).forEach(o=>{
    const tutar=Number(o.tutar)||0;
    if(o.tarih&&tutar)r.push({...p,tarih:o.tarih,tutar,_odemeId:o.id});
  }));
  return r;
}

function bugunTarih(){const d=simdikiZaman();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}

const GUN_MAP={
  'pazartesi':1,'salı':2,'çarşamba':3,'perşembe':4,
  'cuma':5,'cumartesi':6,'pazar':0
};

function _gunStr(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}

function sinifGunSegmentleri(si){
  const gec=(si.gunGecmisi||[]).filter(x=>x&&x.gun&&x.bitis).slice().sort((a,b)=>a.bitis.localeCompare(b.bitis));
  if(!gec.length)return null;
  const gn=g=>{const n=sinifGunNo({gun:g});return n>=0?n:1;};
  const segs=gec.map(x=>({gunNo:gn(x.gun),bitis:x.bitis,bas:null}));
  const gsn=sinifGunNo(si);segs.push({gunNo:gsn>=0?gsn:1,bitis:null,bas:null});
  const pzt=d=>{const x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return _gunStr(x);};
  for(let k=1;k<segs.length;k++){
    const pv=segs[k-1];
    const son=new Date(pv.bitis+'T00:00:00');while(son.getDay()!==pv.gunNo)son.setDate(son.getDate()-1);
    const c=new Date(pv.bitis+'T00:00:00');c.setDate(c.getDate()+1);while(c.getDay()!==segs[k].gunNo)c.setDate(c.getDate()+1);
    if(pzt(c)===pzt(son))c.setDate(c.getDate()+7); // aynı hafta ikinci ders yapılmaz
    segs[k].bas=c;
  }
  return segs;
}

function sinifIlkDers(si,tarihStr,dersGunu){
  const p=tarihStr.split('-');const d=new Date(+p[0],+p[1]-1,+p[2]);
  const segs=sinifGunSegmentleri(si);
  if(!segs){const fark=(dersGunu-d.getDay()+7)%7;d.setDate(d.getDate()+fark);return d;}
  for(const sg of segs){
    if(sg.bitis&&tarihStr>sg.bitis)continue;
    let c=new Date(d);if(sg.bas&&c<sg.bas)c=new Date(sg.bas);
    while(c.getDay()!==sg.gunNo)c.setDate(c.getDate()+1);
    if(!sg.bitis||_gunStr(c)<=sg.bitis)return c;
  }
  return d;
}

function sinifSonrakiDers(si,t){
  const n=new Date(t.getFullYear(),t.getMonth(),t.getDate());n.setDate(n.getDate()+7);
  const segs=sinifGunSegmentleri(si);if(!segs)return n;
  const ts=_gunStr(t);
  const k=segs.findIndex(sg=>(!sg.bitis||ts<=sg.bitis)&&(!sg.bas||t>=sg.bas));
  if(k<0)return n;
  const sg=segs[k];if(!sg.bitis||_gunStr(n)<=sg.bitis)return n;
  return segs[k+1]?new Date(segs[k+1].bas):n;
}

function sinifGunTarihte(si,tarihStr){
  const segs=sinifGunSegmentleri(si);if(!segs)return sinifGunNo(si);
  const d=new Date(tarihStr+'T00:00:00');
  for(const sg of segs){
    if(sg.bitis&&tarihStr>sg.bitis)continue;
    if(sg.bas&&d<sg.bas)return -1;
    return sg.gunNo;
  }
  return sinifGunNo(si);
}

function sinifGunNo(si){
  let g=(si.gun||'').trim();
  if(g.normalize)g=g.normalize('NFC'); // farklı klavye/kaynaklardan gelen Unicode kodlama farklarını eşitle
  g=g.toLowerCase();
  const esnekMap={
    'pazartesi':1,'monday':1,
    'sali':2,'salı':2,'tuesday':2,
    'carsamba':3,'çarşamba':3,'wednesday':3,
    'persembe':4,'perşembe':4,'thursday':4,
    'cuma':5,'friday':5,
    'cumartesi':6,'saturday':6,
    'pazar':0,'sunday':0,
  };
  if(esnekMap.hasOwnProperty(g))return esnekMap[g];
  return GUN_MAP[g]??-1;
}

function ekGiderlerListe(){return (GIDER_AYARLARI&&GIDER_AYARLARI.ekGiderler)||[];}

function ekGiderTutarAyda(g,ay){
  let tutar=0;
  (g.gecmis||[]).slice().sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')).forEach(x=>{if((x.tarih||'').slice(0,7)<=ay)tutar=Number(x.tutar)||0;});
  return tutar;
}

function sinifDonemPayHesapla(si,donemIdx,aktifSinifSayisi){
  const egitmen=S.egitmenler.find(e=>e.id===si.egitmenId);
  const egitmen2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  const asistanPct=(si.asistanPct||0)/100;
  const asistan2Pct=(si.asistan2Pct||0)/100;

  // Eğitmen payı hesaplaması, TAKVİM AYINA göre değil sınıfın KENDİ döneminin
  // (Dönem Başlangıç Tarihi'nden itibaren 4 haftalık bloklar) hangi bloğu
  // gösteriliyorsa ona göre, o dönemde GERÇEKTEN verilen derslere göre yapılır.
  const donemAralik=egDonemAraligi(si,donemIdx);
  const sinifGelir=sinifGelirDonemProrated(si,donemIdx);
  // Kira da o dönemde GEÇERLİ OLAN tutar üzerinden hesaplanır (kira geçmişi
  // varsa) — kira sonradan artmışsa eski dönemler eski tutarla hesaplanır.
  const donemBasStr=donemAralik.bas.getFullYear()+'-'+String(donemAralik.bas.getMonth()+1).padStart(2,'0')+'-'+String(donemAralik.bas.getDate()).padStart(2,'0');
  const kira=Math.round(sinifKiraTarihte(si,donemBasStr)*12/13); // dönem kirası = aylık kira × 12 ÷ 13
  // Cumartesi pratik kirası — STÜDYO KİRASIYLA TAMAMEN AYNI MANTIK: bu da
  // önceliklidir, eğitmenlere pay dağıtılmadan ÖNCE toplam gelirden düşülür.
  // 28 günlük dönem normalde tam 4 Cumartesi içerir, ama pratiğin yapılmadığı
  // (tatil, iptal vb.) Cumartesiler "Eğitmenler & Giderler" bölümünden
  // işaretlenebilir — o hafta için ücret hesaba katılmaz.
  // Dönemin GEÇERLİ tarihindeki (kira geçmişiyle aynı mantık) saat×saatlik
  // ücret tutarı, gerçekleşen Cumartesi sayısıyla çarpılıp aktif tüm grup
  // sınıfları arasında eşit bölünür.
  const pratikBilgi=pratikKiraTarihte(donemBasStr);
  const pratikCumartesiSay=pratikCumartesiSayisi(donemAralik.bas,donemAralik.bitis);
  const pratikDonemTutari=(pratikBilgi.saat||0)*(pratikBilgi.saatlikUcret||0)*pratikCumartesiSay;
  // BOL_YENI_BASLANGIC'ten itibaren başlayan dönemlerde pratik, sınıfların açık kaldığı gün oranında (ve "bölünür" ise) paylaşılır;
  // öncesi eski mantık: aktif sınıf sayısına eşit bölünür. Bu ikisi artık yalnız eski kuralla kapanmış dönemler içindir (pratikEskiKural).
  let pratikPay;
  if(!pratikEskiKural(si,donemIdx,donemAralik.bitis))pratikPay=pratikBolunurMu(donemBasStr)?pratikCmtPay(si,donemAralik.bas,donemAralik.bitis,(pratikBilgi.saat||0)*(pratikBilgi.saatlikUcret||0)):0;
  else if(donemBasStr>=BOL_YENI_BASLANGIC)pratikPay=pratikBolunurMu(donemBasStr)?(bolunmusPay(si,donemAralik.bas,donemAralik.bitis,pratikDonemTutari)||0):0;
  else pratikPay=aktifSinifSayisi>0?Math.round(pratikDonemTutari/aktifSinifSayisi):0;
  // Özel ders stüdyo kirası ve ek giderlerden "bölünür" işaretli olanların dönem payı (aylık × 12 ÷ 13, gün oranlı)
  const bolunenKalemler=[];
  if(donemBasStr>=BOL_YENI_BASLANGIC)bolunenDonemKalemleri(donemBasStr).forEach(k=>{const v=bolunmusPay(si,donemAralik.bas,donemAralik.bitis,k.tutar);if(v)bolunenKalemler.push({ad:k.ad,tutar:v});});
  const bolunenPay=bolunenKalemler.reduce((s,k)=>s+k.tutar,0);
  const kiraToplam=kira+pratikPay+bolunenPay;

  if(!sinifGelir&&!kiraToplam)return null;

  let asistanOdeme=0;
  let asistanAd=null;
  let asistan2Odeme=0;
  let asistan2Ad=null;
  let basEgitmenKar=0;
  let karPaylari=[]; // [{egitmenId, ad, tutar}] — bu sınıfın kâr/kalan tutarının kime ne kadar gittiği
  const ikiBasEgitmen=!!(egitmen&&egitmen.basEgitmen&&egitmen2&&egitmen2.basEgitmen);

  if(ikiBasEgitmen){
    // İki baş eğitmen birlikte atanmış — form bu durumda yüzde sormaz,
    // kira (+ pratik kirası) düştükten sonra kalan TAMAMI ikisi arasında
    // her zaman %50-%50 bölünür (tek baş eğitmende olduğu gibi, burada da
    // yüzde girilmez).
    const kalanKiraSonrasi=Math.max(0,sinifGelir-kiraToplam);
    const pay1=Math.round(kalanKiraSonrasi/2);
    const pay2=kalanKiraSonrasi-pay1;
    karPaylari=[{egitmenId:egitmen.id,ad:egitmen.ad,tutar:pay1},{egitmenId:egitmen2.id,ad:egitmen2.ad,tutar:pay2}];
    basEgitmenKar=kalanKiraSonrasi;
  } else {
    const kalanKiraSonrasi=Math.max(0,sinifGelir-kiraToplam);
    if(egitmen&&!egitmen.basEgitmen){
      // Asistan ders veriyor — KİRA (+ PRATİK KİRASI) ÖNCELİKLİDİR, önce
      // toplam gelirden düşülür. Kalan tutar üzerinde asistan(lar)ın hedef
      // yüzdeleri hesaplanır.
      const denenenOdeme=Math.round(sinifGelir*asistanPct);
      asistanAd=egitmen.ad;
      if(egitmen2&&asistan2Pct>0){
        // İkinci eğitmen de kendi yüzdesi kadar sabit bir pay istiyor — o da
        // asistan1 kadar önceliklidir, biri diğerinin önüne geçmez. Kalan
        // tutar ikisinin istediği toplamı karşılamıyorsa, ORANLI olarak
        // (istedikleri tutarlar oranında) bölüşülür.
        const denenenOdeme2=Math.round(sinifGelir*asistan2Pct);
        const toplamIstenilen=denenenOdeme+denenenOdeme2;
        if(toplamIstenilen<=kalanKiraSonrasi){
          asistanOdeme=denenenOdeme;
          asistan2Odeme=denenenOdeme2;
        } else if(toplamIstenilen>0){
          asistanOdeme=Math.round(kalanKiraSonrasi*(denenenOdeme/toplamIstenilen));
          asistan2Odeme=kalanKiraSonrasi-asistanOdeme;
        }
        asistan2Ad=egitmen2.ad;
        basEgitmenKar=kalanKiraSonrasi-asistanOdeme-asistan2Odeme;
      } else {
        asistanOdeme=Math.min(denenenOdeme,kalanKiraSonrasi);
        basEgitmenKar=kalanKiraSonrasi-asistanOdeme;
      }
    } else {
      // Baş eğitmen veya eğitmen atanmamış — kalan tutarın tamamı önce onun
      // (ya da sahipsizse "stüdyo"nun) kârı sayılır; ikinci eğitmen (varsa)
      // buradan sabit yüzdesi kadar pay alır, kalanı baş eğitmen alır.
      basEgitmenKar=kalanKiraSonrasi;
      if(egitmen2&&asistan2Pct>0){
        const kalanIkinciIcin=Math.max(0,basEgitmenKar);
        const denenenOdeme2=Math.round(sinifGelir*asistan2Pct);
        asistan2Odeme=Math.min(denenenOdeme2,kalanIkinciIcin);
        asistan2Ad=egitmen2.ad;
        basEgitmenKar-=asistan2Odeme;
      }
    }
    karPaylari=[{egitmenId:(egitmen&&egitmen.basEgitmen)?egitmen.id:null,ad:(egitmen&&egitmen.basEgitmen)?egitmen.ad:null,tutar:basEgitmenKar}];
  }

  return {
    si, egitmen, egitmen2, sinifGelir, iade:sinifIadeEtkisiDonem(si,donemIdx), kira, pratikPay, bolunenPay, bolunenKalemler,
    asistanOdeme, asistanAd, asistanPct: si.asistanPct||0,
    asistan2Odeme, asistan2Ad, asistan2Pct: si.asistan2Pct||0,
    ikiBasEgitmen, karPaylari,
    basEgitmenKar: basEgitmenKar,
    donemIdx, donemAralik
  };
}

function _tarihStr(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

/**
 * Her eğitmen için SADECE kendi payını döndürür: { egitmenId: [ {id, ad, gun, saat, guncelIdx, donemler:[{i,bas,bitis,pay}]} ] }
 * Kira, öğrenci ödemesi, sınıf geliri ve diğer eğitmenin payı çıktıya girmez.
 */
function gelirHesapla(veri) {
  S = {
    odemeler: veri.odemeler || [], egitmenler: veri.egitmenler || [], ogrenciler: veri.ogrenciler || [],
    siniflar: veri.siniflar || [], tatiller: veri.tatiller || [], ogrenciGecmisi: veri.ogrenciGecmisi || [],
    ozelPaketler: veri.ozelPaketler || [], yoklamalar: [],
  };
  GIDER_AYARLARI = Object.assign({ kira: 0, basEgitmenPayPct: 30, grupKiraGecmisi: [], pratikKiraGecmisi: [], pratikIptalTarihleri: [], ozelKiraGecmisi: [] }, veri.giderAyarlari || {});
  const aktifler = S.siniflar.filter((si) => (si.durum || 'aktif') !== 'pasif');
  const aktifSay = aktifler.length;
  const harita = {};
  aktifler.forEach((si) => {
    const g = egGuncelDonemIndex(si);
    for (let idx = Math.max(0, g - 12); idx <= g + 3; idx++) {
      const d = sinifDonemPayHesapla(si, idx, aktifSay);
      const al = egDonemAraligi(si, idx);
      const pay = {};
      const ekle = (id, tt) => { if (id) pay[id] = (pay[id] || 0) + (tt || 0); };
      if (d) {
        (d.karPaylari || []).forEach((kp) => ekle(kp.egitmenId, kp.tutar));
        if (d.egitmen && !d.egitmen.basEgitmen) ekle(d.egitmen.id, d.asistanOdeme);
        if (d.egitmen2 && !d.ikiBasEgitmen) ekle(d.egitmen2.id, d.asistan2Odeme);
      }
      [si.egitmenId, si.egitmen2Id].filter(Boolean).forEach((eid) => {
        const m = (harita[eid] = harita[eid] || {});
        const k = (m[si.id] = m[si.id] || { id: si.id, ad: si.ad, gun: si.gun || '', saat: si.saat || '', guncelIdx: g, donemler: [] });
        k.donemler.push({ i: idx, bas: _tarihStr(al.bas), bitis: _tarihStr(al.bitis), pay: Math.round(pay[eid] || 0) });
      });
    }
  });
  const sonuc = {};
  Object.keys(harita).forEach((e) => { sonuc[e] = Object.values(harita[e]); });
  return sonuc;
}
/** Öğrenci portalı 'Ders Hareketleri': yöneticideki dökümün aynısı, sınıf başına. Ders düşme nedeni (iç not) çıkarılır. */
function hareketHesapla(ogId, veri) {
  S = { odemeler: [], egitmenler: [], ogrenciler: [], siniflar: [], tatiller: [], ogrenciGecmisi: [], ozelPaketler: [], yoklamalar: [], ...veri };
  const r = {};
  S.siniflar.forEach((si) => { const h = dersHareketleri(ogId, si.id); if (h) { h.satirlar.forEach((x) => { delete x.neden; }); r[si.id] = h; } });
  return r;
}
module.exports = { gelirHesapla, hareketHesapla };
