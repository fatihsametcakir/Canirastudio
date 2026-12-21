

// ── PORTAL TAKVİM ─────────────────────────────────────
function renderPortalTakvim(el,og){
  const siniflar=S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===og.id)&&(si.durum||'aktif')!=='pasif');

  if(!siniflar.length){
    el.innerHTML='<div class="empty" style="padding:32px 0;"><div class="empty-text">'+t('kayitli_sinif_yok')+'</div></div>';
    return;
  }

  // Önümüzdeki 4 hafta
  const bugun=simdikiZaman();
  const gun=bugun.getDay();
  const pztFark=gun===0?-6:1-gun;
  const pzt=new Date(bugun);pzt.setDate(bugun.getDate()+pztFark);

  const haftalar=[];
  for(let h=0;h<4;h++){
    const gunler=[];
    for(let g=0;g<7;g++){
      const d=new Date(pzt);d.setDate(pzt.getDate()+h*7+g);
      const tarih=otTarihStr(d);
      const gunDers=siniflar.filter(si=>sinifGunNo(si)===d.getDay());
      if(gunDers.length)gunler.push({tarih,d,dersler:gunDers});
    }
    if(gunler.length)haftalar.push(gunler);
  }

  let html='';
  haftalar.forEach((gunler,hi)=>{
    const basTarih=new Date(gunler[0].tarih+'T00:00:00');
    const bitTarih=new Date(gunler[gunler.length-1].tarih+'T00:00:00');
    const haftaLabel=hi===0?t('bu_hafta'):
      basTarih.toLocaleDateString(LC(),{day:'numeric',month:'long'})+
      ' – '+bitTarih.toLocaleDateString(LC(),{day:'numeric',month:'long'});

    html+=`<div class="portal-card" style="margin-bottom:10px;">
      <div style="font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${haftaLabel}</div>`;

    gunler.forEach(({tarih,d,dersler})=>{
      const tarihFmt=d.toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});
      const gecmis=tarih<bugunTarih();
      const isBugun=tarih===bugunTarih();

      dersler.forEach((si,i)=>{
        const origIdx=S.siniflar.indexOf(si);
        const renk=RENK_BAR[origIdx%RENK_BAR.length];
        const geldiMi=S.yoklamalar.some(y=>y.sinifId===si.id&&y.ogrenciId===og.id&&y.tarih===tarih);

        html+=`<div class="portal-ders-item">
          <div style="width:4px;height:40px;border-radius:2px;background:${renk};box-shadow:0 0 6px ${renk};flex-shrink:0;"></div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:600;">${si.ad}</div>
            <div style="font-size:11px;color:var(--text3);">${i===0?tarihFmt:''} · ${si.saat}</div>
          </div>
          ${gecmis||isBugun?`<span class="badge ${geldiMi?'badge-green':'badge-gray'}" style="font-size:10px;">${geldiMi?'✓ '+t('katildim'):'—'}</span>`:`<span class="badge badge-cyan" style="font-size:10px;">${t('gelecek')}</span>`}
        </div>`;
      });
    });

    html+='</div>';
  });

  el.innerHTML=html;
}
// egitmenler koleksiyonu: {ad, basEgitmen:bool}
// gider_ayarlari dokümanı: {kira, basEgitmenPayPct}
// Sınıf → egitmenId alanı

// Gider ayarları artık tek çatı altında: ayarlar/giderAyarlari
// (Eskiden ayrı bir "gider_ayarlari" koleksiyonundaydı — geriye dönük uyumluluk için oradan da okunur)

function giderDocId(){return (subeAktifMi()&&SUBE.aktif!==subeVarsayilanId())?'giderAyarlari_'+SUBE.aktif:'giderAyarlari';}
function giderSubeYenile(){GIDER_AYARLARI_YUKLENDI=false;GIDER_AYARLARI={kira:0,basEgitmenPayPct:30,grupKiraGecmisi:[],pratikKiraGecmisi:[],pratikIptalTarihleri:[],ozelKiraGecmisi:[]};
  try{raporSayfaYenile();}catch(e){}
  giderAyarlariniOnbellekleYukle().then(()=>{try{renderAll();}catch(e){}try{raporSayfaYenile();}catch(e){}});}
// Açık rapor/yönetim sayfasını (Parametreler, Gider Raporu, Tutma Oranı vb.) şube değişince yeniden çizer
function raporSayfaYenile(){
  const f={'egitmen-panel':'renderEgitmenPanel','gider-rapor':'renderGiderRapor','sinif-detaylari':'renderGiderRapor','aylik-gelir':'renderGelir','gelir-trend':'renderGelirTrend','egitmenler':'renderEgitmenlerSayfa','tutma-orani':'renderRetention','pasif-ogr':'renderDevamsizPasif','tel-eksik':'renderTelEksik','ozel-saat':'renderOzelSaatDenetim'}[PAGE];
  if(f&&typeof window[f]==='function')window[f]();
}
async function giderAyarlariniYukle(){
  try{
    const yeniSnap=await db.collection('ayarlar').doc(giderDocId()).get();
    if(yeniSnap.exists)return yeniSnap.data();
    if(giderDocId()!=='giderAyarlari')return {kira:0,basEgitmenPayPct:30,grupKiraGecmisi:[],pratikKiraGecmisi:[],pratikIptalTarihleri:[],ozelKiraGecmisi:[]}; // yeni şube: kendi boş ayarları
    // Yeni yerde yok — eski koleksiyonda var mı bak, varsa yeni yere taşı
    const eskiSnap=await db.collection('gider_ayarlari').doc('ayarlar').get();
    if(eskiSnap.exists){
      const veri=eskiSnap.data();
      try{await db.collection('ayarlar').doc('giderAyarlari').set(veri);}catch(e){}
      return veri;
    }
    return {kira:0,basEgitmenPayPct:30,grupKiraGecmisi:[],pratikKiraGecmisi:[],pratikIptalTarihleri:[],ozelKiraGecmisi:[]};
  }catch(e){
    // Okuma başarısız oldu (yetki/ağ): varsayılan boş ayarlar DÖNDÜRÜLMEZ — aksi halde kira 0 görünür
    // ve yanlışlıkla bu boş değerler kaydedilebilir. Hata yukarı iletilir, eski önbellek korunur.
    throw e;
  }
}

