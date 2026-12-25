"""Ders Hareketleri: öğrencinin ders bakiyesi banka hesap hareketi gibi (Fatih 25 Aralık 23:06/23:08; ledger / account statement).
Öğrenci Detayı → 'Hareketler' sekmesi + öğrenci portalı Ödemeler → 'Ders Hareketleri'. YALNIZCA GÖSTERİM: hesaplaKayit'e dokunmaz, veri yazmaz.
`dersHareketleri(ogId,siId)` aynı zinciri satır satır döker; son bakiye = ekrandaki hak (−N gecikme dahil). Tutmazsa fark 'Devreden Bakiye' satırı olur ve Veri Kontrolü'nde listelenir.
Yoklama: 'Gelmedi' yalnız o dersin yoklamasını yönetici/eğitmen/asistan aldıysa; yoksa 'Belirsiz'."""

HESAP = r"""// ── DERS HAREKETLERİ (hesap hareketi gibi; yalnızca gösterim) ──────────
// hesaplaKayit ile AYNI zinciri kurar, ama her artı/eksiyi tarihli satır olarak döker. Satır: {t:tarih,tur,n:ders,b:bakiye,…}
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
  const topla=R.reduce((t,x)=>t+x.n,0),hedef=h?(h.hak>0?h.hak:-(h.borc||0)):topla,fark=hedef-topla;
  if(fark)ekle('',0,'devreden',fark);
  R.sort((a,b)=>a.t.localeCompare(b.t)||a.s-b.s||a.i-b.i);let b=0;R.forEach(x=>{b+=x.n;x.b=b;delete x.s;delete x.i;});
  return{satirlar:R,bakiye:b,fark,...(h&&h.hak>0?{bitis:h.bitisTarih}:{})};
}

"""

CSS = r"""<style id="ders-hareket-css">
.dhk-ozet{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--border2);border-radius:var(--radius-sm);background:var(--surface2);margin-bottom:var(--bosluk)}
.dhk-ozet .dhk-sinif{min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dhk-ozet .dhk-bitis{font-size:11.5px;color:var(--text3);margin-top:2px;white-space:nowrap}
.dhk-ozet .dhk-son{flex:none;font-family:Fraunces,serif;font-size:22px;font-weight:600;line-height:1.1;white-space:nowrap}
.dhk-sec{width:100%;margin-bottom:var(--bosluk)}
.dhk-ay{font-size:11px;font-weight:700;letter-spacing:.05em;color:var(--text3);padding:10px 2px 4px}
.dhk-satir{display:flex;align-items:center;gap:10px;padding:8px 2px;border-top:1px solid var(--border2)}
.dhk-gun{flex:none;width:26px;text-align:center;font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--text2)}
.dhk-orta{flex:1;min-width:0}
.dhk-ad{font-size:13px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}
.dhk-alt{margin-top:2px;font-size:11px;color:var(--text3);line-height:1.75}
.dhk-hap{display:inline;padding:1px 7px;margin-right:2px;border-radius:9px;border:1px solid var(--border2);color:var(--text2);white-space:nowrap}
.dhk-hap.i{color:var(--green);border-color:color-mix(in srgb,var(--green) 45%,transparent)}
.dhk-hap.k{color:var(--accent);border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
.dhk-sag{flex:none;min-width:62px;text-align:right;font-variant-numeric:tabular-nums}
.dhk-n{font-size:15px;font-weight:700;line-height:1.3;color:var(--text3)}
.dhk-n.arti,.dhk-son.arti{color:var(--green)}.dhk-n.eksi,.dhk-son.eksi{color:var(--accent)}
.dhk-b{font-size:11px;color:var(--text3);white-space:nowrap}
.dhk-satir.sifir .dhk-ad{font-weight:500;color:var(--text2)}
.dhk-not{font-size:12px;color:var(--text3);line-height:1.5;padding:4px 2px 8px}
#portal-icerik .dhk-kart{padding:12px}
#m-og-detay .detay-tab{flex:1 1 auto;padding:8px 3px;font-size:clamp(10px,3vw,12px)}
#m-og-detay .detay-tab:last-child{min-width:50px}
</style>
"""

