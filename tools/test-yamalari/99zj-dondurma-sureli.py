"""SÜRELİ DONDURMA: başlangıç + isteğe bağlı bitiş, 12 ayda sınıf başına 4 ders (tek seferde) / okul öğrencisine 8 ders (bölünebilir, parça en az 2), süre bitince kendiliğinden çözülür.
ÖDEME/HAK KURALI. Yalnız yeni pencereden yapılan dondurmalar (`donma` alanlı geçmiş olayı); eski/şu an donuk kayıtlar aynen sürer, mevcut haklar DEĞİŞMEZ.
Canlıya alınırken functions/hesap.js yeniden üretilir. (Fatih 24 Aralık 23:04–23:31; teknik adı: time-boxed freeze / entitlement quota + auto-expiry)"""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)

CEKIRDEK = r"""
// ── SÜRELİ DONDURMA ── kural: 12 ayda sınıf başına standart 4 ders (tek seferde), okul öğrencisi 8 ders (bölünebilir). Tatil/iptal günü haktan düşmez.
// Olay: ogrenciGecmisi 'dondur' + donma:{son (son donuk gün), ders (verilen ders), acik (bitiş seçilmedi), onceki (taşınan dondurma)}; tarih = başlangıç
const DONMA_HAK=4,DONMA_HAK_OGR=8,DONMA_EN_AZ=2;
const donmaEnAz=kalan=>Math.max(1,Math.min(DONMA_EN_AZ,kalan)); // en az 2 ders; hakkı 1 ders kalan o 1 dersi dondurabilir
function donmaGun(t,n){const d=new Date(t+'T00:00:00');d.setDate(d.getDate()+n);return _gunStr(d);}
function donmaDersYuru(si,bas,fn){ // başlangıçtan itibaren geçerli (tatil/iptal olmayan) ders günleri; fn true dönünce durur
  const no=sinifGunNo(si),kapali=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);
  let d=sinifIlkDers(si,bas,no>=0?no:1);
  for(let i=0;i<300;i++){const t=_gunStr(d);if(!kapali.has(t)&&fn(t))return t;d=sinifSonrakiDers(si,d);}
  return null;
}
function donmaDersSay(si,bas,bit){let n=0;if(si&&bas<bit)donmaDersYuru(si,bas,t=>{if(t>=bit)return true;n++;});return n;} // [bas,bit)
function donmaSonu(si,bas,n){let k=0;const donus=donmaDersYuru(si,bas,()=>k++===n);return donmaGun(donus||donmaGun(bas,n*7),-1);} // n ders donunca son donuk gün = dönüş dersinden bir önceki gün
function donmaOlaylari(ogId,siId){return S.ogrenciGecmisi.filter(g=>g.ogrenciId===ogId&&g.sinifId===siId&&g.olay==='dondur'&&g.donma&&g.tarih);}
function donmaBitisi(g){ // ilk donuk OLMAYAN gün: elle çözme / sınıftan ayrılma / süre sonu, hangisi önceyse
  let b=donmaGun(g.donma.son,1);
  S.ogrenciGecmisi.forEach(x=>{if(x.ogrenciId===g.ogrenciId&&x.sinifId===g.sinifId&&(x.olay==='coz'||x.olay==='cikis')&&x.tarih&&(x.olusturma||0)>=(g.olusturma||0)&&x!==g&&x.tarih<b)b=x.tarih;});
  return b<g.tarih?g.tarih:b;
}
// Günü henüz gelmemiş otomatik çözme sayılmaz: tarihi ileri olan bir cihaz erken çözdüyse dondurma sürer (donmaEsitle geri düzeltir)
function donmaErkenCoz(g){return S.ogrenciGecmisi.find(x=>x.otomatik&&x.olay==='coz'&&x.id==='coz_'+g.id&&x.tarih>bugunTarih());}
function donmaKapandiMi(g){return S.ogrenciGecmisi.some(x=>!(x.otomatik&&x.olay==='coz'&&x.tarih>bugunTarih())&&x.ogrenciId===g.ogrenciId&&x.sinifId===g.sinifId&&(x.olay==='coz'||x.olay==='cikis')&&(x.olusturma||0)>=(g.olusturma||0));}
function donmaAktif(ogId,siId){const l=donmaOlaylari(ogId,siId).filter(g=>!donmaKapandiMi(g)).sort((a,b)=>(a.olusturma||0)-(b.olusturma||0));return l.length?l[l.length-1]:null;} // süren ya da planlı
function donmaPlan(ogId,siId){const g=donmaAktif(ogId,siId);return g&&g.tarih>bugunTarih()?g:null;}
function donmaDonemi(og,tarih){ // öğrencinin stüdyoya kayıt tarihinden itibaren 12 aylık dönem [bas,bit)
  const k=og&&og._ct?bugunTarihDe(new Date(og._ct)):tarih.slice(0,4)+'-01-01',p=k.split('-').map(Number),yil=y=>_gunStr(new Date(y,p[1]-1,p[2]));
  let y=+tarih.slice(0,4);if(yil(y)>tarih)y--;if(y<p[0])y=p[0];
  return{bas:yil(y),bit:yil(y+1)};
}
function donmaKullanim(ogId,siId,tarih,ogrenciMi){ // o tarihin 12 aylık döneminde bu sınıfta (taşındığı sınıflar dahil) kullanılan ve kalan dondurma hakkı
  const og=S.ogrenciler.find(o=>o.id===ogId),don=donmaDonemi(og,tarih||bugunTarih()),ids=new Set(donmaOlaylari(ogId,siId).map(g=>g.id));
  S.ogrenciGecmisi.forEach(g=>{if(g.ogrenciId===ogId&&g.sinifId===siId&&g.olay==='giris')(g.donmaDevir||[]).forEach(i=>ids.add(i));});
  let ders=0;
  S.ogrenciGecmisi.forEach(g=>{if(!ids.has(g.id)||!g.donma||g.tarih<don.bas||g.tarih>=don.bit)return;
    const si=sinifBulTum(g.sinifId);ders+=si?donmaDersSay(si,g.tarih,donmaBitisi(g)):(g.donma.ders||0);});
  const ogr=ogrenciMi==null?!!(og&&og.okulOgrencisi):!!ogrenciMi,hak=ogr?DONMA_HAK_OGR:DONMA_HAK;
  let kalan=Math.max(0,hak-ders);if(!ogr&&ders>0)kalan=0; // standart: tek seferde, bölünmez
  return{ogr,hak,ders,kalan,donem:don,ids:[...ids]};
}
function ogrenciDonukAraliklariniHesapla("""