// ── EK GİDERLER ───────────────────────────────────────────────────────────────
function ekGiderlerListe(){return (GIDER_AYARLARI&&GIDER_AYARLARI.ekGiderler)||[];}
// Bir ek giderin verilen ayda ('YYYY-MM') geçerli aylık tutarı: tarihi o aya (ya da öncesine) denk gelen son kayıt
function ekGiderTutarAyda(g,ay){
  let tutar=0;
  (g.gecmis||[]).slice().sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')).forEach(x=>{if((x.tarih||'').slice(0,7)<=ay)tutar=Number(x.tutar)||0;});
  return tutar;
}
function ekGiderAyToplami(ay){
  const liste=ekGiderlerListe().map(g=>({id:g.id,ad:g.ad,tutar:ekGiderTutarAyda(g,ay)}));
  return {liste,toplam:liste.reduce((s,x)=>s+x.tutar,0)};
}
function ekGiderBuAy(){const s=simdikiZaman();return ayKey(s.getFullYear(),s.getMonth()+1);}
// Düşmeye başlamış gider (bugüne kadarki herhangi bir ayda tutarı > 0 olmuş) silinemez; tutar kaydı da, başladıysa silinemez
function ekGiderBaslamisMi(g){const buAy=ekGiderBuAy();return (g.gecmis||[]).some(x=>(Number(x.tutar)||0)>0&&(x.tarih||'').slice(0,7)<=buAy);}
function renderEkGiderListe(){
  const el=document.getElementById('ga-ek-gider-liste');if(!el)return;
  const liste=ekGiderlerListe();
  if(!liste.length){el.innerHTML='<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi.</div>';return;}
  const simdi=simdikiZaman(),buAy=ayKey(simdi.getFullYear(),simdi.getMonth()+1);
  el.innerHTML=liste.map(g=>{
    const simdiki=ekGiderTutarAyda(g,buAy),baslamis=ekGiderBaslamisMi(g);
    const kayitlar=(g.gecmis||[]).map((x,i)=>({...x,_i:i})).sort((a,b)=>a.tarih.localeCompare(b.tarih));
    return `<div style="background:var(--surface2);border:1px solid var(--border2);border-radius:10px;padding:10px 10px 8px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <div style="min-width:0;"><div style="font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${egEsc(g.ad)}</div>
          <div style="font-size:11.5px;color:var(--text3);">${simdiki>0?'Bu ay: <b style="color:var(--text);">'+simdiki.toLocaleString(LC())+' ₺</b> / ay':'<b style="color:var(--text2);">Şu an düşmüyor</b> (0 ₺)'}</div></div>
        <div style="display:flex;gap:2px;flex:none;">
          <button type="button" onclick="ekGiderAdDuzenle('${g.id}')" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 5px;" title="Adı değiştir">✎</button>
          ${baslamis?'':`<button type="button" onclick="ekGiderSil('${g.id}')" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 5px;" title="Gideri sil">✕</button>`}
        </div>
      </div>
      ${baslamis?'<div style="font-size:10.5px;color:var(--text3);line-height:1.4;margin-bottom:4px;">Bu gider düşmeye başladığı için silinemez. Bitirmek için bitmesini istediğin tarihten itibaren 0 ₺ olan bir tutar kaydı ekle.</div>':''}
      ${kayitlar.map(x=>`<div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--border2);padding:5px 0;font-size:12.5px;">
        <span style="cursor:pointer;" onclick="ekGiderTutarDuzenle('${g.id}',${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${(Number(x.tutar)||0).toLocaleString(LC())} ₺</b>${bolKayitDeger('ek',x)?'<span class="bol-etiket">'+L3('bölünür','split','делится')+'</span>':''}</span>
        <span style="display:flex;gap:2px;"><button type="button" onclick="ekGiderTutarDuzenle('${g.id}',${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        ${(x.tarih||'').slice(0,7)<=buAy&&baslamis?'':`<button type="button" onclick="ekGiderTutarSil('${g.id}',${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>`}</span></div>`).join('')}
      <button class="btn btn-sm btn-ghost" style="width:100%;margin-top:6px;" onclick="ekGiderTutarEkle('${g.id}')">+ Tutar değişikliği ekle</button>
    </div>`;
  }).join('');
}
async function ekGiderKaydetListe(liste){
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,undefined,undefined,undefined,undefined,liste);
    await giderAyarlariniOnbellekleYukle();
    renderEkGiderListe();
    renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
let EKG_MOD=null,EKG_ID=null,EKG_IDX=null;
function ekGiderForm(mod,baslik,alanlar){
  EKG_MOD=mod;
  document.getElementById('ekg-baslik').textContent=baslik;
  document.getElementById('ekg-ad-alan').style.display=alanlar.ad?'block':'none';
  document.getElementById('ekg-tarih-alan').style.display=alanlar.tutar?'block':'none';
  document.getElementById('ekg-bol-alan').style.display=alanlar.tutar?'block':'none';
  document.getElementById('ekg-tutar-alan').style.display=alanlar.tutar?'block':'none';
  document.getElementById('ekg-not').style.display=alanlar.tutar?'block':'none';
  openModal('m-ek-gider');
}
function ekGiderYeni(){
  EKG_ID=null;EKG_IDX=null;
  document.getElementById('ekg-ad').value='';document.getElementById('ekg-tarih').value=bugunTarih();document.getElementById('ekg-tutar').value='';document.getElementById('ekg-bol').checked=false;
  ekGiderForm('yeni','Yeni Ek Gider',{ad:true,tutar:true});
}
function ekGiderTutarEkle(id){
  EKG_ID=id;EKG_IDX=null;
  document.getElementById('ekg-tarih').value=bugunTarih();document.getElementById('ekg-tutar').value='';
  {const g=ekGiderlerListe().find(x=>x.id===id);const l=((g&&g.gecmis)||[]).slice().sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||''));document.getElementById('ekg-bol').checked=l.length?bolKayitDeger('ek',l[l.length-1]):false;}
  ekGiderForm('tutar','Tutar Değişikliği Ekle',{ad:false,tutar:true});
}
function ekGiderTutarDuzenle(id,i){
  const g=ekGiderlerListe().find(x=>x.id===id);const k=g&&(g.gecmis||[])[i];if(!k)return;
  EKG_ID=id;EKG_IDX=i;
  document.getElementById('ekg-tarih').value=k.tarih;document.getElementById('ekg-tutar').value=k.tutar;document.getElementById('ekg-bol').checked=bolKayitDeger('ek',k);
  ekGiderForm('tutar','Tutarı Düzenle',{ad:false,tutar:true});
}
function ekGiderAdDuzenle(id){
  const g=ekGiderlerListe().find(x=>x.id===id);if(!g)return;
  EKG_ID=id;EKG_IDX=null;document.getElementById('ekg-ad').value=g.ad;
  ekGiderForm('ad','Gider Adını Değiştir',{ad:true,tutar:false});
}
async function ekGiderKaydet(){
  const kopya=JSON.parse(JSON.stringify(ekGiderlerListe()));
  if(EKG_MOD==='yeni'||EKG_MOD==='ad'){
    const ad=document.getElementById('ekg-ad').value.trim();
    if(!ad){alert('Lütfen gider adını yaz.');return;}
    if(EKG_MOD==='ad'){const g=kopya.find(x=>x.id===EKG_ID);if(g)g.ad=ad;}
  }
  if(EKG_MOD==='yeni'||EKG_MOD==='tutar'){
    const tarih=document.getElementById('ekg-tarih').value;
    if(!tarih){alert('Lütfen bir tarih seç.');return;}
    const ts=document.getElementById('ekg-tutar').value,tutar=parseFloat(ts);
    if(ts===''||isNaN(tutar)||tutar<0){alert('Lütfen geçerli bir tutar gir (bitirmek için 0).');return;}
    if(EKG_MOD==='yeni'){
      kopya.push({id:'eg'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),ad:document.getElementById('ekg-ad').value.trim(),gecmis:[{tarih,tutar,bol:document.getElementById('ekg-bol').checked}]});
    }else{
      const g=kopya.find(x=>x.id===EKG_ID);if(!g)return;
      g.gecmis=(g.gecmis||[]).filter((x,i)=>i!==EKG_IDX&&x.tarih!==tarih);g.gecmis.push({tarih,tutar,bol:document.getElementById('ekg-bol').checked});
    }
  }
  closeModal('m-ek-gider');
  await ekGiderKaydetListe(kopya);
}
async function ekGiderTutarSil(id,i){
  const eski=JSON.parse(JSON.stringify(ekGiderlerListe())),yeni=JSON.parse(JSON.stringify(eski));
  const g=yeni.find(x=>x.id===id);if(!g)return;
  if((g.gecmis[i].tarih||'').slice(0,7)<=ekGiderBuAy()&&ekGiderBaslamisMi(g)){alert('Geçmiş aya işlemiş tutar kaydı silinemez. Düzeltmek için kaydı düzenle ya da yeni tarihli bir kayıt ekle.');return;}
  g.gecmis.splice(i,1);
  await ekGiderKaydetListe(yeni);
  geriAlBildirimi('Tutar kaydı silindi',()=>ekGiderKaydetListe(eski));
}
async function ekGiderSil(id){
  const eski=JSON.parse(JSON.stringify(ekGiderlerListe()));
  const g=eski.find(x=>x.id===id);if(!g)return;
  if(ekGiderBaslamisMi(g)){alert('Bu gider düşmeye başladığı için silinemez. Bitirmek için, bitmesini istediğin tarihten itibaren 0 ₺ olan bir tutar kaydı ekle.');return;}
  confirm_('Gider silinsin mi?','"'+g.ad+'" ve tüm tutar geçmişi silinir; geçmiş aylardaki giderlerden de kalkar.',async()=>{
    await ekGiderKaydetListe(eski.filter(x=>x.id!==id));
    geriAlBildirimi('Gider silindi',()=>ekGiderKaydetListe(eski));
  });
}

// ── Ek Gelirler (tek seferlik, girildiği ayın gelirine eklenir) ──
function ekGelirlerListe(){return (GIDER_AYARLARI&&GIDER_AYARLARI.ekGelirler)||[];}
function ekGelirAdGoster(g){return (g&&g.ad)?g.ad:L3('Ek gelir','Extra income','Доп. доход');}
function ekGelirAyToplami(ay){
  const liste=ekGelirlerListe().filter(g=>(g.tarih||'').slice(0,7)===ay&&(Number(g.tutar)||0)>0)
    .map(g=>({id:g.id,ad:ekGelirAdGoster(g),tutar:Number(g.tutar)||0,tarih:g.tarih,aciklama:g.aciklama||''}))
    .sort((a,b)=>a.tarih.localeCompare(b.tarih));
  return {liste,toplam:liste.reduce((s,x)=>s+x.tutar,0)};
}
function renderEkGelirListe(){
  const el=document.getElementById('ga-ek-gelir-liste');if(!el)return;
  const liste=ekGelirlerListe().slice().sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||''));
  if(!liste.length){el.innerHTML='<div style="font-size:11px;color:var(--text3);">'+L3('Henüz eklenmedi.','Nothing added yet.','Пока ничего не добавлено.')+'</div>';return;}
  el.innerHTML=liste.map(g=>`<div style="background:var(--surface2);border:1px solid var(--border2);border-left:3px solid var(--green);border-radius:10px;padding:9px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <div style="min-width:0;flex:1;"><div style="font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${egEsc(ekGelirAdGoster(g))}</div>
        <div style="font-size:11.5px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${formatDateTamYil(g.tarih)}${g.aciklama?' · '+egEsc(g.aciklama):''}</div></div>
      <div style="display:flex;align-items:center;gap:2px;flex:none;"><b style="color:var(--sr-pos);font-size:14px;margin-right:4px;white-space:nowrap;">+${(Number(g.tutar)||0).toLocaleString(LC())} ₺</b>
        <button type="button" onclick="ekGelirDuzenle('${g.id}')" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 5px;" title="${L3('Düzenle','Edit','Изменить')}">✎</button>
        <button type="button" onclick="ekGelirSil('${g.id}')" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 5px;" title="${L3('Sil','Delete','Удалить')}">✕</button></div>
    </div>`).join('');
}
async function ekGelirKaydetListe(liste){
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,undefined,undefined,undefined,undefined,undefined,liste);
    await giderAyarlariniOnbellekleYukle();
    renderEkGelirListe();
    renderAll();
  }catch(e){alert(L3('Hata: ','Error: ','Ошибка: ')+e.message);}
  setSyncing(false);
}
let EKGL_ID=null;
function ekGelirForm(baslik){document.getElementById('ekgl-baslik').textContent=baslik;openModal('m-ek-gelir');}
function ekGelirYeni(){
  EKGL_ID=null;
  document.getElementById('ekgl-ad').value='';document.getElementById('ekgl-tarih').value=bugunTarih();
  document.getElementById('ekgl-tutar').value='';document.getElementById('ekgl-acik').value='';
  ekGelirForm(L3('Yeni Ek Gelir','New Extra Income','Новый доп. доход'));
}
function ekGelirDuzenle(id){
  const g=ekGelirlerListe().find(x=>x.id===id);if(!g)return;
  EKGL_ID=id;
  document.getElementById('ekgl-ad').value=g.ad||'';document.getElementById('ekgl-tarih').value=g.tarih||'';
  document.getElementById('ekgl-tutar').value=g.tutar;document.getElementById('ekgl-acik').value=g.aciklama||'';
  ekGelirForm(L3('Ek Geliri Düzenle','Edit Extra Income','Изменить доп. доход'));
}
async function ekGelirKaydet(){
  const ad0=document.getElementById('ekgl-ad').value.trim(),tarih0=document.getElementById('ekgl-tarih').value;
  if(!ad0){alert(L3('Lütfen gelir adını yaz.','Please enter the income name.','Введите название дохода.'));return;}
  if(!tarih0){alert(L3('Lütfen bir tarih seç.','Please select a date.','Выберите дату.'));return;}
  const ts=document.getElementById('ekgl-tutar').value,tutar=parseFloat(ts);
  if(ts===''||isNaN(tutar)||tutar<=0){alert(L3('Lütfen geçerli bir tutar gir.','Please enter a valid amount.','Введите корректную сумму.'));return;}
  const kopya=JSON.parse(JSON.stringify(ekGelirlerListe()));
  const kayit={ad:ad0,tutar,tarih:tarih0,aciklama:document.getElementById('ekgl-acik').value.trim()};
  if(EKGL_ID){const g=kopya.find(x=>x.id===EKGL_ID);if(!g)return;Object.assign(g,kayit);}
  else kopya.push({id:'gl'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),...kayit});
  closeModal('m-ek-gelir');
  await ekGelirKaydetListe(kopya);
}
async function ekGelirSil(id){
  const eski=JSON.parse(JSON.stringify(ekGelirlerListe()));
  const g=eski.find(x=>x.id===id);if(!g)return;
  if(!confirm(L3('"{}" silinsin mi? Girildiği ayın gelirinden de düşer.','Delete "{}"? It will also be removed from that month\'s income.','Удалить «{}»? Она также будет убрана из дохода этого месяца.').replace('{}',ekGelirAdGoster(g))))return;
  await ekGelirKaydetListe(eski.filter(x=>x.id!==id));
  geriAlBildirimi(L3('Gelir silindi','Income deleted','Доход удалён'),()=>ekGelirKaydetListe(eski));
}
async function giderAyarlariniKaydet(kira,pct,grupKiraGecmisi,pratikKiraGecmisi,pratikIptalTarihleri,ozelKiraGecmisi,pratikIptalAciklamalari,ekGiderler,ekGelirler){
  // Ayarlar henüz başarıyla okunmadıysa kaydetme: boş varsayılanlar mevcut kira geçmişinin üzerine yazılmasın
  if(!GIDER_AYARLARI_YUKLENDI){await giderAyarlariTazele(true);if(!GIDER_AYARLARI_YUKLENDI)throw new Error('Gider ayarları yüklenemedi, tekrar deneyin.');}
  const veri={kira:parseFloat(kira)||0,basEgitmenPayPct:parseFloat(pct)||0};
  if(grupKiraGecmisi!==undefined)veri.grupKiraGecmisi=grupKiraGecmisi;
  else if(GIDER_AYARLARI.grupKiraGecmisi)veri.grupKiraGecmisi=GIDER_AYARLARI.grupKiraGecmisi;
  if(pratikKiraGecmisi!==undefined)veri.pratikKiraGecmisi=pratikKiraGecmisi;
  else if(GIDER_AYARLARI.pratikKiraGecmisi)veri.pratikKiraGecmisi=GIDER_AYARLARI.pratikKiraGecmisi;
  if(pratikIptalTarihleri!==undefined)veri.pratikIptalTarihleri=pratikIptalTarihleri;
  else if(GIDER_AYARLARI.pratikIptalTarihleri)veri.pratikIptalTarihleri=GIDER_AYARLARI.pratikIptalTarihleri;
  if(ozelKiraGecmisi!==undefined)veri.ozelKiraGecmisi=ozelKiraGecmisi;
  else if(GIDER_AYARLARI.ozelKiraGecmisi)veri.ozelKiraGecmisi=GIDER_AYARLARI.ozelKiraGecmisi;
  if(pratikIptalAciklamalari!==undefined)veri.pratikIptalAciklamalari=pratikIptalAciklamalari;
  else if(GIDER_AYARLARI.pratikIptalAciklamalari)veri.pratikIptalAciklamalari=GIDER_AYARLARI.pratikIptalAciklamalari;
  if(GIDER_AYARLARI.egOdemeler)veri.egOdemeler=GIDER_AYARLARI.egOdemeler;
  if(ekGiderler!==undefined)veri.ekGiderler=ekGiderler;
  else if(GIDER_AYARLARI.ekGiderler)veri.ekGiderler=GIDER_AYARLARI.ekGiderler;
  if(ekGelirler!==undefined)veri.ekGelirler=ekGelirler;
  else if(GIDER_AYARLARI.ekGelirler)veri.ekGelirler=GIDER_AYARLARI.ekGelirler;
  if(GIDER_AYARLARI.egOdemeTutarlari)veri.egOdemeTutarlari=GIDER_AYARLARI.egOdemeTutarlari;
  // Kira/gider ayarları doğrudan yazılmaz: değişiklik başka bir yöneticinin onayına gider
  const GA_ETIKET={ekGiderler:'Ek giderler',ekGelirler:'Ek gelirler',kira:'Özel ders kirası (eski alan)',basEgitmenPayPct:'Baş eğitmen payı %',grupKiraGecmisi:'Grup dersleri kirası',pratikKiraGecmisi:'Cumartesi pratik kirası',pratikIptalTarihleri:'Pratik iptal günleri',ozelKiraGecmisi:'Özel ders kirası',pratikIptalAciklamalari:'Pratik iptal açıklamaları'};
  const gaMetin=x=>x&&x.gecmis?(x.ad+' ['+x.gecmis.map(g=>formatDate(g.tarih)+' → '+(Number(g.tutar)||0).toLocaleString(LC())+' ₺').join(', ')+']'):x&&typeof x==='object'?(x.tarih?(x.ad&&!x.gecmis?x.ad+' · ':'')+formatDate(x.tarih)+(x.tutar!=null?' → '+(Number(x.tutar)||0).toLocaleString(LC())+' ₺':''):JSON.stringify(x)):String(x);
  const degisen=[],farklar=[];
  for(const k of Object.keys(GA_ETIKET)){
    if(!(k in veri))continue;
    const eskiV=GIDER_AYARLARI[k],yeniV=veri[k];
    if(JSON.stringify(eskiV??null)===JSON.stringify(yeniV??null))continue;
    degisen.push(k);
    if(Array.isArray(yeniV)||Array.isArray(eskiV)){
      const eA=(eskiV||[]).map(z=>JSON.stringify(z)),yA=(yeniV||[]).map(z=>JSON.stringify(z));
      const sil=(eskiV||[]).filter((z,i)=>!yA.includes(eA[i])).map(gaMetin),ekl=(yeniV||[]).filter((z,i)=>!eA.includes(yA[i])).map(gaMetin);
      farklar.push({ad:GA_ETIKET[k],eski:sil.join('; ')||'—',yeni:ekl.join('; ')||'—'});
    }else if(eskiV&&yeniV&&typeof eskiV==='object'&&typeof yeniV==='object'){
      const ks=[...new Set([...Object.keys(eskiV),...Object.keys(yeniV)])].filter(z=>(eskiV[z]||'')!==(yeniV[z]||''));
      farklar.push({ad:GA_ETIKET[k],eski:ks.map(z=>z+': '+(eskiV[z]||'—')).join('; ')||'—',yeni:ks.map(z=>z+': '+(yeniV[z]||'—')).join('; ')||'—'});
    }else farklar.push({ad:GA_ETIKET[k],eski:String(eskiV??'—'),yeni:String(yeniV??'—')});
  }
  if(!degisen.length)return;
  const ok=await onayIste('gider_ayar',giderDocId()+':'+degisen.join(','),'Kira / Gider ayarları',[],farklar,{docId:giderDocId(),degisen,veri});
  if(!ok)throw new Error(t('onay_zaten'));
  return 'onay';
}
ONAY_ISLEM.gider_ayar=async(a,ek)=>{
  const ref=db.collection('ayarlar').doc(a.docId);
  const d=await ref.get();const yeni={...(d.exists?d.data():{})};
  for(const k of a.degisen)yeni[k]=a.veri[k];
  await ref.set(yeni);
  try{await giderAyarlariniOnbellekleYukle();}catch(e){}
};

// Senkron erişim için önbellek — özel ders stüdyo kirası, grup dersleri kira geçmişi
// ve Cumartesi pratik kirası geçmişi/iptalleri birçok yerde senkron render fonksiyonunda kullanılıyor
let GIDER_AYARLARI={kira:0,basEgitmenPayPct:30,grupKiraGecmisi:[],pratikKiraGecmisi:[],pratikIptalTarihleri:[],ozelKiraGecmisi:[]};
let GIDER_AYARLARI_YUKLENDI=false;
let _giderAyarSon=0;
// Ayarları sunucudan okuyup önbelleğe alır. Değiştiyse true döner. Başarısızsa eski önbellek korunur.
async function giderAyarlariniOnbellekleYukle(){
  try{
    const yeni=await giderAyarlariniYukle();
    const degisti=!GIDER_AYARLARI_YUKLENDI||JSON.stringify(yeni)!==JSON.stringify(GIDER_AYARLARI);
    GIDER_AYARLARI=yeni;GIDER_AYARLARI_YUKLENDI=true;_giderAyarSon=Date.now();
    return degisti;
  }catch(e){console.warn('Gider ayarları okunamadı:',e);return false;}
}
// Kısa süre içinde tekrar tekrar okumamak için sınırlı yenileme (force=true: hemen oku)
async function giderAyarlariTazele(force){
  if(!force&&GIDER_AYARLARI_YUKLENDI&&Date.now()-_giderAyarSon<60000)return false;
  return giderAyarlariniOnbellekleYukle();
}

const EGL_ACIK=new Set();
function egNorm(x){return String(x||'').toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c');}
function egSatirHtml(e){
  const ac=EGL_ACIK.has(e.id);
  const rol=(e.basEgitmen?t('bas_egitmen'):t('asistan_egitmen'))+(egOzelPayPct(e)!==null?' · '+t('ozel_dersler')+' %'+egOzelPayPct(e):'');
  return `<div class="egs ${ac?'acik':''}" data-id="${e.id}" style="background:${e.basEgitmen?'var(--purplebg)':'var(--surface2)'};border-color:${e.basEgitmen?'#a78bfa40':'var(--border2)'};">
    <div class="egs-ust" onclick="egSatirAc('${e.id}')">
      <div class="egs-simge">${e.basEgitmen?'⭐':'👤'}</div>
      <div class="egs-metin"><div class="egs-ad">${e.ad}</div><div class="egs-rol">${rol}</div></div>
      <span class="egs-ok"></span>
    </div>
    <div class="egs-alt">
      <button class="btn btn-sm" style="background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="egitmenDuzenle('${e.id}')">${t('btn_duzenle_kisa')}</button>
      <button class="btn btn-danger btn-sm" ${YETKI_SAHIP_MI?'':'disabled title="'+t('egf_sil_sahip')+'" style="opacity:.4;cursor:not-allowed;"'} onclick="egitmenSil('${e.id}')">${t('btn_sil')}</button>
    </div>
  </div>`;
}
function egSatirlarHtml(){
  const q=egNorm((document.getElementById('eg-liste-ara')||{}).value||'').trim();
  const hepsi=[...S.egitmenler].sort((x,y)=>(y.basEgitmen?1:0)-(x.basEgitmen?1:0)||(x.ad||'').localeCompare(y.ad||'',LC()));
  const l=q?hepsi.filter(e=>egNorm(e.ad).includes(q)||String(e.tel||'').replace(/\D/g,'').includes(q.replace(/\D/g,'')||'\u0000')):hepsi;
  if(!hepsi.length)return '<div style="font-size:13px;color:var(--text2);padding:8px 0 4px;">'+t('henuz_egitmen_yok')+'</div>';
  if(!l.length)return '<div style="font-size:13px;color:var(--text2);padding:8px 0 4px;">'+L3('Sonuç bulunamadı.','No results found.','Ничего не найдено.')+'</div>';
  const bas=l.filter(e=>e.basEgitmen),ast=l.filter(e=>!e.basEgitmen);
  const grup=(b,x)=>(bas.length&&ast.length?`<div class="egs-grup">${b} · ${x.length}</div>`:'')+x.map(egSatirHtml).join('');
  return grup(L3('Baş Eğitmenler','Head Instructors','Главные тренеры'),bas)+grup(L3('Asistan Eğitmenler','Assistant Instructors','Тренеры-ассистенты'),ast);
}
function egSatirAc(id){
  EGL_ACIK.has(id)?EGL_ACIK.delete(id):EGL_ACIK.add(id);
  const el=document.querySelector('#eg-satirlar .egs[data-id="'+id+'"]');if(el)el.classList.toggle('acik',EGL_ACIK.has(id));
}
function egListeAra(){
  const el=document.getElementById('eg-satirlar');if(el)el.innerHTML=egSatirlarHtml();
  toggleClear('eg-liste-ara-clear',(document.getElementById('eg-liste-ara')||{value:''}).value);
}
function egitmenKartHtml(){
  const ara=S.egitmenler.length>=7?`<div class="search-wrap" style="margin-bottom:10px;"><input id="eg-liste-ara" placeholder="${L3('Eğitmen ara...','Search instructors...','Поиск тренера...')}" oninput="egListeAra()" style="width:100%;background:var(--surface2);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);padding:11px 38px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;outline:none;"/><button id="eg-liste-ara-clear" class="search-clear" onclick="clearSearch('eg-liste-ara',egListeAra)">✕</button><span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:15px;color:var(--text3);pointer-events:none;">🔍</span></div>`:'';
  return `
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#a78bfa14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #a78bfa35;">
      <div style="font-size:12px;font-weight:600;color:var(--purple);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('egitmenler')}${S.egitmenler.length>6?' · '+S.egitmenler.length:''}</div>
      ${ara}
      <div id="eg-satirlar">${egSatirlarHtml()}</div>
      <button class="btn btn-accent" style="width:100%;margin-top:8px;" onclick="egitmenEkleModal()">＋ ${t('egitmen_ekle')}</button>
    </div>`;
}
// Parametreler paneli (tatil, pratik, kira)
async function renderEgitmenPanel(){
  renderTatilListe();
  const el=document.getElementById('egitmen-panel-content2')||document.getElementById('egitmen-panel-content');
  if(!el)return;
  await giderAyarlariTazele(true);
  const ayarlar=GIDER_AYARLARI;

  const legacySiniflar=S.siniflar.filter(si=>si.kira);

  let html=`
    ${legacySiniflar.length?`
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#ff6b6b14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #ff6b6b35;">
      <div style="font-size:12px;font-weight:600;color:var(--accent);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('x_legacy_baslik')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${t('x_legacy_acik')}</div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
        ${legacySiniflar.map(si=>`<div style="font-size:12.5px;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:8px 10px;display:flex;justify-content:space-between;"><span>${si.ad}</span><b>${(si.kira||0).toLocaleString(LC())} ₺</b></div>`).join('')}
      </div>
      <button class="btn btn-accent" style="width:100%;" onclick="tumLegacyKiralariTemizle()">${t('x_legacy_btn')}</button>
    </div>`:''}

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#22d3ee14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #22d3ee35;">
      <div style="font-size:12px;font-weight:600;color:var(--cyan);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('x_grup_kira_baslik')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${t('x_grup_kira_acik')}</div>
      <div id="ga-grup-kira-liste" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="gaGrupKiraEkle()">${t('x_kira_ekle_btn')}</button>
    </div>

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#34d39914,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #34d39935;">
      <div style="font-size:12px;font-weight:600;color:var(--green);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('x_pratik_kira_baslik')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${t('x_pratik_kira_acik')}</div>
      <div id="ga-pratik-kira-liste" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="gaPratikKiraEkle()">${t('x_pratik_kira_btn')}</button>
    </div>

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#ff6b6b14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #ff6b6b35;">
      <div style="font-size:12px;font-weight:600;color:var(--accent);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">🎓 ${t('ozel_ders_studyo_kirasi')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${t('ozel_kira_aciklama')} Tutar değişirse (zam vb.) buraya yeni bir kayıt ekle — geçmiş aylar eski tutarla hesaplanmaya devam eder.</div>
      <div id="ga-ozel-kira-liste" style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="gaOzelKiraEkle()">${t('x_kira_ekle_btn')}</button>
    </div>

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#fbbf2414,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #fbbf2440;">
      <div style="font-size:12px;font-weight:600;color:var(--amber);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">🧾 Ek Giderler</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">Kira ve eğitmen paylarının dışındaki aylık giderler (ev kirası, reklam, ekstra maaş vb.). Tutar değişirse yeni bir tarihli kayıt ekle; geçmiş aylar eski tutarla hesaplanmaya devam eder. Gider Raporu ve net kâra işler.</div>
      <div id="ga-ek-gider-liste" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="ekGiderYeni()">+ Yeni Ek Gider</button>
    </div>
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#34d39914,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #34d39940;">
      <div style="font-size:12px;font-weight:600;color:var(--green);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;"><svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg> Ek Gelirler</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">Ders ödemeleri dışındaki tek seferlik gelirler (bağış, etkinlik, satış vb.). Girildiği tarihin ayının gelirine bir kez eklenir.</div>
      <div id="ga-ek-gelir-liste" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="ekGelirYeni()">+ Yeni Ek Gelir</button>
    </div>
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#a78bfa14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #a78bfa40;">
      <div style="font-size:12px;font-weight:600;color:var(--purple);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">🎭 ${L3('Dans Türleri','Dance Types','Типы танца')}</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${L3('Stüdyoda verilen dans türleri (Bachata, Salsa, Reggaeton…). Yeni sınıf açarken seçilir; Sınıflar sekmesinde süzülür, Raporlar\'da gelir türe göre görünür.','Dance types taught at the studio (Bachata, Salsa, Reggaeton…). Chosen when a class is created; filters the Classes tab and splits income in Reports.','Типы танца в студии (Бачата, Сальса, Реггетон…). Выбирается при создании класса; фильтр во вкладке «Классы», доход по типам в отчётах.')}</div>
      <div id="dans-liste" style="margin-bottom:10px;"></div>
      <button class="btn btn-ghost" style="width:100%;margin-bottom:8px;" onclick="dansEkle()">${L3('+ Yeni Dans Türü','+ New Dance Type','+ Новый тип танца')}</button>
      <button class="btn btn-accent" style="width:100%;" onclick="dansKaydet()">${t('btn_kaydet')}</button>
    </div>`;

  el.innerHTML=html;
  renderGaGrupKiraListe();
  renderGaOzelKiraListe();
  renderGaPratikKiraListe();
  renderGaPratikIptalListe();
  renderEkGiderListe();
  renderEkGelirListe();
  dansTaslakYukle();dansCiz();
  kartAkordeon('egitmen-panel');
}
async function tumLegacyKiralariTemizle(){
  const legacySiniflar=S.siniflar.filter(si=>si.kira);
  if(!legacySiniflar.length)return;
  confirm_('Eski Kira Kayıtlarını Temizle',`${legacySiniflar.length} sınıftaki sabit kira kaydı kaldırılacak, hepsi ortak kira geçmişini kullanmaya başlayacak.`,async()=>{
    setSyncing(true);
    try{
      for(const si of legacySiniflar){
        await db.collection('siniflar').doc(si.id).update({kira:null});
        si.kira=null;
      }
      _poll('siniflar');
      renderEgitmenPanel();
    }catch(e){alert('Hata: '+e.message);}
    setSyncing(false);
  });
}

function renderGaGrupKiraListe(){
  const el=document.getElementById('ga-grup-kira-liste');
  if(!el)return;
  const liste=(GIDER_AYARLARI.grupKiraGecmisi||[]).map((x,i)=>({...x,_i:i})).sort((a,b)=>a.tarih.localeCompare(b.tarih));
  if(!liste.length){el.innerHTML='<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi — hiçbir sınıfın kirası hesaba katılmaz.</div>';return;}
  el.innerHTML=liste.map(x=>`
    <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:7px 10px;font-size:12.5px;">
      <span style="cursor:pointer;" onclick="gaGrupKiraDuzenle(${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${(x.tutar||0).toLocaleString(LC())} ₺</b></span>
      <div style="display:flex;gap:2px;">
        <button type="button" onclick="gaGrupKiraDuzenle(${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        <button type="button" onclick="gaGrupKiraSil(${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>
      </div>
    </div>`).join('');
}
async function gaGrupKiraKaydetListe(liste){
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,liste);
    await giderAyarlariniOnbellekleYukle();
    renderGaGrupKiraListe();
    renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
let GK_DUZENLE_IDX=null;
function gaGrupKiraEkle(){
  GK_DUZENLE_IDX=null;
  document.getElementById('gk-baslik').textContent=t('x_kira_ekle');
  document.getElementById('gk-tarih').value=bugunTarih();
  document.getElementById('gk-tutar').value='';
  openModal('m-grup-kira');
}
function gaGrupKiraDuzenle(i){
  const mevcut=(GIDER_AYARLARI.grupKiraGecmisi||[])[i];
  if(!mevcut)return;
  GK_DUZENLE_IDX=i;
  document.getElementById('gk-baslik').textContent=t('x_kira_duzenle');
  document.getElementById('gk-tarih').value=mevcut.tarih;
  document.getElementById('gk-tutar').value=mevcut.tutar||'';
  openModal('m-grup-kira');
}
async function gaGrupKiraKaydet(){
  const tarih=document.getElementById('gk-tarih').value;
  if(!tarih){alert('Lütfen bir tarih seç.');return;}
  const tutarStr=document.getElementById('gk-tutar').value;
  const tutar=parseFloat(tutarStr);
  if(!tutarStr||isNaN(tutar)){alert('Lütfen geçerli bir tutar gir.');return;}
  // Düzenleniyorsa o kaydı çıkar; hedef tarihte başka bir kayıt varsa onu da çıkar (üzerine yazılır)
  const liste=(GIDER_AYARLARI.grupKiraGecmisi||[]).filter((x,idx)=>idx!==GK_DUZENLE_IDX&&x.tarih!==tarih);
  liste.push({tarih,tutar});
  closeModal('m-grup-kira');
  await gaGrupKiraKaydetListe(liste);
}
async function gaGrupKiraSil(i){
  const liste=(GIDER_AYARLARI.grupKiraGecmisi||[]).slice();
  const _eski=(GIDER_AYARLARI.grupKiraGecmisi||[]).slice();
  liste.splice(i,1);
  await gaGrupKiraKaydetListe(liste);
  geriAlBildirimi('Kira kaydı silindi',()=>gaGrupKiraKaydetListe(_eski));
}

function renderGaOzelKiraListe(){
  const el=document.getElementById('ga-ozel-kira-liste');
  if(!el)return;
  const liste=(GIDER_AYARLARI.ozelKiraGecmisi||[]).map((x,i)=>({...x,_i:i})).sort((a,b)=>a.tarih.localeCompare(b.tarih));
  if(!liste.length){
    el.innerHTML=`<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi${GIDER_AYARLARI.kira?' — eski sabit tutar ('+(GIDER_AYARLARI.kira||0).toLocaleString(LC())+' ₺) kullanılıyor':' — hiçbir tutar hesaba katılmaz'}.</div>`;
    return;
  }
  el.innerHTML=liste.map(x=>`
    <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:7px 10px;font-size:12.5px;">
      <span style="cursor:pointer;" onclick="gaOzelKiraDuzenle(${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${(x.tutar||0).toLocaleString(LC())} ₺</b>${bolKayitDeger('ozel',x)?'<span class="bol-etiket">'+L3('bölünür','split','делится')+'</span>':''}</span>
      <div style="display:flex;gap:2px;">
        <button type="button" onclick="gaOzelKiraDuzenle(${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        <button type="button" onclick="gaOzelKiraSil(${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>
      </div>
    </div>`).join('');
}
async function gaOzelKiraKaydetListe(liste){
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,undefined,undefined,liste);
    await giderAyarlariniOnbellekleYukle();
    renderGaOzelKiraListe();
    renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
let OK_DUZENLE_IDX=null;
function gaOzelKiraEkle(){
  OK_DUZENLE_IDX=null;
  document.getElementById('ok-baslik').textContent=t('x_kira_ekle');
  document.getElementById('ok-tarih').value=bugunTarih();
  document.getElementById('ok-tutar').value=GIDER_AYARLARI.kira||'';
  {const l=(GIDER_AYARLARI.ozelKiraGecmisi||[]).slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));document.getElementById('ok-bol').checked=l.length?bolKayitDeger('ozel',l[l.length-1]):false;}
  openModal('m-ozel-kira');
}
function gaOzelKiraDuzenle(i){
  const mevcut=(GIDER_AYARLARI.ozelKiraGecmisi||[])[i];
  if(!mevcut)return;
  OK_DUZENLE_IDX=i;
  document.getElementById('ok-baslik').textContent=t('x_kira_duzenle');
  document.getElementById('ok-tarih').value=mevcut.tarih;
  document.getElementById('ok-tutar').value=mevcut.tutar||'';
  document.getElementById('ok-bol').checked=bolKayitDeger('ozel',mevcut);
  openModal('m-ozel-kira');
}
async function gaOzelKiraKaydet(){
  const tarih=document.getElementById('ok-tarih').value;
  if(!tarih){alert('Lütfen bir tarih seç.');return;}
  const tutarStr=document.getElementById('ok-tutar').value;
  const tutar=parseFloat(tutarStr);
  if(!tutarStr||isNaN(tutar)){alert('Lütfen geçerli bir tutar gir.');return;}
  const liste=(GIDER_AYARLARI.ozelKiraGecmisi||[]).filter((x,idx)=>idx!==OK_DUZENLE_IDX&&x.tarih!==tarih);
  liste.push({tarih,tutar,bol:document.getElementById('ok-bol').checked});
  closeModal('m-ozel-kira');
  await gaOzelKiraKaydetListe(liste);
}
async function gaOzelKiraSil(i){
  const liste=(GIDER_AYARLARI.ozelKiraGecmisi||[]).slice();
  const _eski=(GIDER_AYARLARI.ozelKiraGecmisi||[]).slice();
  liste.splice(i,1);
  await gaOzelKiraKaydetListe(liste);
  geriAlBildirimi('Kira kaydı silindi',()=>gaOzelKiraKaydetListe(_eski));
}

function renderGaPratikKiraListe(){
  const el=document.getElementById('ga-pratik-kira-liste');
  if(!el)return;
  const liste=(GIDER_AYARLARI.pratikKiraGecmisi||[]).map((x,i)=>({...x,_i:i})).sort((a,b)=>a.tarih.localeCompare(b.tarih));
  if(!liste.length){el.innerHTML='<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi — pratik kirası payı hesaplanmıyor.</div>';return;}
  el.innerHTML=liste.map(x=>`
    <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:7px 10px;font-size:12.5px;">
      <span style="cursor:pointer;" onclick="gaPratikKiraDuzenle(${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${x.saat||0} ${L3('saat','h','ч')} × ${(x.saatlikUcret||0).toLocaleString(LC())} ₺</b>${bolKayitDeger('pratik',x)?'<span class="bol-etiket">'+L3('bölünür','split','делится')+'</span>':''}</span>
      <div style="display:flex;gap:2px;">
        <button type="button" onclick="gaPratikKiraDuzenle(${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        <button type="button" onclick="gaPratikKiraSil(${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>
      </div>
    </div>`).join('');
}
async function gaPratikKiraKaydetListe(liste){
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,liste);
    await giderAyarlariniOnbellekleYukle();
    renderGaPratikKiraListe();
    renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
let PK_DUZENLE_IDX=null;
function gaPratikKiraEkle(){
  PK_DUZENLE_IDX=null;
  document.getElementById('pk-baslik').textContent=t('x_pratik_kira_ekle');
  document.getElementById('pk-tarih').value=bugunTarih();
  document.getElementById('pk-saat').value='';
  document.getElementById('pk-saatlik-ucret').value='';
  {const l=(GIDER_AYARLARI.pratikKiraGecmisi||[]).slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));document.getElementById('pk-bol').checked=l.length?bolKayitDeger('pratik',l[l.length-1]):true;}
  openModal('m-pratik-kira');
}
function gaPratikKiraDuzenle(i){
  const mevcut=(GIDER_AYARLARI.pratikKiraGecmisi||[])[i];
  if(!mevcut)return;
  PK_DUZENLE_IDX=i;
  document.getElementById('pk-baslik').textContent=t('x_pratik_kira_duzenle');
  document.getElementById('pk-tarih').value=mevcut.tarih;
  document.getElementById('pk-saat').value=mevcut.saat||'';
  document.getElementById('pk-saatlik-ucret').value=mevcut.saatlikUcret||'';
  document.getElementById('pk-bol').checked=bolKayitDeger('pratik',mevcut);
  openModal('m-pratik-kira');
}
async function gaPratikKiraKaydet(){
  const tarih=document.getElementById('pk-tarih').value;
  if(!tarih){alert('Lütfen bir tarih seç.');return;}
  const saatStr=document.getElementById('pk-saat').value;
  const saat=parseFloat(saatStr);
  if(!saatStr||isNaN(saat)){alert('Lütfen geçerli bir saat gir.');return;}
  const ucretStr=document.getElementById('pk-saatlik-ucret').value;
  const saatlikUcret=parseFloat(ucretStr);
  if(!ucretStr||isNaN(saatlikUcret)){alert('Lütfen geçerli bir saatlik ücret gir.');return;}
  const liste=(GIDER_AYARLARI.pratikKiraGecmisi||[]).filter((x,idx)=>idx!==PK_DUZENLE_IDX&&x.tarih!==tarih);
  liste.push({tarih,saat,saatlikUcret,bol:document.getElementById('pk-bol').checked});
  closeModal('m-pratik-kira');
  await gaPratikKiraKaydetListe(liste);
}
async function gaPratikKiraSil(i){
  const liste=(GIDER_AYARLARI.pratikKiraGecmisi||[]).slice();
  const _eski=(GIDER_AYARLARI.pratikKiraGecmisi||[]).slice();
  liste.splice(i,1);
  await gaPratikKiraKaydetListe(liste);
  geriAlBildirimi('Pratik kirası silindi',()=>gaPratikKiraKaydetListe(_eski));
}