JS = r"""
<script id="ders-hareket-js">
var DHK={og:'',si:'',lim:15};
(function(){
  var esc=function(x){return waHtmlEsc(String(x==null?'':x));};
  var isaret=function(n){return n>0?'+'+n:n<0?'−'+(-n):'0';};
  var tl=function(n){return (Number(n)||0).toLocaleString(LC())+' ₺';};
  var gun=function(t){return new Date(t+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'});};
  function dersAdet(n){return LANG==='tr'?n+' Ders':LANG==='en'?n+(n===1?' Lesson':' Lessons'):n+' '+(n%10===1&&n%100!==11?'урок':n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'урока':'уроков');}
  function ad(x,portal){
    switch(x.tur){
      case 'odeme':return x.hediye==='hasta'?L3('Hediye Ders · Hastalık (Raporlu)','Gift Lesson · Illness (Report)','Подарочный урок · болезнь (справка)')
        :x.hediye==='paket'?L3('Hediye Paket','Gift Package','Подарочный пакет'):x.hediye?L3('Hediye Ders','Gift Lesson','Подарочный урок')
        :x.tutar?L3('Ödeme','Payment','Оплата')+' · '+tl(x.tutar):L3('Ödeme','Payment','Оплата');
      case 'iade':return L3('İade','Refund','Возврат')+(x.tutar?' · −'+tl(x.tutar):'');
      case 'ders':return L3('Ders','Lesson','Урок');
      case 'telafi':return L3('Telafi Dersi','Make-up Lesson','Отработка');
      case 'dusum':return L3('Ders Düşüldü','Lessons Deducted','Уроки списаны');
      case 'manuel':return x.n>0?L3('Elle Ders Eklendi','Lessons Added Manually','Уроки добавлены вручную'):L3('Elle Ders Düşüldü','Lessons Removed Manually','Уроки списаны вручную');
      case 'manuelEski':return x.n>0?L3('Elle Eklenen Ders','Manually Added Lessons','Уроки, добавленные вручную'):L3('Elle Düşülen Ders','Manually Removed Lessons','Уроки, списанные вручную');
      case 'sifir':return L3('Pasife Alındı · Haklar Sıfırlandı','Made Inactive · Lessons Reset','Неактивен · уроки обнулены');
      case 'tatil':return L3('Tatil','Holiday','Выходной')+(x.ad?' · '+x.ad:'');
      case 'iptal':return L3('Ders İptal','Lesson Cancelled','Урок отменён');
      case 'bosluk':return L3('Paketsiz Geçen Ders','Lessons Without A Package','Уроки без пакета')+(x.adet>1?' · '+dersAdet(x.adet):'');
      case 'dondur':return L3('Donduruldu','Frozen','Заморожен');
      case 'coz':return L3('Dondurma Çözüldü','Unfrozen','Разморожен');
      case 'pasif':return L3('Pasife Alındı','Made Inactive','Переведён в неактивные');
      case 'aktif':return L3('Aktife Alındı','Made Active','Снова активен');
      case 'devreden':return L3('Devreden Bakiye','Opening Balance','Входящий остаток');
    }return '';
  }
  function alt(x,portal){
    var h=[],p=function(m,s){h.push('<span class="dhk-hap'+(s?' '+s:'')+'">'+esc(m)+'</span>');};
    if(x.y==='geldi')p(L3('Geldi','Attended','Был(а)'),'i');
    else if(x.y==='gelmedi')p(L3('Gelmedi','Absent','Не был(а)'),'k');
    else if(x.y)p(L3('Belirsiz','Unknown','Неясно'));
    if((x.tur==='ders'||x.tur==='telafi')&&x.b<0)p(L3('Ödeme Yok','Not Paid','Без оплаты'),'k');
    if(x.ayni)p(L3('Aynı Gün İki Paket','Two Packages Same Day','Два пакета в один день'));
    if(x.tas)p(L3('Sınıf Değişikliği','Class Change','Смена группы'));
    if(x.tur==='odeme'&&x.n===0)p(L3('Aynı Dönemin Ödemesi','Payment For The Same Period','Оплата того же периода'));
    if(x.tur==='bosluk')h.push('<span>'+esc((x.t0!==x.t?gun(x.t0)+' – '+gun(x.t)+' · ':'')+L3('hakka sayılmadı','not counted','не засчитано'))+'</span>');
    if(x.tur==='manuelEski'||x.tur==='devreden')h.push('<span>'+L3('Tarihi kayıtlı değil','Date not recorded','Дата не записана')+'</span>');
    if(x.neden&&!portal)h.push('<span style="overflow-wrap:anywhere;">'+esc(x.neden)+'</span>');
    return h.length?'<div class="dhk-alt">'+h.join(' ')+'</div>':'';
  }
  // Öğrencinin sınıfları: kayıtlı olduğu + (yönetimde) daha önce ödemesi olan eski sınıfları
  function siniflar(ogId,portal){
    var L=S.siniflar.filter(function(s){return (s.kayitlar||[]).some(function(k){return k.ogrenciId===ogId;});}).map(function(s){return {id:s.id,ad:s.ad};});
    if(!portal)S.siniflar.forEach(function(s){if(!L.some(function(x){return x.id===s.id;})&&S.odemeler.some(function(o){return o.sinifId===s.id&&o.ogrenciId===ogId;}))L.push({id:s.id,ad:s.ad+' · '+L3('Eski Sınıf','Former Class','Бывшая группа')});});
    return L;
  }
  window.dersHareketHtml=function(ogId,portal){
    var L=siniflar(ogId,portal);
    if(DHK.og!==ogId){DHK.og=ogId;DHK.si='';DHK.lim=15;}
    if(!L.length)return '<div class="empty" style="padding:24px 0;"><div class="empty-text">'+t('henuz_sinif_kaydi_yok')+'</div></div>';
    if(!L.some(function(x){return x.id===DHK.si;}))DHK.si=L[0].id;
    var sec=L.find(function(x){return x.id===DHK.si;}),H=portal&&PORTAL_TOKEN?(S._portalHareket||{})[DHK.si]:dersHareketleri(ogId,DHK.si),html='';
    if(L.length>1)html+='<select class="tema-sel dhk-sec" onchange="dersHareketSinif(this.value)">'+L.map(function(x){return '<option value="'+esc(x.id)+'"'+(x.id===DHK.si?' selected':'')+'>'+esc(x.ad)+'</option>';}).join('')+'</select>';
    if(!H)return html+'<div class="empty" style="padding:24px 0;"><div class="empty-text">'+L3('Hareket yok','No activity','Нет операций')+'</div></div>';
    var b=H.bakiye;
    html+='<div class="dhk-ozet"><div style="min-width:0;flex:1;"><div class="dhk-sinif">'+esc(sec.ad)+'</div><div class="dhk-bitis">'+(H.tek?L3('Tek Ders','Single Lesson','Разовый урок'):H.bitis?esc(bitisKisa(H.bitis)):L3('Ders Bakiyesi','Lesson Balance','Баланс уроков'))+'</div></div>'
      +(H.tek?'':'<div class="dhk-son '+(b>0?'arti':b<0?'eksi':'')+'">'+(b<0?'−'+dersAdet(-b):dersAdet(b))+'</div>')+'</div>';
    if(H.tek)html+='<div class="dhk-not">'+L3('Tek ders kaydında ders bakiyesi tutulmaz; ödemeler listelenir.','No lesson balance is kept for single lessons; payments are listed.','Для разовых уроков баланс не ведётся; показаны оплаты.')+'</div>';
    if(!H.satirlar.length)return html+'<div class="empty" style="padding:24px 0;"><div class="empty-text">'+L3('Hareket yok','No activity','Нет операций')+'</div></div>';
    var R=H.satirlar.slice().reverse(),ay='';
    html+=R.slice(0,DHK.lim).map(function(x){
      var bas='',a=x.t.slice(0,7);if(a!==ay){ay=a;if(a)bas='<div class="dhk-ay">'+new Date(x.t+'T00:00:00').toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}
      return bas+'<div class="dhk-satir'+(x.n?'':' sifir')+'" data-tur="'+x.tur+'"><div class="dhk-gun">'+(x.t?+x.t.slice(8):'·')+'</div><div class="dhk-orta"><div class="dhk-ad">'+esc(ad(x,portal))+'</div>'+alt(x,portal)+'</div>'
        +'<div class="dhk-sag">'+(x.n==null?'':'<div class="dhk-n '+(x.n>0?'arti':x.n<0?'eksi':'')+'">'+isaret(x.n)+'</div><div class="dhk-b">'+L3('Bakiye','Balance','Остаток')+' '+(x.b<0?'−'+(-x.b):x.b)+'</div>')+'</div></div>';
    }).join('');
    if(R.length>DHK.lim)html+='<button class="btn btn-sm" style="width:100%;margin-top:4px;" onclick="dersHareketDaha()">'+L3('Daha Fazla Göster','Show More','Показать ещё')+' ('+(R.length-DHK.lim)+')</button>';
    return html;
  };
  function ciz(){if(document.getElementById('portal-screen').style.display==='flex'&&PORTAL_OG_ID)renderPortalIcerik();else renderOgDetay();}
  window.dersHareketSinif=function(v){DHK.si=v;DHK.lim=15;ciz();};
  window.dersHareketDaha=function(){DHK.lim+=20;ciz();};
  var _o=window.openOgDetay;window.openOgDetay=function(){DHK.og='';return _o.apply(this,arguments);};
  // Portal: Ödemeler sekmesinde iki bölüm (Ödemeler | Ders Hareketleri)
  window.PORTAL_ODE_TAB='odemeler';
  window.portalOdeSec=function(x){PORTAL_ODE_TAB=x;DHK.lim=15;renderPortalIcerik();};
  var _r=window.renderPortalOdemeler;
  window.renderPortalOdemeler=async function(el,og){
    var var_=!PORTAL_TOKEN||!!S._portalHareket; // sunucu göndermiyorsa sekme çıkmaz
    var ust=var_?'<div class="detay-tab-row" style="margin-bottom:8px;">'+[['odemeler',t('nav_odemeler')],['hareket',L3('Ders Hareketleri','Lesson Activity','Движение уроков')]].map(function(x){return '<div class="detay-tab'+(PORTAL_ODE_TAB===x[0]?' active':'')+'" onclick="portalOdeSec(\''+x[0]+'\')">'+x[1]+'</div>';}).join('')+'</div>':'';
    if(var_&&PORTAL_ODE_TAB==='hareket'){el.innerHTML=ust+'<div class="portal-card dhk-kart">'+dersHareketHtml(og.id,true)+'</div>';return;}
    var k=document.createElement('div');await _r.call(this,k,og);if(PORTAL_TAB==='odemeler'&&!(var_&&PORTAL_ODE_TAB==='hareket'))el.innerHTML=ust+k.innerHTML; // bu arada başka bölüme geçildiyse üzerine yazma
  };
})();
</script>
"""

