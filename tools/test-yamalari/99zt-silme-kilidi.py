"""KAYIT SİLME KİLİDİ (Fatih 25 Aralık 18:33, kararlar 26 Aralık 01:37–01:47): kullanılmış hiçbir kayıt silinmez.
İptal kayıtları `ogrenciGecmisi`nde `iptal:{tur,veri}` ile durur (asıl belge aynı yazımda kalkar), böylece hiçbir hesap onları okumaz.
Teknik adı: referential integrity / soft delete, reversal entry (ters kayıt), data masking, final settlement."""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (eski[:90], s.count(eski))
    return s.replace(eski, yeni)

HTML = r"""
<div class="overlay" id="m-neden"><div class="confirm-sheet">
  <div class="sheet-handle"></div>
  <div class="sk-bas" id="nd-baslik"></div>
  <div class="sk-metin" id="nd-mesaj"></div>
  <div id="nd-satirlar"></div>
  <div class="field" style="margin-top:8px;"><label for="nd-neden" id="nd-etiket"></label><textarea id="nd-neden" rows="2" maxlength="300"></textarea></div>
  <div class="sk-hata" id="nd-hata"></div>
  <div class="sk-ikili"><button class="btn btn-ghost" id="nd-vazgec" onclick="nedenBitir(false)"></button><button class="btn btn-danger" id="nd-tamam" onclick="nedenBitir(true)"></button></div>
</div></div>
<div class="overlay" id="m-eg-pasif"><div class="sheet">
  <div class="sheet-handle"></div><button class="sheet-close" onclick="closeModal('m-eg-pasif')">✕</button>
  <div class="sheet-title" id="ep-baslik"></div>
  <div id="ep-icerik"></div>
</div></div>
<style id="silme-kilidi-css">
.sk-bas{font-size:18px;font-weight:600;line-height:1.3;margin-bottom:4px}
.sk-metin{font-size:13px;color:var(--text2);line-height:1.5;overflow-wrap:anywhere}
.sk-satir{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:8px 12px;margin-top:var(--bosluk,4px);border:1px solid var(--border2);border-radius:var(--radius-sm);background:var(--surface2);font-size:13px;line-height:1.4}
.sk-satir>span{min-width:0;overflow-wrap:anywhere;color:var(--text2)}.sk-satir>b{flex:none;font-variant-numeric:tabular-nums}
.sk-satir.uyari{border-color:color-mix(in srgb,var(--amber) 55%,transparent)}.sk-satir.engel{border-color:color-mix(in srgb,var(--accent) 55%,transparent)}
.sk-hata{display:none;color:var(--accent);font-size:12.5px;margin:-4px 0 8px}
.sk-ikili{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.sk-ikili .btn{width:100%;min-width:0;padding:12px 6px;white-space:nowrap}
.sk-alt{font-size:12px;font-weight:700;color:var(--text3);margin:12px 2px 0}
.sk-kutu{display:flex;align-items:center;gap:10px;padding:10px 12px;margin-top:var(--bosluk,4px);border:1px solid var(--border2);border-radius:var(--radius-sm);background:var(--surface2);font-size:13.5px;cursor:pointer}
.sk-kutu input{width:20px;height:20px;flex:none;accent-color:var(--green)}
.ipt-bas{font-size:12px;font-weight:700;color:var(--text3);margin:12px 2px 0}
.ipt-satir{padding:9px 12px;margin-top:var(--bosluk,4px)!important;border:1px dashed var(--border2);border-radius:var(--radius-sm);background:transparent;font-size:12.5px;color:var(--text3);line-height:1.45}
.ipt-ust{display:flex;align-items:center;justify-content:space-between;gap:8px;color:var(--text2)}.ipt-ust s{font-size:14px;font-weight:600;min-width:0}
.ipt-hap{flex:none;padding:1px 8px;border:1px solid var(--border2);border-radius:9px;font-size:10.5px;font-weight:600;white-space:nowrap}
.ipt-satir>div{overflow-wrap:anywhere}
.egs.k-pasif{opacity:.65}
#nd-neden{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font:inherit;font-size:14px;resize:none}
</style>
<script id="silme-kilidi-js">
(function(){
  const esc=x=>waHtmlEsc(x),tl=n=>Math.round(Number(n)||0).toLocaleString(LC())+' ₺';
  const ham=k=>{const r=(typeof S_RAW!=='undefined'&&S_RAW&&S_RAW[k])||null;return r&&r.length>=(S[k]||[]).length?r:(S[k]||[]);};
  const saf=o=>{const r=JSON.parse(JSON.stringify(o));delete r._ct;return r;};
  const kisiAd=o=>o?((o.ad||'')+' '+(o.soyad||'')).trim():'?';
  const TESTTE=FS_PROJECT==='caniratest'; // test veritabanının izin kuralları depodan güncellenmez; yıldızlamanın yarım kalmaması için
  const sahipMi=()=>typeof YETKI_SAHIP_MI!=='undefined'&&!!YETKI_SAHIP_MI;
  const sahipUyari=()=>{if(sahipMi())return true;showToast(L3('Bunu yalnızca işletme sahibi yapabilir.','Only the owner can do this.','Это может сделать только владелец.'),'error');return false;};
  const IPT=()=>L3('İptal Et','Cancel It','Отменить'),VAZ=()=>L3('Vazgeç','Back','Назад'),NEDEN=()=>L3('Neden','Reason','Причина');
  const adet=(n,a)=>n+' '+a;

  /* ── Neden penceresi (ortada): boş neden kabul edilmez. Vazgeçilirse null döner ── */
  let NC=null;
  window.nedenSor=function(o){
    if(NC){const f=NC;NC=null;f(null);}
    const g=i=>document.getElementById(i);
    g('nd-baslik').textContent=o.baslik;g('nd-mesaj').textContent=o.mesaj||'';g('nd-etiket').textContent=NEDEN()+' *';
    g('nd-satirlar').innerHTML=(o.satirlar||[]).filter(Boolean).map(x=>typeof x==='string'?'<div class="sk-satir"><span>'+esc(x)+'</span></div>':'<div class="sk-satir'+(x.uyari?' uyari':'')+'"><span>'+esc(x.a)+'</span><b>'+esc(x.b)+'</b></div>').join('');
    g('nd-neden').value='';g('nd-neden').placeholder=o.ornek||L3('Örn. yanlış girildi','E.g. entered by mistake','Напр. введено по ошибке');
    g('nd-hata').style.display='none';g('nd-hata').textContent=L3('Neden yazın','Enter a reason','Укажите причину');
    g('nd-vazgec').textContent=VAZ();g('nd-tamam').textContent=o.tamam||IPT();
    openModal('m-neden');
    return new Promise(r=>{NC=r;});
  };
  window.nedenBitir=function(ok){
    const v=document.getElementById('nd-neden').value.trim();
    if(ok&&!v){document.getElementById('nd-hata').style.display='block';document.getElementById('nd-neden').focus();return;}
    const f=NC;NC=null;closeModal('m-neden');if(f)f(ok?v:null);
  };

  /* ── Yapılan silme/iptalin izi: Onay Geçmişi ── */
  function gunluk(baslik,satirlar){
    const ben=onayKendiEposta(),z=Date.now();
    return db.collection('onay_talepleri').add({tip:'genel',islem:'kayit_silindi',anahtar:'sil:'+z,hedefAd:baslik,satirlar:satirlar||[],farklar:[],args:{},talepEden:ben,talepZaman:z,durum:'onaylandi',karar:{kisi:ben,zaman:z}}).catch(()=>{});
  }
  /* Geçmişe işlemiş tatil / iptal / telafi / kira / ek gelir: yalnız sahip, neden yazarak. Gelecekteki kayıt eskisi gibi kaldırılır */
  window.gecmisIzin=async function(gecmis,ad){
    if(!gecmis)return true;
    if(!sahipMi()){showToast(L3('Geçmişe işlemiş kayıt kaldırılamaz.','A past record cannot be removed.','Прошедшую запись нельзя убрать.'),'error');return false;}
    const n=await nedenSor({baslik:L3('Geçmiş Kayıt İptal Edilsin mi?','Cancel This Past Record?','Отменить прошедшую запись?'),mesaj:ad,satirlar:[L3('Geçmişteki dersleri ve tutarları değiştirebilir.','It may change past lessons and amounts.','Может изменить прошлые уроки и суммы.')]});
    if(n===null)return false;
    gunluk(L3('İptal edildi','Cancelled','Отменено')+': '+ad,[NEDEN()+': '+n]);return true;
  };
  window.gecmisOnay=async function(gecmis,baslik,mesaj,cb,ad){
    if(!gecmis)return confirm_(baslik,mesaj,cb);
    if(await gecmisIzin(true,ad))cb();
  };

  /* ═══ ÖDEME İPTALİ ═══ */
  function hakSayi(o,s){const si=S.siniflar.find(x=>x.id===s),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===o);if(!k||k.tip!=='paket')return null;try{const h=hesaplaKayit(o,s);return h?(h.hak>0?h.hak:-(h.borc||0)):null;}catch(e){return null;}}
  window.odemeIptalEtki=function(od){ // ödeme iptal edilirse kalan ders: önce → sonra (bellekte denenir)
    const a=hakSayi(od.ogrenciId,od.sinifId),l=S.odemeler;let b;
    try{S.odemeler=l.filter(x=>x.id!==od.id);b=hakSayi(od.ogrenciId,od.sinifId);}finally{S.odemeler=l;}
    return a===null||b===null?null:[a,b];
  };
  const eksi=n=>n<0?'−'+(-n):String(n);
  window.silOdeme=async function(){
    if(!EDIT_ODEME)return;const od=S.odemeler.find(o=>o.id===EDIT_ODEME);if(!od)return;
    const og=S.ogrenciler.find(o=>o.id===od.ogrenciId),e=odemeIptalEtki(od);
    const n=await nedenSor({baslik:L3('Ödeme İptal Edilsin mi?','Cancel This Payment?','Отменить этот платёж?'),mesaj:kisiAd(og)+' · '+onayOdemeOzet(od),
      satirlar:[e&&{a:L3('Kalan Ders','Lessons Left','Осталось уроков'),b:eksi(e[0])+' → '+eksi(e[1]),uyari:e[0]!==e[1]},L3('Gelirden düşer. Listede "İptal Edildi" diye kalır.','Removed from income. It stays in the list as "Cancelled".','Вычитается из дохода. Остаётся в списке как «Отменён».'),onayKapaliMi('odeme_sil')?null:t('onay_gonderilecek')]});
    if(n===null)return;
    setSyncing(true);const ok=await onayTalepGonder('odeme_sil',{...od,iptalNeden:n},null);setSyncing(false);
    if(ok){closeModal('m-odeme');onayGonderildiPopup();}
  };
  window.odemeIptalEt=async function(od,sinifAd,ek){
    const veri=saf(od),neden=veri.iptalNeden||'';delete veri.iptalNeden;
    const g=ogrenciOlayKaydi(od.ogrenciId,od.sinifId,sinifAd,'odeme_iptal',null,null,{...ek,ozet:onayOdemeOzet(veri)+(veri.iade?' · ↩ '+onayTL(veri.iade.tutar):'')+(neden?' · '+NEDEN()+': '+neden:''),iptal:{tur:'odeme',neden,veri}});
    const ids=await db.atomik([{col:'odemeler',id:od.id,sil:true},{col:'ogrenciGecmisi',add:g}]);
    S.odemeler=S.odemeler.filter(o=>o.id!==od.id);S.ogrenciGecmisi.push({...g,id:ids[1]});
  };

  /* ═══ ÖZEL DERS: taksit, başlamamış paket, saati geçmiş ders ═══ */
  window.ooSil=async function(id){
    const p=S.ozelPaketler.find(x=>x.id===OO_PAKET);if(!p)return;
    const L=ozelPaketOdemeleri(p),o=L.find(x=>x.id===id);if(!o)return;
    if(L.length<2){showToast(ozelPaketSilinebilir(p)?L3('Tek ödeme iptal edilemez, paketi iptal edin.','The only payment cannot be cancelled; cancel the package.','Единственный платёж отменить нельзя, отмените пакет.'):L3('Tek ödeme iptal edilemez, düzenleyin.','The only payment cannot be cancelled; edit it.','Единственный платёж отменить нельзя, измените его.'),'error');return;}
    const oz=tl(o.tutar)+' · '+(o.tarih?formatDate(o.tarih):'—')+' · '+(o.yontem||'—');
    const n=await nedenSor({baslik:L3('Ödeme İptal Edilsin mi?','Cancel This Payment?','Отменить этот платёж?'),mesaj:ooAdi(p)+' · '+oz,satirlar:[L3('Gelirden düşer. Listede "İptal Edildi" diye kalır.','Removed from income. It stays in the list as "Cancelled".','Вычитается из дохода. Остаётся в списке как «Отменён».'),onayKapaliMi('ozel_odeme_sil')?null:t('onay_gonderilecek')]});
    if(n===null)return;
    if(await onayIste('ozel_odeme_sil',p.id+':'+id,ooAdi(p),[oz,NEDEN()+': '+n],[],{paketId:p.id,odemeId:id,sil:true,neden:n}))try{ooCiz();}catch(e){}
  };
  ONAY_ISLEM.ozel_odeme_sil=async(a,ek)=>{
    const pd=await db.collection('ozelPaketler').doc(a.paketId).get();if(!pd.exists)throw new OnayGecersiz();
    const p={...pd.data(),id:a.paketId},L=ozelPaketOdemeleri(p),o=L.find(x=>x.id===a.odemeId);if(!o||L.length<2)throw new OnayGecersiz();
    const kalan=L.filter(x=>x.id!==o.id).map(x=>({...x,id:x.id==='legacy'?ooYeniId():x.id})),tarih=kalan.map(x=>x.tarih||'').sort()[0];
    const g=ogrenciOlayKaydi(p.ogrenciId,null,null,'ozel_odeme_iptal',null,null,{...ek,ozet:tl(o.tutar)+' · '+(o.tarih?formatDate(o.tarih):'—')+' · '+(o.yontem||'—')+(a.neden?' · '+NEDEN()+': '+a.neden:''),iptal:{tur:'ozel_odeme',paketId:p.id,neden:a.neden||'',veri:saf(o)}});
    const ids=await db.atomik([{col:'ozelPaketler',id:p.id,update:{odemeler:kalan,tarih}},{col:'ogrenciGecmisi',add:g}]);
    const lp=S.ozelPaketler.find(x=>x.id===p.id);if(lp){lp.odemeler=kalan;lp.tarih=tarih;}
    S.ogrenciGecmisi.push({...g,id:ids[1]});_poll('ozelPaketler');
  };
  window.silOzelPaket=async function(id){
    const p=S.ozelPaketler.find(x=>x.id===id);if(!p)return;
    if(!ozelPaketSilinebilir(p)){showToast(L3('Başlamış paket iptal edilemez.','A started package cannot be cancelled.','Начатый пакет отменить нельзя.'),'error');return;}
    const ders=S.ozelSeanslar.filter(s=>s.paketId===id).length;
    const n=await nedenSor({baslik:L3('Paket İptal Edilsin mi?','Cancel This Package?','Отменить этот пакет?'),mesaj:ooAdi(p)+' · '+fmtSaat(p.toplamSaat)+' '+t('saatlik_paket'),
      satirlar:[{a:L3('Gelirden Düşecek','Removed From Income','Вычтется из дохода'),b:tl(ozelPaketOdenen(p)),uyari:ozelPaketOdenen(p)>0},ders?{a:L3('Kalkacak Planlı Ders','Planned Lessons Removed','Снимется занятий'),b:String(ders)}:null,onayKapaliMi('ozel_paket_sil')?null:t('onay_gonderilecek')]});
    if(n===null)return;
    if(await onayIste('ozel_paket_sil',id,ooAdi(p)+' · '+tl(p.tutar),[L3('Planlı ders','Planned lessons','Запланировано занятий')+': '+ders,NEDEN()+': '+n],[],{id,neden:n}))closeModal('m-ozel-saat');
  };
  ONAY_ISLEM.ozel_paket_sil=async(a,ek)=>{
    const pd=await db.collection('ozelPaketler').doc(a.id).get();if(!pd.exists)throw new OnayGecersiz();
    const p={...pd.data(),id:a.id};if(!ozelPaketSilinebilir(p))throw new OnayGecersiz();
    const ds=S.ozelSeanslar.filter(s=>s.paketId===p.id);
    const g=ogrenciOlayKaydi(p.ogrenciId,null,null,'ozel_paket_iptal',null,null,{...ek,ozet:tl(p.tutar)+' · '+fmtSaat(p.toplamSaat)+' '+t('saatlik_paket')+(ds.length?' · '+ds.length+' '+L3('planlı ders','planned lessons','запл. занятий'):'')+(a.neden?' · '+NEDEN()+': '+a.neden:''),iptal:{tur:'ozel_paket',paketId:p.id,neden:a.neden||'',veri:saf(p),dersler:ds.map(saf)}});
    const ids=await db.atomik([{col:'ozelPaketler',id:p.id,sil:true},...ds.map(s=>({col:'ozelSeanslar',id:s.id,sil:true})),{col:'ogrenciGecmisi',add:g}]);
    S.ozelPaketler=S.ozelPaketler.filter(x=>x.id!==p.id);S.ozelSeanslar=S.ozelSeanslar.filter(s=>s.paketId!==p.id);
    S.ogrenciGecmisi.push({...g,id:ids[ids.length-1]});_poll('ozelPaketler');_poll('ozelSeanslar');
  };
  // Saati geçmiş ders: silinmez, HER ZAMAN başka yöneticinin onayıyla iptal edilir (Onay Ayarları'ndan bağımsız)
  window.ozelDersKilitliMi=s=>!!s&&(!!s.dusuldu||otSeansGecmisMi(s));
  window.ozelDersBekliyorMu=id=>ONAY_LISTE.some(x=>x.durum==='bekliyor'&&x.anahtar==='ozel_ders_iptal:'+id);
  const dersOzet=s=>(s.tarih?formatDate(s.tarih):'—')+(s.saat?' '+s.saat:'')+' · '+fmtSaat(s.sure||1)+' '+t('saat');
  window.ozelDersIptalAc=async function(id){
    const s=S.ozelSeanslar.find(x=>x.id===id);if(!s)return;
    if(ozelDersBekliyorMu(id)){showToast(L3('Bu ders için iptal talebi onay bekliyor.','A cancel request for this lesson awaits approval.','Запрос на отмену этого урока ждёт подтверждения.'),'error');return;}
    const saat=ozelIadePlani(s).reduce((a,d)=>a+d.saat,0),ad=kisiAd(seansKisi(s.ogrenciId));
    const n=await nedenSor({baslik:L3('Yapılmayan Ders İptal Edilsin mi?','Cancel This Missed Lesson?','Отменить несостоявшееся занятие?'),mesaj:ad+' · '+dersOzet(s),ornek:L3('Örn. eğitmen gelmedi, iptal unutuldu','E.g. instructor absent, not cancelled in time','Напр. преподаватель не пришёл'),
      satirlar:[s.dusuldu?{a:L3('Pakete Geri Dönecek','Returned To Package','Вернётся в пакет'),b:fmtSaat(Math.round(saat*10)/10)+' '+t('saat')}:null,{a:L3('Başka bir yönetici onaylayınca iptal olur.','It is cancelled once another manager approves.','Отменится после подтверждения другим руководителем.'),b:'',uyari:true}]});
    if(n===null)return;
    if(await onayIste('ozel_ders_iptal',id,ad,[dersOzet(s),NEDEN()+': '+n],[],{id,neden:n})){ONAY_LISTE.push({durum:'bekliyor',anahtar:'ozel_ders_iptal:'+id});closeModal('m-seans-detay');if(document.querySelector('#m-paket-dersler.open')&&s.paketId)openPaketDersler(s.paketId);}
  };
  ONAY_ISLEM.ozel_ders_iptal=async(a,ek)=>{
    const d=await db.collection('ozelSeanslar').doc(a.id).get();if(!d.exists)throw new OnayGecersiz();
    const s={...d.data(),id:a.id},ops=[],plan=s.dusuldu?ozelIadePlani(s):[],yeni=[];
    _ozelKilitSon=Date.now()+25000;
    for(const x of plan){
      const pd=await db.collection('ozelPaketler').doc(x.paketId).get();if(!pd.exists)continue;
      const v=pd.data(),y=Math.round(Math.max(0,(Number(v.yapilanSaat)||0)-x.saat)*10)/10,al={yapilanSaat:y,aktif:y<(Number(v.toplamSaat)||0)};
      ops.push({col:'ozelPaketler',id:x.paketId,update:al});yeni.push([x.paketId,al]);
    }
    const g=ogrenciOlayKaydi(s.ogrenciId,null,null,'ozel_ders_iptal',null,null,{...ek,ozet:dersOzet(s)+(a.neden?' · '+NEDEN()+': '+a.neden:''),iptal:{tur:'ozel_ders',paketId:s.paketId||null,paketler:plan.map(x=>x.paketId),neden:a.neden||'',veri:saf(s)}});
    ops.push({col:'ozelSeanslar',id:s.id,sil:true},{col:'ogrenciGecmisi',add:g});
    const ids=await db.atomik(ops);
    yeni.forEach(([id,al])=>{const p=S.ozelPaketler.find(x=>x.id===id);if(p)Object.assign(p,al);});
    S.ozelSeanslar=S.ozelSeanslar.filter(x=>x.id!==s.id);S.ogrenciGecmisi.push({...g,id:ids[ids.length-1]});
    _poll('ozelPaketler');_poll('ozelSeanslar');
  };
  ['otSeansSil','dersKaydiSil'].forEach(f=>{const o=window[f];window[f]=function(id){const s=S.ozelSeanslar.find(x=>x.id===id);return ozelDersKilitliMi(s)?ozelDersIptalAc(id):o.apply(this,arguments);};});

  /* ═══ İptal edilenler listelerde kalır ═══ */
  const TURAD=()=>({odeme:L3('Ödeme','Payment','Платёж'),ozel_odeme:L3('Özel Ders Ödemesi','Private Lesson Payment','Платёж за частные уроки'),ozel_paket:L3('Özel Ders Paketi','Private Lesson Package','Пакет частных уроков'),ozel_ders:L3('Özel Ders','Private Lesson','Частный урок')});
  window.iptalListeHtml=function(suz){
    const L=(S.ogrenciGecmisi||[]).filter(g=>g.iptal&&suz(g,g.iptal)).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0));
    return L.length?'<div class="ipt-bas">'+L3('İptal Edilenler','Cancelled','Отменённые')+' · '+L.length+'</div>'+L.map(g=>{const i=g.iptal,v=i.veri||{},si=v.sinifId&&S.siniflar.find(x=>x.id===v.sinifId);
      return '<div class="ipt-satir"><div class="ipt-ust"><s>'+(i.tur==='ozel_ders'?esc(dersOzet(v)):tl(v.tutar))+'</s><span class="ipt-hap">'+L3('İptal Edildi','Cancelled','Отменён')+'</span></div><div>'+[TURAD()[i.tur],si&&si.ad,i.tur!=='ozel_ders'&&v.tarih&&formatDate(v.tarih)].filter(Boolean).map(esc).join(' · ')+'</div>'
        +(i.neden?'<div>'+NEDEN()+': '+esc(i.neden)+'</div>':'')+'<div>'+esc(formatDate(g.tarih))+(g.kullanici?' · '+esc(g.kullanici):'')+'</div></div>';}).join(''):'';
  };
  const ekle=(f,kutu,suz)=>{const o=window[f];window[f]=function(){const r=o.apply(this,arguments),e=document.getElementById(kutu),a=arguments;if(e){const h=iptalListeHtml((g,i)=>suz(g,i,a));if(h)e.insertAdjacentHTML('beforeend',h);}return r;};};
  ekle('openOdemeDetay','m-odeme-detay-content',(g,i,a)=>i.tur==='odeme'&&g.ogrenciId===a[0]&&g.sinifId===a[1]);
  ekle('ooCiz','oo-liste',(g,i)=>i.tur==='ozel_odeme'&&i.paketId===OO_PAKET);
  ekle('openPaketDersler','m-paket-dersler-content',(g,i,a)=>i.tur==='ozel_ders'&&(i.paketId===a[0]||(i.paketler||[]).includes(a[0])));

  /* ═══ NEDEN SİLİNEMEZ? Boş dizi = hiç kullanılmamış, silinebilir ═══ */
  window.kullanimNedenleri=function(tur,id){
    const r=[],say=(n,a)=>{if(n)r.push(adet(n,a));},iptal=f=>(S.ogrenciGecmisi||[]).filter(g=>g.iptal&&f(g)).length;
    const YOK=L3('yoklama','attendance','посещений'),ODE=L3('ödeme','payments','платежей'),PAK=L3('özel ders paketi','private packages','пакетов'),OZD=L3('özel ders','private lessons','частных уроков'),IP=L3('iptal kaydı','cancelled records','отменённых записей');
    if(tur==='ogrenci'){
      const o=ham('ogrenciler').find(x=>x.id===id)||{};
      say(ham('odemeler').filter(x=>x.ogrenciId===id).length,ODE);say(ham('ozelPaketler').filter(x=>x.ogrenciId===id).length,PAK);say(ham('ozelSeanslar').filter(x=>x.ogrenciId===id).length,OZD);
      say(ham('yoklamalar').filter(x=>x.ogrenciId===id).length,YOK);say(iptal(g=>g.ogrenciId===id),IP);if(o.kayitBasvuruId)r.push(L3('kayıt formu','registration form','анкета'));
    }else if(tur==='sinif'){
      say(ham('odemeler').filter(x=>x.sinifId===id).length,ODE);say(ham('yoklamalar').filter(x=>yokAnaId(x.sinifId)===id).length,YOK);say(iptal(g=>g.sinifId===id),IP);
    }else if(tur==='egitmen'){
      say(ham('siniflar').filter(x=>x.egitmenId===id||x.egitmen2Id===id).length,L3('sınıf','classes','групп'));say(ham('ozelPaketler').filter(x=>(x.egitmenIds||[]).includes(id)).length,PAK);
      say(ham('ozelSeanslar').filter(x=>x.egitmenId===id||x.ogrenciId==='eg:'+id).length,OZD);say(ham('yoklamalar').filter(x=>x.kaydedenId===id).length,YOK);
      say(Object.keys((GIDER_AYARLARI&&GIDER_AYARLARI.egOdemeler)||{}).filter(k=>k.split('|')[2]===id).length,L3('hak ediş ödemesi','paid fees','выплат'));
      say(iptal(g=>g.iptal.veri&&(g.iptal.veri.egitmenId===id||(g.iptal.veri.egitmenIds||[]).includes(id))),IP);
    }else if(tur==='asistan')say(ham('yoklamalar').filter(x=>x.kaydedenId===id).length,YOK);
    return r;
  };
  const kilitMetni=l=>'🔒 '+l.join(', ');

  /* ── Öğrenci / Sınıf Sil ── */
  const _ac=window.veriSilAc;window.veriSilAc=function(){if(sahipUyari())_ac.apply(this,arguments);};
  window.veriSilListele=function(){
    const n=s=>String(s||'').toLocaleLowerCase('tr-TR'),q=n(document.getElementById('veri-sil-ara').value).trim(),og=_VERI_SIL.tur==='ogrenci';
    const L=(og?ham('ogrenciler').map(o=>({id:o.id,ad:kisiAd(o),d:[(o.durum||'aktif')==='pasif'?L3('Pasif','Inactive','Неактивен'):L3('Aktif','Active','Активен'),ham('siniflar').filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===o.id)).map(s=>s.ad).join(', ')||L3('Sınıfsız','No Class','Без группы')]}))
      :veriSilSiniflar().filter(s=>_VERI_SIL.sinif==='hepsi'||s.id===_VERI_SIL.sinif).map(s=>({id:s.id,ad:s.ad,d:[(s.durum||'aktif')==='pasif'?L3('Kapalı','Closed','Закрыта'):L3('Açık','Open','Открыта'),adet((s.kayitlar||[]).length,L3('öğrenci','students','учеников'))]})))
      .filter(x=>!q||n(x.ad).includes(q)).map(x=>({...x,k:kullanimNedenleri(_VERI_SIL.tur,x.id)})).sort((a,b)=>(!!a.k.length-!!b.k.length)||a.ad.localeCompare(b.ad,'tr'));
    document.getElementById('veri-sil-liste').innerHTML=L.length?L.slice(0,80).map(x=>'<div class="th-satir'+(x.k.length?' th-kilit':'')+'" onclick="veriSilSec(\''+x.id+'\')"><b>'+esc(x.ad)+'</b><span>'+esc(x.k.length?kilitMetni(x.k):x.d.join(' · '))+'</span></div>').join('')+(L.length>80?'<div class="th-yok">'+L3('Daha fazlası için isim arayın','Search by name for more','Ищите по имени')+' ('+(L.length-80)+')</div>':''):'<div class="th-yok">'+L3('Sonuç bulunamadı','No results','Ничего не найдено')+'</div>';
  };
  window.veriSilSec=function(id){
    const og=_VERI_SIL.tur==='ogrenci',x=(og?ham('ogrenciler'):veriSilSiniflar()).find(z=>z.id===id);if(!x)return;_VERI_SIL.id=id;
    const k=kullanimNedenleri(_VERI_SIL.tur,id),g=i=>document.getElementById(i),kay=og?ham('siniflar').filter(s=>(s.kayitlar||[]).some(z=>z.ogrenciId===id)).length:(x.kayitlar||[]).length;
    g('veri-sil-ozet').innerHTML='<div class="sk-bas">'+esc(og?kisiAd(x):x.ad)+'</div>'+(k.length
      ?'<div class="sk-metin">'+L3('Kullanılmış kayıt silinemez:','A used record cannot be deleted:','Использованную запись удалить нельзя:')+'</div>'+k.map(z=>'<div class="sk-satir engel"><span>'+esc(z)+'</span></div>').join('')+'<div class="sk-metin" style="margin-top:8px;">'+(og?L3('Bırakan öğrenciyi pasife alın.','Make a student who leaves inactive.','Ушедшего ученика сделайте неактивным.'):L3('Kullanılmayan sınıfı kapatın.','Close a class you no longer use.','Закройте неиспользуемую группу.'))+'</div>'
        +(og&&!x.yildizli?'<button class="btn btn-ghost" style="width:100%;margin-top:8px;" id="yildizla-btn" onclick="ogrenciYildizla(\''+id+'\')">'+L3('Bilgilerini Yıldızla','Mask Personal Details','Скрыть личные данные')+'</button>':'')
      :'<div class="sk-metin">'+L3('Hiç kullanılmamış, kalıcı olarak silinecek.','Never used; it will be deleted permanently.','Не использовалась, будет удалена навсегда.')+(kay?' '+(og?L3('Sınıf kaydı da kalkar: ','Class records also removed: ','Записи в группах: '):L3('Öğrenci kaydı da kalkar: ','Student records also removed: ','Записи учеников: '))+kay:'')+'</div>');
    g('veri-sil-sifre-alani').style.display=g('veri-sil-btn').style.display=k.length?'none':'block';
    g('veri-sil-liste-alani').style.display='none';g('veri-sil-onay-alani').style.display='block';g('veri-sil-sifre').value='';g('veri-sil-hata').style.display='none';
  };
  const _on=window.veriSilOnayla;window.veriSilOnayla=function(){
    const k=_VERI_SIL.id?kullanimNedenleri(_VERI_SIL.tur,_VERI_SIL.id):[];
    if(!sahipUyari())return;if(k.length){showToast(kilitMetni(k),'error');return;}return _on.apply(this,arguments);
  };

  /* ── Eğitmen / Asistan / Dans Türü / Kayıt Formu Sil (Tehlikeli İşlemler) ── */
  let SK_TUR='',SK_L=[];
  const SKB=()=>({egitmen:L3('Eğitmen Sil','Delete Instructor','Удалить преподавателя'),asistan:L3('Asistan Sil','Delete Assistant','Удалить ассистента'),dans:L3('Dans Türü Sil','Delete Dance Type','Удалить тип танца'),form:L3('Kayıt Formu Sil','Delete Registration Form','Удалить анкету')});
  window.skSilAc=async function(tur){
    if(!sahipUyari())return;try{drawerKapat();}catch(e){}
    SK_TUR=tur;SK_L=null;document.getElementById('th-baslik').textContent=SKB()[tur];
    document.getElementById('th-not').textContent=tur==='form'?L3('Öğrenci olan kişinin formu silinemez.','A form that became a student cannot be deleted.','Анкету, ставшую учеником, удалить нельзя.'):L3('Yalnızca hiç kullanılmamış kayıt silinir. Silinen geri alınamaz.','Only never-used records can be deleted. This cannot be undone.','Удаляются только неиспользованные записи. Отменить нельзя.');
    document.getElementById('th-liste').innerHTML='<div class="th-yok">…</div>';openModal('m-th-sec');
    try{
      if(tur==='egitmen')SK_L=ham('egitmenler').map(e=>({id:e.id,ad:e.ad,k:kullanimNedenleri('egitmen',e.id)}));
      else if(tur==='dans')SK_L=dansListe().map(d=>{const n=ham('siniflar').filter(s=>dansTuruId(s)===String(d.id)).length;return{id:String(d.id),ad:dansAdCevir(d.ad),k:n?[adet(n,L3('sınıf','classes','групп'))]:dansListe().length<2?[L3('en az bir tür kalmalı','at least one must remain','должен остаться один')]:[]};});
      else if(tur==='asistan'){const[a,l]=await Promise.all([fsTumBelgeler('asistan_hesaplar'),fsTumBelgeler('yoklama_log')]);SK_L=a.map(h=>{const n=l.filter(x=>x.kaydedenId===h.id).length;const k=kullanimNedenleri('asistan',h.id);return{id:h.id,ad:h.ad+' (@'+h.kullanici+')',k:k.length?k:n?[adet(n,L3('yoklama','attendance','посещений'))]:[]};});}
      else SK_L=(await fsTumBelgeler('kayit_basvurulari')).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0)).map(b=>{const u=b.durum==='onaylandi'||ham('ogrenciler').some(o=>o.kayitBasvuruId===b.id);return{id:b.id,ad:kisiAd(b.ogrenci),alt:b.durum==='reddedildi'?L3('Reddedildi','Rejected','Отклонена'):L3('Bekliyor','Pending','Ожидает'),k:u?[L3('öğrenci olarak eklendi','added as a student','добавлен как ученик')]:[]};});
    }catch(e){SK_L=[];showToast(e.message,'error');}
    if(SK_TUR===tur)skCiz();
  };
  function skCiz(){
    SK_L.sort((a,b)=>!!a.k.length-!!b.k.length);
    document.getElementById('th-liste').innerHTML=SK_L.length?SK_L.map((x,i)=>'<div class="th-satir'+(x.k.length?' th-kilit':'')+'" onclick="skSec('+i+')"><b>'+esc(x.ad)+'</b><span>'+esc(x.k.length?kilitMetni(x.k):x.alt||L3('Hiç kullanılmamış','Never used','Не использовалась'))+'</span></div>').join(''):'<div class="th-yok">'+L3('Kayıt yok','No records','Нет записей')+'</div>';
  }
  window.skSec=function(i){
    const x=SK_L[i],tur=SK_TUR;if(!x)return;if(x.k.length){showToast(kilitMetni(x.k),'error');return;}
    confirm_(L3('Kalıcı Olarak Silinsin mi?','Delete Permanently?','Удалить навсегда?'),x.ad,async()=>{
      try{
        if(tur==='dans'){const l=dansListe(),y=l.filter(d=>String(d.id)!==x.id);if(await onayIste('dans_ayar','danslar',L3('Dans türü değişikliği talebi','Dance type change request','Запрос на изменение типов танца'),[],listeFarklari(l,y,L3('Dans türü','Dance type','Тип танца')),{liste:y}))closeModal('m-th-sec');return;}
        await db.collection({egitmen:'egitmenler',asistan:'asistan_hesaplar',form:'kayit_basvurulari'}[tur]).doc(x.id).delete();
        gunluk(L3('Silindi','Deleted','Удалено')+': '+x.ad,[SKB()[tur]]);SK_L=SK_L.filter(z=>z!==x);skCiz();toastGoster('✓ '+L3('Silindi','Deleted','Удалено'));
        if(tur==='egitmen'){S.egitmenler=S.egitmenler.filter(e=>e.id!==x.id);_poll('egitmenler');}
      }catch(e){showToast(e.message,'error');}
    },false,L3('Sil','Delete','Удалить'));
  };
  const _dc=window.dansCiz;window.dansCiz=function(){ // kayıtlı türde ✕ yok: silme Tehlikeli İşlemler'de
    _dc.apply(this,arguments);const el=document.getElementById('dans-liste'),kay=new Set(dansListe().map(d=>String(d.id)));
    if(el)[...el.children].forEach((r,i)=>{const b=r.querySelectorAll('button');if(DANS_TASLAK[i]&&kay.has(String(DANS_TASLAK[i].id))&&b.length>1)b[b.length-1].remove();});
  };

  /* ═══ YÖNETİCİ: Kaldır yerine Erişimi Kapat ═══ */
  window.kullaniciErisim=function(id){
    const k=(window._kullaniciListesi||[]).find(x=>x.id===id);if(!k)return;const kapat=!k.kapali;
    confirm_(kapat?L3('Erişim Kapatılsın mı?','Close Access?','Закрыть доступ?'):L3('Erişim Açılsın mı?','Open Access?','Открыть доступ?'),(k.ad||k.email||'')+'\n'+(kapat?L3('Uygulamaya giremez. Kaydı ve geçmişi durur.','They cannot use the app. The record and history stay.','Не сможет войти. Запись и история останутся.'):L3('Eski yetkileriyle yeniden girer.','They can sign in again with the same permissions.','Сможет войти с прежними правами.')),async()=>{
      try{await db.collection('yoneticiler').doc(id).update({kapali:kapat});k.kapali=kapat;gunluk((kapat?L3('Erişim kapatıldı','Access closed','Доступ закрыт'):L3('Erişim açıldı','Access opened','Доступ открыт'))+': '+(k.ad||k.email||''));toastGoster('✓ '+(kapat?L3('Erişim kapatıldı','Access closed','Доступ закрыт'):L3('Erişim açıldı','Access opened','Доступ открыт')));kullaniciListele();}
      catch(e){showToast(e.message,'error');}
    },false,kapat?L3('Erişimi Kapat','Close Access','Закрыть'):L3('Erişimi Aç','Open Access','Открыть'));
  };
  window.erisimKapandi=async function(){ // kapatılan yönetici açık oturumdaysa çıkar
    await uyariPencere({baslik:L3('Erişiminiz Kapatıldı','Your Access Is Closed','Доступ закрыт'),mesaj:L3('Stüdyo sahibiyle görüşün.','Please contact the studio owner.','Свяжитесь с владельцем студии.')});
    sessionStorage.removeItem('giris_yapildi');localStorage.removeItem('giris_kalici');authTemizle();location.reload();
  };

  /* ═══ YEDEKTEN GERİ YÜKLEME: yalnız sahip ═══ */
  const _gy=window.geriYukle;window.geriYukle=function(i){if(!sahipUyari()){i.value='';return;}return _gy.apply(this,arguments);};
  window.yedekGeriSec=function(){if(sahipUyari())document.getElementById('restore-file').click();};

  /* ═══ EĞİTMENİ PASİFE ALMA ═══ */
  window.egSatirHtml=function(e){
    const ac=EGL_ACIK.has(e.id),p=e.durum==='pasif',rol=(e.basEgitmen?t('bas_egitmen'):t('asistan_egitmen'))+(p?(e.pasifTarih?' · '+formatDate(e.pasifTarih):''):egOzelPayPct(e)!==null?' · '+t('ozel_dersler')+' %'+egOzelPayPct(e):'');
    return '<div class="egs'+(ac?' acik':'')+(p?' k-pasif':'')+'" data-id="'+e.id+'" style="background:'+(e.basEgitmen?'var(--purplebg)':'var(--surface2)')+';border-color:'+(e.basEgitmen?'#a78bfa40':'var(--border2)')+';"><div class="egs-ust" onclick="egSatirAc(\''+e.id+'\')"><div class="egs-simge">'+(e.basEgitmen?'⭐':'👤')+'</div><div class="egs-metin"><div class="egs-ad">'+esc(e.ad)+'</div><div class="egs-rol">'+rol+'</div></div><span class="egs-ok"></span></div>'
      +'<div class="egs-alt">'+(p?'':'<button class="btn btn-sm" style="background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="egitmenDuzenle(\''+e.id+'\')">'+t('btn_duzenle_kisa')+'</button>')
      +'<button class="btn btn-sm '+(p?'btn-green':'btn-amber')+'"'+(sahipMi()?'':' disabled style="opacity:.4;"')+' onclick="'+(p?'egitmenAktifEt':'egitmenPasifAc')+'(\''+e.id+'\')">'+(p?L3('Aktife Al','Make Active','В активные'):L3('Pasife Al','Make Inactive','В неактивные'))+'</button></div></div>';
  };
  window.egSatirlarHtml=function(){
    const q=egNorm((document.getElementById('eg-liste-ara')||{}).value||'').trim(),h=[...S.egitmenler].sort((x,y)=>(x.ad||'').localeCompare(y.ad||'',LC()));
    const l=q?h.filter(e=>egNorm(e.ad).includes(q)||String(e.tel||'').replace(/\D/g,'').includes(q.replace(/\D/g,'')||'\u0000')):h;
    if(!l.length)return '<div style="font-size:13px;color:var(--text2);padding:8px 0 4px;">'+(h.length?L3('Sonuç bulunamadı.','No results found.','Ничего не найдено.'):t('henuz_egitmen_yok'))+'</div>';
    const G=[[L3('Baş Eğitmenler','Head Instructors','Главные тренеры'),l.filter(e=>e.durum!=='pasif'&&e.basEgitmen)],[L3('Asistan Eğitmenler','Assistant Instructors','Тренеры-ассистенты'),l.filter(e=>e.durum!=='pasif'&&!e.basEgitmen)],[L3('Pasif Eğitmenler','Inactive Instructors','Неактивные тренеры'),l.filter(e=>e.durum==='pasif')]].filter(g=>g[1].length);
    return G.map(g=>(G.length>1?'<div class="egs-grup">'+g[0]+' · '+g[1].length+'</div>':'')+g[1].map(egSatirHtml).join('')).join('');
  };
  // Eğitmenin ödenmemiş hak edişi: biten dönemler + bitmemiş dönemde sınıfın kapandığı güne kadar verilen dersler
  window.egitmenAlacak=function(egId){
    const r=[],bg=bugunTarih(),ds=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'),say=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif').length;
    S.siniflar.filter(s=>(s.egitmenId===egId||s.egitmen2Id===egId)&&((s.durum||'aktif')!=='pasif'||egKapaliBorcMu(s))).forEach(si=>{
      let g;try{g=egGuncelDonemIndex(si);}catch(e){return;}
      const son=(si.durum==='pasif'&&si.kapanisTarihi)||bg;
      for(let i=0;i<=g;i++){
        if(egOdemeYapildiMi(si.id,i,egId))continue;
        let d;const o=window.sinifGelirDonemProrated;
        try{const a=egDonemAraligi(si,i),bit=ds(a.bitis);if(bit<EG_ODEME_BASLANGIC)continue;
          if(son<bit)window.sinifGelirDonemProrated=(x,n)=>sinifGelirGuneKadar(x,n,son);
          d=sinifDonemPayHesapla(si,i,say);
        }catch(e){continue;}finally{window.sinifGelirDonemProrated=o;}
        const t=!d?0:d.egitmen&&d.egitmen.id===egId?d.asistanOdeme:d.egitmen2&&d.egitmen2.id===egId?d.asistan2Odeme:0;
        if(t>0)r.push({siId:si.id,ad:si.ad,idx:i,bas:d.donemAralik.bas,bitis:d.donemAralik.bitis,surer:ds(d.donemAralik.bitis)>=bg,tutar:Math.round(t)});
      }
    });
    return r;
  };
  window.sinifGelirGuneKadar=function(si,idx,son){ // sinifGelirDonemProrated ile aynı, yalnız 'son' gününe kadar verilen dersler
    let top=0;
    sinifIlgiliOgrenciIdleri(si).forEach(o=>{
      const k=(si.kayitlar||[]).find(x=>x.ogrenciId===o),L=odemelerOgSinif(o,si.id);
      if(!(k?k.tip==='paket':L.some(x=>x.paketTipi===true))){L.forEach(x=>{if(x.tarih&&x.tarih<=son&&egDonemIndex(si,x.tarih)===idx)top+=x.tutar||0;});return;}
      hesaplaOdemeDersTarihleri(o,si.id).forEach(({od,tarihler,dusum})=>{if(dusum)tarihler=tarihler.concat(dusum);const n=tarihler.filter(d=>d<=son&&egDonemIndex(si,d)===idx).length;if(n)top+=(od.tutar||0)*n/tarihler.length;});
    });
    return Math.round(top);
  };
  let EP=null;
  window.egitmenPasifAc=async function(id){
    if(!sahipUyari())return;const e=S.egitmenler.find(x=>x.id===id);if(!e)return;
    try{await giderAyarlariTazele(true);}catch(_){}
    if(!GIDER_AYARLARI_YUKLENDI){showToast(L3('Hak ediş bilgisi okunamadı, tekrar deneyin.','Could not read fees, try again.','Не удалось загрузить выплаты, повторите.'),'error');return;}
    const eng=[],ek=(a,b)=>eng.push([a,b]);
    ham('siniflar').filter(s=>(s.durum||'aktif')!=='pasif'&&(s.egitmenId===id||s.egitmen2Id===id)).forEach(s=>ek(s.ad,L3('Açık Sınıf','Open Class','Открытая группа')));
    ham('ozelPaketler').filter(p=>(p.egitmenIds||[]).includes(id)&&ozelPaketAktifMi(p)).forEach(p=>ek(ooAdi(p),L3('Özel Ders Paketi','Private Package','Пакет')));
    ham('ozelSeanslar').filter(s=>s.egitmenId===id&&!ozelDersKilitliMi(s)&&!ham('ozelPaketler').some(p=>p.id===s.paketId&&(p.egitmenIds||[]).includes(id)&&ozelPaketAktifMi(p))).forEach(s=>ek(kisiAd(seansKisi(s.ogrenciId)),L3('Planlı Ders','Planned Lesson','Занятие')));
    if(e.basEgitmen&&!S.egitmenler.some(x=>x.id!==id&&x.basEgitmen&&x.durum!=='pasif'))ek(L3('Tek baş eğitmen','Only head instructor','Единственный главный'),'');
    const al=e.basEgitmen||eng.length?[]:egitmenAlacak(id),oz=!e.basEgitmen&&ozelGelirKalemleri().some(p=>{const k=ozelKalemKomisyon(p);return k&&k.egitmen.id===id&&k.pay>0;}),top=al.reduce((a,x)=>a+x.tutar,0);
    EP={id,al,oz};const fm=d=>d.toLocaleDateString(LC(),{day:'numeric',month:'long'});
    const z=simdikiZaman(),onc=new Date(z.getFullYear(),z.getMonth()-1,1),pay=d=>((ozelKomisyonAy(ayKey(d.getFullYear(),d.getMonth()+1))[id])||{pay:0}).pay,ayAd=d=>d.toLocaleDateString(LC(),{month:'long'});
    document.getElementById('ep-baslik').textContent=e.ad;
    document.getElementById('ep-icerik').innerHTML=eng.length
      ?'<div class="sk-metin">'+L3('Şu an pasife alınamaz. Önce sınıfını kapatın ya da başka eğitmene verin, özel ders paketini bitirin:','Cannot be made inactive yet. First close or hand over the class and finish private packages:','Пока нельзя. Сначала закройте или передайте группу и завершите пакеты:')+'</div>'+eng.map(x=>'<div class="sk-satir engel"><span>'+esc(x[0])+'</span><b style="font-weight:500;color:var(--text3);">'+esc(x[1])+'</b></div>').join('')
      :'<div class="sk-metin">'+L3('Girişi kapanır, yeni sınıf ve derste seçilemez. Geçmişi ve raporları durur.','Sign-in closes and they cannot be chosen for new classes or lessons. History and reports stay.','Вход закроется, выбрать для новых занятий нельзя. История и отчёты останутся.')+'</div>'
        +(al.length?'<div class="sk-alt">'+L3('Alacağı','Amount Due','К выплате')+'</div>'+al.map(x=>'<div class="sk-satir"><span>'+esc(x.ad)+'<br>'+fm(x.bas)+' – '+fm(x.bitis)+(x.surer?' · '+L3('Bitmemiş Dönem','Unfinished Period','Незавершённый период'):'')+'</span><b>'+tl(x.tutar)+'</b></div>').join('')+'<div class="sk-satir uyari"><span>'+L3('Toplam','Total','Итого')+'</span><b>'+tl(top)+'</b></div>':'')
        +(oz?'<div class="sk-alt">'+L3('Özel Ders Payı','Private Lesson Share','Доля за частные уроки')+'</div><div class="sk-satir"><span>'+ayAd(onc)+'</span><b>'+tl(pay(onc))+'</b></div><div class="sk-satir"><span>'+ayAd(z)+'</span><b>'+tl(pay(z))+'</b></div><label class="sk-kutu"><input type="checkbox" id="ep-ozel" onchange="epDugme()">'+L3('Özel ders payı ödendi','Private lesson share paid','Доля за частные уроки выплачена')+'</label>':'')
        +'<button class="btn btn-amber" style="width:100%;padding:13px;margin-top:10px;" id="ep-tamam" onclick="egitmenPasifUygula()">'+(al.length?L3('Ödendi, Pasife Al','Paid, Make Inactive','Выплачено, деактивировать'):L3('Pasife Al','Make Inactive','В неактивные'))+'</button>';
    epDugme();openModal('m-eg-pasif');
  };
  window.epDugme=function(){const b=document.getElementById('ep-tamam'),k=document.getElementById('ep-ozel');if(b){b.disabled=!!k&&!k.checked;b.style.opacity=b.disabled?'.45':'';}};
  window.egitmenPasifUygula=async function(){
    if(!EP||!sahipUyari())return;const {id,al}=EP,e=S.egitmenler.find(x=>x.id===id),b=document.getElementById('ep-tamam');if(!e||b.disabled)return;b.disabled=true;setSyncing(true);
    try{
      if(al.length){
        const od={...(GIDER_AYARLARI.egOdemeler||{})},tu={...(GIDER_AYARLARI.egOdemeTutarlari||{})};
        al.forEach(x=>{const k=egOdemeAnahtar(x.siId,x.idx,id);od[k]=Date.now();tu[k]=x.tutar;});
        await db.collection('ayarlar').doc(giderDocId()).update({egOdemeler:od,egOdemeTutarlari:tu});GIDER_AYARLARI.egOdemeler=od;GIDER_AYARLARI.egOdemeTutarlari=tu;
      }
      const v={durum:'pasif',pasifTarih:bugunTarih()};await db.collection('egitmenler').doc(id).update(v);Object.assign(e,v);
      try{for(const o of (await fsTumBelgeler('portal_oturum')).filter(o=>o.egitmenId===id))await db.collection('portal_oturum').doc(o.id).delete();}catch(_){}
      gunluk(L3('Eğitmen pasife alındı','Instructor made inactive','Преподаватель деактивирован')+': '+e.ad,al.map(x=>x.ad+' · '+(x.idx+1)+'. '+L3('dönem','period','период')+' · '+tl(x.tutar)+' '+L3('ödendi','paid','выплачено')).concat(EP.oz?[L3('Özel ders payı ödendi','Private lesson share paid','Доля за частные уроки выплачена')]:[]));
      closeModal('m-eg-pasif');_poll('egitmenler');try{egBildirimGuncelle();renderEgitmenlerSayfa();renderAll();}catch(_){}toastGoster('✓ '+L3('Pasife alındı','Made inactive','Деактивирован'));
    }catch(x){b.disabled=false;showToast(L3('Kaydedilemedi, tekrar deneyin','Could not save, try again','Не сохранено, повторите'),'error');}
    setSyncing(false);
  };
  window.egitmenAktifEt=function(id){
    const e=S.egitmenler.find(x=>x.id===id);if(!e||!sahipUyari())return;
    confirm_(L3('Aktife Alınsın mı?','Make Active?','Активировать?'),e.ad,async()=>{try{await db.collection('egitmenler').doc(id).update({durum:'aktif',pasifTarih:null});e.durum='aktif';e.pasifTarih=null;gunluk(L3('Eğitmen aktife alındı','Instructor made active','Преподаватель активирован')+': '+e.ad);_poll('egitmenler');renderEgitmenlerSayfa();}catch(x){showToast(x.message,'error');}},false,L3('Aktife Al','Make Active','В активные'));
  };
  window.egitmenSil=function(id){return egitmenPasifAc(id);};

  /* ═══ BİLGİLERİ YILDIZLAMA (data masking): kayıtlı veride, geri dönüşü yok ═══ */
  const yAd=s=>{s=String(s||'').trim();return s?[...s][0].toLocaleUpperCase('tr-TR')+'****':'';};
  const yTel=s=>{let d=String(s||'').replace(/\D/g,'').slice(-10);return d.length===10?'0'+d.slice(0,3)+' *** ** **':(s?'****':'');};
  const kacis=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  window.yildizFn=function(og){ // (değer, kendi belgesi mi) → adı ve numarası yıldızlanmış kopya
    const ad=String(og.ad||'').trim(),so=String(og.soyad||'').trim(),d=String(og.tel||'').replace(/\D/g,'').slice(-10),h=s=>[...s].map(c=>{const a=new Set([c,c.toLocaleLowerCase('tr-TR'),c.toLocaleUpperCase('tr-TR')]);return a.size>1?'['+[...a].map(kacis).join('')+']':/\s/.test(c)?'\\s+':kacis(c);}).join('');
    const S1='(?<![\\p{L}])',S2='(?![\\p{L}])',L=[];
    if(ad&&so)L.push([new RegExp(S1+h(ad+' '+so)+S2,'gu'),yAd(ad)+' '+yAd(so)]);
    if(d.length===10)L.push([new RegExp('(?:\\+?90|0)?[\\s(-]*'+[...d].join('[\\s()-]*'),'g'),yTel(d)]);
    const K=[ad,so,...ad.split(/\s+/)].filter(x=>x.length>1).map(x=>[new RegExp(S1+h(x)+S2,'gu'),yAd(x)]),ATLA=new Set(['kullanici','talepEden','onaylayan','kisi','id','ogrenciId','sinifId','sinifAdi','sinifAd','olay','tur','tarih']);
    const yaz=(v,k)=>typeof v==='string'?[...L,...(k?K:[])].reduce((a,[r,y])=>a.replace(r,y),v):Array.isArray(v)?v.map(x=>yaz(x,k)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([a,x])=>[a,ATLA.has(a)?x:yaz(x,k)])):v;
    return yaz;
  };
  window.ogrenciYildizla=function(id){
    if(!sahipUyari())return;const og=ham('ogrenciler').find(o=>o.id===id);if(!og)return;
    if((og.durum||'aktif')!=='pasif'){showToast(L3('Önce öğrenciyi pasife alın.','Make the student inactive first.','Сначала сделайте ученика неактивным.'),'error');return;}
    if(ham('ozelPaketler').some(p=>p.ogrenciId===id&&ozelPaketAktifMi(p))||ham('siniflar').some(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===id)&&(hakSayi(id,s.id)||0)>0)){showToast(L3('Kalan dersi var, yıldızlanamaz.','Lessons remain; cannot mask.','Остались уроки, скрыть нельзя.'),'error');return;}
    closeModal('m-veri-sil');
    sifreliOnayAc(L3('Bilgiler Yıldızlansın mı?','Mask These Details?','Скрыть данные?'),kisiAd(og)+' → '+yAd(og.ad)+' '+yAd(og.soyad)+(og.tel?'\n'+yTel(og.tel):''),async()=>{
      setSyncing(true);try{await yildizUygula(og);showToast(L3('Bilgiler yıldızlandı','Details masked','Данные скрыты'),'success');}catch(e){showToast(L3('Tamamlanamadı, tekrar deneyin: ','Not finished, try again: ','Не завершено, повторите: ')+(e.message||e),'error');}setSyncing(false);
    },{tehlike:true,ikon:'✱',btn:L3('Yıldızla','Mask','Скрыть'),satirlar:[{t:L3('Bu işlem GERİ ALINAMAZ.','This CANNOT be undone.','Это НЕЛЬЗЯ отменить.'),uyari:true},{t:L3('Kayıt formu, geçmiş ve notlar da yıldızlanır, portal girişi kapanır.','The form, history and notes are masked too; portal sign-in closes.','Анкета, история и заметки тоже скрываются, вход закрывается.')},{t:L3('Ödemeler ve raporlar değişmez.','Payments and reports do not change.','Платежи и отчёты не меняются.')}]});
  };
  window.yildizUygula=async function(og){
    const y=yildizFn(og),id=og.id,degis=[],fark=(col,x,kendi,ozel)=>{const {id:bid,_ct,...v}=x,n=ozel?{...y(v,kendi),...ozel}:y(v,kendi),u={};Object.keys(n).forEach(k=>{if(JSON.stringify(n[k])!==JSON.stringify(v[k]))u[k]=n[k];});if(Object.keys(u).length)degis.push([col,bid,u]);};
    const [gec,sg,on,no,ba,li,od,op,os]=await Promise.all(['ogrenciGecmisi','sinifGecmisi','onay_talepleri','ogrenci_notlar','kayit_basvurulari','kayit_linkleri','odemeler','ozelPaketler','ozelSeanslar'].map(k=>fsTumBelgeler(k).catch(e=>{if(TESTTE)return [];throw e;})));
    gec.forEach(g=>fark('ogrenciGecmisi',g,g.ogrenciId===id));sg.forEach(g=>fark('sinifGecmisi',g,false));
    const ilgili=x=>x.ogrenciId===id||JSON.stringify(x.args||{}).includes('"'+id+'"');
    const onay=[];{const b=degis.length;on.forEach(x=>fark('onay_talepleri',x,ilgili(x)));onay.push(...degis.splice(b));}
    no.filter(n=>n.ogrenciId===id).forEach(n=>fark('ogrenci_notlar',n,true,{ad:yAd(og.ad)+' '+yAd(og.soyad),mesaj:'****'}));
    ba.filter(b=>b.id===og.kayitBasvuruId||b.ogrenciId===id).forEach(b=>{const o=b.ogrenci||{},v=b.veli,k=b.kanit||{};fark('kayit_basvurulari',b,true,{ogrenci:{ad:yAd(o.ad),soyad:yAd(o.soyad),cinsiyet:o.cinsiyet||'',tel:yTel(o.tel),dogum:'****',eposta:'',acil:o.acil?'****':''},veli:v?{ad:'****',tel:yTel(v.tel),yakinlik:v.yakinlik||''}:null,kanit:{...(k.sunucuZamaniISO?{sunucuZamaniISO:k.sunucuZamaniISO}:{}),...(k.metinSurum?{metinSurum:k.metinSurum}:{}),...(k.ozetler?{ozetler:k.ozetler}:{}),ip:'****',userAgent:'****'}});});
    [['odemeler',od],['ozelPaketler',op],['ozelSeanslar',os]].forEach(([c,L])=>L.filter(x=>x.ogrenciId===id).forEach(x=>fark(c,x,true)));
    const yazGrup=async L=>{for(let i=0;i<L.length;i+=300)await db.atomik(L.slice(i,i+300).map(([col,bid,update])=>({col,id:bid,update})));};
    await yazGrup(degis);
    for(const l of li)if(y(l.not||'',false)!==(l.not||''))await db.collection('kayit_linkleri').doc(l.id).delete();
    let onayOk=true;try{await yazGrup(onay);}catch(e){onayOk=false;}
    const t10=String(og.tel||'').replace(/\D/g,'').slice(-10);
    try{await db.collection('ogrenci_hesaplar').doc(id).delete();for(const o of (await fsTumBelgeler('portal_oturum')).filter(o=>o.ogrenciId===id))await db.collection('portal_oturum').doc(o.id).delete();if(t10)await db.collection('portal_kilit').doc('tel_'+t10).delete();await db.collection('sifre_talepleri').doc('ogrenci_'+id).delete();}catch(e){}
    // En son öğrenci belgesi: yarıda kalırsa ad hâlâ bilindiği için yeniden denenebilir
    const v={ad:yAd(og.ad),soyad:yAd(og.soyad),tel:yTel(og.tel),not:'',yildizli:true};['eposta','email','dogum','acil','adres'].forEach(k=>{if(og[k])v[k]='';});
    if(!onayOk&&!TESTTE)throw new Error(L3('Onay Geçmişi güncellenemedi','Approval history not updated','История подтверждений не обновлена'));
    const g=ogrenciOlayKaydi(id,null,null,'bilgi_yildizlandi',null,null,{});
    const ids=await db.atomik([{col:'ogrenciler',id,update:v},{col:'ogrenciGecmisi',add:g}]);
    [S.ogrenciler,ham('ogrenciler')].forEach(L=>{const o=L.find(x=>x.id===id);if(o)Object.assign(o,v);});
    degis.forEach(([c,b,u])=>[S[c],ham(c)].forEach(L=>{const o=(L||[]).find(x=>x.id===b);if(o)Object.assign(o,u);}));
    S.ogrenciGecmisi.push({...g,id:ids[1]});['ogrenciler','ogrenciGecmisi','sinifGecmisi','odemeler'].forEach(k=>_poll(k));try{renderAll();}catch(e){}
  };
  ['openOgrenciModal','toggleOgrenciDurum'].forEach(f=>{const o=window[f];window[f]=function(id){const x=id&&S.ogrenciler.find(z=>z.id===id);if(x&&x.yildizli){showToast(L3('Bilgileri yıldızlanmış öğrenci değiştirilemez.','A masked student cannot be changed.','Скрытого ученика изменить нельзя.'),'error');return;}return o.apply(this,arguments);};});

  [['tr',0],['en',1],['ru',2]].forEach(([d,i])=>Object.assign(TRANSLATIONS[d],{onay_i_ozel_ders_iptal:['Yapılmayan özel ders iptal talebi','Missed private lesson cancel request','Запрос на отмену несостоявшегося урока'][i]}));
  ONAY_BASLIK_RENK.ozel_ders_iptal='var(--accent)';
})();
</script>
"""

