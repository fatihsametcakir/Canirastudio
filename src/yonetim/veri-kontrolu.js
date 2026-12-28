import { S } from '../cekirdek/durum.js';
import { belirliAnda, simdikiZaman } from '../cekirdek/saat.js';
import { bugunTarih, formatDate, formatDateTamYil } from '../cekirdek/tarih.js';
import { _poll, db } from '../cekirdek/veritabani.js';
import { L3, t } from '../dil/ceviri.js';
import { txCevir } from '../dil/otomatik-ceviri.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { dersHareketleri } from '../hesap/ders-hareketleri.js';
import { bugunTarihDe, dersSiniri } from '../hesap/ders-saati.js';
import { ogrenciDonukAraliklariniHesapla, tarihDondurulmusMu } from '../hesap/dondurma-kurallari.js';
import { egTutarFarklari } from '../hesap/egitmen-odemesi.js';
import { manuelKisa } from '../hesap/hediye-etiketi.js';
import { hesaplaOdemeDersTarihleri } from '../hesap/odeme-ders-tarihleri.js';
import { ogDonemNo } from '../hesap/ogrenci-donemleri.js';
import {
  PASIF_ARTI_KURAL_TARIHI, ogrenciPasifAraliklari, pasifArtiManuel, pasifBaslangicTahmin, pasifUzunMu,
} from '../hesap/pasif-kurallari.js';
import { sinifGunNo, sinifSonrakiDers } from '../hesap/sinif-gunleri.js';
import { ogAsistanMi } from '../ogrenci/ogrenci-bilgi.js';
import { ogrenciOlayEkle } from '../ogrenci/ogrenci-gecmisi.js';
import { showToast } from '../ortak/bildirim-kutusu.js';
import { hakGoster } from '../ortak/hak-metni.js';
import { bitisKisa } from '../ortak/kalan-ders-metni.js';
import { confirm_ } from '../ortak/pencere.js';
import { waHtmlEsc } from '../ortak/whatsapp.js';
import { dpAktifPaket } from '../ozel-ders/ders-planlama.js';
import { ozelSaatDuzelt } from '../ozel-ders/saat-islemleri.js';
import { seansKisi } from '../ozel-ders/seans-kisi.js';
import { egFarkMetin } from '../rapor/egitmen-odemeleri.js';
import { renderAll, setSyncing } from '../uygulama/veri-akisi.js';
import { YAZMA_RED_MESAJ, yazabilir } from './yetkiler.js';

