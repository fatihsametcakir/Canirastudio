


// Sunucu (Türkçe) hata mesajlarını seçili dile çevirir
const SRV_MESAJLAR={'Telefon ve şifre zorunludur.':'tel_sifre_zorunlu','Telefon numarası veya şifre hatalı.':'srv_hatali_giris','Oturum süresi doldu. Lütfen tekrar giriş yapın.':'srv_oturum','Kayıt bulunamadı.':'srv_kayit_yok','Eğitmen kaydı bulunamadı.':'srv_kayit_yok','Yeni şifre en az 6 karakter olmalı.':'en_az_6_uyari','Mevcut şifre hatalı.':'srv_eski_hatali','Yeni şifre telefon numaranızın son 4 hanesi olamaz.':'srv_son4','Önce şifrenizi değiştirin.':'srv_once_sifre','Mesaj boş olamaz.':'srv_mesaj_bos','Bugün için mesaj sınırına ulaştınız.':'srv_mesaj_limit','Yetkisiz.':'srv_yetkisiz','Sunucu hatası. Lütfen tekrar deneyin.':'srv_sunucu','Geçersiz istek.':'srv_sunucu','Bilinmeyen işlem.':'srv_sunucu','Yalnızca POST.':'srv_sunucu','Tarih ve saat geçerli olmalı.':'srv_tarih_saat','Süre 0,5 ile 4 saat arasında, yarım saat adımlarıyla olmalı.':'srv_sure','Geçmiş bir tarihe ders planlanamaz.':'srv_gecmis','Bu öğrencinin sizinle aktif bir özel ders paketi yok.':'srv_paket_yok','Bu saatte başka bir dersiniz var.':'srv_cakisma','Ders bulunamadı.':'srv_ders_yok','Paketten düşülmüş ders değiştirilemez.':'srv_dusulmus'};
function srvMsg(m){
  if(!m)return '';
  const k=SRV_MESAJLAR[m];if(k)return t(k);
  const x=/^Çok fazla hatalı deneme\. (\d+) (dakika|saniye)/.exec(m);
  if(x)return t('srv_kilit').replace('{n}',x[1]).replace('{b}',t(x[2]==='dakika'?'srv_dk':'srv_sn'));
  return m;
}
// ════════════════════════════════════════════════════════════
// EĞİTMEN PANELİ (sunucu fonksiyonu üzerinden; yalnızca kendi verisi gelir)
// ════════════════════════════════════════════════════════════
let EG_GELIR_OFS=0, EG_OG_ACIK={};
let EG_TOKEN=null, EG={gelir:null,egitmen:null,siniflar:[],ogrenciler:[],paketler:[],seanslar:[],ozelOgrenciler:[]}, EG_TAB='ogrenciler', EG_FILTRE='aktif', EG_ARA='', EG_ACIK={}, EG_DUZENLE=null;
const egEsc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
(function(){try{const t=localStorage.getItem('egitmen_tel');document.addEventListener('DOMContentLoaded',()=>{const i=document.getElementById('login-eg-tel');if(i&&t)i.value=t;});}catch(x){}})();
function egitmenLoginKontrol(){
  try{const tk=sessionStorage.getItem('egitmen_token')||localStorage.getItem('egitmen_token');if(tk){EG_TOKEN=tk;document.getElementById('login-screen').style.display='none';return true;}}catch(e){}
  return false;
}
async function egApi(islem,ekstra){
  let r;
  try{r=await fetch(PORTAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem,token:EG_TOKEN,...(ekstra||{})})});}
  catch(e){throw new Error(t('srv_ag_hata'));}
  let d={};try{d=await r.json();}catch(e){}
  if(!r.ok){
    if(r.status===401&&d.oturum===false){egOturumDustu();}
    const err=new Error(srvMsg(d.hata)||t('srv_islem_basarisiz')+' ('+r.status+')');err.durum=r.status;throw err;
  }
  return d;
}
function egOturumDustu(){try{sessionStorage.removeItem('egitmen_token');localStorage.removeItem('egitmen_token');}catch(e){}EG_TOKEN=null;location.reload();}
async function egitmenLoginDene(){
  const tel=document.getElementById('login-eg-tel').value,sifre=document.getElementById('login-eg-sifre').value.trim();
  const errEl=document.getElementById('login-error'),btn=document.getElementById('eg-giris-btn');
  if(!tel.trim()||!sifre){errEl.style.display='block';errEl.textContent=t('tel_sifre_zorunlu');return;}
  btn.disabled=true;btn.textContent=t('kontrol_ediliyor');
  try{
    const hatirla=!!document.getElementById('eg-beni-hatirla')?.checked;
    const d=await portalApiAnonim('egitmen_giris',{tel,sifre,hatirla});
    EG_TOKEN=d.token;
    try{sessionStorage.removeItem('egitmen_token');localStorage.removeItem('egitmen_token');(hatirla?localStorage:sessionStorage).setItem('egitmen_token',d.token);if(hatirla)localStorage.setItem('egitmen_tel',tel);else localStorage.removeItem('egitmen_tel');}catch(e){}
    document.getElementById('login-screen').style.display='none';
    await egitmenBaslat(d.ilkGiris,d.ad);
  }catch(e){
    errEl.style.display='block';errEl.textContent=e.message||t('eg_giris_basarisiz');setTimeout(()=>errEl.style.display='none',5000);
    btn.disabled=false;btn.textContent=t('giris_yap');
  }
}
async function portalApiAnonim(islem,ekstra){ // oturumsuz çağrı (giriş)
  let r;try{r=await fetch(PORTAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem,...(ekstra||{})})});}
  catch(e){throw new Error(t('srv_ag_hata'));}
  let d={};try{d=await r.json();}catch(e){}
  if(!r.ok)throw new Error(srvMsg(d.hata)||t('srv_islem_basarisiz')+' ('+r.status+')');
  return d;
}
async function egitmenBaslat(ilkGiris,ad){
  document.body.classList.add('portal-modu');
  document.getElementById('egitmen-screen').style.display='flex';
  if(ilkGiris===undefined){ // sayfa yenilendi: sunucudan öğren
    try{const d=await egApi('e_veri');if(d.ilkGiris)ilkGiris=true;else egVeriYerlestir(d);}catch(e){egOturumDustu();return;}
  }else if(!ilkGiris){await egVeriTazele();}
  if(ilkGiris){
    document.getElementById('eg-baslik').textContent=t('merhaba')+(ad?', '+ad:'')+'!';
    document.getElementById('eg-icerik').innerHTML=`<div class="portal-card" style="text-align:center;padding:28px 18px;"><div style="font-size:34px;margin-bottom:8px;">🔑</div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">'+t('portal_devam_sifre')+'</div><button class="btn btn-purple" style="margin-top:12px;" onclick="egSifreModal(true)">${t('sifre_belirle')}</button></div>`;
    document.querySelector('#egitmen-screen .bottom-nav').style.display='none';
    egSifreModal(true);return;
  }
  document.querySelector('#egitmen-screen .bottom-nav').style.display='flex';
  egTab(EG_TAB);
}
function egVeriYerlestir(d){
  EG={gelir:d.gelir||null,egitmen:d.egitmen,siniflar:(d.siniflar||[]).map(x=>guvenliDeger(x)),ogrenciler:(d.ogrenciler||[]).map(x=>guvenliDeger(x)),paketler:d.paketler||[],seanslar:(d.seanslar||[]).map(x=>guvenliDeger(x)),ozelOgrenciler:(d.ozelOgrenciler||[]).map(x=>guvenliDeger(x)),ozelGelir:d.ozelGelir?guvenliDeger(d.ozelGelir):null};
}
async function egVeriTazele(){const d=await egApi('e_veri');if(d.ilkGiris)return d;egVeriYerlestir(d);return d;}
function egitmenCikis(){
  if(EG_TOKEN){try{fetch(PORTAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem:'cikis',token:EG_TOKEN}),keepalive:true});}catch(e){}}
  try{sessionStorage.removeItem('egitmen_token');localStorage.removeItem('egitmen_token');}catch(e){}
  EG_TOKEN=null;location.reload();
}
function egSifreModal(ilk){
  document.getElementById('m-kayit-islem-title').textContent=ilk?t('sifre_belirle'):t('sifre_degistir');
  document.getElementById('m-kayit-islem-content').innerHTML=`<div style="font-size:13px;color:var(--text2);margin-bottom:14px;">${ilk?t('eg_sifre_ilk_aciklama'):t('yeni_sifre_gir_mesaj')}</div>
    ${ilk?'':'<div class="field"><label>'+t('mevcut_sifre')+'</label><input class="eg-in" id="egs-eski" type="password" autocomplete="current-password"/></div>'}
    <div class="field"><label>${t('yeni_sifre')}</label><input class="eg-in" id="egs-yeni" type="password" autocomplete="new-password"/></div>
    <div class="field"><label>${t('tekrar')}</label><input class="eg-in" id="egs-tekrar" type="password" autocomplete="new-password"/></div>
    <div style="display:flex;gap:8px;margin-top:14px;">${ilk?'':'<button class="btn btn-ghost" style="flex:1;" onclick="closeModal(\'m-kayit-islem\')">'+t('btn_iptal')+'</button>'}<button class="btn btn-purple" style="flex:1;" onclick="egSifreKaydet(${ilk})">${t('btn_kaydet')}</button></div>`;
  openModal('m-kayit-islem');
}
async function egSifreKaydet(ilk){
  const yeni=document.getElementById('egs-yeni').value.trim(),tekrar=document.getElementById('egs-tekrar').value.trim();
  if(yeni.length<6){alert(t('en_az_6_uyari'));return;}
  if(yeni!==tekrar){alert(t('sifreler_eslesmiyor'));return;}
  try{
    await egApi('e_sifre',{yeni,eski:document.getElementById('egs-eski')?.value||''});
    closeModal('m-kayit-islem');toastGoster('✓ '+t('sifre_guncellendi'));
    if(ilk)await egitmenBaslat(false);
  }catch(e){alert(t('hata')+': '+e.message);}
}
// Bu dönemki toplam payım (her sınıfın kendi güncel dönemi); veri yoksa null
function egBuDonemPay(){
  const g=EG.gelir;if(!g||!(g.siniflar||[]).length)return null;
  return g.siniflar.reduce((s,k)=>{const d=k.donemler.find(x=>x.i===k.guncelIdx);return s+(d?d.pay||0:0);},0);
}
function egTab(k){
  EG_TAB=k;
  ['ogrenciler','siniflar','ozel','gelir'].forEach(x=>{const b=document.getElementById('egtab-'+x);const oncekiAktif=b.classList.contains('active');b.classList.toggle('active',x===k);if(x===k&&!oncekiAktif){b.classList.remove('nav-pop');void b.offsetWidth;b.classList.add('nav-pop');}});
  document.getElementById('eg-baslik').textContent=t('merhaba')+', '+(EG.egitmen?.ad||'')+'!';
  const altYazi=t({ogrenciler:'eg_ogrencilerim',siniflar:'eg_siniflarim',ozel:'eg_ozel_plan',gelir:'eg_gelirim'}[k]);
  const pay=egBuDonemPay();
  document.getElementById('eg-alt').innerHTML=egEsc(altYazi)+(pay!==null&&k!=='gelir'?` · <a href="#" onclick="egTab('gelir');return false;" style="color:var(--green);text-decoration:none;font-weight:600;">💰 ${t('eg_bu_donem_pay')}: ${pay.toLocaleString(LC())} ₺</a>`:'');
  try{var _en=document.querySelector('#egitmen-screen .bottom-nav');if(_en&&_en.__nvWarm)_en.__nvWarm();}catch(e){}
  egRender();
}
function egRender(){
  const el=document.getElementById('eg-icerik');if(!el)return;
  try{({ogrenciler:egRenderOgrenciler,siniflar:egRenderSiniflar,ozel:egRenderOzel,gelir:egRenderGelir})[EG_TAB](el);}
  catch(e){console.error(e);el.innerHTML='<div class="portal-card" style="text-align:center;">'+t('portal_bolum_yuklenemedi')+'</div>';}
}
function egCins(o){return o.cinsiyet==='k'?'eg-k':o.cinsiyet==='e'?'eg-e':'';}
function egAvatar(o){return '';} // Eğitmen panelinde öğrenci isminin solundaki yuvarlak baş harf rozeti kaldırıldı (yönetici paneliyle aynı)
function egTelHtml(o){
  const d=String(o.tel||'').replace(/\D/g,'');if(!d)return '';
  return `<div style="font-size:12px;margin-top:2px;display:flex;gap:10px;align-items:center;"><a href="tel:+${d}" style="color:var(--cyan);text-decoration:none;">📞 +${d}</a><a href="https://wa.me/${d}" target="_blank" rel="noopener" style="color:var(--green);text-decoration:none;">💬 WhatsApp</a></div>`;
}
const egAd=o=>egEsc((o.ad||'')+' '+(o.soyad||'')).trim();
const egAdSirala=(a,b)=>((a.ad||'')+(a.soyad||'')).localeCompare((b.ad||'')+(b.soyad||''),'tr');
function egDurumRozet(o,kayit){
  if(o.asistan)return '<span class="badge badge-purple">'+t('eg_asistan')+'</span>';
  if(kayit&&kayit.dondu)return '<span class="badge badge-cyan">'+t('donduruldu_kucuk')+'</span>';
  const pasif=o.durum==='pasif'||(kayit&&!kayit.kayitli);
  return pasif?'<span class="badge badge-gray">'+t('eg_pasif')+'</span>':'<span class="badge badge-green">'+t('eg_aktif')+'</span>';
}
function egPasifMi(o,kayit){return o.durum==='pasif'||(kayit&&!kayit.kayitli);}
function egRenderOgrenciler(el){
  const ara=EG_ARA.toLocaleLowerCase('tr');
  const chip=(k,ad)=>`<button class="eg-chip ${EG_FILTRE===k?'active':''}" onclick="EG_FILTRE='${k}';egRender()">${ad}</button>`;
  let html=`<input class="eg-in" placeholder="🔍 ${t('eg_ara')}" value="${egEsc(EG_ARA)}" oninput="EG_ARA=this.value;egAraYenile()" style="margin-bottom:10px;"/>
    <div style="display:flex;gap:6px;margin-bottom:14px;">${chip('hepsi',t('eg_hepsi'))}${chip('aktif',t('eg_aktif_c'))}${chip('pasif',t('eg_pasif_c'))}</div><div id="eg-liste">`;
  html+=egOgrenciListeHtml(ara)+'</div>';
  el.innerHTML=html;
}
const egSinifRenk=id=>RENK_BAR[Math.max(0,EG.siniflar.findIndex(x=>x.id===id))%RENK_BAR.length];
function egOgKartToggle(id,suAnAcik){EG_OG_ACIK[id]=!suAnAcik;egRender();}
function egAraYenile(){const l=document.getElementById('eg-liste');if(l)l.innerHTML=egOgrenciListeHtml(EG_ARA.toLocaleLowerCase('tr'));}
function egOgrenciListeHtml(ara){
  let html='',toplam=0;
  [...EG.siniflar].sort((a,b)=>a.ad.localeCompare(b.ad,'tr')).forEach(si=>{
    const satirlar=[];
    EG.ogrenciler.forEach(o=>{
      const k=(o.siniflar||[]).find(x=>x.id===si.id);if(!k)return;
      const pasif=egPasifMi(o,k);
      if(EG_FILTRE==='aktif'&&pasif)return;if(EG_FILTRE==='pasif'&&!pasif)return;
      if(ara&&!((o.ad||'')+' '+(o.soyad||'')).toLocaleLowerCase('tr').includes(ara))return;
      satirlar.push({o,k});
    });
    if(!satirlar.length)return;
    toplam+=satirlar.length;
    satirlar.sort((a,b)=>egAdSirala(a.o,b.o));
    const acik=ara?true:(EG_OG_ACIK[si.id]!==undefined?EG_OG_ACIK[si.id]:EG.siniflar.length===1); // tek sınıf: açık; çok sınıf: kapalı başlar, istenirse açılır
    html+=`<div class="odeme-sinif-grup" style="--grup-renk:${egSinifRenk(si.id)};"><div class="odeme-sinif-baslik" onclick="egOgKartToggle('${si.id}',${acik})"><div style="flex:1;min-width:0;"><span class="odeme-sinif-adi">${egEsc(si.ad)}</span> <span style="font-size:12px;color:var(--text2);font-weight:400;">· ${satirlar.length} ${t('eg_kisi')}</span></div><span class="eg-chev ${acik?'acik':''}">⌄</span></div>`+
      (acik?'<div style="padding:2px 12px 12px;">'+satirlar.map(({o,k})=>`<div class="eg-ogsatir ${egCins(o)}">${egAvatar(o)}<div style="flex:1;min-width:0;">${egAd(o)}${egTelHtml(o)}</div>${egDurumRozet(o,k)}</div>`).join('')+'</div>':'')+'</div>';
  });
  return html||'<div class="portal-card" style="text-align:center;color:var(--text3);">'+t('eg_gosterilecek_yok')+'</div>';
}
function egRenderSiniflar(el){
  if(!EG.siniflar.length){el.innerHTML='<div class="portal-card" style="text-align:center;color:var(--text3);">'+t('eg_sinif_yok')+'</div>';return;}
  el.innerHTML=[...EG.siniflar].sort((a,b)=>(a.durum==='pasif')-(b.durum==='pasif')||a.ad.localeCompare(b.ad,'tr')).map(si=>{
    const ogler=EG.ogrenciler.map(o=>({o,k:(o.siniflar||[]).find(x=>x.id===si.id)})).filter(x=>x.k&&x.k.kayitli&&!egPasifMi(x.o,x.k)).sort((a,b)=>egAdSirala(a.o,b.o)); // sınıf listesinde pasif öğrenciler gösterilmez
    const aktifSayi=ogler.filter(x=>!egPasifMi(x.o,x.k)&&!x.o.asistan).length;
    const acik=!!EG_ACIK[si.id];
    const ortak=(si.egitmenAdlari||[]).filter(a=>a!==EG.egitmen.ad);
    return `<div class="odeme-sinif-grup" style="--grup-renk:${egSinifRenk(si.id)};${si.durum==='pasif'?'opacity:.7;':''}">
      <div class="odeme-sinif-baslik" onclick="EG_ACIK['${si.id}']=!EG_ACIK['${si.id}'];egRender()">
        <div style="flex:1;min-width:0;"><div class="odeme-sinif-adi">${egEsc(si.ad)}</div>
          <div style="font-size:12px;color:var(--text2);margin-top:2px;">${egEsc(si.gun||'')} ${egEsc(si.saat||'')} · ${aktifSayi} ${t('eg_aktif_ogrenci')}${ortak.length?' · '+t('eg_birlikte')+': '+egEsc(ortak.join(', ')):''}</div></div>
        ${si.durum==='pasif'?'<span class="badge badge-gray">'+t('eg_kapali')+'</span>':`<button class="btn btn-cyan btn-sm" onclick="event.stopPropagation();egYoklamaAc('${si.id}')">✓ ${t('eg_yoklama')}</button>`}<span class="eg-chev ${acik?'acik':''}">⌄</span></div>
      ${acik?'<div style="padding:2px 12px 12px;">'+(ogler.length?ogler.map(({o,k})=>`<div class="eg-ogsatir ${egCins(o)}">${egAvatar(o)}<div style="flex:1;min-width:0;">${egAd(o)}${egTelHtml(o)}</div>${egDurumRozet(o,k)}</div>`).join(''):'<div style="font-size:12px;color:var(--text3);">'+t('eg_kayitli_yok')+'</div>')+'</div>':''}
    </div>`;
  }).join('');
}