function renderGaPratikIptalListe(){
  const el=document.getElementById('ga-pratik-iptal-liste');
  if(!el)return;
  const liste=(GIDER_AYARLARI.pratikIptalTarihleri||[]).slice().sort();
  if(!liste.length){el.innerHTML='<div style="font-size:11px;color:var(--text3);">Henüz işaretlenmedi — her dönemde tam 4 Cumartesi sayılır.</div>';return;}
  el.innerHTML=liste.map(tarih=>{
    const gun=new Date(tarih+'T00:00:00').getDay();
    const cumartesiDegil=gun!==6;
    return `
    <div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface2);border:1px solid var(--border2);border-radius:8px;padding:7px 10px;font-size:12.5px;">
      <span style="min-width:0;">${formatDateTamYil(tarih)}${cumartesiDegil?' <span style="color:var(--amber);">(Cumartesi değil — hesaba etkisi olmaz)</span>':' — pratik yapılmadı'}${((GIDER_AYARLARI.pratikIptalAciklamalari||{})[tarih])?'<div style="font-size:11px;color:var(--text2);margin-top:2px;">'+String((GIDER_AYARLARI.pratikIptalAciklamalari||{})[tarih]).replace(/</g,'&lt;')+'</div>':''}</span>
      <button type="button" onclick="gaPratikIptalSil('${tarih}')" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Kaldır">✕</button>
    </div>`;
  }).join('');
}
function gaPratikIptalEkle(){
  document.getElementById('pi-tarih').value=bugunTarih();
  document.getElementById('pi-ad').value='';
  openModal('m-pratik-iptal');
}
function gaPratikIptalKaydetForm(){
  const tarih=document.getElementById('pi-tarih').value;
  if(!tarih){alert('Lütfen bir tarih seç.');return;}
  closeModal('m-pratik-iptal');
  gaPratikIptalKaydet(tarih,document.getElementById('pi-ad').value.trim());
}
async function gaPratikIptalKaydet(tarih,ad){
  const liste=(GIDER_AYARLARI.pratikIptalTarihleri||[]).filter(x=>x!==tarih);
  liste.push(tarih);
  const acik={...(GIDER_AYARLARI.pratikIptalAciklamalari||{})};
  if(ad)acik[tarih]=ad;else delete acik[tarih];
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,undefined,liste,undefined,acik);
    await giderAyarlariniOnbellekleYukle();
    renderGaPratikIptalListe();
    renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
