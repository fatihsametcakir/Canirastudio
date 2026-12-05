"""TEST-ONLY yama: Aylık gelir/gider hak ediş (takvim ayı) mantığı.
Gelir = o ay VERİLEN derslere düşen kısım; kira aylık; zarar eksi gösterilir.
Ana Sayfa, Aylık Gelir, Gider Raporu ve Gelir Trendi tek hesaptan (ayHesapla) beslenir.
Canlıya almak için: bu dosyadaki uygula(s) index.html metnine uygulanır (tools/test-uret.py bunu test.html'e uygular)."""

YENI_FONKSIYONLAR = r"""
// ══ AYLIK GELİR/GİDER HESABI (takvim ayı) ══════════════════════════
// GELİR = o ay KASAYA GİREN para (ödeme tarihine göre; iade, iade edildiği ayın gelirinden düşer).
// Bilgi olarak "hak ediş" (o ay verilen derslere düşen kısım) ayrıca gösterilir.
// Kira takvim ayı başınadır. Asistan payı, 4 haftalık dönemi bittiği (ödeme günü geldiği) ay gider yazılır.
// Kâr eksiye düşebilir (zarar gizlenmez).
var _hodCache=null;
function sinifGelirAyHaritasi(si){
  const harita={};
  const ekle=(ay,ogId,od,tutar)=>{
    const h=harita[ay]||(harita[ay]={toplam:0,kalemler:[]});
    h.toplam+=tutar;
    let kl=h.kalemler.find(x=>x.odemeId===(od&&od.id)&&x.ogrenciId===ogId);
    if(!kl){kl={ogrenciId:ogId,odemeId:od&&od.id,tutar:0};h.kalemler.push(kl);}
    kl.tutar+=tutar;
  };
  sinifIlgiliOgrenciIdleri(si).forEach(ogId=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
    const ods=S.odemeler.filter(o=>o.ogrenciId===ogId&&o.sinifId===si.id);
    const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
    if(!paketMi){
      ods.forEach(o=>{if(!o.tarih)return;ekle(o.tarih.slice(0,7),ogId,o,(o.tutar||0)-((o.iade&&o.iade.tutar)||0));});
      return;
    }
    hesaplaOdemeDersTarihleri(ogId,si.id).forEach(({od,tarihler})=>{
      if(!tarihler.length)return;
      const pay=(od.tutar||0)/tarihler.length;
      tarihler.forEach(d=>ekle(d.slice(0,7),ogId,od,pay));
    });
  });
  return harita;
}
function sinifNakitAyHaritasi(si){
  const harita={};
  const ekle=(ay,ogId,od,tutar,iade)=>{
    const h=harita[ay]||(harita[ay]={toplam:0,kalemler:[]});
    h.toplam+=tutar;
    const kl=h.kalemler.find(x=>x.odemeId===od.id&&!!x.iade===!!iade);
    if(kl)kl.tutar+=tutar;else h.kalemler.push({ogrenciId:ogId,odemeId:od.id,tutar,iade:!!iade});
  };
  S.odemeler.forEach(o=>{
    if(o.sinifId!==si.id)return;
    if(o.tarih)ekle(o.tarih.slice(0,7),o.ogrenciId,o,o.tutar||0,false);
    if(o.iade&&o.iade.tarih&&o.iade.tutar)ekle(o.iade.tarih.slice(0,7),o.ogrenciId,o,-o.iade.tutar,true);
  });
  return harita;
}
function ayBilgiHazirla(){
  _hodCache={};setTimeout(()=>{_hodCache=null;},0); // aynı çizim içinde ders-tarihi hesapları tekrar yapılmasın
  return S.siniflar.map(si=>{
    const h=sinifGelirAyHaritasi(si),n=sinifNakitAyHaritasi(si);
    const aylar=[...Object.keys(h).filter(k=>h[k].toplam>0.5),...Object.keys(n).filter(k=>Math.abs(n[k].toplam)>0.5)].sort();
    return{si,h,n,ilk:aylar[0]||null};
  });
}
// O ay ÖDEME GÜNÜ gelen (dönem bitişinin ertesi günü o ayda olan) asistan dönem ödemeleri toplamı
function sinifAsistanOdemeleriAyda(si,ay,aktifSay){
  const eg1=S.egitmenler.find(e=>e.id===si.egitmenId),eg2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  if(!((eg1&&!eg1.basEgitmen)||(eg2&&!eg2.basEgitmen&&(si.asistan2Pct||0)>0)))return{a1:0,a2:0};
  const [y,m]=ay.split('-').map(Number);
  const ds=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const i0=Math.max(0,sinifDonemIndex(si,ds(new Date(y,m-1,1)))-1),i1=sinifDonemIndex(si,ds(new Date(y,m,0)))+1;
  let a1=0,a2=0;
  for(let idx=i0;idx<=i1;idx++){
    const ar=sinifDonemAraligi(si,idx);const og=new Date(ar.bitis);og.setDate(og.getDate()+1);
    if(ds(og).slice(0,7)!==ay)continue;
    let d;try{d=sinifDonemPayHesapla(si,idx,aktifSay);}catch(e){continue;}
    if(!d)continue;a1+=d.asistanOdeme;a2+=d.asistan2Odeme;
  }
  return{a1,a2};
}
function sinifAyPayHesapla(si,ay,sinifGelir,pratikPay,gelecek,as){
  const egitmen=S.egitmenler.find(e=>e.id===si.egitmenId);
  const egitmen2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  const [y,m]=ay.split('-').map(Number);
  const kira=sinifKiraTarihte(si,ay+'-01'); // gelecek ayda da güncel kira geçerli (tarihçeye göre)
  const kalan=sinifGelir-(kira+pratikPay);            // eksi olabilir (zarar)
  let asistanOdeme=0,asistan2Odeme=0,asistanAd=null,asistan2Ad=null,basEgitmenKar=0,karPaylari;
  const ikiBasEgitmen=!!(egitmen&&egitmen.basEgitmen&&egitmen2&&egitmen2.basEgitmen);
  if(ikiBasEgitmen){
    const pay1=Math.round(kalan/2);
    karPaylari=[{egitmenId:egitmen.id,ad:egitmen.ad,tutar:pay1},{egitmenId:egitmen2.id,ad:egitmen2.ad,tutar:kalan-pay1}];
    basEgitmenKar=kalan;
  }else{
    // Asistan payı: 4 haftalık dönem ödemeleri; ödeme günü bu ayda olan dönemlerin toplamı
    if(egitmen&&!egitmen.basEgitmen){asistanAd=egitmen.ad;asistanOdeme=as.a1;}
    if(egitmen2&&(si.asistan2Pct||0)>0&&(!egitmen.basEgitmen||egitmen.basEgitmen)){if(egitmen2){asistan2Ad=egitmen2.ad;asistan2Odeme=as.a2;}}
    basEgitmenKar=kalan-asistanOdeme-asistan2Odeme;
    karPaylari=[{egitmenId:(egitmen&&egitmen.basEgitmen)?egitmen.id:null,ad:(egitmen&&egitmen.basEgitmen)?egitmen.ad:null,tutar:basEgitmenKar}];
  }
  return{si,egitmen,egitmen2,sinifGelir,iade:{toplam:0,kalemler:[]},kira,pratikPay,
    asistanOdeme,asistanAd,asistanPct:si.asistanPct||0,asistan2Odeme,asistan2Ad,asistan2Pct:si.asistan2Pct||0,
    ikiBasEgitmen,karPaylari,basEgitmenKar,donemIdx:ay,
    donemAralik:{bas:new Date(y,m-1,1),bitis:new Date(y,m,0)}};
}
// Asistan eğitmen ödemesi: sınıfın açılış tarihinden itibaren 4'er haftalık dönemlerle; dönem bitince (5. haftadan itibaren) ödenir.
// Eğitmen dönem ödemesi ödendi işaretlenirken tutar da saklanır; sonradan tutar değişirse (iade, geç ödeme, taşıma) fark gösterilir
function egDonemKisiTutar(siId,idx,egId){
  const si=S.siniflar.find(x=>x.id===siId);if(!si)return null;
  const aktifSay=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif').length;
  let d;try{d=sinifDonemPayHesapla(si,idx,aktifSay);}catch(e){return null;}
  if(!d)return null;
  if(d.egitmen&&d.egitmen.id===egId)return d.asistanOdeme;
  if(d.egitmen2&&d.egitmen2.id===egId)return d.asistan2Odeme;
  return null;
}
function egTutarFarklari(){
  const tut=(GIDER_AYARLARI&&GIDER_AYARLARI.egOdemeTutarlari)||{},ode=(GIDER_AYARLARI&&GIDER_AYARLARI.egOdemeler)||{};
  const out=[];
  Object.keys(tut).forEach(k=>{
    if(!ode[k])return;
    const p=k.split('|'),siId=p[0],idx=+p[1],egId=p[2];
    const si=S.siniflar.find(x=>x.id===siId);if(!si)return;
    const simdi=egDonemKisiTutar(siId,idx,egId);if(simdi===null)return;
    const odenen=Math.round(tut[k]),fark=Math.round(simdi)-odenen;
    if(Math.abs(fark)<1)return;
    const eg=S.egitmenler.find(e=>e.id===egId);
    out.push({k,siId,siAd:si.ad,idx,egId,ad:eg?eg.ad:'?',odenen,simdi:Math.round(simdi),fark});
  });
  return out;
}
function egFarkMetin(f){
  const tl=n=>Math.abs(n).toLocaleString(LC())+' ₺';
  return 'Ödendikten sonra tutar değişti: ödenen '+tl(f.odenen)+' → şimdi '+tl(f.simdi)+'. '+(f.fark<0?'Fazla ödenen '+tl(f.fark)+', bir sonraki dönem ödemesinden düşülür.':'Eksik ödenen '+tl(f.fark)+', bir sonraki dönem ödemesine eklenir.');
}
async function egTutarOnayla(k){
  const f=egTutarFarklari().find(x=>x.k===k);if(!f)return;
  const eski=GIDER_AYARLARI.egOdemeTutarlari||{},yeni=Object.assign({},eski);yeni[k]=f.simdi;
  GIDER_AYARLARI.egOdemeTutarlari=yeni;try{renderGiderRapor();}catch(e){}
  try{await db.collection('ayarlar').doc(giderDocId()).update({egOdemeTutarlari:yeni});}
  catch(e){GIDER_AYARLARI.egOdemeTutarlari=eski;try{renderGiderRapor();}catch(e2){}showToast('Kaydedilemedi, tekrar deneyin');}
}
function egDonemBlokHtml(si,ay){
  const eg1=S.egitmenler.find(e=>e.id===si.egitmenId),eg2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  const asist=[eg1,eg2].filter((e,i)=>e&&!e.basEgitmen&&(i===0||(si.asistan2Pct||0)>0));
  if(!asist.length)return '';
  const [y,m]=ay.split('-').map(Number);
  const ds=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const i1=Math.max(0,sinifDonemIndex(si,ds(new Date(y,m-1,1)))-1),i2=Math.max(0,sinifDonemIndex(si,ds(new Date(y,m,0))));
  const aktifSay=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif').length;
  const fmt=dt=>dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});
  let h='',kiraNot='';
  for(let idx=i1;idx<=i2;idx++){
    let d;try{d=sinifDonemPayHesapla(si,idx,aktifSay);}catch(e){continue;}
    if(!d)continue;
    const odemeGunu=new Date(d.donemAralik.bitis);odemeGunu.setDate(odemeGunu.getDate()+1);
    if(ds(odemeGunu).slice(0,7)!==ay)continue; // yalnız ödeme günü bu ayda olan dönemler
    const _aylikKira=sinifKiraTarihte(si,ds(d.donemAralik.bas));
    kiraNot+=`<div style="font-size:10.5px;color:var(--text3);margin:2px 0;">${idx+1}. dönemde düşülen: kira <b>${d.kira.toLocaleString(LC())} ₺</b> (aylık ${_aylikKira.toLocaleString(LC())} × 12 ÷ 13) + pratik payı <b>${d.pratikPay.toLocaleString(LC())} ₺</b></div>`;
    [[d.egitmen,d.asistanOdeme],[d.egitmen2,d.asistan2Odeme]].forEach(([eg,tutar])=>{
      if(!eg||eg.basEgitmen||!(tutar>0))return;
      h+=`<div class="gider-satir${egSatirSinif(si.id,idx,eg.id,d.donemAralik.bitis,tutar)}" style="font-size:12px;">
        <span style="color:var(--text2);">👤 ${eg.ad} · ${idx+1}. dönem ödemesi<br><span style="font-size:10.5px;color:var(--text3);">${fmt(d.donemAralik.bas)} – ${fmt(d.donemAralik.bitis)} · ödeme: ${fmt(odemeGunu)}'den itibaren</span></span>
        <span style="display:flex;align-items:center;gap:8px;"><span style="font-weight:600;">${tutar.toLocaleString(LC())} ₺</span>${egSatirTik(si.id,idx,eg.id,d.donemAralik.bitis,tutar)}</span>
      </div>`;
      {const _f=egTutarFarklari().find(x=>x.siId===si.id&&x.idx===idx&&x.egId===eg.id);
       if(_f)h+=`<div style="font-size:10.5px;color:var(--amber);margin:-2px 0 6px;line-height:1.4;">⚠ ${egFarkMetin(_f)} <button type="button" class="btn btn-sm btn-ghost" style="padding:1px 8px;font-size:10.5px;" onclick="egTutarOnayla('${_f.k}')">Not edildi</button></div>`;}
    });
  }
  return h?`<div style="margin:6px 0;padding:6px 8px;border:1px dashed var(--border2);border-radius:8px;"><div style="font-size:10.5px;color:var(--text3);margin-bottom:2px;">Eğitmen ödemesi — 4 haftalık dönemlerle (sınıf açılış tarihinden)</div><div style="font-size:10px;color:var(--text3);margin-bottom:4px;line-height:1.4;">ℹ️ Asistan payı, kira ve pratik payı düşülmeden önceki gelirin yüzdesidir; kalan para yetmezse kalan kadarı ödenir. Dönem kirası = aylık kira × 12 ÷ 13 (yılda 12 kira, 13 dönem).</div>${kiraNot}${h}</div>`:'';
}
function sonrakiAyKey(ay){const [y,m]=ay.split('-').map(Number);return ayKey(m===12?y+1:y,m===12?1:m+1);}
function ayDevamMi(ay){const s=simdikiZaman();return ay===ayKey(s.getFullYear(),s.getMonth()+1);}
// Dönemi henüz bitmemiş (devam eden) asistan payları: giderlere dönem bitince yazılır, ama para şimdiden ayrılmalı
function asistanBirikenHtml(){
  const aktifler=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif');
  const bugun=bugunTarih();
  const fmt=dt=>dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});
  const satirlar=[];let top=0;
  aktifler.forEach(si=>{
    const eg1=S.egitmenler.find(e=>e.id===si.egitmenId),eg2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
    if(!((eg1&&!eg1.basEgitmen)||(eg2&&!eg2.basEgitmen&&(si.asistan2Pct||0)>0)))return;
    let idx;try{idx=sinifGuncelDonemIndex(si);}catch(e){return;}
    if(idx<0)return;
    let d;try{d=sinifDonemPayHesapla(si,idx,aktifler.length);}catch(e){return;}
    if(!d)return;
    const tutar=d.asistanOdeme+d.asistan2Odeme;
    if(!(tutar>0))return;
    const bitisStr=d.donemAralik.bitis.getFullYear()+'-'+String(d.donemAralik.bitis.getMonth()+1).padStart(2,'0')+'-'+String(d.donemAralik.bitis.getDate()).padStart(2,'0');
    if(bitisStr<bugun)return; // bitmiş dönem zaten gider yazıldı
    const odeme=new Date(d.donemAralik.bitis);odeme.setDate(odeme.getDate()+1);
    if(odeme.getFullYear()+'-'+String(odeme.getMonth()+1).padStart(2,'0')<=bugun.slice(0,7))return; // ödeme günü bu ay: bu ayın giderinde
    top+=tutar;satirlar.push({ad:si.ad,tutar,odeme:fmt(odeme),no:idx+1});
  });
  if(!(top>0))return '';
  return `<div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--amberbg),transparent);border:1px solid #fbbf2440;margin-bottom:10px;">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
      <div style="font-size:13px;font-weight:700;">🧑‍🏫 Biriken asistan payı</div>
      <div style="font-size:16px;font-weight:700;color:var(--amber);">${top.toLocaleString(LC())} ₺</div>
    </div>
    <div style="font-size:10.5px;color:var(--text3);margin:3px 0 6px;line-height:1.4;">Ödeme günü sonraki aylara düşüyor, o ayın giderine yazılır. Bu para eğitmenlere ödenmek üzere şimdiden ayrılmalı (dersler verildikçe artar). Para şimdiden ayrılmalı (şu ana kadarki hesap, dersler verildikçe artar).</div>
    ${satirlar.map(x=>`<div class="gider-satir" style="font-size:12px;"><span style="color:var(--text2);">${x.ad} · ${x.no}. dönem<br><span style="font-size:10.5px;color:var(--text3);">ödeme: ${x.odeme}'den itibaren</span></span><span style="font-weight:600;">${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
  </div>`;
}
// Bir takvim ayının tüm gelir/gider tablosu — Ana Sayfa, Aylık Gelir, Gider Raporu, Trend hep bunu kullanır
function ayHesapla(ay,bilgi){
  bilgi=bilgi||ayBilgiHazirla();
  const simdi=simdikiZaman();
  const curAy=ayKey(simdi.getFullYear(),simdi.getMonth()+1);
  const ayBas=ay+'-01';
  const gelecek=ay>curAy;
  const aktifSay=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif').length;
  const kayit=bilgi.map(b=>({b,n:Math.round((b.n[ay]&&b.n[ay].toplam)||0),hak:Math.round((b.h[ay]&&b.h[ay].toplam)||0),as:sinifAsistanOdemeleriAyda(b.si,ay,aktifSay)}));
  const dahil=kayit.filter(x=>{
    if(x.n!==0||(x.as.a1+x.as.a2)>0)return true;
    return (x.b.si.durum||'aktif')!=='pasif'&&x.b.ilk&&x.b.ilk<=curAy&&x.b.ilk<=ay; // çalışan sınıfın kirası, tahsilat olmasa da işler
  });
  const pratikToplam=dahil.length?pratikKiraAyToplami(ayBas):0;
  const taban=dahil.length?Math.floor(pratikToplam/dahil.length):0,artan=dahil.length?pratikToplam-taban*dahil.length:0;
  const siniflar=dahil.map((x,i)=>{
    const d=sinifAyPayHesapla(x.b.si,ay,x.n,taban+(i<artan?1:0),gelecek,x.as);
    d.kalemler=(x.b.n[ay]&&x.b.n[ay].kalemler)||[];
    d.hakedis=Math.round((x.b.h[ay]&&x.b.h[ay].toplam)||0);
    return d;
  });
  const hakedisGrup=bilgi.reduce((s,b)=>s+Math.round((b.h[ay]&&b.h[ay].toplam)||0),0);
  const ozelKalemler=ozelGelirKalemleri().filter(p=>p.tarih&&p.tarih.slice(0,7)===ay);
  const ozelGelir=ozelKalemler.reduce((s,p)=>s+(p.tutar||0),0);
  const ozelIlk=ozelGelirKalemleri().reduce((mm,p)=>(p.tarih&&(!mm||p.tarih.slice(0,7)<mm))?p.tarih.slice(0,7):mm,null);
  const ozelStudyoKira=(ozelGelir>0||(ozelIlk&&ozelIlk<=curAy&&ozelIlk<=ay))?ozelStudyoKiraTarihte(ayBas):0;
  const ozelKom=ozelKomisyonPayToplam(ay);
  const grupGelir=siniflar.reduce((s,d)=>s+d.sinifGelir,0);
  const kira=siniflar.reduce((s,d)=>s+d.kira,0);
  const pratik=siniflar.reduce((s,d)=>s+d.pratikPay,0);
  const asistan=siniflar.reduce((s,d)=>s+d.asistanOdeme+d.asistan2Odeme,0);
  const toplamGelir=grupGelir+ozelGelir;
  const toplamGider=kira+pratik+asistan+ozelKom+ozelStudyoKira;
  return{ay,gelecek,siniflar,grupGelir,ozelGelir,toplamGelir,hakedis:hakedisGrup+ozelGelir,kira,pratik,asistan,ozelKom,ozelStudyoKira,toplamGider,net:toplamGelir-toplamGider};
}

"""

