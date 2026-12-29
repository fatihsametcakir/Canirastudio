

function openSinifGecmisi(sinifId){
  const si=S.siniflar.find(s=>s.id===sinifId);if(!si)return;
  document.getElementById('m-sinif-gecmisi-title').textContent='📜 '+si.ad+' — '+t('gecmis');setTimeout(()=>{try{odemeSatirSigdir();}catch(e){}},0);
  const olaylar=S.sinifGecmisi.filter(g=>g.sinifId===sinifId).sort((a,b)=>b.tarih.localeCompare(a.tarih)||(b.olusturma||0)-(a.olusturma||0));
  const el=document.getElementById('sinif-gecmisi-content');
  if(!olaylar.length){
    el.innerHTML='<div class="empty" style="padding:28px 0;"><div class="empty-text">'+t('gecmis_kaydi_yok')+'</div></div>';
    openModal('m-sinif-gecmisi');
    return;
  }
  const olayBilgi={
    ad_degisti:{ikon:'✎',renk:'var(--cyan)',metin:t('olay_ad_degisti')},
    seviye_degisti:{ikon:'📊',renk:'var(--cyan)',metin:L3('Sınıf seviyesi değişti','Class level changed','Уровень группы изменён')},
    gun_degisti:{ikon:'📅',renk:'var(--cyan)',metin:t('olay_gun_degisti')},
    donem_kayma:{ikon:'📅',renk:'var(--purple)',metin:L3('Yeni gündeki ilk ders (eğitmen dönemi)','First lesson on the new day (instructor period)','Первый урок в новый день (период педагога)')},
    saat_degisti:{ikon:'🕐',renk:'var(--cyan)',metin:t('olay_saat_degisti')},
    egitmen_degisti:{ikon:'👤',renk:'var(--purple)',metin:t('olay_egitmen_degisti')},
    kira_degisti:{ikon:'₺',renk:'var(--amber)',metin:t('olay_kira_degisti')},
    paket_ucreti_degisti:{ikon:'₺',renk:'var(--amber)',metin:t('olay_paket_ucreti_degisti')},
    tekders_ucreti_degisti:{ikon:'₺',renk:'var(--amber)',metin:t('olay_tekders_ucreti_degisti')},
    sinif_pasif:{ikon:'🔒',renk:'var(--accent)',metin:t('olay_sinif_pasif')},
    sinif_aktif:{ikon:'✓',renk:'var(--green)',metin:t('olay_sinif_aktif')},
    sinif_birlesti:{ikon:'🔗',renk:'var(--purple)',metin:t('olay_sinif_birlesti')},
    ders_iptal:{ikon:'🚫',renk:'var(--amber)',metin:t('olay_ders_iptal')},
    telafi:{ikon:'⏱',renk:'var(--green)',metin:L3('Telafi dersi','Make-up lesson','Отработка')},
  };
  let _zcAy='';
  el.innerHTML='<div class="zc">'+olaylar.map(g=>{
    const bilgi=olayBilgi[g.olay]||{ikon:'•',renk:'var(--text3)',metin:g.olay};
    const dObj=new Date(g.tarih+'T00:00:00');
    let _ayBas='';const _ayk=String(g.tarih||'').slice(0,7);if(_ayk!==_zcAy){_zcAy=_ayk;_ayBas='<div class="zc-ay">'+dObj.toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}
    const degisimVar=g.eskiDeger!=null&&g.yeniDeger!=null;
    return `${_ayBas}<div class="zc-olay">
      <div style="width:26px;height:26px;border-radius:50%;background:${bilgi.renk}22;color:${bilgi.renk};display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">${bilgi.ikon}</div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:14px;font-weight:500;color:${bilgi.renk};">${bilgi.metin}</div>
        ${degisimVar?`<div style="font-size:12px;color:var(--text2);margin-top:2px;">${g.eskiDeger} → ${g.yeniDeger}</div>`:''}
        ${g.gunler?`<div style="font-size:12px;color:var(--text2);margin-top:2px;">${L3('Ders günü','Class day','День занятия')}: <span>${g.gunler.eski}</span> → <span>${g.gunler.yeni}</span></div>`:''}
        ${g.ozet?`<div style="font-size:12px;color:var(--text2);margin-top:2px;">${waHtmlEsc(g.ozet)}</div>`:''}
        ${g.talepEden?`<div style="font-size:11px;color:var(--text3);margin-top:2px;">${t('onay_isteyen')}: ${waHtmlEsc(kisiAdi(g.talepEden))}${g.onaylayan?' · '+t('onay_onaylayan')+': '+waHtmlEsc(kisiAdi(g.onaylayan)):''}</div>`:''}
        <div style="font-size:11px;color:var(--text3);margin-top:1px;">${dObj.toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'})}${g.olusturma?' · '+new Date(g.olusturma).toLocaleTimeString(LC(),{hour:'2-digit',minute:'2-digit'}):''}${g.kullanici?' · 👤 '+waHtmlEsc(kisiAdi(g.kullanici)):''}</div>
      </div>
    </div>`;
  }).join('')+'</div>';
  openModal('m-sinif-gecmisi');
}