async function gaPratikIptalSil(tarih){
  const liste=(GIDER_AYARLARI.pratikIptalTarihleri||[]).filter(x=>x!==tarih);
  const acik={...(GIDER_AYARLARI.pratikIptalAciklamalari||{})};delete acik[tarih];
  const _eskiL=(GIDER_AYARLARI.pratikIptalTarihleri||[]).slice(),_eskiA={...(GIDER_AYARLARI.pratikIptalAciklamalari||{})};
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,undefined,liste,undefined,acik);
    await giderAyarlariniOnbellekleYukle();
    renderGaPratikIptalListe();
    renderAll();
    geriAlBildirimi('Gün silindi',async()=>{await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,undefined,_eskiL,undefined,_eskiA);await giderAyarlariniOnbellekleYukle();renderGaPratikIptalListe();renderAll();});
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}

async function egitmenAyarKaydet(){
  const kira=document.getElementById('ga-kira')?.value;
  setSyncing(true);
  try{
    const _gr=await giderAyarlariniKaydet(kira,GIDER_AYARLARI.basEgitmenPayPct||0);
    await giderAyarlariniOnbellekleYukle();
    if(_gr!=='onay')toastGoster('✓ '+t('ayarlar_kaydedildi'));
    renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}

function egitmenEkleModal(id){
  EDIT_EGITMEN=id||null;
  const e=id?S.egitmenler.find(x=>x.id===id):null;
  document.getElementById('m-kayit-islem-title').textContent=id?t('egitmeni_duzenle'):t('yeni_egitmen');
  document.getElementById('m-kayit-islem-content').innerHTML=`
    <div class="field"><label>${t('ad_soyad')}</label>
      <input id="eg-ad" value="${e?e.ad:''}" placeholder="${t('ad_soyad')}" style="background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;color:var(--text);font-family:DM Sans,sans-serif;font-size:14px;outline:none;width:100%;"/>
    </div>
    <div style="margin-bottom:14px;">
      <label style="font-size:12px;color:var(--text3);display:block;margin-bottom:6px;">${t('egf_tel')}</label>
      <input id="eg-tel" type="tel" value="${e&&e.tel?e.tel:''}" placeholder="905551112233" style="background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;color:var(--text);font-family:DM Sans,sans-serif;font-size:14px;outline:none;width:100%;"/>
      <div style="font-size:11px;color:var(--text3);margin-top:4px;">${t('egf_tel_not')}</div>
      ${e&&e.tel?`<button class="btn btn-ghost btn-sm" style="margin-top:8px;" onclick="egitmenSifreSifirla('${e.id}')">${t('egf_sifirla')}</button>`:''}
    </div>
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;">
      <input type="checkbox" id="eg-bas" ${e?.basEgitmen?'checked':''} onchange="egOzelPctGuncelle()" style="width:18px;height:18px;accent-color:var(--purple);cursor:pointer;"/>
      <label for="eg-bas" style="font-size:14px;cursor:pointer;">${t('bas_egitmen')} ⭐</label>
    </div>
    <div style="margin-bottom:16px;">
      <label style="font-size:12px;color:var(--text3);display:block;margin-bottom:6px;">${t('egf_ozel_pct')}</label>
      <input id="eg-ozel-pct" type="number" inputmode="decimal" min="0" max="100" step="1" value="${e&&e.basEgitmen?100:(e&&e.ozelPayPct!==undefined&&e.ozelPayPct!==null&&e.ozelPayPct!==''?e.ozelPayPct:'')}" placeholder="%" style="background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;color:var(--text);font-family:DM Sans,sans-serif;font-size:14px;outline:none;width:100%;box-sizing:border-box;"/>
      <div style="font-size:11px;color:var(--text3);margin-top:4px;">${t('egf_ozel_pct_not')}</div>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')" data-i18n="btn_iptal">İptal</button>
      <button class="btn btn-accent" style="flex:1;" onclick="egitmenKaydet()" data-i18n="btn_kaydet">Kaydet</button>
    </div>`;
  openModal('m-kayit-islem');
  egOzelPctGuncelle();
  if(!id)setTimeout(()=>document.getElementById('eg-ad')?.focus(),300); // düzenlemede klavye kendiliğinden açılmasın; yeni eğitmende ad alanına odaklan
}

function egOzelPctGuncelle(){
  const bas=document.getElementById('eg-bas')?.checked,i=document.getElementById('eg-ozel-pct');
  if(!i)return;
  if(bas){i.value=100;i.disabled=true;}else{i.disabled=false;if(i.value==='100')i.value='';}
}
function egitmenDuzenle(id){egitmenEkleModal(id);}
function egitmenSifreSifirla(id){
  const e=S.egitmenler.find(x=>x.id===id);if(!e)return;
  confirm_(t('egf_sifirla_baslik'),e.ad+(LANG==='ru'?t('egf_sifirla_acik'):' '+t('egf_sifirla_acik').replace(/^'/,'\u2019')),async()=>{
    setSyncing(true);
    try{
      await db.collection('egitmen_hesaplar').doc(id).delete();
      try{
        const oturumlar=(await fsTumBelgeler('portal_oturum')).filter(o=>o.egitmenId===id);
        for(const o of oturumlar)await db.collection('portal_oturum').doc(o.id).delete();
        const t10=String(e.tel||'').replace(/\D/g,'').slice(-10);
        if(t10)await db.collection('portal_kilit').doc('etel_'+t10).delete();
      }catch(e2){console.warn('Oturum temizliği yapılamadı:',e2);}
      toastGoster('✓ '+t('egf_sifirlandi'));
    }catch(err){alert('Hata: '+err.message);}
    setSyncing(false);
  });
}

async function egitmenKaydet(){
  const ad=document.getElementById('eg-ad')?.value.trim();
  const basEgitmen=document.getElementById('eg-bas')?.checked||false;
  const tel=(document.getElementById('eg-tel')?.value||'').replace(/[^\d+]/g,'').slice(0,20);
  const pctHam=(document.getElementById('eg-ozel-pct')?.value||'').trim();
  let ozelPayPct=basEgitmen?100:(pctHam===''?null:Math.max(0,Math.min(100,parseFloat(pctHam))));
  if(ozelPayPct!==null&&!isFinite(ozelPayPct))ozelPayPct=null;
  if(!ad){alert(t('ad_zorunlu'));return;}
  if(tel&&tel.replace(/\D/g,'').length<10){alert(t('egf_tel_min'));return;}
  {const t10=tel.replace(/\D/g,'').slice(-10);if(t10&&S.egitmenler.some(x=>x.id!==EDIT_EGITMEN&&String(x.tel||'').replace(/\D/g,'').slice(-10)===t10)){alert(t('egf_tel_cakisma'));return;}}
  setSyncing(true);
  try{
    if(EDIT_EGITMEN){
      const eid=EDIT_EGITMEN,eskiE=S.egitmenler.find(x=>x.id===eid)||{};
      const eskiPct=eskiE.ozelPayPct===undefined||eskiE.ozelPayPct===null?(eskiE.basEgitmen?100:null):eskiE.ozelPayPct;
      const farklar=[];
      if((eskiE.ad||'')!==ad)farklar.push({ad:t('ad_soyad'),eski:eskiE.ad||'—',yeni:ad});
      if((eskiE.tel||'')!==tel)farklar.push({ad:t('lbl_telefon'),eski:eskiE.tel||'—',yeni:tel||'—'});
      if(!!eskiE.basEgitmen!==basEgitmen)farklar.push({ad:t('bas_egitmen'),eski:eskiE.basEgitmen?'✓':'—',yeni:basEgitmen?'✓':'—'});
      if(eskiPct!==ozelPayPct)farklar.push({ad:t('ozel_dersler')+' %',eski:eskiPct===null?'—':'%'+eskiPct,yeni:ozelPayPct===null?'—':'%'+ozelPayPct});
      if(farklar.length){
        // Komisyon yüzdesi / baş eğitmen değişikliği gelir-gider hesabını etkiler: onaya gider
        setSyncing(false);
        confirm_(onayBaslik('egitmen_duzenle'),onayAciklama('egitmen_duzenle'),async()=>{if(await onayIste('egitmen_duzenle',eid,eskiE.ad||ad,[],farklar,{id:eid,veri:{ad,basEgitmen,tel,ozelPayPct}})){closeModal('m-kayit-islem');}});
        return;
      }
      await db.collection('egitmenler').doc(EDIT_EGITMEN).update({ad,basEgitmen,tel,ozelPayPct});
    } else {
      await db.collection('egitmenler').add({ad,basEgitmen,tel,ozelPayPct,olusturma:Date.now()});
    }
    closeModal('m-kayit-islem');_poll('egitmenler');
    toastGoster('✓ '+t('egitmen_kaydedildi'));
    setTimeout(()=>renderEgitmenlerSayfa(),400);
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}

ONAY_ISLEM.egitmen_duzenle=async(a,ek)=>{
  const d=await db.collection('egitmenler').doc(a.id).get();if(!d.exists)throw new OnayGecersiz();
  await db.collection('egitmenler').doc(a.id).update(a.veri);
  _poll('egitmenler');setTimeout(()=>{try{renderEgitmenlerSayfa();}catch(e){}},400);
};
async function egitmenSil(id){
  if(!YETKI_SAHIP_MI){showToast(t('egf_sil_sahip'),'error');return;} // eğitmeni yalnızca işletme sahibi silebilir
  const e=S.egitmenler.find(x=>x.id===id);
  if(!e)return;
  confirm_(t('egitmeni_sil'),e.ad+' '+t('egitmen_silinecek'),async()=>{
    setSyncing(true);
    const _y=yedekAl([['egitmenler',id]]);
    await db.collection('egitmenler').doc(id).delete();
    _poll('egitmenler');setSyncing(false);
    setTimeout(()=>renderEgitmenlerSayfa(),400);
    geriAlBildirimi('Eğitmen silindi',()=>yedegiGeriYukle(_y,()=>setTimeout(()=>renderEgitmenlerSayfa(),400)));
  });
}

// ── GİDER RAPORU ───────────────────────────────────────
// Gider Raporu'nda sınıf bazlı (kira/asistan) hesap için gösterilecek dönem:
// seçili ay güncel aysa sınıfın güncel dönemi, başka bir aysa o ayın son gününü içeren dönem.
function giderSinifDonemIdx(si){
  if(GIDER_DONEM_IDX[si.id]!=null)return GIDER_DONEM_IDX[si.id];
  const simdi=simdikiZaman();
  const guncelAy=simdi.getFullYear()+'-'+String(simdi.getMonth()+1).padStart(2,'0');
  if(!GIDER_AY||GIDER_AY===guncelAy)return sinifGuncelDonemIndex(si);
  const [y,m]=GIDER_AY.split('-').map(Number);
  const son=new Date(y,m,0);
  const str=son.getFullYear()+'-'+String(son.getMonth()+1).padStart(2,'0')+'-'+String(son.getDate()).padStart(2,'0');
  // Dönemler 28 gün olduğu için ay sonu çoğu zaman bir SONRAKİ ayda biten dönemin içine düşer
  // (Kasım ve Aralık aynı dönemi gösterirdi). Bu yüzden seçilen ayda BİTEN dönem alınır.
  let i=Math.max(0,sinifDonemIndex(si,str));
  const ar=sinifDonemAraligi(si,i);
  if(i>0&&ar.bitis>son)i--;
  return i;
}
function sinifDonemDegistir(siId,delta){
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return;
  const guncel=giderSinifDonemIdx(si);
  GIDER_DONEM_IDX[siId]=Math.max(0,guncel+delta);
  renderGiderRapor();
}
// Bir sınıfın belirli bir DÖNEMİ için kira, asistan payı ve baş eğitmen kârı dağılımı.
// Gider Raporu ve eğitmen paneli gelir özeti aynı hesabı kullanır (rakamlar birebir aynı olsun diye tek yerde).
function sinifDonemPayHesapla(si,donemIdx,aktifSinifSayisi){
  const egitmen=S.egitmenler.find(e=>e.id===si.egitmenId);
  const egitmen2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  const asistanPct=(si.asistanPct||0)/100;
  const asistan2Pct=(si.asistan2Pct||0)/100;

  // Eğitmen payı hesaplaması, TAKVİM AYINA göre değil sınıfın KENDİ döneminin
  // (Dönem Başlangıç Tarihi'nden itibaren 4 haftalık bloklar) hangi bloğu
  // gösteriliyorsa ona göre, o dönemde GERÇEKTEN verilen derslere göre yapılır.
  const donemAralik=sinifDonemAraligi(si,donemIdx);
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
  // öncesi eski mantık: aktif sınıf sayısına eşit bölünür.
  let pratikPay;
  if(donemBasStr>=BOL_YENI_BASLANGIC)pratikPay=pratikBolunurMu(donemBasStr)?(bolunmusPay(si,donemAralik.bas,donemAralik.bitis,pratikDonemTutari)||0):0;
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


// ── EĞİTMEN (asistan) ÖDEME BİLDİRİMİ ─────────────────────────────
// Her sınıfın 4 haftalık dönemi bitince, baş eğitmen olmayan eğitmenlere ödeme yapılır.
// Ödenmemiş biten dönemler Gelir/Gider sekmesinde uyarı çıkarır; tikler ayarlar/giderAyarlari*.egOdemeler'e yazılır.
const EG_ODEME_BASLANGIC='2026-11-01'; // bu tarihten önce biten dönemler için uyarı çıkarmaz
let EG_BEKLEYEN=[];
function egOdemeAnahtar(siId,idx,egId){return siId+'|'+idx+'|'+egId;}
function egOdemeYapildiMi(siId,idx,egId){return !!((GIDER_AYARLARI.egOdemeler||{})[egOdemeAnahtar(siId,idx,egId)]);}
function egOdemeBekleyenler(){
  const sonuc=[];
  if(!GIDER_AYARLARI_YUKLENDI)return sonuc;
  const bugun=bugunTarih();
  const aktifler=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif');
  aktifler.forEach(si=>{
    let guncel;try{guncel=sinifGuncelDonemIndex(si);}catch(e){return;}
    for(let idx=0;idx<guncel;idx++){
      let d;try{d=sinifDonemPayHesapla(si,idx,aktifler.length);}catch(e){continue;}
      if(!d)continue;
      const bitisStr=d.donemAralik.bitis.getFullYear()+'-'+String(d.donemAralik.bitis.getMonth()+1).padStart(2,'0')+'-'+String(d.donemAralik.bitis.getDate()).padStart(2,'0');
      if(bitisStr>=bugun)continue;
      const kisiler=[];
      if(d.egitmen&&!d.egitmen.basEgitmen&&d.asistanOdeme>0)kisiler.push({egId:d.egitmen.id,ad:d.egitmen.ad,tutar:d.asistanOdeme});
      if(d.egitmen2&&!d.egitmen2.basEgitmen&&d.asistan2Odeme>0)kisiler.push({egId:d.egitmen2.id,ad:d.egitmen2.ad,tutar:d.asistan2Odeme});
      if(!kisiler.length)continue;
      kisiler.forEach(k=>{k.odendi=egOdemeYapildiMi(si.id,idx,k.egId);});
      if(kisiler.every(k=>k.odendi))continue;
      sonuc.push({siId:si.id,siAd:si.ad,idx,bas:d.donemAralik.bas,bitis:d.donemAralik.bitis,kisiler});
    }
  });
  return sonuc;
}
// Sınıf Detayları kartındaki uyarıya basınca: ödenmemiş eğitmen ücretleri, sınıf gruplu
function egBekleyenPopupAc(ev){
  if(ev){ev.stopPropagation();ev.preventDefault();}
  try{EG_BEKLEYEN=egOdemeBekleyenler();}catch(e){}
  const L=LANG==='en'?{b:'Unpaid instructor fees',d:'Period',gun:'days overdue',bugun:'Payment day is today',top:'Total',yok:'No unpaid instructor fees'}
        :LANG==='ru'?{b:'Неоплаченные выплаты преподавателям',d:'Период',gun:'дн. просрочки',bugun:'День оплаты сегодня',top:'Итого',yok:'Нет неоплаченных выплат'}
        :{b:'Ödenmemiş eğitmen ücretleri',d:'Dönem',gun:'gün gecikmiş',bugun:'Ödeme günü bugün',top:'Toplam',yok:'Ödenmemiş eğitmen ücreti yok'};
  document.getElementById('eg-pp-baslik').textContent=L.b;
  const fm=d=>new Date(d).toLocaleDateString(LC(),{day:'numeric',month:'long'});
  const bg=new Date(bugunTarih()+'T00:00:00');
  const gruplar={};let toplam=0;
  EG_BEKLEYEN.forEach(x=>{const k=x.kisiler.filter(q=>!q.odendi);if(!k.length)return;(gruplar[x.siId]=gruplar[x.siId]||{ad:x.siAd,satirlar:[]}).satirlar.push({x,k});});
  const ids=Object.keys(gruplar).sort((a,b)=>gruplar[a].ad.localeCompare(gruplar[b].ad,'tr'));
  let h='';
  ids.forEach(id=>{
    const g=gruplar[id];g.satirlar.sort((a,b)=>a.x.idx-b.x.idx);
    let gt=0;g.satirlar.forEach(r=>r.k.forEach(q=>{gt+=Number(q.tutar)||0;}));toplam+=gt;
    h+='<div class="eg-pp-grup"><div class="eg-pp-bas"><span class="eg-pp-ad">'+waHtmlEsc(g.ad)+'</span><span class="eg-pp-top">'+Math.round(gt).toLocaleString(LC())+' ₺</span></div>';
    g.satirlar.forEach(r=>{
      const od=new Date(r.x.bitis);od.setHours(0,0,0,0);od.setDate(od.getDate()+1);
      const gec=Math.round((bg-od)/86400000);
      h+='<div class="eg-pp-donem"><div class="eg-pp-dbas"><span>'+L.d+' '+(r.x.idx+1)+' · '+fm(r.x.bas)+' – '+fm(r.x.bitis)+'</span><span class="eg-pp-gec">'+(gec>0?gec+' '+L.gun:L.bugun)+'</span></div>';
      r.k.forEach(q=>{h+='<div class="eg-pp-kisi"><span>'+waHtmlEsc(q.ad)+'</span><b>'+Math.round(Number(q.tutar)||0).toLocaleString(LC())+' ₺</b></div>';});
      h+='</div>';
    });
    h+='</div>';
  });
  document.getElementById('eg-pp-icerik').innerHTML=ids.length?('<div class="eg-pp-genel"><span>'+L.top+'</span><b>'+Math.round(toplam).toLocaleString(LC())+' ₺</b></div>'+h):'<div class="empty"><div class="empty-text">'+L.yok+'</div></div>';
  openModal('m-eg-bekleyen');
}
document.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('eg-uyari-alan'))egBekleyenPopupAc(e);});
function egBildirimGuncelle(){
  try{
    if(!GIDER_AYARLARI_YUKLENDI){
      if(!egBildirimGuncelle._bekliyor){egBildirimGuncelle._bekliyor=true;giderAyarlariTazele().then(()=>{egBildirimGuncelle._bekliyor=false;if(GIDER_AYARLARI_YUKLENDI)egBildirimGuncelle();}).catch(()=>{egBildirimGuncelle._bekliyor=false;});}
      return;
    }
    EG_BEKLEYEN=egOdemeBekleyenler();
  }catch(e){EG_BEKLEYEN=[];}
  const n=EG_BEKLEYEN.length;
  document.querySelectorAll('.nav-item.c-gg').forEach(b=>b.classList.toggle('eg-uyari',n>0));
  document.querySelectorAll('.gg-card.gg-sinif').forEach(b=>{b.classList.toggle('eg-uyari',n>0);const r=b.querySelector('.eg-rozet');if(r)r.textContent=n>0?'!':'';
    let g=b.querySelector('.eg-gecikme');if(!g){const alt=b.querySelector('.eg-alt');if(!alt)return;g=document.createElement('div');g.className='eg-gecikme';g.style.cssText='margin-top:2px;font-size:11.5px;font-weight:600;line-height:1.3;color:#e11d2e;';alt.insertAdjacentElement('afterend',g);}
    if(!(n>0)){g.style.display='none';g.textContent='';return;}
    const bg=new Date(bugunTarih()+'T00:00:00');let enEski=0;
    EG_BEKLEYEN.forEach(x=>{const od=new Date(x.bitis);od.setHours(0,0,0,0);od.setDate(od.getDate()+1);enEski=Math.max(enEski,Math.round((bg-od)/86400000));});
    g.style.display='block';g.textContent=enEski>0?t('eg_en_eski').replace('{n}',enEski):t('eg_odeme_bugun');
  });
}
async function egOdemeIsaretle(siId,idx,egId,yapildi){
  const eski=GIDER_AYARLARI.egOdemeler||{};
  const yeni=Object.assign({},eski);
  const k=egOdemeAnahtar(siId,idx,egId);
  const eskiT=GIDER_AYARLARI.egOdemeTutarlari||{},yeniT=Object.assign({},eskiT);
  if(yapildi){yeni[k]=Date.now();const _tt=egDonemKisiTutar(siId,idx,egId);if(_tt!==null)yeniT[k]=Math.round(_tt);}else{delete yeni[k];delete yeniT[k];}
  GIDER_AYARLARI.egOdemeler=yeni;GIDER_AYARLARI.egOdemeTutarlari=yeniT;
  egBildirimGuncelle();try{renderGiderRapor();}catch(e){}
  try{
    await db.collection('ayarlar').doc(giderDocId()).update({egOdemeler:yeni,egOdemeTutarlari:yeniT});
  }catch(e){
    GIDER_AYARLARI.egOdemeler=eski;GIDER_AYARLARI.egOdemeTutarlari=eskiT;egBildirimGuncelle();try{renderGiderRapor();}catch(e2){}
    showToast('Kaydedilemedi, tekrar deneyin');
  }
}
// Dönem satırındaki (eğitmen payı) yanıp sönme + tik: yalnızca ödemesi bekleyen dönem için
function egBekleyenAyKey(b){const d=new Date(b.bitis);d.setHours(0,0,0,0);d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function egYolDugme(yon,adimAy){
  const anahtarlar=[...new Set(EG_BEKLEYEN.filter(b=>b.kisiler.some(k=>!k.odendi)).map(egBekleyenAyKey))].sort();
  const hedef=yon==='geri'?anahtarlar.filter(k=>k<GIDER_AY).pop():anahtarlar.find(k=>k>GIDER_AY);
  const sembol=yon==='geri'?'‹':'›';
  if(!hedef)return `<button class="btn btn-ghost btn-sm" onclick="giderAyDegis('${adimAy}')">${sembol}</button>`;
  const [y,m]=hedef.split('-').map(Number);
  const ad=new Date(y,m-1,1).toLocaleDateString(LC(),{month:'long',year:'numeric'});
  return `<button class="btn btn-ghost btn-sm eg-yol" title="${ad}: ödenmemiş eğitmen tutarı var" aria-label="${ad}: ödenmemiş eğitmen tutarı var" onclick="giderAyDegis('${hedef}')">${sembol}</button>`;
}
function egOdenmemisToplam(siId){
  return EG_BEKLEYEN.filter(b=>b.siId===siId&&egBekleyenAyKey(b)===GIDER_AY).reduce((t,b)=>t+b.kisiler.filter(k=>!k.odendi).reduce((x,k)=>x+k.tutar,0),0);
}
function egOdenmemisEtiket(siId){
  const n=egOdenmemisToplam(siId);if(!(n>0))return '';
  return `<div class="eg-odenmemis"><span class="eg-donem-unlem2">!</span> (Ödenmemiş eğitmen tutarı: ${n.toLocaleString(LC())} ₺)</div>`;
}
function egSatirDurum(siId,idx,egId,bitis){
  if(egOdemeYapildiMi(siId,idx,egId))return 'odendi';
  const bugun=new Date(bugunTarih()+'T00:00:00');
  if(!bitis||bitis>=bugun)return ''; // dönem henüz bitmedi
  const bek=EG_BEKLEYEN.some(x=>x.siId===siId&&x.idx===idx&&x.kisiler.some(k=>k.egId===egId));
  return bek?'bekliyor':'gecmis';
}
function egSatirSinif(siId,idx,egId,bitis,tutar){if(!(tutar>0))return '';const d=egSatirDurum(siId,idx,egId,bitis);return d==='bekliyor'?' eg-satir-yan':d==='odendi'?' eg-satir-ok':'';}
function egSatirTik(siId,idx,egId,bitis,tutar){
  if(!(tutar>0))return '';
  const d=egSatirDurum(siId,idx,egId,bitis);if(!d)return '';
  return `<button class="eg-tik eg-tik-kucuk${d==='odendi'?' on':''}" onclick="event.stopPropagation();egOdemeIsaretle('${siId}',${idx},'${egId}',${d!=='odendi'})" aria-label="Ödendi">✓</button>`;
}
function egBekleyenBlokHtml(siId){
  const liste=EG_BEKLEYEN.filter(b=>b.siId===siId);
  if(!liste.length)return '';
  const fmt=dt=>dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});
  return liste.map(b=>`<div class="eg-bekleyen">
    <div class="eg-bekleyen-baslik">❗ ${b.idx+1}. dönem bitti — ödeme zamanı <span>(${fmt(b.bas)} – ${fmt(b.bitis)})</span></div>
    ${b.kisiler.map(k=>`<div class="eg-bekleyen-satir${k.odendi?' odendi':''}">
      <span class="eg-bekleyen-ad">👤 ${k.ad}</span>
      <span class="eg-bekleyen-tutar">${k.tutar.toLocaleString(LC())} ₺</span>
      <button class="eg-tik${k.odendi?' on':''}" onclick="egOdemeIsaretle('${b.siId}',${b.idx},'${k.egId}',${!k.odendi})" aria-label="Ödendi">✓</button>
    </div>`).join('')}
  </div>`).join('');
}
async function renderGiderRapor(){
  const el=document.getElementById('gider-rapor-content');
  if(!el)return;

  const simdi=simdikiZaman();
  if(!GIDER_AY) GIDER_AY=`${simdi.getFullYear()}-${String(simdi.getMonth()+1).padStart(2,'0')}`;

  const [yil,ay]=GIDER_AY.split('-').map(Number);
  const ayLabel_=new Date(yil,ay-1,1).toLocaleDateString(LC(),{month:'long',year:'numeric'});
  const oncekiAy=`${ay===1?yil-1:yil}-${String(ay===1?12:ay-1).padStart(2,'0')}`;
  const sonrakiAy=`${ay===12?yil+1:yil}-${String(ay===12?1:ay+1).padStart(2,'0')}`;
  const buAyKey=ayKey(yil,ay);

  const basEgitmenler=S.egitmenler.filter(e=>e.basEgitmen);
  const basEgitmen=basEgitmenler[0]||null; // geriye dönük uyumluluk

  // ── Gelir (o ay kasaya giren) ──────
  const _ayB=ayBilgiHazirla();
  const _ah=ayHesapla(buAyKey,_ayB);
  const grupGelir=_ah.grupGelir;
  const ozelGelir=_ah.ozelGelir;
  const toplamGelir=_ah.toplamGelir;
  const _bitti=(()=>{const s=simdikiZaman();return buAyKey<ayKey(s.getFullYear(),s.getMonth()+1);})();
  const _onc=_bitti?ayHesapla(oncekiAy,_ayB):null;
  const _oncAd=new Date(ay===1?yil-1:yil,(ay===1?12:ay-1)-1,1).toLocaleDateString(LC(),{month:'long'});
  const _gore=L3(_oncAd+' ayına göre','vs '+_oncAd,'к прошлому месяцу');
  const _dSatir=(fark,metin)=>{const r=fark>0?'var(--green)':fark<0?'var(--accent)':'var(--text3)',o=fark>0?'↑':fark<0?'↓':'=';return '<div class="gecen-ay-degisim" style="font-size:11px;font-weight:600;color:'+r+';margin-top:2px;white-space:nowrap;text-align:right;">'+o+' '+metin+' <span style="font-weight:500;color:var(--text3);">'+_gore+'</span></div>';};
  const _gelirDelta=(_onc&&_onc.toplamGelir>0)?_dSatir(toplamGelir-_onc.toplamGelir,(()=>{const y=Math.abs(Math.round((toplamGelir-_onc.toplamGelir)/_onc.toplamGelir*100));return LANG==='tr'?'%'+y:y+'%';})()):'';

  // ── Sınıf bazlı hesaplama ─────────────────────────────
  // Asistan varsa:
  //   asistanOdeme = sinifGelir × (asistanPct/100)          → GİDER
  //   basEgitmenKar = sinifGelir − asistanOdeme − kira      → GELİR (gider değil)
  // Baş eğitmen varsa:
  //   basEgitmenKar = sinifGelir − kira                     → GELİR (gider değil)

  const _aktifler=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif');
  const sinifDetaylar=_ah.siniflar.map(d=>{d.idx=Math.max(0,_aktifler.indexOf(d.si));return d;});
  // Gider Raporu'nda sınıflar gün ve saate göre dizilir (renkler d.idx ile sabit kalır)
  {const gi=d=>{const k=SINIF_GUNLER.indexOf(d.si.gun);return k<0?99:k;};sinifDetaylar.sort((a,b)=>gi(a)-gi(b)||saatSiraDegeri(a.si.saat)-saatSiraDegeri(b.si.saat)||(a.si.ad||'').localeCompare(b.si.ad||'','tr'));}

  const toplamKira=sinifDetaylar.reduce((s,d)=>s+d.kira,0);
  const toplamPratikKira=_ah.pratik; // bölünen + bölünmeyen toplam
  const toplamAsistanOdeme=sinifDetaylar.reduce((s,d)=>s+d.asistanOdeme+d.asistan2Odeme,0);
  const toplamBasEgitmenKar=sinifDetaylar.reduce((s,d)=>s+d.basEgitmenKar,0);
  // Her baş eğitmen için kendi sınıflarının kârı — artık her sınıfın karPaylari
  // listesi üzerinden dağıtılıyor, böylece iki baş eğitmenli sınıflarda ikisi
  // de kendi payını alıyor (eskiden sadece 1. eğitmen slotuna yazılıyordu).
  const basEgitmenKarMap={};
  basEgitmenler.forEach(be=>{basEgitmenKarMap[be.id]=0;});
  let atanamamisKar=0;
  sinifDetaylar.forEach(d=>{
    d.karPaylari.forEach(kp=>{
      if(kp.egitmenId&&basEgitmenKarMap.hasOwnProperty(kp.egitmenId)){
        basEgitmenKarMap[kp.egitmenId]+=kp.tutar;
      } else {
        // Eğitmeni yok veya baş eğitmen değil — kârı tüm baş eğitmenlere eşit böl
        atanamamisKar+=kp.tutar;
      }
    });
  });
  if(basEgitmenler.length>0){
    const payBasina=Math.round(atanamamisKar/basEgitmenler.length);
    basEgitmenler.forEach(be=>{basEgitmenKarMap[be.id]+=payBasina;});
  }
  // Özel ders gelirini de ilgili baş eğitmenin kârına ekle
  let ozelAtanamamisKar=0;
  ozelGelirKalemleri().forEach(p=>{
    if(!p.tarih)return;
    const d=new Date(p.tarih+'T00:00:00');
    if(ayKey(d.getFullYear(),d.getMonth()+1)!==buAyKey)return;
    const atananBas=(p.egitmenIds||[]).map(id=>basEgitmenler.find(e=>e.id===id)).find(Boolean);
    const kom=ozelKalemKomisyon(p);
    if(atananBas&&basEgitmenKarMap.hasOwnProperty(atananBas.id)){
      basEgitmenKarMap[atananBas.id]+=p.tutar||0;
    }else if(kom){
      ozelAtanamamisKar+=kom.studyo; // eğitmenin payı gider; kalan stüdyo kârı
    }else{
      ozelAtanamamisKar+=p.tutar||0;
    }
  });
  const ozelKomGruplari=Object.values(ozelKomisyonAy(buAyKey)).sort((a,b)=>(a.egitmen.ad||'').localeCompare(b.egitmen.ad||'',LC()));
  const toplamOzelKomisyon=ozelKomGruplari.reduce((s,g)=>s+g.pay,0);
  if(basEgitmenler.length>0&&ozelAtanamamisKar>0){
    const payBasina2=Math.round(ozelAtanamamisKar/basEgitmenler.length);
    basEgitmenler.forEach(be=>{basEgitmenKarMap[be.id]+=payBasina2;});
  }
  // Net kâr = toplam gelir − kiralar − asistan ödemeleri − özel ders stüdyo kirası (tek sefer, paylaşımlı)
  const ozelStudyoKira=_ah.ozelStudyoKira;
  const netKar=_ah.net; // = Toplam Gelir − Toplam Gider

  let html=`
    <div class="gider-ay-nav">
      ${egYolDugme('geri',oncekiAy)}
      <div class="gider-ay-ad">${ayLabel_}</div>
      ${egYolDugme('ileri',sonrakiAy)}
    </div>

    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--greenbg),transparent);border:1px solid #34d39930;margin-bottom:10px;">
      <div style="font-size:11px;color:var(--text2);margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em;">${t('gelir')}</div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">${t('grup_dersler')}</span><span style="font-weight:600;color:${srRenk(grupGelir)};">${grupGelir.toLocaleString(LC())} ₺</span></div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">${t('ozel_dersler')}</span><span style="font-weight:600;color:${srRenk(ozelGelir)};">${ozelGelir.toLocaleString(LC())} ₺</span></div>
      ${(_ah.ekGelir||[]).map(x=>`<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">➕ ${egEsc(x.ad)}${x.aciklama?`<span style="display:block;font-size:11px;color:var(--text3);">${egEsc(x.aciklama)}</span>`:''}</span><span style="font-weight:600;color:${srRenk(x.tutar)};">${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
      <div class="gider-satir" style="border-top:1px solid #34d39940;margin-top:4px;padding-top:8px;">
        <span style="font-weight:700;">${t('toplam_gelir')}</span>
        <span style="display:flex;flex-direction:column;align-items:flex-end;"><span style="font-size:16px;font-weight:700;color:${srRenk(toplamGelir)};">${toplamGelir.toLocaleString(LC())} ₺</span>${_gelirDelta}</span>
      </div>
    </div>

    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--accentbg),transparent);border:1px solid #ff6b6b30;margin-bottom:10px;">
      <div style="font-size:11px;color:var(--text2);margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em;">${t('giderler')}</div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🏠 ${t('toplam_kira')}</span><span style="font-weight:600;color:${srRenk(-toplamKira)};">${toplamKira>0?'−':''}${toplamKira.toLocaleString(LC())} ₺</span></div>
      ${true?`<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🏋️ ${t('x_pratik_kirasi')}</span><span style="font-weight:600;color:${srRenk(-toplamPratikKira)};">${toplamPratikKira>0?'−':''}${toplamPratikKira.toLocaleString(LC())} ₺</span></div>`:''}
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🧑‍🏫 ${t('asistan_odemeleri')}</span><span style="font-weight:600;color:${srRenk(-toplamAsistanOdeme)};">${toplamAsistanOdeme>0?'−'+toplamAsistanOdeme.toLocaleString(LC()):'0'} ₺</span></div>
      ${true?`<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🎓 ${t('ozel_egitmen_paylari')}</span><span style="font-weight:600;color:${srRenk(-toplamOzelKomisyon)};">${toplamOzelKomisyon>0?'−':''}${toplamOzelKomisyon.toLocaleString(LC())} ₺</span></div>`:''}
      ${true?`<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🎓 ${t('ozel_ders_studyo_kirasi')}</span><span style="font-weight:600;color:${srRenk(-ozelStudyoKira)};">${ozelStudyoKira>0?'−':''}${ozelStudyoKira.toLocaleString(LC())} ₺</span></div>`:''}
      ${(_ah.ek||[]).filter(x=>x.tutar>0).map(x=>`<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🧾 ${egEsc(x.ad)}</span><span style="font-weight:600;color:${srRenk(-x.tutar)};">${'−'}${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
      <div class="gider-satir" style="border-top:1px solid #ff6b6b40;margin-top:4px;padding-top:8px;">
        <span style="font-weight:700;">${t('toplam_gider')}</span>
        <span style="font-size:16px;font-weight:700;color:${srRenk(-(toplamKira+toplamPratikKira+toplamAsistanOdeme+toplamOzelKomisyon+ozelStudyoKira+_ah.ekToplam))};">${toplamKira+toplamPratikKira+toplamAsistanOdeme+toplamOzelKomisyon+ozelStudyoKira+_ah.ekToplam>0?'−':''}${toplamKira+toplamPratikKira+toplamAsistanOdeme+toplamOzelKomisyon+ozelStudyoKira+_ah.ekToplam>0?(toplamKira+toplamPratikKira+toplamAsistanOdeme+toplamOzelKomisyon+ozelStudyoKira+_ah.ekToplam).toLocaleString(LC())+' ₺':'0 ₺'}</span>
      </div>
    </div>

    <div style="box-sizing:border-box;height:44px;overflow:hidden;font-size:10.5px;color:var(--text3);background:var(--surface2);border-radius:8px;padding:6px 10px;margin:-4px 0 10px;line-height:1.4;visibility:${ayDevamMi(buAyKey)?'visible':'hidden'};">${t('gg_ay_devam_not')}</div>${asistanBirikenHtml()}
    ${ozelKomGruplari.map(g=>`
    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--cyanbg),transparent);border:1px solid #22d3ee30;margin-bottom:10px;">
      <div style="font-size:11px;color:var(--text2);margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em;">🎓 ${t('ozel_dersler')} · ${g.egitmen.ad}</div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">${t('paket_tutari')}</span><span style="font-weight:600;color:${srRenk(g.tutar)};">${g.tutar.toLocaleString(LC())} ₺</span></div>
      <div class="gider-satir"><span style="font-size:13px;color:var(--text2);">👤 ${g.egitmen.ad} (%${g.pct})</span><span style="font-weight:600;color:${srRenk(-g.pay)};">−${g.pay.toLocaleString(LC())} ₺</span></div>
      <div class="gider-satir" style="border-top:1px solid #22d3ee40;margin-top:4px;padding-top:8px;"><span style="font-weight:700;">${t('studyo_kari')} (%${Math.round((100-g.pct)*100)/100})</span><span style="font-size:15px;font-weight:700;color:${srRenk(g.studyo)};">${g.studyo.toLocaleString(LC())} ₺</span></div>
    </div>`).join('')}

    ${basEgitmenler.length>0?basEgitmenler.map(be=>{const beKar=basEgitmenKarMap[be.id]||0;return `
    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,var(--purplebg),transparent);border:1px solid #a78bfa30;margin-bottom:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:13px;font-weight:600;">⭐ ${be.ad} ${t('kari')}</div>
          <div style="font-size:11px;color:var(--text2);margin-top:2px;">${t('kendi_siniflari')}</div>
        </div>
        <div style="font-size:18px;font-weight:700;color:${srRenk(beKar)};">${beKar.toLocaleString(LC())} ₺</div>
      </div>
    </div>`;}).join(''):''}


    <div class="gider-ozet-kart" style="background:linear-gradient(135deg,${netKar>=0?'var(--cyanbg)':'var(--accentbg)'},transparent);border:1px solid ${netKar>=0?'#22d3ee40':'#ff6b6b40'};margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div style="flex:1 1 0;min-width:0;">
          <div style="font-size:15px;font-weight:700;">${t('net_kar')}</div>
          <div class="tek-satir-sigdir" style="font-size:11px;color:var(--text2);margin-top:2px;white-space:nowrap;">${L3('(Toplam Gelir − Toplam Gider)','(Total Income − Total Expenses)','(Общий доход − Общие расходы)')}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;"><div style="font-size:22px;font-weight:700;color:${srRenk(netKar)};">${netKar>0?'+':''}${netKar.toLocaleString(LC())} ₺</div>${_onc?_dSatir(netKar-_onc.net,Math.abs(netKar-_onc.net).toLocaleString(LC())+' ₺'):''}</div>
      </div>
      ${netKar===0?`<div style="font-size:10.5px;color:var(--amber);margin-top:6px;line-height:1.4;">ℹ️ ${toplamGelir>0?'Bu ayki gelir giderleri tam karşıladığı için net kâr 0 ₺.':'Bu ay henüz gelir kaydı olmadığı için net kâr 0 ₺.'}</div>`:''}
    </div>`;

  const _sinifBas=html.length;
  // Bu dönemde geliri olmayan ama ödemesi bekleyen sınıflar için ayrı uyarı kartı
  {const gorunen=new Set(sinifDetaylar.map(d=>d.si.id));
   [...new Set(EG_BEKLEYEN.filter(b=>egBekleyenAyKey(b)===GIDER_AY).map(b=>b.siId))].filter(id=>!gorunen.has(id)).forEach(id=>{
     const si=S.siniflar.find(x=>x.id===id);if(!si)return;
     html+=`<div class="egitmen-pay-kart eg-kart-uyari" style="margin-bottom:8px;"><div style="font-size:14px;font-weight:600;">${si.ad}</div>${egOdenmemisEtiket(id)}</div>`;
   });}
  if(sinifDetaylar.length){
    html+=`<div style="font-size:11px;font-weight:600;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px;">${t('siniftagore')}</div>
    <div style="font-size:11px;color:var(--text3);background:var(--surface2);border-radius:8px;padding:8px 10px;margin-bottom:10px;line-height:1.5;">${t('gg_not_sinif')}</div><div class="gg-baslik-seridi"><span class="gg-bs-sol">Sınıf · Eğitmen</span><span class="gg-bs-sag"><b>${t('gg_alinan_odeme')}</b><i>${ayLabel_}</i></span></div>`;
    sinifDetaylar.forEach(d=>{
      const renk=RENK_BAR[d.idx%RENK_BAR.length];
      const karRenk=srRenk(d.basEgitmenKar);
      const isAsistan=d.egitmen&&!d.egitmen.basEgitmen;
      const donemFmt=dt=>dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});
      const donemAyEtiketi=(bas,bitis)=>{
        const ay1=bas.toLocaleDateString(LC(),{month:'long',year:'numeric'});
        const ay2=bitis.toLocaleDateString(LC(),{month:'long',year:'numeric'});
        return ay1===ay2?ay1:(ay1+' – '+ay2);
      };

      const kartAcik=GIDER_RAPOR_ACIK.has(d.si.id);
      const egBek=EG_BEKLEYEN.some(b=>b.siId===d.si.id&&egBekleyenAyKey(b)===GIDER_AY);
      html+=`<div class="egitmen-pay-kart${egBek?' eg-kart-uyari':''}" style="border-left:3px solid ${renk};margin-bottom:8px;--grup-renk:${renk};">
        <div class="gr-kart-baslik" onclick="toggleGiderKart('${d.si.id}')" style="display:flex;justify-content:space-between;align-items:center;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <div style="min-width:0;">
              <div style="font-size:14px;font-weight:600;">${d.si.ad}</div>
              ${d.egitmen?`<div style="font-size:11px;color:var(--text2);margin-top:1px;">${d.egitmen.basEgitmen?'⭐':'👤'} ${d.egitmen.ad}${d.egitmen2?` · ${d.egitmen2.basEgitmen?'⭐':'👤'} ${d.egitmen2.ad}`:''}</div>`:''}
              ${egOdenmemisEtiket(d.si.id)}
            </div>
          </div>
          <span style="display:flex;align-items:center;gap:10px;flex-shrink:0;"><span style="font-size:14px;font-weight:700;color:var(--text);">${d.sinifGelir.toLocaleString(LC())} ₺</span><span class="odeme-sinif-chevron${kartAcik?' open':''}" id="gr-chev-${d.si.id}" style="flex-shrink:0;">›</span></span>
        </div>
        <div class="gr-kart-body${kartAcik?' open':''}" id="gr-body-${d.si.id}">
        <div style="text-align:center;font-size:11px;color:var(--text2);font-weight:600;margin:10px 0 8px;">${ayLabel_}</div>

        ${false?`
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">👤 ${d.asistanAd} ${t('payi')} (%${d.asistanPct}) · bu ayki derslere göre</span>
          <span style="display:flex;align-items:center;gap:8px;"><span style="color:${srRenk(-d.asistanOdeme)};font-weight:600;">${d.asistanOdeme>0?'−'+d.asistanOdeme.toLocaleString(LC())+' ₺':'0 ₺'}</span></span>
        </div>
        ${false?`<div style="font-size:10.5px;color:var(--amber);margin:-4px 0 4px;">${t('kira_yetmedi_uyari')}</div>`:''}`:''}

        ${false?`
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">👤 ${d.asistan2Ad} payı (%${d.asistan2Pct}) · bu ayki derslere göre</span>
          <span style="display:flex;align-items:center;gap:8px;"><span style="color:${srRenk(-d.asistan2Odeme)};font-weight:600;">${d.asistan2Odeme>0?'−'+d.asistan2Odeme.toLocaleString(LC())+' ₺':'0 ₺'}</span></span>
        </div>
        ${false?`<div style="font-size:10.5px;color:var(--amber);margin:-4px 0 4px;">Kalan tutar bu payı karşılamadı</div>`:''}`:''}

        ${egDonemBlokHtml(d.si,buAyKey)}
        ${d.iade&&d.iade.toplam>0?`
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">↩ İade edilen dersler</span>
          <span style="color:${srRenk(-d.iade.toplam)};font-weight:600;">−${d.iade.toplam.toLocaleString(LC())} ₺</span>
        </div>
        <div style="font-size:10.5px;color:var(--text3);margin:-4px 0 4px;">Gelirden zaten düşüldü: ${d.iade.kalemler.map(x=>x.ad+' −'+x.tutar.toLocaleString(LC())+' ₺').join(' · ')}</div>`:''}
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">${t('kira')}</span>
          <span style="color:${srRenk(-d.kira)};font-weight:600;">−${d.kira.toLocaleString(LC())} ₺</span>
        </div>
        ${d.pratikPay>0?`
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">🏋️ ${t('x_pratik_kira_payi')}</span>
          <span style="color:${srRenk(-d.pratikPay)};font-weight:600;">−${d.pratikPay.toLocaleString(LC())} ₺</span>
        </div>`:''}
        ${(d.bolunenKalemler||[]).map(k=>`
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">🧾 ${egEsc(k.ad)} payı</span>
          <span style="color:${srRenk(-k.tutar)};font-weight:600;">−${k.tutar.toLocaleString(LC())} ₺</span>
        </div>`).join('')}

        ${d.ikiBasEgitmen?d.karPaylari.map(kp=>`
        <div class="gider-satir" style="font-size:13px;font-weight:700;border-top:1px solid var(--border2);margin-top:4px;padding-top:8px;">
          <span style="color:var(--text2);">⭐ ${kp.ad} ${t('kari')}</span>
          <span style="color:${srRenk(kp.tutar)};">${kp.tutar.toLocaleString(LC())} ₺</span>
        </div>`).join(''):`
        <div class="gider-satir" style="font-size:13px;font-weight:700;border-top:1px solid var(--border2);margin-top:4px;padding-top:8px;">
          <span style="color:var(--text2);">⭐ ${isAsistan?t('stuydo_kari'):(d.egitmen?.ad||basEgitmen?.ad||t('bas_egitmen'))} ${isAsistan?'':t('kari')}</span>
          <span style="color:${karRenk};">${d.basEgitmenKar.toLocaleString(LC())} ₺</span>
        </div>`}
        ${(d.basEgitmenKar<0&&!d.ikiBasEgitmen)?'<div style="font-size:10.5px;color:var(--sr-neg);margin:2px 0 0;line-height:1.4;">'+t('gg_zarar_not')+'</div>':''}
        ${(d.basEgitmenKar===0&&!d.ikiBasEgitmen)?(()=>{
          let neden;
          if(!(d.sinifGelir>0))neden='Bu dönem bu sınıftan ödeme alınmadığı için gelir 0 ₺; kâr da 0 ₺.';
          else{const kal=[];if(d.kira>0)kal.push('kira ('+d.kira.toLocaleString(LC())+' ₺)');if(d.pratikPay>0)kal.push('pratik kirası payı ('+d.pratikPay.toLocaleString(LC())+' ₺)');(d.bolunenKalemler||[]).forEach(k=>kal.push(k.ad+' payı ('+k.tutar.toLocaleString(LC())+' ₺)'));if(isAsistan&&d.asistanOdeme>0)kal.push((d.asistanAd||'asistan')+' payı ('+d.asistanOdeme.toLocaleString(LC())+' ₺)');if(d.asistan2Odeme>0)kal.push((d.asistan2Ad||'2. asistan')+' payı ('+d.asistan2Odeme.toLocaleString(LC())+' ₺)');
            neden='Gelir ('+d.sinifGelir.toLocaleString(LC())+' ₺) '+(kal.length?kal.join(' + ')+' ile':'giderlerle')+' tamamen karşılandığı için geriye kâr kalmadı.';}
          return '<div style="font-size:10.5px;color:var(--amber);margin:2px 0 0;line-height:1.4;">ℹ️ '+neden+'</div>';})():''}
        ${(d.sinifGelir>0&&(d.kira+d.pratikPay+(d.bolunenPay||0))>=d.sinifGelir&&(d.ikiBasEgitmen||!isAsistan))?(()=>{const gider_=d.kira+d.pratikPay+(d.bolunenPay||0);const fark_=gider_-d.sinifGelir;return `<div style="font-size:10.5px;color:var(--text3);margin:2px 0 0;">${t(fark_>0?'kira_oncelik_notu':'kira_oncelik_notu_esit').replace('{tutar}',d.sinifGelir.toLocaleString(LC())).replace('{gider}',gider_.toLocaleString(LC())).replace('{fark}',fark_.toLocaleString(LC()))}</div>`;})():''}
        </div>
      </div>`;
    });
  }

  const sinifHtml=html.slice(_sinifBas);html=html.slice(0,_sinifBas);
  if(!sinifDetaylar.length&&!ozelGelir){
    html+=`<div style="font-size:13px;color:var(--text2);text-align:center;padding:16px 0;">${t('bu_ay_kayit_yok')}</div>`;
  }
  if(S.egitmenler.length===0){
    html+=`<div style="font-size:12px;color:var(--amber);background:var(--amberbg);border:1px solid #fbbf2430;border-radius:var(--radius-sm);padding:10px 12px;margin-top:8px;">${t('egitmen_eklenmemis_uyari')}</div>`;
  }

  html+=`<div style="font-size:11px;color:var(--text3);text-align:center;margin-top:10px;line-height:1.5;">${t('gg_not_rapor')}</div>`;
  el.innerHTML=html;try{odemeSatirSigdir();}catch(_e){}
  giderRaporSigdir();
  {const el2=document.getElementById('sinif-detaylari-content');if(el2)el2.innerHTML=sinifHtml||`<div style="font-size:13px;color:var(--text2);text-align:center;padding:16px 0;">${t('bu_ay_kayit_yok')}</div>`;}
  {const el3=document.getElementById('sinif-detaylari-content');if(el3)el3.insertAdjacentHTML('afterbegin',`<div class="gider-ay-nav">${egYolDugme('geri',oncekiAy)}<div class="gider-ay-ad">${ayLabel_}</div>${egYolDugme('ileri',sonrakiAy)}</div>`);}
}