def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "// ── EĞİTMEN ÖDEMESİ: AY BAZLI DERS DAĞILIMI", HESAP + "// ── EĞİTMEN ÖDEMESİ: AY BAZLI DERS DAĞILIMI")
    # Öğrenci Detayı sekmesi
    s = _de(s, """      <div class="detay-tab${OG_DETAY_TAB==='siniflar'?' active':''}" onclick="ogDetayTab('siniflar')">""",
            """      <div class="detay-tab${OG_DETAY_TAB==='hareket'?' active':''}" onclick="ogDetayTab('hareket')">${L3('Hareketler','Activity','Движение')}</div>
      <div class="detay-tab${OG_DETAY_TAB==='siniflar'?' active':''}" onclick="ogDetayTab('siniflar')">""")
    s = _de(s, """onclick="ogDetayTab('yoklama')">✓ ${t('nav_yoklama')}""", """onclick="ogDetayTab('yoklama')">${L3('Yoklama','Attendance','Явка')}""")  # 5 sekme 360px'e sığsın
    s = _de(s, "  } else if(OG_DETAY_TAB==='siniflar'){", "  } else if(OG_DETAY_TAB==='hareket'){\n    html+=dersHareketHtml(og.id);\n  } else if(OG_DETAY_TAB==='siniflar'){")
    # Portal: sunucunun gönderdiği hazır hareketler
    s = _de(s, "  S._portalNotlar=(d.notlarim||[]).map(x=>g(x));", "  S._portalNotlar=(d.notlarim||[]).map(x=>g(x));\n  S._portalHareket=d.hareketler?g(d.hareketler):null;")
    # Veri Kontrolü: bakiyesi satırlarla tutmayanlar
    s = _de(s, "const r={donenEksik:[],", "const r={hareketFark:[],donenEksik:[],")
    s = _de(s, "      let x=null;try{x=manuelGeriGelen(k.ogrenciId,si,k);}catch(_){}\n",
            "      try{const dh=dersHareketleri(k.ogrenciId,si.id);if(dh&&dh.fark)r.hareketFark.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:L3('Ekrandaki hak: ','Shown balance: ','На экране: ')+dh.bakiye+' · '+L3('Hareketlerin toplamı: ','Sum of activity: ','Сумма операций: ')+(dh.bakiye-dh.fark)});}catch(_){}\n      let x=null;try{x=manuelGeriGelen(k.ogrenciId,si,k);}catch(_){}\n")
    s = _de(s, "    ['manuelGeri',L3('Yeni ödemeyle", "    ['hareketFark',L3('Ders hareketi tutmayan öğrenciler','Students whose lesson activity does not add up','Ученики, у которых движение уроков не сходится'),L3('Hareketlerin toplamı, ekranda görünen ders hakkından farklı. Fark, öğrencinin hareketlerinde Devreden Bakiye olarak yazar. Haklar değiştirilmedi, yalnızca rapor.','The activity total differs from the shown lesson balance. The difference appears as Opening Balance. Nothing was changed; report only.','Сумма операций отличается от показанного остатка. Разница записана как входящий остаток. Ничего не изменено, только отчёт.'),'var(--accent)'],\n    ['manuelGeri',L3('Yeni ödemeyle")
    s = _de(s, "</head>", CSS + "</head>") if s.count("</head>") == 1 else s.replace("</head>", CSS + "</head>", 1)
    i = s.rindex("</body>")
    return s[:i] + JS + s[i:]