// ── SINIF AÇILIŞ TARİHİ ────────────────────────────────────────────────
// Açılış tarihi: formda girilmişse (si.acilisTarihi) o kullanılır. Girilmemişse
// sınıfın İLK ÖDEME HAFTASI açılış sayılır (o haftadaki sınıf günü). Daha önce
// yoklama kaydı varsa sınıf o zaman da çalışıyordur, onda en eski olan alınır.
// ("Dönem Başlangıç Tarihi" hakediş dönemleri içindir, açılış tarihi değildir.)
function sinifAcilis(si){
  if(!si)return null;
  if(si.acilisTarihi)return{tarih:si.acilisTarihi,kaynak:'girildi'};
  const adaylar=[];
  const odemeTarihleri=S.odemeler.filter(o=>o.sinifId===si.id&&o.tarih).map(o=>o.tarih);
  if(odemeTarihleri.length){
    const ilk=odemeTarihleri.reduce((m,x)=>x<m?x:m);
    const gunNo=sinifGunNo(si);
    let tarih=ilk;
    if(gunNo>=0){
      const p=new Date(ilk+'T00:00:00');
      const d=new Date(p);
      d.setDate(p.getDate()-((p.getDay()+6)%7)+((gunNo+6)%7)); // aynı haftanın (Pzt-Paz) sınıf günü
      tarih=otTarihStr(d);
    }
    adaylar.push({tarih,kaynak:'ilk_odeme'});
  }
  const yoklamaTarihleri=(S.yoklamalar||[]).filter(y=>y.sinifId===si.id&&y.tarih).map(y=>y.tarih);
  if(yoklamaTarihleri.length)adaylar.push({tarih:yoklamaTarihleri.reduce((m,x)=>x<m?x:m),kaynak:'ilk_yoklama'});
  if(!adaylar.length)return null;
  return adaylar.reduce((m,x)=>x.tarih<m.tarih?x:m);
}
function sinifAcilisTarihi(si){const a=sinifAcilis(si);return a?a.tarih:null;}
// Açılış tarihinden önceki günlerde sınıfın dersi yoktur
function sinifAcikMi(si,tarihStr){const a=sinifAcilisTarihi(si);return !a||tarihStr>=a;}
function sinifAcilisIpucuGuncelle(si){
  const el=document.getElementById('si-acilis-ipucu');
  if(!el)return;
  const temel=t('x_acilis_acik');
  const a=si&&!si.acilisTarihi?sinifAcilis(si):null;
  el.textContent=temel+(a?t('x_acilis_oto')+formatDateTamYil(a.tarih)+' ('+t(a.kaynak==='ilk_yoklama'?'ilk_yoklama_lbl':'ilk_odeme_lbl')+').':'');
}
// Kapalı sınıfın kapanış tarihi: sınıf geçmişindeki son "kapatıldı" olayı
function sinifKapanisTarihi(si){
  if((si.durum||'aktif')!=='pasif')return null;
  const ol=(S.sinifGecmisi||[]).filter(g=>g.sinifId===si.id&&g.olay==='sinif_pasif'&&g.tarih).map(g=>g.tarih).sort();
  return ol.length?ol[ol.length-1]:null;
}
// Açılıştan bugüne (kapalıysa kapanışa kadar) geçen hafta ve işlenen ders sayısı.
// Ders sayısı: sınıf gününe denk gelen, tatil/iptal olmayan ve gerçekleşmiş dersler.
// Saati gelmiş telafi yalnız girildiği gün kaldırılabilir
function telafiKilitliMi(x){return telafiGectiMi(x)&&(x.giris||(x.olusturma?bugunTarihDe(new Date(x.olusturma)):''))!==bugunTarih();}
function telafiGectiMi(x){return !!x.tarih&&(x.tarih<bugunTarih()||(x.tarih===bugunTarih()&&saatGeldiMi(x.saat)));}
function sinifAcilisBilgisi(si){
  const ac=sinifAcilis(si);
  if(!ac)return{durum:'yok'};
  const acilis=ac.tarih;
  const bugun=bugunTarih();
  if(acilis>bugun)return{durum:'gelecek',acilis};
  const kapanis=sinifKapanisTarihi(si);
  const bitisStr=kapanis&&kapanis<bugun?kapanis:bugun;
  const bas=new Date(acilis+'T00:00:00');
  // Hafta = o güne kadar yapılması planlanan ders günü sayısı (ders ile AYNI sayım).
  // Ders = bunlardan tatil/iptal olmayanlar + saati gelmiş telafiler (Fatih 28 Aralık 23:12).
  // (Eskiden hafta, açılış tarihinden bugüne geçen 7 günlük süre sayılıyordu: ilk ders
  // açılış günündeyse 10. ders günü "9 hafta (10 ders)" çıkıyordu.)
  let hafta=Math.floor((new Date(bitisStr+'T00:00:00')-bas)/(7*86400000));
  let ders=0;
  const gunNo=sinifGunNo(si);
  if(gunNo>=0){
    const tatil=new Set([...(S.tatiller||[]).map(t=>t.tarih),...(si.iptalTarihleri||[])]);
    const m=/^(\d{1,2}):(\d{2})/.exec(si.saat||'');
    const saatDk=m?(+m[1])*60+(+m[2]):0;
    const simdi=simdikiZaman();
    const simdiDk=simdi.getHours()*60+simdi.getMinutes();
    let planlanan=0;
    const d=new Date(bas);
    while(d.getDay()!==gunNo)d.setDate(d.getDate()+1);
    for(;;){
      const ts=otTarihStr(d);
      if(ts>bitisStr)break;
      const gecti=ts<bugun||(ts===bugun&&simdiDk>=saatDk);
      if(gecti){planlanan++;if(!tatil.has(ts))ders++;}
      d.setDate(d.getDate()+7);
    }
    hafta=planlanan;
  }
  ders+=(si.telafiler||[]).filter(x=>x.tarih>=acilis&&x.tarih<=bitisStr&&telafiGectiMi(x)).length;
  return{durum:kapanis?'kapali':'acik',acilis,kaynak:ac.kaynak,kapanis,hafta,ders};
}
function sinifAcilisMetni(si){
  const ab=sinifAcilisBilgisi(si);
  if(ab.durum==='yok')return '📅 '+t('acilis_yok');
  if(ab.durum==='gelecek')return '📅 '+t('acilis_lbl')+': '+formatDateTamYil(ab.acilis)+' · '+t('acilmadi_lbl');
  const kaynak=ab.kaynak==='ilk_odeme'?' ('+t('ilk_odeme_lbl')+')':ab.kaynak==='ilk_yoklama'?' ('+t('ilk_yoklama_lbl')+')':'';
  return '📅 '+t('acilis_lbl')+': '+formatDateTamYil(ab.acilis)+kaynak+' · '+ab.hafta+' '+t('hafta_lbl')+' ('+ab.ders+' '+t('ders')+')'+(ab.kapanis?' · '+t('kapanis_lbl')+': '+formatDateTamYil(ab.kapanis):'');
}