// ── Gelir: yalnızca kendi payı, dönem dönem (geçmiş ve gelecek) ──
// Eğitmenin özel ders payı: ay bazlı, paket tutarı + kendi yüzdesi + payı (yalnız kendi paketleri)
let EG_OZEL_AY=null;
function egOzelAyDegis(d){
  const og=EG.ozelGelir;if(!og)return;
  const dt=new Date((EG_OZEL_AY||egBugun().slice(0,7))+'-01T00:00:00');dt.setMonth(dt.getMonth()+d);
  EG_OZEL_AY=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0');egRender();
}

// Eğitmen Gelir: dönem ödeme durumu (sunucu functions/eg-odeme.js ile aynı alanlar)
function egDonemDurumHtml(d){
  if(!d||(EG.egitmen&&EG.egitmen.basEgitmen)||!(d.pay>0))return '';
  const para=n=>Math.abs(n||0).toLocaleString(LC())+' ₺';
  let gun='';try{const x=new Date(d.bitis+'T00:00:00');x.setDate(x.getDate()+1);gun=x.toLocaleDateString(LC(),{day:'numeric',month:'long'});}catch(e){}
  let h='';
  if(d.durum==='odendi')h=`<span class="eg-dd eg-dd-ok">✓ ${t('eg_odendi')}</span>`;
  else if(d.durum==='bekliyor')h=`<span class="eg-dd eg-dd-bek">${t('eg_odeme_bekliyor')}</span><span class="eg-dd-gun">${t('eg_odeme_gunu')}: ${gun}</span>`;
  else if(gun)h=`<span class="eg-dd-gun">${t('eg_odeme_gunu')}: ${gun}</span>`;
  let f='';
  if(d.durum==='odendi'&&typeof d.fark==='number'&&Math.abs(d.fark)>=1){
    f=`<div class="eg-dd-fark">⚠ ${t('eg_fark_baslik')}: ${t('eg_odenen')} ${para(d.odenen)} → ${t('eg_simdi')} ${para(d.pay)}. ${t(d.fark>0?'eg_fark_eksik':'eg_fark_fazla').replace('{n}',para(d.fark))}</div>`;
  }
  return `<div class="eg-dd-satir">${h}</div>${f}`;
}
function egOzelGelirHtml(){
  const og=EG.ozelGelir;if(!og)return '';
  const para=n=>(n||0).toLocaleString(LC())+' ₺';
  const buAy=egBugun().slice(0,7);
  const ay=EG_OZEL_AY||buAy;
  const enEski=og.aylar.length?og.aylar[og.aylar.length-1].ay:buAy;
  const g=og.aylar.find(x=>x.ay===ay)||{tutar:0,pay:0,satirlar:[]};
  const ayAd=new Date(ay+'-01T00:00:00').toLocaleDateString(LC(),{month:'long',year:'numeric'});
  const fmtT=ts=>{try{return new Date(ts+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'});}catch(e){return ts;}};
  return `<div style="font-size:12px;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin:18px 0 8px;">🎓 ${t('eg_ozel_payim')}</div>
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
      <button class="btn btn-ghost btn-sm" ${ay<=enEski?'disabled':''} onclick="egOzelAyDegis(-1)">‹</button>
      <div style="font-size:14px;font-weight:600;">${ayAd}</div>
      <button class="btn btn-ghost btn-sm" ${ay>=buAy?'disabled':''} onclick="egOzelAyDegis(1)">›</button>
    </div>
    <div class="portal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-size:13px;color:var(--text2);">${t('eg_paket_tutari')}</span><span style="font-weight:600;">${para(g.tutar)}</span></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;border-top:1px solid var(--border2);padding-top:8px;"><span style="font-weight:700;">${egEsc(EG.egitmen.ad||'')} (%${og.pct})</span><span style="font-size:18px;font-weight:700;color:var(--green);">${para(g.pay)}</span></div>
    </div>
    ${g.satirlar.map(x=>`<div class="portal-card" style="padding:10px 14px;"><div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:13.5px;">${egEsc(x.ogrenci)}</div><div style="font-size:11.5px;color:var(--text3);">${fmtT(x.tarih)} · ${para(x.tutar)}</div></div><div style="font-weight:700;color:var(--green);">${para(x.pay)}</div></div></div>`).join('')}`;
}
function egRenderGelir(el){
  const g=EG.gelir;
  const ozelH=egOzelGelirHtml();
  if(!g||!(g.siniflar||[]).length){el.innerHTML=ozelH||('<div class="portal-card" style="text-align:center;color:var(--text3);">'+t('eg_gelir_yok')+'</div>');return;}
  const tumIdx=g.siniflar.flatMap(k=>k.donemler.map(d=>d.i-k.guncelIdx));
  const min=Math.min(...tumIdx),max=Math.max(...tumIdx);
  EG_GELIR_OFS=Math.max(min,Math.min(max,EG_GELIR_OFS));
  const ofs=EG_GELIR_OFS;
  const etiket=ofs===0?t('eg_bu_donem'):(ofs>0?ofs+' '+t('eg_donem_sonra'):(-ofs)+' '+t('eg_donem_once'));
  const satirlar=g.siniflar.map(k=>({k,d:k.donemler.find(x=>x.i===k.guncelIdx+ofs)})).filter(x=>x.d);
  const toplam=satirlar.reduce((s,x)=>s+(x.d.pay||0),0);
  const fmtTarih=ts=>{try{return new Date(ts+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'});}catch(e){return ts;}};
  const para=n=>(n||0).toLocaleString(LC())+' ₺';
  el.innerHTML=`
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
      <button class="btn btn-ghost btn-sm" ${ofs<=min?'disabled':''} onclick="EG_GELIR_OFS--;egRender()">‹</button>
      <div style="font-size:14px;font-weight:600;">${etiket}</div>
      <button class="btn btn-ghost btn-sm" ${ofs>=max?'disabled':''} onclick="EG_GELIR_OFS++;egRender()">›</button>
    </div>
    <div class="portal-card" style="background:linear-gradient(135deg,var(--greenbg),transparent);border-color:#34d39940;">
      <div style="font-size:11px;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;">${t('eg_toplam_payim')}</div>
      <div style="font-size:28px;font-weight:700;color:var(--green);margin-top:4px;">${para(toplam)}</div>
      ${ofs>0?`<div style="font-size:11px;color:var(--text3);margin-top:4px;">${t('eg_tahmini')}</div>`:''}
    </div>
    ${satirlar.map(({k,d})=>`<div class="portal-card"><div style="display:flex;align-items:center;gap:8px;">
      <div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:14px;">${egEsc(k.ad)}</div>
      <div style="font-size:11.5px;color:var(--text3);margin-top:2px;">${d.i+1}. ${t('eg_donem')} · ${fmtTarih(d.bas)} – ${fmtTarih(d.bitis)}</div></div>
      <div style="font-weight:700;color:${d.pay>0?'var(--green)':'var(--text3)'};">${para(d.pay)}</div></div>${egDonemDurumHtml(d)}</div>`).join('')}
    ${ozelH}
    <div style="font-size:11px;color:var(--text3);line-height:1.5;margin-top:4px;">${t('eg_gelir_not')}${g.guncelleme?' '+t('eg_son_guncelleme')+': '+new Date(g.guncelleme).toLocaleDateString(LC(),{day:'numeric',month:'long'}):''}</div>`;
}


// ── Eğitmen yoklaması: yönetim panelindeki yoklama ekranının aynısı; sunucu üzerinden, yalnızca bugün ve geçmiş ──
let EG_YOK={sinifId:null,tarihler:[]};
async function egYoklamaAc(sinifId){
  EG_YOK.sinifId=sinifId;
  const si=EG.siniflar.find(x=>x.id===sinifId);
  document.getElementById('m-kayit-islem-title').textContent=(si?si.ad:'')+' — '+t('eg_yoklama');
  document.getElementById('m-kayit-islem-content').innerHTML='<div style="padding:24px 0;text-align:center;color:var(--text3);">…</div>';
  openModal('m-kayit-islem');
  try{const d=await egApi('e_yoklama_liste',{sinifId});EG_YOK.tarihler=d.tarihler||[];egYoklamaListeCiz();}
  catch(e){document.getElementById('m-kayit-islem-content').innerHTML='<div style="padding:20px 0;text-align:center;color:var(--red,#ff6b6b);">'+egEsc(e.message)+'</div>';}
}
const egYokTarihFmt=ts=>{try{return new Date(ts+'T00:00:00').toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});}catch(e){return ts;}};
function egYoklamaListeCiz(){
  const si=EG.siniflar.find(x=>x.id===EG_YOK.sinifId);
  document.getElementById('m-kayit-islem-title').textContent=(si?si.ad:'')+' — '+t('eg_yoklama');
  const bugun=egBugun();
  const h=EG_YOK.tarihler.map((x,i)=>{
    const g=x.gelenler.length,n=x.ogrenciler.length;
    return `<div class="card" style="padding:0;margin-bottom:8px;overflow:hidden;cursor:pointer;" onclick="egYoklamaGun(${i})"><div style="height:3px;background:${egSinifRenk(EG_YOK.sinifId)};"></div>
      <div style="display:flex;align-items:center;gap:8px;padding:12px 14px;"><div style="flex:1;min-width:0;"><div style="font-weight:600;font-size:14px;">${egYokTarihFmt(x.tarih)}${x.tarih===bugun?' <span style="font-size:11px;color:var(--cyan);">· '+t('bugun')+'</span>':''}</div>
      ${x.kaydeden?`<div style="font-size:11px;color:var(--text3);margin-top:2px;">📝 ${egEsc(x.kaydeden)}</div>`:''}</div>
      <span class="badge ${x.alindi?(g===n?'badge-green':'badge-amber'):'badge-gray'}">${x.alindi?g+'/'+n:t('yoklama_henuz_alinmadi')}</span><span class="chev-btn">›</span></div></div>`;
  }).join('');
  document.getElementById('m-kayit-islem-content').innerHTML=`<div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('eg_yoklama_not')}</div>`+(h||`<div style="text-align:center;color:var(--text3);padding:20px 0;">${t('eg_yoklama_yok')}</div>`);
}
function egYoklamaGun(i,duzenle){
  const x=EG_YOK.tarihler[i];if(!x)return;
  const si=EG.siniflar.find(s=>s.id===EG_YOK.sinifId);
  document.getElementById('m-kayit-islem-title').textContent=(si?si.ad:'')+' — '+egYokTarihFmt(x.tarih);
  const gelen=new Set(x.gelenler);
  const geri=`<button class="btn btn-ghost" style="width:100%;margin-top:8px;" onclick="egYoklamaListeCiz()">‹ ${t('eg_geri')}</button>`;
  if(x.alindi&&!duzenle){
    document.getElementById('m-kayit-islem-content').innerHTML=`<div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('eg_yoklama_alindi')}</div>
      ${x.kaydeden?`<div style="font-size:11.5px;color:var(--text2);margin:-6px 0 12px;">📝 ${egEsc(x.kaydeden)}</div>`:''}
      ${x.ogrenciler.map(og=>{const geldi=gelen.has(og.id);return `<div style="display:flex;align-items:center;gap:10px;padding:12px 10px;margin-bottom:7px;border-radius:var(--radius-sm);background:${geldi?'#34d39922':'#ff6b6b22'};border:1.5px solid ${geldi?'#34d399':'#ff6b6b'};">
        ${egAvatar(og)}<span style="flex:1;font-size:14px;font-weight:600;color:${geldi?'#34d399':'#ff6b6b'};">${egAd(og)}</span>
        <span style="width:26px;height:26px;border-radius:50%;background:${geldi?'#34d399':'#ff6b6b'};color:#0d0d14;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:800;flex-shrink:0;">${geldi?'✓':'✕'}</span></div>`;}).join('')}
      <button class="btn btn-ghost" style="width:100%;margin-top:10px;" onclick="egYoklamaGun(${i},true)">✎ ${t('duzenle')}</button>${geri}`;
    return;
  }
  document.getElementById('m-kayit-islem-content').innerHTML=`<div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('yoklama_al_aciklama')}</div>
    ${x.ogrenciler.map(og=>`<label class="eg-check-row" style="padding:11px 2px;"><input type="checkbox" class="egy-cb" value="${og.id}" ${gelen.has(og.id)?'checked':''}/>${egAvatar(og)}<span style="flex:1;">${egAd(og)}</span></label>`).join('')}
    <button class="btn btn-accent" style="width:100%;margin-top:14px;" id="egy-kaydet" onclick="egYoklamaKaydet(${i})">✓ ${t('yoklama_al_buton')}</button>${geri}`;
}
async function egYoklamaKaydet(i){
  const x=EG_YOK.tarihler[i];if(!x)return;
  const btn=document.getElementById('egy-kaydet');if(btn)btn.disabled=true;
  const gelenler=[...document.querySelectorAll('.egy-cb')].filter(c=>c.checked).map(c=>c.value);
  try{
    await egApi('e_yoklama_kaydet',{sinifId:EG_YOK.sinifId,tarih:x.tarih,gelenler});
    const d=await egApi('e_yoklama_liste',{sinifId:EG_YOK.sinifId});EG_YOK.tarihler=d.tarihler||[];
    const j=EG_YOK.tarihler.findIndex(z=>z.tarih===x.tarih);
    toastGoster('✓ '+t('yoklama_kaydedildi'));
    if(j>=0)egYoklamaGun(j);else egYoklamaListeCiz();
  }catch(e){alert(e.message);if(btn)btn.disabled=false;}
}

// ── Özel ders: yalnızca planlama ──
const egKalan=p=>(Number(p.toplamSaat)||0)-(Number(p.yapilanSaat)||0);
function egOgAdi(id){const o=EG.ozelOgrenciler.find(x=>x.id===id);return o?egAd(o):'—';}
function egBugun(){const d=new Date(Date.now()+ (new Date().getTimezoneOffset()*-60000));return d.toISOString().slice(0,10);}
function egTarihYaz(t){try{return new Date(t+'T00:00:00').toLocaleDateString(LC(),{weekday:'short',day:'numeric',month:'long'});}catch(e){return t;}}
function egSaatYaz(s){return s%1===0?String(s):Math.floor(s)+(LANG==='tr'||LANG==='ru'?',5':'.5');}
function egRenderOzel(el){
  const aktifPaketler=EG.paketler.filter(p=>egKalan(p)>0.0001);
  const bugun=egBugun();
  const gelecek=EG.seanslar.filter(x=>x.tarih>=bugun).sort((a,b)=>(a.tarih+a.saat).localeCompare(b.tarih+b.saat));
  const gecmis=EG.seanslar.filter(x=>x.tarih<bugun).sort((a,b)=>(b.tarih+b.saat).localeCompare(a.tarih+a.saat)).slice(0,15);
  const satir=(x,duzenlenebilir)=>`<div class="eg-ogsatir"><div style="flex:1;min-width:0;"><div>${egOgAdi(x.ogrenciId)}</div><div style="font-size:12px;color:var(--text3);">${egTarihYaz(x.tarih)} · ${egEsc(x.saat)} · ${egSaatYaz(x.sure)} ${t('eg_saat_kisa')}</div></div>
    ${x.dusuldu?'<span class="badge badge-green">'+t('eg_islendi')+'</span>':(duzenlenebilir?`<button class="btn btn-ghost btn-sm" onclick="egDersForm('${x.id}')">✎</button><button class="btn btn-danger btn-sm" onclick="egDersSil('${x.id}')">🗑</button>`:'<span class="badge badge-gray">'+t('eg_islenmedi')+'</span>')}</div>`;
  el.innerHTML=`
    <button class="btn" style="width:100%;padding:13px;background:var(--cyanbg,rgba(34,211,238,.14));color:var(--cyan);border:1px solid #22d3ee40;margin-bottom:14px;" onclick="egDersForm()" ${aktifPaketler.length?'':'disabled'}>＋ ${t('eg_ders_planla')}</button>
    ${aktifPaketler.length?'':'<div style="font-size:12px;color:var(--text3);margin:-6px 0 14px;">'+t('eg_aktif_paket_yok_ogr')+'</div>'}
    <div class="portal-card"><div style="font-weight:600;margin-bottom:6px;">${t('eg_paketlerim')}</div>${
      aktifPaketler.length?aktifPaketler.map(p=>`<div class="eg-ogsatir"><div style="flex:1;">${egOgAdi(p.ogrenciId)}</div><span style="font-size:13px;color:var(--text2);">${egSaatYaz(egKalan(p))} / ${egSaatYaz(p.toplamSaat)} ${t('eg_saat_kaldi')}</span></div>`).join(''):'<div style="font-size:12px;color:var(--text3);">'+t('eg_aktif_paket_yok')+'</div>'}</div>
    <div class="portal-card"><div style="font-weight:600;margin-bottom:6px;">${t('eg_planlanan')}</div>${gelecek.length?gelecek.map(x=>satir(x,true)).join(''):'<div style="font-size:12px;color:var(--text3);">'+t('eg_planlanmis_yok')+'</div>'}</div>
    ${gecmis.length?`<div class="portal-card"><div style="font-weight:600;margin-bottom:6px;">${t('eg_gecmis')}</div>${gecmis.map(x=>satir(x,false)).join('')}</div>`:''}`;
}
function egDersForm(id){
  EG_DUZENLE=id||null;
  const x=id?EG.seanslar.find(s=>s.id===id):null;
  const ogs=[...new Set(EG.paketler.filter(p=>egKalan(p)>0.0001).map(p=>p.ogrenciId))];
  document.getElementById('m-kayit-islem-title').textContent=x?t('eg_ders_duzenle'):t('eg_ders_planla');
  document.getElementById('m-kayit-islem-content').innerHTML=`
    <div class="field"><label>${t('lbl_ogrenci')}</label>${x?`<div class="eg-in">${egOgAdi(x.ogrenciId)}</div>`:`<select class="eg-in" id="egd-og">${ogs.map(i=>`<option value="${i}">${egOgAdi(i)}</option>`).join('')}</select>`}</div>
    <div class="field"><label>${t('eg_tarih')}</label><input class="eg-in" id="egd-tarih" type="date" min="${egBugun()}" value="${x?x.tarih:egBugun()}"/></div>
    <div style="display:flex;gap:10px;"><div class="field" style="flex:1;"><label>${t('eg_saat')}</label><input class="eg-in" id="egd-saat" type="time" step="900" value="${x?x.saat:'19:00'}"/></div>
      <div class="field" style="flex:1;"><label>${t('eg_sure')}</label><select class="eg-in" id="egd-sure">${[0.5,1,1.5,2,2.5,3].map(v=>`<option value="${v}" ${(x?x.sure:1)==v?'selected':''}>${egSaatYaz(v)}</option>`).join('')}</select></div></div>
    <div style="font-size:11px;color:var(--text3);margin:4px 0 12px;">${t('eg_ders_not')}</div>
    <div style="display:flex;gap:8px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')">${t('btn_iptal')}</button><button class="btn btn-purple" style="flex:1;" id="egd-kaydet" onclick="egDersKaydet()">${t('btn_kaydet')}</button></div>`;
  openModal('m-kayit-islem');
}
async function egDersKaydet(){
  const tarih=document.getElementById('egd-tarih').value,saat=document.getElementById('egd-saat').value,sure=parseFloat(document.getElementById('egd-sure').value);
  if(!tarih||!saat){alert(t('eg_tarih_saat_gir'));return;}
  const btn=document.getElementById('egd-kaydet');btn.disabled=true;
  try{
    if(EG_DUZENLE)await egApi('e_plan_duzenle',{id:EG_DUZENLE,tarih,saat,sure});
    else{const ogrenciId=document.getElementById('egd-og')?.value;if(!ogrenciId){alert(t('eg_ogrenci_sec'));btn.disabled=false;return;}await egApi('e_planla',{ogrenciId,tarih,saat,sure});}
    closeModal('m-kayit-islem');toastGoster('✓ '+t('eg_ders_kaydedildi'));
    await egVeriTazele();egRender();
  }catch(e){alert(e.message);btn.disabled=false;}
}
function egDersSil(id){
  confirm_(t('dersi_sil'),t('eg_ders_sil_aciklama'),async()=>{
    try{await egApi('e_plan_sil',{id});await egVeriTazele();egRender();toastGoster('✓ '+t('eg_ders_silindi'));}catch(e){alert(e.message);}
  });
}
setInterval(()=>{if(EG_TOKEN&&!document.hidden&&document.getElementById('egitmen-screen').style.display==='flex'&&!document.querySelector('.overlay.open')){egVeriTazele().then(()=>egRender()).catch(()=>{});}},60000);

// ── PORTAL — ÖĞRENCİ GİRİŞ SİSTEMİ ───────────────────
// Firestore: ogrenci_hesaplar/{ogrenciId} = {sifre, ilkGiris:bool}
// Firestore: ogrenci_notlar/{id} = {ogrenciId, ad, mesaj, tarih, okundu:bool}

// Login ekranı mod geçişi
function loginModeSet(mod){
  document.getElementById('login-admin-fields').style.display=mod==='admin'?'block':'none';
  document.getElementById('login-ogrenci-fields').style.display=mod==='ogrenci'?'block':'none';
  document.getElementById('login-egitmen-fields').style.display=mod==='egitmen'?'block':'none';
  document.getElementById('login-sub-text').textContent=mod==='admin'?t('yonetim_paneli'):(mod==='egitmen'?t('eg_panel'):t('ogrenci_portali'));
  document.getElementById('lmode-admin').classList.toggle('active',mod==='admin');
  document.getElementById('lmode-ogrenci').classList.toggle('active',mod==='ogrenci');
  document.getElementById('lmode-egitmen').classList.toggle('active',mod==='egitmen');
  document.getElementById('login-error').style.display='none';
}

function toggleOgSifreGoster(){
  const inp=document.getElementById('login-og-sifre');
  inp.type=inp.type==='password'?'text':'password';
}

// Portal oturum kontrolü
// Güvenli portal: tüm işlemler sunucu fonksiyonundan geçer (veritabanına doğrudan erişim yok)
const PORTAL_API='https://test-ortami-sunucu-fonksiyonu-yok.invalid/portal';
let PORTAL_TOKEN=null;
async function portalApi(islem,ekstra){
  let r;
  try{r=await fetch(PORTAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem,token:PORTAL_TOKEN,...(ekstra||{})})});}
  catch(e){throw new Error(t('srv_ag_hata'));}
  let d={};try{d=await r.json();}catch(e){}
  if(!r.ok){
    if(r.status===401&&d.oturum===false){portalOturumDustu();}
    const err=new Error(srvMsg(d.hata)||t('srv_islem_basarisiz')+' ('+r.status+')');err.durum=r.status;throw err;
  }
  return d;
}
function portalOturumDustu(){
  try{sessionStorage.removeItem('portal_token');localStorage.removeItem('portal_token');}catch(e){}
  PORTAL_TOKEN=null;PORTAL_OG_ID=null;
  location.reload();
}
// Sunucudan yalnızca bu öğrencinin verisi gelir; S'ye yerleştirilir
async function portalVeriYukle(){
  const d=await portalApi('veri');
  if(d.ilkGiris)return {ilkGiris:true};
  const g=guvenliDeger;
  for(const k of ['ogrenciler','siniflar','odemeler','yoklamalar','ozelPaketler','ozelSeanslar','ogrenciGecmisi','tatiller','egitmenler'])S[k]=(d[k]||[]).map(x=>g(x));
  S._portalNotlar=(d.notlarim||[]).map(x=>g(x));
  return {ilkGiris:false};
}
function portalLoginKontrol(){
  try{
    sessionStorage.removeItem('portal_og_id'); // eski biçim
    const tk=sessionStorage.getItem('portal_token')||localStorage.getItem('portal_token');
    if(tk){PORTAL_TOKEN=tk;document.getElementById('login-screen').style.display='none';return true;}
  }catch(e){}
  return false;
}
// Sayfa yenilenince / açılışta kayıtlı portal oturumunu sürdür
async function portalOturumBaslat(){
  try{
    const r=await portalVeriYukle();
    const og=S.ogrenciler[0];
    if(r.ilkGiris){portalIlkGirisAc('');return;}
    if(!og)throw new Error(t('srv_kayit_yok'));
    PORTAL_OG_ID=og.id;portalAc();
  }catch(e){portalOturumDustu();}
}
function portalIlkGirisAc(ad){
  document.body.classList.add('portal-modu');
  document.getElementById('login-screen').style.display='none';
  const ps=document.getElementById('portal-screen');ps.style.display='flex';
  document.getElementById('portal-ad').textContent=t('merhaba')+(ad?', '+ad:'')+'!';
  document.getElementById('portal-siniflar').textContent='';
  // Şifre belirlenmeden veri gösterilmez; pencere kapatılsa bile ekranda belirgin bir düğme kalır
  document.getElementById('portal-icerik').innerHTML='<div class="portal-card" style="text-align:center;padding:28px 18px;"><div style="font-size:34px;margin-bottom:8px;">🔑</div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">'+t('portal_devam_sifre')+'</div><div style="font-size:13px;color:var(--text3);margin-bottom:16px;line-height:1.5;">'+t('portal_devam_aciklama')+'</div><button class="btn" style="width:100%;padding:13px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalSifreDegistirModal(true)">'+t('sifre_belirle')+'</button></div>';
  document.querySelectorAll('.portal-tab-row,#portal-nav').forEach(e=>e.style.display='none');
  portalSifreDegistirModal(true);
}
setInterval(()=>{ // açık portalda veriyi tazele
  if(PORTAL_TOKEN&&PORTAL_OG_ID&&!document.hidden&&document.getElementById('portal-screen').style.display!=='none'){
    portalVeriYukle().then(r=>{if(!r.ilkGiris)renderPortalIcerik();}).catch(()=>{});
  }
},60000);

function demoGiris(){
  document.getElementById('demo-search').value='';
  demoAra('');
  const dm=document.getElementById('m-demo-sec');
  dm.style.display='flex';
  dm.style.zIndex='99999';
  document.body.style.overflow='hidden';
}
function demoOgrenciSec(ogId){
  closeModal('m-demo-sec');
  let og;
  if(!ogId){og={id:'__demo__',ad:'Demo',soyad:'Öğrenci',durum:'aktif'};if(!S.ogrenciler.find(o=>o.id==='__demo__'))S.ogrenciler.push(og);}
  else{og=S.ogrenciler.find(o=>o.id===ogId);if(!og)return;}
  document.body.classList.add('portal-modu');
  PORTAL_OG_ID=og.id;
  const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  document.getElementById('login-screen').style.display='none';
  const ps=document.getElementById('portal-screen');ps.style.display='flex';
  document.getElementById('portal-ad').textContent=t('merhaba')+', '+og.ad+' '+(og.soyad||'')+' 👋';
  document.getElementById('portal-siniflar').textContent=ogId?siniflar.map(s=>s.ad).join(' · '):t('portal_demo');
  portalTab('bilgiler');
}
async function portalLoginDene(){
  const girilenTel=document.getElementById('login-tel').value;
  const sifre=document.getElementById('login-og-sifre').value.trim();
  const errEl=document.getElementById('login-error');
  if(!girilenTel.trim()||!sifre){errEl.style.display='block';errEl.textContent=t('tel_sifre_zorunlu');return;}
  const btn=document.querySelector('#login-ogrenci-fields .btn');
  btn.disabled=true;btn.textContent=t('kontrol_ediliyor');
  try{
    const hatirla=!!document.getElementById('og-beni-hatirla')?.checked;
    const d=await portalApi('giris',{tel:girilenTel,sifre,hatirla});
    PORTAL_TOKEN=d.token;
    // "Beni hatırla": şifre değil, sunucuda süreli oturum anahtarı saklanır (60 gün); telefon numarası forma otomatik yazılır
    try{
      sessionStorage.removeItem('portal_token');localStorage.removeItem('portal_token');
      (hatirla?localStorage:sessionStorage).setItem('portal_token',d.token);
      if(hatirla)localStorage.setItem('portal_tel',girilenTel);else localStorage.removeItem('portal_tel');
    }catch(e){}
    document.getElementById('login-screen').style.display='none';
    if(d.ilkGiris){portalIlkGirisAc(d.ad);return;}
    const r=await portalVeriYukle();
    PORTAL_OG_ID=S.ogrenciler[0].id;
    portalAc();
  }catch(e){
    errEl.style.display='block';
    errEl.textContent=e.message||t('eg_giris_basarisiz');
    setTimeout(()=>errEl.style.display='none',5000);
    btn.disabled=false;btn.textContent=t('giris_yap');
  }
}

function portalAc(){
  document.body.classList.add('portal-modu');
  const og=S.ogrenciler.find(o=>o.id===PORTAL_OG_ID);
  if(!og)return;
  const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  document.getElementById('portal-ad').textContent=t('merhaba')+', '+og.ad+' '+( og.soyad||'')+'!';
  document.getElementById('portal-siniflar').textContent=siniflar.length?siniflar.map(s=>s.ad).join(' · '):t('portal_henuz_sinif_yok');
  document.getElementById('portal-screen').style.display='flex';
  portalTab('bilgiler');
  if(!PORTAL_TOKEN)portalIlkGirisSifreDegistirKontrol(og); // yalnız yönetici demo modunda
}

// İlk girişte şifre değiştirme isteği
async function portalIlkGirisSifreDegistirKontrol(og){
  // Yönetici demo modunda şifre belirleme istenmez (şifre kayıtları yalnızca sunucu fonksiyonu ve sahip tarafından okunur)
}

function portalCikis(){
  if(PORTAL_TOKEN){try{fetch(PORTAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem:'cikis',token:PORTAL_TOKEN}),keepalive:true});}catch(e){}}
  try{sessionStorage.removeItem('portal_token');localStorage.removeItem('portal_token');}catch(e){}
  PORTAL_TOKEN=null;PORTAL_OG_ID=null;
  document.getElementById('portal-screen').style.display='none';
  location.reload();
}