// Gider Raporu ekrana sığacak şekilde ölçeklenir (scroll olmasın). Satır sayısı değişirse (özel ders, asistan vb.) otomatik küçülür.
function srRenk(v){return v>0?'var(--sr-pos)':(v<0?'var(--sr-neg)':'var(--sr-zero)');}
function giderRaporSigdir(){
  const el=document.getElementById('gider-rapor-content');if(!el)return;
  const uygula=()=>{
    el.style.zoom='';
    const nav=el.querySelector('.gider-ay-nav');if(nav)nav.style.zoom='';
    if(!el.offsetParent)return; // sayfa gizliyken ölçülemez
    const ust=el.getBoundingClientRect().top;
    const alt=parseFloat(getComputedStyle(document.querySelector('.app')).paddingBottom)||82;
    const musait=window.innerHeight-ust-alt-4;
    // Ay başlığı (‹ Aralık 2026 ›) ölçekten muaf: ay değişince başlık büyüklüğü/konumu sabit kalır
    const navBlok=nav?nav.offsetHeight+24:0;
    const h=el.scrollHeight-navBlok, m=musait-navBlok;
    const uyg=z=>{el.style.zoom=z<1?String(z):'';if(nav)nav.style.zoom=z<1?String(Math.round(100/z)/100):'';};
    let z=1;
    if(h>m&&h>0)z=Math.max(0.5,Math.floor(m/h*100)/100);
    uyg(z);
    // Güvenlik: hâlâ sayfa kayıyorsa, kayma bitene kadar %2'şer küçült
    let g=0;
    while(document.documentElement.scrollHeight>window.innerHeight+1&&z>0.5&&g++<30){z=Math.round((z-0.02)*100)/100;uyg(z);}
  };
  requestAnimationFrame(()=>requestAnimationFrame(uygula));
  [200,600,1200,2200].forEach(ms=>setTimeout(uygula,ms)); // yazı tipleri/veri geç yüklenirse tekrar ölç
}
window.addEventListener('resize',()=>{try{giderRaporSigdir();}catch(e){}});
function giderAyDegis(ay){
  GIDER_AY=ay;
  GIDER_DONEM_IDX={}; // ay değişince sınıf bazlı dönem seçimleri sıfırlanır, seçilen aya göre belirlenir
  renderGiderRapor();
}