// Günü geçtiği halde yeni ödemeyle geri gelen manuel dersler (yalnızca RAPOR; hak hesabını değiştirmez).
// İki ücretli paket arasında kalan geçmiş ders günleri manuel derslerin kullanıldığı günlerdir; hesap ise manuelleri hep son paketin arkasına koyar.
function manuelGeriGelen(ogId,si,k){
  if(k.tip!=='paket'||!(k.manuelHak>0||(k.manuelGecmis||[]).length))return null;
  const dg=hesaplaOdemeDersTarihleri(ogId,si.id).filter(x=>x.tarihler&&x.tarihler.length);
  if(dg.length<2)return null;
  const bugun=dersSiniri(si),pasifAr=ogrenciPasifAraliklari(ogId,si.id)||[],donuk=ogrenciDonukAraliklariniHesapla(ogId,si.id);
  const tatil=new Set([...(S.tatiller||[]).map(t=>t.tarih),...(si.iptalTarihleri||[])]);
  let kes='';pasifAr.forEach(a=>{if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]>kes)kes=a[1];});
  // Pasif olduğu günlerde manuel kullanılmış sayılmaz. ogrenciPasifAraliklari yalnız 10 Aralık ve sonrasını verir; burada ESKİ pasif aralıkları da gerekir (Akın, 24 Aralık)
  const tumPasif=pasifAr.map(a=>[a[0],a[1]]);{let bas=null;(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===ogId&&(e.olay==='pasif'||e.olay==='aktif')&&e.tarih).sort((x,y)=>x.tarih.localeCompare(y.tarih)||(x.olusturma||0)-(y.olusturma||0)).forEach(e=>{if(e.olay==='pasif'){if(bas==null)bas=e.tarih;}else if(bas!=null){tumPasif.push([bas,e.tarih]);bas=null;}});}
  const kalanM=Math.max(0,kes?pasifArtiManuel(k,kes):(k.manuelHak||0));
  // Giriş kayıtları: öğrenci geçmişi ya da kayıttaki manuelGecmis (hangisi daha doluysa)
  const gun=z=>z?bugunTarihDe(new Date(z)):'';
  const a1=(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===ogId&&e.sinifId===si.id&&e.olay==='hak_degisti'&&/ders hakkı \(manuel\)/.test(e.ozet||'')).map(e=>({adet:parseInt(e.ozet,10)||0,tarih:e.tarih||gun(e.olusturma),zaman:e.olusturma||0,kim:e.kullanici||''}));
  const a2=(k.manuelGecmis||[]).map(e=>({adet:e.adet||0,tarih:e.tarih||gun(e.zaman),zaman:e.zaman||0,kim:e.ekleyen||''}));
  const giris=(a1.length>=a2.length?a1:a2).sort((x,y)=>(x.zaman||0)-(y.zaman||0));
  // Boşluğu kapatan ödemeden SONRA elle düşülenler düzeltme sayılır: fazla dersten mahsup edilir
  let kapanis='';for(let i=1;i<dg.length;i++){const a=dg[i-1].tarihler,b=dg[i].tarihler[0],od=dg[i].od;if(!od.manuelKural&&bugunTarihDe(sinifSonrakiDers(si,new Date(a[a.length-1]+'T00:00:00')))<b){kapanis=od.tarih||'';break;}}
  let duzeltme=0,yeniDuzeltme=0,birim=[];
  // 23 Aralık ve sonrasındaki +/− girişleri TOPLAMIYLA sayılır: önce +3 sonra −8 ile önce −8 sonra +3 aynıdır (Adem Bey, 24 Aralık)
  const yB=kapanis>'2026-12-23'?kapanis:'2026-12-23',yeniG=kapanis?giris.filter(e=>e.tarih>=yB):[],yNet=yeniG.reduce((t,e)=>t+e.adet,0);
  // ödemeden sonra, 23 Aralık'tan önce: aynı GÜN eklenip geri alınan ders de toplamıyla sayılır
  const gunluk={},once=[];giris.filter(e=>!yeniG.includes(e)).forEach(e=>{if(!kapanis||e.tarih<kapanis){once.push(e);return;}if(!gunluk[e.tarih])once.push(gunluk[e.tarih]={adet:0,tarih:e.tarih});gunluk[e.tarih].adet+=e.adet;});
  once.concat(yNet?[{adet:yNet,tarih:yeniG[yeniG.length-1].tarih}]:[]).forEach(e=>{if(e.adet<0&&kapanis&&e.tarih>=kapanis){duzeltme-=e.adet;if(e.tarih>='2026-12-23')yeniDuzeltme-=e.adet;return;}for(let i=0;i<e.adet;i++)birim.push(e.tarih||'');for(let i=0;i>e.adet;i--)birim.pop();});
  const eff=kalanM+duzeltme;if(!(eff>0))return null;
  const kayitsiz=Math.max(0,eff-birim.length);
  if(kes)birim=birim.filter(d=>d>=kes);
  while(birim.length>eff)birim.shift();
  while(birim.length<eff)birim.unshift('');
  const gunler=[];let belirsiz=0; // belirsiz: veriliş tarihi kayıtlı olmayan manuelle eşleşen gün
  for(let i=1;i<dg.length&&birim.length;i++){
    const o=dg[i-1].od;if((o.odTip==='tekders'&&!o.hediye)||dg[i].od.manuelKural)continue; // geldikçe ödeyen: aradaki günler kullanım sayılmaz
    const son=dg[i-1].tarihler[dg[i-1].tarihler.length-1],ilk=dg[i].tarihler[0];
    let t=sinifSonrakiDers(si,new Date(son+'T00:00:00')),g=0;
    while(g++<400&&birim.length){const d=bugunTarihDe(t);if(d>=ilk||d>=bugun)break;
      if(d>=kes&&!tatil.has(d)&&!tarihDondurulmusMu(donuk,d)&&!tarihDondurulmusMu(tumPasif,d)){const j=birim.findIndex(b=>b<=d);if(j>-1){if(!birim[j])belirsiz++;birim.splice(j,1);gunler.push(d);}}
      t=sinifSonrakiDers(si,t);}
  }
  if(!gunler.length&&!yeniDuzeltme)return null;
  const h=hesaplaKayit(ogId,si.id),asil=k.manuelHak;let y;
  let fazla=gunler.length-duzeltme;
  // Haksız düşülen, sonradan 1–3 hediye ders olarak geri verildiyse eksik sayılmaz (Akın, 24 Aralık)
  if(fazla<0)fazla=Math.min(0,fazla+dg.filter(x=>x.od.hediye&&(x.od.dersSayisiOzel||4)<4&&((x.od.tarih||'')>='2026-12-23'||gun(x.od.olusturma)>='2026-12-23')).reduce((t,x)=>t+x.tarihler.length,0));
  if(!fazla||(fazla<0&&!yeniDuzeltme))return null;
  try{k.manuelHak=Math.max(0,kalanM-fazla);y=hesaplaKayit(ogId,si.id);}finally{k.manuelHak=asil;}
  const net=x=>x.hak>0?x.hak:-(x.borc||0);
  if(net(h)<=0&&net(y)<=-4)return null; // kullanılabilir dersi yok ve −4 gerçek öğrencide olmaz (Fatih'in kuralı): listelenmez (Volkan, 24 Aralık)
  return{h,y,simdi:net(h),olmasi:net(y),gunler,giris,kayitsiz,duzeltme,belirsiz};
}
function manuelGeriMetin(x){
  const yaz=(h,n)=>{const m=h.manuel>0?h.manuel:0,p=Math.max(0,(h.hak||0)-m);const d=(p&&m)||m?' ('+p+' '+L3('paket','package','пакет')+' + '+m+' '+L3('manuel','manual','вручную')+')':'';return String(n).replace('-','−')+d;};
  const g={};x.giris.forEach(e=>{const a=(e.tarih||'')+'|'+e.kim;g[a]=(g[a]||0)+e.adet;});
  const gl=Object.keys(g).filter(a=>g[a]).map(a=>{const i=a.indexOf('|'),t=a.slice(0,i),kim=a.slice(i+1);return (g[a]>0?'+':'−')+Math.abs(g[a])+' · '+(t?formatDateTamYil(t):L3('tarih yok','no date','без даты'))+' · '+(kim||L3('giren kayıtlı değil','user not recorded','автор не записан'));});
  if(x.kayitsiz)gl.push(x.kayitsiz+' '+L3('manuel dersin giriş kaydı yok','manual lessons have no entry record','ручных уроков без записи о вводе'));
  return L3('Şu an: ','Now: ','Сейчас: ')+yaz(x.h,x.simdi)+'\n'+L3('Olması gereken: ','Should be: ','Должно быть: ')+yaz(x.y,x.olmasi)+'\n'
    +(x.simdi<x.olmasi?L3('ELLE FAZLA DÜŞÜLMÜŞ, eksik: ','REMOVED TOO MANY by hand, missing: ','СНЯТО ЛИШНЕЕ вручную, не хватает: ')+(x.olmasi-x.simdi):L3('Fazla görünen: ','Shown in excess: ','Лишние: ')+(x.simdi-x.olmasi))+'\n'
    +(x.duzeltme?L3('Elle düşülen: ','Removed by hand: ','Снято вручную: ')+x.duzeltme+'\n':'')
    +(x.belirsiz?L3('KESİN DEĞİL: '+x.belirsiz+' manuel dersin veriliş tarihi kayıtlı değil, düşmeden önce öğrencinin geçmişine bakın','NOT CERTAIN: '+x.belirsiz+' manual lessons have no entry date, check the student history before removing','НЕ ТОЧНО: у '+x.belirsiz+' ручных уроков нет даты ввода, проверьте историю ученика перед снятием')+'\n':'')
    +L3('Günü geçen manuel dersler: ','Manual lessons already passed: ','Прошедшие ручные уроки: ')+(x.gunler.length?x.gunler.map(formatDateTamYil).join(', '):L3('yok','none','нет'))+'\n'
    +L3('Manuel girişler: ','Manual entries: ','Ввод вручную: ')+gl.join(' ; ');
}
// 4 haftadan uzun pasif kalıp dönen öğrencide 2. ve sonraki ödeme/hediye öncekinin üstüne binmişse kaybolan dersler (yalnızca RAPOR)
export function donenEksikDersler(ogId,siId){ // {simdi,olmasi} ya da null: binen ödemeler geçici olarak öncekine eklenip hak yeniden hesaplanır
  const uz=(ogrenciPasifAraliklari(ogId)||[]).filter(a=>pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]<=bugunTarih());if(!uz.length)return null;
  const don=uz.map(a=>a[1]).sort().pop(),grup=[];let bindi=false,son='';
  hesaplaOdemeDersTarihleri(ogId,siId).filter(x=>x.tarihler.length&&(x.od.tarih||'')>=don).forEach(x=>{const n=x.tarihler.length,g=grup[grup.length-1];
    if(g&&x.tarihler[0]<=son){g.n+=n;g.sil.push(x.od.id);bindi=true;}else grup.push({id:x.od.id,n,sil:[]});
    if(x.tarihler[n-1]>son)son=x.tarihler[n-1];});
  if(!bindi)return null;
  const eski=S.odemeler,net=h=>h?(h.hak>0?h.hak:-(h.borc||0)):0,simdi=net(hesaplaKayit(ogId,siId));let olmasi;
  try{const sil=new Set(grup.flatMap(g=>g.sil));S.odemeler=eski.filter(o=>!sil.has(o.id)).map(o=>{const g=grup.find(x=>x.id===o.id&&x.sil.length);return g?{...o,dersSayisiOzel:g.n,iade:null}:o;});olmasi=net(hesaplaKayit(ogId,siId));}finally{S.odemeler=eski;}
  return olmasi>simdi?{simdi,olmasi}:null;
}
// ── VERİ KONTROLÜ: şüpheli/tekrarlı kayıtları listeler (hiçbir şeyi değiştirmez) ──
export function veriKontrolHesapla(){
  const ogAd=id=>{const o=S.ogrenciler.find(x=>x.id===id);return o?((o.ad||'')+' '+(o.soyad||'')).trim():'(silinmiş öğrenci)';};
  const r={hareketFark:[],donenEksik:[],manuelListe:[],manuelGeri:[],manuelHak:[],ozelDusmeyen:[],ozelDusumEksik:[],tekrarKayit:[],tekrarDonem:[],hakSifir:[],cakisma:[],zincirFark:[],kayitsizOdeme:[],odemesizKayit:[],pasifHak:[],pasifArti:[],ilkOdemeGun:[],tasinmisDonuk:[],ayniAd:[],yetim:[],egTutar:[]};
  const simdiMs=Date.now();
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o)return;
      if(k.tip==='paket'&&!ogAsistanMi(o)){
        const pas=(o.durum||'aktif')!=='aktif'?' · '+L3('Pasif','Inactive','Неактивен'):k.donduruldu?' · '+L3('Donduruldu','Frozen','Заморожен'):'';
        const h=hesaplaKayit(k.ogrenciId,si.id),su=h&&h.hak>0?L3('Şu an: ','Now: ','Сейчас: ')+h.hak+' '+t('ders')+(manuelKisa(h,true)?' '+manuelKisa(h,true):'')+' · '+bitisKisa(h.bitisTarih):L3('Şu an: ','Now: ','Сейчас: ')+(h?hakGoster(h,h.hak||0):0);
        if(h&&h.manuel>0)r.manuelListe.push({ad:ogAd(k.ogrenciId),sinif:si.ad+pas,not:su,...(pas?{}:{islem:"manuelHediyeyeCevir('"+si.id+"','"+k.ogrenciId+"')",islemEtiket:L3('Hediyeye Çevir','Convert To Gift','Сделать подарком')})});
        const c=donenEksikDersler(k.ogrenciId,si.id);
        if(c)r.donenEksik.push({ad:ogAd(k.ogrenciId),sinif:si.ad+pas,not:su+'\n'+L3('Olması gereken: ','Should be: ','Должно быть: ')+c.olmasi+' '+t('ders')+' · '+L3('Eksik: ','Missing: ','Не хватает: ')+(c.olmasi-c.simdi)});
      }
      try{const dh=dersHareketleri(k.ogrenciId,si.id);if(dh&&dh.fark)r.hareketFark.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:L3('Ekrandaki hak: ','Shown balance: ','На экране: ')+dh.bakiye+' · '+L3('Hareketlerin toplamı: ','Sum of activity: ','Сумма операций: ')+(dh.bakiye-dh.fark)});}catch(_){}
      let x=null;try{x=manuelGeriGelen(k.ogrenciId,si,k);}catch(_){}
      if(!x||x.simdi===x.olmasi)return;
      r.manuelGeri.push({fark:x.simdi-x.olmasi,ad:ogAd(k.ogrenciId),sinif:si.ad+((o.durum||'aktif')!=='aktif'?' · '+L3('Pasif','Inactive','Неактивен'):''),not:manuelGeriMetin(x)});
    });
  });
  r.manuelGeri.sort((a,b)=>(a.fark<0)-(b.fark<0)?(b.fark<0)-(a.fark<0):b.fark-a.fark||a.ad.localeCompare(b.ad,'tr'));
  // Grup dersi manuel (+) haklar: her kayıt için manuel hakkın durumu
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      if(!(k.manuelHak>0))return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o||(o.durum||'aktif')!=='aktif')return;
      const h=hesaplaKayit(k.ogrenciId,si.id)||{hak:0,manuel:0};
      const odSay=S.odemeler.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id).length;
      const kalanManuel=h.manuel>0?h.manuel:0,odenenKalan=Math.max(0,(h.hak||0)-kalanManuel);
      let durum;
      if(k.tip!=='paket')durum='⚠ paket tipi değil: manuel hak hesaba katılmıyor';
      else if(!odSay)durum='⚠ hiç ödeme yok: manuel hak hesaba katılmıyor (0 ders görünür)';
      else if(k.donduruldu)durum='kayıt dondurulmuş, haklar işlemiyor';
      else if(kalanManuel===0)durum='manuel haklar tükenmiş (ders günleri geçti)';
      else if(kalanManuel===k.manuelHak&&odenenKalan>0)durum='manuel haklar ödenmiş paketin SONUNA ekleniyor; önce ödenmiş '+odenenKalan+' ders bitecek, sonra manuel haklar tükenmeye başlar';
      else durum='normal: tarih geçtikçe tükeniyor';
      if(durum.charAt(0)!=='⚠')return; // yalnızca sorunlu olanlar: manuel hak hesaba katılmıyor
      r.manuelHak.push({ad:((o.ad||'')+' '+(o.soyad||'')).trim(),sinif:si.ad,not:'manuel '+k.manuelHak+' → kalan manuel '+kalanManuel+' · toplam kalan '+(h.hak||0)+' · ödeme '+odSay+' adet · '+durum});
    });
  });
  S.ozelSeanslar.forEach(x=>{
    const kisi=seansKisi(x.ogrenciId);const ad=kisi?((kisi.ad||'')+' '+(kisi.soyad||'')).trim():'(silinmiş öğrenci)';
    if(kisi&&ogAsistanMi(kisi))return;
    const tarihTxt=x.tarih?formatDate(x.tarih)+(x.saat?' '+x.saat:''):'tarihsiz';
    if(!x.dusuldu){
      if(!x.tarih){r.ozelDusmeyen.push({ad,sinif:tarihTxt,not:'tarihi yok, hiç düşülemez'});return;}
      if(!x.saat){if(x.tarih<bugunTarih())r.ozelDusmeyen.push({ad,sinif:tarihTxt,not:'saati girilmemiş, geçmiş ders otomatik düşmez'});return;}
      const dt=new Date(x.tarih+'T'+ozelSaatDuzelt(x.saat)+':00');
      if(isNaN(dt.getTime())){r.ozelDusmeyen.push({ad,sinif:tarihTxt,not:'tarih/saat okunamıyor ('+x.saat+')'});return;}
      if(dt.getTime()>simdiMs)return;
      let neden='saati geçmiş, otomatik düşme çalışmamış';
      if(x.paketId&&!S.ozelPaketler.some(pk=>pk.id===x.paketId))neden='bağlı paket bulunamıyor (silinmiş olabilir)';
      else if(!x.paketId&&!dpAktifPaket(x.ogrenciId))neden='öğrencinin kalan saati olan özel paketi yok';
      else if(x.paketId&&!dpAktifPaket(x.ogrenciId))neden='öğrencinin hiçbir paketinde kalan saat yok';
      r.ozelDusmeyen.push({ad,sinif:tarihTxt,not:neden+' · '+(x.sure||1)+' saat'});
    }else{
      const dus=Array.isArray(x.dusumler)?x.dusumler.reduce((t,d)=>t+(Number(d.saat)||0),0):null;
      if(x.fazla>0)r.ozelDusumEksik.push({ad,sinif:tarihTxt,not:'düşüldü işaretli ama '+x.fazla+' saat hiçbir paketten düşülmemiş'});
      else if(dus!==null&&dus<(Number(x.sure)||1)-0.01)r.ozelDusumEksik.push({ad,sinif:tarihTxt,not:'ders '+(x.sure||1)+' saat, pakete yalnızca '+dus+' saat işlenmiş'});
    }
  });
  // Başka sınıftan taşınmış mı? (geçmişte başka sınıftan 'çıkış' var ve bu sınıfa 'giriş' aynı günde / giriş kaydı yok)
  const _tasinmisMi=(ogId,siId)=>{
    const g=(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===ogId);
    const cik=g.filter(e=>e.olay==='cikis'&&e.sinifId&&e.sinifId!==siId);
    if(!cik.length)return false;
    const gir=g.filter(e=>e.olay==='giris'&&e.sinifId===siId);
    return !gir.length||gir.some(e=>cik.some(c=>c.tarih===e.tarih));
  };
  S.siniflar.forEach(si=>{
    const kay=si.kayitlar||[];
    const sayim={};kay.forEach(k=>{sayim[k.ogrenciId]=(sayim[k.ogrenciId]||0)+1;});
    Object.keys(sayim).filter(id=>sayim[id]>1).forEach(id=>{const kl=kay.filter(k=>k.ogrenciId===id);r.tekrarKayit.push({ad:ogAd(id),sinif:si.ad,not:sayim[id]+' kez kayıtlı · '+kl.map(k=>(k.tip==='paket'?'paket':'tek')+(k.manuelHak?' manuel '+k.manuelHak:'')+(k.donduruldu?' dondurulmuş':'')).join(' | '),islem:"tekrarKayitBirlestir('"+si.id+"','"+id+"')"});});
    
    if((si.durum||'aktif')==='pasif')return;
    kay.filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);
      if(!o||(o.durum||'aktif')!=='aktif'||ogAsistanMi(o))return;
      if(k.tip==='paket'&&!S.odemeler.some(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id)&&!_tasinmisMi(k.ogrenciId,si.id))r.odemesizKayit.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:'paket kaydı var, hiç ödeme yok'});
    });
  });
  // Pasif öğrenciler: pasife alındığı andaki ders hakkı (+) ya da gecikme (−). Aktife alınınca bu değerden devam eder. Yalnızca gösterir.
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);
      if(!o||(o.durum||'aktif')!=='pasif'||ogAsistanMi(o)||k.tip!=='paket')return;
      const ev=[...(S.ogrenciGecmisi||[])].reverse().find(e=>e.ogrenciId===o.id&&e.olay==='pasif'&&e.tarih);
      const pt=(ev&&ev.tarih)||(o.pasifTarih?bugunTarihDe(new Date(o.pasifTarih)):'');
      // Geçici: öğrenci "yarın aktife alınmış" gibi hesaplanır (pasif aralığı donar, borç sayılır); hesap bitince geçici olaylar ve durum geri alınır
      let h=null;const eski=o.durum;const _gec=[];
      try{
        const y=simdikiZaman();y.setHours(0,0,0,0);y.setDate(y.getDate()+1);const ys=bugunTarihDe(y);
        if(!ev&&pt)_gec.push({id:'_gec1',ogrenciId:o.id,olay:'pasif',tarih:pt});
        if(!ev&&!pt){const _t=pasifBaslangicTahmin(o);if(_t)_gec.push({id:'_gec1',ogrenciId:o.id,olay:'pasif',tarih:_t});}
        _gec.push({id:'_gec2',ogrenciId:o.id,olay:'aktif',tarih:ys,olusturma:Date.now()});
        S.ogrenciGecmisi=(S.ogrenciGecmisi||[]).concat(_gec);o.durum='aktif';
        h=hesaplaKayit(k.ogrenciId,si.id);
      }catch(e){}finally{o.durum=eski;S.ogrenciGecmisi=(S.ogrenciGecmisi||[]).filter(g=>!_gec.includes(g));}
      if(!h)return;
      const hak=h.hak||0,borc=h.borc||0;
      if(!(hak>0)&&!(borc>0))return;
      if(hak>0)r.pasifArti.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:L3('+'+hak+' ders hakkı var','+'+hak+' lessons left','+'+hak+' занятий осталось')+(pt?' · '+L3('pasife alındı: ','deactivated: ','отключён: ')+String(pt).slice(0,10):'')}); // tarih sınırı yok: pasifken ödenmiş dersi kalan herkes
      // Yalnızca 3 aydan fazla süre önce pasife alınanlar listelenir (pasife alınma tarihi bilinmiyorsa da listelenir)
      if(pt){const _s=simdikiZaman();_s.setHours(0,0,0,0);_s.setMonth(_s.getMonth()-3);if(String(pt).slice(0,10)>=bugunTarihDe(_s))return;}
      r.pasifHak.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:(hak>0?L3('+'+hak+' ders hakkı var','+'+hak+' lessons left','+'+hak+' занятий осталось'):L3('−'+borc+' (ödeme bekliyordu)','−'+borc+' (payment was due)','−'+borc+' (оплата была просрочена)'))+(pt?' · '+L3('pasife alındı: ','deactivated: ','отключён: ')+String(pt).slice(0,10):'')});
    });
  });
  // Eski kural (3 Aralık 2026 öncesi girilip düzenlenmemiş ödemeler, zincirDevam bayrağı yok) ile geç ödemede paket önceki paketin bitişinden
  // başlayan YENİ kuralın hak sonucu farklıysa gösterir. Yalnızca gösterir; hiçbir kayda dokunmaz.
  const _zincirMap={};
  {const _orijOd=S.odemeler;
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      if(k.tip!=='paket')return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o||(o.durum||'aktif')!=='aktif'||ogAsistanMi(o))return;
      const eski=_orijOd.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id&&x.tarih&&!x.zincirDevam&&!(x.odTip==='tekders'&&!x.hediye));
      if(!eski.length||_orijOd.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id&&x.tarih).length<2)return;
      let a=null,b=null;
      try{a=hesaplaKayit(k.ogrenciId,si.id);
        S.odemeler=_orijOd.map(x=>(x.ogrenciId===k.ogrenciId&&x.sinifId===si.id&&!x.zincirDevam)?{...x,zincirDevam:true}:x);
        b=hesaplaKayit(k.ogrenciId,si.id);}catch(_){}finally{S.odemeler=_orijOd;}
      if(!a||!b)return;
      const gA=(a.hak>0?a.hak:-(a.borc||0)),gB=(b.hak>0?b.hak:-(b.borc||0)); // hak yoksa gecikme (−N) olarak kıyasla
      if(gA===gB)return;
      const fark=gB-gA,goster=v=>v>=0?String(v):'−'+Math.abs(v);
      _zincirMap[k.ogrenciId+'|'+si.id]={gA,gB};
      r.zincirFark.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:'şu an '+goster(gA)+' ders görünüyor, yeni kurala göre '+goster(gB)+' olmalı → hak '+(fark>0?'EKSİK görünüyor (+'+fark+')':'FAZLA görünüyor ('+fark+')')+' · eski kuralla hesaplanan ödeme: '+eski.length+(k.donduruldu?' · dondurulmuş':'')});
    });
  });}
  // İlk (en eski) paket ödemesinin haftanın günü sınıf gününden farklı olanlar
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    const gn=sinifGunNo(si);if(gn<0)return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);
      if(!o||(o.durum||'aktif')!=='aktif'||ogAsistanMi(o))return;
      const ods=S.odemeler.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id&&x.odTip!=='tekders'&&x.tarih).sort((x,y)=>x.tarih.localeCompare(y.tarih));
      if(!ods.length)return;
      const d=new Date(ods[0].tarih+'T00:00:00');if(isNaN(d.getTime())||d.getDay()===gn)return;
      const gunAd=dt=>dt.toLocaleDateString('tr-TR',{weekday:'long'});
      // Haftayı Pazartesi'den başlatıp ödeme gününü sınıf gününe göre "önce/sonra" ayır
      const _odG=(d.getDay()+6)%7,_snG=(gn+6)%7;
      let _hak=null;try{const _h=hesaplaKayit(k.ogrenciId,si.id);_hak=_h?_h.hak:null;}catch(e){}
      const _devam=_hak==null||_hak>0; // paketi henüz bitmemiş mi
      let _ek='';
      // Bu liste İLK ödemeleri kapsar (öncesinde paket yok). Ödemeden önceki son ders günü paketten düşülmez; öğrenci o derse girdiyse hak FAZLA görünür.
      const _pg=new Date(d);do{_pg.setDate(_pg.getDate()-1);}while(_pg.getDay()!==gn);
      const _pgS=_pg.getFullYear()+'-'+String(_pg.getMonth()+1).padStart(2,'0')+'-'+String(_pg.getDate()).padStart(2,'0');
      const _yon=_odG<_snG?L3('Ödeme ders gününden ÖNCE','Payment is BEFORE the lesson day','Платёж ДО дня занятий'):L3('Ödeme ders gününden SONRA','Payment is AFTER the lesson day','Платёж ПОСЛЕ дня занятий');
      const _tatil=(S.tatiller||[]).some(x=>x.tarih===_pgS)||(si.iptalTarihleri||[]).includes(_pgS);
      if(!_devam)_ek=' · '+_yon+L3('; paketi bitmiş, etkisi kalmamış.','; the package has ended and no effect remains.','; пакет завершён, влияния не осталось.');
      else if(si.acilisTarihi&&_pgS<si.acilisTarihi)_ek=' · '+_yon+L3('; önceki ders günü ('+formatDate(_pgS)+') sınıf açılmadan önce, fark yok.','; the previous lesson day ('+formatDate(_pgS)+') is before the class opened, no difference.','; предыдущий день занятий ('+formatDate(_pgS)+') был до открытия класса, разницы нет.');
      else if(_tatil)_ek=' · '+_yon+L3('; önceki ders günü ('+formatDate(_pgS)+') tatil/iptal, fark yok.','; the previous lesson day ('+formatDate(_pgS)+') is a holiday/cancelled, no difference.','; предыдущий день занятий ('+formatDate(_pgS)+') — праздник/отмена, разницы нет.');
      else if((S.yoklamalar||[]).some(y=>y.sinifId===si.id&&y.ogrenciId===k.ogrenciId&&y.tarih===_pgS&&y.durum!=='yok'))_ek=' · '+_yon+L3('. ⚠ Önceki ders günü ('+formatDate(_pgS)+') yoklamada GELDİ görünüyor ama paketten düşülmedi → ders hakkı 1 FAZLA görünüyor.','. ⚠ The previous lesson day ('+formatDate(_pgS)+') shows ATTENDED in the roll call but was not deducted from the package → the lesson balance shows 1 too MANY.','. ⚠ Предыдущий день занятий ('+formatDate(_pgS)+') отмечен в журнале как ПРИШЁЛ, но не списан из пакета → остаток занятий показан на 1 БОЛЬШЕ.');
      else _ek=' · '+_yon+L3('. ℹ Önceki ders günü ('+formatDate(_pgS)+') için geldi kaydı yok; o derse ödemeden girdiyse ders hakkı 1 FAZLA görünür.','. ℹ There is no attendance record for the previous lesson day ('+formatDate(_pgS)+'); if the student attended it before paying, the lesson balance shows 1 too MANY.','. ℹ Для предыдущего дня занятий ('+formatDate(_pgS)+') нет отметки о посещении; если ученик был на нём до оплаты, остаток занятий показан на 1 БОЛЬШЕ.');
      const _zf=_zincirMap[k.ogrenciId+'|'+si.id];
      _ek+=_zf?' · '+L3('⚠ Sonraki ödemelerde de fark var (bkz. aşağıdaki "Eski kuralla hesaplanan ödeme" maddesi).','⚠ There is also a difference in later payments (see the "Payment calculated with the old rule" item below).','⚠ В последующих платежах тоже есть разница (см. пункт «Платёж, рассчитанный по старому правилу» ниже).'):' · '+L3('Sonraki ödemelerde fark yok.','No difference in later payments.','В последующих платежах различий нет.');
      r.ilkOdemeGun.push({ad:((o.ad||'')+' '+(o.soyad||'')).trim(),sinif:si.ad,not:'ilk ödeme '+formatDateTamYil(ods[0].tarih)+' '+txCevir(gunAd(d))+' · sınıf günü '+txCevir(si.gun||'?')+_ek});
    });
  });
  // Dondurulmuş görünen ama bu sınıfta 'dondur' olayı olmayan kayıtlar (dondurulmuşken taşınanlar):
  // dondurma işlemediği için ders hakkı yanıyor olabilir. Bilgi amaçlı, veriye dokunulmaz.
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).forEach(k=>{
      if(!k.donduruldu)return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o||(o.durum||'aktif')!=='aktif')return;
      const olaylar=S.ogrenciGecmisi.filter(g=>g.ogrenciId===k.ogrenciId&&g.sinifId===si.id);
      if(olaylar.some(g=>g.olay==='dondur'))return;
      const gir=olaylar.filter(g=>g.olay==='giris'&&g.tarih).sort((x,y)=>y.tarih.localeCompare(x.tarih))[0];
      let simdi=null,tasimada=null;
      try{const h=hesaplaKayit(k.ogrenciId,si.id);simdi=h?h.hak:null;}catch(e){}
      if(gir){try{const h=belirliAnda(gir.tarih+'T00:00:00',()=>hesaplaKayit(k.ogrenciId,si.id));tasimada=h?h.hak:null;}catch(e){}}
      r.tasinmisDonuk.push({ad:((o.ad||'')+' '+(o.soyad||'')).trim(),sinif:si.ad,islem:gir?"tasinmisDonukDuzelt('"+k.ogrenciId+"','"+si.id+"','"+gir.tarih+"')":'',islemEtiket:'Dondurmayı taşıma gününe işle',not:(gir?'taşındı '+formatDateTamYil(gir.tarih)+' · taşındığında yaklaşık '+(tasimada==null?'?':tasimada)+' ders':'sınıfa giriş kaydı yok')+' · şimdi '+(simdi==null?'?':simdi)+' ders'});
    });
  });
  // aynı öğrenci+sınıf için aynı dönem anahtarı birden fazla ödemede (ya da aynı ödemede iki kez)
  const grup={};
  S.odemeler.forEach(od=>{if(od.ogrenciId&&od.sinifId)(grup[od.ogrenciId+'|'+od.sinifId]=grup[od.ogrenciId+'|'+od.sinifId]||[]).push(od);});
  // Geçmiş kaydı olmayan eski taşımalar: öğrenci şu an başka bir sınıfta kayıtlı ve orada, bu sınıftaki son ödemesinden SONRA/AYNI günde ödemesi var
  const _baskaSinifaGecmis=(ogId,siId,ods)=>{
    const son=ods.map(x=>x.tarih).filter(Boolean).sort().pop()||'';
    return S.siniflar.some(s2=>s2.id!==siId&&(s2.kayitlar||[]).some(k=>k.ogrenciId===ogId)&&(S.odemeler.some(x=>x.ogrenciId===ogId&&x.sinifId===s2.id&&(x.tarih||'')>=son)||(S.ogrenciGecmisi||[]).some(e=>e.ogrenciId===ogId&&e.olay==='giris'&&e.sinifId===s2.id&&(e.tarih||'')>=son)));
  };
  Object.keys(grup).forEach(g=>{
    const [ogId,siId]=g.split('|');const si=S.siniflar.find(x=>x.id===siId);
    const harita={};
    grup[g].forEach(od=>(od.aylar||[]).forEach(a=>{(harita[a]=harita[a]||[]).push(od.tarih||'?');}));
    const cift=Object.keys(harita).filter(a=>harita[a].length>1);
    if(cift.length)r.tekrarDonem.push({ad:ogAd(ogId),sinif:si?si.ad:'(silinmiş sınıf)',not:cift.map(a=>ogDonemNo(a,ogId,siId)+' ('+harita[a].map(t=>formatDate(t)).join(' + ')+')').join(', ')});
    if(si&&!(si.kayitlar||[]).some(k=>k.ogrenciId===ogId)&&!(S.ogrenciGecmisi||[]).some(e=>e.ogrenciId===ogId&&e.olay==='cikis'&&(e.sinifId===siId||(!e.sinifId&&e.sinifAdi&&e.sinifAdi===si.ad)))&&!_baskaSinifaGecmis(ogId,siId,grup[g])&&S.ogrenciler.some(o=>o.id===ogId&&(o.durum||'aktif')==='aktif'))r.kayitsizOdeme.push({ad:ogAd(ogId),sinif:si.ad,not:grup[g].length+' ödeme var, sınıfta kaydı yok'});
  });
  // Ödemesi olduğu halde hakkı 0 görünen paketli grup öğrencileri (neden: tarih/dönem eksik mi, paket mi bitmiş)
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      if(k.tip!=='paket'||k.donduruldu)return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o||(o.durum||'aktif')!=='aktif')return;
      const ods=S.odemeler.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id);
      if(!ods.length)return;
      const h=hesaplaKayit(k.ogrenciId,si.id);if(!h||h.hak>0)return;
      const tarihsiz=ods.filter(x=>!x.tarih).length,donemsiz=ods.filter(x=>x.odTip!=='tekders'&&!(x.aylar&&x.aylar.length)).length;
      const son=ods.map(x=>x.tarih).filter(Boolean).sort().pop();
      let neden;
      if(tarihsiz)neden=tarihsiz+' ödemede tarih yok';
      else if(donemsiz)neden=donemsiz+' ödemede dönem seçilmemiş (ders sayılmaz)';
      else return; // paket normal şekilde bitmiş: hata değil, bekleyen ödemelerde zaten görünür
      /* eski: */ if(0)neden='ödenen dersler bitmiş'+(son?' (son ödeme '+formatDate(son)+(h.bitisTarih?', bitiş '+formatDate(h.bitisTarih):'')+')':'')+' — yeni ödeme bekleniyor olabilir';
      r.hakSifir.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:ods.length+' ödeme var, hak 0: '+neden});
    });
  });
  // Bir ödemenin ilk dersi, önceki ödemenin son dersiyle AYNI güne düşüyorsa o gün iki kez sayılır (1 ders eksik). Yalnızca gösterir.
  S.siniflar.forEach(si=>{
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      if(k.tip!=='paket')return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o)return;
      let dg;try{dg=hesaplaOdemeDersTarihleri(k.ogrenciId,si.id,false);}catch(_){return;}
      if(!dg||dg.length<2)return;
      const cak=[];
      for(let i=1;i<dg.length;i++){
        const a=dg[i-1].tarihler,b=dg[i].tarihler;
        if(a&&a.length&&b&&b.length&&a[a.length-1]===b[0])cak.push(formatDate(b[0])+(dg[i].od&&dg[i].od.tarih?' (ödeme '+formatDate(dg[i].od.tarih)+')':''));
      }
      if(cak.length)r.cakisma.push({ad:ogAd(k.ogrenciId),sinif:si.ad+((si.durum||'aktif')==='pasif'?' (kapalı sınıf)':''),not:'çakışan gün: '+cak.join(', ')+((o.durum||'aktif')!=='aktif'?' · pasif öğrenci':'')});
    });
  });
  // aynı ad-soyadlı birden fazla öğrenci kaydı
  const adlar={};S.ogrenciler.forEach(o=>{const a=((o.ad||'')+' '+(o.soyad||'')).trim().toLocaleLowerCase('tr');if(a)(adlar[a]=adlar[a]||[]).push(o);});
  Object.keys(adlar).filter(a=>adlar[a].length>1).forEach(a=>r.ayniAd.push({ad:((adlar[a][0].ad||'')+' '+(adlar[a][0].soyad||'')).trim(),sinif:'',not:adlar[a].length+' ayrı kayıt'+adlar[a].map(o=>(o.durum==='pasif'?' · pasif':'')+(ogAsistanMi(o)?' · asistan':'')).join('')}));
  try{egTutarFarklari().forEach(f=>r.egTutar.push({ad:f.ad,sinif:f.siAd+' · '+(f.idx+1)+'. dönem',not:egFarkMetin(f)}));}catch(e){}
  return r;
}
// Aynı öğrencinin aynı sınıftaki tekrarlı kayıtlarını TEK kayıtta birleştirir:
// ilk kayıt kalır, manuel haklar toplanır, kayıt yalnızca hepsi dondurulmuşsa dondurulmuş kalır.
// Dondurulmuşken taşınmış öğrencide yeni sınıfa, taşıma gününden geçerli 'dondur' olayı yazar.
// Yalnız o öğrencinin o sınıftaki geçmişine bir satır ekler; ödeme ve sınıf kaydı değişmez.
export function tasinmisDonukDuzelt(ogId,siId,tarih){
  if(!yazabilir('sinif')){showToast(YAZMA_RED_MESAJ,'error');return;}
  const si=S.siniflar.find(x=>x.id===siId);const o=S.ogrenciler.find(x=>x.id===ogId);
  if(!si||!o||!tarih)return;
  const ad=((o.ad||'')+' '+(o.soyad||'')).trim();
  confirm_('Dondurmayı taşıma gününe işle',ad+' · '+si.ad+'\n'+formatDateTamYil(tarih)+' tarihinden itibaren dondurulmuş sayılacak. Bu tarihten beri geçen dersler hakkından düşmeyecek, bitiş tarihi ileri kayacak. Ödemelere ve sınıf kaydına dokunulmaz; öğrenci geçmişine tek satır eklenir.',async()=>{
    setSyncing(true);
    try{
      if(S.ogrenciGecmisi.some(g=>g.ogrenciId===ogId&&g.sinifId===siId&&g.olay==='dondur')){showToast('Zaten işlenmiş','success');}
      else{
        await ogrenciOlayEkle(ogId,siId,si.ad,'dondur',null,null,{tarih,ozet:'Dondurulmuşken taşındı; dondurma yeni sınıfa taşıma gününden işlendi'});
        _poll('ogrenciGecmisi');renderAll();
        showToast('Dondurma işlendi ✓','success');
      }
    }catch(e){showToast('İşlenemedi: '+e.message,'error');}
    setSyncing(false);
    veriKontrolAc();
  },false,'İşle');
}
export function tekrarKayitBirlestir(siId,ogId){
  if(!yazabilir('sinif')){showToast(YAZMA_RED_MESAJ,'error');return;}
  const si=S.siniflar.find(x=>x.id===siId);if(!si)return;
  const kl=(si.kayitlar||[]).filter(k=>k.ogrenciId===ogId);if(kl.length<2)return;
  const o=S.ogrenciler.find(x=>x.id===ogId);
  const birlesik={...kl[0],manuelHak:kl.reduce((t,k)=>t+(k.manuelHak||0),0),manuelGecmis:kl.flatMap(k=>k.manuelGecmis||[]).sort((a,b)=>(a.zaman||0)-(b.zaman||0))};
  if(!birlesik.manuelGecmis.length)delete birlesik.manuelGecmis;
  if(!birlesik.manuelHak)delete birlesik.manuelHak;
  birlesik.donduruldu=kl.every(k=>k.donduruldu)?true:false;
  if(!birlesik.donduruldu)delete birlesik.donduruldu;
  const ozet=kl.map((k,i)=>(i+1)+'. kayıt: '+(k.tip==='paket'?'paket':'tek ders')+(k.manuelHak?', manuel hak '+k.manuelHak:'')+(k.donduruldu?', dondurulmuş':'')).join('\n');
  confirm_('Tekrarlı kaydı birleştir',((o?((o.ad||'')+' '+(o.soyad||'')).trim():'Öğrenci')+' · '+si.ad+'\n'+ozet+'\n→ Tek kayıt kalacak: '+(birlesik.manuelHak?'manuel hak '+birlesik.manuelHak:'manuel hak yok')+(birlesik.donduruldu?', dondurulmuş':'')+'. Ödemelere dokunulmaz.'),async()=>{
    let yeni=(si.kayitlar||[]).filter(k=>k.ogrenciId!==ogId||k.id===kl[0].id).map(k=>k.id===kl[0].id?birlesik:k);
    setSyncing(true);
    try{
      const fresh=await db.collection('siniflar').doc(siId).get();
      const guncel=fresh.exists?(fresh.data().kayitlar||[]):si.kayitlar;
      const g=guncel.filter(k=>k.ogrenciId===ogId);
      if(g.length<2){showToast('Zaten tek kayıt','success');setSyncing(false);return;}
      const b2={...g[0],manuelHak:g.reduce((t,k)=>t+(k.manuelHak||0),0),manuelGecmis:g.flatMap(k=>k.manuelGecmis||[]).sort((a,b)=>(a.zaman||0)-(b.zaman||0))};
      if(!b2.manuelGecmis.length)delete b2.manuelGecmis;
      if(!b2.manuelHak)delete b2.manuelHak;
      b2.donduruldu=g.every(k=>k.donduruldu);if(!b2.donduruldu)delete b2.donduruldu;
      yeni=guncel.filter(k=>k.ogrenciId!==ogId||k.id===g[0].id).map(k=>k.id===g[0].id?b2:k);
      await db.collection('siniflar').doc(siId).update({kayitlar:yeni});
      si.kayitlar=yeni;_poll('siniflar');
      ogrenciOlayEkle(ogId,siId,si.ad,'hak_degisti',null,null,{ozet:'Tekrarlı sınıf kaydı birleştirildi'});
      showToast('Kayıtlar birleştirildi ✓','success');
    }catch(e){showToast('Birleştirilemedi: '+e.message,'error');}
    setSyncing(false);
    veriKontrolAc();
  });
}
export function veriKontrolAc(){
  const mevcut=document.getElementById('veri-kontrol');if(mevcut)mevcut.remove();
  const r=veriKontrolHesapla();
  const bolumler=[
    ['donenEksik',L3('Pasiften dönen: dersi eksik sayılan','Returned from inactive: missing lessons','Вернулись из неактивных: не хватает уроков'),L3('4 haftadan uzun pasif kalıp dönen öğrencide ikinci ödeme ya da hediye, öncekinin arkasına eklenmek yerine üstüne binmiş. Haklar değiştirilmedi, yalnızca rapor.','For students back after 4+ weeks inactive, the second payment or gift overlapped the previous one instead of following it. Nothing was changed, report only.','У вернувшихся после 4+ недель вторая оплата или подарок наложились на предыдущий пакет, а не добавились после него. Ничего не изменено, только отчёт.'),'var(--accent)'],
    ['manuelListe',L3('Manuel dersi olan öğrenciler','Students with manual lessons','Ученики с ручными уроками'),L3('Şu an kullanılmamış manuel dersi olan herkes.','Everyone who still has unused manual lessons.','Все, у кого остались неиспользованные ручные уроки.'),'var(--purple)'],
    ['hareketFark',L3('Ders hareketi tutmayan öğrenciler','Students whose lesson activity does not add up','Ученики, у которых движение уроков не сходится'),L3('Hareketlerin toplamı, ekranda görünen ders hakkından farklı. Fark, öğrencinin hareketlerinde Devreden Bakiye olarak yazar. Haklar değiştirilmedi, yalnızca rapor.','The activity total differs from the shown lesson balance. The difference appears as Opening Balance. Nothing was changed; report only.','Сумма операций отличается от показанного остатка. Разница записана как входящий остаток. Ничего не изменено, только отчёт.'),'var(--accent)'],
    ['manuelGeri',L3('Yeni ödemeyle geri gelen manuel dersler','Manual lessons restored by a new payment','Ручные уроки, вернувшиеся с новой оплатой'),L3('Paketi bittikten sonra günü geçen manuel dersler, yeni ödeme girilince yeniden kullanılabilir görünüyor. Haklar değiştirilmedi, yalnızca rapor. Elle düştükleriniz hesaba katılır; fazla düşülen varsa ayrıca yazar.','Manual lessons whose dates passed after the package ended show as available again once a new payment is entered. Nothing was changed, report only. Manual corrections are taken into account; over-removals are shown too.','Ручные уроки, прошедшие после окончания пакета, снова доступны после новой оплаты. Ничего не изменено, только отчёт. Ручные исправления учтены; лишние снятия тоже показаны.'),'var(--accent)'],
    ['manuelHak','Grup dersi: manuel (+) haklar','Manuel hakkı olup hesaba katılmayan öğrenciler (paket tipi değil ya da hiç ödemesi yok).','var(--purple)'],
    ['ozelDusmeyen','Özel ders: saati geçmiş ama düşülmemiş','Ders saati geçti, paketten saat düşülmedi (ödeme bu yüzden istenmiyor olabilir).','var(--accent)'],
    ['ozelDusumEksik','Özel ders: düşüldü ama paket eksik işlenmiş','Ders "düşüldü" görünüyor ama paketten eksik/hiç saat düşülmemiş.','var(--amber)'],
    ['tekrarKayit','Sınıfta tekrarlı öğrenci kaydı','Aynı öğrenci aynı sınıfta birden fazla kez kayıtlı (liste ve sayılarda tek sayılıyor).','var(--accent)'],
    ['tekrarDonem','Aynı dönem birden fazla ödemede','Aynı dönem iki ödemede yazılı (hesapta tekrar ders yazılmıyor; kaydı Ödemeler\'den düzeltebilirsin).','var(--amber)'],
    ['hakSifir','Ödemesi var ama hakkı 0 görünen paket','Ödeme kaydı var ama tarih ya da dönem eksik olduğu için ders sayılmıyor. Paketi normal biten öğrenciler burada gösterilmez.','var(--accent)'],
    ['cakisma','Ödeme, önceki paketin son ders gününe denk geliyor','Yeni paketin ilk dersi öncekinin son dersiyle aynı güne düşüyor, o gün iki kez sayılıyor (1 ders eksik görünür). Henüz düzeltilmedi; pasif öğrenciler ve kapalı sınıflar da dahil, düzeltmeden etkilenecek tüm kayıtları gösterir.','var(--amber)'],
    ['zincirFark','Eski kuralla hesaplanan ödeme: hak yeni kuraldan farklı','3 Aralık 2026 öncesi girilip sonradan düzenlenmemiş ödemeler eski kuralla hesaplanır (geç ödemede paket önceki paketin bitişinden başlamaz, ders günü çakışırsa o gün bir kez sayılır). Yeni kurala göre hesaplansaydı ders hakkı farklı çıkan öğrenciler burada. Karar sende: fark kadar manuel hak ekleyip çıkarabilir ya da ödeme tarihini düzenleyebilirsin. Henüz hiçbir kayıt değiştirilmedi.','var(--amber)'],
    ['ilkOdemeGun','İlk ödemesi sınıf gününden farklı güne girilmiş','İlk paket ödemesinin haftanın günü sınıfın ders gününden farklı. Öğrenci ilk derse ödemeden önce girdiyse o ders pakete sayılmamış olabilir (bilgi amaçlı, kayıtlara dokunulmaz).','var(--amber)'],
    ['tasinmisDonuk','Dondurulmuş görünen ama dondurma işlemeyen kayıt','Kayıt "donduruldu" işaretli ama bu sınıfta dondurma olayı yok (dondurulmuşken başka sınıfa taşınmış). Dondurma işlemediği için dersler sayılmaya devam ediyor olabilir. Bilgi amaçlı, kayıtlara dokunulmaz.','var(--cyan)'],
    ['egTutar','Eğitmen ödemesi: ödendikten sonra tutarı değişen dönem','Tik atıldığı andaki tutar ile şimdiki hesap farklı (iade, geç gelen ödeme, öğrenci taşıması ya da aktif sınıf sayısı değişimi). Fark bir sonraki dönem ödemesinde düşülür ya da eklenir; Gider Raporu\'ndaki dönem satırından "Not edildi" ile kapatılır.','var(--amber)'],
    ['ayniAd','Aynı ad-soyadda birden fazla öğrenci','Aynı kişi iki kez açılmış olabilir.','var(--purple)'],
    ['kayitsizOdeme','Sınıfta kaydı olmayan ödeme','Öğrenci o sınıftan çıkarılmış ama ödemesi duruyor.','var(--cyan)'],
    ['odemesizKayit','Ödemesi olmayan paket kaydı','Paketli kayıt var ama hiç ödeme girilmemiş.','var(--cyan)'],
    ['pasifArti','Pasif öğrenci: artı dersi olan','Pasife alındığı anda ödenmiş dersi (+) kalan pasif öğrenciler. 4 hafta ve daha uzun pasif kalanın hakkı sıfırlanır, listede görünmez. Dersleri pasif süresince donar; aktife alınınca kalan hakla devam eder (bilgi amaçlı).','var(--green)'],
    ['pasifHak','Pasif öğrenci: kalan hak ya da gecikmeli','3 aydan fazla süre önce pasife alınmış ve pasife alındığı anda dersi (+) ya da ödemesi gecikmiş (−) olan pasif öğrenciler. Aktife alınınca bu değerden devam eder (bilgi amaçlı).','var(--amber)']
  ];
  const toplam=bolumler.reduce((n,b)=>n+r[b[0]].length,0);
  const html=bolumler.map(b=>{
    const l=r[b[0]];
    return '<div style="margin-bottom:10px;border:1.5px solid color-mix(in srgb,'+b[3]+' 55%,transparent);border-left:4px solid '+b[3]+';border-radius:var(--radius-sm);background:var(--surface2);padding:8px 10px;">'
      +'<div style="display:flex;align-items:center;gap:8px;"><span style="font-family:Fraunces,serif;font-size:18px;font-weight:600;color:var(--text);">'+l.length+'</span><b style="font-size:13px;color:var(--text);font-weight:600;">'+b[1]+'</b></div>'
      +'<div style="font-size:11.5px;color:var(--text3);margin:2px 0 '+(l.length?'6':'0')+'px;">'+b[2]+'</div>'
      +l.slice(0,b[0]==='manuelGeri'?1000:40).map(x=>'<div style="padding:4px 0;border-top:1px solid var(--border2);font-size:12.5px;"><b style="font-weight:600;color:var(--text);">'+waHtmlEsc(x.ad)+'</b>'+(x.sinif?' <span style="color:var(--text2);">· '+waHtmlEsc(x.sinif)+'</span>':'')+'<div style="color:var(--text3);font-size:11.5px;white-space:pre-line;overflow-wrap:anywhere;">'+waHtmlEsc(x.not)+'</div>'+(x.islem?'<button class="btn" style="margin-top:4px;padding:4px 12px;font-size:12px;" onclick="'+x.islem+'">'+(x.islemEtiket||'Birleştir')+'</button>':'')+'</div>').join('')
      +(l.length>40&&b[0]!=='manuelGeri'?'<div style="font-size:11.5px;color:var(--text3);padding-top:4px;">… ve '+(l.length-40)+' kayıt daha</div>':'')
      +'</div>';
  }).join('');
  const ov=document.createElement('div');ov.id='veri-kontrol';
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(8,8,14,.72);display:flex;align-items:flex-start;justify-content:center;padding:max(16px,calc(env(safe-area-inset-top,0px) + 8px)) 14px max(16px,env(safe-area-inset-bottom,0px));';
  ov.onclick=e=>{if(e.target===ov)ov.remove();};
  ov.innerHTML='<div style="background-color:var(--surface);border:2px solid #d9ac52b0;border-radius:var(--radius);width:100%;max-width:420px;max-height:100%;display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.6);">'
    +'<div style="padding:14px 16px 8px;border-bottom:1px solid #d9ac52a6;"><div style="font-family:Fraunces,serif;font-size:19px;font-weight:600;color:#d9ac52;">Veri Kontrolü</div>'
    +'<div style="font-size:12px;color:var(--text2);margin-top:2px;">'+(toplam?toplam+' şüpheli kayıt bulundu. Bu ekran yalnızca gösterir, hiçbir veriyi değiştirmez.':'Şüpheli kayıt bulunamadı.')+'</div></div>'
    +'<div style="overflow-y:auto;padding:12px 14px;flex:1;">'+html+'</div>'
    +'<div style="padding:8px 14px 12px;"><button class="btn" style="width:100%;" onclick="document.getElementById(\'veri-kontrol\').remove()">Kapat</button></div></div>';
  document.body.appendChild(ov);
}