ARALIK_ESKI = """  const olaylar=S.ogrenciGecmisi
    .filter(g=>g.ogrenciId===ogId&&g.sinifId===siId&&(g.olay==='dondur'||g.olay==='coz')&&g.tarih)
    .sort((a,b)=>a.tarih.localeCompare(b.tarih)||(a.olusturma||0)-(b.olusturma||0));
  const araliklar=[];
  let acikBaslangic=null;
  olaylar.forEach(g=>{
    if(g.olay==='dondur'){
      if(acikBaslangic==null)acikBaslangic=g.tarih; // zaten dondurulmuşsa yinelenen olayı yok say
    } else if(g.olay==='coz'){
      if(acikBaslangic!=null){araliklar.push([acikBaslangic,g.tarih]);acikBaslangic=null;}
    }
  });
"""
ARALIK_YENI = """  const olaylar=S.ogrenciGecmisi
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
    } else if(acikBaslangic!=null&&(g.olay==='coz'||sonGun))kapat(g.tarih); // süreli dondurma sınıftan ayrılınca da biter
  });
  if(acikBaslangic!=null&&sonGun)kapat('9999-12-31');
"""

TOGGLE_ESKI_BAS = """async function toggleDondur(){
  const si=S.siniflar.find(s=>s.id===CUR_SINIF);
  const k=si.kayitlar.find(x=>x.id===CUR_KAYIT);
  const yeniDurum=!k.donduruldu;
"""
TOGGLE_YENI = r"""let _DONMA_COZ_ONAY=false;
function donmaCozMetni(ogId,siId){ // süreli dondurmada çözme onayına eklenir
  const g=donmaAktif(ogId,siId);if(!g)return '';
  const si=S.siniflar.find(s=>s.id===siId),n=donmaDersSay(si,g.tarih,bugunTarih()),u=donmaKullanim(ogId,siId,g.tarih),top=u.ders-donmaDersSay(si,g.tarih,donmaBitisi(g))+n;
  const kal=n&&!u.ogr?0:Math.max(0,u.hak-top);
  return '\n'+L3('Donan ders: '+n+'. Çözünce kalan dondurma hakkı: '+kal+' ders.','Frozen lessons: '+n+'. Freeze allowance left after unfreezing: '+kal+'.','Заморожено уроков: '+n+'. Останется права на заморозку: '+kal+' ур.');
}
// Kayıt + geçmiş olayı tek seferde yazılır (99zg'deki atomik yazım); yazılamazsa ekrandaki veri de değişmez
async function donmaKaydet(siId,kayitId,degis,olay,ogAlan){
  const taze=await db.collection('siniflar').doc(siId).get(),ham=taze&&taze.exists&&taze.data().kayitlar,si=S.siniflar.find(s=>s.id===siId);
  const eski=ham||si.kayitlar,k=eski.find(x=>x.id===kayitId);if(!k)throw new Error(L3('Öğrenci bu sınıfta kayıtlı değil.','The student is not in this class.','Ученика нет в этой группе.'));
  const kayitlar=eski.map(x=>x.id!==kayitId?x:degis({...x}));
  const ops=[{col:'siniflar',id:siId,update:{kayitlar}}];if(ogAlan)ops.push({col:'ogrenciler',id:k.ogrenciId,update:ogAlan});
  const {_id,...veri}=olay;ops.push({col:'ogrenciGecmisi',add:veri,id:_id});
  const ids=await db.atomik(ops);
  si.kayitlar=kayitlar;const rs=((typeof S_RAW!=='undefined'&&S_RAW.siniflar)||[]).find(x=>x.id===siId);if(rs)rs.kayitlar=kayitlar;
  if(ogAlan){const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(o)Object.assign(o,ogAlan);}
  const yid=ids[ids.length-1];if(!S.ogrenciGecmisi.some(g=>g.id===yid))S.ogrenciGecmisi.push({...veri,id:yid});
  return k;
}
async function donmaYaz(siId,kayitId,p){ // p:{bas,son,ders,acik,ogr,not,onceki}
  const si=S.siniflar.find(s=>s.id===siId),k=si.kayitlar.find(x=>x.id===kayitId),donuk=p.bas<=bugunTarih();
  await donmaKaydet(siId,kayitId,x=>{if(x.donduruldu||(x.donmaSon&&x.donmaSon>=bugunTarih()))throw new Error(L3('Bu öğrenci zaten dondurulmuş.','This student is already frozen.','Этот ученик уже заморожен.'));return{...x,donduruldu:donuk,donmaBas:p.bas,donmaSon:p.son};},
    ogrenciOlayKaydi(k.ogrenciId,siId,si.ad,'dondur',null,null,{tarih:p.bas,donma:{son:p.son,ders:p.ders,acik:!!p.acik,ogr:!!p.ogr},...(p.not?{ozet:p.not}:{})}),p.ogr==null?null:{okulOgrencisi:!!p.ogr});
}
// Süresi başlayan/dolan dondurmalar: ekran hemen doğru görünür, veritabanına da işlenir (çözüldü bildirimi buradan doğar)
const _DONMA_ISTE=new Set();
function donmaEsitle(){
  const bugun=bugunTarih(),is=[];
  S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;(si.kayitlar||[]).forEach(k=>{
    const g=donmaAktif(k.ogrenciId,si.id);if(!g)return;
    let uzat=null;
    if(g.donma.acik&&g.donma.ders){const s=donmaSonu(si,g.tarih,g.donma.ders);if(s!==g.donma.son){g.donma={...g.donma,son:s};uzat=s;}} // sonradan girilen/silinen tatil: bitiş seçilmemişse hak ders sayısıyla sürer
    const doldu=bugun>g.donma.son,donuk=!doldu&&bugun>=g.tarih;
    if(!!k.donduruldu!==donuk||uzat||doldu){k.donduruldu=donuk;is.push({si,k,g,donuk,doldu,uzat});}
  });});
  if(!is.length||!onayKendiEposta()||!yazabilir('ogrenci')||!S_IMZA.siniflar||!S_IMZA.ogrenciGecmisi||!S_IMZA.tatiller)return;
  is.forEach(x=>{const an=x.g.id+(x.doldu?'c':x.donuk?'d':'p')+(x.uzat||'');if(!x.g.id||_DONMA_ISTE.has(an))return;[..._DONMA_ISTE].forEach(y=>{if(y.startsWith(x.g.id))_DONMA_ISTE.delete(y);});_DONMA_ISTE.add(an);donmaIsle(x).catch(e=>{console.error('Dondurma işlenemedi',e);setTimeout(()=>_DONMA_ISTE.delete(an),60000);});});
}
async function donmaIsle(x){
  if(x.uzat)await db.collection('ogrenciGecmisi').doc(x.g.id).update({donma:x.g.donma});
  if(!x.doldu){
    const t=await db.collection('siniflar').doc(x.si.id).get();if(!t.exists)return;
    await db.collection('siniflar').doc(x.si.id).update({kayitlar:(t.data().kayitlar||[]).map(k=>k.id===x.k.id?{...k,donduruldu:x.donuk,donmaBas:x.g.tarih,donmaSon:x.g.donma.son}:k)});
    const er=donmaErkenCoz(x.g);if(er){await db.collection('ogrenciGecmisi').doc(er.id).delete();S.ogrenciGecmisi=S.ogrenciGecmisi.filter(y=>y.id!==er.id);await paketOdemeleriniYenidenEtiketle(x.k.ogrenciId,x.si.id);_poll('siniflar');_poll('ogrenciGecmisi');renderAllSonra();}
    return;
  }
  const ol=ogrenciOlayKaydi(x.k.ogrenciId,x.si.id,x.si.ad,'coz',null,null,{tarih:donmaGun(x.g.donma.son,1),otomatik:true,kullanici:null});
  await donmaKaydet(x.si.id,x.k.id,k=>{const{donmaBas,donmaSon,...kal}=k;return{...kal,donduruldu:false};},{...ol,_id:'coz_'+x.g.id}); // sabit numara: iki yönetici aynı anda açsa da tek kayıt
  await paketOdemeleriniYenidenEtiketle(x.k.ogrenciId,x.si.id);
  _poll('siniflar');_poll('ogrenciGecmisi');_poll('odemeler');renderAllSonra();try{notifBadgeGuncelle();}catch(e){}
}
async function toggleDondur(){
  const si=S.siniflar.find(s=>s.id===CUR_SINIF);
  const k=si.kayitlar.find(x=>x.id===CUR_KAYIT);
  if(!k.donduruldu){dondurmaAc(CUR_SINIF,CUR_KAYIT);return;}
  const onayli=_DONMA_COZ_ONAY;_DONMA_COZ_ONAY=false;
  if(!onayli&&donmaAktif(k.ogrenciId,CUR_SINIF)){const sId=CUR_SINIF,kId=CUR_KAYIT;
    confirm_(L3('Dondurma çözülsün mü?','Unfreeze?','Разморозить?'),si.ad+donmaCozMetni(k.ogrenciId,CUR_SINIF),()=>{CUR_SINIF=sId;CUR_KAYIT=kId;_DONMA_COZ_ONAY=true;return toggleDondur();});return;}
  setSyncing(true);
  try{
    await donmaKaydet(CUR_SINIF,CUR_KAYIT,x=>{const{donmaBas,donmaSon,...kal}=x;return{...kal,donduruldu:false};},ogrenciOlayKaydi(k.ogrenciId,CUR_SINIF,si.ad,'coz'));
    await paketOdemeleriniYenidenEtiketle(k.ogrenciId,CUR_SINIF); // çözüldü — etiketleri güncel tarihlere göre yenile
    _poll('siniflar');_poll('odemeler');
  }catch(e){
    showToast(L3('İşlem tamamlanamadı: ','Could not complete: ','Не удалось: ')+e.message,'error');
  }
  setSyncing(false);
  openKayitIslem(CUR_SINIF,CUR_KAYIT);
}
// ── Dondurma penceresi ──
let DNM=null;
function donmaTarihUzun(d){return new Date(d+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long',weekday:'long'});}
function donmaDersYaz(n){return LANG==='en'?n+' Lesson'+(n===1?'':'s'):LANG==='ru'?n+' ур.':n+' Ders';}
function donmaKisa(ogId,siId){ // hap metni: donuksa/planlıysa tarihleri
  const g=donmaAktif(ogId,siId);if(!g)return '';
  return (g.tarih>bugunTarih()?L3('Planlı Dondurma','Planned Freeze','План заморозки'):L3('Dondurma','Freeze','Заморозка'))+': '+formatDateUzun(g.tarih)+' – '+formatDateUzun(donmaGun(g.donma.son,1));
}
function donmaHakMetni(ogId,siId){
  const u=donmaKullanim(ogId,siId);
  return L3('Dondurma Hakkı','Freeze Allowance','Право на заморозку')+': '+(u.kalan>0?donmaDersYaz(u.kalan)+(u.ders?' / '+u.hak:''):L3('Kullanıldı','Used','Использовано'));
}
// Dondurma hakkı bitmişse (planlı dondurma iptal edilebilir kalır) düğme kapanır
function donmaHakBittiMi(ogId,siId){return donmaKullanim(ogId,siId).kalan<1&&!donmaPlan(ogId,siId);}
function donmaHakBittiMetni(ogId,siId){return L3('Dondurma hakkı bitti. Yeni hak: ','No freeze allowance left. Renews on: ','Права на заморозку больше нет. Обновится: ')+formatDateTamYil(donmaKullanim(ogId,siId).donem.bit);}
function dondurmaAc(siId,kayitId){
  const si=S.siniflar.find(s=>s.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.id===kayitId);if(!k)return;
  if(!yazabilir('ogrenci')){showToast(YAZMA_RED_MESAJ,'error');return;}
  const og=S.ogrenciler.find(o=>o.id===k.ogrenciId)||{},plan=donmaPlan(k.ogrenciId,siId);
  if(plan){
    confirm_(L3('Planlı dondurma iptal edilsin mi?','Cancel the planned freeze?','Отменить план заморозки?'),(og.ad||'')+' '+(og.soyad||'')+' · '+si.ad+'\n'+donmaKisa(k.ogrenciId,siId),async()=>{
      setSyncing(true);
      try{await donmaKaydet(siId,kayitId,x=>{const{donmaBas,donmaSon,...kal}=x;return{...kal,donduruldu:false};},ogrenciOlayKaydi(k.ogrenciId,siId,si.ad,'coz',null,null,{tarih:plan.tarih,iptal:true}));showToast(L3('Planlı dondurma iptal edildi ✓','Planned freeze cancelled ✓','План заморозки отменён ✓'),'success');}
      catch(e){showToast(L3('İşlem tamamlanamadı: ','Could not complete: ','Не удалось: ')+e.message,'error');}
      setSyncing(false);donmaSonrasi();
    });return;
  }
  DNM={siId,kayitId,ogId:k.ogrenciId};
  document.getElementById('dnm-baslik').textContent=((og.ad||'')+' '+(og.soyad||'')).trim();
  document.getElementById('dnm-alt').textContent=si.ad+' · '+ogDetayHak(k.ogrenciId,siId);
  donmaTurSec(null);if(og.okulOgrencisi)donmaTurSec('ogr'); // Öğrenci olarak dondurulmuş kişi hep Öğrenci'dir; diğerlerinde seçim zorunlu
  document.getElementById('dnm-tur-et').textContent=L3('Üye Türü (Zorunlu)','Member Type (Required)','Тип участника (обязат.)');
  [['std',L3('Standart Üye','Standard Member','Обычный участник'),L3('4 ders, tek seferde','4 lessons, one time','4 урока, один раз')],['ogr',L3('Öğrenci','Student','Учащийся'),L3('8 ders, bölünebilir','8 lessons, can be split','8 уроков, частями')]].forEach(x=>{const e=document.getElementById('dnm-tur-'+x[0]);e.querySelector('b').textContent=x[1];e.querySelector('small').textContent=x[2];});
  document.getElementById('dnm-bas-et').textContent=L3('Başlangıç','Start','Начало');
  document.getElementById('dnm-son-et').textContent=L3('Bitiş (opsiyonel)','End (optional)','Конец (необяз.)');
  document.getElementById('dnm-not-et').textContent=L3('Açıklama (opsiyonel)','Note (optional)','Комментарий (необяз.)');
  document.getElementById('dnm-not').value='';
  const b=document.getElementById('dnm-bas'),s=document.getElementById('dnm-son');b.min=bugunTarih();b.value=bugunTarih();s.value='';
  donmaCiz();openModal('m-dondur');
}
function donmaPlanla(si,k,bas,son,ogr){ // seçimin sonucu; hata varsa yalnız {hata,...}
  const bugun=bugunTarih(),u=donmaKullanim(k.ogrenciId,si.id,bas||bugun,ogr),r={u};
  if(ogr==null)return{...r,secimYok:true,hata:L3('Önce üye türünü seçin: Standart Üye ya da Öğrenci.','First pick the member type: Standard Member or Student.','Сначала выберите тип: обычный участник или учащийся.')};
  if(!bas)return{...r,hata:L3('Başlangıç tarihi seçin.','Pick a start date.','Выберите дату начала.')};
  if(bas<bugun)return{...r,hata:L3('Başlangıç geçmiş bir tarih olamaz.','The start can’t be in the past.','Начало не может быть в прошлом.')};
  if(u.kalan<1)return{...r,hata:L3('Bu dönem için dondurma hakkı kalmadı. Yeni hak: ','No freeze allowance left. Renews on: ','Права на заморозку больше нет. Обновится: ')+formatDateTamYil(u.donem.bit)};
  if(k.tip==='paket'){const h=hesaplaKayit(k.ogrenciId,si.id);if(!h||donmaDersSay(si,bugun,bas)>=(h.hak||0))return{...r,hata:L3('Bu tarihte dersi kalmıyor, dondurulamaz.','No lessons will be left by that date.','К этой дате уроков не останется.')};}
  // Bitiş = yeniden açıldığı gün; o günkü derse girer. En geç: hak dolunca dönülen ders günü; en erken: 2. donan dersin ertesi günü
  r.enGec=donmaGun(donmaSonu(si,bas,u.kalan),1);r.enErken=donmaGun(donmaSonu(si,bas,donmaEnAz(u.kalan)-1),2);
  if(son){
    if(son<r.enErken)return{...r,hata:L3('En az 2 ders dondurulur. En erken bitiş: ','At least 2 lessons. Earliest end: ','Минимум 2 урока. Самый ранний конец: ')+formatDateUzun(r.enErken)};
    if(son>r.enGec)return{...r,hata:L3('En fazla '+u.kalan+' ders dondurulur. En geç bitiş: ','At most '+u.kalan+' lessons. Latest end: ','Максимум уроков: '+u.kalan+'. Самый поздний конец: ')+formatDateUzun(r.enGec)};
  }
  r.son=donmaGun(son||r.enGec,-1);r.acik=!son;r.ders=donmaDersSay(si,bas,donmaGun(r.son,1));
  r.donus=donmaDersYuru(si,donmaGun(r.son,1),()=>true);
  if(k.tip==='paket'){ // yeni bitiş: olay bellekte denenir, hemen geri alınır
    const h0=hesaplaKayit(k.ogrenciId,si.id),g={id:'_dene',ogrenciId:k.ogrenciId,sinifId:si.id,olay:'dondur',tarih:bas,olusturma:Date.now()+1e6,donma:{son:r.son}};
    S.ogrenciGecmisi.push(g);let h1;try{h1=hesaplaKayit(k.ogrenciId,si.id);}finally{S.ogrenciGecmisi.pop();}
    r.once=h0&&h0.bitisTarih;r.sonra=h1&&h1.bitisTarih;
  }
  return r;
}
function donmaTurSec(t){ // 'std' | 'ogr' | null
  const kilit=!!(DNM&&(S.ogrenciler.find(o=>o.id===DNM.ogId)||{}).okulOgrencisi);
  if(kilit&&t==='std'){showToast(L3('Öğrenci olarak kayıtlı. Öğrenci Düzenle’den değişir.','Registered as Student. Change it in Edit Student.','Записан как учащийся. Меняется в карточке.'),'error');return;}
  ['std','ogr'].forEach(x=>{const e=document.getElementById('dnm-tur-'+x);e.classList.toggle('sec',x===t);e.setAttribute('aria-checked',x===t?'true':'false');e.classList.toggle('kapali',kilit&&x==='std');});
  if(DNM)DNM.tur=t;
}
function donmaOku(){const v=id=>document.getElementById(id).value;return{bas:v('dnm-bas'),son:v('dnm-son'),ogr:DNM&&DNM.tur?DNM.tur==='ogr':null,not:v('dnm-not').trim()};}
// Bitiş takviminde yalnızca ders günleri açık: en az sayıdan kalan hakka kadar, her biri yeniden derse girdiği gün
function donmaBitisGunleri(si,bas,kalan){const l=[];for(let n=donmaEnAz(kalan);n<=kalan;n++)l.push(donmaGun(donmaSonu(si,bas,n),1));return l;}
function donmaBitisListesi(si,k){
  const s=document.getElementById('dnm-son'),o=donmaOku(),r=donmaPlanla(si,k,o.bas,'',o.ogr),l=r.hata?[]:donmaBitisGunleri(si,o.bas,r.u.kalan),h=l.join(',');
  if(s.getAttribute('data-gunler')!==h)s.setAttribute('data-gunler',h);
  if(s.value&&!l.includes(s.value))s.value='';
  if(s.disabled!==!l.length)s.disabled=!l.length;
}
function donmaCiz(){
  if(!DNM)return;const si=S.siniflar.find(s=>s.id===DNM.siId),k=si&&si.kayitlar.find(x=>x.id===DNM.kayitId);if(!k)return;
  donmaBitisListesi(si,k);const o=donmaOku(),r=donmaPlanla(si,k,o.bas,o.son,o.ogr);
  const sat=(a,b)=>'<div class="dnm-sat"><span>'+a+'</span><b>'+b+'</b></div>';
  document.getElementById('dnm-ozet').className='dnm-ozet'+(r.hata?' hatali':'');
  document.getElementById('dnm-ozet').innerHTML=(r.secimYok?'':sat(L3('Kalan dondurma hakkı','Freeze allowance left','Осталось права на заморозку'),r.u.kalan>0?donmaDersYaz(r.u.kalan):L3('Yok','None','Нет')))
    +(r.hata?'<div class="dnm-uyari">'+r.hata+'</div>'
      :sat(L3('Dondurulacak','To freeze','Заморозится'),donmaDersYaz(r.ders))+sat(L3('Dönüş dersi','First lesson back','Первый урок после'),donmaTarihUzun(r.donus))
      +(r.sonra?sat(L3('Paket bitişi','Package ends','Конец пакета'),(r.once!==r.sonra?formatDateUzun(r.once)+' → ':'')+formatDateUzun(r.sonra)):'')
      +'<div class="dnm-not">'+(r.acik?L3('Bitiş seçmediniz: hakkı dolunca kendiliğinden çözülür.','No end picked: it unfreezes by itself when the allowance is used.','Конец не выбран: разморозится сама, когда право закончится.'):L3('Bitiş günü kendiliğinden çözülür, o gün ders varsa girer.','It unfreezes by itself on the end date, that day’s lesson counts.','Разморозится сама в день окончания, урок в этот день засчитывается.'))
      +(!r.u.ogr&&r.ders<r.u.kalan?' '+L3('Standart hak tek seferdir: kalan '+(r.u.kalan-r.ders)+' ders sonra kullanılamaz.','The standard allowance is one-time: the other '+(r.u.kalan-r.ders)+' can’t be used later.','Стандартное право разовое: оставшиеся уроки ('+(r.u.kalan-r.ders)+') потом использовать нельзя.'):'')+'</div>');
  const b=document.getElementById('dnm-kaydet');b.disabled=!!r.hata;b.textContent=r.hata?L3('Dondur','Freeze','Заморозить'):L3(r.ders+' Ders Dondur','Freeze '+donmaDersYaz(r.ders),'Заморозить: '+donmaDersYaz(r.ders));
}
async function dondurKaydet(){
  if(!DNM||DNM.mesgul)return;const c=DNM,si=S.siniflar.find(s=>s.id===c.siId),k=si&&si.kayitlar.find(x=>x.id===c.kayitId);if(!k)return;
  const o=donmaOku(),r=donmaPlanla(si,k,o.bas,o.son,o.ogr);if(r.hata){donmaCiz();return;}
  c.mesgul=true;setSyncing(true);
  try{
    await donmaYaz(c.siId,c.kayitId,{bas:o.bas,son:r.son,ders:r.ders,acik:r.acik,ogr:o.ogr,not:o.not});
    closeModal('m-dondur');_poll('siniflar');_poll('ogrenciGecmisi');
    showToast(o.bas>bugunTarih()?L3('Dondurma planlandı ✓','Freeze planned ✓','Заморозка запланирована ✓'):L3('Dondurma uygulandı ✓','Freeze applied ✓','Заморозка применена ✓'),'success');
    donmaSonrasi();
  }catch(e){showToast(L3('Kaydedilemedi: ','Not saved: ','Не сохранено: ')+(e.message||e),'error');}
  setSyncing(false);c.mesgul=false;
}
function donmaSonrasi(){try{renderAll();}catch(e){}try{kayitIslemAcikysaYenile();}catch(e){}try{const m=document.getElementById('m-og-detay');if(m&&m.classList.contains('open'))renderOgDetay();}catch(e){}}
// Öğrenci Düzenle → Üye Türü (yanlış seçim buradan düzeltilir; süren dondurma ve geçmiş dondurmalar değişmez)
let OG_UYE=null; // null: dokunulmadı
const uyeTuruAd=v=>v===true?L3('Öğrenci','Student','Учащийся'):v===false?L3('Standart Üye','Standard Member','Обычный участник'):'—';
function ogUyeCiz(og){ // og: düzenlenen kişi; yeni öğrencide alan gizli
  OG_UYE=null;const a=document.getElementById('og-uye-alan');if(!a)return;a.style.display=og&&!og.asistan?'':'none';
  document.getElementById('og-uye-et').textContent=L3('Üye Türü','Member Type','Тип участника');
  document.getElementById('og-uye-std').textContent=uyeTuruAd(false);document.getElementById('og-uye-ogr').textContent=uyeTuruAd(true);
  ogUyeIsaret(og?og.okulOgrencisi:null);
}
function ogUyeIsaret(v){[['std',false],['ogr',true]].forEach(x=>{const e=document.getElementById('og-uye-'+x[0]);e.classList.toggle('active',v===x[1]);e.setAttribute('aria-checked',v===x[1]?'true':'false');});}
function ogUyeSec(v){OG_UYE=v;ogUyeIsaret(v);}
const donmaCozAd=g=>g.otomatik?L3('Dondurması Otomatik Çözüldü','Unfrozen Automatically','Разморожен автоматически'):L3('Dondurması Manuel Çözüldü','Unfrozen Manually','Разморожен вручную'); // zil
function donmaOlayAlt(g){ // öğrenci geçmişi satırı
  if(g.olay==='uye_turu_degisti'&&g.uyeTuru)return uyeTuruAd(g.uyeTuru.eski)+' → '+uyeTuruAd(g.uyeTuru.yeni);
  if(g.olay==='dondur'&&g.donma)return formatDateTamYil(g.tarih)+' – '+formatDateTamYil(donmaGun(g.donma.son,1))+' · '+donmaDersYaz(g.donma.ders)+(g.donma.ogr?' · '+L3('Öğrenci','Student Status','Учащийся'):'');
  if(g.olay==='coz'&&g.otomatik)return L3('Süresi doldu, kendiliğinden çözüldü','Time was up, unfrozen automatically','Срок истёк, разморожено автоматически');
  if(g.olay==='coz'&&g.iptal)return L3('Planlı dondurma iptal edildi','Planned freeze cancelled','План заморозки отменён');
  return '';
}
"""