// Portal sekme geçişi
function portalTab(t){
  PORTAL_TAB=t;
  ['bilgiler','takvim','odemeler','yoklama','not'].forEach(tab=>{
    document.getElementById('ptab-'+tab).classList.toggle('active',tab===t);
  });
  try{var _pn=document.getElementById('portal-nav');if(_pn&&_pn.__nvWarm)_pn.__nvWarm();}catch(e){}
  renderPortalIcerik();
}

function renderPortalIcerik(){
  const el=document.getElementById('portal-icerik');
  const og=S.ogrenciler.find(o=>o.id===PORTAL_OG_ID);
  if(!og||!el)return;

  try{
    if(PORTAL_TAB==='bilgiler'){
      renderPortalBilgiler(el,og);
    } else if(PORTAL_TAB==='takvim'){
      renderPortalTakvim(el,og);
    } else if(PORTAL_TAB==='odemeler'){
      renderPortalOdemeler(el,og);
    } else if(PORTAL_TAB==='yoklama'){
      renderPortalYoklama(el,og);
    } else if(PORTAL_TAB==='not'){
      renderPortalNot(el,og);
    }
  }catch(e){
    console.error(e);
    el.innerHTML='<div class="portal-card" style="text-align:center;padding:22px;"><div style="font-size:14px;font-weight:600;margin-bottom:6px;">'+t('portal_bolum_yuklenemedi')+'</div><div style="font-size:12px;color:var(--text3);word-break:break-word;">'+String(e&&e.message||e).replace(/[<>&]/g,' ')+'</div></div>';
  }
}

function renderPortalBilgiler(el,og){
  const siniflar=S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===og.id));

  // Kayıt detayları (tip, paket durumu)
  const kayitDetaylari=siniflar.map(si=>{
    const kayit=(si.kayitlar||[]).find(k=>k.ogrenciId===og.id);
    return {si,kayit};
  });

  const cinsiyet=og.cinsiyet==='e'?t('erkek'):og.cinsiyet==='k'?t('kadin'):'—';
  const durum=(og.durum||'aktif')==='aktif'?t('filter_aktif'):t('filter_pasif');

  let html=`
    <div class="portal-card" style="background:linear-gradient(135deg,#a78bfa18,#a78bfa08);border-color:#a78bfa30;margin-bottom:14px;">
      <div style="display:flex;align-items:center;gap:14px;">
        <div>
          <div style="font-family:Fraunces,serif;font-size:20px;font-weight:600;">${og.ad} ${og.soyad||''}</div>
          <div style="font-size:12px;color:var(--text3);margin-top:2px;">${cinsiyet} · <span style="color:${durum===t('filter_aktif')?'var(--green)':'var(--text3)'};">${durum}</span></div>
        </div>
      </div>
    </div>

    <div class="portal-card" style="margin-bottom:12px;">
      <div style="font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:12px;">${t('iletisim')}</div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:18px;">📞</span>
          <div>
            <div style="font-size:11px;color:var(--text3);margin-bottom:1px;">${t('lbl_telefon')}</div>
            <div style="font-size:14px;font-weight:500;">${og.tel||'—'}</div>
          </div>
        </div>
      </div>
    </div>`;

  // Kayıtlı sınıflar
  if(siniflar.length){
    html+=`<div class="portal-card" style="margin-bottom:12px;">
      <div style="font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;margin-bottom:12px;">${t('kayitli_siniflar')}</div>
      ${kayitDetaylari.map(({si,kayit},idx)=>{
        const renk=RENK_BAR[idx%RENK_BAR.length];
        const tip=kayit?.tip==='paket'?t('paket'):t('tek_ders');
        const donduruldu=kayit?.donduruldu;
        return `<div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);">
          <div style="width:4px;height:40px;border-radius:2px;background:${renk};box-shadow:0 0 6px ${renk};flex-shrink:0;"></div>
          <div style="flex:1;min-width:0;">
            <div style="font-size:14px;font-weight:600;">${si.ad}</div>
            <div style="font-size:12px;color:var(--text3);margin-top:2px;">${si.gun} · ${si.saat}</div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <span class="badge ${donduruldu?'badge-gray':'badge-cyan'}" style="font-size:11px;">${donduruldu?t('donduruldu'):tip}</span>
          </div>
        </div>`;
      }).join('')}
    </div>`;
  } else {
    html+=`<div class="portal-card" style="margin-bottom:12px;text-align:center;padding:24px;">
      <div style="font-size:13px;color:var(--text3);">${t('henuz_sinif_kaydi_yok')}</div>
    </div>`;
  }

  // Not varsa göster
  if(og.not){
    html+=`<div class="portal-card" style="margin-bottom:12px;background:var(--amberbg);border-color:#fbbf2430;">
      <div style="font-size:11px;font-weight:600;color:var(--amber);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px;">${t('ogretmen_notu')}</div>
      <div style="font-size:13px;color:var(--text2);line-height:1.5;">${og.not}</div>
    </div>`;
  }

  html+=`<button class="btn" style="width:100%;padding:12px;background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="portalSifreDegistirModal()">🔑 ${t('sifre_degistir')}</button>`;

  el.innerHTML=html;
}

