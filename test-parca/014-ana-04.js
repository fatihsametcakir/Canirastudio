

function sinifUstDuzenle(){
  const el=document.getElementById('sinif-gun-chips');if(!el)return;
  const sels=el.querySelectorAll('select');if(sels.length<2)return;
  const eg=sels[0];
  const KIS={Pazartesi:'Pzt',Salı:'Sal',Çarşamba:'Çar',Perşembe:'Per',Cuma:'Cum',Cumartesi:'Cmt',Pazar:'Paz'};
  let liste=S.siniflar.filter(x=>(x.durum||'aktif')!=='pasif');
  if(SINIF_EGITMEN_FILTRE!=='hepsi')liste=liste.filter(x=>x.egitmenId===SINIF_EGITMEN_FILTRE||x.egitmen2Id===SINIF_EGITMEN_FILTRE);
  if(SINIF_DANS_FILTRE!=='hepsi')liste=liste.filter(x=>dansTuruId(x)===SINIF_DANS_FILTRE);
  const say=g=>liste.filter(x=>x.gun===g).length;
  const sonuc=document.querySelectorAll('#sinif-list .sinif-karti').length;
  const filtreli=SINIF_GUN_FILTRE!=='hepsi'||SINIF_EGITMEN_FILTRE!=='hepsi'||SINIF_DANS_FILTRE!=='hepsi';
  const chip=(g,et,n)=>'<button type="button" class="sg-chip'+(SINIF_GUN_FILTRE===g?' act':'')+(n===0&&g!=='hepsi'?' bos':'')+'" onclick="setSinifGunFiltre(\''+g+'\')"><span>'+et+'</span><b>'+n+'</b></button>';
  const wrap=document.createElement('div');wrap.className='sg-kutu';
  const r1=document.createElement('div');r1.className='sg-r1';
  eg.removeAttribute('style');eg.style.flex='1 1 0';eg.style.minWidth='0';
  if(SINIF_EGITMEN_FILTRE!=='hepsi')eg.classList.add('og-durum-act');
  r1.appendChild(eg);
  const pill=document.createElement('div');pill.className='sg-sayac';pill.innerHTML='<b>'+sonuc+'</b> '+(L3('sınıf','classes','классов'));r1.appendChild(pill);
  const r2=document.createElement('div');r2.className='sg-r2';
  r2.innerHTML=chip('hepsi',L3('Tümü','All','Все'),liste.length)+sinifGorunenGunler().map(g=>chip(g,KIS[g],say(g))).join('');
  wrap.appendChild(r1);if(typeof DANS_SATIR==='function')DANS_SATIR(wrap);wrap.appendChild(r2);
  if(filtreli){
    const p=[];if(SINIF_GUN_FILTRE!=='hepsi')p.push(SINIF_GUN_FILTRE);
    if(SINIF_EGITMEN_FILTRE!=='hepsi'){const e=S.egitmenler.find(x=>x.id===SINIF_EGITMEN_FILTRE);if(e)p.push(e.ad);}
    if(SINIF_DANS_FILTRE!=='hepsi')p.push(dansAdCevir(dansAd(SINIF_DANS_FILTRE)));
    const r3=document.createElement('div');r3.className='sg-r3';
    r3.innerHTML='<span>'+p.join(' · ')+' → <b>'+sonuc+' '+(L3('sınıf','classes','классов'))+'</b></span><button type="button" class="btn btn-ghost btn-sm" onclick="SINIF_GUN_FILTRE=\'hepsi\';SINIF_EGITMEN_FILTRE=\'hepsi\';SINIF_DANS_FILTRE=\'hepsi\';renderSiniflar()">'+t('temizle_btn')+'</button>';
    wrap.appendChild(r3);
  }
  el.innerHTML='';el.style.display='block';el.appendChild(wrap);
}

function renderSinifDetay(siId){
  const si=S.siniflar.find(s=>s.id===siId);if(!si){document.getElementById('sinif-detay-content').innerHTML='';return;}
  const kayitlar=(si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i);const idx=S.siniflar.indexOf(si);const gc=RENK_GC[idx%RENK_GC.length];
  const bk=ayKey(simdikiZaman().getFullYear(),simdikiZaman().getMonth()+1);
  const kHTML=kayitlar.length?kayitlar.map(k=>{
    const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og||(og.durum||'aktif')==='pasif')return'';
    const donduruldu=!!k.donduruldu;
    const h=hesaplaKayit(k.ogrenciId,siId);
    const gh=h?h.hak:k.hak,gb=h?h.bitisTarih:k.bitisTarih;
    const dl=daysLeft(gb);
    const sinifKapali=((S.siniflar.find(x=>x.id===siId)||{}).durum||'aktif')==='pasif';
    const buAyOdendi=S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===siId&&odemeAyiKapsiyorMu(o,bk));
    const hicOdemeYok=!sinifKapali&&!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===siId); // kapalı sınıfta ödeme beklenmez
    const odendi=buAyOdendi||(k.tip==='paket'&&gh>0)||sinifKapali;
    const dc=(k.tip!=='paket'&&!donduruldu&&!sinifKapali&&S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===siId))?'gd-cyan':sinifKapali?'gd-cyan':donduruldu?'gd-amber':hicOdemeYok?'gd-red':!odendi?'gd-red':dl<=0&&gh===0?'gd-red':dl<=0&&gh>0?'gd-amber':dl<=3?'gd-amber':dl<=7?'gd-cyan':'gd-green';
    const bc=(k.tip!=='paket'&&!donduruldu&&!sinifKapali&&S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===siId))?'badge-cyan':sinifKapali?'badge-gray':donduruldu?'badge-amber':hicOdemeYok?'badge-red':!odendi?'badge-red':dl<=0&&gh===0?'badge-red':dl<=0&&gh>0?'badge-amber':dl<=3?'badge-amber':dl<=7?'badge-cyan':'badge-green';
    const badgeText=donduruldu?hakGoster(h,gh)+' '+t('ders'):hicOdemeYok?t('odeme_bekleniyor'):k.tip!=='paket'?L3('Tek ders','Drop-in','Разовое'):hakGoster(h,gh)+' '+t('ders');
    const _tekD=k.tip!=='paket'&&!donduruldu&&!hicOdemeYok&&!sinifKapali;
    const dokum=(!donduruldu&&!hicOdemeYok)?manuelKisa(h):'';
    return `<div class="cs-item" onclick="openKayitIslem('${si.id}','${k.id}')" style="cursor:pointer;${donduruldu?'opacity:.65;':''}">
      <div style="flex:1;min-width:0;">
        <div class="cs-ust"><div style="min-width:0;flex:1;font-size:13px;font-weight:500;">${donduruldu?'🥶 ':''}<span class="og-ad-r og-ad-${og.cinsiyet||''}" style="font-weight:600;">${og.ad} ${og.soyad||''}</span></div><span class="cs-sag"><span class="oc-tip" title="${k.tip==='paket'?L3('Paket','Package','Пакет'):L3('Tek ders','Drop-in','Разовое')}">${k.tip==='paket'?L3('P','P','П'):L3('T','D','Р')}</span><span class="badge ${bc}" style="font-size:${hicOdemeYok?'10':'11'}px;">${badgeText}</span><button class="cs-menu" aria-label="${L3('İşlemler','Actions','Действия')}" onclick="event.stopPropagation();openKayitIslem('${si.id}','${k.id}')">⋯</button></span></div>
        <div class="bil-satir bil-sar" style="font-size:11px;">${donduruldu?'<span class="bil-hap">'+t('donduruldu')+'</span>':hicOdemeYok?'<span class="bil-hap">'+t('henuz_odeme_yok')+'</span>':k.tip==='paket'?'<span class="bil-hap">'+bitisKisa(gb)+'</span>':(()=>{const _so=S.odemeler.filter(o=>o.ogrenciId===og.id&&o.sinifId===siId&&o.tarih).map(o=>o.tarih).sort().pop();return _so?'<span class="bil-hap">'+L3('Son Ödeme','Last Payment','Последняя оплата')+': '+new Date(_so+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'})+'</span>':'';})()}${manuelKisa(h)&&k.tip==='paket'?'<span class="bil-hap">'+L3('Ders Detayı','Lesson Breakdown','Состав уроков')+': '+manuelKisa(h)+'</span>':''}</div>
      </div>
    </div>`;
  }).join(''):'<div style="font-size:13px;color:var(--text3);padding:14px 0;text-align:center;">'+t('empty_ogrenci')+'</div>';
  document.getElementById('sinif-detay-content').innerHTML=`<div class="grad-card ${gc} sinif-detay-header"><div class="sinif-detay-adi">${si.ad}</div><div class="sinif-detay-alt"><span>${si.gun} · ${si.saat}</span><span>${(si.paket||0).toLocaleString(LC())} ₺ ${t('paket')}</span><span>${(si.tekders||0).toLocaleString(LC())} ₺ ${t('tek')}</span></div><div class="sinif-detay-alt" style="margin-top:6px;"><span>${sinifAcilisMetni(si)}</span></div></div><div style="display:flex;gap:8px;margin-bottom:10px;">
  <button class="btn btn-accent btn-sm" style="flex:1;" onclick="openSinifOgrenci('${si.id}')">${t('btn_ogrenci_ekle')}</button>
  <button class="btn btn-ghost btn-sm" onclick="openSinifModal('${si.id}')">${t('btn_duzenle')}</button>
</div>
<div style="display:flex;gap:8px;margin-bottom:var(--bosluk,4px);">
  <button class="btn btn-cyan btn-sm" style="flex:2;" onclick="qrGoster('${si.id}')">📱 ${t('qr_yoklama')}</button>
  <button class="btn btn-ghost btn-sm" style="flex:2;" onclick="yoklamaGecmis('${si.id}')">${t('yoklama_gecmisi')}</button>
  <button class="btn btn-ghost btn-sm" id="sd-diger-btn" style="flex:1;" onclick="sinifDigerToggle()" aria-expanded="${si.durum==='pasif'?'true':'false'}">${L3('Diğer','More','Ещё')} ${si.durum==='pasif'?'▴':'▾'}</button>
</div>
<div id="sd-diger" style="display:${si.durum==='pasif'?'block':'none'};margin-bottom:10px;"><div style="display:flex;flex-direction:column;gap:var(--bosluk,4px);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:6px;background:var(--surface2);">
  <button class="btn ${si.durum==='pasif'?'btn-green':'btn-amber'} btn-sm" onclick="sinifDurumToggle('${si.id}')">${si.durum==='pasif'?'✓ '+t('sinifi_ac'):'🔒 '+t('sinifi_kapat')}</button>
  <button class="btn btn-ghost btn-sm" ${si.durum==='pasif'?'disabled style="opacity:.4;pointer-events:none;"':''} onclick="dersIptalAc('${si.id}')">🚫 Ders İptal</button>
  <button class="btn btn-ghost btn-sm" ${si.durum==='pasif'?'disabled style="opacity:.4;pointer-events:none;"':''} onclick="telafiAc('${si.id}')">⏱ ${L3('Telafi Dersi','Make-up Lesson','Отработка')}</button>
  <button class="btn btn-ghost btn-sm" onclick="openSinifGecmisi('${si.id}')">📜 ${t('gecmis')}</button>
</div></div>
<div style="height:4px;"></div>
${String(kHTML).replace(/\s+/g,'')?`<div class="card" style="padding:8px;">${kHTML}</div>`:''}`;
  try{odemeSatirSigdir();}catch(e){}
}

