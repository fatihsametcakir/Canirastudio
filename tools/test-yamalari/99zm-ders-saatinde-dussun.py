"""DERS SAATİNDE DÜŞER (Fatih 25 Aralık 12:02; ÖDEME/HAK KURALI; teknik adı: cut-off time + server-synchronized clock).
O günün dersi gece 12'de değil, sınıfın ders saati gelince düşer. Aynı akşam yapılan dondurma, çözme, iade/pasife alma, aktife alma, sınıf değişikliği ve ders düşme
o günün dersini YAPILMIŞ sayar. Saat: Firestore sunucusunun saati, hep Türkiye saatiyle (telefonun saati değil; sunucuya ulaşılamazsa telefonunki kullanılır).
KIRMIZI ÇİZGİ: ders saatinden sonra çıkan sayı = eskiden gece 12'den sonra çıkan sayı; olay bayrakları (`dersYapildi`, `dersBas`) yalnız yeni kayıtlarda vardır.
Canlıya alınırken: functions/hesap.js yeniden üretilir."""
def _de(s, eski, yeni, n=1):
    c = s.count(eski); assert c == n, (c, eski[:90]); return s.replace(eski, yeni)

SAAT = r"""// Saat: sunucu saati (telefonun/bilgisayarın saati değil), hep Türkiye saatiyle. SAAT_FARK = sunucu − cihaz (ms), saatEsitle doldurur
let SAAT_FARK=0;
function simdikiZaman(){const x=new Date(Date.now()+SAAT_FARK);return new Date(x.getTime()+(180+x.getTimezoneOffset())*60000);}
"""
ESITLE = r"""
// Sunucu saatini alır (Firestore readTime). Ulaşılamazsa son bilinen fark kalır. SAAT_ESIT: null denenmedi, false sürüyor, true bitti
let SAAT_ESIT=null,_SAAT_SON=0,_SAAT_IS=null;
function saatEsitle(){
  if(_SAAT_IS)return _SAAT_IS;
  if(!SAAT_ESIT)SAAT_ESIT=false;
  return _SAAT_IS=(async()=>{
    try{
      const a=Date.now(),r=await fsFetch(`${FS_API}:runQuery?key=${FS_KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:'ayarlar'}],select:{fields:[{fieldPath:'__name__'}]},limit:1}})});
      const b=Date.now(),d=await r.json(),z=Date.parse(((Array.isArray(d)?d:[]).find(x=>x&&x.readTime)||{}).readTime);
      if(z&&b-a<20000){const f=z-(a+b)/2;SAAT_FARK=Math.abs(f)<5000?0:Math.round(f);_SAAT_SON=b;}
    }catch(e){}
    SAAT_ESIT=true;_SAAT_IS=null;dersSaatiKontrol();
  })();
}
// Ders saati gelince (ya da saat düzelince) sayılar kendiliğinden yenilenir; durum aynıysa ekrana dokunulmaz
let _DERS_IMZA=null;
function dersSaatiKontrol(){
  const im=bugunTarih()+'|'+S.siniflar.filter(si=>dersSiniri(si)>bugunTarih()).map(si=>si.id).join();
  if(_DERS_IMZA!==null&&_DERS_IMZA!==im)renderAllSonra();
  _DERS_IMZA=im;
}
setInterval(()=>{if(document.hidden||SAAT_ESIT===null)return;const n=Date.now();if(n-_SAAT_SON>600000||n<_SAAT_SON)saatEsitle();dersSaatiKontrol();},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&SAAT_ESIT!==null)saatEsitle();});
"""
YARDIM = r"""// ── DERS SAATİ ── o günün dersi, sınıfın ders saati gelince yapılmış sayılır
function dersDk(s){const m=/^(\d{1,2})[:.](\d{2})/.exec(String(s||'').trim());return m?+m[1]*60+ +m[2]:null;}
function saatGeldiMi(saat){const d=dersDk(saat),n=simdikiZaman();return d!=null&&n.getHours()*60+n.getMinutes()>=d;}
function dersSiniri(si){ // henüz yapılmamış derslerin başladığı gün: bugün; bugünkü dersin saati geldiyse yarın
  const b=bugunTarih();return si&&saatGeldiMi(si.saat)&&sinifGunTarihte(si,b)===new Date(b+'T00:00:00').getDay()?donmaGun(b,1):b;
}
function dersYapilanlar(ogId){ // öğrencinin bugün dersi yapılmış sınıfları (pasif/aktif olayına yazılır)
  const b=bugunTarih(),l={};[...S.siniflar,...((typeof S_RAW!=='undefined'&&S_RAW&&S_RAW.siniflar)||[])].forEach(si=>{if((si.kayitlar||[]).some(k=>k.ogrenciId===ogId)&&dersSiniri(si)>b)l[si.id]=1;});return Object.keys(l);
}
function cozGun(g){return g.dersYapildi?donmaGun(g.tarih,1):g.tarih;} // çözme dersten sonraysa o günün dersi donuk kalır
function pasifKesGun(a){return a.d0?donmaGun(a[0],1):a[0];} // pasife alma dersten sonraysa o günün dersi yapılmıştır
function odBasGun(od){return od.dersBas&&od.dersBas>od.tarih?od.dersBas:od.tarih;}
"""
def uygula(s):
    s = _de(s, "function simdikiZaman(){return new Date();}\n", SAAT)
    s = _de(s, "\n// Firestore değer dönüştürücüleri\n", ESITLE + "\n// Firestore değer dönüştürücüleri\n")
    s = _de(s, "function startListeners(){\n", "function startListeners(){\n  saatEsitle();\n")
    s = _de(s, "function pasifUzunMu(a){", YARDIM + "function pasifUzunMu(a){")
    # pasif aralıkları: a.d0 = pasife alındığı gün ders yapılmıştı, a.d1 = aktife alındığı gün ders yapılmıştı (pasifken)
    s = _de(s, "function ogrenciPasifAraliklari(ogId){", "function ogrenciPasifAraliklari(ogId,siId){")
    s = _de(s, "  const ar=[];let acik=null;\n  let _bilK=false;", "  const ar=[];let acik=null,_d0=false;const _yap=g=>!!siId&&(g.dersYapildi||[]).includes(siId);\n  let _bilK=false;")
    s = _de(s, "if(acik==null||g.tarih>=PASIF_SIFIR_TARIHI)acik=g.tarih;}else if(acik!=null){ar.push([acik,g.tarih]);acik=null;}",
        "if(acik==null||g.tarih>=PASIF_SIFIR_TARIHI){acik=g.tarih;_d0=_yap(g);}}else if(acik!=null){const a=[acik,g.tarih];if(_d0)a.d0=true;if(_yap(g)&&acik<g.tarih)a.d1=true;ar.push(a);acik=null;_d0=false;}")
    s = _de(s, "y.setDate(y.getDate()+1);ar.push(bil?[acik,ds(y),true]:[acik,ds(y)]);}", "y.setDate(y.getDate()+1);const a=bil?[acik,ds(y),true]:[acik,ds(y)];if(_d0)a.d0=true;ar.push(a);}")
    s = _de(s, "  return araliklar.some(([b,s])=>tarihStr>=b&&tarihStr<s);", "  return araliklar.some(a=>(tarihStr>=a[0]&&tarihStr<a[1]&&!(a.d0&&tarihStr===a[0]))||(a.d1&&tarihStr===a[1]));")
    s = _de(s, "&&dsFn(bitis)>=a[1])return a[0];}", "&&dsFn(bitis)>=a[1])return pasifKesGun(a);}")
    s = _de(s, "else if(!dur||a[0]<dur)dur=a[0];}", "else if(!dur||pasifKesGun(a)<dur)dur=pasifKesGun(a);}")
    s = _de(s, "(pasifAr.find(a=>a[0]===_kt)||[])[1]", "(pasifAr.find(a=>pasifKesGun(a)===_kt)||[])[1]")
    s = _de(s, "_dus=(_dus||[]).concat(Array(_tum-liste.length).fill(od.tarih>_kt?od.tarih:_kt));", "const _kg=(pasifAr.find(a=>pasifKesGun(a)===_kt)||[_kt])[0];_dus=(_dus||[]).concat(Array(_tum-liste.length).fill(od.tarih>_kg?od.tarih:_kg));")
    s = _de(s, "  const pasifAr=ogrenciPasifAraliklari(ogId);", "  const pasifAr=ogrenciPasifAraliklari(ogId,siId);", 2)
    # sınıf değişikliğinde yeni sınıfın o akşamki dersi yanmasın
    s = _de(s, "ilkDersGunu(od.zincirBas&&od.zincirBas>od.tarih?od.zincirBas:od.tarih)", "ilkDersGunu(od.zincirBas&&od.zincirBas>odBasGun(od)?od.zincirBas:odBasGun(od))", 3)
    s = _de(s, "zincirDonemBasi(od,zincirBitis,ilkDersGunu(od.tarih),", "zincirDonemBasi(od,zincirBitis,ilkDersGunu(odBasGun(od)),", 3)
    # hak hesabı
    s = _de(s, "  const bugun=simdikiZaman();bugun.setHours(0,0,0,0);\n  const tatilSet=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);\n  const donukAraliklari",
        "  const bugun=new Date(dersSiniri(si)+'T00:00:00'); // bugünkü dersin saati geldiyse yarın: o ders yapılmış sayılır\n  const tatilSet=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);\n  const donukAraliklari")
    s = _de(s, "{const _bs=dateStr(bugun);kalan+=_telUygun.filter(x=>x.tarih>=_bs).length;}", "{const _bs=bugunTarih();kalan+=_telUygun.filter(x=>x.tarih>_bs||(x.tarih===_bs&&!saatGeldiMi(x.saat||si.saat))).length;}")
    # iade, ders düşme, rapor, tür değişikliği
    s = _de(s, "  const bugunStr=bugunTarih();\n  const siniflar=[];", "  const siniflar=[];")
    s = _de(s, "    const hk=hesaplaKayit(ogId,si.id); // toplam hak", "    const bugunStr=dersSiniri(si); // saati gelmiş ders yapılmıştır, iadeye girmez\n    const hk=hesaplaKayit(ogId,si.id); // toplam hak")
    s = _de(s, "x.tarihler.filter(function(d){return d>=bugun;}).length);if(!al)return;", "x.tarihler.filter(function(d){return d>=dersSiniri(si);}).length);if(!al)return;")
    s = _de(s, "  const bugun=bugunTarih(),pasifAr=ogrenciPasifAraliklari(ogId)||[],donuk=", "  const bugun=dersSiniri(si),pasifAr=ogrenciPasifAraliklari(ogId,si.id)||[],donuk=")
    s = _de(s, "paketeGecis:(yeni==='paket'?bugunTarih():null)", "paketeGecis:(yeni==='paket'?dersSiniri(si):null)")
    s = _de(s, "window.simdikiZaman=()=>new Date(gir.tarih+'T12:00:00');", "window.simdikiZaman=()=>new Date(gir.tarih+'T00:00:00');")
    s = _de(s, "      var bg=bugunTarih();\n      hesaplaOdemeDersTarihleri", "      var bg=dersSiniri(si);\n      hesaplaOdemeDersTarihleri") # hediye etiketi
    # pasif / aktif olayları
    s = _de(s, "ogrenciOlayKaydi(id,null,null,'pasif',null,null,{...(ek||{}),pasifHak", "ogrenciOlayKaydi(id,null,null,'pasif',null,null,{...(ek||{}),dersYapildi:dersYapilanlar(id),pasifHak")
    s = _de(s, "[ogrenciOlayKaydi(id,null,null,y)]", "[ogrenciOlayKaydi(id,null,null,y,null,null,{dersYapildi:dersYapilanlar(id)})]")
    # dondurma
    s = _de(s, "&&x!==g&&x.tarih<b)b=x.tarih;});", "&&x!==g&&cozGun(x)<b)b=cozGun(x);});")
    s = _de(s, "(g.olay==='coz'||sonGun))kapat(g.tarih);", "(g.olay==='coz'||sonGun))kapat(cozGun(g));")
    s = _de(s, "ogrenciOlayKaydi(k.ogrenciId,CUR_SINIF,si.ad,'coz'));", "ogrenciOlayKaydi(k.ogrenciId,CUR_SINIF,si.ad,'coz',null,null,dersSiniri(si)>bugunTarih()?{dersYapildi:true}:null));")
    s = _de(s, "n=donmaDersSay(si,g.tarih,bugunTarih()),u=", "n=donmaDersSay(si,g.tarih,dersSiniri(si)),u=")
    s = _de(s, "b.min=bugunTarih();b.value=bugunTarih();s.value='';", "b.min=dersSiniri(si);b.value=dersSiniri(si);s.value='';")
    s = _de(s, "  const bugun=bugunTarih(),u=donmaKullanim(k.ogrenciId,si.id,bas||bugun,ogr),r={u};", "  const bugun=bugunTarih(),sinir=dersSiniri(si),u=donmaKullanim(k.ogrenciId,si.id,bas||sinir,ogr),r={u};")
    s = _de(s, "  if(u.kalan<1)return{...r,hata:L3('Bu dönem için dondurma", "  if(bas<sinir)return{...r,hata:L3('Bugünkü dersin saati geçti, yapılmış sayılır. Dondurma en erken yarın başlar.','Today’s lesson time has passed, it counts as done. The freeze can start tomorrow at the earliest.','Время сегодняшнего урока прошло, он засчитан. Заморозка возможна только с завтрашнего дня.')};\n  if(u.kalan<1)return{...r,hata:L3('Bu dönem için dondurma")
    s = _de(s, "donmaDersSay(si,bugun,bas)>=(h.hak||0)", "donmaDersSay(si,sinir,bas)>=(h.hak||0)")
    s = _de(s, "      +'<div class=\"dnm-not\">'+(r.acik?", "      +'<div class=\"dnm-not\">'+(dersSiniri(si)>bugunTarih()?L3('Bugünkü dersin saati geçti, yapılmış sayılır. ','Today’s lesson time has passed, it counts as done. ','Время сегодняшнего урока прошло, он засчитан. '):'')+(r.acik?")
    s = _de(s, "  if(!is.length||!onayKendiEposta()", "  if(!is.length||SAAT_ESIT===false||!onayKendiEposta()")
    # internet bir an koparsa (Fatih 25 Aralık 12:58, Hata Günlüğü 'Dondurma işlenemedi Failed to fetch'): 1 dk sonra kendisi yeniden dener; hata yalnız 5. denemede ya da başka türden ise yazılır
    s = _de(s, "donmaIsle(x).catch(e=>{console.error('Dondurma işlenemedi',e);setTimeout(()=>_DONMA_ISTE.delete(an),60000);});",
        "donmaIsle(x).then(()=>{delete _DONMA_HATA[an];}).catch(e=>{const n=_DONMA_HATA[an]=(_DONMA_HATA[an]||0)+1;if(n===5||(n===1&&!agHatasiMi(e)))console.error('Dondurma işlenemedi',e);setTimeout(()=>{_DONMA_ISTE.delete(an);donmaEsitle();},60000);});")
    s = _de(s, "const _DONMA_ISTE=new Set();\n", "const _DONMA_ISTE=new Set(),_DONMA_HATA={};\nfunction agHatasiMi(e){return /failed to fetch|networkerror|load failed|network request failed/i.test(String((e&&e.message)||e));}\n")
    # sınıf değişikliği: eski sınıfta saati gelen ders eskide kalır; yeni sınıfta o akşam geçmiş ders düşmez
    s = _de(s, "ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,degisimTarihStr){", "ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,degisimTarihStr,yeniBas){\n  const _gunT=bugunTarih()<degisimTarihStr?bugunTarih():degisimTarihStr,_yb=yeniBas&&yeniBas>_gunT?yeniBas:''; // _gunT: işlemin yapıldığı gün")
    s = _de(s, "`Sınıf değişikliği (${formatDate(degisimTarihStr)}): ", "`Sınıf değişikliği (${formatDate(_gunT)}): ", 2)
    s = _de(s, "...(od.manuelKural?{zincirBas:degisimTarihStr}:{})};", "...(od.manuelKural?{zincirBas:_yb||degisimTarihStr}:{}),...(_yb?{dersBas:_yb}:{})};")
    s = _de(s, "tutar:yeniTutar,tarih:degisimTarihStr,", "tutar:yeniTutar,tarih:_gunT,...(_yb?{dersBas:_yb}:{}),")
    s = _de(s, "await ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,bugunTarih());", "await ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,_snE,_snY);")
    s = _de(s, "_dnmBas=_dnm&&(_dnm.tarih>bugunTarih()?_dnm.tarih:bugunTarih()),_dnmN=_dnm?Math.max(0,(_dnm.donma.ders||0)-donmaDersSay(eski,_dnm.tarih,_dnmBas)):0,",
        "_snE=dersSiniri(eski),_snY=[_snE,dersSiniri(yeni)].sort()[1],_dnmBas=_dnm&&(_dnm.tarih>_snY?_dnm.tarih:_snY),_dnmN=_dnm?Math.max(0,(_dnm.donma.ders||0)-donmaDersSay(eski,_dnm.tarih,_snE)):0,")
    s = _de(s, "  await ogrenciOlayEkle(ogId,eskiSiId,eski.ad,'cikis',null,null,ek);\n  await ogrenciOlayEkle(ogId,yeniSiId", "  await ogrenciOlayEkle(ogId,eskiSiId,eski.ad,'cikis',null,null,_snE>bugunTarih()?{...(ek||{}),dersYapildi:true}:ek);\n  await ogrenciOlayEkle(ogId,yeniSiId")
    return s