async function renderPortalOdemeler(el,og){
  const odemeler=S.odemeler.filter(o=>o.ogrenciId===og.id).sort((a,b)=>b.olusturma-a.olusturma);
  const toplam=odemeler.reduce((s,o)=>s+(o.tutar||0),0);
  const obHtml=''; // IBAN/QR ile ödeme alınmıyor: ödeme bilgileri kaldırıldı
  let html=`${obHtml}<div class="portal-card" style="background:linear-gradient(135deg,#a78bfa18,#a78bfa08);border-color:#a78bfa30;margin-bottom:14px;">
    <div style="font-size:11px;color:var(--text3);margin-bottom:2px;text-transform:uppercase;letter-spacing:.08em;">${t('toplam_odeme')}</div>
    <div style="font-family:Fraunces,serif;font-size:26px;font-weight:600;color:var(--purple);">${toplam.toLocaleString(LC())} ₺</div>
    <div style="font-size:12px;color:var(--text3);margin-top:2px;">${odemeler.length} ${t('kayit')}</div>
  </div>`;

  if(!odemeler.length){
    html+='<div class="empty" style="padding:32px 0;"><div class="empty-text">'+t('henuz_odeme_kaydi_yok')+'</div></div>';
  } else {
    html+=odemeler.map(od=>{
      const si=S.siniflar.find(s=>s.id===od.sinifId);
      return `<div class="portal-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span style="font-family:Fraunces,serif;font-size:19px;font-weight:600;color:var(--green);">${(od.tutar||0).toLocaleString(LC())} ₺</span>
          <span class="badge badge-amber" style="font-size:11px;">${od.yontem||'—'}</span>
        </div>
        <div style="font-size:12px;color:var(--text3);">${formatDate(od.tarih)}${od.aylar&&od.aylar.length?' · '+[...new Set(od.aylar.map(a=>ogDonemNoG(a,od.ogrenciId,od.sinifId)))].join(', '):''}</div>
        ${si?`<div style="font-size:11px;color:var(--purple);margin-top:4px;">${si.ad}</div>`:''}
        ${od.not?`<div style="font-size:12px;color:var(--text2);margin-top:4px;border-top:1px solid var(--border);padding-top:6px;">${od.not}</div>`:''}
      </div>`;
    }).join('');
  }

  el.innerHTML=html;
}

function renderPortalYoklama(el,og){
  const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));

  if(!siniflar.length){
    el.innerHTML='<div class="empty" style="padding:32px 0;"><div class="empty-text">'+t('henuz_sinif_kaydi_yok')+'</div></div>';
    return;
  }

  let html='';
  siniflar.forEach(si=>{
    const kayitlar=S.yoklamalar.filter(y=>y.sinifId===si.id&&y.ogrenciId===og.id);
    const tarihler=[...new Set(kayitlar.map(y=>y.tarih))].sort((a,b)=>b.localeCompare(a));

    // Son 30 gün katılım
    const son30=[];
    for(let i=29;i>=0;i--){
      const d=simdikiZaman();d.setDate(d.getDate()-i);
      son30.push(otTarihStr(d));
    }
    const gelenGunler=new Set(tarihler);
    const son30Katilim=son30.filter(t=>gelenGunler.has(t)).length;
    const pct=Math.round((son30Katilim/30)*100);
    const renk=pct>=70?'var(--green)':pct>=40?'var(--amber)':'var(--accent)';

    html+=`<div class="portal-card" style="margin-bottom:12px;">
      <div style="font-family:Fraunces,serif;font-size:16px;font-weight:600;margin-bottom:4px;">${si.ad}</div>
      <div style="font-size:11px;color:var(--text3);margin-bottom:12px;">${si.gun} · ${si.saat}</div>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:6px;">
        <div style="font-size:12px;color:var(--text2);">${t('son_30_gun_katilim')}</div>
        <div style="font-size:16px;font-weight:600;color:${renk};">${son30Katilim}/30</div>
      </div>
      <div class="portal-yoklama-bar"><div class="portal-yoklama-fill" style="width:${pct}%;background:${renk};box-shadow:0 0 8px ${renk};"></div></div>
      <div style="font-size:12px;color:var(--text3);margin-top:10px;">${t('toplam')} ${tarihler.length} ${t('ders_katilimi')}</div>
      ${tarihler.length?`<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:10px;">
        <div style="font-size:11px;color:var(--text3);margin-bottom:8px;text-transform:uppercase;letter-spacing:.08em;">${t('son_katilimlar')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">
          ${tarihler.slice(0,10).map(t=>{
            const d=new Date(t+'T00:00:00');
            return `<span class="badge badge-purple" style="font-size:10px;">${d.toLocaleDateString(LC(),{day:'numeric',month:'long'})}</span>`;
          }).join('')}
          ${tarihler.length>10?`<span class="badge badge-gray" style="font-size:10px;">+${tarihler.length-10}</span>`:''}
        </div>
      </div>`:''}
    </div>`;
  });

  el.innerHTML=html;
}

function renderPortalNot(el,og){
  el.innerHTML=`<div class="portal-card" style="margin-bottom:12px;">
    <div style="font-size:14px;font-weight:600;margin-bottom:4px;">${t('egitime_not_gonder')}</div>
    <div style="font-size:13px;color:var(--text2);margin-bottom:14px;line-height:1.5;">${t('not_gonder_aciklama')}</div>
    <div class="field" style="margin-bottom:12px;">
      <label>${t('mesajiniz')}</label>
      <textarea id="portal-not-metin" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px 14px;color:var(--text);font-family:DM Sans,sans-serif;font-size:14px;outline:none;resize:none;height:110px;" placeholder="${t('mesajinizi_yazin')}"></textarea>
    </div>
    <button class="btn" style="width:100%;padding:13px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalNotGonder('${og.id}','${og.ad} ${og.soyad||''}')">${t('gonder')}</button>
  </div>
  <div id="portal-onceki-notlar"></div>`;

  // Önceki notları yükle (sayfalama dahil, 300 sınırı yok)
  (PORTAL_TOKEN?Promise.resolve(S._portalNotlar||[]):fsTumBelgeler('ogrenci_notlar'))
    .then(tumNotlar=>{
      const notlar=tumNotlar
        .filter(n=>n.ogrenciId===og.id)
        .sort((a,b)=>b.olusturma-a.olusturma).slice(0,10);
      const notEl=document.getElementById('portal-onceki-notlar');
      if(!notEl)return;
      if(!notlar.length){notEl.innerHTML='';return;}
      notEl.innerHTML=`<div class="sec-title" style="margin-bottom:8px;">${t('gonderilen_notlar')}</div>`+
        notlar.map(n=>`<div class="portal-not-item">
          <div style="font-size:13px;margin-bottom:4px;">${waHtmlEsc(n.mesaj)}</div>
          <div style="font-size:11px;color:var(--text3);">${formatDate(n.tarih)}</div>
        </div>`).join('');
    }).catch(()=>{});
}

async function portalNotGonder(ogId,ad){
  const metin=document.getElementById('portal-not-metin')?.value.trim();
  if(!metin){alert(t('mesaj_bos_olamaz'));return;}
  const btn=document.querySelector('#portal-icerik .btn');
  if(btn){btn.disabled=true;btn.textContent=t('gonderiliyor');}
  try{
    if(PORTAL_TOKEN){
      await portalApi('not',{mesaj:metin});
      await portalVeriYukle();
    }else{
      await db.collection('ogrenci_notlar').add({
        ogrenciId:ogId,ad,mesaj:metin,
        tarih:bugunTarih(),olusturma:Date.now(),okundu:false
      });
    }
    toastGoster('✓ '+t('notunuz_iletildi'));
    document.getElementById('portal-not-metin').value='';
    renderPortalIcerik(); // listeyi tazele
  }catch(e){
    alert(t('gonderilemedi')+': '+e.message);
    if(btn){btn.disabled=false;btn.textContent=t('gonder');}
  }
}