HTML = r"""<style id="dondurma-css">
#m-ogrenci-gecmisi #m-ogrenci-gecmisi-title{padding-right:44px!important;box-sizing:border-box}
#m-dondur .dnm-ust{padding:0 44px 10px 0;margin-bottom:10px;border-bottom:1px solid var(--border2)}
#m-dondur .dnm-alt{font-size:12.5px;color:var(--text2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#m-dondur .dnm-tarih{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;margin-bottom:var(--bosluk,4px)}
#m-dondur .dnm-tarih .field,#m-dondur .dnm-not-alan{margin:0;min-width:0}
#m-dondur .dnm-tarih label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
#m-dondur .dnm-tarih input{min-width:0;width:100%;box-sizing:border-box}
#m-dondur .dnm-tarih input:disabled{opacity:.5}
#m-dondur .dnm-tur-alan{margin:0 0 var(--bosluk,4px)}
#m-dondur .dnm-turler{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
#m-dondur .dnm-tur{box-sizing:border-box;min-width:0;min-height:52px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;cursor:pointer;border:1.5px solid color-mix(in srgb,var(--text) 24%,transparent);border-radius:14px;background:var(--surface2)}
#m-dondur .dnm-tur b{font-size:14px;font-weight:600;line-height:1.25;color:var(--text);white-space:nowrap}
#m-dondur .dnm-tur small{font-size:11.5px;line-height:1.3;color:var(--text2);white-space:nowrap}
#m-dondur .dnm-tur.sec{border-color:var(--green);background:color-mix(in srgb,var(--green) 16%,var(--surface2))}
#m-dondur .dnm-tur.sec b{color:var(--green)}
#m-dondur .dnm-tur.kapali{opacity:.4}
#m-dondur .dnm-ozet{--k:var(--cyan);margin:8px 0 var(--bosluk,4px);padding:9px 12px;border:1px solid color-mix(in srgb,var(--k) 38%,transparent);border-left:3px solid var(--k);border-radius:12px;background:color-mix(in srgb,var(--k) 8%,transparent)}
#m-dondur .dnm-ozet.hatali{--k:var(--amber)}
#m-dondur .dnm-sat{display:flex;justify-content:space-between;gap:10px;font-size:13px;line-height:1.35;color:var(--text2);padding:3px 0}
#m-dondur .dnm-sat>span{flex:0 1 auto;min-width:0}
#m-dondur .dnm-sat b{color:var(--text);font-weight:600;text-align:right}
#m-dondur .dnm-not{font-size:12px;line-height:1.45;color:var(--text2);margin-top:5px;padding-top:6px;border-top:1px solid var(--border2)}
#m-dondur .dnm-uyari{font-size:13px;line-height:1.45;color:var(--text);margin-top:4px}
#dnm-kaydet{width:100%;padding:13px;margin-top:var(--bosluk,4px)}
</style>
<div class="overlay" id="m-dondur"><div class="sheet">
  <div class="sheet-handle"></div>
  <button class="sheet-close" onclick="closeModal('m-dondur')">✕</button>
  <div class="dnm-ust"><div class="sheet-title tek-satir-sigdir" id="dnm-baslik" style="margin:0;white-space:nowrap;"></div><div class="dnm-alt" id="dnm-alt"></div></div>
  <div class="field dnm-tur-alan"><label id="dnm-tur-et"></label><div class="dnm-turler" role="radiogroup" aria-labelledby="dnm-tur-et">
    <div class="dnm-tur" id="dnm-tur-std" role="radio" tabindex="0" onclick="donmaTurSec('std');donmaCiz()"><b></b><small></small></div>
    <div class="dnm-tur" id="dnm-tur-ogr" role="radio" tabindex="0" onclick="donmaTurSec('ogr');donmaCiz()"><b></b><small></small></div>
  </div></div>
  <div class="dnm-tarih">
    <div class="field"><label for="dnm-bas" id="dnm-bas-et"></label><input type="date" id="dnm-bas" onchange="donmaCiz()"/></div>
    <div class="field"><label for="dnm-son" id="dnm-son-et"></label><input type="date" id="dnm-son" onchange="donmaCiz()"/></div>
  </div>
  <div class="field dnm-not-alan"><label for="dnm-not" id="dnm-not-et"></label><input type="text" id="dnm-not" maxlength="200" autocomplete="off"/></div>
  <div class="dnm-ozet" id="dnm-ozet"></div>
  <button class="btn btn-cyan" id="dnm-kaydet" onclick="dondurKaydet()"></button>
</div></div>
<div class="overlay" id="m-telafi">"""