// Bırakanların hangi haftada ayrıldığı: kayıt/giriş tarihinden pasife alınma tarihine kadar geçen hafta
function retKapaliToggle(){window._retKapaliAcik=!window._retKapaliAcik;renderRetention();}
function retDetayToggle(id){if(!window._retAcik)window._retAcik=new Set();if(window._retAcik.has(id))window._retAcik.delete(id);else window._retAcik.add(id);renderRetention();}
function retHaftaDetayi(si,ayrilanlar){
  const gunMs=86400000;
  const tarihMs=(t)=>{if(!t)return null;const d=new Date(String(t).length<=10?t+'T00:00:00':t);return isNaN(d)?null:d.getTime();};
  const kovalar={},bilinmeyen=[];let enSon=4;
  ayrilanlar.forEach(k=>{
    const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
    const ad=og?((og.ad||'')+' '+(og.soyad||'')).trim():'Silinmiş öğrenci';
    const odL=(S.odemeler||[]).filter(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===si.id);
    // Başlangıç: ilk ödeme tarihi, kayıt başlangıcı ve 'giris' olaylarından en erken olan
    const girisler=(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===k.ogrenciId&&e.olay==='giris'&&(!e.sinifId||e.sinifId===si.id)).map(e=>tarihMs(e.tarih)).filter(x=>x!=null);
    const adaylar=[tarihMs(k.basTarih),...girisler,...odL.map(o=>tarihMs(o.tarih))].filter(x=>x!=null);
    const bas=adaylar.length?Math.min(...adaylar):null;
    // Ayrılış: pasife alınma kaydı varsa o; yoksa son yoklama günü; o da yoksa son ödenen dönemin bitişi
    let pas=og&&og.pasifTarih?og.pasifTarih:null;
    if(!pas){let m=0;(S.ogrenciGecmisi||[]).forEach(e=>{if(e.ogrenciId===k.ogrenciId&&e.olay==='pasif'&&(e.olusturma||0)>m)m=e.olusturma;});pas=m||null;}
    if(!pas){let m=0;(S.yoklamalar||[]).forEach(y=>{if(y.ogrenciId===k.ogrenciId&&y.sinifId===si.id){const x=tarihMs(y.tarih);if(x&&x>m)m=x;}});pas=m||null;}
    if(!pas){let m=0;odL.forEach(o=>(o.aylar||[]).forEach(a=>{
      const de=/^d(\d+)$/.exec(a);let x=null;
      if(de){try{x=sinifDonemAraligi(si,parseInt(de[1],10)).bitis.getTime();}catch(e){}}
      else{const ay=/^(\d{4})-(\d{2})$/.exec(a);if(ay)x=new Date(+ay[1],+ay[2],0).getTime();}
      if(x&&x>m)m=x;}));pas=m||null;}
    if(!pas)pas=tarihMs(k.bitisTarih); // hiç ödeme/yoklama yoksa kaydın kendi bitiş tarihi
    if(bas==null||pas==null||pas<bas){bilinmeyen.push(ad);return;}
    const hafta=Math.floor((pas-bas)/(7*gunMs))+1;
    (kovalar[hafta]=kovalar[hafta]||[]).push(ad);if(hafta>enSon)enSon=hafta;
  });
  const satir=(baslik,liste)=>`<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:5px 0;border-top:1px dashed var(--border2);">
      <span style="color:var(--text2);white-space:nowrap;">${baslik}</span>
      <span style="flex:1 1 0;min-width:0;text-align:right;overflow-wrap:anywhere;color:${liste.length?'var(--accent)':'var(--text3)'};font-weight:${liste.length?600:400};">${liste.length?t('reten_kisi_birakti').replace('{n}',liste.length):t('reten_birakan_yok')}${liste.length?'<div style="font-size:10px;font-weight:400;color:var(--text3);">'+liste.join(', ')+'</div>':''}</span>
    </div>`;
  let h='<div onclick="event.stopPropagation()" style="margin-top:8px;"><div style="font-size:11px;font-weight:600;color:var(--text2);margin-bottom:2px;text-transform:uppercase;letter-spacing:.06em;">Kaçıncı haftada bıraktı</div>';
  for(let n=1;n<=enSon;n++)h+=satir(t('reten_hafta_n').replace('{n}',n),kovalar[n]||[]);
  h+='<div style="font-size:10px;color:var(--text3);margin-top:6px;line-height:1.4;">Başlangıç: ilk ödeme/kayıt tarihi. Ayrılış: pasife alınma kaydı yoksa son yoklama, o da yoksa son ödenen dönemin bitişi, o da yoksa kaydın bitiş tarihi esas alınır (tahmini).</div>';
  if(bilinmeyen.length)h+=satir('Tarihi bilinmeyen',bilinmeyen);
  return h+'</div>';
}
function renderRetention(){
  const el=document.getElementById('retention-content');
  if(!el)return;
  if(!S.siniflar.length){el.innerHTML='<div style="font-size:13px;color:var(--text2);padding:8px 0;">'+t('empty_sinif')+'</div>';return;}

  // Tüm öğrencileri akif/pasif olarak değerlendir
  // "Bırakmış" = durum==='pasif' veya sınıftan silinmiş
  // Her sınıf için kayıtlı tüm öğrenciler — aktif olanlar devam ediyor, pasifler bırakmış
  const toplamAktif=S.ogrenciler.filter(ogSayilanAktifMi).length;
  const toplamPasif=S.ogrenciler.filter(o=>o.durum==='pasif').length;
  const toplamHepsini=toplamAktif+toplamPasif;
  const genelPct=toplamHepsini?Math.round((toplamAktif/toplamHepsini)*100):0;
  const genelRenk=genelPct>=75?'var(--green)':genelPct>=50?'var(--amber)':'var(--accent)';

  let html=`
    <div class="reten-kart" style="background:var(--surface2);border-radius:var(--radius-sm);padding:12px 14px;margin-bottom:14px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <div style="font-size:13px;font-weight:600;">${t('genel_tutma_orani')}</div>
        <div style="font-size:16px;font-weight:700;color:${genelRenk};">${genelPct}%</div>
      </div>
      <div class="reten-bar-wrap">
        <div class="reten-bar-fill" style="width:${genelPct}%;background:${genelRenk};"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text2);margin-top:2px;">
        <span>✓ ${toplamAktif} ${t('badge_aktif')}</span>
        <span>✗ ${toplamPasif} ${t('birakmis')}</span>
      </div>
    </div>
    <div style="font-size:11px;font-weight:600;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px;">${t('sinif_bazinda')}</div>`;

  // Başka sınıftan TAŞINARAK gelen ve hâlâ aktif/dondurulmuş öğrenciler sınıf bazlı orana katılmaz (eski sınıftan çıkarken zaten sayılmıyor;
  // yeni sınıfta da "yeni tutulmuş öğrenci" gibi oranı değiştirmesin). Taşıma = aynı anda yazılan 'cikis'(başka sınıf) + 'giris'(bu sınıf).
  const _gec=S.ogrenciGecmisi||[];
  const tasinarakGeldi=(ogId,siId)=>{
    const gir=_gec.filter(e=>e.ogrenciId===ogId&&e.olay==='giris'&&e.sinifId===siId&&e.olusturma);
    if(!gir.length)return false;
    return _gec.some(c=>c.ogrenciId===ogId&&c.olay==='cikis'&&c.sinifId&&c.sinifId!==siId&&c.olusturma&&gir.some(x=>Math.abs(x.olusturma-c.olusturma)<120000));
  };
  const sinifRetention=S.siniflar.map((si,idx)=>{
    if(!(si.kayitlar||[]).length)return null;
    // Taşınarak gelen öğrenci, gerçekten pasife alınana kadar orana katılmaz; pasife alınınca bu sınıfta "ayrılmış" sayılır
    const kayitlar=(si.kayitlar||[]).filter(k=>{
      if(!tasinarakGeldi(k.ogrenciId,si.id))return true;
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
      return !og||og.durum==='pasif';
    });
    if(!kayitlar.length)return null;
    const renk=RENK_BAR[idx%RENK_BAR.length];

    // Sınıftaki kayıtlı öğrencilerin güncel durumunu bul
    const aktifler=kayitlar.filter(k=>{
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
      return og&&(og.durum||'aktif')==='aktif'&&!k.donduruldu;
    });
    const dondurulmus=kayitlar.filter(k=>{
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
      return og&&(og.durum||'aktif')==='aktif'&&k.donduruldu;
    });
    const ayrilanlar=kayitlar.filter(k=>{
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
      return !og||og.durum==='pasif';
    });

    const toplam=kayitlar.length;
    const aktifSay=aktifler.length;
    const pct=toplam?Math.round((aktifSay/toplam)*100):0;
    return {si,renk,aktifler,dondurulmus,ayrilanlar,pct,kapali:si.durum==='pasif'};
  }).filter(Boolean).sort((a,b)=>(a.kapali-b.kapali)||(b.pct-a.pct)); // kapalı sınıflar en altta

  const kartHtml=({si,renk,aktifler,dondurulmus,ayrilanlar,pct,kapali})=>{
    let html='';
    const aktifSay=aktifler.length;
    const barRenk=kapali?'var(--text3)':pct>=75?'var(--green)':pct>=50?'var(--amber)':'var(--accent)';

    const acikMi=window._retAcik&&window._retAcik.has(si.id);
    const detayHtml=acikMi?retHaftaDetayi(si,ayrilanlar):'';
    html+=`<div class="reten-kart${kapali?' reten-kapali':''}" onclick="retDetayToggle('${si.id}')" style="--kart-renk:${renk};cursor:pointer;background:var(--surface2);border-radius:var(--radius-sm);padding:12px 14px;margin-bottom:8px;border-left:3px solid ${kapali?'var(--text3)':renk};${kapali?'opacity:.55;filter:grayscale(1);':''}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
        <div style="font-size:13px;font-weight:600;">${kapali?'🔒 ':''}${si.ad}</div>
        <div style="font-size:15px;font-weight:700;color:${barRenk};">${pct}%</div>
      </div>
      <div style="font-size:11px;color:var(--text2);margin-bottom:6px;">${si.gun} · ${si.saat}</div>
      <div class="reten-bar-wrap">
        <div class="reten-bar-fill" style="width:${pct}%;background:${barRenk};"></div>
      </div>
      <div style="display:flex;gap:10px;font-size:11px;color:var(--text2);margin-top:4px;flex-wrap:wrap;">
        <span style="color:var(--green);">✓ ${aktifSay} ${t('devam')}</span>
        ${dondurulmus.length?`<span style="color:var(--amber);">❄ ${dondurulmus.length} ${t('donduruldu_kucuk')}</span>`:''}
        ${ayrilanlar.length?`<span style="color:var(--accent);">✗ ${ayrilanlar.length} ${t('ayrilmis')}</span>`:''}
        <span class="chev-btn" style="margin-left:auto;transform:rotate(${acikMi?90:0}deg);">›</span>
      </div>${detayHtml}
    </div>`;
    return html;
  };
  const acikSiniflar=sinifRetention.filter(x=>!x.kapali),kapaliSiniflar=sinifRetention.filter(x=>x.kapali);
  acikSiniflar.forEach(x=>{html+=kartHtml(x);});
  if(kapaliSiniflar.length){
    const kapAcik=!!window._retKapaliAcik;
    html+=`<div class="reten-kapali-baslik" onclick="retKapaliToggle()" style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;margin:14px 0 8px;padding:10px 14px;border:1.5px solid var(--border2);border-radius:var(--radius-sm);background:var(--surface2);">
      <span style="font-size:13px;font-weight:600;">🔒 ${t('kapali_siniflar')} <span style="color:var(--text3);font-weight:500;">(${kapaliSiniflar.length})</span></span>
      <span class="chev-btn" style="transform:rotate(${kapAcik?90:0}deg);">›</span>
    </div>`;
    if(kapAcik)kapaliSiniflar.forEach(x=>{html+=kartHtml(x);});
  }

  el.innerHTML=html;
}