let OG_PAKET_ACIK=new Set();
function togglePaketAcik(id){
  if(OG_PAKET_ACIK.has(id))OG_PAKET_ACIK.delete(id);else OG_PAKET_ACIK.add(id);
  renderOzel();
}
let OZEL_OG_ACIK=new Set();
// Ödemeler > Özel Dersler > Ödeme Al: ödemesi eksik tek paket varsa doğrudan onun ödeme ekranı, birden fazlaysa paket seçtirmek için paket listesi
function ozelOdemeAl(ogId){
  const paketler=S.ozelPaketler.filter(p=>p.ogrenciId===ogId).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0));
  if(!paketler.length){showToast(t('henuz_paket_yok'),'error');return;}
  const eksikli=paketler.filter(p=>ozelPaketEksikTutar(p)>0);
  const aday=eksikli.length?eksikli:paketler.filter(ozelPaketAktifMi);
  if(aday.length===1){openOzelOdemeModal(aday[0].id);return;}
  if(!aday.length&&paketler.length===1){openOzelOdemeModal(paketler[0].id);return;}
  ozelPaketleriAc(ogId); // hangi pakete ödeme alınacağı seçilsin
}
// Ödemeler > Özel Dersler > Paketler: öğrencinin paketlerini pop-up'ta gösterir (ekran değiştirmez)
// Başlık tek satırda kalsın: sığmıyorsa puntoyu küçült (alt satıra atma)
function baslikSigdir(el){
  if(!el)return;
  el.style.whiteSpace='nowrap';el.style.overflow='hidden';el.style.fontSize='';
  const uygula=()=>{
    el.style.fontSize='';
    let fs=parseFloat(getComputedStyle(el).fontSize)||21;
    let g=0;
    // Yazı genişliği, ✕ düğmesine ayrılan sağ boşluk (padding-right) düşülerek ölçülür — başlık ✕'in altına girmesin
    const olc=()=>{const cs=getComputedStyle(el);const r=document.createRange();r.selectNodeContents(el);return{yazi:r.getBoundingClientRect().width,alan:el.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0)};};
    while(g++<40&&fs>10){const m=olc();if(m.alan<=0||m.yazi<=m.alan+0.5)break;fs-=0.5;el.style.fontSize=fs+'px';}
  };
  requestAnimationFrame(()=>requestAnimationFrame(uygula));setTimeout(uygula,150);setTimeout(uygula,450); // pencere açılırken genişlik 0 olabilir, birkaç kez dene
}
function ozelPaketleriAc(ogId){
  const og=S.ogrenciler.find(o=>o.id===ogId);
  odemeDetayBaslik(og?(og.ad+' '+(og.soyad||'')).trim():'',t('ozel_dersler'));
  const el=document.getElementById('m-odeme-detay-content');
  const sira=p=>ozelPaketKalan(p)<=0.0001?2:((Number(p.yapilanSaat)||0)>0?0:1);
  const liste=S.ozelPaketler.filter(p=>p.ogrenciId===ogId).sort((a,b)=>sira(a)-sira(b)||(b.olusturma||0)-(a.olusturma||0));
  if(!liste.length){el.innerHTML='<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">'+t('henuz_paket_yok')+'</div></div>';openModal('m-odeme-detay');return;}
  let _zcAy='';
  const _sirali=[...liste].sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||'')||(b.olusturma||0)-(a.olusturma||0));
  el.innerHTML='<div class="zc odz">'+_sirali.map(p=>{
    const od=ozelPaketOdenen(p),ek=ozelPaketEksikTutar(p),tp=Number(p.tutar)||0;
    const kalan=Math.round(ozelPaketKalan(p)*10)/10,bitti=kalan<=0.0001;
    const renk=bitti?'var(--text2)':kalan<=1?'var(--amber)':'var(--cyan)';
    const dObj=p.tarih?new Date(p.tarih+'T00:00:00'):null;
    let _ayBas='';const _ayk=String(p.tarih||'').slice(0,7);
    if(dObj&&!isNaN(dObj)&&_ayk!==_zcAy){_zcAy=_ayk;_ayBas='<div class="zc-ay">'+dObj.toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}
    return _ayBas+'<div class="zc-olay">'
     +'<div style="width:26px;height:26px;border-radius:50%;background:'+renk+'22;color:'+renk+';display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">🎓</div>'
     +'<div class="gk-orta" style="flex:1;min-width:0;">'
     +'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;"><div class="gk-tutar tek-satir-sigdir" style="min-width:0;font-size:17px;">'+fmtSaat(Number(p.toplamSaat)||0)+' '+t('saatlik_paket')+'</div>'
     +'<span class="badge '+(bitti?'badge-gray':kalan<=1?'badge-amber':'badge-cyan')+'" style="flex-shrink:0;">'+(bitti?t('tamamlandi'):fmtSaat(kalan)+' '+t('saat_kaldi'))+'</span></div>'
     +'<div class="gk-meta"><span class="gk-donem">'+fmtSaat(Number(p.yapilanSaat)||0)+'/'+fmtSaat(Number(p.toplamSaat)||0)+' '+t('saat_yapildi')+'</span></div>'
     +'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">'
     +'<div><span style="color:var(--green);font-size:14px;font-weight:600;white-space:nowrap;">'+od.toLocaleString(LC())+' / '+tp.toLocaleString(LC())+' ₺</span>'
     +(ek>0?'<div style="font-size:11px;color:var(--accent);font-weight:600;">'+t('kalan_tl').replace('{n}',ek.toLocaleString(LC()))+'</div>':'<div style="font-size:11px;color:var(--green);">'+t('odendi')+'</div>')+'</div>'
     +'<button class="btn btn-sm gk-ode" style="background:var(--greenbg);color:var(--green);border:1px solid #34d39950;flex-shrink:0;" onclick="closeModal(\'m-odeme-detay\');openOzelOdemeModal(\''+p.id+'\')">💰 Ödemeler</button></div>'
     +'<div style="font-size:11px;color:var(--text3);margin-top:4px;">'+formatDateTamYil(p.tarih)+'</div>'
     +'</div></div>';}).join('')+'</div>';
  openModal('m-odeme-detay');
}
function toggleOzelOgAcik(id){
  if(OZEL_OG_ACIK.has(id))OZEL_OG_ACIK.delete(id);else OZEL_OG_ACIK.add(id);
  renderOzel();
}
// Her öğrenciye ayrı renk: kayıt sırasına (ilk paket tarihine) göre dağıtılır, böylece hiçbir iki öğrenci aynı rengi almaz.
// Yeni öğrenci eklenince mevcutların rengi değişmez; ilk 14 renk elle seçilmiş, sonrası altın açıyla üretilir.
const OZEL_OG_PALET=['#ff6b6b','#fbbf24','#34d399','#22d3ee','#a78bfa','#f472b6','#fb923c','#60a5fa','#a3e635','#e879f9','#2dd4bf','#818cf8','#f87171','#facc15'];
function ozelOgRenk(sira){
  if(sira<OZEL_OG_PALET.length)return OZEL_OG_PALET[sira];
  return 'hsl('+Math.round((sira*137.508)%360)+',72%,64%)';
}
let OZEL_ARA='';
let OZEL_OG_EG='hepsi';
function ozelOgEgitmenIds(og){
  const pk=S.ozelPaketler.filter(p=>p.ogrenciId===og.id);
  const akt=pk.filter(p=>ozelPaketKalan(p)>0.0001);
  const ids=[];(akt.length?akt:pk).forEach(p=>(p.egitmenIds||[]).forEach(id=>{if(!ids.includes(id))ids.push(id);}));
  return ids;
}
function ozelOgEgitmenAdlari(og){
  return ozelOgEgitmenIds(og).map(id=>(S.egitmenler.find(e=>e.id===id)||{}).ad).filter(Boolean).join(', ');
}
function ozelOgEgitmenSec(v){OZEL_OG_EG=v;renderOzel();}
function ozelOgEgitmenSelKur(){
  const kutu=document.getElementById('ozel-og-eg-kutu'),es=document.getElementById('ozel-og-egitmen-sel');if(!kutu||!es)return;
  if(OZEL_OG_EG!=='hepsi'&&!S.egitmenler.some(e=>e.id===OZEL_OG_EG))OZEL_OG_EG='hepsi';
  const goster=OZEL_SEKME==='liste'&&S.egitmenler.length>=2;
  kutu.style.display=goster?'':'none';
  if(!goster)return;
  es.innerHTML='<option value="hepsi">'+L3('Tüm eğitmenler','All instructors','Все преподаватели')+'</option>'+[...S.egitmenler].sort((a,b)=>(a.ad||'').localeCompare(b.ad||'','tr')).map(e=>`<option value="${e.id}">${e.ad}</option>`).join('');
  es.value=OZEL_OG_EG;
}
function renderOzel(){
  const el=document.getElementById('ozel-list');
  const liste=ozelDersOgrencileri();
  ozelOgEgitmenSelKur();
  if(!liste.length){el.innerHTML='<div class="empty"><div class="empty-icon">✦</div><div class="empty-text">'+t('ozel_bos')+'<br>'+t('ozel_bos_alt')+'</div>'+bosCta('İlk özel ders öğrencisini ekle','ozelEkleBaslat()')+'</div>';return;}
  // Kayıt sırası: her öğrencinin ilk özel paketinin oluşturulma tarihine göre (en eski önce)
  // reduce kullanılıyor (Math.min(...array) yerine) — çok sayıda paket kaydı olsa bile çökme riski olmasın
  const ilkPaketZamani=og=>{
    const paketleri=S.ozelPaketler.filter(p=>p.ogrenciId===og.id);
    if(!paketleri.length)return Infinity;
    return paketleri.reduce((min,p)=>Math.min(min,p.olusturma||0),Infinity);
  };
  const siraliHepsi=[...liste].sort((a,b)=>(((a.ad||'')+' '+(a.soyad||'')).localeCompare(((b.ad||'')+' '+(b.soyad||'')),'tr')));
  // Aktif (saati kalan) paketi olanlar üstte; olmayanlar ayrı bir başlıkla en altta
  const aktifPaketliMi=og=>S.ozelPaketler.some(p=>p.ogrenciId===og.id&&ozelPaketAktifMi(p));
  const araQ=OZEL_ARA.trim().toLocaleLowerCase('tr'),araRakam=araQ.replace(/\D/g,'');
  const aramaUyar=og=>!araQ||((og.ad||'')+' '+(og.soyad||'')).toLocaleLowerCase('tr').includes(araQ)||(araRakam.length>=3&&String(og.tel||'').replace(/\D/g,'').includes(araRakam));
  const ogEksikMi=og=>S.ozelPaketler.some(p=>p.ogrenciId===og.id&&ozelPaketEksikTutar(p)>0);const siraTaban=siraliHepsi.filter(aramaUyar).filter(og=>OZEL_OG_EG==='hepsi'||ozelOgEgitmenIds(og).includes(OZEL_OG_EG));const sirali=[...siraTaban.filter(ogEksikMi),...siraTaban.filter(og=>!ogEksikMi(og)&&aktifPaketliMi(og)),...siraTaban.filter(og=>!ogEksikMi(og)&&!aktifPaketliMi(og))];
  if(!sirali.length){el.innerHTML='<div class="empty"><div class="empty-text">'+t('ogrenci_bulunamadi')+'</div></div>';return;}
  const aktifSayisi=sirali.findIndex(og=>!ogEksikMi(og)&&!aktifPaketliMi(og));
  const eksikOgSayi=sirali.filter(og=>S.ozelPaketler.some(p=>p.ogrenciId===og.id&&ozelPaketEksikTutar(p)>0)).length;
  const eksikGenel=S.ozelPaketler.reduce((s,p)=>s+ozelPaketEksikTutar(p),0);
  const eksikBand=eksikOgSayi?`<div class="tek-satir-sigdir" style="display:flex;align-items:center;gap:8px;padding:10px 14px;margin-bottom:10px;border-radius:var(--radius-sm);background:var(--accentbg);border:1px solid #ff6b6b50;color:var(--accent);font-size:13px;font-weight:600;">⚠ ${t('x_eksik_band').replace('{n}',eksikOgSayi).replace('{t}',eksikGenel.toLocaleString(LC())+' ₺')}</div>`:'';
  el.innerHTML=eksikBand+sirali.map((og,ozelSira)=>{
    const baslik=(ozelSira===aktifSayisi&&aktifSayisi<sirali.length)?'<div style="font-size:12px;font-weight:600;color:var(--text2);margin:18px 2px 8px;text-transform:uppercase;letter-spacing:.04em;">'+t('ozel_aktif_paketsiz')+' ('+(sirali.length-aktifSayisi)+')</div>':'';
    return baslik+(()=>{
    // Bir öğrencinin verisinde beklenmedik bir sorun olsa bile diğer öğrencilerin
    // görünmesini engellemesin diye her kart kendi try/catch'i içinde üretiliyor
    try{
    // Sıra: başlamış ama bitmemiş paket üstte, hiç başlamamış paket sonra, bitmiş paketler en altta; her grupta yeni olan üstte
    const _pSira=p=>ozelPaketKalan(p)<=0.0001?2:((Number(p.yapilanSaat)||0)>0?0:1);
    const paketler=S.ozelPaketler.filter(p=>p.ogrenciId===og.id).sort((a,b)=>_pSira(a)-_pSira(b)||(b.olusturma||0)-(a.olusturma||0));
    const aktifPaket=paketler.find(ozelPaketAktifMi);
    const ogAcik=OZEL_OG_ACIK.has(og.id);
    const ozetMetin=ozelKalanSaatMetni(paketler)||(paketler.length?t('aktif_paket_yok'):t('henuz_paket_yok'));
    const eksikPaketler=paketler.filter(p=>ozelPaketEksikTutar(p)>0);
    const eksikToplam=eksikPaketler.reduce((s,p)=>s+ozelPaketEksikTutar(p),0);
    const eksikPaketTutar=eksikPaketler.reduce((s,p)=>s+(Number(p.tutar)||0),0);
    const eksikYuzde=eksikPaketTutar>0?Math.round((eksikPaketTutar-eksikToplam)/eksikPaketTutar*100):100;
    const eksikSatir=eksikToplam>0?`<div style="font-size:11px;color:var(--accent);font-weight:600;margin-top:2px;">⚠ Kalan ödeme: ${eksikToplam.toLocaleString(LC())} ₺</div>`:'';
    const eksikBar=eksikToplam>0?`<div style="height:5px;border-radius:3px;margin-top:9px;background:linear-gradient(90deg,var(--green) ${eksikYuzde}%,var(--accent) ${eksikYuzde}%);"></div>`:'';
    const paketHTML=paketler.length?paketler.map(p=>{
      const kalan=Math.round((p.toplamSaat-p.yapilanSaat)*10)/10;const pct=Math.min(100,Math.round((p.yapilanSaat/p.toplamSaat)*100));const bitti=kalan<=0;
      const acik=OG_PAKET_ACIK.has(p.id);
      const pEksik=ozelPaketEksikTutar(p),pToplam=Number(p.tutar)||0,pYuzde=pToplam>0?Math.round((pToplam-pEksik)/pToplam*100):100;
      return `<div class="ozel-paket${!bitti?' aktif-paket':' bitti'}" onclick="togglePaketAcik('${p.id}')">
        <div class="ozel-paket-header">
          <div><span class="ozel-paket-toplam">${(p.tutar||0).toLocaleString(LC())} ₺</span><span style="font-size:11px;color:var(--text2);margin-left:8px;">${fmtSaat(p.toplamSaat)} ${t('saatlik_paket')}</span></div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${pEksik>0?`<span class="badge badge-red" style="cursor:pointer;" onclick="event.stopPropagation();openOzelOdemeModal('${p.id}')">${t('kalan_tl').replace('{n}',pEksik.toLocaleString(LC()))}</span>`:''}
            <span class="badge ${bitti?'badge-gray':kalan<=1?'badge-amber':'badge-cyan'}">${bitti?t('tamamlandi'):fmtSaat(kalan)+' '+t('saat_kaldi')}</span>
            <span class="chev-btn" style="transition:transform .15s;transform:rotate(${acik?90:0}deg);">›</span>
          </div>
        </div>
        ${pEksik>0?`<div style="height:4px;border-radius:2px;margin-top:8px;background:linear-gradient(90deg,var(--green) ${pYuzde}%,var(--accent) ${pYuzde}%);"></div>`:''}
        ${acik?`
        <div class="ozel-paket-tarih">${formatDate(p.tarih)} · ${fmtSaat(p.yapilanSaat)}/${fmtSaat(p.toplamSaat)} ${t('saat_yapildi')}</div>
        <div class="saat-bar"><div class="saat-bar-fill${bitti?' bitti-renk':kalan<=1?' az':''}" style="width:${pct}%"></div></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;column-gap:8px;row-gap:4px;margin-top:8px;">
          <button class="btn pk-btn btn-sm" style="background:#a78bfa22;color:var(--purple);border:1px solid #a78bfa50;" onclick="event.stopPropagation();openPaketDersler('${p.id}')">📋 ${t('dersler')}</button>
          <button class="btn pk-btn btn-accent btn-sm" onclick="event.stopPropagation();openOzelSaatModal('${p.id}')">－ ${t('saat_dus_ekle')}</button>
          <button class="btn pk-btn btn-sm" style="background:var(--greenbg);color:var(--green);border:1px solid #34d39950;" onclick="event.stopPropagation();openOzelOdemeModal('${p.id}')">💰 Ödemeler</button>
          <button class="btn pk-btn btn-cyan btn-sm" onclick="event.stopPropagation();openOzelPaketModal('${og.id}','${p.id}')">✎ ${t('btn_duzenle_kisa')}</button>
          <div style="grid-column:1/-1;display:flex;">${ozelPaketSilinebilir(p)?`<button class="btn pk-btn btn-danger btn-sm" style="flex:1;" onclick="event.stopPropagation();silOzelPaket('${p.id}')">🗑 ${t('btn_sil')}</button>`:`<button class="btn pk-btn btn-danger btn-sm" style="flex:1;opacity:.4;cursor:not-allowed;" disabled title="Başlamış paket silinemez" onclick="event.stopPropagation();">🗑 ${t('btn_sil')}</button>`}</div>
        </div>`:''}
      </div>`;
    }).join(''):`<div style="font-size:13px;color:var(--text3);padding:8px 0;">${t('henuz_paket_yok')}</div>`;
    return `<div class="ozel-og-kart" style="--og-renk:${ozelOgRenk(siraliHepsi.indexOf(og))};">
      <div class="ozel-og-header" onclick="toggleOzelOgAcik('${og.id}')" style="cursor:pointer;">
        <div style="flex:1;min-width:0;">
          <div class="ozel-og-isim" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${og.ad} ${og.soyad||''}</div>
          ${(()=>{const _ea=S.egitmenler.length>=2?ozelOgEgitmenAdlari(og).split(', ').filter(n=>n&&(ogAcik||!ozetMetin.includes(n))).join(', '):'';if(!_ea)return !ogAcik?`<div style="font-size:11px;color:var(--text2);margin-top:2px;">${ozetMetin}</div>`:'';return `<div style="font-size:11px;color:var(--text2);margin-top:2px;display:flex;gap:4px;min-width:0;">${!ogAcik?`<span style="flex:0 1 auto;white-space:nowrap;">${ozetMetin}</span><span style="flex:none;">·</span>`:''}<span style="flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${_ea}</span></div>`;})()}
          ${eksikSatir}
        </div>
        <button class="btn btn-cyan btn-sm" style="flex:none;padding:5px 9px;font-size:12px;white-space:nowrap;margin-right:6px;" onclick="event.stopPropagation();openOzelPaketModal('${og.id}')">＋ ${t('btn_yeni_paket').replace(/^[+＋]\s*/,'')}</button>
        <span class="chev-btn" style="--kart-renk:var(--og-renk);transform:rotate(${ogAcik?90:0}deg);">›</span>
      </div>
      ${eksikBar}
      ${ogAcik?`
      ${paketler.length?'<div style="font-size:11px;color:var(--text2);margin:10px 0 4px;">'+t('paket_hint')+'</div>':'<div style="margin-top:10px;"></div>'}
      ${paketHTML}
      `:''}
    </div>`;
    }catch(e){
      console.warn('Özel ders kartı render hatası:',og.id,og.ad,e);
      return `<div class="ozel-og-kart" style="border-color:#ff6b6b50;"><div style="font-size:13px;color:var(--accent);">⚠ ${og.ad} ${og.soyad||''} — ${t('kart_render_hata')}</div></div>`;
    }
    })();
  }).join('');
}
function openPaketDersler(paketId){
  const p=S.ozelPaketler.find(x=>x.id===paketId);if(!p)return;
  const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);
  document.getElementById('m-paket-dersler-title').textContent='📋 '+(og?og.ad+' '+(og.soyad||''):t('dersler'));
  const seanslar=S.ozelSeanslar.filter(s=>s.paketId===paketId||(Array.isArray(s.dusumler)&&s.dusumler.some(d=>d.paketId===paketId))).sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||''));
  const el=document.getElementById('m-paket-dersler-content');
  if(!seanslar.length){
    el.innerHTML='<div style="font-size:13px;color:var(--text3);padding:16px 0;text-align:center;">'+t('henuz_ders_yok')+'</div>';
  }else{
    const satir=(s,planli)=>{
      const eg=S.egitmenler.find(e=>e.id===s.egitmenId);
      return `<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:7px;border-radius:var(--radius-sm);background:${planli?'rgba(251,191,36,.10)':'rgba(52,211,153,.12)'};border:1px solid ${planli?'#fbbf2455':'#34d39955'};border-left:4px solid ${planli?'var(--amber)':'var(--green)'};">
        <span style="width:26px;height:26px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:${planli?'13px':'15px'};font-weight:800;background:${planli?'var(--amber)':'var(--green)'};color:#0d0d14;">${planli?'🕐':'✓'}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:600;">${formatDate(s.tarih)}${s.saat?' · '+s.saat:''}${planli?' <span class="badge badge-amber" style="font-size:10px;">'+t('ders_planli_rozet')+'</span>':' <span class="badge badge-green" style="font-size:10px;">'+t('eg_islendi')+'</span>'}</div>
          <div style="font-size:11px;color:var(--text3);">${fmtSaat(ozelDersPaketSaati(s,paketId))} ${t('saat')}${Array.isArray(s.dusumler)&&Math.abs(ozelDersPaketSaati(s,paketId)-(s.sure||1))>0.01?' (toplam '+fmtSaat(s.sure||1)+' saatlik ders, kalanı diğer paketten)':''}${eg?' · '+eg.ad:''}${s.kaynak==='takvim'?' · '+t('takvimden'):''}</div>
        </div>
        <button class="btn btn-danger btn-sm" onclick="dersKaydiSil('${s.id}')">${t('btn_sil')}</button>
      </div>`;
    };
    const yapilan=seanslar.filter(x=>x.dusuldu),planli=seanslar.filter(x=>!x.dusuldu).sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')||(a.saat||'').localeCompare(b.saat||''));
    const baslik=(m,n,renk)=>'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:700;color:'+renk+';margin:16px 0 8px;padding:8px 12px;border-radius:var(--radius-sm);background:color-mix(in srgb,'+renk+' 14%,transparent);text-transform:uppercase;letter-spacing:.04em;"><span>'+m+'</span><span style="font-size:13px;white-space:nowrap;">'+n+'</span></div>';
    const ozet=l=>l.length+' '+t('ders')+' · '+fmtSaat(Math.round(l.reduce((a,x)=>a+ozelDersPaketSaati(x,paketId),0)*10)/10)+' '+t('eg_saat_kisa');
    el.innerHTML=(yapilan.length?baslik('✓ '+t('ders_yapilan_baslik'),ozet(yapilan),'var(--green)')+yapilan.map(x=>satir(x,false)).join(''):'')+(planli.length?baslik('🕐 '+t('ders_planli_baslik'),ozet(planli),'var(--amber)')+planli.map(x=>satir(x,true)).join(''):'');
  }
  openModal('m-paket-dersler');
}
async function dersKaydiSil(id){
  const s=S.ozelSeanslar.find(x=>x.id===id);if(!s)return;
  const dusulduMu=s.dusuldu;
  confirm_(t('dersi_sil'),dusulduMu?t('ders_sil_saat_geri'):t('ders_sil_aciklama'),async()=>{
    setSyncing(true);
    try{
      const _yedek=seansYedegi(s);
      if(dusulduMu){
        const iade=await ozelIadeUygula(s); // her pakete tam olarak düşülen saat kadar geri verilir
        _poll('ozelPaketler');
        ozelEskiIadeUyarisi(s,iade);
      }
      await db.collection('ozelSeanslar').doc(id).delete();
      _poll('ozelSeanslar');
      geriAlBildirimi('Ders silindi',()=>yedegiGeriYukle(_yedek,()=>openPaketDersler(s.paketId)));
    }catch(e){alert('Hata: '+e.message);}
    setSyncing(false);
    setTimeout(()=>openPaketDersler(s.paketId),300);
  });
}

function odemeAramaDegisti(val){
  ODEME_ARAMA=val;
  renderOdemeler();
  const inp=document.getElementById('odeme-arama-input');
  if(inp){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);}
}
function odemeAramaTemizle(){ODEME_ARAMA='';renderOdemeler();}
let ODEME_KAPALI_ACIK=false;
function toggleOdemeKapali(){ODEME_KAPALI_ACIK=!ODEME_KAPALI_ACIK;renderOdemeler();}
function renderOdemeler(){try{setTimeout(odemeSatirSigdir,0);}catch(e){}
  const el=document.getElementById('odeme-content');
  if(!S.siniflar.length&&!S.ozelPaketler.length){el.innerHTML='<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">'+t('once_sinif_ekle')+'</div>'+bosCta('Sınıf ekle','openSinifModal()')+'</div>';return;}
  const bk=ayKey(simdikiZaman().getFullYear(),simdikiZaman().getMonth()+1);
  let html=`<div style="display:flex;gap:8px;margin:4px 0 10px;align-items:stretch;">
    <div style="position:relative;flex:1;min-width:0;">
      <div class="search-wrap"><input id="odeme-arama-input" placeholder="${t('ogrenci_ara')}" value="${ODEME_ARAMA.replace(/"/g,'&quot;')}" oninput="odemeAramaDegisti(this.value)" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:11px 38px 11px 38px;color:var(--text);font-size:14px;font-family:inherit;outline:none;"/>${ODEME_ARAMA?`<button class="search-clear visible" onclick="odemeAramaTemizle()">✕</button>`:''}</div>
      <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:15px;color:var(--text3);">🔍</span>
    </div>
    <button class="btn btn-accent btn-sm ust-ekle-btn" onclick="openOdemeModal()">＋ ${t('odeme_ekle')}</button>
  </div>
  <div style="display:flex;gap:8px;margin:0 0 12px;"><button class="btn btn-ghost btn-son-odeme" style="flex:1;justify-content:space-between;padding:11px 16px;font-size:14px;" onclick="openSonOdemelerModal()"><span>🕐 ${t('son_odemeler')}</span><span style="font-size:20px;line-height:1;">›</span></button></div>`;
  const aramaKucuk=ODEME_ARAMA.trim().toLocaleLowerCase('tr');
  const aramaEslesir=(ad,soyad)=>!aramaKucuk||(ad+' '+(soyad||'')).toLocaleLowerCase('tr').includes(aramaKucuk);
  // Özel dersler grubu
  const ozelListe=ozelDersOgrencileri().filter(og=>aramaEslesir(og.ad,og.soyad));
  // Ödemesi eksik olan özel ders öğrencileri listenin en üstünde (kalan sıra aynı; yalnızca gösterim sırası)
  {const _ek=og=>S.ozelPaketler.filter(p=>p.ogrenciId===og.id).reduce((t0,p)=>t0+ozelPaketEksikTutar(p),0)>0?0:1;const _s=ozelListe.map((og,i)=>({og,i,k:_ek(og)}));_s.sort((x,y)=>x.k-y.k||x.i-y.i);ozelListe.splice(0,ozelListe.length,..._s.map(x=>x.og));}
  if(ozelListe.length){
    const acik=aramaKucuk?true:ODEME_ACIK.has('_ozel_');
    html+=`<div class="odeme-sinif-grup" style="--grup-renk:var(--purple);"><div class="odeme-sinif-baslik" onclick="toggleOdemeSinif('_ozel_')" style="--grup-renk:var(--purple);"><div><div class="odeme-sinif-adi" style="color:var(--purple);">${t('ozel_dersler')}</div><div style="font-size:12px;color:var(--text2);margin-top:2px;">${ozelListe.length} ${t('lbl_ogrenci_kucuk')}</div></div><span class="odeme-sinif-chevron${acik?' open':''}" id="odeme-chev-_ozel_">›</span></div><div class="odeme-sinif-body${acik?' open':''}" id="odeme-body-_ozel_">`;
    ozelListe.forEach(og=>{
      const paketler=S.ozelPaketler.filter(p=>p.ogrenciId===og.id).sort((a,b)=>b.olusturma-a.olusturma);
      const topOzel=paketler.reduce((s,p)=>s+ozelPaketOdenen(p),0);
      const eksikO=paketler.reduce((s,p)=>s+ozelPaketEksikTutar(p),0);
      const aktif=paketler.find(ozelPaketAktifMi);
      const ogAcikO=OZEL_ODEME_OG_ACIK.has(og.id);
      const paketSatirlari=ogAcikO?`<div style="margin-top:9px;display:flex;flex-direction:column;gap:4px;">${paketler.length?paketler.map(p=>{
        const od=ozelPaketOdenen(p),ek=ozelPaketEksikTutar(p),tp=Number(p.tutar)||0;
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:var(--radius-sm);background:var(--surface2);border:1px solid var(--border);border-left:3px solid ${ek>0?'var(--accent)':'var(--green)'};">
          <div style="min-width:0;"><div style="font-size:12px;font-weight:600;">${fmtSaat(Number(p.toplamSaat)||0)} ${t('saatlik_paket')}</div><div style="font-size:11px;color:var(--text3);">${formatDate(p.tarih)}</div></div>
          <div style="text-align:right;flex-shrink:0;"><div style="font-size:12px;font-weight:600;">${od.toLocaleString(LC())} / ${tp.toLocaleString(LC())} ₺</div>${ek>0?`<div style="font-size:11px;color:var(--accent);font-weight:600;">${t('kalan_tl').replace('{n}',ek.toLocaleString(LC()))}</div>`:`<div style="font-size:11px;color:var(--green);">${t('odendi')}</div>`}</div>
        </div>`;}).join(''):`<div style="font-size:12px;color:var(--text3);">${t('henuz_paket_yok')}</div>`}</div>`:'';
      html+=`<div class="odeme-card" style="cursor:pointer;" onclick="toggleOzelOdemeOg('${og.id}')"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;"><div style="display:flex;align-items:center;gap:8px;min-width:0;"><div><div style="font-size:13px;font-weight:500;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div><div style="font-size:11px;color:var(--text2);">${ozelKalanSaatMetni(paketler)||t('aktif_paket_yok')}</div>${eksikO>0?`<div style="font-size:11px;color:var(--accent);font-weight:600;white-space:nowrap;">${L3('Ödeme eksik','Payment due','Не оплачено')}</div>`:''}</div></div><div style="text-align:right;flex-shrink:0;"><span class="badge ${aktif?'badge-cyan':'badge-gray'}">${aktif?t('filter_aktif'):t('bitti')}</span><div style="font-size:11px;color:var(--text2);margin-top:2px;font-weight:600;">${topOzel.toLocaleString(LC())} ₺</div>${eksikO>0?`<div style="font-size:11px;color:var(--accent);font-weight:600;">Kalan ${eksikO.toLocaleString(LC())} ₺</div>`:''}</div></div>${paketSatirlari}<div style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap;" onclick="event.stopPropagation()"><button class="btn btn-accent btn-sm" style="flex:1;" onclick="ozelOdemeAl('${og.id}')">＋ ${t('odeme_al')}</button><button class="btn btn-sm" style="flex:1;background:#a78bfa22;color:var(--purple);border:1px solid #a78bfa50;" onclick="ozelPaketleriAc('${og.id}')">📦 Paketler</button>${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''),t('ozel_dersler'))}</div></div>`;
    });
    html+=`</div></div>`;
  }
  // Grup sınıfları
  // Kapalı sınıflar en altta ayrı bir başlıkla gösterilir; kapalı sınıf için ödeme beklenmez
  let kapaliBaslikYazildi=false;
  const _yenTum=getYaklasanlar(); // Ana Sayfa 'Paket Yenileme' ile aynı kaynak: paketi bitti / süresi doldu sayıları
  S.siniflar.map((si,i)=>({si,i})).sort((a,b)=>{const gi=x=>{const k=SINIF_GUNLER.indexOf(x.si.gun);return k<0?99:k;};return ((a.si.durum||'aktif')==='pasif')-((b.si.durum||'aktif')==='pasif')||gi(a)-gi(b)||saatSiraDegeri(a.si.saat)-saatSiraDegeri(b.si.saat)||(a.si.ad||'').localeCompare(b.si.ad||'','tr');}).forEach(({si,i:siIdx})=>{
    const kapali=(si.durum||'aktif')==='pasif';
    const grupRenk=RENK_BAR[siIdx%RENK_BAR.length];
    // Kapalı sınıflarda pasif/ayrılmış öğrenciler de listelenir (sınıf geçmişi görünsün); açık sınıflarda sadece aktifler
    const kayitlar=(si.kayitlar||[]).filter(k=>{const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);return og&&(kapali||!!aramaKucuk||(og.durum||'aktif')==='aktif')&&aramaEslesir(og.ad,og.soyad);});
    // Arama yapılırken: öğrenci artık bu sınıfta kayıtlı değilse (taşınmış/çıkarılmış) ama burada ödemesi varsa 'eski kayıt' olarak gösterilir
    if(aramaKucuk)S.ogrenciler.filter(og=>aramaEslesir(og.ad,og.soyad)&&!(si.kayitlar||[]).some(k=>k.ogrenciId===og.id)&&ogSiOd(og.id,si.id).length).forEach(og=>kayitlar.push({ogrenciId:og.id,tip:'paket',_eski:true,id:'eski_'+og.id}));
    if(!kayitlar.length)return;
    if(kapali&&!kapaliBaslikYazildi){
      kapaliBaslikYazildi=true;
      // Kapalı sınıflar varsayılan olarak katlanmış gelir; başlığa dokununca açılır (arama yapılıyorsa otomatik açık)
      const _kapaliSay=S.siniflar.filter(x=>(x.durum||'aktif')==='pasif'&&(x.kayitlar||[]).some(k=>{const o=S.ogrenciler.find(z=>z.id===k.ogrenciId);return o&&aramaEslesir(o.ad,o.soyad);})).length;
      html+=`<div class="sec-title" onclick="toggleOdemeKapali()" style="margin:18px 0 8px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;user-select:none;"><span>🔒 ${t('pasif_siniflar')} (${_kapaliSay})</span><span style="font-size:18px;line-height:1;transition:transform .2s;transform:rotate(${(ODEME_KAPALI_ACIK||aramaKucuk)?'90':'0'}deg);">›</span></div>`;
    }
    if(kapali&&!ODEME_KAPALI_ACIK&&!aramaKucuk)return;
    // Bekleyen: dondurulmamış ve bu ay ödemesi olmayan (kapalı sınıfta kimse beklenmez)
    const bek=kapali?0:kayitlar.filter(k=>{
      if(k.donduruldu||k._eski)return false;
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og)return false;
      const buAyOd=ogSiOd(og.id,si.id).some(o=>{const tr=o.tarih;if(!tr)return false;return ayKey(new Date(tr+'T00:00:00').getFullYear(),new Date(tr+'T00:00:00').getMonth()+1)===bk;});
      if(buAyOd)return false;
      const h=hesaplaKayit(og.id,si.id);const gh=h?h.hak:k.hak;
      return gh<=0;
    }).length;
    const acik=aramaKucuk?true:ODEME_ACIK.has(si.id);
    const _ys0=yenSay(_yenTum.filter(x=>x.sinif.id===si.id));
    html+=`<div class="odeme-sinif-grup" style="--grup-renk:${grupRenk};"><div class="odeme-sinif-baslik" onclick="toggleOdemeSinif('${si.id}')" style="--grup-renk:${grupRenk};"><div><div class="odeme-sinif-adi">${si.ad}</div><div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">${kapali?`<span class="badge badge-gray" style="font-size:10px;">${t('kapali_kisa')}</span>`:(_ys0.bitti||_ys0.son)?(_ys0.bitti?`<span class="badge badge-red" style="font-size:10px;">${_ys0.bitti} ${t('paket_bitti_kucuk')}</span>`:'')+(_ys0.son?`<span class="badge badge-amber" style="font-size:10px;">${_ys0.son} ${t('son_ders_kucuk')}</span>`:''):'<span class="badge badge-green" style="font-size:10px;">'+t('hepsi_odedi')+'</span>'}</div></div><div style="display:flex;align-items:center;gap:7px;"><span class="odeme-sinif-chevron${acik?' open':''}" id="odeme-chev-${si.id}">›</span></div></div><div class="odeme-sinif-body${acik?' open':''}" id="odeme-body-${si.id}">`;
    if(!kapali){const _bek=k=>{if(k._eski||k.donduruldu)return 1;const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og)return 1;const ods=ogSiOd(og.id,si.id);const bAy=ods.some(o=>{const tr=o.tarih;if(!tr)return false;const d=new Date(tr+'T00:00:00');return ayKey(d.getFullYear(),d.getMonth()+1)===bk;});const h=hesaplaKayit(og.id,si.id);const gh=h?h.hak:k.hak;return (bAy||gh>0)?1:0;};const _r=new Map(kayitlar.map(k=>[k,_bek(k)]));kayitlar.sort((a,b)=>_r.get(a)-_r.get(b));} // Ödeme bekleyenler en üstte (kararlı sıralama)
    kayitlar.forEach(k=>{
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og)return;
      const donduruldu=!!k.donduruldu;
      const ods=ogSiOd(og.id,si.id);
      const top=ods.reduce((s,o)=>s+(o.tutar||0),0)-odemelerIadeToplami(ods);
      const bAy=ods.some(o=>{const tr=o.tarih;if(!tr)return false;const d=new Date(tr+'T00:00:00');return ayKey(d.getFullYear(),d.getMonth()+1)===bk;});
      const h=k._eski?null:hesaplaKayit(og.id,si.id);const gh=h?h.hak:k.hak;
      // Aktif ders hakkı varsa (paket bu ay içinde geçerliyse) "Ödendi" göster
      const odendi=bAy||(k.tip==='paket'&&gh>0);
      const statusBadge=k._eski?'<span class="badge badge-gray">Eski kayıt</span>':donduruldu
        ?`<span class="badge badge-amber">🥶 ${t('donduruldu')}</span>`
        :(kapali&&!odendi)?`<span class="badge badge-gray">${t('kapali_kisa')}</span>`
        :(()=>{const _y=kapali?null:_yenTum.find(x=>x.og.id===og.id&&x.sinif.id===si.id);if(_y&&yenHak(_y)<=0)return `<span class="badge badge-red">${t('paket_bitti')}</span>`;
          if(_y&&yenHak(_y)===1)return `<span class="badge badge-amber">${t('son_ders_kaldi')}</span>`;
          return `<span class="badge ${odendi?'badge-green':'badge-red'}">${odendi?t('odendi'):t('bekliyor')}</span>`;})();
      html+=`<div class="odeme-card oc-${k._eski?'eski':donduruldu?'dondu':(kapali&&!odendi)?'kapali':odendi?'odendi':'bekliyor'}" style="${donduruldu?'opacity:.7;':''}">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            <div style="min-width:0;flex:1;"><div class="oc-ad" style="font-size:13px;font-weight:500;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div>
            <div class="bil-satir bil-sar oc-alt" style="font-size:11px;">${k._eski?'<span class="bil-hap">Bu sınıftan ayrılmış · ödeme geçmişi</span>':(donduruldu?'<span class="bil-hap">🥶 '+t('donduruldu')+'</span>':'')+(k.tip==='paket'||donduruldu?'<span class="bil-hap">'+kalanDersMetni(h,gh)+'</span>':'')+(!donduruldu&&k.tip==='paket'&&h?.bitisTarih?'<span class="bil-hap">'+bitisKisa(h.bitisTarih)+'</span>':'')}</div></div>
          </div>
          <div style="text-align:right;flex-shrink:0;"><div class="oc-ust-sag">${k._eski?'':`<span class="oc-tip" title="${k.tip==='paket'?L3('Paket','Package','Пакет'):L3('Tek ders','Drop-in','Разовое')}">${k.tip==='paket'?L3('P','P','П'):L3('T','D','Р')}</span>`}${statusBadge}</div><div class="oc-top" style="font-size:11px;color:var(--text2);margin-top:2px;font-weight:600;">${top.toLocaleString(LC())} ₺</div></div>
        </div>
        <div class="oc-aksiyon" style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap;">
          ${(!donduruldu&&!k._eski)?`<button class="btn btn-accent btn-sm" style="flex:1;" onclick="openOdemeModal('${og.id}','${si.id}')">＋ ${t('odeme_al')}</button>`:''}
          <button class="btn btn-sm" style="flex:1;background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="openOdemeDetay('${og.id}','${si.id}')">${t('gecmis')}</button>
          ${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''),si.ad)}
        </div>
      </div>`;
    });
    html+=`</div></div>`;
  });
  if(aramaKucuk&&!S.siniflar.some(si=>(si.kayitlar||[]).some(k=>{const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);return og&&(og.durum||'aktif')==='aktif'&&aramaEslesir(og.ad,og.soyad);}))&&!S.odemeler.some(od=>{const og=S.ogrenciler.find(o=>o.id===od.ogrenciId);return og&&aramaEslesir(og.ad,og.soyad);})&&!ozelListe.length){
    html+=`<div class="empty"><div class="empty-icon">🔍</div><div class="empty-text">"${ODEME_ARAMA}" ile eşleşen öğrenci bulunamadı.</div></div>`;
  }
  el.innerHTML=html;
  try{odemeGrupla();}catch(e){}
}