// O tarihte ders olan sınıfları getir
function gunDersleri(tarihStr){
  const d=new Date(tarihStr+'T00:00:00');
  const gunNo=d.getDay();
  return S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&(gunTelafi(si,tarihStr)||(sinifGunTarihte(si,tarihStr)===gunNo&&sinifAcikMi(si,tarihStr)&&!(si.iptalTarihleri||[]).includes(tarihStr))))
    .sort((a,b)=>gunDersSaati(a,tarihStr).localeCompare(gunDersSaati(b,tarihStr)));
}

// Bu hafta için Pzt-Paz tarih dizisi
function haftaGunleri(offset=0){
  const bugun=simdikiZaman();
  const gun=bugun.getDay(); // 0=Paz
  const pztFark=gun===0?-6:1-gun;
  const pzt=new Date(bugun);
  pzt.setDate(bugun.getDate()+pztFark+offset*7);
  return Array.from({length:7},(_,i)=>{
    const d=new Date(pzt);d.setDate(pzt.getDate()+i);
    return otTarihStr(d);
  });
}

function renderTakvim(){
  const el=document.getElementById('takvim-content');
  if(!el)return;
  if(!TAK_SEL_GUN) TAK_SEL_GUN=bugunTarih();

  let html=`<div class="takvim-mod-row">
    <button class="takvim-mod-btn${TAK_MOD==='hafta'?' active':''}" onclick="takMod('hafta')">${t('haftalik')}</button>
    <button class="takvim-mod-btn${TAK_MOD==='ay'?' active':''}" onclick="takMod('ay')">${t('aylik')}</button>
  </div>`;

  if(TAK_MOD==='hafta'){
    html+=renderTakvimHafta();
  } else {
    html+=renderTakvimAy();
  }

  el.innerHTML=html;
  renderTakvimGunDetay();
  renderTatilListe();
}

function takMod(m){TAK_MOD=m;renderTakvim();}
function takHaftaDegis(d){TAK_HAFTA_OFFSET+=d;if(d===0)TAK_HAFTA_OFFSET=0;renderTakvim();}
function takAyDegis(d){TAK_AY_OFFSET+=d;if(d===0)TAK_AY_OFFSET=0;renderTakvim();}