// Portal şifre değiştir
function portalSifreDegistirModal(ilkGiris=false){
  const mesaj=ilkGiris
    ?t('ilk_giris_mesaj')
    :t('yeni_sifre_gir_mesaj');

  const html=`<div style="font-size:13px;color:var(--text2);margin-bottom:16px;">${mesaj}</div>
    ${(!ilkGiris&&PORTAL_TOKEN)?`<div class="field"><label>${t('mevcut_sifre')}</label><input id="ps-eski" type="password" autocomplete="current-password" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px 14px;color:var(--text);font-size:15px;"/></div>`:''}
    <div class="field"><label>${t('yeni_sifre')}</label><input id="ps-yeni" type="password" placeholder="${t('en_az_6')}" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px 14px;color:var(--text);font-family:DM Sans,sans-serif;font-size:15px;outline:none;"/></div>
    <div class="field"><label>${t('tekrar')}</label><input id="ps-tekrar" type="password" placeholder="${t('tekrar_girin')}" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px 14px;color:var(--text);font-family:DM Sans,sans-serif;font-size:15px;outline:none;"/></div>
    <div style="display:flex;gap:8px;margin-top:16px;">
      ${!ilkGiris?`<button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')" data-i18n="btn_iptal">İptal</button>`:''}
      <button class="btn" style="flex:1;padding:13px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalSifreKaydet(${ilkGiris})" data-i18n="btn_kaydet">Kaydet</button>
    </div>`;

  document.getElementById('m-kayit-islem-title').textContent=ilkGiris?t('sifre_belirle'):t('sifre_degistir');
  document.getElementById('m-kayit-islem-content').innerHTML=html;
  openModal('m-kayit-islem');
  setTimeout(()=>document.getElementById('ps-yeni')?.focus(),300);
}

async function portalSifreKaydet(ilkGiris){
  const yeni=document.getElementById('ps-yeni')?.value.trim();
  const tekrar=document.getElementById('ps-tekrar')?.value.trim();
  if(!yeni||yeni.length<6){alert(t('en_az_6_uyari'));return;}
  if(yeni!==tekrar){alert(t('sifreler_eslesmiyor'));return;}
  try{
    if(PORTAL_TOKEN){
      await portalApi('sifre',{yeni,eski:document.getElementById('ps-eski')?.value||''});
      closeModal('m-kayit-islem');
      toastGoster('✓ '+t('sifre_guncellendi'));
      if(ilkGiris){document.querySelectorAll('.portal-tab-row,#portal-nav').forEach(e=>e.style.display='');const r=await portalVeriYukle();PORTAL_OG_ID=S.ogrenciler[0].id;portalAc();}
      return;
    }
    // Yönetici demo modu (gerçek öğrenci hesabı değiştirilmez)
    closeModal('m-kayit-islem');
    toastGoster(t('portal_demo_sifre'));
  }catch(e){alert(t('hata')+': '+e.message);}
}

// ── Admin — Öğrenci Notları Bildirimleri ───────────────

// ── ÖDEME ONAY SİSTEMİ ──────────────────────────────────
// Ödeme düzenleme/silme doğrudan uygulanmaz: onay_talepleri/{id} olarak kaydedilir; talebi açan dışındaki
// bir yönetici (ödeme yetkisi olan) Bildirimler > Onay Bildirimleri'nden onaylar ya da reddeder.
// NOT: Bu uygulama düzeyinde bir kontroldür; veritabanı kuralları yalnızca "kendi talebini onaylayamaz" kuralını da uygular.
let ONAY_LISTE=[],ONAY_TUM=false;
function onayKendiEposta(){try{return (AUTH.idToken?yetkiJwtEposta(AUTH.idToken):'')||String(AUTH.email||'').toLowerCase();}catch(e){return String(AUTH.email||'').toLowerCase();}}
const onayTL=v=>(Number(v)||0).toLocaleString(LC())+' ₺';
const ONAY_ALANLAR=[
  {k:'ogrenciId',a:'onay_a_ogrenci',f:v=>{const o=S.ogrenciler.find(x=>x.id===v);return o?o.ad+' '+(o.soyad||''):'?';}},
  {k:'sinifId',a:'onay_a_sinif',f:v=>{const x=S.siniflar.find(y=>y.id===v);return x?x.ad:'?';}},
  {k:'tutar',a:'onay_a_tutar',f:onayTL},
  {k:'tarih',a:'onay_a_tarih',f:v=>v?formatDate(v):'—'},
  {k:'yontem',a:'onay_a_yontem',f:v=>v||'—'},
  {k:'aylar',a:'onay_a_aylar',f:v=>(Array.isArray(v)&&v.length)?v.map(m=>{const x=/^d(\d+)$/.exec(m);return x?'Sınıf dönemi '+(parseInt(x[1],10)+1):ayLabel(m);}).join(', '):'—',eq:(x,y)=>JSON.stringify(x||[])===JSON.stringify(y||[])},
  {k:'not',a:'onay_a_not',f:v=>v||'—',eq:(x,y)=>String(x||'')===String(y||'')},
  {k:'odTip',a:'onay_a_odtip',f:v=>v==='tekders'?'Tek ders':(v==='aylik'?'Aylık paket':'—'),eq:(x,y)=>String(x||'aylik')===String(y||'aylik')},
  {k:'dersSayisiOzel',a:'onay_a_adet',f:v=>v?String(v):'—',eq:(x,y)=>(x||0)===(y||0)},
  {k:'hediye',a:'onay_a_hediye',f:v=>v?'Evet':'Hayır',eq:(x,y)=>!!x===!!y},
];
function onayFarklar(eski,yeni){
  const r=[];
  for(const al of ONAY_ALANLAR){
    const eq=al.eq||((x,y)=>String(x??'')===String(y??''));
    if(!eq(eski[al.k],yeni[al.k]))r.push({ad:t(al.a),eski:al.f(eski[al.k]),yeni:al.f(yeni[al.k])});
  }
  return r;
}
function onayOdemeOzet(od){return [onayTL(od.tutar),od.tarih?formatDate(od.tarih):null,od.yontem||null,(od.aylar&&od.aylar.length)?od.aylar.map(m=>{const x=/^d(\d+)$/.exec(m);if(!x)return ayLabel(m);const z=ogDonemZinciri(od.ogrenciId,od.sinifId).harita[m];return z?'Öğrenci dönemi '+z.no:'Sınıf dönemi '+(parseInt(x[1],10)+1);}).join(', '):null,od.not||null].filter(Boolean).join(' · ');}
async function onayTalepGonder(tip,od,yeni){
  try{
    if(!(await onayGerekliMi(tip))){ // onay kapalı: ödeme silme/düzenleme hemen uygulanır
      const ben=onayKendiEposta(),ek={talepEden:ben,onaylayan:ben,onaysiz:true};
      const og0=S.ogrenciler.find(o=>o.id===od.ogrenciId),si0=S.siniflar.find(x=>x.id===od.sinifId);
      if(tip==='odeme_sil'){
        await db.collection('odemeler').doc(od.id).delete();
        S.odemeler=S.odemeler.filter(o=>o.id!==od.id);
        await ogrenciOlayEkle(od.ogrenciId,od.sinifId,si0?si0.ad:'?','odeme_silindi',null,null,{...ek,ozet:onayOdemeOzet(od)+(od.iade?' · ↩ '+onayTL(od.iade.tutar):'')});
      }else{
        await db.collection('odemeler').doc(od.id).update(yeni);
        const i=S.odemeler.findIndex(o=>o.id===od.id);
        if(i>=0)S.odemeler[i]={...S.odemeler[i],...yeni,id:od.id};
        await ogrenciOlayEkle(yeni.ogrenciId||od.ogrenciId,yeni.sinifId||od.sinifId,si0?si0.ad:'?','odeme_duzenlendi',null,null,{...ek,detay:onayFarklar(od,yeni)});
      }
      _poll('odemeler');try{renderAll();}catch(_){}
      _ONAYSIZ=Date.now();
      return true;
    }
    const mevcut=(await fsTumBelgeler('onay_talepleri')).find(x=>x.durum==='bekliyor'&&x.odemeId===od.id);
    if(mevcut){showToast(t('onay_zaten'),'error');return false;}
    const og=S.ogrenciler.find(o=>o.id===od.ogrenciId),si=S.siniflar.find(x=>x.id===od.sinifId);
    const kayit={tip,odemeId:od.id,ogrenciId:od.ogrenciId||null,sinifId:od.sinifId||null,
      ogrenciAd:og?og.ad+' '+(og.soyad||''):'?',sinifAd:si?si.ad:'?',
      eski:JSON.parse(JSON.stringify(od)),yeni:yeni?JSON.parse(JSON.stringify(yeni)):null,
      farklar:tip==='odeme_duzenle'?onayFarklar(od,yeni):[],
      talepEden:onayKendiEposta(),talepZaman:Date.now(),durum:'bekliyor'};
    const r=await db.collection('onay_talepleri').add(kayit);
    ONAY_LISTE.push({...kayit,id:r.id});
    return true;
  }catch(e){showToast('Talep gönderilemedi: '+e.message,'error');return false;}
}
const ONAY_BASLIK_RENK={sinif_birlestir:'var(--purple)',ogrenci_tasi:'var(--cyan)',ogrenci_pasif:'var(--accent)',sinif_kapat:'var(--accent)',ozel_paket_sil:'var(--accent)',ozel_odeme_sil:'var(--accent)',gider_ayar:'var(--amber)'};
// ── ONAY AYARLARI (yalnızca yetkili kişi): işlem türü bazında onay gerekli mi? ──
const ONAY_AYAR_EPOSTA='fatihsametcakir@gmail.com';
const ONAY_TURLER=[
  {k:'odeme_duzenle',ad:'Ödeme düzenleme (grup)'},{k:'odeme_sil',ad:'Ödeme silme (grup)'},
  {k:'ozel_odeme_duzenle',ad:'Özel ders ödemesi düzenleme'},{k:'ozel_odeme_sil',ad:'Özel ders ödemesi silme'},{k:'ozel_paket_sil',ad:'Özel ders paketi silme'},
  {k:'ogrenci_pasif',ad:'Öğrenciyi pasife alma'},{k:'sinif_cikar',ad:'Öğrenciyi sınıftan çıkarma'},{k:'ogrenci_tasi',ad:'Öğrenci taşıma'},
  {k:'sinif_duzenle',ad:'Sınıf düzenleme'},{k:'sinif_kapat',ad:'Sınıf kapatma / yeniden açma'},
  {k:'gider_ayar',ad:'Kira / gider ayarları'},{k:'egitmen_duzenle',ad:'Eğitmen düzenleme'},
  {k:'sube_ayar',ad:'Şube ayarları'},{k:'studyo_ayar',ad:'Stüdyo ayarları'},{k:'ozel_studyo_ayar',ad:'Özel stüdyo ayarları'},{k:'dans_ayar',ad:'Dans türü ayarları'}
];
function onayAyarYetkili(){try{return onayKendiEposta()===ONAY_AYAR_EPOSTA;}catch(e){return false;}}
let _ONAYSIZ=0;
// Onay kapalı mı? (senkron okuma için önbellek; asıl karar işlem anında Firestore'dan verilir)
const ONAY_DOGRUDAN_METIN=''; // onay kapalıyken onayla ilgili hiçbir metin gösterilmez
let ONAY_KAPALI_ONBELLEK={};
function onayKapaliMi(tur){if(tur==='sinif_ac')tur='sinif_kapat';return ONAY_KAPALI_ONBELLEK[tur]===true;}
function onayBaslik(tur){return onayKapaliMi(tur)?'Emin misiniz?':t('onay_baslik');}
function onayAciklama(tur,anahtar){return onayKapaliMi(tur)?ONAY_DOGRUDAN_METIN:t(anahtar||'onay_gonderilecek');}
async function onayKapaliYukle(){try{const d=await db.collection('ayarlar').doc('onayAyarlari').get();ONAY_KAPALI_ONBELLEK=(d.exists&&d.data()&&d.data().kapali)||{};}catch(e){}}
setTimeout(()=>{try{onayKapaliYukle();}catch(e){}},5000);setInterval(()=>{try{if(!document.hidden)onayKapaliYukle();}catch(e){}},60000);

// Tüm cihazlarda ortak (Firestore ayarlar/onayAyarlari). Okunamazsa güvenli taraf: onay GEREKLİ.
async function onayGerekliMi(tur){
  try{
    if(tur==='sinif_ac')tur='sinif_kapat';
    const d=await db.collection('ayarlar').doc('onayAyarlari').get();
    ONAY_KAPALI_ONBELLEK=(d.exists&&d.data()&&d.data().kapali)||{};
    return !(d.exists&&d.data()&&d.data().kapali&&d.data().kapali[tur]===true);
  }catch(e){return true;}
}
function onayAyarAc(){
  if(!onayAyarYetkili()){showToast('Bu ayar yalnızca yetkili kişiye açık.','error');return;}
  const mevcut=document.getElementById('veri-kontrol');if(mevcut)mevcut.remove();
  const ov=document.createElement('div');ov.id='veri-kontrol';
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(8,8,14,.72);display:flex;align-items:flex-start;justify-content:center;padding:16px 14px;';
  ov.onclick=e=>{if(e.target===ov)ov.remove();};
  ov.innerHTML='<div style="background-color:var(--surface);border:2px solid #d9ac52b0;border-radius:var(--radius);width:100%;max-width:420px;height:min(640px,calc(100dvh - 32px));display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.6);">'
    +'<div style="padding:14px 16px 8px;border-bottom:1px solid #d9ac52a6;"><div style="font-family:Fraunces,serif;font-size:19px;font-weight:600;color:#d9ac52;">Onay Ayarları</div>'
    +'<div style="font-size:12px;color:var(--text2);margin-top:2px;">Açık: başka yöneticinin onayına gider. Kapalı: hemen uygulanır. Tüm cihazlarda geçerli.</div></div>'
    +'<div style="display:flex;gap:8px;padding:10px 14px 0;"><button class="btn btn-sm" style="flex:1;background:var(--greenbg);color:var(--green);border:1px solid #34d39950;" onclick="onayAyarTumu(true)">Tümünü AÇ</button><button class="btn btn-sm" style="flex:1;background:#ef444422;color:var(--red);border:1px solid #ef444450;" onclick="onayAyarTumu(false)">Tümünü KAPAT</button></div>'
    +'<div id="onay-ayar-liste" style="overflow-y:auto;padding:6px 14px;flex:1;min-height:0;display:flex;flex-direction:column;"><div style="color:var(--text3);font-size:13px;">Yükleniyor…</div></div>'
    +'<div style="padding:14px 14px 12px;border-top:1px solid var(--border2);"><button class="btn" style="width:100%;" onclick="document.getElementById(\'veri-kontrol\').remove()">Kapat</button></div></div>';
  document.body.appendChild(ov);ov.__acilis=Date.now();
  (async()=>{
    let kapali={};
    try{const d=await db.collection('ayarlar').doc('onayAyarlari').get();if(d.exists&&d.data()&&d.data().kapali)kapali=d.data().kapali;}catch(e){}
    const el=document.getElementById('onay-ayar-liste');if(!el)return;
    el.addEventListener('scroll',function(){el.__kay=Date.now();},{passive:true});
    el.innerHTML=ONAY_TURLER.map(x=>{
      const acik=kapali[x.k]!==true;
      return '<div style="display:flex;align-items:center;gap:8px;flex:none;min-height:48px;border-top:1px solid var(--border2);"><div style="flex:1;font-size:12.5px;color:var(--text);line-height:1.2;">'+x.ad+'</div>'
        +'<button class="btn btn-sm onay-ayar-btn" data-k="'+x.k+'" data-acik="'+(acik?1:0)+'" onclick="onayAyarDegistir(this)" style="width:80px;min-width:0;padding:3px 4px;font-size:11.5px;'+(acik?'background:var(--greenbg);color:var(--green);border:1px solid #34d39950;':'background:#ef444422;color:var(--red);border:1px solid #ef444450;')+'">'+(acik?'Onay AÇIK':'Onay KAPALI')+'</button></div>';
    }).join('');
  })();
}
// cssText'i baştan yazmak dokunma alanı betiğinin eklediği 'position:relative' ve --dkx/--dky'yi siliyordu: görünmez dokunma alanı (.dk::after) tüm pencereye yayılıp sonraki dokunuşları bu düğmeye çeviriyordu (Fatih 20 Aralık 15:13)
function onayBtnStilYaz(btn,acik){var p=btn.style.position,x=btn.style.getPropertyValue('--dkx'),y=btn.style.getPropertyValue('--dky');btn.style.cssText=onayAyarStil(acik);if(p)btn.style.position=p;if(x)btn.style.setProperty('--dkx',x);if(y)btn.style.setProperty('--dky',y);}
function onayAyarStil(acik){return 'width:80px;min-width:0;padding:3px 4px;font-size:11.5px;'+(acik?'background:var(--greenbg);color:var(--green);border:1px solid #34d39950;':'background:#ef444422;color:var(--red);border:1px solid #ef444450;');}
async function onayAyarTumu(acik){
  if(!onayAyarYetkili())return;
  const mesaj=acik?'Tüm işlemlerde onay AÇILSIN mı? (hepsi yeniden başka yöneticinin onayına gider)':'Tüm işlemlerde onay KAPATILSIN mı? (ödeme silme, taşıma, sınıf kapatma dahil hepsi onaysız, hemen uygulanır)';
  confirm_(acik?'Tümünü Aç':'Tümünü Kapat',mesaj,async()=>{
    try{
      const kapali={};
      if(!acik)ONAY_TURLER.forEach(x=>{kapali[x.k]=true;});
      await db.collection('ayarlar').doc('onayAyarlari').set({kapali,guncelleyen:onayKendiEposta(),zaman:Date.now()});
      ONAY_KAPALI_ONBELLEK=kapali;
      document.querySelectorAll('.onay-ayar-btn').forEach(btn=>{
        btn.dataset.acik=acik?'1':'0';btn.textContent=acik?'Onay AÇIK':'Onay KAPALI';
        onayBtnStilYaz(btn,acik);
      });
      showToast(acik?'Tüm onaylar açıldı':'Tüm onaylar kapatıldı','success');
    }catch(e){showToast('Kaydedilemedi: '+e.message,'error');}
  });
}
async function onayAyarDegistir(btn){
  if(!onayAyarYetkili())return;
  // Yanlışlıkla dokunma koruması (Fatih 20 Aralık 15:00: 'Kapat'a basınca alttaki onay açık/kapalı değişiyor'): pencere yeni açıldıysa, liste az önce kaydırıldıysa
  // ya da tıklama düğmenin üstünde değilse (kayan/yönlenen tıklama) yok sayılır
  try{
    const ov=document.getElementById('veri-kontrol'),li=document.getElementById('onay-ayar-liste'),ev=window.event;
    if(ov&&ov.__acilis&&Date.now()-ov.__acilis<900)return;
    if(li&&li.__kay&&Date.now()-li.__kay<400)return;
    if(ev&&ev.isTrusted&&typeof ev.clientX==='number'&&(ev.clientX||ev.clientY)){const r=btn.getBoundingClientRect();if(ev.clientX<r.left-1||ev.clientX>r.right+1||ev.clientY<r.top-1||ev.clientY>r.bottom+1)return;}
  }catch(_){}
  const k=btn.dataset.k,yeniAcik=btn.dataset.acik!=='1';
  const satirAd=((btn.parentElement.firstElementChild||{}).textContent||'').trim();
  confirm_(yeniAcik?L3('Onay Açılsın mı?','Turn Approval On?','Включить подтверждение?'):L3('Onay Kapatılsın mı?','Turn Approval Off?','Отключить подтверждение?'),satirAd+': '+(yeniAcik?L3('bu işlem başka yöneticinin onayına gidecek.','this action will need another manager\'s approval.','это действие потребует подтверждения другого администратора.'):L3('bu işlem artık onaysız, hemen uygulanacak.','this action will now apply immediately, without approval.','это действие будет применяться сразу, без подтверждения.')),function(){return onayAyarUygula(btn,k,yeniAcik);});
}
async function onayAyarUygula(btn,k,yeniAcik){
  btn.disabled=true;
  try{
    const d=await db.collection('ayarlar').doc('onayAyarlari').get();
    const kapali={...((d.exists&&d.data()&&d.data().kapali)||{})};
    if(yeniAcik)delete kapali[k];else kapali[k]=true;
    await db.collection('ayarlar').doc('onayAyarlari').set({kapali,guncelleyen:onayKendiEposta(),zaman:Date.now()});
    ONAY_KAPALI_ONBELLEK=kapali;
    btn.dataset.acik=yeniAcik?'1':'0';
    btn.textContent=yeniAcik?'Onay AÇIK':'Onay KAPALI';
    onayBtnStilYaz(btn,yeniAcik);
    showToast(yeniAcik?'Onay açıldı':'Onay kapatıldı — bu işlem artık hemen uygulanır','success');
  }catch(e){showToast('Kaydedilemedi: '+e.message,'error');}
  btn.disabled=false;
}
// Genel onay talebi: kritik bir işlem doğrudan yapılmaz; ONAY_ISLEM[islem] başka bir yönetici onaylayınca çalıştırılır.
async function onayIste(islem,hedefId,hedefAd,satirlar,farklar,args){
  try{
    if(!(await onayGerekliMi(islem))){ // bu işlem türü için onay kapalı: hemen uygulanır
      const h=ONAY_ISLEM[islem];if(!h)throw new Error('Bilinmeyen işlem: '+islem);
      const ben=onayKendiEposta();
      try{await h(JSON.parse(JSON.stringify(args||{})),{talepEden:ben,onaylayan:ben,onaysiz:true});}
      catch(e){if(e instanceof OnayGecersiz){showToast(t('onay_gecersiz'),'error');return false;}throw e;}
      _poll('ogrenciler');_poll('siniflar');_poll('odemeler');try{renderAll();}catch(_){}
      _ONAYSIZ=Date.now();onayGonderildiPopup();
      return true;
    }
    const anahtar=islem+':'+hedefId;
    const mevcut=(await fsTumBelgeler('onay_talepleri')).find(x=>x.durum==='bekliyor'&&x.anahtar===anahtar);
    if(mevcut){showToast(t('onay_zaten'),'error');return false;}
    await db.collection('onay_talepleri').add({tip:'genel',islem,anahtar,hedefAd:hedefAd||'',satirlar:satirlar||[],farklar:farklar||[],args:JSON.parse(JSON.stringify(args||{})),sube:SUBE.aktif||null,talepEden:onayKendiEposta(),talepZaman:Date.now(),durum:'bekliyor'});
    onayGonderildiPopup();
    return true;
  }catch(e){showToast('Talep gönderilemedi: '+e.message,'error');return false;}
}

// Onaya gönderildi pop-up'ı (tüm onay akışları): temaya uygun, ortada kart
function onayGonderildiPopup(){
  if(_ONAYSIZ&&Date.now()-_ONAYSIZ<5000){_ONAYSIZ=0;return;} // onay kapalıyken işlem direkt yapıldı: onaya gönderildi penceresi/yazısı yok
  try{
    document.querySelectorAll('.onay-pop-ov').forEach(e=>e.remove());
    const ov=document.createElement('div');ov.className='onay-pop-ov';
    ov.innerHTML='<div class="onay-pop"><div class="onay-pop-ikon">✓</div><div class="onay-pop-baslik">'+t('onay_pop_baslik')+'</div><div class="onay-pop-desc">'+t('onay_pop_desc')+'</div><button class="btn btn-accent onay-pop-btn" type="button">'+t('onay_pop_tamam')+'</button></div>';
    const kapat=()=>{ov.classList.remove('show');setTimeout(()=>ov.remove(),250);};
    ov.addEventListener('click',e=>{if(e.target===ov)kapat();});
    ov.querySelector('.onay-pop-btn').onclick=kapat;
    document.body.appendChild(ov);
    requestAnimationFrame(()=>requestAnimationFrame(()=>ov.classList.add('show')));
  }catch(e){showToast(t('onay_gonderildi'),'success');}
}
const onayMesaji=(m,tur)=>(tur&&onayKapaliMi(tur))?m:m+'\n\n'+t('onay_gonderilecek');
function onayDurumEtiket(d){return t('onay_d_'+d);}
// Eski kayıtlı onay metinlerinde "13. Dönem" / "13. Dönem (sınıf)" yazar: hepsi SINIF dönemidir → açıkça belirt
function onayDonemMetni(m){return String(m==null?'':m).replace(/(?<!dönemi )(\d+)\. Dönem(?: \(sınıf\))?/g,'Sınıf dönemi $1');}
function onayKartHtml(x,bekliyor){
  const ben=onayKendiEposta(),benim=x.talepEden===ben;
  const genel=x.tip==='genel';
  const baslik=genel?(x.islem==='kayit_silindi'?'🗑 '+(x.hedefAd||''):'📋 '+t('onay_i_'+x.islem)):(x.tip==='odeme_sil'?'🗑 '+t('onay_silme_talebi'):'✎ '+t('onay_duzenleme_talebi'));
  const renk=genel?(ONAY_BASLIK_RENK[x.islem]||'var(--amber)'):(x.tip==='odeme_sil'?'var(--accent)':'var(--amber)');
  let detay='';
  if(genel){
    detay=(x.satirlar||[]).map(z=>/^Açıklama: /.test(z)?`<div style="font-size:12.5px;color:var(--text);margin-top:4px;padding:6px 8px;border-left:3px solid var(--amber);background:var(--surface2);border-radius:var(--radius-sm);white-space:pre-line;">💬 ${waHtmlEsc(z.slice(10))}</div>`:`<div style="font-size:12.5px;color:var(--text2);margin-top:2px;">${waHtmlEsc(z)}</div>`).join('')+(x.farklar||[]).map(d=>`<div style="font-size:12.5px;color:var(--text2);margin-top:3px;">${waHtmlEsc(d.ad)}: <s style="opacity:.7;">${waHtmlEsc(onayDonemMetni(d.eski))}</s> → <b style="color:var(--text);">${waHtmlEsc(onayDonemMetni(d.yeni))}</b></div>`).join('');
  }else if(x.tip==='odeme_sil'){
    detay=ONAY_ALANLAR.filter(al=>al.k!=='ogrenciId'&&al.k!=='sinifId'&&al.f((x.eski||{})[al.k])!=='—').map(al=>`<div style="font-size:12.5px;color:var(--text2);margin-top:2px;">${t(al.a)}: <b style="color:var(--text);">${waHtmlEsc(al.f((x.eski||{})[al.k]))}</b></div>`).join('');
    if(x.eski&&x.eski.iade)detay+=`<div style="font-size:12px;color:var(--amber);margin-top:3px;">↩ ${onayTL(x.eski.iade.tutar)}</div>`;
  }else{
    detay=(x.farklar||[]).map(d=>`<div style="font-size:12.5px;color:var(--text2);margin-top:3px;">${waHtmlEsc(d.ad)}: <s style="opacity:.7;">${waHtmlEsc(d.eski)}</s> → <b style="color:var(--text);">${waHtmlEsc(d.yeni)}</b></div>`).join('');
  }
  const alt=bekliyor
    ?(benim
      ?`<div style="font-size:12px;color:var(--text3);margin-top:8px;">${t('onay_kendi')}</div><button class="btn btn-sm b-nt" style="width:100%;margin-top:6px;" onclick="onayKarar('${x.id}','geri')">${t('onay_geri_cek')}</button>`
      :`<div style="display:flex;gap:8px;margin-top:10px;"><button class="btn btn-sm b-ok" style="flex:1;" onclick="onayKarar('${x.id}','onayla')">✓ ${t('onay_onayla')}</button><button class="btn btn-sm b-no" style="flex:1;" onclick="onayKarar('${x.id}','reddet')">✕ ${t('onay_reddet')}</button></div>`)
    :`<div style="font-size:11.5px;color:var(--text3);margin-top:6px;">${onayDurumEtiket(x.durum)}${x.karar&&x.karar.kisi?' · '+waHtmlEsc(x.karar.kisi):''}</div>`;
  return `<div class="portal-not-item" style="--k:${renk};cursor:default;">
    <div style="display:flex;align-items:center;gap:8px;"><div style="font-size:13px;font-weight:600;flex:1;color:${renk};">${baslik}</div><span style="font-size:11px;color:var(--text3);">${new Date(x.talepZaman||0).toLocaleDateString(LC(),{day:'numeric',month:'long'})}</span></div>
    <div style="font-size:13.5px;font-weight:600;margin-top:4px;">${genel?(x.islem==='kayit_silindi'?'':waHtmlEsc(x.hedefAd||'')):waHtmlEsc(x.ogrenciAd||'?')+' · '+waHtmlEsc(x.sinifAd||'?')}</div>
    ${detay}
    <div style="font-size:11.5px;color:var(--text3);margin-top:6px;">${t('onay_isteyen')}: ${waHtmlEsc(x.talepEden||'?')}</div>
    ${alt}
  </div>`;
}
async function onayPanelHtml(){
  let liste=[];
  try{liste=await fsTumBelgeler('onay_talepleri');ONAY_LISTE=liste;}catch(e){liste=ONAY_LISTE;}
  const ben=onayKendiEposta();
  const hepsi=liste.filter(x=>x.durum==='bekliyor').sort((a,b)=>(b.talepZaman||0)-(a.talepZaman||0));
  const bekleyen=hepsi.filter(x=>x.talepEden!==ben),benimkiler=hepsi.filter(x=>x.talepEden===ben);
  const biten=liste.filter(x=>x.durum!=='bekliyor').sort((a,b)=>((b.karar&&b.karar.zaman)||b.talepZaman||0)-((a.karar&&a.karar.zaman)||a.talepZaman||0)).slice(0,ONAY_TUM?300:10);
  let h=bekleyen.length?bekleyen.map(x=>onayKartHtml(x,true)).join(''):`<div class="empty" style="padding:24px 0;"><div class="empty-text">${t('onay_yok')}</div></div>`;
  if(biten.length)h+=`<div style="font-size:12px;color:var(--text3);margin:14px 0 6px;">${t('onay_son')}</div>`+biten.map(x=>onayKartHtml(x,false)).join('')+(ONAY_TUM?'':`<button class="btn btn-sm btn-ghost" style="width:100%;margin-top:6px;" onclick="ONAY_TUM=true;bildirimlerAc()">${t('onay_tumu')}</button>`);
  return h;
}
// Çan > Bekleyen Onaylar: benim açtığım, henüz başkası tarafından karara bağlanmamış talepler
async function onayBekleyenlerimHtml(){
  let liste=[];
  try{liste=await fsTumBelgeler('onay_talepleri');ONAY_LISTE=liste;}catch(e){liste=ONAY_LISTE;}
  const ben=onayKendiEposta();
  const benimkiler=liste.filter(x=>x.durum==='bekliyor'&&x.talepEden===ben).sort((a,b)=>(b.talepZaman||0)-(a.talepZaman||0));
  if(!benimkiler.length)return `<div class="empty" style="padding:24px 0;"><div class="empty-text">${t('onay_bekleyen_yok')}</div></div>`;
  return benimkiler.map(x=>onayKartHtml(x,true)).join('');
}
// Çan > Onay Geçmişi: sonuçlanmış tüm talepler (onaylanan, reddedilen, geri çekilen, geçersiz), yeni → eski
async function onayGecmisiHtml(){
  let liste=[];
  try{liste=await fsTumBelgeler('onay_talepleri');ONAY_LISTE=liste;}catch(e){liste=ONAY_LISTE;}
  const biten=liste.filter(x=>x.durum!=='bekliyor').sort((a,b)=>((b.karar&&b.karar.zaman)||b.talepZaman||0)-((a.karar&&a.karar.zaman)||a.talepZaman||0)).slice(0,300);
  if(!biten.length)return `<div class="empty" style="padding:24px 0;"><div class="empty-text">${t('onay_gecmisi_yok')}</div></div>`;
  return biten.map(x=>onayKartHtml(x,false)).join('');
}
async function onayKarar(id,karar){
  try{
    const x=(await fsTumBelgeler('onay_talepleri')).find(z=>z.id===id);
    if(!x||x.durum!=='bekliyor'){bildirimlerAc();return;}
    const ben=onayKendiEposta(),benim=x.talepEden===ben,simdi=Date.now();
    if(karar==='geri'){
      if(!benim)return;
      await db.collection('onay_talepleri').doc(id).update({durum:'geri_cekildi',karar:{kisi:ben,zaman:simdi}});
      showToast(t('onay_geri_ok'),'success');bildirimlerAc();return;
    }
    if(benim){showToast(t('onay_kendi_yasak'),'error');return;}
    if(x.tip==='genel'&&x.sube&&SUBE.aktif&&x.sube!==SUBE.aktif){const b=(SUBE.liste.find(z=>z.id===x.sube)||{}).ad||x.sube;showToast(t('onay_sube_farkli')+' '+b,'error');return;}
    setSyncing(true);
    const ek={talepEden:x.talepEden,onaylayan:ben};
    if(karar==='reddet'){
      await db.collection('onay_talepleri').doc(id).update({durum:'reddedildi',karar:{kisi:ben,zaman:simdi}});
      if(x.tip!=='genel')await ogrenciOlayEkle(x.ogrenciId,x.sinifId,x.sinifAd,'odeme_talep_red',null,null,{...ek,ozet:(x.tip==='odeme_sil'?t('onay_silme_talebi'):t('onay_duzenleme_talebi'))+' · '+onayOdemeOzet(x.eski||{})});
      showToast(t('onay_red_ok'),'success');
    }else{
      if(x.tip==='genel'){
        const h=ONAY_ISLEM[x.islem];if(!h)throw new Error('Bilinmeyen işlem: '+x.islem);
        let gecersiz=false;
        try{await h(x.args,ek);}catch(e){if(e instanceof OnayGecersiz)gecersiz=true;else throw e;}
        await db.collection('onay_talepleri').doc(id).update({durum:gecersiz?'gecersiz':'onaylandi',karar:{kisi:ben,zaman:simdi}});
        if(gecersiz)showToast(t('onay_gecersiz'),'error');else{_poll('ogrenciler');_poll('siniflar');_poll('odemeler');renderAll();showToast(t('onay_ok_uygulandi'),'success');}
        setSyncing(false);bildirimlerAc();return;
      }
      // Talepten sonra ödeme değişmiş/silinmişse talep geçersizdir
      const guncel=(await fsTumBelgeler('odemeler')).find(o=>o.id===x.odemeId);
      if(!guncel||onayFarklar(x.eski,guncel).length){
        await db.collection('onay_talepleri').doc(id).update({durum:'gecersiz',karar:{kisi:ben,zaman:simdi}});
        showToast(t('onay_gecersiz'),'error');
      }else{
        if(x.tip==='odeme_sil'){
          await db.collection('odemeler').doc(x.odemeId).delete();
          S.odemeler=S.odemeler.filter(o=>o.id!==x.odemeId);
          await ogrenciOlayEkle(x.ogrenciId,x.sinifId,x.sinifAd,'odeme_silindi',null,null,{...ek,ozet:onayOdemeOzet(x.eski)+(x.eski.iade?' · ↩ '+onayTL(x.eski.iade.tutar):'')});
        }else{
          await db.collection('odemeler').doc(x.odemeId).update(x.yeni);
          const i=S.odemeler.findIndex(o=>o.id===x.odemeId);
          if(i>=0)S.odemeler[i]={...S.odemeler[i],...x.yeni,id:x.odemeId};
          await ogrenciOlayEkle(x.yeni.ogrenciId||x.ogrenciId,x.yeni.sinifId||x.sinifId,x.sinifAd,'odeme_duzenlendi',null,null,{...ek,detay:x.farklar||[]});
        }
        await db.collection('onay_talepleri').doc(id).update({durum:'onaylandi',karar:{kisi:ben,zaman:simdi}});
        _poll('odemeler');renderAll();
        showToast(t('onay_ok_uygulandi'),'success');
      }
    }
  }catch(e){showToast('İşlem başarısız: '+e.message,'error');}
  setSyncing(false);
  bildirimlerAc();
}
function adminNotifBaslat(){
  const btn=document.getElementById('notif-btn');
  if(!btn)return;
  btn.style.display='flex';
  setInterval(()=>{try{notifBadgeGuncelle();}catch(e){}},5000); // yeni ödeme/öğrenci hareketleri geldikçe rozet güncellensin

  _adminNotifUnsub=db.collection('ogrenci_notlar')
    .onSnapshot(snap=>{
      _NOTIF_N=snap.docs.filter(d=>!d.data().okundu).length;
      notifBadgeGuncelle();
    },err=>console.warn('notif',err));
  // Yeni (bekleyen) kayıt başvuruları da çanda sayılır
  try{db.collection('onay_talepleri').onSnapshot(snap=>{
    const ben=onayKendiEposta();
    ONAY_LISTE=snap.docs.map(d=>({...d.data(),id:d.id}));
    _NOTIF_O=ONAY_LISTE.filter(x=>x.durum==='bekliyor'&&x.talepEden!==ben).length;
    notifBadgeGuncelle();
  },err=>console.warn('notif-onay',err));}catch(e){}
  try{db.collection('kayit_basvurulari').onSnapshot(snap=>{
    _NOTIF_B=snap.docs.filter(d=>(d.data().durum||'beklemede')==='beklemede').length;
    notifBadgeGuncelle();
  },err=>console.warn('notif-kayit',err));}catch(e){}
}
let _NOTIF_N=0,_NOTIF_B=0,_NOTIF_O=0,BILDIRIM_TAB='notlar';
// ── Hareket bildirimleri (Ödemeler / Öğrenciler): herkese düşer, işlemi yapan hariç; okundu durumu her kullanıcıda ayrı ──
const BILDIRIM_BASLANGIC=Date.UTC(2026,10,28,13,40); // 28 Kas 2026 16:40 (TR): bundan önceki hareketler bildirimde gösterilmez
const BILDIRIM_OLAYLAR={odeme:['odeme_eklendi','ozel_odeme_eklendi'],ogrenci:['ogrenci_eklendi','pasif','aktif','dondur']};
function bildirimAnahtar(tab){return 'bgoruldu_'+tab+'_'+String(onayKendiEposta()||'').toLowerCase();}
function bildirimGoruldu(tab){
  try{const a=bildirimAnahtar(tab);let v=localStorage.getItem(a);if(v===null){localStorage.setItem(a,String(Date.now()));return Date.now();}return parseInt(v,10)||0;}catch(e){return Date.now();}
}
function bildirimGoruldu_isaretle(tab){try{localStorage.setItem(bildirimAnahtar(tab),String(Date.now()));}catch(e){}}
let BLD_LIM=60,BLD_ESKI=false;
function bildirimSubedeMi(g){
  if(!subeAktifMi())return true;
  try{
    if(g.sinifId&&(S_RAW.siniflar||[]).some(x=>x.id===g.sinifId))return S.siniflar.some(x=>x.id===g.sinifId);
    if(g.paketId&&(S_RAW.ozelPaketler||[]).some(x=>x.id===g.paketId))return S.ozelPaketler.some(x=>x.id===g.paketId);
    return S.ogrenciler.some(o=>o.id===g.ogrenciId);
  }catch(e){return true;}
}
function bildirimOlaylari(tab,sinirsiz){
  const ben=String(onayKendiEposta()||'').toLowerCase(),lim=BLD_ESKI?BILDIRIM_BASLANGIC:Math.max(Date.now()-14*86400000,BILDIRIM_BASLANGIC);
  const l=(S.ogrenciGecmisi||[]).filter(g=>BILDIRIM_OLAYLAR[tab].includes(g.olay)&&(g.olusturma||0)>lim&&String(g.kullanici||'').toLowerCase()!==ben&&bildirimSubedeMi(g))
    .sort((a,b)=>(b.olusturma||0)-(a.olusturma||0));
  return sinirsiz?l:l.slice(0,BLD_LIM);
}
function bildirimDahaEski(){BLD_ESKI=true;BLD_LIM+=60;try{bildirimlerAc(BILDIRIM_TAB);}catch(e){}}
function bildirimDahaEskiVarMi(tab){
  try{
    const ts=tab==='tumu'?['odeme','ogrenci']:[tab];let n=0;
    ts.forEach(x=>{n+=bildirimOlaylari(x,true).length;});
    if(n>BLD_LIM)return true;
    if(!BLD_ESKI){const _e=BLD_ESKI;BLD_ESKI=true;let m=0;ts.forEach(x=>{m+=bildirimOlaylari(x,true).length;});BLD_ESKI=_e;return m>n;}
  }catch(e){}
  return false;
}
function bildirimYeniSayi(tab){try{const g=bildirimGoruldu(tab);return bildirimOlaylari(tab).filter(x=>(x.olusturma||0)>g).length;}catch(e){return 0;}}
function bildirimHareketHtml(tab){
  const _tm=tab==='tumu',g0=_tm?0:bildirimGoruldu(tab),liste=_tm?bildirimOlaylari('odeme',true).concat(bildirimOlaylari('ogrenci',true)).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0)).slice(0,BLD_LIM):bildirimOlaylari(tab);
  if(!liste.length)return '<div class="empty" style="padding:24px 0;"><div class="empty-text">'+t('bld_yok')+'</div></div>';
  const bilgi={odeme_eklendi:['👥',L3('Grup dersi ödemesi eklendi','Group lesson payment added','Платёж за групповое занятие добавлен'),'var(--green)'],ozel_odeme_eklendi:['🎓',t('olay_ozel_odeme_eklendi'),'var(--cyan)'],ogrenci_eklendi:['🥳',t('olay_ogrenci_eklendi'),'var(--green)'],pasif:['⏸',t('olay_genel_pasif'),'var(--accent)'],dondur:['🥶',t('olay_dondur'),'var(--amber)'],aktif:['✅',t('olay_genel_aktif'),'var(--green)']};
  return liste.map(g=>{
    const og=S.ogrenciler.find(o=>o.id===g.ogrenciId),ad=og?(og.ad+' '+(og.soyad||'')).trim():'—';
    const b=bilgi[g.olay]||['•',g.olay,'var(--text3)'],yeni=(g.olusturma||0)>(_tm?bildirimGoruldu(g.olay.indexOf('odeme')>=0?'odeme':'ogrenci'):g0);
    const kim=g.kullanici?String(g.kullanici).split('@')[0]:'';
    const zaman=g.olusturma?new Date(g.olusturma).toLocaleString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):'';
    const tik=(g.olay.indexOf('odeme')>=0?'bildirimOdemeAc':'bildirimOgrenciAc')+"('"+g.id+"')";
    const _od=g.olay.indexOf('odeme')>=0,_ch=(_od&&g.ozet?String(g.ozet).split(' · '):[]).filter(Boolean);
    const _ti=_ch.findIndex(c=>c.indexOf('₺')>=0),_tutar=_ti>=0?_ch.splice(_ti,1)[0]:'';
    const _tip=g.olay==='ozel_odeme_eklendi'?L3('Özel Ders','Private','Частный'):L3('Grup Dersi','Group','Группа');
    const _hp=(m,c)=>'<span class="bld-hp'+(c?' bld-hp-r':'')+'">'+m+'</span>';
    let _h=_od?_hp(_tip,1):_hp(b[1],1);
    if(_od&&g.sinifAdi)_h+=_hp(waHtmlEsc(g.sinifAdi));
    _ch.forEach(c=>{_h+=_hp(waHtmlEsc(c));});
    let _hedEt='';
    if(g.olay==='odeme_eklendi'){ // hediye ödeme: paket mi (dönem) tek ders mi belirt
      const _o=g.odemeId?(S.odemeler||[]).find(x=>x.id===g.odemeId):null;
      const _hd=_o?!!_o.hediye:(_tutar&&parseFloat(String(_tutar).replace(/[^0-9]/g,''))===0);
      if(_hd){
        const _ders=_o&&_o.odTip==='tekders'?(parseInt(_o.dersSayisiOzel,10)||1):0;
        _hedEt='🎁 '+(_ders?L3('Hediye '+_ders+' Ders','Gift: '+_ders+(_ders>1?' Lessons':' Lesson'),'Подарок: '+_ders+' '+(_ders>1?'урока':'урок')):L3('Hediye Paket','Gift Package','Подарочный пакет'));
      }
    }
    if(g.odemeTarih&&g.odemeTarih>bugunTarih())_h+='<span class="bld-hp bld-hp-a">⏳ '+L3('İleri Tarihli','Future-Dated','Будущая дата')+'</span>';
    return `<div class="portal-not-item${yeni?' bld-yeni':''}" style="cursor:pointer;--k:${b[2]};" onclick="${tik}"><div class="bld-ust"><span class="bld-ik">${b[0]}</span><div class="bld-ad">${waHtmlEsc(ad)}</div>${_tutar?'<div class="bld-tutar">'+(_hedEt?'<span class="bld-hed">'+_hedEt+'</span>':'')+waHtmlEsc(_tutar)+'</div>':''}${yeni?'<span class="badge badge-purple" style="font-size:10px;flex:none;">'+t('yeni')+'</span>':''}</div><div class="bld-haplar">${_h}</div><div class="bld-alt">${zaman}${kim?' · '+waHtmlEsc(kim):''}</div></div>`;
  }).join('')+(bildirimDahaEskiVarMi(tab)?'<button class="btn b-nt bld-eski" onclick="bildirimDahaEski()">'+L3('Daha Eski Bildirimler','Older Notifications','Более ранние уведомления')+'</button>':'');
}
function odSaltOkunur(on){
  const m=document.getElementById('m-odeme');if(!m)return;
  m.classList.toggle('od-salt-okunur',!!on);
  const kayit=document.getElementById('btn-save-od'),sil=document.getElementById('od-edit-sil-row'),iptal=m.querySelector('.form-actions .btn-ghost');
  if(on){
    m.querySelectorAll('input,select,textarea').forEach(e=>{e.disabled=true;});
    if(kayit)kayit.style.display='none';if(sil)sil.style.display='none';if(iptal)iptal.textContent='Kapat';
    const bs=document.getElementById('m-odeme-title');if(bs)bs.textContent='Ödeme Detayı';
  }else{
    if(kayit)kayit.style.display='';if(iptal)iptal.textContent=t('btn_iptal');
  }
}
function bildirimOlay(gid){return (S.ogrenciGecmisi||[]).find(x=>x.id===gid);}
function bildirimDetayAc(baslik,html){document.getElementById('m-bld-detay-title').textContent=baslik;document.getElementById('m-bld-detay-content').innerHTML=html;openModal('m-bld-detay');}
function bildirimSatir(et,deg){return '<div style="display:flex;gap:8px;padding:7px 0;border-bottom:1px solid var(--border2);font-size:13px;"><span style="color:var(--text3);flex:0 0 38%;">'+et+'</span><span style="flex:1;font-weight:600;word-break:break-word;">'+deg+'</span></div>';}
function bildirimOdemeAc(gid){
  const g=bildirimOlay(gid);if(!g)return;
  if(g.olay==='ozel_odeme_eklendi'){bildirimOzelOdemeAc(g);return;}
  let od=g.odemeId?S.odemeler.find(o=>o.id===g.odemeId):null;
  if(!od){
    od=S.odemeler.filter(o=>o.ogrenciId===g.ogrenciId&&(!g.sinifId||o.sinifId===g.sinifId)&&(!g.odemeTarih||o.tarih===g.odemeTarih))
      .sort((a,b)=>Math.abs((a.olusturma||0)-(g.olusturma||0))-Math.abs((b.olusturma||0)-(g.olusturma||0)))[0];
  }
  if(!od){showToast('Ödeme kaydı bulunamadı (silinmiş ya da değiştirilmiş olabilir).','error');return;}
  openOdemeModal(od.ogrenciId,od.sinifId,od.id);
  odSaltOkunur(true);
}
function bdHero(emoji,renk,baslik,alt,sag){
  return '<div class="bd-hero" style="--bd-c:'+renk+';"><div class="bd-emoji">'+emoji+'</div><div style="flex:1;min-width:0;"><div class="bd-hero-baslik">'+baslik+'</div><div class="bd-hero-alt">'+alt+'</div></div>'+(sag||'')+'</div>';
}
function bdBilgi(ikon,et,deg){return '<div class="bd-bilgi"><span class="bd-bilgi-ikon">'+ikon+'</span><div style="min-width:0;flex:1;"><div class="bd-bilgi-et">'+et+'</div><div class="bd-bilgi-deg">'+deg+'</div></div></div>';}
function bildirimOzelOdemeAc(g){
  const og=S.ogrenciler.find(o=>o.id===g.ogrenciId),ad=og?(og.ad+' '+(og.soyad||'')).trim():'—';
  let paket=g.paketId?S.ozelPaketler.find(x=>x.id===g.paketId):null,od=null;
  if(paket)od=ozelPaketOdemeleri(paket).find(o=>o.id===g.odemeId)||null;
  if(!od)for(const pk of S.ozelPaketler.filter(x=>x.ogrenciId===g.ogrenciId)){const o=ozelPaketOdemeleri(pk).find(x=>!g.odemeTarih||x.tarih===g.odemeTarih);if(o){paket=pk;od=o;break;}}
  if(!od||!paket){showToast('Ödeme kaydı bulunamadı (silinmiş ya da değiştirilmiş olabilir).','error');return;}
  const tl=n=>(Number(n)||0).toLocaleString(LC())+' ₺',yontemAd={nakit:'💵 Nakit',kart:'💳 Kart',havale:'🏦 Havale/EFT'};
  const toplam=Number(paket.tutar)||0,odenen=ozelPaketOdenen(paket),kalan=Math.max(0,toplam-odenen),yuzde=toplam>0?Math.min(100,Math.round(odenen/toplam*100)):100;
  bildirimDetayAc('Özel Ders Ödemesi',
    bdHero('🎓','var(--cyan)',tl(od.tutar),waHtmlEsc(ad)+' · '+formatDateTamYil(od.tarih))+
    '<div class="bd-baslik">Ödeme</div><div class="bd-kart">'+bdBilgi('📅','Tarih',formatDateTamYil(od.tarih))+bdBilgi('💰','Yöntem',yontemAd[od.yontem]||od.yontem||'—')+'</div>'+
    '<div class="bd-baslik">Paket</div><div class="bd-kart"><div style="font-size:14px;font-weight:600;">'+fmtSaat(paket.toplamSaat)+' saatlik paket · '+tl(toplam)+'</div>'+
    '<div class="bd-bar"><div style="width:'+yuzde+'%;"></div></div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><span style="color:var(--green);font-weight:600;">Ödenen '+tl(odenen)+'</span><span style="color:'+(kalan>0?'var(--accent)':'var(--text3)')+';font-weight:600;">Kalan '+tl(kalan)+'</span></div></div>');
}
function bildirimOgrenciAc(gid){
  const g=bildirimOlay(gid);if(!g)return;
  const og=S.ogrenciler.find(o=>o.id===g.ogrenciId);
  if(!og){showToast('Öğrenci kaydı bulunamadı (silinmiş olabilir).','error');return;}
  const pasif=(og.durum||'aktif')!=='aktif';
  const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  const ad=(og.ad+' '+(og.soyad||'')).trim();
  const zaman=g.olusturma?new Date(g.olusturma).toLocaleString(LC(),{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
  const kim=g.kullanici?String(g.kullanici).split('@')[0]:'';
  const olay={ogrenci_eklendi:['🥳','Yeni öğrenci eklendi','var(--green)'],pasif:['⏸','Pasife alındı','var(--accent)'],dondur:['🥶','Kayıt donduruldu','var(--cyan)'],aktif:['✅',t('olay_genel_aktif'),'var(--green)']}[g.olay]||['•',g.olay,'var(--text3)'];
  const rozet=pasif?'<span class="badge badge-red">Pasif</span>':'<span class="badge badge-green">Aktif</span>';
  let sinifHtml;
  if(!siniflar.length)sinifHtml='<div class="bd-bos">Henüz bir sınıfa eklenmemiş</div>';
  else sinifHtml=siniflar.map(si=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===og.id);let h=null;try{h=hesaplaKayit(og.id,si.id);}catch(e){}
    const dnd=!!(k&&k.donduruldu),paketMi=!!(k&&k.tip==='paket'&&h);
    return '<div class="bd-kart bd-sinif"><div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:700;">'+waHtmlEsc(si.ad)+'</div><div style="font-size:12px;color:var(--text3);">'+waHtmlEsc(si.gun||'')+(si.saat?' · '+waHtmlEsc(si.saat):'')+'</div></div>'
      +(dnd?'<span class="badge badge-cyan">🥶 Donduruldu</span>':'')+'<span class="badge '+(paketMi?'badge-green':'badge-purple')+'">'+(paketMi?'Paket':'Tek ders')+'</span></div>'
      +(paketMi?'<div class="bd-hak"><span class="bd-hak-sayi">'+hakGoster(h,h.hak)+'</span><span style="font-size:12.5px;color:var(--text2);"> ders kaldı</span>'+(dnd?'':'<div style="font-size:12px;color:var(--text3);margin-top:2px;">'+bitisCumle(h.bitisTarih)+'</div>')+'</div>':'')+'</div>';
  }).join('');
  bildirimDetayAc('Öğrenci Bilgisi',
    bdHero(olay[0],olay[2],olay[1],(zaman||'')+(kim?' · '+waHtmlEsc(kim):'')) +
    '<div class="bd-kimlik"><div style="flex:1;min-width:0;"><div class="bd-ad">'+waHtmlEsc(ad)+'</div></div>'+rozet+'</div>'+
    '<div class="bd-kart">'+bdBilgi('📞','Telefon',og.tel?'<a href="tel:'+waHtmlEsc(og.tel)+'" style="color:inherit;text-decoration:none;">'+waHtmlEsc(og.tel)+'</a>':'<span style="color:var(--text3);font-weight:400;">Girilmemiş</span>')+(og.not?bdBilgi('📝','Not',waHtmlEsc(og.not)):'')+'</div>'+
    '<div class="bd-baslik">Kayıtlı sınıflar</div>'+sinifHtml);
}
function notifBadgeGuncelle(){
  const sayi=_NOTIF_N+_NOTIF_B+_NOTIF_O+bildirimYeniSayi('odeme')+bildirimYeniSayi('ogrenci'),badge=document.getElementById('notif-badge');
  if(badge){const _bd=sayi>0?'flex':'none',_bt=String(sayi>9?'9+':sayi);if(badge.style.display!==_bd)badge.style.display=_bd;if(badge.textContent!==_bt)badge.textContent=_bt;}
  const _nb=document.getElementById('notif-btn');if(_nb)_nb.classList.toggle('notif-yanip',sayi>0);
}

function bildirimlerAcBas(){
  let tab='notlar';
  if(bildirimYeniSayi('odeme')+bildirimYeniSayi('ogrenci')>0)tab='tumu';
  else if(_NOTIF_N+_NOTIF_B>0)tab='notlar';
  else if(_NOTIF_O>0)tab='onay';
  else if(bildirimYeniSayi('odeme')>0)tab='odeme';
  else if(bildirimYeniSayi('ogrenci')>0)tab='ogrenci';
  bildirimlerAc(tab);
}
function closeDrawerIfOpen(){const d=document.getElementById('drawer');if(d&&d.classList.contains('open')&&typeof drawerKapat==='function')drawerKapat(true);}
async function bildirimlerAc(tab){
  if(typeof tab==='string')BILDIRIM_TAB=tab;
  const tumNotlar=await fsTumBelgeler('ogrenci_notlar');
  const notlar=tumNotlar.filter(n=>!n.okundu&&!n.arsiv)
    .sort((a,b)=>b.olusturma-a.olusturma).slice(0,50);
  let bekleyenBasvuru=0;
  try{bekleyenBasvuru=(await fsTumBelgeler('kayit_basvurulari')).filter(b=>(b.durum||'beklemede')==='beklemede').length;}catch(e){}
  const basvuruKart=bekleyenBasvuru?`<div class="portal-not-item" style="--k:var(--amber);cursor:pointer;" onclick="closeModal('m-bildirimler');drawerSayfaAc('kayit-taslak',{textContent:'📝 Kayıt Formu'})"><div style="display:flex;align-items:center;gap:8px;"><div style="font-size:13px;font-weight:600;flex:1;">📥 ${bekleyenBasvuru} yeni kayıt başvurusu bekliyor</div><span class="badge badge-purple" style="font-size:10px;">${t('yeni')}</span><span style="color:var(--text3);">›</span></div><div style="font-size:12px;color:var(--text2);margin-top:4px;">Kayıt Formu sayfasında incelemek için dokunun.</div></div>`:'';

  let html=basvuruKart;
  if(!notlar.length&&!bekleyenBasvuru){
    html='<div class="empty" style="padding:24px 0;"><div class="empty-text">Okunmamış mesaj yok ✓</div></div>';
  } else {
    html+=notlar.map(n=>`<div class="portal-not-item${!n.okundu?' bld-yeni':''}" style="${!n.okundu?'--k:var(--purple);':''}">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
        <div style="font-size:13px;font-weight:600;flex:1;">${waHtmlEsc(n.ad)}</div>
        ${!n.okundu?`<span class="badge badge-purple" style="font-size:10px;">${t('yeni')}</span>`:''}
        <span style="font-size:11px;color:var(--text3);">${formatDate(n.tarih)}</span>
      </div>
      <div style="font-size:13px;color:var(--text2);line-height:1.5;">${waHtmlEsc(n.mesaj)}</div>
      <div class="bld-ok"><button class="btn b-nt" onclick="ogrMesajOkundu('${n.id}')">✓ Okundu</button></div>
    </div>`).join('');
  }

  const okunmamis=notlar.filter(n=>!n.okundu).length;
  const ust=okunmamis?`<button class="btn b-dk" style="width:100%;margin-bottom:var(--bosluk);" id="bildirim-okundu-btn" onclick="bildirimlerOkunduYap()">✓ ${t('okundu_yap')} (${okunmamis})</button>`:'';
  const sekme=(k,ad,n)=>`<button class="btn btn-sm" style="flex:1;${BILDIRIM_TAB===k?'background:var(--accent);color:#fff;':'background:var(--surface2);color:var(--text2);'}" onclick="bildirimlerAc('${k}')">${ad}${n>0?'<span class="bld-n">'+n+'</span>':''}</button>`;
  const sekmeler=`<div class="bld-sekmeler" style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:12px;"><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('tumu',L3('Tümü','All','Все'),bildirimYeniSayi('odeme')+bildirimYeniSayi('ogrenci'))}${sekme('odeme',t('bld_odemeler'),bildirimYeniSayi('odeme'))}${sekme('ogrenci',t('bld_ogrenciler'),bildirimYeniSayi('ogrenci'))}</div><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('notlar',t('ogrenci_notlari'),_NOTIF_N+_NOTIF_B)}${sekme('onay',t('onay_bildirimleri'),_NOTIF_O)}</div><div style="display:flex;gap:4px;flex:1 1 100%;">${sekme('bekleyenlerim',t('onay_bekleyenler'),ONAY_LISTE.filter(x=>x.durum==='bekliyor'&&x.talepEden===onayKendiEposta()).length)}${sekme('onaygecmis',t('onay_gecmisi'),0)}</div></div>`;
  let icerik=ust+html+'<button class="btn b-nt" style="width:100%;min-height:48px;margin-top:var(--bosluk,4px);" onclick="ogrMesajSayfaAc()">Tüm öğrenci mesajlarını yönet ›</button>';
  if(BILDIRIM_TAB==='onay')icerik=await onayPanelHtml();
  if(BILDIRIM_TAB==='onaygecmis')icerik=await onayGecmisiHtml();
  if(BILDIRIM_TAB==='bekleyenlerim')icerik=await onayBekleyenlerimHtml();
  if(BILDIRIM_TAB==='odeme'||BILDIRIM_TAB==='ogrenci'||BILDIRIM_TAB==='tumu'){icerik=bildirimHareketHtml(BILDIRIM_TAB);}
  document.getElementById('bildirimler-sayfa-content').innerHTML=sekmeler+icerik;
  if(PAGE!=='bildirimler'){ // modal yerine tam ekran sayfa olarak aç (geri → önceki ekran)
    closeDrawerIfOpen();
    PREV_PAGE=PAGE;PAGE='bildirimler';showPage('bildirimler');setTopbar(true,t('bildirimler_baslik'));
    const fab=document.getElementById('mainFab');if(fab)fab.style.display='none';
    window.scrollTo(0,0);
  }
  if(BILDIRIM_TAB==='odeme'||BILDIRIM_TAB==='ogrenci'){bildirimGoruldu_isaretle(BILDIRIM_TAB);notifBadgeGuncelle();}
  if(BILDIRIM_TAB==='tumu'){bildirimGoruldu_isaretle('odeme');bildirimGoruldu_isaretle('ogrenci');notifBadgeGuncelle();} // bu kullanıcı için okundu; diğerlerinde kalır
}
async function bildirimlerOkunduYap(){
  const btn=document.getElementById('bildirim-okundu-btn');if(btn)btn.disabled=true;
  try{
    const tum=await fsTumBelgeler('ogrenci_notlar');
    const okunmayan=tum.filter(n=>!n.okundu);
    if(okunmayan.length){
      const batch=db.batch();
      okunmayan.forEach(n=>batch.update(db.collection('ogrenci_notlar').doc(n.id),{okundu:true}));
      await batch.commit();
    }
    _NOTIF_N=0;notifBadgeGuncelle();
    bildirimlerAc();
    toastGoster('✓ '+t('okundu_yapildi'));
  }catch(e){alert(t('hata')+': '+e.message);if(btn)btn.disabled=false;}
}
function notiOkundu(id,el){
  el.style.setProperty('--k','var(--sade-g)');el.classList.remove('bld-yeni');const yeni=el.querySelector('.badge-purple');if(yeni)yeni.remove();
  db.collection('ogrenci_notlar').doc(id).update({okundu:true}).catch(()=>{});
}