_ESKI_KULLANILMIYOR = r"""function egOdemeBekleyenler(){
  const sonuc=[];
  if(!GIDER_AYARLARI_YUKLENDI)return sonuc;
  const simdi=simdikiZaman();
  const curAy=ayKey(simdi.getFullYear(),simdi.getMonth()+1);
  const bilgi=ayBilgiHazirla();
  for(let ay=EG_ODEME_BASLANGIC.slice(0,7);ay<curAy;ay=sonrakiAyKey(ay)){
    const h=ayHesapla(ay,bilgi);
    h.siniflar.forEach(d=>{
      const kisiler=[];
      if(d.egitmen&&!d.egitmen.basEgitmen&&d.asistanOdeme>0)kisiler.push({egId:d.egitmen.id,ad:d.egitmen.ad,tutar:d.asistanOdeme});
      if(d.egitmen2&&!d.egitmen2.basEgitmen&&d.asistan2Odeme>0)kisiler.push({egId:d.egitmen2.id,ad:d.egitmen2.ad,tutar:d.asistan2Odeme});
      if(!kisiler.length)return;
      kisiler.forEach(k=>{k.odendi=egOdemeYapildiMi(d.si.id,ay,k.egId);});
      if(kisiler.every(k=>k.odendi))return;
      sonuc.push({siId:d.si.id,siAd:d.si.ad,idx:ay,bas:d.donemAralik.bas,bitis:d.donemAralik.bitis,kisiler});
    });
  }
  return sonuc;
}
"""