// Gelir trendinde grup/özel ders gelirini eğitmene göre kategorize eder.
// Çift eğitmenli dersler tek eğitmene bölünmez, ikisi birlikte tek bir "ortak" kategori olur.
function egitmenKategoriKey(idler){
  const temiz=[...new Set((idler||[]).filter(Boolean))];
  if(!temiz.length)return 'atanmamis';
  if(temiz.length===1)return temiz[0];
  return temiz.slice().sort().join('+');
}
// Eğitmen başına belirgin şekilde ayrışan renkler — aralarında ton (hue) farkı en az ~40° olacak
// şekilde seçildi, ayrıca grafikteki Net Gelir çizgisinin rengi olan cyan (#22d3ee) bilerek dışarıda
// bırakıldı ki hiçbir eğitmenin rengi net çizgisiyle karışmasın.
const EGITMEN_RENK_PALET=['#f87171','#fbbf24','#4ade80','#818cf8','#fb7185','#a3e635','#60a5fa','#e879f9'];
function kategoriBilgisi(key){
  if(key==='atanmamis')return{ad:'Atanmamış',renk:'#6b7280'};
  if(key.includes('+')){
    const idler=key.split('+');
    const adlar=idler.map(id=>{const e=S.egitmenler.find(x=>x.id===id);return e?e.ad:'?';}).join(' + ');
    // Çift eğitmenli dersler için yeni bir düz renk seçmek yerine, karışıklığı önlemek amacıyla
    // ilgili iki eğitmenin kendi renklerinden çapraz çizgili bir desen oluşturuluyor — böylece
    // hem "ikisi birlikte" anlamı görsel olarak taşınıyor hem de başka bir renkle çakışma riski kalmıyor.
    const renkler=idler.map(id=>{
      const idx=S.egitmenler.findIndex(x=>x.id===id);
      return EGITMEN_RENK_PALET[idx>=0?idx%EGITMEN_RENK_PALET.length:0];
    });
    return{ad:adlar,renk:null,desenRenkleri:renkler,patternId:'pat_'+key.replace(/[^a-zA-Z0-9]/g,'_')};
  }
  const idx=S.egitmenler.findIndex(x=>x.id===key);
  const e=idx>=0?S.egitmenler[idx]:null;
  return{ad:e?e.ad:'?',renk:EGITMEN_RENK_PALET[idx>=0?idx%EGITMEN_RENK_PALET.length:0]};
}