function renderTakvimHafta(){
  const gunler=haftaGunleri(TAK_HAFTA_OFFSET);
  const bugun=bugunTarih();

  // Hafta label
  const bas=new Date(gunler[0]+'T00:00:00');
  const bit=new Date(gunler[6]+'T00:00:00');
  const haftaLabel=bas.toLocaleDateString(LC(),{day:'numeric',month:'long'})+
    ' – '+bit.toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'});

  let html=`<div class="hafta-nav">
    <button class="btn btn-ghost btn-sm" onclick="takHaftaDegis(-1)">‹</button>
    <div style="font-size:13px;font-weight:600;cursor:pointer;" onclick="takHaftaDegis(0)">${TAK_HAFTA_OFFSET===0?t('bu_hafta'):haftaLabel}</div>
    <button class="btn btn-ghost btn-sm" onclick="takHaftaDegis(1)">›</button>
  </div>
  <div class="hafta-gunler">`;

  gunler.forEach((tarih,i)=>{
    const d=new Date(tarih+'T00:00:00');
    const sayi=d.getDate();
    const dersVar=gunDersleri(tarih).length>0;
    const isBugun=tarih===bugun;
    const isSecili=tarih===TAK_SEL_GUN;
    let cls='hafta-gun-btn';
    if(isBugun)cls+=' bugun';
    if(isSecili)cls+=' secili';
    html+=`<button class="${cls}" onclick="takGunSec('${tarih}')">
      <div class="hafta-gun-ad">${GUN_KISA_PAZ_BASI_F()[i]}</div>
      <div class="hafta-gun-sayi">${sayi}</div>
      ${dersVar?'<div class="hafta-gun-nokta"></div>':'<div style="width:5px;height:5px;"></div>'}
    </button>`;
  });

  html+='</div><div id="takvim-gun-detay"></div>';
  return html;
}

function renderTakvimAy(){
  const bugun=simdikiZaman();
  const hedefAy=new Date(bugun.getFullYear(),bugun.getMonth()+TAK_AY_OFFSET,1);
  const yil=hedefAy.getFullYear();
  const ay=hedefAy.getMonth();
  const bugunStr=otTarihStr(bugun);

  const ayLabel=hedefAy.toLocaleDateString(LC(),{month:'long',year:'numeric'});

  // Ayın ilk günü hangi gün (Pazartesi bazlı)
  const ilkGun=new Date(yil,ay,1).getDay(); // 0=Paz
  const ilkGunPzt=ilkGun===0?6:ilkGun-1; // Pzt bazlı offset
  const ayinGunSayisi=new Date(yil,ay+1,0).getDate();

  let html=`<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
    <button class="btn btn-ghost btn-sm ay-nav-btn" onclick="takAyDegis(-1)">‹</button>
    <div style="font-size:17px;font-weight:600;cursor:pointer;font-family:Fraunces,serif;background:linear-gradient(90deg,var(--accent),var(--purple,#a78bfa));-webkit-background-clip:text;background-clip:text;color:transparent;" onclick="takAyDegis(0)">${ayLabel}</div>
    <button class="btn btn-ghost btn-sm ay-nav-btn" onclick="takAyDegis(1)">›</button>
  </div>
  <div class="ay-grid-wrap">
    <div class="ay-grid-baslik">`;

  GUN_KISA_PAZ_BASI_F().forEach((g,i)=>{html+=`<div class="ay-grid-gun-baslik${i>=5?' hafta-sonu':''}">${g}</div>`;});
  html+='</div><div class="ay-grid-body">';

  // Önceki aydan dolgu
  for(let i=0;i<ilkGunPzt;i++){
    html+='<div class="ay-gun dis-ay"></div>';
  }

  for(let g=1;g<=ayinGunSayisi;g++){
    const tarih=`${yil}-${String(ay+1).padStart(2,'0')}-${String(g).padStart(2,'0')}`;
    const dersler=gunDersleri(tarih);
    const isBugun=tarih===bugunStr;
    const isSecili=tarih===TAK_SEL_GUN;
    const tatil=S.tatiller.find(tt=>tt.tarih===tarih);
    const gunNoHaftasonu=new Date(tarih+'T00:00:00').getDay();
    const haftaSonu=gunNoHaftasonu===0||gunNoHaftasonu===6;
    let cls='ay-gun';
    if(isBugun)cls+=' bugun';
    if(isSecili)cls+=' secili';
    if(tatil)cls+=' tatil-gun';
    if(haftaSonu&&!tatil)cls+=' haftasonu-gun';
    if(dersler.length&&!tatil)cls+=' dolu-gun';

    const yoklamaDurumu=dersler.map((si,idx)=>{
      const aktifOgSay=(si.kayitlar||[]).filter(k=>{
        const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
        return og&&(og.durum||'aktif')==='aktif';
      }).length;
      const gelenSay=S.yoklamalar.filter(y=>y.sinifId===si.id&&y.tarih===tarih).length;
      const renk=gelenSay>0?RENK_BAR[S.siniflar.indexOf(si)%RENK_BAR.length]:'var(--border2)';
      return `<div class="ay-gun-dot" style="background:${renk};${gelenSay>0?`box-shadow:0 0 4px ${renk};`:''}" title="${si.ad}"></div>`;
    }).join('');

    html+=`<div class="${cls}" onclick="takGunSec('${tarih}')" title="${tatil?'🎌 '+tatil.ad:''}">
      ${tatil?'<div class="ay-gun-tatil-ikon">🎌</div>':''}
      <div class="ay-gun-sayi"><div class="ay-gun-sayi-inner">${g}</div></div>
      <div class="ay-gun-dotlar">${yoklamaDurumu}</div>
    </div>`;
  }

  // Sonraki aydan dolgu
  const toplamHucre=ilkGunPzt+ayinGunSayisi;
  const kalanHucre=(7-toplamHucre%7)%7;
  for(let i=0;i<kalanHucre;i++)html+='<div class="ay-gun dis-ay"></div>';

  html+=`</div></div>
  <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px;padding:0 2px;font-size:10.5px;color:var(--text3);">
    <div style="display:flex;align-items:center;gap:4px;"><span style="width:8px;height:8px;border-radius:2px;background:var(--accentbg);border:1px solid #ff6b6b40;display:inline-block;"></span>${t('bugun')||'Bugün'}</div>
    <div style="display:flex;align-items:center;gap:4px;"><span style="font-size:10px;">🎌</span>${t('tatil')||'Tatil'}</div>
    <div style="display:flex;align-items:center;gap:4px;"><span style="width:6px;height:6px;border-radius:50%;background:var(--cyan);display:inline-block;box-shadow:0 0 4px var(--cyan);"></span>${t('ders_var')||'Ders var'}</div>
  </div>
  <div id="takvim-gun-detay" style="margin-top:14px;"></div>`;
  return html;
}