// Görünür yükseklik (iOS adres çubuğu / klavye): 1vh yerine --vh kullanılır
(function(){
  function vhAyarla(){try{const h=(window.visualViewport&&window.visualViewport.height)||window.innerHeight;document.documentElement.style.setProperty('--vh',(h/100)+'px');}catch(e){}}
  vhAyarla();
  window.addEventListener('resize',vhAyarla);window.addEventListener('orientationchange',vhAyarla);
  if(window.visualViewport){window.visualViewport.addEventListener('resize',vhAyarla);}
  // Klavye açılınca odaklanan alan pencerenin içinde görünür kalsın
  document.addEventListener('focusin',e=>{
    const el=e.target;
    if(!el||!el.closest||!el.matches||!el.matches('input,select,textarea'))return;
    if(!el.closest('.overlay.open'))return;
    setTimeout(()=>{try{el.scrollIntoView({block:'center',behavior:'smooth'});}catch(_){}},350);
  });
})();

// Başlangıç
applyLang();
giderAyarlariniOnbellekleYukle();
waSablonYukle();
temaUygula(AKTİF_TEMA); // Kayıtlı temayı uygula
if(asistanLoginKontrol()){
  asistanBaslat();
} else if(egitmenLoginKontrol()){
  egitmenBaslat();
} else if(portalLoginKontrol()){
  // Öğrenci oturumu aktif — yalnızca kendi verisini sunucudan al, sonra portalı aç
  portalOturumBaslat();
} else if(loginKontrol()){
  startListeners();
  urlYoklamaKontrol();
}
// Özel ders saat düşme kontrolünü sayfa görünümünden bağımsız, düzenli aralıklarla da çalıştır
setInterval(()=>{if(!PORTAL_OG_ID&&!_paused&&typeof S!=='undefined'&&S.ozelSeanslar)otOtoDusKontrol();},20000);