function renderGelirTrend(){
  const el=document.getElementById('gelir-trend-content2')||document.getElementById('gelir-trend-content');
  if(!el)return;

  // Son 12 aya ait geliri hesapla
  const simdi=simdikiZaman();
  const aylar=[];
  const _ayB=ayBilgiHazirla();
  for(let i=11;i>=0;i--){
    const d=new Date(simdi.getFullYear(),simdi.getMonth()-i-12*(window.GT_OFS||0),1);
    const key=ayKey(d.getFullYear(),d.getMonth()+1);
    const label=d.toLocaleDateString(LC(),{month:'long',year:'2-digit'});
    const ayBasStr=key+'-01';

    const odemelerBuAy=S.odemeler.filter(o=>{
      const t=o.tarih;if(!t)return false;
      return ayKey(new Date(t+'T00:00:00').getFullYear(),new Date(t+'T00:00:00').getMonth()+1)===key;
    });
    const paketlerBuAy=ozelGelirKalemleri().filter(p=>{
      if(!p.tarih)return false;
      const pd=new Date(p.tarih+'T00:00:00');
      return ayKey(pd.getFullYear(),pd.getMonth()+1)===key;
    });

    // Eğitmen + ders türüne göre kırılım
    const kategoriler={};
    const kategoriyeEkle=(k,tip,tutar)=>{
      if(!kategoriler[k])kategoriler[k]={grup:0,ozel:0};
      kategoriler[k][tip]+=tutar;
    };
    const hs=ayHesapla(key,_ayB);
    hs.siniflar.forEach(d=>{if(d.sinifGelir!==0)kategoriyeEkle(egitmenKategoriKey([d.si.egitmenId,d.si.egitmen2Id]),'grup',d.sinifGelir);});
    paketlerBuAy.forEach(p=>{
      const k=egitmenKategoriKey(p.egitmenIds||[]);
      kategoriyeEkle(k,'ozel',p.tutar||0);
    });

    // Bu ay YAPILAN iadeler gelirden düşer (ilgili eğitmen kategorisine eksi olarak yazılır)
    const iadelerBuAy=S.odemeler.filter(o=>{const t=o.iade&&o.iade.tarih;if(!t)return false;const d=new Date(t+'T00:00:00');return ayKey(d.getFullYear(),d.getMonth()+1)===key;});
    // (iade, iade edildiği ayın sınıf gelirinden zaten düşüldü)
    const grup=hs.grupGelir;
    const ozel=hs.ozelGelir;
    const net=hs.net;
    // İade satırları (aynı öğrenci + sınıf + gün birleştirilir)
    const iadeSatirMap={};
    iadelerBuAy.forEach(o=>{
      const anahtar=o.ogrenciId+'|'+o.sinifId+'|'+o.iade.tarih;
      if(!iadeSatirMap[anahtar]){
        const og=S.ogrenciler.find(x=>x.id===o.ogrenciId),si=S.siniflar.find(x=>x.id===o.sinifId);
        iadeSatirMap[anahtar]={tarih:o.iade.tarih,ogrenci:og?((og.ad||'')+' '+(og.soyad||'')).trim():'(silinmiş öğrenci)',sinif:si?si.ad:'(silinmiş sınıf)',tutar:0,ders:0};
      }
      iadeSatirMap[anahtar].tutar+=o.iade.tutar||0;
      iadeSatirMap[anahtar].ders+=o.iade.ders||0;
    });
    const iadeSatirlari=Object.values(iadeSatirMap).sort((a,b)=>b.tarih.localeCompare(a.tarih));
    aylar.push({key,label,toplam:grup+ozel,grup,ozel,net:Math.max(0,net),kategoriler,iadeler:iadeSatirlari,iadeToplam:odemelerIadeToplami(iadelerBuAy)});
  }

  // Tüm kategori key'lerini topla, sabit bir sıraya diz: eğitmenler (S.egitmenler sırasıyla), sonra ikili dersler, sonra atanmamış
  const tumKategoriler=new Set();
  aylar.forEach(a=>Object.keys(a.kategoriler).forEach(k=>tumKategoriler.add(k)));
  const tekliSira=S.egitmenler.map(e=>e.id).filter(id=>tumKategoriler.has(id));
  const ikiliSira=[...tumKategoriler].filter(k=>k!=='atanmamis'&&k.includes('+')).sort((a,b)=>kategoriBilgisi(a).ad.localeCompare(kategoriBilgisi(b).ad,'tr'));
  const kategoriSirasi=[...tekliSira,...ikiliSira,...(tumKategoriler.has('atanmamis')?['atanmamis']:[])];

  // Sadece toplamı 0'dan büyük olan kategori+tür kombinasyonları için lejant girdisi
  const segmentler=[];
  kategoriSirasi.forEach(k=>{
    const bilgi=kategoriBilgisi(k);
    ['grup','ozel'].forEach(tip=>{
      const toplamBu=aylar.reduce((s,a)=>s+((a.kategoriler[k]||{})[tip]||0),0);
      if(toplamBu>0)segmentler.push({key:k,tip,ad:bilgi.ad,renk:bilgi.renk,desenRenkleri:bilgi.desenRenkleri,patternId:bilgi.patternId});
    });
  });

  // Çift eğitmenli kategoriler için çapraz çizgili SVG pattern tanımları (her biri sadece bir kez)
  let patternDefs='';
  const tanimlananPatternler=new Set();
  segmentler.filter(s=>s.patternId&&!tanimlananPatternler.has(s.patternId)).forEach(s=>{
    tanimlananPatternler.add(s.patternId);
    const [c1,c2]=s.desenRenkleri;
    patternDefs+=`<pattern id="${s.patternId}" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
      <rect width="7" height="7" fill="${c1}"/>
      <rect width="3.5" height="7" fill="${c2}"/>
    </pattern>`;
  });

  const maxVal=Math.max(...aylar.map(a=>a.toplam),1);
  const minVal=0;

  // Yığın (stacked) bar + net gelir çizgisi
  const W=Math.max(300,aylar.length*52);
  const H=150;
  const PAD={top:14,right:16,bottom:36,left:46};
  const cW=W-PAD.left-PAD.right;
  const cH=H-PAD.top-PAD.bottom;
  const slot=cW/aylar.length;
  const barW=Math.max(6,slot*0.6);

  const xCenter=i=>PAD.left+slot*i+slot/2;
  const yPos=v=>PAD.top+cH-(((v-minVal)/(maxVal-minVal))*cH);

  const netPts=aylar.map((a,i)=>`${xCenter(i).toFixed(1)},${yPos(a.net).toFixed(1)}`).join(' ');

  // Y grid lines (4 adet)
  let gridLines='';
  for(let g=0;g<=3;g++){
    const val=Math.round((maxVal/3)*g);
    const y=yPos(val);
    const label=val>=1000?(val/1000).toFixed(val%1000===0?0:1)+'K':val;
    gridLines+=`<line x1="${PAD.left}" y1="${y}" x2="${W-PAD.right}" y2="${y}" stroke="var(--border2)" stroke-dasharray="3,3"/>
    <text x="${PAD.left-6}" y="${y+4}" text-anchor="end" font-size="9" fill="var(--text2)">${label}</text>`;
  }

  // Yığın barlar + toplam etiketleri + x label
  let barsSvg='',toplamLabels='',xlabels='',netDots='';
  const buAyKey=ayKey(simdi.getFullYear(),simdi.getMonth()+1);
  aylar.forEach((a,i)=>{
    const x=xCenter(i)-barW/2;
    const isThis=a.key===buAyKey;
    let yCursor=PAD.top+cH;
    kategoriSirasi.forEach(k=>{
      const bilgi=kategoriBilgisi(k);
      ['grup','ozel'].forEach(tip=>{
        const val=(a.kategoriler[k]||{})[tip]||0;
        if(val<=0)return;
        const hgt=(val/maxVal)*cH;
        const yTop=yCursor-hgt;
        const dolgu=bilgi.renk||`url(#${bilgi.patternId})`;
        barsSvg+=`<rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${hgt.toFixed(1)}" fill="${dolgu}" opacity="${tip==='ozel'?0.55:0.95}" rx="2"/>`;
        yCursor=yTop;
      });
    });
    if(a.toplam>0){
      const lbl=a.toplam>=1000?(a.toplam/1000).toFixed(1)+'K':a.toplam;
      toplamLabels+=`<text x="${xCenter(i).toFixed(1)}" y="${(yPos(a.toplam)-6).toFixed(1)}" text-anchor="middle" font-size="9" fill="var(--text2)">${lbl}</text>`;
    }
    const netR=isThis?5:3.5;
    netDots+=`<circle cx="${xCenter(i).toFixed(1)}" cy="${yPos(a.net).toFixed(1)}" r="${netR}" fill="var(--cyan)" stroke="var(--bg)" stroke-width="2"/>`;
    {
      xlabels+=`<text x="${xCenter(i).toFixed(1)}" y="${H-PAD.bottom+14}" text-anchor="middle" font-size="9" fill="${isThis?'var(--cyan)':'var(--text2)'}" font-weight="${isThis?'600':'400'}">${a.label}</text>`;
    }
  });

  // Toplam ve ortalama
  const toplamToplam=aylar.reduce((s,a)=>s+a.toplam,0);
  const aylikOrtalama=Math.round(toplamToplam/aylar.filter(a=>a.toplam>0).length)||0;
  const toplamNet=aylar.reduce((s,a)=>s+(a.net||0),0);
  const aylikOrtalamaNet=Math.round(toplamNet/aylar.filter(a=>a.toplam>0).length)||0;
  const buAy=aylar.find(a=>a.key===buAyKey);

  const legendHtml=segmentler.map(s=>{
    const swatchBg=s.renk?`background:${s.renk};`:`background:linear-gradient(135deg,${s.desenRenkleri[0]} 50%,${s.desenRenkleri[1]} 50%);`;
    return `<span style="display:flex;align-items:center;gap:4px;color:var(--text2);"><span style="display:inline-block;width:10px;height:10px;${swatchBg}opacity:${s.tip==='ozel'?0.55:0.95};border-radius:2px;"></span>${s.ad} · ${s.tip==='grup'?t('grup'):t('x_ozel')}</span>`;
  }).join('')
    +`<span style="display:flex;align-items:center;gap:4px;color:var(--text2);"><span style="display:inline-block;width:16px;height:2px;background:var(--cyan);border-radius:1px;"></span>${t('net_gelir')}</span>`;

  let html=`
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 8px;margin-bottom:12px;">
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('bu_ay_brut')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--text);">${(buAy?.toplam||0).toLocaleString(LC())} ₺</div>
        ${buAy&&buAy.iadeToplam>0?`<div style="font-size:10px;color:var(--amber);margin-top:2px;">↩ −${buAy.iadeToplam.toLocaleString(LC())} ₺ iade düşüldü</div>`:''}
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('bu_ay_net')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--cyan);">${(buAy?.net||0).toLocaleString(LC())} ₺</div>
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('aylik_ort')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--text);">${aylikOrtalama.toLocaleString(LC())} ₺</div>
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('aylik_ort_net')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--cyan);">${aylikOrtalamaNet.toLocaleString(LC())} ₺</div>
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('ay_12_top')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--text);">${toplamToplam.toLocaleString(LC())} ₺</div>
      </div>
      <div style="min-width:0;background:var(--surface2);border-radius:var(--radius-sm);padding:10px 12px;">
        <div style="font-size:10px;color:var(--text2);margin-bottom:2px;">${t('ay_12_top_net')}</div>
        <div style="font-size:15px;font-weight:700;white-space:nowrap;color:var(--cyan);">${toplamNet.toLocaleString(LC())} ₺</div>
      </div>
    </div>
    <div style="display:flex;gap:10px;margin-bottom:8px;font-size:11px;flex-wrap:wrap;">${legendHtml}</div>
    <div class="gelir-chart-wrap">
      <svg class="gelir-chart-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
        <defs>${patternDefs}</defs>
        ${gridLines}
        ${barsSvg}
        <polyline points="${netPts}" fill="none" stroke="var(--cyan)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        ${netDots}
        ${toplamLabels}
        ${xlabels}
      </svg>
    </div>
    <div style="font-size:11px;color:var(--text2);margin-top:8px;text-align:center;">${t('son_12_ay_grup_ozel')}</div>`;

  // İade detayı: iadenin YAPILDIĞI aya göre, ay ay (en yeni üstte)
  const iadeAylari=[...aylar].reverse().filter(a=>a.iadeler&&a.iadeler.length);
  if(iadeAylari.length){
    html+=`<div style="margin-top:16px;"><div style="font-size:13px;font-weight:600;margin-bottom:8px;">${t('x_iade_baslik')}</div>`
      +iadeAylari.map(a=>`<div style="border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;"><span>${a.label}</span><span style="color:var(--amber);">−${a.iadeToplam.toLocaleString(LC())} ₺</span></div>
        ${a.iadeler.map(x=>`<div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;color:var(--text2);padding:3px 0;"><span>${formatDate(x.tarih)} · ${x.ogrenci} · ${x.sinif} · ${x.ders} ${t('ders')}</span><span style="white-space:nowrap;">−${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
      </div>`).join('')
      +`<div style="font-size:11px;color:var(--text3);">${t('x_iade_not')}</div></div>`;
  }

  const _oncekiKap=el.querySelector('.gelir-chart-wrap');const _oncekiSl=_oncekiKap?_oncekiKap.scrollLeft:0;
  el.innerHTML=html;
  // Güncel ay (en sağdaki sütun) kaydırmadan görünsün; kullanıcı kaydırdıysa konumu korunur
  const _kap=el.querySelector('.gelir-chart-wrap');
  if(_kap){const _git=()=>{_kap.scrollLeft=_oncekiSl>0?_oncekiSl:_kap.scrollWidth;};_git();requestAnimationFrame(_git);setTimeout(_git,120);}
}