// Sınıf içinde ödemesi bekleyenler üstte, diğerleri altta (yalnız iki grup da varsa etiketlenir); grup içi sıra korunur
function odemeGrupla(){
  document.querySelectorAll('.odeme-sinif-body').forEach(function(b){
    var k=[].slice.call(b.children).filter(function(e){return e.classList&&e.classList.contains('odeme-card')&&/(^|\s)oc-/.test(e.className);});
    var bek=k.filter(function(e){return e.classList.contains('oc-bekliyor');}),dig=k.filter(function(e){return !e.classList.contains('oc-bekliyor');});
    if(!bek.length||!dig.length)return;
    function et(t,n){var d=document.createElement('div');d.className='oy-etiket';d.innerHTML=t+' <b>'+n+'</b>';return d;}
    var tb=L3('Ödeme bekleyen','Awaiting payment','Ожидают оплаты'),td=L3('Ödeyen / diğer','Paid & other','Оплатили и прочие');
    [et(tb,bek.length)].concat(bek,[et(td,dig.length)],dig).forEach(function(e){b.appendChild(e);});
  });
}

function renderGelir(){
  const el=document.getElementById('gelir-content');
  // Gelir = o ay KASAYA GİREN para. Ay listesi: tahsilat olan aylar.
  const _ayB=ayBilgiHazirla();
  const ayMap={};
  const aySet=new Set();
  _ayB.forEach(b=>Object.keys(b.n).forEach(k=>{if(Math.abs(b.n[k].toplam)>0.5)aySet.add(k);}));
  ozelGelirKalemleri().forEach(p=>{if(p.tarih)aySet.add(p.tarih.slice(0,7));});
  ekGelirlerListe().forEach(g=>{if(g.tarih&&(Number(g.tutar)||0)>0)aySet.add(g.tarih.slice(0,7));});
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
  ekGelirlerListe().forEach(g=>{if(!g.tarih||!((Number(g.tutar)||0)>0))return;const k=g.tarih.slice(0,7);if(!ayMap[k])return;ayMap[k].adet++;(ayMap[k].ek=ayMap[k].ek||[]).push(g);});
  if(!Object.keys(ayMap).length){el.innerHTML='<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">'+t('henuz_odeme_kaydi_yok')+'</div></div>';return;}
  const sirali=Object.entries(ayMap).sort((a,b)=>b[0].localeCompare(a[0]));
  const toplamToplam=sirali.reduce((s,[,v])=>s+v.toplam,0);
  // Net gelir hesapla: her ay kendi tarihinde GEÇERLİ OLAN kira + asistan eğitmen payı ile
  const aktifSiniflar=S.siniflar.filter(s=>s.durum!=='pasif');
  let html='<div><div style="font-size:11px;color:var(--text3);background:var(--surface2);border-radius:8px;padding:8px 10px;margin-bottom:10px;line-height:1.5;">'+t('gg_not_aylik')+'</div>';
  sirali.forEach(([key,v])=>{
    const acik=GELIR_ACIK.has(key);
    const ayRenk=RENK_BAR[(parseInt(key.split('-')[1],10)-1)%RENK_BAR.length];
    const ayNet=v.hesap.net;
    const gruplar=v.gruplar||{};
    html+=`<div class="gelir-row odeme-sinif-grup" style="--grup-renk:${ayRenk};">
      <div class="gelir-row-header" onclick="toggleGelirAy('${key}')">
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">
          <div class="gelir-tarih-satir" style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;">
            <span class="gelir-ay">${ayLabel(key)}</span>
            <span class="gelir-adet">${v.adet} ${t('odeme')}</span>${ayDevamMi(key)?'<span style="font-size:10.5px;color:var(--amber);font-weight:600;">'+t('gg_ay_devam_kisa')+'</span>':''}${v.hesap.gelecek?'<span style="font-size:10.5px;color:var(--cyan);font-weight:600;">● gelecek ay · önceden alınan</span>':''}
          </div>
          <div style="display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;">
            <span style="font-size:16px;font-weight:600;color:var(--text);">${t('brut')}: ${v.toplam.toLocaleString(LC())} ₺</span>
            <span style="font-size:16px;color:${srRenk(ayNet)};${ayNet<0?'font-weight:700;':'font-weight:600;'}">${t('lbl_net')}: ${ayNet.toLocaleString(LC())} ₺</span>
          </div>
        </div>
        <span class="chev-btn" style="--kart-renk:${ayRenk};flex:none;margin-left:8px;${acik?'transform:rotate(90deg)':''}">›</span>
      </div>
      <div class="gelir-detay${acik?' open':''}" id="gelir-detay-${key}">
        ${Object.entries(gruplar).map(([siAd,siToplam])=>{
          const si=S.siniflar.find(s=>s.ad===siAd);
          const siAcik=GELIR_ACIK.has(key+'_'+siAd);
          // O ay o sınıfa ait ödemeler
          const _sd=si?v.hesap.siniflar.find(x=>x.si.id===si.id):null;
          const siOd=_sd?_sd.kalemler.map(kl=>{const po=S.odemeler.find(x=>x.id===kl.odemeId)||{};return{id:kl.odemeId,ogrenciId:kl.ogrenciId,sinifId:si.id,yontem:kl.iade?'↩ İade':po.yontem,tutar:Math.round(kl.tutar)};}):[];
          const _net=_sd?(_sd.sinifGelir-_sd.kira-_sd.pratikPay-(_sd.bolunenPay||0)-_sd.asistanOdeme-_sd.asistan2Odeme):null;
          const sinifId=key+'_'+siAd.replace(/['"]/g,'');
          return '<div class="gelir-detay-item" style="cursor:pointer;user-select:none;" data-sid="'+sinifId+'" onclick="event.stopPropagation();toggleGelirSinif(this.dataset.sid)">'+
            '<div style="display:flex;justify-content:space-between;align-items:center;">'+
              '<div style="min-width:0;flex:1 1 auto;"><div style="display:flex;align-items:baseline;gap:6px;min-width:0;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'+siAd+'</span><span style="font-size:11px;color:var(--text3);flex:none;white-space:nowrap;">'+siOd.filter(x=>x.yontem!=='↩ İade').length+' '+t('odeme')+'</span></div><div style="display:grid;grid-template-columns:116px 116px;column-gap:6px;margin-top:4px;"><span class="tek-satir-sigdir" style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,'+(siToplam<0?srRenk(siToplam):'var(--text)')+' 38%,transparent);background:color-mix(in srgb,'+(siToplam<0?srRenk(siToplam):'var(--text)')+' 12%,transparent);"><span style="color:var(--text3);">Brüt</span><span style="color:'+(siToplam<0?srRenk(siToplam):'var(--text)')+';font-weight:600;">'+siToplam.toLocaleString(LC())+' ₺</span></span><span class="tek-satir-sigdir" style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,'+srRenk(_net===null?0:_net)+' 38%,transparent);background:color-mix(in srgb,'+srRenk(_net===null?0:_net)+' 12%,transparent);"><span style="color:var(--text3);">Net</span><span style="color:'+srRenk(_net===null?0:_net)+';font-weight:600;">'+(_net===null?0:_net).toLocaleString(LC())+' ₺</span></span></div></div>'+
              '<div style="display:flex;align-items:center;gap:6px;flex:none;white-space:nowrap;">'+
                '<span class="chev-btn chev-kucuk" style="transform:rotate('+(siAcik?90:0)+'deg);">›</span>'+
              '</div>'+
            '</div>'+
            (siAcik?
              '<div style="margin-top:6px;border-left:2px solid var(--border2);padding-left:10px;">'+
                siOd.map(od=>{
                  const og=S.ogrenciler.find(o=>o.id===od.ogrenciId);
                  const odEl=document.createElement('div');
                  odEl.className='gelir-od-satir';odEl.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:5px 0;cursor:pointer;';
                  odEl.dataset.ogId=od.ogrenciId;odEl.dataset.siId=od.sinifId;odEl.dataset.odId=od.id;
                  odEl.onclick=function(e){e.stopPropagation();closeModal('m-aylik-gelir');openOdemeModal(this.dataset.ogId,this.dataset.siId,this.dataset.odId);};
                  odEl.innerHTML=
                    '<div>'+
                      '<div style="font-size:13px;font-weight:500;">'+(og?og.ad+' '+(og.soyad||''):'—')+'</div>'+
                      '<div style="font-size:11px;color:var(--text2);">'+(od.yontem||'—')+'</div>'+
                    '</div>'+
                    '<div style="display:flex;align-items:center;gap:6px;">'+
                      '<span style="color:'+((od.tutar||0)<0?srRenk(od.tutar):'var(--text)')+';font-size:13px;font-weight:600;">'+((od.tutar||0).toLocaleString(LC()))+' ₺</span>'+
                      '<span class="chev-btn chev-kucuk chev-duzenle">✎</span>'+
                    '</div>';
                  return odEl.outerHTML;
                }).join('')+
              '</div>'
            :'')+
          '</div>';
        }).join('')}
        ${(v.ozel&&v.ozel.length)?(()=>{
          const basEgitmenler=S.egitmenler.filter(e=>e.basEgitmen);
          const gruplarOzel={};const digerOzel=[];
          v.ozel.forEach(o=>{
            const atananBas=(o.egitmenIds||[]).map(id=>basEgitmenler.find(e=>e.id===id)).find(Boolean);
            if(atananBas){
              if(!gruplarOzel[atananBas.id])gruplarOzel[atananBas.id]={ad:atananBas.ad,items:[]};
              gruplarOzel[atananBas.id].items.push(o);
            }else{digerOzel.push(o);}
          });
          const satirlar=[...Object.entries(gruplarOzel).map(([egId,g])=>({id:egId,baslik:t('nin_ozel_dersleri').replace('{ad}',g.ad),items:g.items}))];
          if(digerOzel.length)satirlar.push({id:'diger',baslik:t('atanmamis_ozel_dersler'),items:digerOzel});
          return satirlar.map(grp=>{
            const grpToplam=grp.items.reduce((s,o)=>s+(o.tutar||0),0);
            const grpAcik=GELIR_ACIK.has(key+'_ozel_'+grp.id);
            const _oh=v.hesap;
            const _kiraPay=(satirlar.length===1)?_oh.ozelStudyoKira:0; // kira bölünmez: tek özel ders grubu varsa düşülür, birden fazlaysa ayrı satırda gösterilir
            const _komPay=grp.items.reduce((s,o)=>{const pk=ozelGelirKalemleri().find(x=>x.id===o.paketId);const k=pk?ozelKalemKomisyon(pk):null;return s+(k?k.pay:0);},0);
            const _ozNet=grpToplam-_kiraPay-_komPay;
            const grpId=key+'_ozel_'+grp.id;
            return '<div class="gelir-detay-item" style="cursor:pointer;user-select:none;color:var(--purple);" data-sid="'+grpId+'" onclick="event.stopPropagation();toggleGelirSinif(this.dataset.sid)">'+
              '<div style="display:flex;justify-content:space-between;align-items:center;">'+
                '<div style="min-width:0;flex:1 1 auto;"><div style="display:flex;align-items:baseline;gap:6px;min-width:0;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">✦ '+grp.baslik+'</span><span style="font-size:11px;color:var(--text3);flex:none;white-space:nowrap;">'+grp.items.length+' '+t('odeme')+'</span></div><div style="display:grid;grid-template-columns:116px 116px;column-gap:6px;margin-top:4px;"><span class="tek-satir-sigdir" style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,'+(grpToplam<0?srRenk(grpToplam):'var(--text)')+' 38%,transparent);background:color-mix(in srgb,'+(grpToplam<0?srRenk(grpToplam):'var(--text)')+' 12%,transparent);"><span style="color:var(--text3);">Brüt</span><span style="color:'+(grpToplam<0?srRenk(grpToplam):'var(--text)')+';font-weight:600;">'+grpToplam.toLocaleString(LC())+' ₺</span></span><span class="tek-satir-sigdir" style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:1px 9px;border-radius:999px;line-height:1.3;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap;border:1px solid color-mix(in srgb,'+srRenk(_ozNet)+' 38%,transparent);background:color-mix(in srgb,'+srRenk(_ozNet)+' 12%,transparent);"><span style="color:var(--text3);">Net</span><span style="color:'+srRenk(_ozNet)+';font-weight:600;">'+_ozNet.toLocaleString(LC())+' ₺</span></span></div></div>'+
                '<div style="display:flex;align-items:center;gap:6px;">'+
                  ''+
                  '<span class="chev-btn chev-kucuk" style="transform:rotate('+(grpAcik?90:0)+'deg);">›</span>'+
                '</div>'+
              '</div>'+
              (grpAcik?
                '<div style="margin-top:6px;border-left:2px solid var(--border2);padding-left:10px;">'+
                  grp.items.map(o=>{
                    const odEl=document.createElement('div');
                    odEl.className='gelir-od-satir';odEl.style.cssText='display:flex;justify-content:space-between;align-items:center;padding:5px 0;cursor:pointer;';
                    odEl.dataset.ogId=o.ogrenciId||'';odEl.dataset.paketId=o.paketId||'';
                    odEl.onclick=function(e){e.stopPropagation();closeModal('m-aylik-gelir');if(this.dataset.ogId)openOzelPaketModal(this.dataset.ogId,this.dataset.paketId);};
                    odEl.innerHTML=
                      '<div><div style="font-size:13px;font-weight:500;">'+o.ad+'</div></div>'+
                      '<div style="display:flex;align-items:center;gap:6px;">'+
                        '<span style="color:'+((o.tutar||0)<0?srRenk(o.tutar):'var(--text)')+';font-size:13px;font-weight:600;">'+((o.tutar||0).toLocaleString(LC()))+' ₺</span>'+
                        '<span class="chev-btn chev-kucuk chev-duzenle">✎</span>'+
                      '</div>';
                    return odEl.outerHTML;
                  }).join('')+
                '</div>'
              :'')+
            '</div>';
          }).join('')+((satirlar.length>1&&v.hesap.ozelStudyoKira>0)?'<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text3);padding:6px 2px 2px;"><span>🎓 Özel ders stüdyo kirası (bölünmez)</span><span style="color:var(--sr-neg);font-weight:600;">−'+v.hesap.ozelStudyoKira.toLocaleString(LC())+' ₺</span></div>':'');
        })():''}
        ${(v.ek||[]).map(g=>`<div class="gelir-detay-item" style="color:var(--green);"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><div style="min-width:0;flex:1 1 auto;"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">➕ ${egEsc(ekGelirAdGoster(g))}</div>${g.aciklama?`<div style="font-size:11px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${egEsc(g.aciklama)}</div>`:''}</div><span style="font-size:13px;font-weight:600;flex:none;white-space:nowrap;color:var(--sr-pos);">${(Number(g.tutar)||0).toLocaleString(LC())} ₺</span></div></div>`).join('')}
      </div>
    </div>`;
  });
  html+='</div>';el.innerHTML=html;
}

// ── ÖĞRENCİ DETAY ─────────────────────────────────────

function openOgDetay(ogId,tab){
  CUR_OG_DETAY=ogId;
  OG_DETAY_TAB=tab||'odemeler';
  const og=S.ogrenciler.find(o=>o.id===ogId);
  document.getElementById('m-og-detay-title').textContent=(L3('Öğrenci Detayı','Student details','Данные ученика'));
  renderOgDetay();
  openModal('m-og-detay');
}

function ogDetayTab(t){OG_DETAY_TAB=t;renderOgDetay();}

function renderOgDetay(){
  const el=document.getElementById('m-og-detay-content');
  const og=S.ogrenciler.find(o=>o.id===CUR_OG_DETAY);
  if(!og){el.innerHTML='';return;}

  const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  const toplamOdeme=S.odemeler.filter(o=>o.ogrenciId===og.id).reduce((s,o)=>s+(o.tutar||0)-((o.iade&&o.iade.tutar)||0),0);

  // Pasife alınma / dondurulma tarihi (öğrenci geçmişinden; pasifte kayıtlı pasifTarih önce gelir)
  const _tarihUzun=ms=>new Date(ms).toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'});
  const _satir=(et,ms)=>ms?`<span class="bil-hap">${et}: ${_tarihUzun(ms)}</span>`:'';
  let _durumSatirlari='';
  if((og.durum||'aktif')==='pasif'){
    let _pm=og.pasifTarih||0;
    if(!_pm)(S.ogrenciGecmisi||[]).forEach(e=>{if(e.ogrenciId===og.id&&e.olay==='pasif'){const x=e.olusturma||(e.tarih?new Date(e.tarih+'T00:00:00').getTime():0);if(x>_pm)_pm=x;}});
    _durumSatirlari+=_satir(L3('Pasife alındı','Made inactive','Переведён в неактивные'),_pm);
  } else if(ogDonukMu(og)){
    const _dsi=new Set(S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(k=>k.ogrenciId===og.id&&k.donduruldu)).map(si=>si.id));
    let _dm=0;(S.ogrenciGecmisi||[]).forEach(e=>{if(e.ogrenciId===og.id&&e.olay==='dondur'&&e.tarih&&(!e.sinifId||_dsi.has(e.sinifId))){const x=new Date(e.tarih+'T00:00:00').getTime();if(x>_dm)_dm=x;}});
    _durumSatirlari+=_satir(L3('Donduruldu','Frozen','Заморожен'),_dm);
  }
  // İşlem düğmeleri: Pasife Al / Aktife Al + sınıf bazlı Dondur / Çöz
  const _pasifMi=(og.durum||'aktif')==='pasif';
  const _acikSin=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  let _eylem=`<button class="btn ${_pasifMi?'btn-green':'btn-amber'} btn-sm tek-satir-sigdir" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="ogDetayDurumDegistir('${og.id}')">${_pasifMi?L3('Aktife Al','Make Active','В активные'):L3('Pasife Al','Make Inactive','В неактивные')}</button>`;
  if(!_pasifMi&&_acikSin.length){
    const _kk=_acikSin.map(si=>(si.kayitlar||[]).find(x=>x.ogrenciId===og.id)).filter(Boolean);
    const _hepsiDonuk=_kk.length>0&&_kk.every(x=>x.donduruldu);
    _eylem+=`<button class="btn ${_hepsiDonuk?'btn-green':'btn-cyan'} btn-sm" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="ogDetayDondur('${og.id}')">${_hepsiDonuk?L3('▶ Çöz','▶ Unfreeze','▶ Разморозить'):L3('🥶 Dondur','🥶 Freeze','🥶 Заморозить')}</button>`;
  }
  let html=`
    <div class="og-ust-kart" style="background:var(--surface2);border-radius:var(--radius-sm);padding:12px;margin-bottom:14px;">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <div class="tek-satir-sigdir" style="flex:0 1 auto;min-width:0;font-size:15px;font-weight:600;line-height:1.3;">${og.ad} ${og.soyad||''}</div>
            <button class="btn btn-ghost btn-sm" title="${t('btn_duzenle_kisa')}" style="flex:none;width:28px;height:28px;min-height:0;padding:0;border-radius:50%;font-size:13px;line-height:1;" onclick="closeModal('m-og-detay');openOgrenciModal('${og.id}')">✏️</button>
          </div>
          <div class="bil-sutun" style="font-size:12px;"><span class="bil-hap">${og.tel||t('telefon_yok')}</span>
          ${og._ct?`<span class="bil-hap">${L3('Kayıt tarihi','Registered','Дата регистрации')}: ${new Date(og._ct).toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'})}</span>`:''}
          ${_durumSatirlari}</div>
        </div>
        <button class="btn btn-ghost btn-sm" style="flex-shrink:0;" onclick="openOgrenciGecmisi('${og.id}')">📜 ${t('gecmis')}</button>
      </div>
      ${og.not?`<div style="font-size:13px;color:var(--amber);background:var(--amberbg);border-radius:6px;padding:8px 10px;border:1px solid #fbbf2430;">📝 ${og.not}</div>`:''}
      <div class="og-eylem-satir" style="display:flex;gap:var(--bosluk,4px);margin-top:8px;">${_eylem}</div>
    </div>
    <div style="display:flex;gap:6px;margin-bottom:4px;">
      <span class="badge badge-green">${siniflar.map(s=>s.ad).join(', ')||t('sinifsiz')}</span>
      <span class="badge badge-cyan">${toplamOdeme.toLocaleString(LC())} ₺ ${t('toplam')}</span>
    </div>
    <div class="detay-tab-row" style="margin-top:14px;">
      <div class="detay-tab${OG_DETAY_TAB==='odemeler'?' active':''}" onclick="ogDetayTab('odemeler')">${t('nav_odemeler')}</div>
      <div class="detay-tab${OG_DETAY_TAB==='siniflar'?' active':''}" onclick="ogDetayTab('siniflar')">${t('nav_siniflar')}</div>
      <div class="detay-tab${OG_DETAY_TAB==='yoklama'?' active':''}" onclick="ogDetayTab('yoklama')">✓ ${t('nav_yoklama')}</div>
      <div class="detay-tab${OG_DETAY_TAB==='qr'?' active':''}" onclick="ogDetayTab('qr')">${t('qr_sifre').replace(/\s*&\s*/,'/')}</div>
    </div>`;

  if(OG_DETAY_TAB==='odemeler'){
    const odemeler=S.odemeler.filter(o=>o.ogrenciId===og.id).sort((a,b)=>b.olusturma-a.olusturma);
    if(!odemeler.length){html+='<div class="empty" style="padding:24px 0;"><div class="empty-text">'+t('henuz_odeme_kaydi_yok')+'</div></div>';}
    else{
      html+=odemeler.slice(0,OG_ODE_LIM).map(od=>{
        const si=S.siniflar.find(s=>s.id===od.sinifId);
        return `<div class="odeme-gecmis-item" style="cursor:pointer;" onclick="closeModal('m-og-detay');openOdemeModal('${og.id}','${od.sinifId}','${od.id}')">
          <div class="bil-ode-ust">
            <span class="bil-tutar">${(od.tutar||0).toLocaleString(LC())} ₺</span>
            <div class="bil-sag">
              ${si?`<span class="badge badge-purple bil-sinif tek-satir-sigdir" style="font-size:10px;">${si.ad}</span>`:''}
              <span class="badge badge-amber">${od.yontem||'—'}</span>
              <span class="chev-btn chev-kucuk chev-duzenle">✎</span>
            </div>
          </div>
          <div class="bil-donemler" style="font-size:12px;"><span class="bil-hap bil-tarih">${formatDate(od.tarih)}</span>${od.aylar&&od.aylar.length?[...new Set(od.aylar.map(a=>ogDonemNoG(a,od.ogrenciId,od.sinifId)))].map(d=>`<span class="bil-hap bil-donem">${d}</span>`).join(''):''}</div>
          ${od.not?`<div style="font-size:11px;color:var(--text3);margin-top:3px;">${od.not}</div>`:''}
        </div>`;
      }).join('');
      if(odemeler.length>OG_ODE_LIM)html+=`<button class="btn btn-sm" style="width:100%;margin-top:4px;" onclick="ogOdeDahaFazla()">${L3('Daha Fazla Göster','Show More','Показать ещё')} (${odemeler.length-OG_ODE_LIM})</button>`;
    }
  } else if(OG_DETAY_TAB==='siniflar'){
    const kayitliSiniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
    const kayitliIds=new Set(kayitliSiniflar.map(s=>s.id));
    const diger=S.siniflar.filter(s=>!kayitliIds.has(s.id)&&s.durum!=='pasif');

    // Kayıtlı sınıflar
    if(kayitliSiniflar.length){
      html+='<div class="og-sb-baslik" style="margin:14px 0 8px;">'+t('kayitli_siniflar')+'</div>';
      html+=kayitliSiniflar.map(si=>{
        const k=(si.kayitlar||[]).find(x=>x.ogrenciId===og.id);
        const h=hesaplaKayit(og.id,si.id);
        const gh=h?h.hak:(k?.hak||0);
        const gb=h?h.bitisTarih:(k?.bitisTarih||'');
        const ogAktif=(og.durum||'aktif')==='aktif';
        const tasiSecenek=buSubeSecenekHtml(diger)+digerSubeSecenekHtml();
        const tasiBlok=!ogAktif
          ?`<div class="ki-uyari" style="margin:8px 0 6px;">⚠ Öğrenci pasif. Sınıf taşımak için önce öğrenciyi aktif edin, sonra taşıyın.</div><button class="btn btn-green" style="width:100%;" onclick="toggleOgrenciDurum('${og.id}')">✓ Öğrenciyi Aktife Al</button>`
          :((diger.length||digerSubeSinifleri().length)?`<div class="field" style="margin:8px 0 6px;"><label>Taşınacak Sınıf</label><select id="ogt-sel-${si.id}" onchange="document.getElementById('ogt-btn-${si.id}').disabled=!this.value"><option value="" selected>Sınıf seçin…</option>${tasiSecenek}</select></div><button class="btn btn-purple" id="ogt-btn-${si.id}" disabled style="width:100%;" onclick="ogDetaySinifTasi('${si.id}')">Bu Sınıfa Taşı →</button>`:'');
        return `<div class="og-sinif-kart" style="padding:10px 12px;background:var(--surface2);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);">
          ${(()=>{let _oz=null;try{_oz=kayitOzet(og.id,si.id);}catch(e){}if(!_oz)return `<div style="min-width:0;"><div style="font-size:14px;font-weight:600;">${si.ad}</div><div style="font-size:12px;color:var(--text3);">${si.gun} · ${si.saat}</div></div>`;
            return `<div class="cs-ust"><div style="min-width:0;flex:1;font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${si.ad}</div>${_oz.sag}</div>`+_oz.alt.replace('<div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;">','<div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;"><span class="bil-hap">'+(si.gun||'')+(si.saat?' · '+si.saat:'')+'</span>');})()}
          ${tasiBlok}
        </div>`;
      }).join('');
    } else {
      html+='<div style="font-size:13px;color:var(--text3);padding:12px 0;">'+t('kayitli_sinif_yok')+'</div>';
    }

    // Eklenebilecek sınıflar
    if(diger.length){
      html+='<div class="og-sb-baslik" style="margin:16px 0 8px;">'+t('baska_sinifa_ekle')+'</div>';
      {const _ogA=(og.durum||'aktif')==='aktif';
      html+=`<div class="og-sinif-kart oge-kart${_ogA?'':' oge-kapali'}" style="padding:10px 12px;background:var(--surface2);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);"><div class="field" style="margin:0 0 6px;" onclick="ogeAc(this)"><select id="oge-sel" class="oge-sel" disabled><option>${ogeOzet()}</option></select></div><button class="btn btn-green" id="oge-btn"${OGE_SEC.length?'':' disabled'} style="width:100%;" onclick="ogDetaySinifEkleSec()">${ogeBtnMetin()}</button></div>`;}
    }

  } else if(OG_DETAY_TAB==='yoklama'){
    if(!siniflar.length){
      html+='<div class="empty" style="padding:24px 0;"><div class="empty-text">'+t('kayitli_sinif_yok')+'</div></div>';
    } else {
      siniflar.forEach(si=>{
        const gunNo=sinifGunNo(si);
        const tarihler=[];
        if(gunNo>=0){
          let d=new Date(bugunTarih()+'T00:00:00');
          while(d.getDay()!==gunNo)d.setDate(d.getDate()-1);
          let guvenlik=0;
          while(tarihler.length<10&&guvenlik<80){
            const ts=otTarihStr(d);
            if(!S.tatiller.some(tt=>tt.tarih===ts)&&!(si.iptalTarihleri||[]).includes(ts)){
              const geldiMi=S.yoklamalar.some(y=>y.sinifId===si.id&&y.ogrenciId===og.id&&y.tarih===ts);
              tarihler.push({tarih:ts,geldi:geldiMi});
            }
            d.setDate(d.getDate()-7);
            guvenlik++;
          }
        }
        const gelenSayisi=tarihler.filter(x=>x.geldi).length;
        html+=`<div class="og-cerceve" style="margin-bottom:8px;padding:10px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <div style="font-size:13px;font-weight:600;">${si.ad}</div>
            <span style="font-size:11px;color:var(--text3);">${gelenSayisi}/${tarihler.length} ${t('katildi_kucuk')}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${tarihler.slice().reverse().map(x=>{
              const gd=new Date(x.tarih+'T00:00:00');
              return `<div style="text-align:center;min-width:38px;">
                <div style="width:32px;height:32px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;background:${x.geldi?'#34d399':'#ff6b6b'};color:#0d0d14;">${x.geldi?'✓':'✕'}</div>
                <div style="font-size:9px;color:var(--text3);margin-top:2px;">${gd.getDate()}.${gd.getMonth()+1}</div>
              </div>`;
            }).join('')}
          </div>
        </div>`;
      });
    }
  } else if(OG_DETAY_TAB==='qr'){
    const qrUrl=location.href.split('?')[0]+'?ogQR='+og.id;
    html+=`<div style="text-align:center;padding:16px 0 10px;">
      <div style="font-size:13px;color:var(--text2);margin-bottom:14px;line-height:1.5;">
        ${t('qr_kod_ozel_1')} <strong style="color:var(--text);">${og.ad}</strong>${t('qr_kod_ozel_2')}<br>
        ${t('qr_kod_ozel_3')}
      </div>
      <div id="og-qr-wrap" style="background:#fff;border-radius:12px;padding:12px;display:inline-block;margin-bottom:14px;"></div>
      <div class="og-cerceve" style="font-size:11px;color:var(--text3);word-break:break-all;background:var(--surface2);border-radius:8px;padding:8px 10px;">${qrUrl}</div>
    </div>
    <div style="height:1px;background:var(--border);margin:16px 0;"></div>
    <div style="margin-bottom:6px;">
      <div style="font-size:13px;font-weight:600;margin-bottom:4px;">${t('portal_sifresi')}</div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:12px;line-height:1.5;">${t('sifre_sifirla_aciklama')}</div>
      <button class="btn" style="width:100%;padding:12px;background:var(--amberbg);color:var(--amber);border:1px solid #fbbf2440;" onclick="adminSifreSifirla('${og.id}','${og.ad} ${og.soyad||''}')">🔑 ${t('sifreyi_sifirla')}</button>
    </div>`;
  }
  el.innerHTML=html;
  try{odemeSatirSigdir();}catch(e){}

  // QR sekmesi açıksa canvas oluştur
  if(OG_DETAY_TAB==='qr'){
    const wrap=document.getElementById('og-qr-wrap');
    if(wrap&&typeof QRCode!=='undefined'){
      try{
        new QRCode(wrap,{
          text:location.href.split('?')[0]+'?ogQR='+og.id,
          width:200,height:200,
          colorDark:'#000000',colorLight:'#ffffff',
          correctLevel:QRCode.CorrectLevel.M
        });
      }catch(e){wrap.innerHTML='<span style="font-size:12px;color:red;">'+t('qr_olusturulamadi')+'</span>';}
    }
  }
}


async function tatilSil(id){
  setSyncing(true);
  try{
    const _y=yedekAl([['tatiller',id]]);
    await db.collection('tatiller').doc(id).delete();
    S.tatiller=S.tatiller.filter(t=>t.id!==id);
    renderTatilListe();renderAll();
    if(_y.length)geriAlBildirimi('Tatil günü silindi',()=>yedegiGeriYukle(_y,()=>renderTatilListe()));
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function renderAll(){
  // Ödeme onarımı tek seferlik: onarılacak ödeme kalmadıysa menüde gösterme
  {const ob=document.getElementById('odeme-onarim-btn');if(ob)try{ob.style.display=odemeOnarimAdaylari().length?'':'none';}catch(e){}}
  // Öğrenci birleştirme tek seferlik eski veri taşıması: taşınacak eski kayıt kalmadıysa menüde gösterme
  {const bi=document.getElementById('acc-birlestir-item');if(bi)bi.style.display=(S.ozelOgrenciler||[]).some(o=>!o.migrasyonTamamlandi)?'':'none';}
  if(!PORTAL_OG_ID)otOtoDusKontrol();
  renderAnasayfa();renderOgrenciler();renderSiniflar();
  if(PAGE==='sinif-detay')renderSinifDetay(CUR_SINIF);
  renderOzel();renderOdemeler();renderYoklama();renderTakvim();renderVideolar();
  if(PAGE==='tel-eksik')renderTelEksik();
  if(PAGE==='ozel'&&OZEL_SEKME==='takvim')renderOzelTakvim();
  egBildirimGuncelle();

  // Portal açıksa güncelle
  if(PORTAL_OG_ID&&document.getElementById('portal-screen').style.display!=='none'){
    renderPortalIcerik();
  }
}
// ── LOGIN SİSTEMİ ──────────────────────────────────────

function sifreGozToggle(id,btn){const i=document.getElementById(id);if(!i)return;const gizli=i.type==='password';i.type=gizli?'text':'password';if(btn)btn.textContent=gizli?'🙈':'👁';}
function toggleSifreGoster(){
  const inp=document.getElementById('login-sifre');
  const btn=document.getElementById('sifre-goz');
  if(inp.type==='password'){inp.type='text';btn.textContent='🙈';}
  else{inp.type='password';btn.textContent='👁';}
}

function loginKontrol(){
  // Kimliksiz (eski) oturumlar geçersiz: e-postayla giriş zorunlu
  if(!AUTH.refresh){try{localStorage.removeItem('giris_kalici');sessionStorage.removeItem('giris_yapildi');}catch(e){}return false;}
  // Beni hatırla — localStorage'da kalıcı oturum
  if(localStorage.getItem('giris_kalici')==='1'){
    document.getElementById('login-screen').style.display='none';
    return true;
  }
  // Normal oturum — sekme kapatılınca sona erer
  if(sessionStorage.getItem('giris_yapildi')==='1'){
    document.getElementById('login-screen').style.display='none';
    return true;
  }
  return false;
}

// ── Güvenlik: art arda hatalı girişte geçici kilit (5 hatadan sonra 1 dk, sonra katlanarak, en çok 15 dk) ──
function girisKilitSaniye(anahtar){
  try{const k=JSON.parse(localStorage.getItem(anahtar)||'{}');if(k.until&&Date.now()<k.until)return Math.ceil((k.until-Date.now())/1000);}catch(e){}
  return 0;
}
function girisHataKaydet(anahtar){
  try{
    const k=JSON.parse(localStorage.getItem(anahtar)||'{}');
    k.n=(k.n||0)+1;
    if(k.n>=5)k.until=Date.now()+Math.min(15*60,60*Math.pow(2,k.n-5))*1000;
    localStorage.setItem(anahtar,JSON.stringify(k));
  }catch(e){}
}
function girisHataSifirla(anahtar){try{localStorage.removeItem(anahtar);}catch(e){}}
(function(){try{const t=localStorage.getItem('portal_tel');document.addEventListener('DOMContentLoaded',()=>{const i=document.getElementById('login-tel');if(i&&t)i.value=t;});}catch(x){}})();
(function(){try{const e=localStorage.getItem('giris_email');document.addEventListener('DOMContentLoaded',()=>{const i=document.getElementById('login-email');if(i&&e)i.value=e;});}catch(x){}})();
function girisKilitMesaj(sn){return 'Çok fazla hatalı deneme. '+(sn>60?Math.ceil(sn/60)+' dakika':sn+' saniye')+' sonra tekrar deneyin.';}

async function loginDene(){
  const girilen=document.getElementById('login-sifre').value.trim();
  const hatirla=document.getElementById('beni-hatirla').checked;
  const errEl=document.getElementById('login-error');
  const btn=document.querySelector('#login-screen .btn-accent');
  if(!girilen)return;
  const kilit=girisKilitSaniye('giris_kilit_admin');
  if(kilit>0){errEl.textContent=girisKilitMesaj(kilit);errEl.style.display='block';setTimeout(()=>{errEl.style.display='none';errEl.textContent=t('hatali_sifre');},4000);return;}
  btn.disabled=true;
  btn.textContent=t('kontrol_ediliyor');

  if(!window._firebaseReady||!window.db){
    await new Promise(r=>setTimeout(r,2000));
  }

  // Giriş yalnızca Firebase hesabıyla (e-posta + şifre)
  const eposta=(document.getElementById('login-email').value||'').trim();
  if(!eposta){
    errEl.textContent='E-posta adresini yaz.';errEl.style.display='block';
    setTimeout(()=>{errEl.style.display='none';errEl.textContent=t('hatali_sifre');},3000);
    btn.disabled=false;btn.textContent=t('giris_yap');document.getElementById('login-email').focus();return;
  }
  let fbBasarili=false;
  {
    try{
      const d=await authGiris(eposta,girilen);
      authSakla(d.refreshToken,hatirla);
      try{localStorage.setItem('giris_email',eposta);}catch(e){}
      fbBasarili=true;
    }catch(e){
      girisHataKaydet('giris_kilit_admin');
      errEl.textContent=(e.kod==='OPERATION_NOT_ALLOWED'||e.kod==='CONFIGURATION_NOT_FOUND')?'E-posta girişi Firebase\'de etkin değil.':'E-posta veya şifre hatalı.';
      errEl.style.display='block';
      document.getElementById('login-sifre').value='';
      setTimeout(()=>{errEl.style.display='none';errEl.textContent=t('hatali_sifre');},4000);
      btn.disabled=false;btn.textContent=t('giris_yap');
      return;
    }
  }
  if(fbBasarili){
    girisHataSifirla('giris_kilit_admin');
    try{sessionStorage.removeItem('auth_yonlendirme');}catch(e){}
    if(hatirla) localStorage.setItem('giris_kalici','1');
    else sessionStorage.setItem('giris_yapildi','1');
    document.getElementById('login-screen').style.display='none';
    waSablonYukle();
    startListeners();
    urlYoklamaKontrol();
    eskiSifreBelgesiniSil();
  }
}
// Eski (düz metin) yönetici şifresi belgesi artık kullanılmıyor — bir kez silinir
function eskiSifreBelgesiniSil(){
  try{
    if(localStorage.getItem('eski_sifre_silindi')==='1')return;
    db.collection('ayarlar').doc('sifre').delete().then(()=>{localStorage.setItem('eski_sifre_silindi','1');}).catch(()=>{});
  }catch(e){}
}

async function sifremiUnuttum(){
  const errEl=document.getElementById('login-error');
  const goster=(msg,iyi)=>{errEl.textContent=msg;errEl.style.color=iyi?'var(--green)':'';errEl.style.display='block';setTimeout(()=>{errEl.style.display='none';errEl.style.color='';errEl.textContent=t('hatali_sifre');},6000);};
  const email=(document.getElementById('login-email').value||'').trim();
  if(!email||email.indexOf('@')<1){goster('Önce yukarıdaki E-posta alanına e-posta adresini yaz, sonra tekrar dokun.',false);return;}
  try{
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key='+FS_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestType:'PASSWORD_RESET',email})});
    const d=await r.json();
    if(!r.ok){
      const k=(d.error&&d.error.message)||'';
      if(k.indexOf('EMAIL_NOT_FOUND')===0){goster('Bu e-posta ile kayıtlı bir hesap bulunamadı.',false);return;}
      if(k.indexOf('TOO_MANY_ATTEMPTS')===0){goster('Çok fazla deneme yapıldı, biraz bekleyip tekrar dene.',false);return;}
      throw new Error(k||'Gönderilemedi');
    }
    goster('Şifre sıfırlama bağlantısı e-postana gönderildi. Spam klasörüne de bak.',true);
  }catch(e){goster('Gönderilemedi: '+e.message,false);}
}
function cikisYap(){
  confirm_('Çıkış Yap','Oturumu kapatmak istiyor musunuz?',()=>{
    sessionStorage.removeItem('giris_yapildi');
    localStorage.removeItem('giris_kalici');
    authTemizle();
    location.reload();
  });
}

// ── Kullanıcı yönetimi (Firebase Authentication + yoneticiler koleksiyonu) ──
// Yeni kullanıcı: Firebase'de hesap açılır, uid'si 'yoneticiler' koleksiyonuna yazılır.
// (Kurallar kilitlendiğinde yalnızca bu koleksiyondakiler veriye erişebilir.)
// ── YETKİ (görünürlük) SİSTEMİ ──────────────────────────
// Sahip (aşağıdaki e-posta) her şeyi görür ve kullanıcıları/yetkileri yönetir.
// Diğer kullanıcılarda 'yoneticiler/{uid}.gizli' listesindeki menüler gizlenir.
// Kayıt yoksa hassas bölümler (YETKI_VARSAYILAN_GIZLI) gizli gelir.
// NOT: Bu, arayüz düzeyinde gizlemedir; veritabanı kuralları tüm yöneticilere açıktır.
const YETKI_SAHIP='fatihsametcakir@gmail.com';
const YETKI_LISTE=[
  {k:'takvim',ad:'📅 Takvim'},{k:'yoklama',ad:'✓ Yoklama'},{k:'videolar',ad:'🎬 Ders Videoları'},
  {k:'devamsiz',ad:'🚩 Devamsız Öğrenciler'},{k:'wasablon',ad:'💬 WhatsApp Şablonları'},{k:'yarisma',ad:'🏆 Yarışma'},
  {k:'tema',ad:'🎨 Tema'},{k:'guvenlik',ad:'🔒 Güvenlik'},{k:'yedek',ad:'💾 Yedekleme'},{k:'excel',ad:'📊 Excel\'e Aktar'},
  {k:'pwa',ad:'📱 Uygulamayı Yükle'},{k:'birlestir',ad:'🔗 Öğrenci Birleştirme'},{k:'veri',ad:'🗑 Veri Yönetimi'},
  {k:'gelirgider',ad:'💰 Raporlar (sekme, ana sayfadaki gelir, pasif öğrenci listesi)'},
];
const YETKI_VARSAYILAN_GIZLI=['guvenlik','yedek','veri','birlestir'];
let YETKI_GIZLI=new Set();let YETKI_SAHIP_MI=false;let YETKI_EPOSTA='';
// ── YAZMA yetkisi: hangi kategorilerde kayıt ekleyip değiştirebilir? ──
// 'yoneticiler/{uid}.yazma' = izin verilen kategoriler listesi. Alan yoksa kısıtsız (mevcut kullanıcılar etkilenmez).
// Boş liste = salt okunur. Sahip her zaman yazabilir. Tüm yazmalar db katmanından geçtiği için tek noktada denetlenir.
const YAZMA_KATEGORILER=[
  {k:'ogrenci',ad:'👤 Öğrenci ekle/düzenle/sil, sınıfa kaydet, dondur, hak ekle, portal şifre sıfırla'},
  {k:'sinif',ad:'🎵 Sınıf oluştur/düzenle/birleştir/kapat/sil, tatiller, ders iptali'},
  {k:'odeme',ad:'💳 Ödeme gir/düzenle/sil, iade'},
  {k:'yoklama',ad:'✓ Yoklama al/düzenle'},
  {k:'ozel',ad:'⭐ Özel ders paketleri ve seansları'},
  {k:'video',ad:'🎬 Ders videoları'},
  {k:'ayar',ad:'⚙ Ayarlar: eğitmenler, kira/gider, WhatsApp şablonları, ödeme bilgileri'},
];
const YAZMA_HARITA={ogrenciler:'ogrenci',ogrenci_hesaplar:'ogrenci',egitmen_hesaplar:'ayar',portal_oturum:'ogrenci',portal_kilit:'ogrenci',
  ogrenciGecmisi:'*',sinifGecmisi:'*',siniflar:'sinif',tatiller:'sinif',odemeler:'odeme',yoklamalar:'yoklama',
  ozelPaketler:'ozel',ozelSeanslar:'ozel',ozelOgrenciler:'ozel',videoSiniflar:'video',
  egitmenler:'ayar',ayarlar:'ayar',gider_ayarlari:'ayar',ogrenci_notlar:'serbest',kayit_linkleri:'ogrenci',kayit_basvurulari:'ogrenci',onay_talepleri:'serbest',hata_log:'serbest'};
// Modal → gereken yazma kategorisi (yetkisiz kullanıcı formu hiç açamaz)
const YAZMA_MODAL={'m-ogrenci':'ogrenci','m-og-ekle-sec':'ogrenci','m-sinif-ogrenci':'ogrenci','m-sinif':'sinif','m-ders-iptal':'sinif',
  'm-odeme':'odeme','m-pasif-iade':'odeme','m-ozel-ekle':'ozel','m-ozel-paket':'ozel','m-ozel-odeme':'ozel','m-ozel-saat':'ozel','m-ders-planla':'ozel',
  'm-video-sinif':'video','m-wa-sablon':'ayar','m-grup-kira':'ayar','m-ek-gider':'ayar','m-pratik-kira':'ayar','m-ozel-kira':'ayar','m-pratik-iptal':'ayar','m-tatil':'sinif','m-yoklama-ogrenci':'yoklama','m-veri-sil':'sahip','m-onarim':'sahip'};
let YETKI_YAZMA=null;let YETKI_HAZIR=false;
const YAZMA_RED_MESAJ='Bu işlem için yetkiniz yok (salt okunur hesap). Yetki için hesap sahibine başvurun.';
function yazmaIzni(col,islem,data){
  if(!YETKI_HAZIR||YETKI_SAHIP_MI||YETKI_YAZMA===null)return true;
  if(col==='yoneticiler')return false;
  const k=YAZMA_HARITA[col];
  if(k==='serbest')return true;
  if(k==='*')return YETKI_YAZMA.size>0;       // günlük kayıtları: herhangi bir yazma yetkisi olan kullanıcı
  if(!k)return false;                          // bilinmeyen koleksiyon: kapalı
  if(YETKI_YAZMA.has(k))return true;
  // Öğrenci kayıt/yoklama/ödeme/özel ders işlemleri sınıfın yalnızca "kayitlar/iptalTarihleri" alanını günceller
  if(col==='siniflar'&&islem==='update'&&data){
    const keys=Object.keys(data).filter(x=>x!=='id');
    if(keys.every(x=>x==='kayitlar'||x==='iptalTarihleri'||x==='telafiler')&&['ogrenci','yoklama','odeme','ozel'].some(c=>YETKI_YAZMA.has(c)))return true;
  }
  return false;
}
function yazmaReddi(col,islem,data){
  if(yazmaIzni(col,islem,data))return null;
  return Promise.reject(new Error(YAZMA_RED_MESAJ));
}
function yazabilir(kategori){
  if(!YETKI_HAZIR||YETKI_SAHIP_MI||YETKI_YAZMA===null)return true;
  if(kategori==='sahip')return false;
  return YETKI_YAZMA.has(kategori);
}
function yetkiJwtUid(tk){try{const p=JSON.parse(atob(tk.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return String(p.user_id||p.sub||'');}catch(e){return '';}}
function yetkiJwtEposta(tk){try{const p=JSON.parse(atob(tk.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return String(p.email||'').toLowerCase();}catch(e){return '';}}

// ── Yetkisi olmayan düğmeleri PASİF göster (gizleme/engelleme tek noktada) ──
// onclick içindeki işlev adına göre düğmenin yazma kategorisi bulunur; kullanıcıda yoksa düğme soluk görünür ve tıklanınca uyarı verir.
const YETKI_ISLEM_HARITA={
  ogrenci:['kayitBasvuruEkle','kayitBasvuruReddet','kayitBasvuruSil','kayitLinkOlustur','kayitLinkSil','openOgrenciModal','saveOgrenci','ogrenciPasifeAlTamam','kayitOgrenciPasife','toggleOgrenciDurum','toggleDondur','hakEkle','hakDuzeltOnay','ogDetaySinifTasi','saveSinifOgrenci','openSinifOgrenci','silKayit','tasiKayit','ogDetaySinifEkle','ogDetaySinifSil','oeYeniOgrenci','portalSifreDegistirModal','portalSifreKaydet','portalNotGonder','dersKaydiSil','oeOgrenciSec'],
  sinif:['openSinifModal','saveSinif','sinifBirlestir','openBirlestirModal','sinifDurumToggle','tatilEkle','tatilSil','dersIptalKaydet','dersIptalKaldir','sinifLegacyKiraTemizle','dersIptalAc'],
  odeme:['openOdemeModal','saveOdeme','silOdeme','odemeOnarimUygula'],
  yoklama:['yoklamaAlKaydet','yoklamaOgrenciden'],
  ozel:['ozelEkleBaslat','openOzelPaketModal','saveOzelPaket','silOzelPaket','saveDersPlan','otSeansSil','otSeansDuzenle','ooKaydet','ooDuzenle','ooSil','ozelSaatDenetimi','openOzelOdemeModal','openOzelSaatModal','osUygula'],
  video:['openVideoSinifModal','saveVideoSinif','silVideoSinif'],
  ayar:['kayitMetinKaydet','gaPratikKiraEkle','gaPratikKiraKaydet','gaPratikKiraSil','gaPratikKiraDuzenle','gaPratikIptalEkle','gaPratikIptalKaydetForm','gaPratikIptalSil','gaOzelKiraEkle','gaOzelKiraKaydet','gaOzelKiraSil','gaOzelKiraDuzenle','gaGrupKiraEkle','gaGrupKiraKaydet','gaGrupKiraSil','gaGrupKiraDuzenle','egitmenEkleModal','egitmenKaydet','egitmenDuzenle','egitmenSil','egitmenSifreSifirla','waSablonKaydet','odemeBilgiKaydet'],
  sahip:['benimAdimiKaydet','kullaniciAdDuzenle','kullaniciAdKaydet','tumVerileriSifirla','tumLegacyKiralariTemizle','tumLegacyKiralariTemizle','kullaniciEkle','kullaniciEkleAc','kullaniciKaldir','kullaniciSifreSifirla','yetkiKaydet','veriSilOnayla','silKategori','veriSilAc','veriSilSec','odemeOnarimAc','githubTokenSifirla','geriYukle']
};
const YETKI_ISLEM_RE=Object.entries(YETKI_ISLEM_HARITA).map(([k,l])=>[new RegExp('(^|[^A-Za-z0-9_])('+l.join('|')+')\\s*\\('),k]);
const FAB_KATEGORI=()=>({ogrenciler:'ogrenci',siniflar:'sinif','sinif-detay':'ogrenci',ozel:'ozel',odemeler:'odeme',yoklama:'yoklama',videolar:'video'})[PAGE]||'ogrenci';
function yetkiPasifTara(kok){
  const kapali=!YETKI_HAZIR||YETKI_SAHIP_MI||YETKI_YAZMA===null;
  const liste=kok?[...(kok.matches&&kok.matches('[onclick]')?[kok]:[]),...kok.querySelectorAll('[onclick]')]:document.querySelectorAll('[onclick],.yetki-pasif');
  liste.forEach(el=>{
    let kat=null;
    if(!kapali){
      if(el.id==='mainFab')kat=FAB_KATEGORI();
      else{const oc=el.getAttribute('onclick')||'';if(oc)for(const [re,k] of YETKI_ISLEM_RE){if(re.test(oc)){kat=k;break;}}}
    }
    const pasif=!!kat&&!yazabilir(kat);
    if(pasif!==el.classList.contains('yetki-pasif')){
      el.classList.toggle('yetki-pasif',pasif);
      if(pasif){el.setAttribute('aria-disabled','true');el.dataset.yetkiTitle=el.title||'';el.title='Yetkiniz yok';}
      else{el.removeAttribute('aria-disabled');el.title=el.dataset.yetkiTitle||'';if(!el.title)el.removeAttribute('title');}
    }
  });
}
document.addEventListener('click',function(e){
  const p=e.target.closest&&e.target.closest('.yetki-pasif');
  if(!p)return;
  e.preventDefault();e.stopImmediatePropagation();
  try{showToast(YAZMA_RED_MESAJ,'error');}catch(x){}
},true);
// Yeniden çizimde eklenen düğmeler, ekrana boyanmadan ÖNCE (mikro görev) pasifleştirilir → titreme olmaz
(function(){
  new MutationObserver(ms=>{
    if(!YETKI_HAZIR||YETKI_SAHIP_MI||YETKI_YAZMA===null)return;
    try{for(const m of ms)m.addedNodes.forEach(n=>{if(n.nodeType===1)yetkiPasifTara(n);});}catch(e){}
  }).observe(document.body,{childList:true,subtree:true});
})();
function yetkiUygula(){
  const gizli=YETKI_GIZLI;
  const map={takvim:'#drawerBtnTakvim',yoklama:'#drawerBtnYoklama',videolar:'#drawerBtnVideolar',devamsiz:'#yk-tab-devamsiz',wasablon:'#drawerBtnWaSablon',yarisma:'#drawerBtnYarisma'};
  Object.entries(map).forEach(([k,sel])=>{const e=document.querySelector(sel);if(e)e.classList.toggle('yetki-gizli',gizli.has(k));});
  {const yl=document.getElementById('drawerBtnYoklamaLog');if(yl)yl.classList.toggle('yetki-gizli',gizli.has('yoklama'));}
  const acc={tema:'acc-tema',guvenlik:'acc-guvenlik',yedek:'acc-yedek',excel:'acc-excel',pwa:'acc-pwa',birlestir:'acc-birlestir',veri:'acc-veri'};
  Object.entries(acc).forEach(([k,id])=>{const h=document.querySelector(`.acc-head[onclick*="'${id}'"]`);const e=h&&h.closest('.acc-item');if(e)e.classList.toggle('yetki-gizli',gizli.has(k));});
  {const te=document.getElementById('acc-tehlike-item');if(te)te.classList.toggle('yetki-gizli',gizli.has('veri'));} // Tehlikeli işlemler, Veri Yönetimi ile aynı yetkiye bağlı
  const gg=gizli.has('gelirgider');
  {const ye=document.getElementById('acc-yonetim-item');if(ye)ye.classList.toggle('yetki-gizli',gg);}
  document.querySelectorAll('.nav-item.c-gg').forEach(e=>e.classList.toggle('yetki-gizli',gg));
  const hs=document.getElementById('st-odeme');const hk=hs&&hs.closest('.stat-card');if(hk)hk.classList.toggle('yetki-gizli',gg);
  // Salt okunur hesap: ekle düğmesi gizlenir, menüde rozet gösterilir
  const salt=!YETKI_SAHIP_MI&&YETKI_YAZMA!==null&&YETKI_YAZMA.size===0;
  yetkiPasifTara();
  const dl=document.querySelector('.drawer-logo');
  if(dl){let r=document.getElementById('yetki-rozet');
    if(!r){r=document.createElement('div');r.id='yetki-rozet';r.style.cssText='font-size:10px;font-weight:600;margin-top:4px;letter-spacing:.04em;';dl.appendChild(r);}
    r.textContent=salt?'👁 Salt okunur hesap':(!YETKI_SAHIP_MI&&YETKI_YAZMA!==null?'✎ Kısıtlı yazma yetkisi':'');
    r.style.color=salt?'var(--amber)':'var(--text3)';}
  // Gizli bir sayfadaysa ana sayfaya dön
  if(gg&&['gelirgider','aylik-gelir','gider-rapor','sinif-detaylari','gelir-trend','egitmen-panel','egitmenler','odeme-bilgi-ayar','tutma-orani','pasif-ogr','tel-eksik'].includes(PAGE)){goTo('anasayfa',document.querySelector('.nav-item'));}
}
async function yetkiYukle(){
  try{
    const tk=await authToken();if(!tk)return;
    const email=yetkiJwtEposta(tk);YETKI_EPOSTA=email;
    YETKI_SAHIP_MI=(email===YETKI_SAHIP);
    let gizli=[],yazma=null;
    if(YETKI_SAHIP_MI){
      try{const sp=await db.collection('ayarlar').doc('sahipProfil').get();if(sp.exists&&sp.data().ad)localStorage.setItem('kullanici_ad',sp.data().ad);}catch(e){}
    }
    if(!YETKI_SAHIP_MI){
      // Kendi yetki belgesini doğrudan oku (veritabanı kuralları yalnızca sahibin tüm listeyi okumasına izin verir)
      const ds=await db.collection('yoneticiler').doc(yetkiJwtUid(tk)).get();
      const k=ds.exists?ds.data():null;
      gizli=(k&&Array.isArray(k.gizli))?k.gizli:YETKI_VARSAYILAN_GIZLI;
      yazma=(k&&Array.isArray(k.yazma))?k.yazma:null; // alan yok: kısıtsız
      try{if(k&&k.ad)localStorage.setItem('kullanici_ad',k.ad);}catch(e){}
    }
    topbarKullaniciAdi();
    YETKI_GIZLI=new Set(gizli);
    YETKI_YAZMA=yazma===null?null:new Set(yazma);YETKI_HAZIR=true;
    try{localStorage.setItem('yetki_gizli',JSON.stringify(gizli));localStorage.setItem('yetki_yazma',JSON.stringify(yazma));localStorage.setItem('yetki_sahip',YETKI_SAHIP_MI?'1':'0');}catch(e){}
    yetkiUygula();
  }catch(e){console.warn('Yetki yüklenemedi:',e);}
}
// Açılışta son bilinen yetkiyi hemen uygula (sunucu yanıtı gelene kadar gizli öğeler görünmesin)
try{
  const c=JSON.parse(localStorage.getItem('yetki_gizli')||'null');
  if(Array.isArray(c)){
    YETKI_GIZLI=new Set(c);
    const y=JSON.parse(localStorage.getItem('yetki_yazma')||'null');
    YETKI_YAZMA=Array.isArray(y)?new Set(y):null;YETKI_SAHIP_MI=localStorage.getItem('yetki_sahip')==='1';YETKI_HAZIR=true;
  }
}catch(e){}
document.addEventListener('DOMContentLoaded',()=>{yetkiUygula();topbarKullaniciAdi();});
function yetkiPanelAc(id){
  const kutu=document.getElementById('yetki-panel-'+id);if(!kutu)return;
  if(kutu.dataset.acik==='1'){kutu.dataset.acik='0';kutu.innerHTML='';return;}
  const k=(window._kullaniciListesi||[]).find(x=>x.id===id);if(!k)return;
  const gizli=new Set(Array.isArray(k.gizli)?k.gizli:YETKI_VARSAYILAN_GIZLI);
  const yazma=Array.isArray(k.yazma)?new Set(k.yazma):new Set(YAZMA_KATEGORILER.map(y=>y.k)); // alan yoksa kısıtsız
  const kutuHtml=(attr,k2,ad,isaretli)=>`<label style="display:flex;align-items:flex-start;gap:8px;padding:5px 2px;font-size:13px;cursor:pointer;"><input type="checkbox" ${attr}="${k2}" ${isaretli?'checked':''} style="width:16px;height:16px;flex-shrink:0;margin-top:1px;accent-color:var(--purple);"/> <span>${ad}</span></label>`;
  kutu.dataset.acik='1';
  kutu.innerHTML=`<div style="font-size:11px;font-weight:700;color:var(--text2);margin:10px 0 4px;text-transform:uppercase;letter-spacing:.06em;">Görebileceği menüler</div>`+
    YETKI_LISTE.map(y=>kutuHtml('data-yk',y.k,y.ad,!gizli.has(y.k))).join('')+
    `<div style="font-size:11px;font-weight:700;color:var(--text2);margin:14px 0 2px;text-transform:uppercase;letter-spacing:.06em;">Kayıt ekleyip değiştirebileceği alanlar</div>
     <div style="font-size:11px;color:var(--text3);margin-bottom:4px;">Hiçbiri işaretli değilse hesap salt okunur olur (her şeyi görür, değiştiremez).</div>`+
    YAZMA_KATEGORILER.map(y=>kutuHtml('data-yz',y.k,y.ad,yazma.has(y.k))).join('')+
    `<div style="display:flex;gap:6px;margin-top:8px;"><button class="btn btn-ghost btn-sm" style="flex:1;" onclick="document.querySelectorAll('#yetki-panel-${id} input[data-yz]').forEach(c=>c.checked=false)">Salt okunur yap</button>
     <button class="btn btn-purple btn-sm" style="flex:1;" onclick="yetkiKaydet('${id}')">Yetkileri kaydet</button></div>`;
}
async function yetkiKaydet(id){
  const kutu=document.getElementById('yetki-panel-'+id);if(!kutu)return;
  const gizli=[...kutu.querySelectorAll('input[data-yk]')].filter(c=>!c.checked).map(c=>c.dataset.yk);
  const yazma=[...kutu.querySelectorAll('input[data-yz]')].filter(c=>c.checked).map(c=>c.dataset.yz);
  setSyncing(true);
  try{
    await db.collection('yoneticiler').doc(id).update({gizli,yazma});
    const k=(window._kullaniciListesi||[]).find(x=>x.id===id);if(k){k.gizli=gizli;k.yazma=yazma;}
    toastGoster('✓ Yetkiler kaydedildi');
    kutu.dataset.acik='0';kutu.innerHTML='';
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
// ── Üst çubukta giriş yapan kullanıcının adı ──
function topbarKullaniciAdi(){
  const e=document.getElementById('topbarSub');if(!e)return;
  let ad='';try{ad=localStorage.getItem('kullanici_ad')||'';}catch(x){}
  if(!ad){let em=YETKI_EPOSTA||(AUTH&&AUTH.email)||'';try{if(!em)em=localStorage.getItem('giris_email')||'';}catch(x){}ad=(em||'').toLowerCase()==='fatihsametcakir@gmail.com'?'Fatih Samet Çakır':(em||'').split('@')[0];}
  e.textContent=ad;e.style.display=ad?'block':'none';
}
function benimAdimiDoldur(){
  const i=document.getElementById('ben-ad'),b=document.getElementById('ben-ad-btn'),n=document.getElementById('ben-ad-not');if(!i)return;
  let ad='';try{ad=localStorage.getItem('kullanici_ad')||'';}catch(x){}
  i.value=ad;
  const sahip=!!YETKI_SAHIP_MI;
  i.disabled=!sahip;if(b)b.style.display=sahip?'':'none';
  if(n)n.textContent=sahip?'':'Adını hesap sahibi Kullanıcılar listesinden güncelleyebilir.';
}
async function benimAdimiKaydet(){
  const ad=(document.getElementById('ben-ad').value||'').trim();
  if(!ad){alert('Ad boş olamaz.');return;}
  setSyncing(true);
  try{
    await db.collection('ayarlar').doc('sahipProfil').set({ad});
    try{localStorage.setItem('kullanici_ad',ad);}catch(x){}
    topbarKullaniciAdi();toastGoster('✓ Adın güncellendi');
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function kullaniciAdDuzenle(id){
  const kutu=document.getElementById('ad-duzen-'+id);if(!kutu)return;
  if(kutu.dataset.acik==='1'){kutu.dataset.acik='0';kutu.innerHTML='';return;}
  const k=(window._kullaniciListesi||[]).find(x=>x.id===id);if(!k)return;
  kutu.dataset.acik='1';
  kutu.innerHTML=`<div style="display:flex;gap:6px;margin-top:8px;"><input id="ad-in-${id}" type="text" maxlength="40" value="${waHtmlEsc(k.ad||'')}" placeholder="Kullanıcı adı" style="flex:1;min-width:0;" onkeydown="if(event.key==='Enter')kullaniciAdKaydet('${id}')"/><button class="btn btn-purple btn-sm" onclick="kullaniciAdKaydet('${id}')">Kaydet</button></div>`;
  const i=document.getElementById('ad-in-'+id);if(i)i.focus();
}
async function kullaniciAdKaydet(id){
  const i=document.getElementById('ad-in-'+id);if(!i)return;
  const ad=i.value.trim();
  if(!ad){alert('Ad boş olamaz.');return;}
  setSyncing(true);
  try{
    await db.collection('yoneticiler').doc(id).update({ad});
    const k=(window._kullaniciListesi||[]).find(x=>x.id===id);if(k)k.ad=ad;
    toastGoster('✓ Ad güncellendi');kullaniciListele();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
async function kullaniciListele(){
  const kutu=document.getElementById('kullanici-liste');
  const ekle=document.getElementById('kullanici-ekle-alan');
  if(!kutu)return;
  if(!AUTH.refresh){
    kutu.innerHTML='<div style="font-size:12px;color:var(--amber);">Kullanıcı yönetimi için çıkış yapıp E-POSTA ile giriş yapmalısın.</div>';
    if(ekle)ekle.style.display='none';return;
  }
  if(!YETKI_SAHIP_MI){
    kutu.innerHTML='<div style="font-size:12px;color:var(--text3);">Kullanıcıları ve yetkileri yalnızca hesap sahibi yönetebilir.</div>';
    if(ekle)ekle.style.display='none';return;
  }
  if(ekle)ekle.style.display='block';
  kutu.innerHTML='<div style="font-size:12px;color:var(--text3);">Yükleniyor…</div>';
  try{
    const liste=await fsTumBelgeler('yoneticiler');
    window._kullaniciListesi=liste;
    kutu.innerHTML=liste.length?liste.map(k=>`<div style="padding:9px 10px;margin-bottom:6px;background:var(--surface2);border:1px solid var(--border2);border-radius:10px;">
      <div style="display:flex;align-items:center;gap:8px;">
        <div style="flex:1;min-width:0;"><div class="tek-satir-sigdir" style="font-size:14px;font-weight:600;line-height:1.3;">${waHtmlEsc(k.ad||'—')}</div><div class="tek-satir-sigdir" style="font-size:11px;color:var(--text3);line-height:1.3;">${waHtmlEsc(k.email||'')}</div></div>
        <button class="btn btn-ghost btn-sm" title="${t('btn_duzenle_kisa')}" style="flex:none;width:28px;height:28px;min-height:0;padding:0;border-radius:50%;font-size:13px;line-height:1;" onclick="kullaniciAdDuzenle('${k.id}')">✏️</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:8px;">
        <button class="btn btn-purple btn-sm" style="grid-column:1/-1;width:100%;min-height:0;height:36px;padding:0 8px;font-size:13px;" onclick="yetkiPanelAc('${k.id}')">Yetkiler</button>
        <button class="btn btn-ghost btn-sm" style="width:100%;min-height:0;height:36px;padding:0 6px;font-size:12px;white-space:nowrap;overflow:hidden;" onclick="kullaniciSifreSifirla('${k.id}')"><span class="tek-satir-sigdir">Şifre e-postası</span></button>
        <button class="btn btn-danger btn-sm" style="width:100%;min-height:0;height:36px;padding:0 6px;font-size:12px;white-space:nowrap;overflow:hidden;" onclick="kullaniciKaldir('${k.id}')"><span class="tek-satir-sigdir">Kaldır</span></button>
      </div>
      <div id="ad-duzen-${k.id}"></div>
      <div id="yetki-panel-${k.id}"></div>
    </div>`).join(''):'<div style="font-size:12px;color:var(--text3);">Henüz ek kullanıcı yok.</div>';
  }catch(e){kutu.innerHTML='<div style="font-size:12px;color:var(--accent);">Liste alınamadı: '+waHtmlEsc(e.message)+'</div>';}
}
function guvenlikSayfaAc(){openRaporSayfa('guvenlik','acc_guvenlik',function(){try{benimAdimiDoldur();}catch(e){}try{kullaniciListele();}catch(e){}});}
function kullaniciEkleAc(ac){
  const f=document.getElementById('ku-form'),b=document.getElementById('ku-ac-btn');if(!f||!b)return;
  if(ac===undefined)ac=f.style.display==='none';
  f.style.display=ac?'block':'none';b.style.display=ac?'none':'';
  if(ac){f.style.marginTop='4px';const i=document.getElementById('ku-ad');if(i)i.focus();}
}
async function kullaniciEkle(){
  const ad=document.getElementById('ku-ad').value.trim();
  const email=document.getElementById('ku-email').value.trim().toLowerCase();
  const sifre=document.getElementById('ku-sifre').value;
  if(!ad||!email){alert('Ad ve e-posta zorunlu.');return;}
  if(sifre.length<6){alert('Şifre en az 6 karakter olmalı.');return;}
  setSyncing(true);
  try{
    let uid=null;
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+FS_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:sifre,returnSecureToken:false})});
    const d=await r.json();
    if(r.ok&&d.localId)uid=d.localId;
    else if(d.error&&d.error.message==='EMAIL_EXISTS'){
      // Hesap zaten var: girilen şifre doğruysa uid'sini al
      const r2=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+FS_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:sifre,returnSecureToken:true})});
      const d2=await r2.json();
      if(r2.ok&&d2.localId)uid=d2.localId;
      else throw new Error('Bu e-posta zaten kayıtlı. Mevcut şifresini yazarsan listeye eklerim.');
    } else throw new Error((d.error&&d.error.message)||'Hesap oluşturulamadı');
    await db.collection('yoneticiler').doc(uid).set({ad,email,ekleyen:AUTH.email||'',tarih:Date.now(),yazma:[]}); // yeni kullanıcı salt okunur başlar; yetkiyi sen açarsın
    ['ku-ad','ku-email','ku-sifre'].forEach(id=>document.getElementById(id).value='');
    toastGoster('✓ Kullanıcı eklendi');
    kullaniciEkleAc(false);
    kullaniciListele();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function kullaniciKaldir(id){
  confirm_('Kullanıcıyı kaldır','Bu kullanıcının uygulamaya erişimi kapatılacak. Emin misin?',async()=>{
    try{await db.collection('yoneticiler').doc(id).delete();toastGoster('✓ Kaldırıldı');kullaniciListele();}
    catch(e){alert('Hata: '+e.message);}
  });
}
async function kendiSifremiSifirla(){
  let email=AUTH.email;
  try{if(!email)email=localStorage.getItem('giris_email');}catch(e){}
  if(!AUTH.refresh||!email){alert('Bunun için önce çıkış yapıp E-POSTA ile giriş yapmalısın.');return;}
  try{
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key='+FS_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestType:'PASSWORD_RESET',email})});
    const d=await r.json();if(!r.ok)throw new Error((d.error&&d.error.message)||'Gönderilemedi');
    toastGoster('✓ '+email+' adresine şifre sıfırlama e-postası gönderildi');
  }catch(e){alert('Hata: '+e.message);}
}
async function kullaniciSifreSifirla(id){
  try{
    const snap=await db.collection('yoneticiler').doc(id).get();
    const email=snap.exists&&snap.data().email;
    if(!email)throw new Error('E-posta bulunamadı');
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key='+FS_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestType:'PASSWORD_RESET',email})});
    const d=await r.json();if(!r.ok)throw new Error((d.error&&d.error.message)||'Gönderilemedi');
    toastGoster('✓ Şifre sıfırlama e-postası gönderildi');
  }catch(e){alert('Hata: '+e.message);}
}

// ── TEMA SİSTEMİ ───────────────────────────────────────
const TEMALAR={
  varsayilan:{
    ad:'Koyu',
    bg:'#0d0d14',surface:'#16161f',surface2:'#1e1e2a',
    border:'#ffffff14',border2:'#ffffff22',
    text:'#f2f0fa',text2:'#d5d3e6',text3:'#c7c4dc',
    accent:'#ff6b6b',
    renkler:['#0d0d14','#16161f','#ff6b6b','#a78bfa']
  },
  white:{
    ad:'Açık',
    bg:'#f1ecdf',surface:'#faf7f0',surface2:'#ebe5d6',
    border:'#4a3c1c1c',border2:'#4a3c1c2a',
    text:'#1a1a2e',text2:'#38385a',text3:'#4a4a6e',
    accent:'#ff6b6b',
    renkler:['#f1ecdf','#faf7f0','#ff6b6b','#ebe5d6']
  },
};

let AKTİF_TEMA=localStorage.getItem('aktif_tema')||'sistem'; // 'sistem' = telefonun koyu/açık ayarını izler

// ── Tema kontrast ayarı (WCAG) ─────────────────────────
// Her temada yazı ve renkli etiket/buton metinleri zeminlerine karşı yeterli kontrasta (≥4.5) getirilir.
function _hex2rgb(h){h=String(h).replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(h.substr(i,2),16)||0);}
function _rgb2hex(c){return '#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');}
function _lum(c){const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]);}
function _kontrast(a,b){const l1=_lum(a),l2=_lum(b);return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);}
function _karis(a,b,o){return a.map((v,i)=>v*o+b[i]*(1-o));}
function _rgb2hsl(c){let [r,g,b]=c.map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;if(mx!==mn){const d=mx-mn;s=l>0.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6;}return [h,s,l];}
function _hsl2rgb(h,s,l){const f=(p,q,t)=>{if(t<0)t+=1;if(t>1)t-=1;if(t<1/6)return p+(q-p)*6*t;if(t<1/2)return q;if(t<2/3)return p+(q-p)*(2/3-t)*6;return p;};if(s===0)return [l*255,l*255,l*255];const q=l<0.5?l*(1+s):l+s-l*s,p=2*l-q;return [f(p,q,h+1/3)*255,f(p,q,h)*255,f(p,q,h-1/3)*255];}
// renk, tüm zeminlere karşı en az "hedef" kontrasta ulaşana dek açılır/koyulaşır (tonu korunur)
function kontrastliRenk(hex,zeminler,hedef,acikZemin){
  let c=_hex2rgb(hex);const en=()=>Math.min(...zeminler.map(z=>_kontrast(c,z)));
  if(en()>=hedef)return _rgb2hex(c);
  let [h,s,l]=_rgb2hsl(c);
  for(let i=0;i<60&&en()<hedef;i++){l+=acikZemin?-0.015:0.015;l=Math.max(0,Math.min(1,l));c=_hsl2rgb(h,s,l);}
  return _rgb2hex(c);
}
function temaKontrastUygula(t){
  const r=document.documentElement.style;
  const bg=_hex2rgb(t.bg),su=_hex2rgb(t.surface),s2=_hex2rgb(t.surface2);
  const acik=_lum(bg)>0.4;
  const zem=[bg,su,s2];
  r.setProperty('--text',kontrastliRenk(t.text,zem,9,acik));
  r.setProperty('--text2',kontrastliRenk(t.text2,zem,7,acik));
  r.setProperty('--text3',kontrastliRenk(t.text3,zem,5.2,acik));
  // Renkli metinler (etiket/buton yazısı): zemin ve %20 renk tonlu zeminlere karşı
  const sem={accent:t.accent,purple:'#a78bfa',cyan:'#22d3ee',green:'#34d399',amber:'#fbbf24',pink:'#f472b6'};
  Object.entries(sem).forEach(([ad,hx])=>{
    const rgb=_hex2rgb(hx);
    const z=[...zem,_karis(rgb,su,0.2),_karis(rgb,s2,0.2)];
    const yeni=kontrastliRenk(hx,z,5.6,acik);
    r.setProperty('--'+ad,yeni);
    if(ad==='accent')r.setProperty('--accentbg',yeni+'22');
  });
  // Dolu (kırmızı) buton: beyaz yazı ≥4.6 kontrastlı olacak şekilde koyulaşır
  const beyaz=[255,255,255];
  const b1=kontrastliRenk('#b3303a',[beyaz],4.6,true),b2=kontrastliRenk('#8c1c24',[beyaz],4.6,true);
  r.setProperty('--btn1',b1);r.setProperty('--btn2',b2);
  // Vurgu rengi zeminli öğelerin (seçili etiket vb.) üstündeki yazı: beyaz mı siyah mı daha okunaklı
  const ac=_hex2rgb(getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||t.accent);
  r.setProperty('--on-accent',_kontrast(ac,[255,255,255])>=_kontrast(ac,[13,13,20])?'#fff':'#0d0d14');
}

function sistemKoyuMu(){try{return window.matchMedia('(prefers-color-scheme: dark)').matches;}catch(e){return true;}}
function temaUygula(secim){
  if(secim!=='sistem'&&!TEMALAR[secim])secim='varsayilan'; // kaldırılan eski temalar koyu temaya düşer
  AKTİF_TEMA=secim;
  try{localStorage.setItem('aktif_tema',secim);}catch(e){}
  const temaAdi=secim==='sistem'?(sistemKoyuMu()?'varsayilan':'white'):secim;
  const t=TEMALAR[temaAdi];
  const r=document.documentElement.style;
  r.setProperty('--bg',t.bg);
  r.setProperty('--surface',t.surface);
  r.setProperty('--surface2',t.surface2);
  r.setProperty('--border',t.border);
  r.setProperty('--border2',t.border2);
  r.setProperty('--text',t.text);
  r.setProperty('--text2',t.text2);
  r.setProperty('--text3',t.text3);
  r.setProperty('--accent',t.accent);
  r.setProperty('--accentbg',t.accent+'22');
  temaKontrastUygula(t); // yazı ve vurgu renklerini bu temanın zeminlerine göre okunaklı hale getirir
  document.body.style.background=t.bg;
  // Açık (beyaz) tema mı? Açılış ekranı kontrastı buna göre ayarlanır
  {const h=(t.bg||'#000').replace('#','');const rgb=[0,2,4].map(i=>parseInt(h.substr(i,2),16)||0);
   document.documentElement.dataset.acik=((0.299*rgb[0]+0.587*rgb[1]+0.114*rgb[2])>150)?'1':'0';}
  // Tema grid'ini güncelle
  const grid=document.getElementById('tema-grid');
  if(grid)renderTemaGrid();
}

function renderTemaGrid(){
  const grid=document.getElementById('tema-grid');
  if(!grid)return;
  const K=TEMALAR.varsayilan,A=TEMALAR.white;
  const secenekler=[
    {key:'sistem',ad:t('tema_sistem'),bg:'var(--surface2)',renk:'var(--text)',vurgu:'var(--accent)',dots:[K.bg,K.accent,A.bg]},
    {key:'varsayilan',ad:t('tema_koyu'),bg:K.surface,renk:K.text,vurgu:K.accent,dots:K.renkler.slice(0,3)},
    {key:'white',ad:t('tema_acik'),bg:A.surface,renk:A.text,vurgu:A.accent,dots:A.renkler.slice(0,3)}
  ];
  grid.innerHTML=secenekler.map(o=>`
    <div class="tema-kart${AKTİF_TEMA===o.key?' aktif':''}" onclick="temaUygula('${o.key}')"
      style="background:${o.bg};border-color:${AKTİF_TEMA===o.key?o.vurgu:'transparent'};">
      <div class="tema-renkler">
        ${o.dots.map(r=>`<div class="tema-renk-dot" style="background:${r};border:1px solid #ffffff22;"></div>`).join('')}
      </div>
      <div class="tema-kart-adi" style="color:${o.renk};">${o.ad}</div>
    </div>
  `).join('');
}
// Telefonun koyu/açık ayarı değişince ('Sistem' seçiliyse) tema da değişsin
try{window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(AKTİF_TEMA==='sistem')temaUygula('sistem');});}catch(e){}

function githubTokenSifirla(){
  sifreliOnayAc('GitHub token sıfırla','Devam etmek için şifrenizi girmeniz gerekmektedir.',()=>githubTokenSifirlaGercek(),{ikon:'🔑',btn:'Sıfırla',satirlar:[{t:'Bu cihazda kayıtlı GitHub token ve depo bilgisi silinir. Bir sonraki elle yedeklemede yeniden sorulur.'}]});
}
function githubTokenSifirlaGercek(){
  localStorage.removeItem('gh_token');
  localStorage.removeItem('gh_repo');
  showToast('GitHub bilgileri temizlendi. Bir sonraki yedeklemede tekrar sorulacak.');
}

async function githubYedekTetikle(){
  // Token localStorage'dan al, yoksa sor
  let token=localStorage.getItem('gh_token');
  let repo=localStorage.getItem('gh_repo');

  if(!token||!repo){
    token=await girdiAsync('GitHub Personal Access Token girin:\n(github.com → Settings → Developer settings → Personal access tokens → Fine-grained → repo:actions:write yetkisi)','ghp_…','GitHub Token');
    if(!token)return;
    repo=await girdiAsync('GitHub repo adı girin (kullaniciad/repo-adi formatında):\nÖrnek: tihsametcakir/dans-studio','kullaniciad/repo-adi','GitHub Repo');
    if(!repo)return;
    localStorage.setItem('gh_token',token);
    localStorage.setItem('gh_repo',repo);
  }

  const btn=document.getElementById('gh-backup-btn');
  const org=btn.textContent;
  btn.textContent='⏳ Tetikleniyor...';btn.disabled=true;

  try{
    const res=await fetch(`https://api.github.com/repos/${repo}/actions/workflows/backup.yml/dispatches`,{
      method:'POST',
      headers:{
        'Authorization':'token '+token,
        'Accept':'application/vnd.github.v3+json',
        'Content-Type':'application/json'
      },
      body:JSON.stringify({ref:'main'})
    });
    if(res.status===204){
      btn.textContent='✓ Tetiklendi!';
      btn.style.color='var(--green)';
      setTimeout(()=>{btn.textContent=org;btn.style.color='';btn.disabled=false;},3000);
    } else {
      const err=await res.json().catch(()=>({}));
      if(res.status===401){
        localStorage.removeItem('gh_token');
        alert('Token geçersiz. Bir sonraki denemede tekrar sorulacak.');
      } else {
        alert('Hata ('+res.status+'): '+(err.message||'Bilinmeyen hata'));
      }
      btn.textContent=org;btn.disabled=false;
    }
  }catch(e){
    alert('Bağlantı hatası: '+e.message);
    btn.textContent=org;btn.disabled=false;
  }
}