// ── PWA KURULUM ────────────────────────────────────────
// Android Chrome'da "Ana ekrana ekle" banner'ı yakala
let pwaInstallPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();
  pwaInstallPrompt=e;
  // Ayarlar sayfasında buton göster
  const btn=document.getElementById('pwa-install-btn');
  if(btn)btn.style.display='flex';
});
window.addEventListener('appinstalled',()=>{
  pwaInstallPrompt=null;
  const btn=document.getElementById('pwa-install-btn');
  if(btn)btn.style.display='none';
});
function pwaKur(){
  if(pwaInstallPrompt){pwaInstallPrompt.prompt();}
}

// Service Worker — offline cache
if('serviceWorker' in navigator){
  /* test ortamı: service worker kaydedilmez */
}

let SO_MUSAIT=[],SO_SECILEN=[];
// ── ORTAK TAŞIMA MANTIĞI ───────────────────────────────
// Hem "Öğrenciler > detay > Sınıfa ekle" hem de "Sınıf > öğrenci > Taşı"
// aynı akışı kullanır: öğrenci eski sınıftan çıkarılır, kaydı yeni sınıfa
// kopyalanır, ödemeler verilmiş/verilmemiş derslere göre eski ve yeni sınıfa
// (eski ve yeni eğitmene) bölünür.
let _TASI_CTX=null;
const TASI_UYARI_METNI=' zaten başka bir sınıfta kayıtlı. Taşırsan kalan dersler ve ödemenin o kısmı yeni sınıfa (yeni eğitmene) geçer; verilmiş derslerin payı eski sınıfta kalır.';
// Öğrenci bu sınıfa başka bir sınıftan taşınmış mı? (aynı gün başka sınıftan çıkış + bu sınıfa giriş kaydı; eski kayıtlarda giriş kaydı yoksa çıkış yeter)
function ogTasinmisMi(ogId,siId){
  try{
    const g=(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===ogId);
    const cik=g.filter(e=>e.olay==='cikis'&&e.sinifId&&e.sinifId!==siId);
    if(!cik.length)return false;
    const gir=g.filter(e=>e.olay==='giris'&&e.sinifId===siId);
    return gir.length?gir.some(e=>cik.some(c=>c.tarih===e.tarih)):false;
  }catch(e){return false;}
}
function tuAdimlar(){return '<div class="tu-adim"><div><b>1.</b> Yeni sınıftaki kalan ders sayısını kontrol edin.</div><div><b>2.</b> Yanlışsa ödemeyi düzenleyip ödeme tarihini güncelleyin.</div></div>';}
function tuKiyas(solEt,solSayi,solSinif,sagEt,sagSayi,sagSinif){
  return '<div class="tu-kiyas"><div class="tu-kart"><div class="tu-et">'+solEt+'</div><div class="tu-sayi">'+solSayi+'</div><div class="tu-ders">ders</div><div class="tu-sinif">'+waHtmlEsc(solSinif)+'</div></div>'
    +'<div class="tu-ok">→</div><div class="tu-kart yeni"><div class="tu-et">'+sagEt+'</div><div class="tu-sayi">'+sagSayi+'</div><div class="tu-ders">ders</div><div class="tu-sinif">'+waHtmlEsc(sagSinif)+'</div></div></div>';
}
function tuGoster(renk,ikon,baslik,alt,govde){
  const sh=document.getElementById('tu-sheet');sh.style.setProperty('--tu-c',renk);
  document.getElementById('tu-icerik').innerHTML='<div class="tu-hero"><div class="tu-ikon">'+ikon+'</div><div style="min-width:0;"><div class="tu-baslik">'+baslik+'</div><div class="tu-alt">'+alt+'</div></div></div>'+govde;
  openModal('m-tasima-uyari');
}
function tasimaUyariAc(ogAd,eskiAd,yeniAd,eskiHak,yeniHak){
  const fark=eskiHak!==yeniHak,d=yeniHak-eskiHak;
  tuGoster(fark?'#ff4d4d':'#d9ac52',fark?'⚠':'🔎',fark?'Kalan ders sayısı değişti':'Ders sayısını kontrol edin',waHtmlEsc(ogAd),
    tuKiyas('Taşımadan önce',eskiHak,eskiAd,'Şimdi',yeniHak,yeniAd)
    +'<div class="tu-fark">'+(fark?(d>0?'+':'−')+Math.abs(d)+' ders fark var':'Kalan ders sayısı aynı ✓')+'</div>'+tuAdimlar());
}
// Yeni sınıftaki taşınmış ödemenin ℹ düğmesi: uyarıyı tekrar gösterir (veriye dokunmaz)
function tasimaBilgiAc(odId){
  const od=S.odemeler.find(o=>o.id===odId);if(!od)return;
  const og=S.ogrenciler.find(o=>o.id===od.ogrenciId),si=S.siniflar.find(s=>s.id===od.sinifId);
  let h=null;try{h=hesaplaKayit(od.ogrenciId,od.sinifId);}catch(e){}
  tuGoster('#d9ac52','ℹ','Taşınmış ödeme',waHtmlEsc(og?(og.ad+' '+(og.soyad||'')).trim():''),
    tuKiyas('Taşımayla geçen',od.dersSayisiOzel!=null?od.dersSayisiOzel:'—',si?si.ad:'','Şu an kalan',h?hakGoster(h,h.hak):'—',si?si.ad:'')
    +(od.not?'<div style="font-size:12px;color:var(--text3);margin-bottom:10px;line-height:1.4;">'+waHtmlEsc(od.not)+'</div>':'')+tuAdimlar());
}
async function ogrenciSinifTasiOrtak(ogId,eskiSiId,yeniSiId,eskiKayitId,ek){
  const eski=S.siniflar.find(s=>s.id===eskiSiId);
  const yeni=sinifBulTum(yeniSiId);
  const _subeArasi=SUBE.liste.length>=2&&!!eski&&!!yeni&&sinifSubeIdsi(eski)!==sinifSubeIdsi(yeni);
  const eskiKayit=eski&&(eski.kayitlar||[]).find(k=>eskiKayitId?k.id===eskiKayitId:k.ogrenciId===ogId);
  if(!eski||!yeni||!eskiKayit)throw new Error('Eski sınıf kaydı bulunamadı');
  let _eskiHak=null;try{const _h0=hesaplaKayit(ogId,eskiSiId);_eskiHak=_h0?_h0.hak:null;}catch(e){}
  // Yerel S, ödeme bölme bitene kadar eski durumda kalır (bölme fonksiyonu
  // eski sınıftaki kaydı oradan okur).
  const freshHedef=await db.collection('siniflar').doc(yeniSiId).get();
  const hedefKayitlar=freshHedef.exists?(freshHedef.data().kayitlar||[]):(yeni.kayitlar||[]);
  const eskiKalan=(eski.kayitlar||[]).filter(k=>k.id!==eskiKayit.id);
  // Öğrenci hedef sınıfta zaten kayıtlıysa İKİNCİ kayıt açılmaz (tekrarlı kayıt hak/ödeme hesabını bozuyordu);
  // eski kaydın manuel hakkı mevcut kayda eklenir.
  const hedefYeni=hedefKayitlar.some(k=>k.ogrenciId===eskiKayit.ogrenciId)
    ?hedefKayitlar.map(k=>k.ogrenciId===eskiKayit.ogrenciId?{...k,manuelHak:(k.manuelHak||0)+(eskiKayit.manuelHak||0),manuelGecmis:[...(k.manuelGecmis||[]),...(eskiKayit.manuelGecmis||[])]}:k)
    :[...hedefKayitlar,{...eskiKayit,id:'k'+Date.now()}];
  await db.collection('siniflar').doc(eskiSiId).update({kayitlar:eskiKalan});
  await db.collection('siniflar').doc(yeniSiId).update({kayitlar:hedefYeni});
  await ogrenciOlayEkle(ogId,eskiSiId,eski.ad,'cikis',null,null,ek);
  await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'giris',null,null,ek);
  // Dondurulmuş öğrenci taşınıyorsa dondurma yeni sınıfta da sürsün: dondurma tarihçesi
  // sınıfa bağlı tutulduğundan yeni sınıfa taşıma gününden geçerli bir 'dondur' olayı yazılır
  // (yoksa kayıt "donduruldu" görünür ama dersler saymaya devam eder).
  if(eskiKayit.donduruldu&&!hedefKayitlar.some(k=>k.ogrenciId===eskiKayit.ogrenciId)){
    await ogrenciOlayEkle(ogId,yeniSiId,yeni.ad,'dondur',null,null,ek);
  }
  const bolSonuc=await ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,bugunTarih());
  if(_subeArasi){ // öğrenci kartı ortak kalır; hedef şube de kartın şubeleri arasına eklenir
    try{const og0=S.ogrenciler.find(o=>o.id===ogId);const hs=sinifSubeIdsi(yeni);
      if(og0&&Array.isArray(og0.subeIds)&&!og0.subeIds.includes(hs)){const ni=[...og0.subeIds,hs];await db.collection('ogrenciler').doc(ogId).update({subeIds:ni});og0.subeIds=ni;
        const ro=((S_RAW&&S_RAW.ogrenciler)||[]).find(o=>o.id===ogId);if(ro)ro.subeIds=ni;}
    }catch(e){console.warn('subeIds güncellenemedi',e);}
  }
  const iE=S.siniflar.findIndex(x=>x.id===eskiSiId);
  if(iE>=0)S.siniflar[iE]={...S.siniflar[iE],kayitlar:eskiKalan};
  const iH=S.siniflar.findIndex(x=>x.id===yeniSiId);
  if(iH>=0)S.siniflar[iH]={...S.siniflar[iH],kayitlar:hedefYeni};
  _poll('siniflar');_poll('odemeler');
  const tasindiMi=bolSonuc.tasinanTam+bolSonuc.bolunen>0;
  showToast(tasindiMi?'Öğrenci taşındı, kalan ders hakkı da yeni sınıfa geçti ✓':'Öğrenci taşındı ✓','success');
  try{ // taşıma sonrası uyarı: yeni sınıftaki kalan ders sayısını kontrol ettirir (veriye dokunmaz)
    if(tasindiMi&&_eskiHak!==null){const _h1=hesaplaKayit(ogId,yeniSiId);if(_h1){const _og=S.ogrenciler.find(o=>o.id===ogId);tasimaUyariAc(_og?(_og.ad+' '+(_og.soyad||'')).trim():'',eski.ad,yeni.ad,_eskiHak,_h1.hak);}}
  }catch(e){}
}
// Taşıma onay penceresi. ekSecenegi=true ise (öğrenci detayı) "Ek sınıf olarak
// ekle" seçeneği de gösterilir; sınıf içi taşımada gösterilmez.
function tasimaOnayAc(ctx,mevcutlar,ekSecenegi){
  _TASI_CTX=ctx;
  const og=S.ogrenciler.find(o=>o.id===ctx.ogId);
  const hedef=sinifBulTum(ctx.hedefId);
  const _farkliSube=SUBE.liste.length>=2&&hedef&&sinifSubeIdsi(hedef)!==SUBE.aktif;
  document.getElementById('og-ekle-sec-baslik').textContent=(hedef?hedef.ad:'')+(_farkliSube?' ('+subeAdiSinif(hedef)+' şubesi)':'')+(ekSecenegi?' sınıfına ekle':' sınıfına taşı');
  document.getElementById('og-ekle-sec-desc').textContent=txCevir(((og&&og.ad)||'Öğrenci')+TASI_UYARI_METNI)+(_farkliSube?'\n\n⚠ FARKLI ŞUBE: öğrenci '+subeAdiSinif(hedef)+' şubesindeki sınıfa geçecek. Verilmiş dersler bu şubede kalır, kalan dersler ve ödemenin kalan kısmı '+subeAdiSinif(hedef)+' şubesine geçer.':'')+'\n\n'+onayAciklama('ogrenci_tasi');
  document.getElementById('og-ekle-sec-btns').innerHTML=mevcutlar.map(m=>`<button class="btn btn-accent" style="width:100%;padding:13px;" onclick="tasimaOnayKabul('${m.id}')">${m.ad} sınıfından taşı</button>`).join('')
    +(ekSecenegi?`<button class="btn btn-ghost" style="width:100%;padding:13px;border:1px solid var(--border2);" onclick="tasimaOnayKabul(null)">Ek sınıf olarak ekle (ödemeler değişmez)</button>`:'');
  openModal('m-og-ekle-sec');
}
function tasimaOnayKabul(eskiSiId){
  closeModal('m-og-ekle-sec');
  const c=_TASI_CTX;_TASI_CTX=null;
  if(!c)return;
  if(c.kaynak==='sinif')tasiKayitYap(c);
  else ogDetaySinifEkleYap(c.hedefId,eskiSiId||null);
}
// Öğrenci detayından sınıfa ekleme. Öğrenci başka bir sınıfta zaten kayıtlıysa
// bunun TAŞIMA mı yoksa EK SINIF mı olduğu sorulur. Taşıma seçilirse sınıf
// içindeki "Taşı" ile birebir aynı akış çalışır. Ek sınıf seçilirse hiçbir
// ödeme değişmez.
function ogDetaySinifEkle(siId){
  const og=S.ogrenciler.find(o=>o.id===CUR_OG_DETAY);
  if(!og)return;
  if((og.durum||'aktif')!=='aktif'){showToast('Önce öğrenciyi aktif edin','error');return;}
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return;
  const mevcutlar=S.siniflar.filter(s=>s.id!==siId&&(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  if(!mevcutlar.length){ogDetaySinifEkleYap(siId,null);return;}
  tasimaOnayAc({kaynak:'detay',ogId:og.id,hedefId:siId},mevcutlar,true);
}
async function ogDetaySinifEkleYap(siId,tasinacakSiId){
  const og=S.ogrenciler.find(o=>o.id===CUR_OG_DETAY);
  if(!og)return;
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return;
  setSyncing(true);
  try{
    if(!tasinacakSiId){
      const bas=bugunTarih();
      const bit=addDays(bas,28);
      const yeniKayit={id:'k'+Date.now(),ogrenciId:og.id,tip:'paket',hak:4,basTarih:bas,bitisTarih:bit};
      const fresh=await db.collection('siniflar').doc(siId).get();
      const mevcutKayitlar=fresh.exists?(fresh.data().kayitlar||[]):(si.kayitlar||[]);
      const kayitlar=mevcutKayitlar.some(k=>k.ogrenciId===og.id)?mevcutKayitlar:[...mevcutKayitlar,yeniKayit];
      await db.collection('siniflar').doc(siId).update({kayitlar});
      const idx=S.siniflar.findIndex(s=>s.id===siId);
      if(idx>=0)S.siniflar[idx]={...S.siniflar[idx],kayitlar};
      _poll('siniflar');renderAll();renderOgDetay();
      showToast(si.ad+' sınıfına eklendi ✓','success');
    } else {
      await ogrenciTasiOnayaGonder(og.id,tasinacakSiId,siId,null);
    }
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function ogDetaySinifTasi(siId){
  const og=S.ogrenciler.find(o=>o.id===CUR_OG_DETAY);if(!og)return;
  if((og.durum||'aktif')!=='aktif'){showToast('Önce öğrenciyi aktif edin','error');return;}
  const hId=(document.getElementById('ogt-sel-'+siId)||{}).value;
  if(!hId){showToast('Önce taşınacak sınıfı seçin','error');return;}
  const si=S.siniflar.find(s=>s.id===siId);if(!si)return;
  tasimaOnayAc({kaynak:'detay',ogId:og.id,hedefId:hId},[si],false);
}
async function ogDetaySinifSil(siId,kayitId){
  const si=S.siniflar.find(s=>s.id===siId);
  const k=si&&(si.kayitlar||[]).find(x=>x.id===kayitId);
  if(!k)return;
  confirm_('Sınıftan Çıkar',onayMesaji(sinifCikarUyariMetni(k.ogrenciId,siId),'sinif_cikar'),()=>sinifCikarOnayaGonder(siId,k));
}
function soAra(q){
  const liste=document.getElementById('so-liste');
  const filtre=q.trim().toLowerCase();
  const secilenIds=new Set(SO_SECILEN.map(o=>o.id));
  const sonuc=(filtre?SO_MUSAIT.filter(o=>(o.ad+' '+(o.soyad||'')).toLowerCase().includes(filtre)):SO_MUSAIT).filter(o=>!secilenIds.has(o.id));
  if(!sonuc.length){liste.innerHTML='<div style="padding:10px;text-align:center;font-size:13px;color:var(--text3);">'+(SO_MUSAIT.length?'Bulunamadı':'Eklenebilir öğrenci yok')+'</div>';return;}
  liste.innerHTML=sonuc.map(o=>`<div onclick="soSec('${o.id}','${(o.ad+' '+(o.soyad||'')).replace(/'/g,"\'")}')" style="padding:9px 12px;border-radius:6px;cursor:pointer;font-size:14px;" onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background=''">${o.ad} ${o.soyad||''}</div>`).join('');
}
function soSec(id,ad){
  if(SO_SECILEN.find(o=>o.id===id))return;
  SO_SECILEN.push({id,ad});
  document.getElementById('so-search').value='';
  soChipsRender();soAra('');
}
function soChipSil(id){SO_SECILEN=SO_SECILEN.filter(o=>o.id!==id);soChipsRender();soAra(document.getElementById('so-search').value);}
function soChipsRender(){
  const el=document.getElementById('so-chips');
  if(!SO_SECILEN.length){el.style.display='none';el.innerHTML='';return;}
  el.style.display='flex';
  el.innerHTML=SO_SECILEN.map(o=>`<div style="display:inline-flex;align-items:center;gap:5px;background:var(--purplebg);border:1px solid #a78bfa40;border-radius:20px;padding:4px 10px;font-size:13px;font-weight:600;color:var(--purple);">${o.ad}<button onclick="soChipSil('${o.id}')" style="background:none;border:none;color:var(--purple);cursor:pointer;font-size:14px;padding:0 0 0 2px;">✕</button></div>`).join('');
}
function tatilEkleAc(){document.getElementById('tatil-tarih').value=bugunTarih();document.getElementById('tatil-ad').value='';openModal('m-tatil');}
async function tatilEkle(){
  const tarih=document.getElementById('tatil-tarih').value;
  const ad=document.getElementById('tatil-ad').value.trim();
  if(!tarih){alert('Tarih seçin.');return;}
  if(S.tatiller.find(t=>t.tarih===tarih)){alert('Bu tarih zaten ekli.');return;}
  setSyncing(true);
  try{
    const result=await db.collection('tatiller').add({tarih,ad:ad||'Tatil',olusturma:Date.now()});
    S.tatiller.push({tarih,ad:ad||'Tatil',id:result.id});
    document.getElementById('tatil-tarih').value='';
    document.getElementById('tatil-ad').value='';
    closeModal('m-tatil');renderTatilListe();renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function renderTatilListe(){
  const el=document.getElementById('tatil-liste');
  if(!el)return;
  const sirali=[...S.tatiller].sort((a,b)=>a.tarih.localeCompare(b.tarih));
  if(!sirali.length){el.innerHTML='<div style="font-size:13px;color:var(--text3);text-align:center;padding:8px;">'+t('tatil_gunu_eklenmedi')+'</div>';return;}
  el.innerHTML=sirali.map(tt=>{
    const d=new Date(tt.tarih+'T00:00:00');
    const fmt=d.toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});
    const gecti=d<simdikiZaman();
    return `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);">
      <div style="flex:1;">
        <div style="font-size:13px;font-weight:600;${gecti?'color:var(--text3)':''}">${tt.ad}</div>
        <div style="font-size:11px;color:var(--text3);">${fmt}${gecti?' · '+t('gecti'):''}</div>
      </div>
      <button onclick="tatilSil('${tt.id}')" style="background:none;border:none;color:var(--accent);cursor:pointer;font-size:18px;padding:4px;">✕</button>
    </div>`;
  }).join('');
}