def uygula(s):
    def say(eski,adet=1):
        if s.count(eski)!=adet:
            raise SystemExit('YAMA HATASI: %d eşleşme (beklenen %d): %s'%(s.count(eski),adet,eski[:80]))
    def degistir(eski,yeni):
        nonlocal s
        say(eski); s=s.replace(eski,yeni)
    def aralik(bas,son,yeni,sonuDahil=False):
        nonlocal s
        say(bas); i=s.index(bas)
        j=s.index(son,i+len(bas)) if son else None
        if son is not None and s.count(son)<1: raise SystemExit('YAMA HATASI: bitiş yok '+son[:60])
        if sonuDahil: j+=len(son)
        s=s[:i]+yeni+s[j:]

    # 0) ders-tarihi hesabı için kısa ömürlü önbellek (aynı çizim içinde)
    degistir("function hesaplaOdemeDersTarihleri(ogId,siId,iadeUygula=true){",
      "function hesaplaOdemeDersTarihleri(ogId,siId,iadeUygula=true){\n  if(typeof _hodCache!=='undefined'&&_hodCache){const _k=ogId+'|'+siId+'|'+iadeUygula;return _hodCache[_k]||(_hodCache[_k]=_hodAsil(ogId,siId,iadeUygula));}\n  return _hodAsil(ogId,siId,iadeUygula);\n}\nfunction _hodAsil(ogId,siId,iadeUygula=true){")

    # 1) yeni fonksiyonlar
    degistir("function openKayitIslem(siId,kayitId){",YENI_FONKSIYONLAR+"function openKayitIslem(siId,kayitId){")

    # 2) Asistan eğitmen ödemesi 4 haftalık dönemle (açılış tarihinden) yapılır: mevcut dönem bazlı bekleyen/tik sistemi AYNEN kalır.
    #    Aylık kartta ödeme satırları (tiksiz) kalkar; yerine o ayla kesişen DÖNEMLER ve tikleri gösterilir.
    degistir("${egSatirSinif(d.si.id,d.donemIdx,d.egitmen.id,d.donemAralik.bitis,d.asistanOdeme)}","")
    degistir("${egSatirTik(d.si.id,d.donemIdx,d.egitmen.id,d.donemAralik.bitis,d.asistanOdeme)}","")
    degistir("${d.egitmen2?egSatirSinif(d.si.id,d.donemIdx,d.egitmen2.id,d.donemAralik.bitis,d.asistan2Odeme):''}","")
    degistir("${d.egitmen2?egSatirTik(d.si.id,d.donemIdx,d.egitmen2.id,d.donemAralik.bitis,d.asistan2Odeme):''}","")
    degistir("        ${d.iade&&d.iade.toplam>0?`","        ${egDonemBlokHtml(d.si,buAyKey)}\n        ${d.iade&&d.iade.toplam>0?`")

    # 2b) Dönem (28 gün) hesabında kira: yıllık kiraya göre orantılı = aylık kira x 12 / 13 (yılda 13 dönem, 12 kira)
    degistir("  const kira=sinifKiraTarihte(si,donemBasStr);","  const kira=Math.round(sinifKiraTarihte(si,donemBasStr)*12/13); // dönem kirası = aylık kira × 12 ÷ 13")

    # 2c) Eğitmen ödeme uyarısı: TÜM geçmiş dönemler (başlangıç sınırı ve son 6 dönem sınırı kalktı)
    degistir("if(bitisStr>=bugun||bitisStr<EG_ODEME_BASLANGIC)continue;","if(bitisStr>=bugun)continue;")
    degistir("for(let idx=Math.max(0,guncel-6);idx<guncel;idx++){","for(let idx=0;idx<guncel;idx++){")

    # 2d) Gelir & Gider ana ekranındaki "Sınıf Detayları" kartında gecikme süresi
    degistir("  document.querySelectorAll('.gg-card.gg-sinif').forEach(b=>{b.classList.toggle('eg-uyari',n>0);const r=b.querySelector('.eg-rozet');if(r)r.textContent=n>0?'!':'';});",
r"""  document.querySelectorAll('.gg-card.gg-sinif').forEach(b=>{b.classList.toggle('eg-uyari',n>0);const r=b.querySelector('.eg-rozet');if(r)r.textContent=n>0?'!':'';
    let g=b.querySelector('.eg-gecikme');if(!g){const alt=b.querySelector('.eg-alt');if(!alt)return;g=document.createElement('div');g.className='eg-gecikme';g.style.cssText='margin-top:2px;font-size:11.5px;font-weight:600;line-height:1.3;color:#e11d2e;';alt.insertAdjacentElement('afterend',g);}
    if(!(n>0)){g.style.display='none';g.textContent='';return;}
    const bg=new Date(bugunTarih()+'T00:00:00');let enEski=0;
    EG_BEKLEYEN.forEach(x=>{const od=new Date(x.bitis);od.setHours(0,0,0,0);od.setDate(od.getDate()+1);enEski=Math.max(enEski,Math.round((bg-od)/86400000));});
    g.style.display='block';g.textContent=enEski>0?('En eski ödeme '+enEski+' gün gecikmiş'):'Ödeme günü bugün';
  });""")

    # 3) Ana Sayfa
    aralik("  const grupToplam=S.odemeler.filter(","  const fmt=v=>v>=1000?Math.round(v/1000)+'K':(Math.round(v)||'0');",
           "  const _ah=ayHesapla(bk,ayBilgiHazirla());\n  const total=_ah.toplamGelir;\n  const netTotal=_ah.net;\n")

    # 4) Aylık Gelir sayfası
    aralik("function renderGelir(){\n  const el=document.getElementById('gelir-content');\n  // Grup ödemeleri\n","  const sirali=Object.entries(ayMap)",
r"""function renderGelir(){
  const el=document.getElementById('gelir-content');
  // Gelir = o ay KASAYA GİREN para. Ay listesi: tahsilat olan aylar.
  const _ayB=ayBilgiHazirla();
  const ayMap={};
  const aySet=new Set();
  _ayB.forEach(b=>Object.keys(b.n).forEach(k=>{if(Math.abs(b.n[k].toplam)>0.5)aySet.add(k);}));
  ozelGelirKalemleri().forEach(p=>{if(p.tarih)aySet.add(p.tarih.slice(0,7));});
  aySet.forEach(key=>{
    const hs=ayHesapla(key,_ayB);
    const gruplar={};let adet=0;
    const _devam=ayDevamMi(key);
    hs.siniflar.forEach(d=>{if(d.sinifGelir!==0||_devam){gruplar[d.si.ad]=d.sinifGelir;adet+=d.kalemler.filter(x=>!x.iade).length;}});
    ayMap[key]={toplam:hs.toplamGelir,adet,gruplar,ozel:[],hesap:hs};
  });
  ozelGelirKalemleri().forEach(p=>{
    if(!p.tarih)return;
    const k=p.tarih.slice(0,7);
    const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);
    if(!ayMap[k])return;
    ayMap[k].adet++;
    ayMap[k].ozel.push({ad:og?og.ad+' '+(og.soyad||''):'?',tutar:p.tutar||0,ogrenciId:p.ogrenciId,paketId:p.id,egitmenIds:p.egitmenIds||[]});
  });
  if(!Object.keys(ayMap).length){el.innerHTML='<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">'+t('henuz_odeme_kaydi_yok')+'</div></div>';return;}
""")
    aralik("    // Bu ay net: brüt - bu ayda geçerli olan kira - bu ayın asistan gideri\n","    const gruplar=v.gruplar||{};",
           "    const ayNet=v.hesap.net;\n")
    aralik("          const siOd=si?S.odemeler.filter(o=>{","          }):[];\n",
r"""          const _sd=si?v.hesap.siniflar.find(x=>x.si.id===si.id):null;
          const siOd=_sd?_sd.kalemler.map(kl=>{const po=S.odemeler.find(x=>x.id===kl.odemeId)||{};return{id:kl.odemeId,ogrenciId:kl.ogrenciId,sinifId:si.id,yontem:kl.iade?'↩ İade':po.yontem,tutar:Math.round(kl.tutar)};}):[];
""",sonuDahil=True)
    # 4h) Ödendi tikinde tutar saklanır (egOdemeTutarlari) + farklar Veri Kontrolü'nde
    degistir("  if(yapildi)yeni[k]=Date.now();else delete yeni[k];\n  GIDER_AYARLARI.egOdemeler=yeni;",
             "  const eskiT=GIDER_AYARLARI.egOdemeTutarlari||{},yeniT=Object.assign({},eskiT);\n  if(yapildi){yeni[k]=Date.now();const _tt=egDonemKisiTutar(siId,idx,egId);if(_tt!==null)yeniT[k]=Math.round(_tt);}else{delete yeni[k];delete yeniT[k];}\n  GIDER_AYARLARI.egOdemeler=yeni;GIDER_AYARLARI.egOdemeTutarlari=yeniT;")
    degistir("await db.collection('ayarlar').doc(giderDocId()).update({egOdemeler:yeni});","await db.collection('ayarlar').doc(giderDocId()).update({egOdemeler:yeni,egOdemeTutarlari:yeniT});")
    degistir("GIDER_AYARLARI.egOdemeler=eski;egBildirimGuncelle();","GIDER_AYARLARI.egOdemeler=eski;GIDER_AYARLARI.egOdemeTutarlari=eskiT;egBildirimGuncelle();")
    degistir("  if(GIDER_AYARLARI.egOdemeler)veri.egOdemeler=GIDER_AYARLARI.egOdemeler;","  if(GIDER_AYARLARI.egOdemeler)veri.egOdemeler=GIDER_AYARLARI.egOdemeler;\n  if(GIDER_AYARLARI.egOdemeTutarlari)veri.egOdemeTutarlari=GIDER_AYARLARI.egOdemeTutarlari;")
    degistir("ayniAd:[],yetim:[]};","ayniAd:[],yetim:[],egTutar:[]};")
    degistir("  return r;\n}\n// Aynı öğrencinin aynı sınıftaki tekrarlı kayıtlarını",
             "  try{egTutarFarklari().forEach(f=>r.egTutar.push({ad:f.ad,sinif:f.siAd+' · '+(f.idx+1)+'. dönem',not:egFarkMetin(f)}));}catch(e){}\n  return r;\n}\n// Aynı öğrencinin aynı sınıftaki tekrarlı kayıtlarını")
    degistir("    ['ayniAd','Aynı ad-soyadda birden fazla öğrenci'",
             "    ['egTutar','Eğitmen ödemesi: ödendikten sonra tutarı değişen dönem','Tik atıldığı andaki tutar ile şimdiki hesap farklı (iade, geç gelen ödeme, öğrenci taşıması ya da aktif sınıf sayısı değişimi). Fark bir sonraki dönem ödemesinde düşülür ya da eklenir; Gider Raporu\\'ndaki dönem satırından \"Not edildi\" ile kapatılır.','var(--amber)'],\n    ['ayniAd','Aynı ad-soyadda birden fazla öğrenci'")

    # 4i) −0 yazılmasın
    degistir("\">−${toplamKira.toLocaleString(LC())} ₺","\">${toplamKira>0?'−':''}${toplamKira.toLocaleString(LC())} ₺")
    degistir("\">−${toplamKira+toplamPratikKira+toplamAsistanOdeme+toplamOzelKomisyon+ozelStudyoKira>0?","\">${toplamKira+toplamPratikKira+toplamAsistanOdeme+toplamOzelKomisyon+ozelStudyoKira>0?'−':''}${toplamKira+toplamPratikKira+toplamAsistanOdeme+toplamOzelKomisyon+ozelStudyoKira>0?")

    # 4d) Gider satırları 0 olsa da kalsın (ay değişince sayfa kaymasın)
    degistir("${toplamPratikKira>0?`<div class=\"gider-satir\">","${true?`<div class=\"gider-satir\">")
    degistir("${toplamOzelKomisyon>0?`<div class=\"gider-satir\">","${true?`<div class=\"gider-satir\">")
    degistir("${ozelStudyoKira>0?`<div class=\"gider-satir\">","${true?`<div class=\"gider-satir\">")

    for _v in ('toplamPratikKira','toplamOzelKomisyon','ozelStudyoKira'):
        degistir(">−${%s.toLocaleString(LC())} ₺</span></div>`:''}"%_v, ">${%s>0?'−':''}${%s.toLocaleString(LC())} ₺</span></div>`:''}"%(_v,_v))
    degistir(".gider-ay-ad{flex:1;",
      ".gg-baslik-seridi{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 52px 9px 14px;margin:0 0 10px;border-radius:12px;background:linear-gradient(135deg,#d9ac5226,#d9ac520d);border:1px solid #d9ac5299;box-shadow:inset 0 0 0 1px #d9ac5218;}\n.gg-baslik-seridi .gg-bs-sol{font-size:13px;font-weight:800;letter-spacing:.02em;color:#f0cd7a;}\n.gg-baslik-seridi .gg-bs-sag{text-align:right;line-height:1.25;}\n.gg-baslik-seridi .gg-bs-sag b{display:block;font-size:13px;font-weight:800;color:#f0cd7a;}\n.gg-baslik-seridi .gg-bs-sag i{display:block;font-style:normal;font-size:10.5px;font-weight:600;color:#d9ac52bb;}\n:root[data-acik=\"1\"] .gg-baslik-seridi{background:linear-gradient(135deg,#9a6f1c26,#9a6f1c0d);border-color:#9a6f1c99;}\n:root[data-acik=\"1\"] .gg-baslik-seridi .gg-bs-sol,:root[data-acik=\"1\"] .gg-baslik-seridi .gg-bs-sag b{color:#6b4710;}\n:root[data-acik=\"1\"] .gg-baslik-seridi .gg-bs-sag i{color:#9a6f1ccc;}\n.gider-ay-ad{flex:1;")
    # 4e) Özel ders gruplarına net (gelir − stüdyo kirası payı − eğitmen payı)
    degistir("            const grpAcik=GELIR_ACIK.has(key+'_ozel_'+grp.id);",
r"""            const grpAcik=GELIR_ACIK.has(key+'_ozel_'+grp.id);
            const _oh=v.hesap;
            const _kiraPay=(satirlar.length===1)?_oh.ozelStudyoKira:0; // kira bölünmez: tek özel ders grubu varsa düşülür, birden fazlaysa ayrı satırda gösterilir
            const _komPay=grp.items.reduce((s,o)=>{const pk=ozelGelirKalemleri().find(x=>x.id===o.paketId);const k=pk?ozelKalemKomisyon(pk):null;return s+(k?k.pay:0);},0);
            const _ozNet=grpToplam-_kiraPay-_komPay;""")
    degistir("'<span>✦ '+grp.baslik+'</span>'+","'<div style=\"min-width:0;flex:1 1 auto;\"><div style=\"display:flex;align-items:baseline;gap:6px;min-width:0;\"><span style=\"overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">✦ '+grp.baslik+'</span><span style=\"font-size:11px;color:var(--text3);flex:none;white-space:nowrap;\">'+grp.items.length+' '+t('odeme')+'</span></div><div style=\"display:grid;grid-template-columns:116px 116px;column-gap:6px;margin-top:4px;\"><span style=\"display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,'+(grpToplam<0?srRenk(grpToplam):'var(--text)')+' 38%,transparent);background:color-mix(in srgb,'+(grpToplam<0?srRenk(grpToplam):'var(--text)')+' 12%,transparent);\"><span style=\"color:var(--text3);\">Brüt</span><span style=\"color:'+(grpToplam<0?srRenk(grpToplam):'var(--text)')+';font-weight:600;\">'+grpToplam.toLocaleString(LC())+' ₺</span></span><span style=\"display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,'+srRenk(_ozNet)+' 38%,transparent);background:color-mix(in srgb,'+srRenk(_ozNet)+' 12%,transparent);\"><span style=\"color:var(--text3);\">Net</span><span style=\"color:'+srRenk(_ozNet)+';font-weight:600;\">'+_ozNet.toLocaleString(LC())+' ₺</span></span></div></div>'+")
    degistir("'<span style=\"color:'+srRenk(grpToplam)+';font-weight:600;\">'+grpToplam.toLocaleString(LC())+' ₺</span>'+","''+")

    degistir("          }).join('');\n        })():''}",
             "          }).join('')+((satirlar.length>1&&v.hesap.ozelStudyoKira>0)?'<div style=\"display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text3);padding:6px 2px 2px;\"><span>🎓 Özel ders stüdyo kirası (bölünmez)</span><span style=\"color:var(--sr-neg);font-weight:600;\">−'+v.hesap.ozelStudyoKira.toLocaleString(LC())+' ₺</span></div>':'');\n        })():''}")
    # 4c) Ay seçici şeridi daha belirgin (Gider Raporu + Sınıf Detayları)
    degistir(".gider-ay-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0 16px;}",
             ".gider-ay-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:4px 0 14px;padding:8px;border-radius:22px;background:linear-gradient(135deg,#d9ac5233,#d9ac5214);border:1.5px solid #d9ac52cc;box-shadow:0 4px 16px -6px #d9ac5299,inset 0 0 0 1px #d9ac5226;}\n:root[data-acik=\"1\"] .gider-ay-nav{background:linear-gradient(135deg,#9a6f1c2e,#9a6f1c12);border-color:#9a6f1cb8;box-shadow:0 4px 14px -6px #9a6f1c80;}")
    degistir(".gider-ay-ad{flex:1;text-align:center;font-size:15px;font-weight:700;padding-top:6px;}",
             ".gider-ay-ad{flex:1;text-align:center;font-size:20px;font-weight:800;letter-spacing:.01em;line-height:38px;color:#f0cd7a;}\n:root[data-acik=\"1\"] .gider-ay-ad{color:#6b4710;}")
    degistir(".gider-ay-nav .btn{width:76px;height:38px;padding:0;font-size:20px;",
             ".gider-ay-nav .btn{width:64px;height:38px;padding:0;font-size:22px;font-weight:700;")

    # 4b) Sınıf satırına net (gelir − kira − pratik payı − asistan payı), tek satırda, kart büyümeden
    degistir("          const sinifId=key+'_'+siAd.replace(/['\"]/g,'');",
             "          const _net=_sd?(_sd.sinifGelir-_sd.kira-_sd.pratikPay-_sd.asistanOdeme-_sd.asistan2Odeme):null;\n          const sinifId=key+'_'+siAd.replace(/['\"]/g,'');")
    degistir("""              '<span>'+siAd+'</span>'+
              '<div style="display:flex;align-items:center;gap:6px;">'+
                '<span style="color:'+srRenk(siToplam)+';font-weight:600;">'+siToplam.toLocaleString(LC())+' ₺</span>'+""",
             """              '<div style="min-width:0;flex:1 1 auto;"><div style="display:flex;align-items:baseline;gap:6px;min-width:0;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'+siAd+'</span><span style="font-size:11px;color:var(--text3);flex:none;white-space:nowrap;">'+siOd.filter(x=>x.yontem!=='↩ İade').length+' '+t('odeme')+'</span></div><div style="display:grid;grid-template-columns:116px 116px;column-gap:6px;margin-top:4px;"><span style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,'+(siToplam<0?srRenk(siToplam):'var(--text)')+' 38%,transparent);background:color-mix(in srgb,'+(siToplam<0?srRenk(siToplam):'var(--text)')+' 12%,transparent);"><span style="color:var(--text3);">Brüt</span><span style="color:'+(siToplam<0?srRenk(siToplam):'var(--text)')+';font-weight:600;">'+siToplam.toLocaleString(LC())+' ₺</span></span><span style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,'+srRenk(_net===null?0:_net)+' 38%,transparent);background:color-mix(in srgb,'+srRenk(_net===null?0:_net)+' 12%,transparent);"><span style="color:var(--text3);">Net</span><span style="color:'+srRenk(_net===null?0:_net)+';font-weight:600;">'+(_net===null?0:_net).toLocaleString(LC())+' ₺</span></span></div></div>'+
              '<div style="display:flex;align-items:center;gap:6px;flex:none;white-space:nowrap;">'+""")

    degistir('''<span style="font-size:16px;color:${srRenk(ayNet)};${ayNet<0?'font-weight:700;':'font-weight:600;'}">${t('lbl_net')}: ${ayNet.toLocaleString(LC())} ₺</span>''',
             '''<span style="font-size:16px;color:${srRenk(ayNet)};${ayNet<0?'font-weight:700;':'font-weight:600;'}">${t('lbl_net')}: ${ayNet.toLocaleString(LC())} ₺</span>''')
    degistir('<span class="gelir-adet">${v.adet} ${t(\'odeme\')}</span>','<span class="gelir-adet">${v.adet} ${t(\'odeme\')}</span>${ayDevamMi(key)?\'<span style="font-size:10.5px;color:var(--amber);font-weight:600;">● ay devam ediyor</span>\':\'\'}${v.hesap.gelecek?\'<span style="font-size:10.5px;color:var(--cyan);font-weight:600;">● gelecek ay · önceden alınan</span>\':\'\'}')
    degistir("  let html='<div>';\n  sirali.forEach(([key,v])=>{",
             "  let html='<div><div style=\"font-size:11px;color:var(--text3);background:var(--surface2);border-radius:8px;padding:8px 10px;margin-bottom:10px;line-height:1.5;\">ℹ️ Gelir, ödemenin <b>yapıldığı ay</b> yazılır (kasaya giren para; iade, iade edildiği aydan düşer). Kira aylıktır; asistan payı, ödemesinin yapıldığı (4 haftalık dönem bittiği) ay gider yazılır.</div>';\n  sirali.forEach(([key,v])=>{")

    # 4f) Brüt rakamlar beyaz (yalnız eksi/iade kırmızı kalır); net renkli
    degistir("'<span style=\"color:'+srRenk(od.tutar||0)+';font-size:13px;font-weight:600;\">'","'<span style=\"color:'+((od.tutar||0)<0?srRenk(od.tutar):'var(--text)')+';font-size:13px;font-weight:600;\">'")
    degistir("'<span style=\"color:'+srRenk(o.tutar||0)+';font-size:13px;font-weight:600;\">'","'<span style=\"color:'+((o.tutar||0)<0?srRenk(o.tutar):'var(--text)')+';font-size:13px;font-weight:600;\">'")

    # 5) Gider Raporu
    aralik("  // ── Gelir ─────────────────────────────────────────────\n","  // ── Sınıf bazlı hesaplama",
r"""  // ── Gelir (o ay kasaya giren) ──────
  const _ayB=ayBilgiHazirla();
  const _ah=ayHesapla(buAyKey,_ayB);
  const grupGelir=_ah.grupGelir;
  const ozelGelir=_ah.ozelGelir;
  const toplamGelir=_ah.toplamGelir;

""")
    aralik("  const sinifDetaylar=[];\n","  // Gider Raporu'nda sınıflar gün ve saate göre dizilir",
r"""  const _aktifler=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif');
  const sinifDetaylar=_ah.siniflar.map(d=>{d.idx=Math.max(0,_aktifler.indexOf(d.si));return d;});
""")
    degistir("  const ozelStudyoKira=ozelStudyoKiraTarihte(buAyKey+'-01');\n  const netKar=Object.values(basEgitmenKarMap).reduce((s,v)=>s+v,0)-ozelStudyoKira;",
             "  const ozelStudyoKira=_ah.ozelStudyoKira;\n  const netKar=_ah.net; // = Toplam Gelir − Toplam Gider")
    degistir("${t('toplam_gelir_kira_asistan')}","Toplam Gelir − Toplam Gider")
    degistir("${t('x_gelir_not')}</div>`;","ℹ Sınıf gelirleri, o ay <b>kasaya giren paradır</b> (ödeme tarihine göre). Kira aylıktır. Asistan payı, ödemesinin yapıldığı (4 haftalık dönem bittiği) ay gider yazılır. Gelir giderleri karşılamıyorsa fark <b>zarar</b> olarak eksi gösterilir.</div><div class=\"gg-baslik-seridi\"><span class=\"gg-bs-sol\">Sınıf · Eğitmen</span><span class=\"gg-bs-sag\"><b>Alınan ödeme</b><i>${ayLabel_}</i></span></div>`;")
    aralik("        <div style=\"display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:2px;margin-top:10px;\">\n          <button class=\"${EG_BEKLEYEN","</span></div>\n\n        ${isAsistan?`",
           "        <div style=\"text-align:center;font-size:11px;color:var(--text2);font-weight:600;margin:10px 0 8px;\">${ayLabel_}</div>\n\n        ${isAsistan?`",sonuDahil=True)
    degistir("        ${(d.basEgitmenKar===0&&!d.ikiBasEgitmen)?(()=>{",
             "        ${(d.basEgitmenKar<0&&!d.ikiBasEgitmen)?'<div style=\"font-size:10.5px;color:var(--sr-neg);margin:2px 0 0;line-height:1.4;\">⚠ Bu ay sınıf geliri kira + pratik payını karşılamadı; fark zarar olarak yazıldı.</div>':''}\n        ${(d.basEgitmenKar===0&&!d.ikiBasEgitmen)?(()=>{")
    degistir("Buradaki dönemler <b>sınıfın açılış tarihine</b> göre hesaplanır (kira, asistan ve eğitmen payı bu takvimle bölünür). Öğrenci ödeme kartlarındaki dönem numaraları öğrencinin kendi paket sırasına göre olduğundan farklı görünebilir.",
             "Bu raporda her şey <b>takvim ayına</b> göre hesaplanır: gelir o ay kasaya giren paradır, kira aylıktır. Asistan payı, 4 haftalık dönem ödemesinin yapıldığı ay gider yazılır (sınıf açılış tarihinden başlayan dönemler). Ödeme takvimi sınıf kartındadır.")

    degistir("        ${isAsistan?`\n        <div class=\"gider-satir\" style=\"font-size:12px;\">","        ${false?`\n        <div class=\"gider-satir\" style=\"font-size:12px;\">")
    degistir("        ${d.asistan2Ad?`\n","        ${false?`\n")
    degistir("d.asistanOdeme===0&&d.asistanPct<100?","false?")
    degistir("d.asistan2Odeme===0&&d.asistan2Pct<100?","false?")
    degistir("${t('payi')} (%${d.asistanPct})","${t('payi')} (%${d.asistanPct}) · bu ayki derslere göre")
    degistir("payı (%${d.asistan2Pct})</span>","payı (%${d.asistan2Pct}) · bu ayki derslere göre</span>")

    degistir("    ${ozelKomGruplari.map(g=>`",
      "    <div style=\"box-sizing:border-box;height:44px;overflow:hidden;font-size:10.5px;color:var(--text3);background:var(--surface2);border-radius:8px;padding:6px 10px;margin:-4px 0 10px;line-height:1.4;visibility:${ayDevamMi(buAyKey)?'visible':'hidden'};\">● Ay devam ediyor: kira ve pratik ayın başında tam düşüldü, gelir ay boyunca girer. Net ay sonunda netleşir.</div>${ayDevamMi(buAyKey)?asistanBirikenHtml():''}\n    ${ozelKomGruplari.map(g=>`")

    # 5b) Sınıf Detayları sayfasına da ay geçiş okları (eski dönem okları kalktığı için)
    degistir("\n}\n\n// Gider Raporu ekrana sığacak şekilde",
      "\n  {const el3=document.getElementById('sinif-detaylari-content');if(el3)el3.insertAdjacentHTML('afterbegin',`<div class=\"gider-ay-nav\"><button class=\"btn btn-ghost btn-sm\" onclick=\"giderAyDegis('${oncekiAy}')\">‹</button><div class=\"gider-ay-ad\">${ayLabel_}</div><button class=\"btn btn-ghost btn-sm\" onclick=\"giderAyDegis('${sonrakiAy}')\">›</button></div>`);}\n}\n\n// Gider Raporu ekrana sığacak şekilde")

    # 4j) Biriken asistan kartı her ayda aynı yerde (kayma olmasın)
    degistir("${ayDevamMi(buAyKey)?asistanBirikenHtml():''}","${asistanBirikenHtml()}")

    # 6) Gelir Trendi
    degistir("  // Son 12 aya ait geliri hesapla\n  const simdi=simdikiZaman();\n  const aylar=[];",
             "  // Son 12 aya ait geliri hesapla\n  const simdi=simdikiZaman();\n  const aylar=[];\n  const _ayB=ayBilgiHazirla();")
    degistir("    odemelerBuAy.forEach(o=>{\n      const si=S.siniflar.find(s=>s.id===o.sinifId);\n      const k=egitmenKategoriKey(si?[si.egitmenId,si.egitmen2Id]:[]);\n      kategoriyeEkle(k,'grup',o.tutar||0);\n    });",
             "    const hs=ayHesapla(key,_ayB);\n    hs.siniflar.forEach(d=>{if(d.sinifGelir!==0)kategoriyeEkle(egitmenKategoriKey([d.si.egitmenId,d.si.egitmen2Id]),'grup',d.sinifGelir);});")
    degistir("    iadelerBuAy.forEach(o=>{\n      const si=S.siniflar.find(s=>s.id===o.sinifId);\n      const k=egitmenKategoriKey(si?[si.egitmenId,si.egitmen2Id]:[]);\n      kategoriyeEkle(k,'grup',-(o.iade.tutar||0));\n    });",
             "    // (iade, iade edildiği ayın sınıf gelirinden zaten düşüldü)")
    aralik("    const grup=odemelerBuAy.reduce(","    // İade satırları (aynı öğrenci + sınıf + gün birleştirilir)",
           "    const grup=hs.grupGelir;\n    const ozel=hs.ozelGelir;\n    const net=hs.net;\n")
    return s