function takGunSec(tarih){
  TAK_SEL_GUN=tarih;
  // Hafta modunda, seçilen gün hafta offset'ini güncelle
  if(TAK_MOD==='hafta'){
    const sel=new Date(tarih+'T00:00:00');
    const bugun=simdikiZaman();
    const gun=bugun.getDay();
    const pztFark=gun===0?-6:1-gun;
    const bugunPzt=new Date(bugun);
    bugunPzt.setDate(bugun.getDate()+pztFark);
    bugunPzt.setHours(0,0,0,0);const diff=Math.floor(Math.round((sel-bugunPzt)/86400000)/7); /* saat farkı yüzünden bu haftanın Pazartesi'si önceki hafta sayılıyordu */
    TAK_HAFTA_OFFSET=diff;
  }
  renderTakvim();
}

function renderTakvimGunDetay(){
  const el=document.getElementById('takvim-gun-detay');
  if(!el)return;
  const tarih=TAK_SEL_GUN;
  if(!tarih)return;

  const d=new Date(tarih+'T00:00:00');
  const tarihFmt=d.toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});
  const bugun=bugunTarih();
  const gecmis=tarih<bugun;

  const dersler=gunDersleri(tarih);

  let html=`<div style="font-size:12px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${tarihFmt}</div>`;

  if(!dersler.length){
    html+=`<div style="text-align:center;padding:24px 16px;color:var(--text3);font-size:14px;">${t('bu_gun_ders_yok')}</div>`;
    el.innerHTML=html;
    return;
  }

  dersler.flatMap(si=>gunOturumlari(si,tarih)).sort((a,b)=>a.saat.localeCompare(b.saat)).forEach(o=>{
    const si=o.si;
    const origIdx=S.siniflar.indexOf(si);
    const renk=RENK_BAR[origIdx%RENK_BAR.length];
    const aktifOgList=yoklamaOgrenciListesi(si,tarih,o.id);
    const gelenler=S.yoklamalar.filter(y=>y.sinifId===o.id&&y.tarih===tarih);
    const yoklamaYapildi=gelenler.length>0;
    const egitmen=S.egitmenler.find(e=>e.id===si.egitmenId);

    const durumRozet=(gecmis||tarih===bugun)?`<span class="badge ${yoklamaYapildi?'badge-green':'badge-gray'}">${yoklamaYapildi?`✓ ${gelenler.length} ${L3('katıldı','attended','пришли')}`:t('yoklama_henuz_alinmadi')}</span>`:'';
    html+=`<div class="yk-kart" style="--kc:${renk};" onclick="yoklamaAlBaslat('${o.id}','${tarih}')">
      <div class="yk-ust"><div class="yk-ad tek-satir-sigdir">${si.ad}</div><span class="chev-btn" style="--kart-renk:var(--k)">›</span></div>
      <div class="yk-orta"><span class="yk-saat">${o.saat}</span><span class="yk-say">${egitmen?egitmen.ad+' · ':''}${ogrenciAdet(aktifOgList.length)}</span>${durumRozet}</div>${telafiSatir(o)}
      ${yoklamaYapildi?`<div class="yk-alt"><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaAlBaslat('${o.id}','${tarih}',true)">✎ ${t('duzenle')}</button></div>`:''}
    </div>`;
  });

  // Bugün veya gelecekse yoklama butonu
  if(!gecmis){
    html+=`<button class="btn btn-cyan" style="width:100%;margin-top:4px;" onclick="goTo('yoklama',null)">✓ Yoklama Sayfasına Git</button>`;
  }

  el.innerHTML=html;
}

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
      const tatil=(S.tatiller||[]).some(x=>x.tarih===tarih),gunDers=[];
      siniflar.forEach(si=>{if(sinifGunTarihte(si,tarih)===d.getDay())gunDers.push({si,saat:si.saat,yok:tatil?'tatil':(si.iptalTarihleri||[]).includes(tarih)?'iptal':''});
        if((si.telafiler||[]).some(x=>x.tarih===tarih))gunOturumlari(si,tarih).filter(o=>o.telafi).forEach(o=>gunDers.push({si,saat:o.saat,telafi:true,yokId:o.id}));});
      gunDers.sort((a,c)=>String(a.saat).localeCompare(String(c.saat)));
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

      dersler.forEach(({si,saat,yok,telafi,yokId})=>{
        const origIdx=S.siniflar.indexOf(si);
        const renk=RENK_BAR[origIdx%RENK_BAR.length];
        const geldiMi=S.yoklamalar.some(y=>y.sinifId===(yokId||si.id)&&y.ogrenciId===og.id&&y.tarih===tarih);

        html+=`<div class="portal-ders-item"${yok?' style="opacity:.6"':''}>
          <div style="width:4px;height:40px;border-radius:2px;background:${renk};box-shadow:0 0 6px ${renk};flex-shrink:0;"></div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:600;">${si.ad}</div>
            <div style="font-size:11px;color:var(--text3);">${tarihFmt} · ${saat}</div>
          </div>
          ${yok?`<span class="badge badge-amber" style="font-size:10px;">${yok==='tatil'?L3('Tatil','Holiday','Выходной'):L3('Ders İptali','Cancelled','Отмена')}</span>`:telafi&&!geldiMi?`<span class="badge badge-green" style="font-size:10px;">${L3('Telafi Dersi','Make-up','Отработка')}</span>`:gecmis||isBugun?`<span class="badge ${geldiMi?'badge-green':'badge-gray'}" style="font-size:10px;">${geldiMi?'✓ '+t('katildim'):'—'}</span>`:`<span class="badge badge-cyan" style="font-size:10px;">${t('gelecek')}</span>`}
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
  if((g.tarih||'')<=bugunTarih()){if(!await gecmisIzin(true,ekGelirAdGoster(g)+' · '+formatDate(g.tarih)))return;}
  else if(!confirm(L3('"{}" silinsin mi? Girildiği ayın gelirinden de düşer.','Delete "{}"? It will also be removed from that month\'s income.','Удалить «{}»? Она также будет убрана из дохода этого месяца.').replace('{}',ekGelirAdGoster(g))))return;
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
function egSecilir(dahil){return S.egitmenler.filter(e=>e.durum!=='pasif'||(dahil||[]).includes(e.id));}
const EG_KAPALI_BORC_TARIHI='2026-12-26'; // bu tarihten itibaren kapanan sınıfın ödenmemiş dönemi uyarıda kalır (Fatih 26 Aralık 01:47)
function egKapaliBorcMu(si){return si.durum==='pasif'&&(si.kapanisTarihi||'')>=EG_KAPALI_BORC_TARIHI;}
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
  {const _k=(GIDER_AYARLARI.grupKiraGecmisi||[])[i];if(_k&&!await gecmisIzin(_k.tarih<=bugunTarih(),L3('Grup dersleri kirası','Group class rent','Аренда групп')+' · '+formatDate(_k.tarih)))return;}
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
  {const _k=(GIDER_AYARLARI.ozelKiraGecmisi||[])[i];if(_k&&!await gecmisIzin(_k.tarih<=bugunTarih(),L3('Özel ders stüdyo kirası','Private studio rent','Аренда студии')+' · '+formatDate(_k.tarih)))return;}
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
  {const _k=(GIDER_AYARLARI.pratikKiraGecmisi||[])[i];if(_k&&!await gecmisIzin(_k.tarih<=bugunTarih(),L3('Pratik kirası','Practice rent','Аренда практики')+' · '+formatDate(_k.tarih)))return;}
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
  if(!await gecmisIzin(tarih<bugunTarih(),L3('Pratik yapılmayan gün','No-practice day','День без практики')+' · '+formatDate(tarih)))return;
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
  if(!GIDER_AY||GIDER_AY===guncelAy)return egGuncelDonemIndex(si);
  const [y,m]=GIDER_AY.split('-').map(Number);
  const son=new Date(y,m,0);
  const str=son.getFullYear()+'-'+String(son.getMonth()+1).padStart(2,'0')+'-'+String(son.getDate()).padStart(2,'0');
  // Dönemler 28 gün olduğu için ay sonu çoğu zaman bir SONRAKİ ayda biten dönemin içine düşer
  // (Kasım ve Aralık aynı dönemi gösterirdi). Bu yüzden seçilen ayda BİTEN dönem alınır.
  let i=Math.max(0,egDonemIndex(si,str));
  const ar=egDonemAraligi(si,i);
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
  aktifler.concat(S.siniflar.filter(egKapaliBorcMu)).forEach(si=>{
    let guncel;try{guncel=egGuncelDonemIndex(si);}catch(e){return;}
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
      r.k.forEach(q=>{h+='<div class="eg-pp-kisi"><span>'+waHtmlEsc(q.ad)+'</span><b>'+Math.round(Number(q.tutar)||0).toLocaleString(LC())+' ₺</b>'+(egKapaliBorcMu(S.siniflar.find(z=>z.id===r.x.siId)||{})?'<button class="btn btn-green btn-sm" style="flex:none;margin-left:8px;" onclick="egOdemeIsaretle(\''+r.x.siId+'\','+r.x.idx+',\''+q.egId+'\',true).then(()=>egBekleyenPopupAc())">✓ '+L3('Ödendi','Paid','Оплачено')+'</button>':'')+'</div>';});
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
// Ok hep BİR ay gider; '!' işareti, o yönde ödenmemiş eğitmen tutarı olan aya varana kadar kalır (Fatih 28 Aralık)
function egYolDugme(yon,adimAy){
  const anahtarlar=[...new Set(EG_BEKLEYEN.filter(b=>b.kisiler.some(k=>!k.odendi)).map(egBekleyenAyKey))].sort();
  const hedef=yon==='geri'?anahtarlar.filter(k=>k<GIDER_AY).pop():anahtarlar.find(k=>k>GIDER_AY);
  const sembol=yon==='geri'?'‹':'›';
  if(!hedef)return `<button class="btn btn-ghost btn-sm" onclick="giderAyDegis('${adimAy}')">${sembol}</button>`;
  const [y,m]=hedef.split('-').map(Number);
  const ad=new Date(y,m-1,1).toLocaleDateString(LC(),{month:'long',year:'numeric'});
  return `<button class="btn btn-ghost btn-sm eg-yol" title="${ad}: ödenmemiş eğitmen tutarı var" aria-label="${ad}: ödenmemiş eğitmen tutarı var" onclick="giderAyDegis('${adimAy}')">${sembol}</button>`;
}
function egOdenmemisToplam(siId){
  return EG_BEKLEYEN.filter(b=>b.siId===siId&&egBekleyenAyKey(b)===GIDER_AY).reduce((t,b)=>t+b.kisiler.filter(k=>!k.odendi).reduce((x,k)=>x+k.tutar,0),0);
}
function egOdenmemisEtiket(siId){
  const n=egOdenmemisToplam(siId);if(!(n>0))return '';
  return `<div class="eg-odenmemis"><span class="eg-donem-unlem2">!</span><span class="tek-satir-sigdir" style="flex:1;min-width:0;">(Ödenmemiş eğitmen tutarı: ${n.toLocaleString(LC())} ₺)</span></div>`;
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
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;"><div style="font-size:22px;font-weight:700;color:${srRenk(netKar)};">${netKar>0?'+':''}${netKar.toLocaleString(LC())} ₺</div>${_onc?_dSatir(netKar-_onc.net,Math.abs(netKar-_onc.net).toLocaleString(LC())+' ₺'):''}</div>
      </div>
      <div class="tek-satir-sigdir" style="font-size:11px;color:var(--text2);margin-top:2px;white-space:nowrap;">${L3('(Toplam Gelir − Toplam Gider)','(Total Income − Total Expenses)','(Общий доход − Общие расходы)')}</div>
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
        <div class="hs-kutu"><div class="hs-bas">${(a=>L3(a+' Ayı Kasası',a+' Cash','Касса за '+a))(new Date(+GIDER_AY.slice(0,4),+GIDER_AY.slice(5,7)-1,1).toLocaleDateString(LC(),{month:'long'}))}</div><div class="hs-alt">${L3('Bu ay kasaya giren ve çıkan para','Money in and out this month','Деньги, поступившие и ушедшие за месяц')}</div>
        ${hesapSatir(L3('Kasaya Giren','Money In','Поступило'),d.sinifGelir)}
        ${d.iade&&d.iade.toplam>0?`
        <div class="gider-satir" style="font-size:12px;">
          <span style="color:var(--text2);">↩ İade edilen dersler</span>
          <span style="color:${srRenk(-d.iade.toplam)};font-weight:600;">−${d.iade.toplam.toLocaleString(LC())} ₺</span>
        </div>
        <div style="font-size:10.5px;color:var(--text3);margin:-4px 0 4px;">Gelirden zaten düşüldü: ${d.iade.kalemler.map(x=>x.ad+' −'+x.tutar.toLocaleString(LC())+' ₺').join(' · ')}</div>`:''}
        ${hesapSatir(t('kira'),-d.kira)}
        ${d.pratikPay>0?hesapSatir(t('x_pratik_kira_payi')+pratikHesapNot(d.si,d.donemAralik.bas,d.donemAralik.bitis,pratikKiraAyToplami(GIDER_AY+'-01'),d.pratikPay),-d.pratikPay):''}
        ${(d.bolunenKalemler||[]).map(k=>hesapSatir(egEsc(k.ad),-k.tutar)).join('')}
        ${!d.ikiBasEgitmen&&d.asistanOdeme+d.asistan2Odeme>0?hesapSatir(L3('Eğitmen Ödemeleri','Instructor Payments','Выплаты преподавателям'),-(d.asistanOdeme+d.asistan2Odeme)):''}

        ${d.ikiBasEgitmen&&d.basEgitmenKar>=0?d.karPaylari.map(kp=>`
        <div class="gider-satir" style="font-size:13px;font-weight:700;border-top:1px solid var(--border2);margin-top:4px;padding-top:8px;">
          <span style="color:var(--text2);">⭐ ${kp.ad} ${t('kari')}</span>
          <span style="color:${srRenk(kp.tutar)};">${kp.tutar.toLocaleString(LC())} ₺</span>
        </div>`).join(''):`
        <div class="gider-satir" style="font-size:13px;font-weight:700;border-top:1px solid var(--border2);margin-top:4px;padding-top:8px;">
          <span style="color:var(--text2);">${isAsistan||d.basEgitmenKar<0?L3('Kasa Farkı','Cash Difference','Разница по кассе'):'⭐ '+(d.egitmen?.ad||basEgitmen?.ad||t('bas_egitmen'))} ${isAsistan||d.basEgitmenKar<0?'':t('kari')}</span>
          <span style="color:${d.basEgitmenKar<0&&Math.max(d.sinifGelir,d.hakedis||0)>=d.kira+d.pratikPay+(d.bolunenPay||0)?'var(--text)':karRenk};">${(d.basEgitmenKar<0?'−':'')+Math.abs(d.basEgitmenKar).toLocaleString(LC())} ₺</span>
        </div>`}
        ${d.basEgitmenKar<0?'<div style="font-size:10.5px;color:var('+(d.sinifGelir-d.kira-d.pratikPay-(d.bolunenPay||0)<0&&(d.hakedis||0)<d.kira+d.pratikPay+(d.bolunenPay||0)?'--sr-neg':'--text2')+');margin:2px 0 0;line-height:1.4;">'+zararNotu(d)+'</div>':''}
        ${(d.basEgitmenKar===0&&!d.ikiBasEgitmen)?(()=>{
          let neden;
          if(!(d.sinifGelir>0))neden='Bu dönem bu sınıftan ödeme alınmadığı için gelir 0 ₺; kâr da 0 ₺.';
          else{const kal=[];if(d.kira>0)kal.push('kira ('+d.kira.toLocaleString(LC())+' ₺)');if(d.pratikPay>0)kal.push('pratik kirası payı ('+d.pratikPay.toLocaleString(LC())+' ₺)');(d.bolunenKalemler||[]).forEach(k=>kal.push(k.ad+' payı ('+k.tutar.toLocaleString(LC())+' ₺)'));if(isAsistan&&d.asistanOdeme>0)kal.push((d.asistanAd||'asistan')+' payı ('+d.asistanOdeme.toLocaleString(LC())+' ₺)');if(d.asistan2Odeme>0)kal.push((d.asistan2Ad||'2. asistan')+' payı ('+d.asistan2Odeme.toLocaleString(LC())+' ₺)');
            neden='Gelir ('+d.sinifGelir.toLocaleString(LC())+' ₺) '+(kal.length?kal.join(' + ')+' ile':'giderlerle')+' tamamen karşılandığı için geriye kâr kalmadı.';}
          return '<div style="font-size:10.5px;color:var(--amber);margin:2px 0 0;line-height:1.4;">ℹ️ '+neden+'</div>';})():''}
        ${(d.sinifGelir>0&&(d.kira+d.pratikPay+(d.bolunenPay||0))===d.sinifGelir&&(d.ikiBasEgitmen||!isAsistan))?(()=>{const gider_=d.kira+d.pratikPay+(d.bolunenPay||0);const fark_=gider_-d.sinifGelir;return `<div style="font-size:10.5px;color:var(--text3);margin:2px 0 0;">${t(fark_>0?'kira_oncelik_notu':'kira_oncelik_notu_esit').replace('{tutar}',d.sinifGelir.toLocaleString(LC())).replace('{gider}',gider_.toLocaleString(LC())).replace('{fark}',fark_.toLocaleString(LC()))}</div>`;})():''}
        </div>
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