def uygula(s):
    s = _de(s, "b.textContent='Geri al';", "b.textContent=L3('Geri al','Undo','Вернуть');")
    # ── Veritabanı: tek yazımda silme + ekleme ──
    s = _de(s, "yazmaReddi(o.col,o.add?'add':'update',o.add||o.update)", "yazmaReddi(o.col,o.sil?'delete':o.add?'add':'update',o.add||o.update)")
    s = _de(s, "await fsTopluCommit(ops.map((o,i)=>o.add?", "await fsTopluCommit(ops.map((o,i)=>o.sil?{delete:kok+o.col+'/'+o.id,currentDocument:{exists:true}}:o.add?")
    s = _de(s, "    if(tur==='sinif_ac')tur='sinif_kapat';\n    const d=await db", "    if(tur==='sinif_ac')tur='sinif_kapat';\n    if(tur==='ozel_ders_iptal')return true; // yapılmayan geçmiş özel dersin iptali her zaman onaya gider (Fatih 26 Aralık)\n    const d=await db")
    # ── Ödeme silme → iptal ──
    s = _de(s, "        await db.collection('odemeler').doc(od.id).delete();\n        S.odemeler=S.odemeler.filter(o=>o.id!==od.id);\n        await ogrenciOlayEkle(od.ogrenciId,od.sinifId,si0?si0.ad:'?','odeme_silindi',null,null,{...ek,ozet:onayOdemeOzet(od)+(od.iade?' · ↩ '+onayTL(od.iade.tutar):'')});", "        await odemeIptalEt(od,si0?si0.ad:'?',ek);")
    s = _de(s, "          await db.collection('odemeler').doc(x.odemeId).delete();\n          S.odemeler=S.odemeler.filter(o=>o.id!==x.odemeId);\n          await ogrenciOlayEkle(x.ogrenciId,x.sinifId,x.sinifAd,'odeme_silindi',null,null,{...ek,ozet:onayOdemeOzet(x.eski)+(x.eski.iade?' · ↩ '+onayTL(x.eski.iade.tutar):'')});", "          await odemeIptalEt({...x.eski,id:x.odemeId},x.sinifAd,ek);")
    s = _de(s, "    if(x.eski&&x.eski.iade)detay+=", "    if(x.eski&&x.eski.iptalNeden)detay+=`<div style=\"font-size:12.5px;color:var(--text);margin-top:3px;\">${L3('Neden','Reason','Причина')}: ${waHtmlEsc(x.eski.iptalNeden)}</div>`;\n    if(x.eski&&x.eski.iade)detay+=")
    for a, b in [("Bu Ödemeyi Sil'", "Bu Ödemeyi İptal Et'"), ("bu_odemeyi_sil:'Delete This Payment'", "bu_odemeyi_sil:'Cancel This Payment'"), ("bu_odemeyi_sil:'Удалить этот платёж'", "bu_odemeyi_sil:'Отменить этот платёж'"),
                 ("onay_silme_talebi:'Ödeme silme talebi'", "onay_silme_talebi:'Ödeme iptal talebi'"), ("onay_silme_talebi:'Payment delete request'", "onay_silme_talebi:'Payment cancel request'"), ("onay_silme_talebi:'Запрос на удаление платежа'", "onay_silme_talebi:'Запрос на отмену платежа'"),
                 ("onay_i_ozel_paket_sil:'Özel ders paketi silme talebi'", "onay_i_ozel_paket_sil:'Özel ders paketi iptal talebi'"), ("onay_i_ozel_odeme_sil:'Özel ders ödemesi silme talebi'", "onay_i_ozel_odeme_sil:'Özel ders ödemesi iptal talebi'"),
                 ("ad:'Ödeme silme (grup)'", "ad:'Ödeme iptali (grup)'"), ("ad:'Özel ders ödemesi silme'", "ad:'Özel ders ödemesi iptali'"), ("ad:'Özel ders paketi silme'", "ad:'Özel ders paketi iptali'")]:
        s = _de(s, a, b)
    s = _de(s, 'data-i18n="bu_odemeyi_sil">Bu Ödemeyi Sil</button>', 'data-i18n="bu_odemeyi_sil">Bu Ödemeyi İptal Et</button>')
    s = _de(s, "const TX_EKSTRA=[\n", "const TX_EKSTRA=[\n  ['Ödeme iptali (grup)','Payment cancellation (group)','Отмена платежа (группа)'],['Özel ders ödemesi iptali','Private lesson payment cancellation','Отмена платежа за частный урок'],['Özel ders paketi iptali','Private lesson package cancellation','Отмена пакета частных уроков'],\n"
            "  ['Eğitmen Sil','Delete Instructor','Удалить преподавателя'],['Asistan Sil','Delete Assistant','Удалить ассистента'],['Dans Türü Sil','Delete Dance Type','Удалить тип танца'],['Kayıt Formu Sil','Delete Registration Form','Удалить анкету'],['Paketten düşülmüş dersler düzenlenemez.','Lessons deducted from the package cannot be edited.','Списанные с пакета уроки изменить нельзя.'],['Erişimi Kapat','Close Access','Закрыть доступ'],['Erişimi Aç','Open Access','Открыть доступ'],['Erişimi Kapalı','Access Closed','Доступ закрыт'],\n")
    # ── Öğrenci Detayı → Ödemeler: iptal edilenler altta ──
    s = _de(s, "  } else if(OG_DETAY_TAB==='hareket'){\n    html+=dersHareketHtml(og.id);", "    html+=iptalListeHtml((g,i)=>g.ogrenciId===og.id&&i.tur!=='ozel_ders');\n  } else if(OG_DETAY_TAB==='hareket'){\n    html+=dersHareketHtml(og.id);")
    s = _de(s, "    odeme_silindi:{ikon:'🗑',renk:'var(--accent)',metin:t('olay_odeme_silindi')},", "    odeme_silindi:{ikon:'🗑',renk:'var(--accent)',metin:t('olay_odeme_silindi')},\n    odeme_iptal:{ikon:'✕',renk:'var(--accent)',metin:L3('Ödeme iptal edildi','Payment cancelled','Платёж отменён')},\n    ozel_odeme_iptal:{ikon:'✕',renk:'var(--accent)',metin:L3('Özel ders ödemesi iptal edildi','Private lesson payment cancelled','Платёж за частные уроки отменён')},\n    ozel_paket_iptal:{ikon:'✕',renk:'var(--accent)',metin:L3('Özel ders paketi iptal edildi','Private lesson package cancelled','Пакет частных уроков отменён')},\n    ozel_ders_iptal:{ikon:'✕',renk:'var(--accent)',metin:L3('Yapılmayan özel ders iptal edildi','Missed private lesson cancelled','Несостоявшийся урок отменён')},\n    bilgi_yildizlandi:{ikon:'✱',renk:'var(--text2)',metin:L3('Bilgiler yıldızlandı','Details masked','Данные скрыты')},")
    # ── Özel ders düğmeleri ──
    a = s.index("      <button class=\"btn btn-danger\" style=\"flex:1;${otSeansGecmisMi(s)?'opacity:.45;':''}\""); b = s.index("</button>", a) + 9
    s = s[:a] + "      <button class=\"btn btn-danger\" style=\"flex:1;${ozelDersBekliyorMu(id)?'opacity:.45;':''}\" onclick=\"otSeansSil('${id}')\">${ozelDersBekliyorMu(id)?L3('Onay Bekliyor','Awaiting Approval','Ждёт подтверждения'):ozelDersKilitliMi(s)?L3('✕ İptal Et','✕ Cancel','✕ Отменить'):'🗑 '+t('btn_sil')}</button>" + s[b:]
    s = _de(s, "    ${otSeansGecmisMi(s)?'<div style=\"font-size:11px;color:var(--text3);margin-top:10px;\">Geçmiş dersler silinemez.</div>':''}\n", "    ${ozelDersKilitliMi(s)?'<div style=\"font-size:11px;color:var(--text3);margin-top:10px;\">'+L3('Ders yapılmadıysa iptal edin; başka bir yönetici onaylar.','If the lesson did not happen, cancel it; another manager approves.','Если урока не было, отмените; подтвердит другой руководитель.')+'</div>':''}\n")
    s = _de(s, "        <button class=\"btn btn-danger btn-sm\" onclick=\"dersKaydiSil('${s.id}')\">${t('btn_sil')}</button>", "        <button class=\"btn btn-danger btn-sm\" style=\"white-space:nowrap;${ozelDersBekliyorMu(s.id)?'opacity:.45;':''}\" onclick=\"dersKaydiSil('${s.id}')\">${ozelDersBekliyorMu(s.id)?L3('Onay Bekliyor','Awaiting','Ждёт'):ozelDersKilitliMi(s)?L3('İptal Et','Cancel','Отменить'):t('btn_sil')}</button>")
    s = _de(s, "silOzelPaket('${p.id}')\">🗑 ${t('btn_sil')}</button>", "silOzelPaket('${p.id}')\">✕ ${L3('İptal Et','Cancel','Отменить')}</button>")
    s = _de(s, "title=\"Başlamış paket silinemez\" onclick=\"event.stopPropagation();\">🗑 ${t('btn_sil')}</button>", "title=\"Başlamış paket iptal edilemez\" onclick=\"event.stopPropagation();\">✕ ${L3('İptal Et','Cancel','Отменить')}</button>")
    s = _de(s, "onclick=\"ooSil('${o.id}')\">🗑</button>", "aria-label=\"İptal Et\" onclick=\"ooSil('${o.id}')\">✕</button>")
    # ── Kayıt formu: silme Tehlikeli İşlemler'de ──
    s = _de(s, "<button class=\"btn btn-danger btn-sm\" onclick=\"kayitBasvuruSil('${b.id}')\">Sil</button></div>`:`<div style=\"margin-top:6px;\"><button class=\"btn btn-danger btn-sm\" onclick=\"kayitBasvuruSil('${b.id}')\">Kaydı sil</button></div>`}", "</div>`:''}")
    s = _de(s, "\n      <button class=\"btn btn-danger btn-sm as-dar\" onclick=\"asHesapSil('${asEsc(h.id)}')\" aria-label=\"${L3('Sil','Delete','Удалить')}\">🗑</button></div></div>`;", "</div></div>`;")
    # ── Yönetici erişimi ──
    s = _de(s, "onclick=\"kullaniciKaldir('${k.id}')\"><span class=\"tek-satir-sigdir\">Kaldır</span></button>", "onclick=\"kullaniciErisim('${k.id}')\"><span class=\"tek-satir-sigdir\">${k.kapali?'Erişimi Aç':'Erişimi Kapat'}</span></button>")
    s = _de(s, "${waHtmlEsc(k.email||'')}</div></div>\n        <button class=\"btn btn-ghost btn-sm\" title=", "${waHtmlEsc(k.email||'')}</div></div>${k.kapali?'<span class=\"badge badge-red\" style=\"flex:none;\">Erişimi Kapalı</span>':''}\n        <button class=\"btn btn-ghost btn-sm\" title=")
    s = _de(s, "      const k=ds.exists?ds.data():null;\n      gizli=", "      const k=ds.exists?ds.data():null;\n      if(k&&k.kapali===true){if(typeof erisimKapandi==='function')erisimKapandi();return;}\n      gizli=")
    # ── Yedekten geri yükleme ──
    s = _de(s, "onclick=\"document.getElementById('restore-file').click()\"", 'onclick="yedekGeriSec()"')
    # ── Tehlikeli İşlemler düğmeleri ──
    x = "        <button class=\"btn btn-danger\" style=\"width:100%%;margin-bottom:10px;\" onclick=\"%s\">%s</button>\n"
    s = _de(s, x % ("subeSilAc()", "🏢 Şube Sil"), x % ("skSilAc('egitmen')", "⭐ Eğitmen Sil") + x % ("skSilAc('asistan')", "👤 Asistan Sil") + x % ("subeSilAc()", "🏢 Şube Sil"))
    s = _de(s, x % ("ozStudyoSilAc()", "🎓 Özel Ders Stüdyosu Sil"), x % ("ozStudyoSilAc()", "🎓 Özel Ders Stüdyosu Sil") + x % ("skSilAc('dans')", "🎵 Dans Türü Sil") + x % ("skSilAc('form')", "📋 Kayıt Formu Sil"))
    # ── Geçmişe işlemiş tatil / iptal / telafi / kira / ek gelir ──
    s = _de(s, "async function tatilSil(id){\n", "async function tatilSil(id){\n  {const _t=S.tatiller.find(x=>x.id===id);if(_t&&!await gecmisIzin(_t.tarih<bugunTarih(),(_t.ad||L3('Tatil','Holiday','Выходной'))+' · '+formatDate(_t.tarih)))return;}\n")
    s = _de(s, "  confirm_('İptali Kaldır',formatDate(tarih)", "  gecmisOnay(tarih<bugunTarih(),'İptali Kaldır',formatDate(tarih)")
    s = _de(s, "Daha önce düşülen manuel haklar geri eklenmez.',async()=>{", "Daha önce düşülen manuel haklar geri eklenmez.',async()=>{/*iptal-kaldir*/")
    a = s.index("/*iptal-kaldir*/"); b = s.index("\n  });\n}", a)
    s = s[:b] + "\n  },((S.siniflar.find(x=>x.id===siId)||{}).ad||'')+' · '+L3('Ders İptali','Cancelled Lesson','Отмена урока')+' · '+formatDate(tarih));\n}" + s[b + len("\n  });\n}"):]
    a = s.index("function telafiSil(siId,id){\n  confirm_("); s = s.replace("function telafiSil(siId,id){\n  confirm_(", "function telafiSil(siId,id){\n  const _si=S.siniflar.find(x=>x.id===siId)||{},_t=(_si.telafiler||[]).find(x=>x.id===id)||{};\n  gecmisOnay(!!_t.tarih&&(_t.tarih<bugunTarih()||(_t.tarih===bugunTarih()&&saatGeldiMi(_t.saat))),", 1)
    b = s.index("\n  });\n}", a); s = s[:b] + "\n  },(_si.ad||'')+' · '+L3('Telafi Dersi','Make-up Lesson','Отработка')+' · '+(_t.tarih?formatDate(_t.tarih):''));\n}" + s[b + len("\n  });\n}"):]
    for f, k, ad in [('gaGrupKiraSil', 'grupKiraGecmisi', "L3('Grup dersleri kirası','Group class rent','Аренда групп')"), ('gaOzelKiraSil', 'ozelKiraGecmisi', "L3('Özel ders stüdyo kirası','Private studio rent','Аренда студии')")]:
        s = _de(s, "async function %s(i){\n" % f, "async function %s(i){\n  {const _k=(GIDER_AYARLARI.%s||[])[i];if(_k&&!await gecmisIzin(_k.tarih<=bugunTarih(),%s+' · '+formatDate(_k.tarih)))return;}\n" % (f, k, ad))
    s = _de(s, "async function gaPratikKiraSil(i){\n", "async function gaPratikKiraSil(i){\n  {const _k=(GIDER_AYARLARI.pratikKiraGecmisi||[])[i];if(_k&&!await gecmisIzin(_k.tarih<=bugunTarih(),L3('Pratik kirası','Practice rent','Аренда практики')+' · '+formatDate(_k.tarih)))return;}\n")
    s = _de(s, "async function gaPratikIptalSil(tarih){\n", "async function gaPratikIptalSil(tarih){\n  if(!await gecmisIzin(tarih<bugunTarih(),L3('Pratik yapılmayan gün','No-practice day','День без практики')+' · '+formatDate(tarih)))return;\n")
    a = s.index("  if(!confirm(L3('\"{}\" silinsin mi? Girildiği ayın gelirinden de düşer.'"); b = s.index("\n", a)
    s = s[:a] + "  if((g.tarih||'')<=bugunTarih()){if(!await gecmisIzin(true,ekGelirAdGoster(g)+' · '+formatDate(g.tarih)))return;}\n  else " + s[a:b].strip() + s[b:]
    # ── Eğitmen: pasif olan yeni sınıf/derste seçilemez ──
    s = _de(s, "const EGL_ACIK=new Set();", "const EGL_ACIK=new Set();\nfunction egSecilir(dahil){return S.egitmenler.filter(e=>e.durum!=='pasif'||(dahil||[]).includes(e.id));}\nconst EG_KAPALI_BORC_TARIHI='2026-12-26'; // bu tarihten itibaren kapanan sınıfın ödenmemiş dönemi uyarıda kalır (Fatih 26 Aralık 01:47)\nfunction egKapaliBorcMu(si){return si.durum==='pasif'&&(si.kapanisTarihi||'')>=EG_KAPALI_BORC_TARIHI;}")
    s = _de(s, "    S.egitmenler.map(e=>`<option value=\"${e.id}\">${e.ad}${e.basEgitmen?' ⭐':''}</option>`).join('');", "    egSecilir((x=>x?[x.egitmenId,x.egitmen2Id]:[])(id&&S.siniflar.find(z=>z.id===id))).map(e=>`<option value=\"${e.id}\">${e.ad}${e.basEgitmen?' ⭐':''}</option>`).join('');", 2)
    s = _de(s, "+S.egitmenler.filter(e=>e.id!==seciliEg).map(", "+egSecilir([String(secili||'').slice(3)]).filter(e=>e.id!==seciliEg).map(")
    s = _de(s, "egListEl.innerHTML=S.egitmenler.length?S.egitmenler.map(e=>", "egListEl.innerHTML=S.egitmenler.length?egSecilir(secili).map(e=>")
    s = _de(s, "(asistanMi?[...S.egitmenler]:", "(asistanMi?egSecilir():", 2)
    s = _de(s, "+S.egitmenler.filter(e=>'eg:'+e.id!==ogId).map(e=>`<option value=\"${e.id}\">${e.ad}</option>`).join('');", "+egSecilir((paket&&paket.egitmenIds)||[]).filter(e=>'eg:'+e.id!==ogId).map(e=>`<option value=\"${e.id}\">${e.ad}</option>`).join('');")
    # ── Kapanan sınıfın ödenmemiş dönemi ──
    s = _de(s, "  aktifler.forEach(si=>{\n    let guncel;try{guncel=egGuncelDonemIndex(si);}", "  aktifler.concat(S.siniflar.filter(egKapaliBorcMu)).forEach(si=>{\n    let guncel;try{guncel=egGuncelDonemIndex(si);}")
    s = _de(s, "+Math.round(Number(q.tutar)||0).toLocaleString(LC())+' ₺</b></div>';});", "+Math.round(Number(q.tutar)||0).toLocaleString(LC())+' ₺</b>'+(egKapaliBorcMu(S.siniflar.find(z=>z.id===r.x.siId)||{})?'<button class=\"btn btn-green btn-sm\" style=\"flex:none;margin-left:8px;\" onclick=\"egOdemeIsaretle(\\''+r.x.siId+'\\','+r.x.idx+',\\''+q.egId+'\\',true).then(()=>egBekleyenPopupAc())\">✓ '+L3('Ödendi','Paid','Оплачено')+'</button>':'')+'</div>';});")
    s = _de(s, "      const farklar=eski?sinifFarklar({...eski,dansTuru:dansTuruId(eski)},data):[];\n", """      if(eski){ // hak edişi ödenmemiş eğitmen sınıftan ayrılırsa borcu kaybolur: önce ödenir
        let _b=[];try{egOdemeBekleyenler().filter(x=>x.siId===sid).forEach(x=>x.kisiler.forEach(k=>{if(!k.odendi&&![data.egitmenId,data.egitmen2Id].includes(k.egId))_b.push(k);}));}catch(e){}
        if(_b.length){btn.disabled=false;setSyncing(false);alert(_b[0].ad+': '+Math.round(_b.reduce((a,k)=>a+k.tutar,0)).toLocaleString(LC())+' ₺ '+L3('ödenmemiş hak edişi var. Önce Sınıf Detayları\\'nda ödendi işaretleyin, sonra eğitmeni değiştirin.','unpaid. Mark it as paid in Class Details first, then change the instructor.','не выплачено. Сначала отметьте выплату, затем меняйте преподавателя.'));return;}
      }
      const farklar=eski?sinifFarklar({...eski,dansTuru:dansTuruId(eski)},data):[];
""")
    s = _de(s, "S.ogrenciler.filter(o=>o.durum==='pasif'&&!o.asistan).forEach(og=>{", "S.ogrenciler.filter(o=>o.durum==='pasif'&&!o.asistan&&!o.yildizli).forEach(og=>{")
    i = s.rindex("</body>")
    return s[:i] + HTML.lstrip("\n") + s[i:]