def uygula(s):
    # hakkı bitende Dondur düğmesi kapalı + nedeni
    s = _de(s, "    if(k.donduruldu)return true;\n    if(k.tip!=='paket')return true;", "    if(k.donduruldu)return true;\n    if(donmaHakBittiMi(ogId,siId))return false;\n    if(k.tip!=='paket')return true;")
    s = _de(s, "  function uyari(){showToast(", "  function uyari(ogId,siId){\n    var l=siId?[siId]:S.siniflar.filter(function(si){return (si.durum||'aktif')!=='pasif'&&kayitBul(ogId,si.id);}).map(function(si){return si.id;});\n    var b=l.find(function(i){var k=kayitBul(ogId,i),h=k&&k.tip==='paket'?hesaplaKayit(ogId,i):null;return k&&donmaHakBittiMi(ogId,i)&&(k.tip!=='paket'||(h&&(h.hak||0)>=1));});\n    if(b){showToast(donmaHakBittiMetni(ogId,b),'error');return;}\n    showToast(")
    s = _de(s, "!window.dondurulabilirMi(k.ogrenciId,CUR_SINIF)){uyari();return;}", "!window.dondurulabilirMi(k.ogrenciId,CUR_SINIF)){uyari(k.ogrenciId,CUR_SINIF);return;}")
    s = _de(s, "!window.dondurulabilirMi(k.ogrenciId,siId)){uyari();return;}", "!window.dondurulabilirMi(k.ogrenciId,siId)){uyari(k.ogrenciId,siId);return;}", 2)
    s = _de(s, "if(window.ogDondurDurum(ogId)==='kapali'){uyari();return;}", "if(window.ogDondurDurum(ogId)==='kapali'){uyari(ogId);return;}")
    # Öğrenci Düzenle → Üye Türü
    s = _de(s, "data-i18n=\"erkek\">Erkek</div></div></div>\n  <div class=\"field\"><label data-i18n=\"lbl_telefon\">", "data-i18n=\"erkek\">Erkek</div></div></div>\n  <div class=\"field\" id=\"og-uye-alan\" style=\"display:none\"><label id=\"og-uye-et\"></label><div class=\"seg\" role=\"radiogroup\" aria-labelledby=\"og-uye-et\"><div class=\"seg-btn\" id=\"og-uye-std\" role=\"radio\" onclick=\"ogUyeSec(false)\"></div><div class=\"seg-btn\" id=\"og-uye-ogr\" role=\"radio\" onclick=\"ogUyeSec(true)\"></div></div></div>\n  <div class=\"field\"><label data-i18n=\"lbl_telefon\">")
    s = _de(s, "function openOgrenciModal(id){\n  EDIT_OG=id||null;", "function openOgrenciModal(id){\n  EDIT_OG=id||null;ogUyeCiz(id?S.ogrenciler.find(o=>o.id===id):null);")
    s = _de(s, "asistan:document.getElementById('og-asistan').checked};try{", "asistan:document.getElementById('og-asistan').checked,...(EDIT_OG&&OG_UYE!==null?{okulOgrencisi:OG_UYE}:{})};try{")
    s = _de(s, "function ogrenciBilgiDegisiklikleriGunlukle(ogId,eski,yeni){\n", "function ogrenciBilgiDegisiklikleriGunlukle(ogId,eski,yeni){\n  if('okulOgrencisi' in yeni&&yeni.okulOgrencisi!==eski.okulOgrencisi)ogrenciOlayEkle(ogId,null,null,'uye_turu_degisti',null,null,{uyeTuru:{eski:eski.okulOgrencisi??null,yeni:yeni.okulOgrencisi}});\n")
    s = _de(s, "    cinsiyet_degisti:{ikon:'✎',renk:'var(--purple)',metin:t('olay_cinsiyet_degisti')},", "    cinsiyet_degisti:{ikon:'✎',renk:'var(--purple)',metin:t('olay_cinsiyet_degisti')},\n    uye_turu_degisti:{ikon:'✎',renk:'var(--purple)',metin:L3('Üye türü değişti','Member type changed','Тип участника изменён')},")
    s = _de(s, "\nfunction ogrenciDonukAraliklariniHesapla(", CEKIRDEK)
    s = _de(s, ARALIK_ESKI, ARALIK_YENI)
    # dondur/çöz
    i = s.index(TOGGLE_ESKI_BAS); j = s.index("function anaKayitDondur(siId,kayitId){", i)
    s = s[:i] + TOGGLE_YENI + s[j:]
    s = _de(s, "  confirm_(k.donduruldu?'Devam Ettir':'Dondur',(og?og.ad+' '+(og.soyad||''):'')+(k.donduruldu?' için kayıt yeniden başlatılacak.':' için kayıt dondurulacak (ara verilecek).'),async()=>{\n    CUR_SINIF=siId;CUR_KAYIT=kayitId;",
      "  if(!k.donduruldu){dondurmaAc(siId,kayitId);return;}\n  confirm_('Devam Ettir',(og?og.ad+' '+(og.soyad||''):'')+' · '+si.ad+'\\n'+L3('Kayıt yeniden başlatılacak.','The registration will be resumed.','Участие будет возобновлено.')+donmaCozMetni(k.ogrenciId,siId),async()=>{\n    CUR_SINIF=siId;CUR_KAYIT=kayitId;_DONMA_COZ_ONAY=true;")
    a = s.index("  confirm_(k.donduruldu?'Devam Ettir':'Dondur',(og?og.ad+' '+(og.soyad||''):'')+' · '+si.ad+"); b = s.index("CUR_SINIF=siId;CUR_KAYIT=kayitId;", a)
    s = s[:a] + "  if(!k.donduruldu){dondurmaAc(siId,kayitId);return;}\n  confirm_('Devam Ettir',(og?og.ad+' '+(og.soyad||''):'')+' · '+si.ad+'\\n'+ogDetayHak(k.ogrenciId,siId)+'. '+L3('Kayıt yeniden başlatılacak.','The registration will be resumed.','Участие будет возобновлено.')+donmaCozMetni(k.ogrenciId,siId),async function(){\n    CUR_SINIF=siId;CUR_KAYIT=kayitId;_DONMA_COZ_ONAY=true;" + s[b+len("CUR_SINIF=siId;CUR_KAYIT=kayitId;"):]
    # pasife alma uyarısındaki Dondur: aynı pencere (birden çok sınıfta önce sınıf seçilir)
    a = s.index("  var ogId=c.id,sayi=0;\n  setSyncing(true);"); b = s.index("  setSyncing(false);\n}\n", a) + len("  setSyncing(false);\n")
    s = s[:a] + "  ogDetayDondur(c.id);\n" + s[b:]
    s = _de(s, "k.ogrenciId===og.id&&k.donduruldu;});});}\n  var _p=window.ogrenciPasifeAlAkis;", "k.ogrenciId===og.id&&(k.donduruldu||donmaPlan(og.id,si.id));});});}\n  var _p=window.ogrenciPasifeAlAkis;")
    # yoklama: o tarihte donuk muydu
    a = s.index("  const olaylar=S.ogrenciGecmisi\n    .filter(g=>g.sinifId===si.id&&g.ogrenciId===ogrenciId&&(g.olay==='dondur'||g.olay==='coz')&&g.tarih<=tarih)"); b = s.index("  return olaylar[olaylar.length-1].olay==='dondur';", a)
    s = s[:a] + "  if(donmaOlaylari(ogrenciId,si.id).length)return tarihDondurulmusMu(ogrenciDonukAraliklariniHesapla(ogrenciId,si.id),tarih);\n" + s[a:]
    # sınıf taşıma: süren dondurma kalan dersle yeni sınıfta devam eder; kullanılan hak da taşınır
    s = _de(s, "  await ogrenciOlayEkle(ogId,eskiSiId,eski.ad,'cikis',null,null,ek);\n  await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'giris',null,null,ek);",
      "  await ogrenciOlayEkle(ogId,eskiSiId,eski.ad,'cikis',null,null,ek);\n  await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'giris',null,null,_dnmIds.length?{...(ek||{}),donmaDevir:_dnmIds}:ek);")
    s = _de(s, "  const hedefYeni=hedefKayitlar.some(k=>k.ogrenciId===eskiKayit.ogrenciId)", "  const _dnm=donmaAktif(ogId,eskiSiId),_dnmIds=donmaKullanim(ogId,eskiSiId).ids,_dnmBas=_dnm&&(_dnm.tarih>bugunTarih()?_dnm.tarih:bugunTarih()),_dnmN=_dnm?Math.max(0,(_dnm.donma.ders||0)-donmaDersSay(eski,_dnm.tarih,_dnmBas)):0,_dnmSon=_dnmN?donmaSonu(yeni,_dnmBas,_dnmN):'';\n  if(_dnm){const{donmaBas,donmaSon,..._ky}=eskiKayit;eskiKayit={..._ky,donduruldu:!!_dnmN&&_dnmBas<=bugunTarih(),...(_dnmN?{donmaBas:_dnmBas,donmaSon:_dnmSon}:{})};}\n  const hedefYeni=hedefKayitlar.some(k=>k.ogrenciId===eskiKayit.ogrenciId)")
    s = _de(s, "  if(eskiKayit.donduruldu&&!hedefKayitlar.some(k=>k.ogrenciId===eskiKayit.ogrenciId)){\n    await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'dondur',null,null,ek);",
      "  if((eskiKayit.donduruldu||_dnm)&&!hedefKayitlar.some(k=>k.ogrenciId===eskiKayit.ogrenciId)){\n    if(!_dnm)await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'dondur',null,null,ek);\n    else if(_dnmN>0)await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'dondur',null,null,{...(ek||{}),tarih:_dnmBas,donma:{..._dnm.donma,ders:_dnmN,acik:true,son:_dnmSon}});")
    # kayıtlı oturumla açılınca e-posta boş kalıyordu (geçmişte kişi yazmıyor, hata günlüğü ve otomatik çözme çalışmıyordu)
    s = _de(s, "if(d.id_token){AUTH.idToken=d.id_token;", "if(d.id_token){AUTH.idToken=d.id_token;if(!AUTH.email&&typeof yetkiJwtEposta==='function')AUTH.email=yetkiJwtEposta(d.id_token)||null;")
    # her çizimden önce süresi başlayan/dolanlar
    s = _de(s, "  if(!PORTAL_OG_ID)otOtoDusKontrol();\n  renderAnasayfa();renderOgrenciler();renderSiniflar();", "  if(!PORTAL_OG_ID){otOtoDusKontrol();try{donmaEsitle();}catch(e){console.error('Dondurma',e);}}\n  renderAnasayfa();renderOgrenciler();renderSiniflar();")
    # atomik: istenirse sabit numara, yalnızca yoksa yazılır
    s = _de(s, "    const ids=ops.map(o=>o.add?Array.from(", "    const ids=ops.map(o=>o.add&&!o.id?Array.from(")
    s = _de(s, "o.add?{update:{name:kok+o.col+'/'+ids[i],fields:objToFields(o.add)}}\n", "o.add?{update:{name:kok+o.col+'/'+ids[i],fields:objToFields(o.add)},...(o.id?{currentDocument:{exists:false}}:{})}\n")
    # bildirim: yalnız kendiliğinden çözülenler
    s = _de(s, "ogrenci:['ogrenci_eklendi','pasif','aktif','dondur']};", "ogrenci:['ogrenci_eklendi','pasif','aktif','dondur','coz']};")
    s = _de(s, "g=>BILDIRIM_OLAYLAR[tab].includes(g.olay)&&", "g=>BILDIRIM_OLAYLAR[tab].includes(g.olay)&&(g.olay!=='coz'||!g.iptal)&&")
    s = _de(s, "dondur:['🥶',t('olay_dondur'),'var(--amber", "dondur:['🥶',t('olay_dondur'),'var(--amber")
    s = _de(s, "dondur:['🥶','Kayıt donduruldu','var(--cyan)'],", "dondur:['🥶','Kayıt donduruldu','var(--cyan)'],coz:['▶',donmaCozAd(g),'var(--green)'],")
    s = _de(s, "    const b=bilgi[g.olay]||['•',g.olay,'var(--text3)'],yeni=", "    const b=g.olay==='coz'?['▶',donmaCozAd(g),'var(--green)']:bilgi[g.olay]||['•',g.olay,'var(--text3)'],yeni=")
    # uygulama takvimi: data-gunler varsa yalnız o günler seçilir; oklar o ayların dışına çıkmaz, bugün listede yoksa Bugün düğmesi yok
    s = _de(s, "    var min=inp.min||'',max=inp.max||'';\n    var v=", "    var min=inp.min||'',max=inp.max||'',gunler=inp.hasAttribute('data-gunler')?inp.getAttribute('data-gunler').split(',').filter(Boolean):null;\n    if(gunler){min=gunler[0]||'';max=gunler[gunler.length-1]||'';}\n    var v=")
    s = _de(s, "var ref=v?new Date(v+'T00:00:00'):now;", "var ref=v?new Date(v+'T00:00:00'):gunler&&min?new Date(min+'T00:00:00'):now;")
    s = _de(s, "dis=(min&&s<min)||(max&&s>max);\n", "dis=(min&&s<min)||(max&&s>max)||(gunler&&gunler.indexOf(s)<0);\n")
    s = _de(s, """<div class="tema-pk-alt"><button type="button" data-a="bugun">'+(/^en/.test(loc())?'Today':/^ru/.test(loc())?'Сегодня':'Bugün')+'</button>'+(inp.required""", """<div class="tema-pk-alt">'+(gunler&&gunler.indexOf(bugun)<0?'':'<button type="button" data-a="bugun">'+(/^en/.test(loc())?'Today':/^ru/.test(loc())?'Сегодня':'Bugün')+'</button>')+(inp.required""")
    s = _de(s, "      sheet.innerHTML=h;\n    }\n    sheet.addEventListener('click',function(e){\n      var b=e.target.closest('button');if(!b)return;e.preventDefault();e.stopPropagation();\n      var a=b.getAttribute('data-a'),d=b.getAttribute('data-d');", "      sheet.innerHTML=h;\n      if(gunler)sheet.querySelectorAll('.tema-pk-ok').forEach(function(b){var a=b.getAttribute('data-a'),y=yil+(a==='yy-'?-1:a==='yy+'?1:0),m=ay+(a==='ay-'?-1:a==='ay+'?1:0);if(m<0){m=11;y--;}if(m>11){m=0;y++;}var x=y+'-'+p2(m+1);b.disabled=x<min.slice(0,7)||x>max.slice(0,7);b.style.opacity=b.disabled?'.3':'';});\n    }\n    sheet.addEventListener('click',function(e){\n      var b=e.target.closest('button');if(!b)return;e.preventDefault();e.stopPropagation();\n      var a=b.getAttribute('data-a'),d=b.getAttribute('data-d');")
    # öğrenci geçmişi
    s = _de(s, "        ${g.ozet?`<div style=\"font-size:12px;color:var(--text2);margin-top:2px;\">${waHtmlEsc(g.ozet)}</div>`:''}\n        ${Array.isArray(g.detay)", "        ${donmaOlayAlt(g)?`<div style=\"font-size:12px;color:var(--text2);margin-top:2px;\">${donmaOlayAlt(g)}</div>`:''}\n        ${g.ozet?`<div style=\"font-size:12px;color:var(--text2);margin-top:2px;\">${waHtmlEsc(g.ozet)}</div>`:''}\n        ${Array.isArray(g.detay)")
    # görünüm: öğrenci detayı → Sınıflar, kayıt işlemleri, dondurma bilgisi
    s = _de(s, "  var alt='<div class=\"bil-satir bil-sar\" style=\"font-size:11px;margin-top:4px;\">'+hap.map(", "  if(!kapali&&donmaGoster){var _dk=donmaKisa(ogId,siId);if(_dk)hap.push(_dk);hap.push(donmaHakMetni(ogId,siId));}\n  var alt='<div class=\"bil-satir bil-sar\" style=\"font-size:11px;margin-top:4px;\">'+hap.map(")
    s = _de(s, "function kayitOzet(ogId,siId){", "function kayitOzet(ogId,siId,donmaGoster){")
    s = _de(s, "_oz=kayitOzet(og.id,si.id);}catch(e){}if(!_oz)return", "_oz=kayitOzet(og.id,si.id,true);}catch(e){}if(!_oz)return")
    s = _de(s, "+ogDetayHak(ogId,x.si.id)+'</div></div>'\n", "+ogDetayHak(ogId,x.si.id)+(donmaKisa(ogId,x.si.id)?'<br>'+donmaKisa(ogId,x.si.id):'')+'</div></div>'\n")
    a = s.index("      ${donduruldu?'':k.tip==='paket'?`<div style=\"font-size:12px;color:var(--text3);\">${bitisEtiket(gb)}")
    s = s[:a] + "      <div class=\"bil-satir bil-sar\" style=\"font-size:11px;margin:2px 0 4px;\">${donmaKisa(k.ogrenciId,siId)?`<span class=\"bil-hap\">${donmaKisa(k.ogrenciId,siId)}</span>`:''}<span class=\"bil-hap\">${donmaHakMetni(k.ogrenciId,siId)}</span></div>\n" + s[a:]
    # yetki
    s = _de(s, "'toggleOgrenciDurum','toggleDondur',", "'toggleOgrenciDurum','toggleDondur','dondurKaydet',")
    s = _de(s, "const YAZMA_MODAL={'m-ogrenci':'ogrenci',", "const YAZMA_MODAL={'m-dondur':'ogrenci','m-ogrenci':'ogrenci',")
    return _de(s, '<div class="overlay" id="m-telafi">', HTML)
