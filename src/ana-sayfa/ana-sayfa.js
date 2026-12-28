import { OZEL_EKSIK_ACIK } from './ozel-eksik-karti.js';
import { getYaklasanlar, yenHak, yenSay } from './paket-yenileme.js';
import { YEN_OZET_ACIK } from './paket-yenileme-ozeti.js';
import { PASIF_ONERI_ACIK } from './pasif-onerisi.js';
import { S } from '../cekirdek/durum.js';
import { simdikiZaman } from '../cekirdek/saat.js';
import { L3, LC, t } from '../dil/ceviri.js';
import { ayHesapla } from '../hesap/ay-hesabi.js';
import { hesaplaKayit } from '../hesap/ders-hakki.js';
import { odemeAyiKapsiyorMu } from '../hesap/odeme-ders-tarihleri.js';
import { ozelPaketAktifMi, ozelPaketEksikTutar } from '../hesap/ozel-ders.js';
import { ayBilgiHazirla } from '../hesap/sinif-geliri.js';
import { ogAsistanMi, ogSayilanAktifMi } from '../ogrenci/ogrenci-bilgi.js';
import { manuelHakEtiketi } from '../ortak/hak-metni.js';
import { bitisKisa, kalanDersMetni } from '../ortak/kalan-ders-metni.js';
import { RENK_BAR } from '../ortak/renkler.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { ayKey, bugunTarih, daysLeft } from '../ortak/tarih.js';
import { waBtnPopup, waHtmlEsc } from '../ortak/whatsapp.js';
import { fmtSaat } from '../ozel-ders/paket-formu.js';

let BEK_GRUPLAMA='sure', BEK_ACIK=new Set();
let YEN_GRUPLAMA='sinif', YEN_ACIK=new Set();
export function toggleBekGrup(id){
  if(BEK_ACIK.has(id))BEK_ACIK.delete(id);
  else BEK_ACIK.add(id);
  const acik=BEK_ACIK.has(id);
  const body=document.getElementById('bek-body-'+id);
  const chev=document.getElementById('bek-chev-'+id);
  if(body)body.style.display=acik?'block':'none';
  if(chev){chev.style.transform='';chev.classList.toggle('open',acik);}
}
export function setBekGruplama(tip){
  BEK_GRUPLAMA=tip;
  BEK_ACIK.clear();
  renderAnasayfa();
}
export function toggleYenGrup(id){
  if(YEN_ACIK.has(id))YEN_ACIK.delete(id);
  else YEN_ACIK.add(id);
  const acik=YEN_ACIK.has(id);
  const body=document.getElementById('yen-body-'+id);
  const chev=document.getElementById('yen-chev-'+id);
  if(body)body.style.display=acik?'block':'none';
  if(chev){chev.style.transform='';chev.classList.toggle('open',acik);}
}
export function setYenGruplama(tip){
  YEN_GRUPLAMA=tip;
  YEN_ACIK.clear();
  renderAnasayfa();
}
export function renderAnasayfa(){
  const aktifOgSayisi=S.ogrenciler.filter(ogSayilanAktifMi).length;
  const toplamEl=document.getElementById('st-ogrenci-toplam');if(toplamEl)toplamEl.textContent=aktifOgSayisi; // kırılım penceresinde gösterilen genel toplam
  // Aktif öğrencilerin kırılımı: yalnız sınıf / yalnız özel ders / ikisi de / diğer.
  // Sınıfta = kapalı olmayan bir sınıfa kayıtlı; özel derste = aktif (saati kalan) özel ders paketi var.
  const kirilimSinifta=new Set();
  S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;(si.kayitlar||[]).forEach(k=>kirilimSinifta.add(k.ogrenciId));});
  const kirilimOzelde=new Set(S.ozelPaketler.filter(ozelPaketAktifMi).map(p=>p.ogrenciId));
  let kSinif=0,kOzel=0,kIkisi=0,kDiger=0;
  S.ogrenciler.filter(ogSayilanAktifMi).forEach(o=>{
    const g=kirilimSinifta.has(o.id),oz=kirilimOzelde.has(o.id);
    if(g&&oz)kIkisi++;else if(g)kSinif++;else if(oz)kOzel++;else kDiger++;
  });
  const kirilimEl=document.getElementById('st-ogrenci-kirilim');
  if(kirilimEl)kirilimEl.textContent=[kSinif+' '+t('kirilim_sinif'),kOzel+' '+t('kirilim_ozel'),kIkisi+' '+t('kirilim_ikisi')].concat(kDiger?[kDiger+' '+t('kirilim_diger')]:[]).join(' · ');
  // Kayıt = kapalı olmayan sınıflardaki aktif öğrenci kayıtları; birden fazla sınıfa giren öğrenciler ayrıca belirtilir
  const kayitSayac={};
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).forEach(k=>{
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
      if(og&&ogSayilanAktifMi(og))kayitSayac[k.ogrenciId]=(kayitSayac[k.ogrenciId]||0)+1;
    });
  });
  const aktifKayitSayisi=Object.values(kayitSayac).reduce((a,b)=>a+b,0);
  const coklu=Object.values(kayitSayac).filter(n=>n>1).length;
  const kayitEl=document.getElementById('st-kayit');
  if(kayitEl)kayitEl.textContent=Object.keys(kayitSayac).length; // tekil öğrenci sayısı
  document.getElementById('st-ogrenci').textContent=Object.keys(kayitSayac).length; // kart: sınıfa kayıtlı tekil kişi sayısı
  const kayitColuEl=document.getElementById('st-kayit-coklu');
  if(kayitColuEl)kayitColuEl.textContent=coklu?' ('+t('kayit_coklu').replace('{n}',coklu).replace('{k}',aktifKayitSayisi)+')':'';
  document.getElementById('st-sinif').textContent=S.siniflar.filter(s=>s.durum!=='pasif').length;
  {
    const sAktif=S.siniflar.filter(s=>s.durum!=='pasif'),sKapali=S.siniflar.length-sAktif.length;
    const gunAd=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'][simdikiZaman().getDay()];
    const bugunDers=sAktif.filter(s=>s.gun===gunAd).length;
    const sd=document.getElementById('st-sinif-detay');
    const bugunOzel=(S.ozelSeanslar||[]).filter(x=>x.tarih===bugunTarih()&&x.saat!=null).length;
    const _bh=(cls,metin)=>'<div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><span class="bil-hap '+cls+'" style="white-space:nowrap;max-width:100%;">'+metin+'</span></div>';
    if(sd)sd.innerHTML='<div style="text-align:right;margin-bottom:4px;font-size:10.5px;font-weight:600;color:var(--text2);">📅 '+t('bugun')+'</div>'
      +_bh('bil-manuel','<b style="font-weight:600;">'+bugunDers+' '+t('sinif_kucuk_ders')+'</b>')
      +_bh('bil-donem','🎓 <b style="font-weight:600;">'+bugunOzel+' '+L3('özel ders','private','частных')+'</b>');
  }
  const yaklasanlar=getYaklasanlar();document.getElementById('st-yaklasan').textContent=yaklasanlar.length;
  const bk=ayKey(simdikiZaman().getFullYear(),simdikiZaman().getMonth()+1);
  const _ah=ayHesapla(bk,ayBilgiHazirla());
  const total=_ah.toplamGelir;
  const netTotal=_ah.net;
  const fmt=v=>v>=1000?Math.round(v/1000)+'K':(Math.round(v)||'0');
  document.getElementById('st-odeme').textContent=fmt(total);
  document.getElementById('st-net').textContent=fmt(netTotal);
  const ggGelirEl=document.getElementById('gg-st-gelir');if(ggGelirEl)ggGelirEl.textContent=Math.round(total).toLocaleString(LC())+' ₺';
  const ggNetEl=document.getElementById('gg-st-net');if(ggNetEl){ggNetEl.textContent=Math.round(netTotal).toLocaleString(LC())+' ₺';ggNetEl.dataset.isaret=Math.abs(netTotal)<0.5?'0':(netTotal<0?'-':'+');}
  const el=document.getElementById('anasayfa-alerts');

  // ── Paket Yenileme Zamanı ──────────────────────────────
  let html='';

  // Gün sırası (Süreye Göre): Pazartesi→Pazar
  const YEN_GUNLER=['pazartesi','salı','çarşamba','perşembe','cuma','cumartesi','pazar'];
  function yenGunIdx(si){const i=YEN_GUNLER.indexOf(String((si&&si.gun)||'').toLocaleLowerCase('tr').trim());return i<0?99:i;}
  function yenGunSirala(items){
    return items.slice().sort((a,b)=>yenGunIdx(a.sinif)-yenGunIdx(b.sinif)
      ||String(a.sinif.saat||'').localeCompare(String(b.sinif.saat||''))
      ||String(a.sinif.ad||'').localeCompare(String(b.sinif.ad||''),'tr')
      ||(a.og.ad+' '+(a.og.soyad||'')).localeCompare(b.og.ad+' '+(b.og.soyad||''),'tr'));
  }
  function yenGunBaslikHtml(si,ilk){
    const g=yenGunIdx(si)<99?si.gun:L3('Gün belirtilmemiş','No day set','День не указан');
    return '<div class="yen-gun-baslik" style="display:flex;align-items:center;gap:8px;padding:'+(ilk?'0':'6px')+' 2px 4px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);"><span>'+g+'</span><span style="flex:1;height:1px;background:color-mix(in srgb,var(--text) 18%,transparent);"></span></div>';
  }

  // Yenileme accordion helper
  function yenAccordion(grupId,baslik,items,badgeHtml,renkBar){
    const acik=YEN_ACIK.has(grupId);
    const _gunlu=(grupId==='yen_bitti'||grupId==='yen_son');if(_gunlu)items=yenGunSirala(items);let _sonGun=null;
    const kartlar=items.map(({og,kayit,sinif,dl,hesap})=>{
      let _gb='';if(_gunlu){const _gi=yenGunIdx(sinif);if(_gi!==_sonGun){_gb=yenGunBaslikHtml(sinif,_sonGun===null);_sonGun=_gi;}}
      const gh=hesap?hesap.hak:kayit.hak,gb=hesap?hesap.bitisTarih:kayit.bitisTarih;
      const bitti=gh<=0;
      const cls=bitti?'urgent':'soon';
      const dc=bitti?'gd-red':'gd-amber';
      const bc=bitti?'badge-red':'badge-amber';
      const dt=bitti?t('paket_bitti'):t('son_ders_kaldi');
      return _gb+`<div class="pay-alert ${cls}" style="margin-bottom:6px;padding:8px 10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
            <div class="glow-dot ${dc}" style="flex-shrink:0;"></div>
            <div style="min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div>
          </div>
          <span class="badge ${bc}" style="flex-shrink:0;white-space:nowrap;font-size:10px;">${dt}</span>
        </div>
        <div class="yen-kart-bilgi">${(()=>{const _m=manuelHakEtiketi(hesap)?manuelHakEtiketi(hesap).trim().replace(/^\(|\)$/g,''):'';const _d='<span class="bil-hap '+(bitti?'bil-yen-bitti':'bil-yen-son')+'">'+kalanDersMetni(hesap,gh)+'</span>';const _t='<span class="bil-hap">'+bitisKisa(gb)+'</span>';return '<div class="bil-satir" style="font-size:11px;"><span class="bil-hap">'+sinif.ad+'</span></div>'+'<div class="bil-satir bil-sar" style="font-size:11px;">'+_d+_t+'</div>';})()}</div>
        <div class="yen-btn-satir">${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''),sinif.ad,dl,dl<=0?'doldu':dl<=3?'yakin':'hatirla')}<button class="btn btn-green btn-sm" onclick="openOdemeModal('${og.id}','${sinif.id}')">＋ ${L3('Ödeme','Payment','Оплата')}</button><button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al','Deactivate','В пассив')}</button><button class="btn btn-cyan btn-sm" onclick="anaKayitDondur('${sinif.id}','${kayit.id}')">${kayit.donduruldu?'▶ '+(L3('Devam','Resume','Возобн.')):'🥶 '+(L3('Dondur','Freeze','Заморозить'))}</button></div>
      </div>`;
    }).join('');
    return `<div class="odeme-sinif-grup" style="margin-bottom:8px;overflow:hidden;${renkBar?`--grup-renk:${renkBar};`:''}">
      <div class="odeme-sinif-baslik" onclick="toggleYenGrup('${grupId}')" style="padding:12px 14px;">
        <div style="min-width:0;">
          <div style="font-size:14px;font-weight:600;color:var(--text);">${baslik}</div>
          ${badgeHtml}
        </div>
        <span class="odeme-sinif-chevron${acik?' open':''}" id="yen-chev-${grupId}">›</span>
      </div>
      <div id="yen-body-${grupId}" style="padding:8px 10px 4px;${acik?'display:block':'display:none'}">
        ${kartlar}
      </div>
    </div>`;
  }

  if(yaklasanlar.length){
    const _yAc=!!YEN_OZET_ACIK;
    const _yT=yenSay(yaklasanlar);
    const _yMap={};
    yaklasanlar.forEach(it=>{const m=(_yMap[it.sinif.id]=_yMap[it.sinif.id]||{si:it.sinif,b:0,s:0});if(yenHak(it)<=0)m.b++;else m.s++;});
    const _yHap=(n,renk)=>`<span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:34px;height:30px;border-radius:99px;font-size:12px;font-weight:700;font-family:'Fraunces',serif;${n?`color:${renk};background:color-mix(in srgb,${renk} 14%,transparent);border:1px solid color-mix(in srgb,${renk} 50%,transparent);`:'color:var(--text3);background:color-mix(in srgb,var(--text3) 8%,transparent);border:1px solid color-mix(in srgb,var(--text3) 32%,transparent);'}">${n||'–'}</span>`;
    const _yHap2=(n,renk,et,w)=>`<span class="tek-satir-sigdir" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:${w}px;height:26px;padding:0 6px;border-radius:99px;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;font-family:'Fraunces',serif;${n?`color:${renk};background:color-mix(in srgb,${renk} 14%,transparent);border:1px solid color-mix(in srgb,${renk} 50%,transparent);`:'color:var(--text3);background:color-mix(in srgb,var(--text3) 8%,transparent);border:1px solid color-mix(in srgb,var(--text3) 32%,transparent);'}">${n?n+' '+et:'–'}</span>`;
    const _yEtB=L3('Paket Bitti','Finished','Закончили пакет'),_yEtS=L3('Son Ders','Last Lesson','Последний урок');
    const _yTop=`<div class="yen-top" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;"><span style="flex:1;"></span><span style="display:flex;gap:6px;flex-shrink:0;">${_yHap2(_yT.bitti,'var(--accent)',_yEtB,84)}${_yHap2(_yT.son,'var(--amber)',_yEtS,74)}</span></div>`;
    const _ySatir=Object.values(_yMap).sort((a,b)=>yenGunIdx(a.si)-yenGunIdx(b.si)||String(a.si.saat||'').localeCompare(String(b.si.saat||''))||a.si.ad.localeCompare(b.si.ad,'tr'))
      .map(m=>{const _bg=yenGunIdx(m.si)===((simdikiZaman().getDay()+6)%7);return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:var(--bosluk,4px);">
        <span class="tek-satir-sigdir${_bg?' yen-bugun':''}" style="display:flex;align-items:center;box-sizing:border-box;min-width:0;flex:1;height:26px;padding:0 12px;border-radius:99px;font-size:12px;white-space:nowrap;color:var(--text);border:1px solid color-mix(in srgb,var(--text) 24%,transparent);background:color-mix(in srgb,var(--text) 5%,transparent);">${waHtmlEsc(m.si.ad)}</span>
        <span style="display:flex;gap:6px;flex-shrink:0;">${_yHap2(m.b,'var(--accent)',_yEtB,84)}${_yHap2(m.s,'var(--amber)',_yEtS,74)}</span></div>`;}).join('');
    const _yBlok=(n,etiket,renk)=>`<div style="flex:1 1 0;min-width:0;box-sizing:border-box;padding:8px 12px;border-radius:12px;border:1px solid color-mix(in srgb,${renk} 45%,transparent);border-left:3px solid ${renk};background:color-mix(in srgb,${renk} 9%,transparent);">
        <div style="font-family:'Fraunces',serif;font-size:28px;font-weight:600;line-height:1.1;color:${renk};">${n}</div>
        <div class="tek-satir-sigdir" style="font-size:11px;letter-spacing:.03em;color:var(--text2);margin-top:2px;white-space:nowrap;">${etiket}</div></div>`;
    html+=`<div class="yen-bolum" id="yen-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleYenBolum(event)">
      <span class="sec-title">${t('lbl_paket_yenileme')}</span>
      <span class="odeme-sinif-chevron${_yAc?' open':''}" id="yen-chev">›</span>
      <div class="grp-seg" id="yen-sekmeler" style="display:${_yAc?'flex':'none'};cursor:default;" onclick="event.stopPropagation()">
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sinif'?' active':''}" onclick="setYenGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sure'?' active':''}" onclick="setYenGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>
    <div id="yen-ozet" style="display:${_yAc?'none':'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleYenBolum(event)">
      <div hidden style="display:none!important;"></div>
      ${_ySatir}${_yTop}
    </div>
    <div id="yen-icerik" style="display:${_yAc?'block':'none'};">`;

    if(YEN_GRUPLAMA==='sinif'){
      // Sınıf bazlı
      const sinifMap={};
      yaklasanlar.forEach(item=>{
        const siAd=item.sinif.ad;
        if(!sinifMap[siAd])sinifMap[siAd]={si:item.sinif,items:[]};
        sinifMap[siAd].items.push(item);
      });
      Object.entries(sinifMap).sort((a,b)=>yenGunIdx(a[1].si)-yenGunIdx(b[1].si)||String(a[1].si.saat||'').localeCompare(String(b[1].si.saat||''))||a[0].localeCompare(b[0],'tr')).forEach(([siAd,{si,items}])=>{
        const acilIdx=S.siniflar.findIndex(s=>s.id===si.id);
        const renk=RENK_BAR[acilIdx%RENK_BAR.length]||'var(--cyan)';
        const _ys=yenSay(items);
        let badge=`<div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">`;
        if(_ys.bitti)badge+=`<span class="badge badge-red" style="font-size:10px;">${_ys.bitti} ${t('paket_bitti_kucuk')}</span>`;
        if(_ys.son)badge+=`<span class="badge badge-amber" style="font-size:10px;">${_ys.son} ${t('son_ders_kucuk')}</span>`;
        badge+='</div>';
        html+=yenAccordion('yen_sinif_'+si.id,siAd,items,badge,renk);
      });
    } else {
      // Süre bazlı
      const gruplar=[
        {id:'yen_bitti',baslik:t('paket_bitti_baslik'),items:[],renk:'var(--accent)'},
        {id:'yen_son',baslik:t('son_ders_baslik'),items:[],renk:'var(--amber)'},
      ];
      yaklasanlar.forEach(item=>{gruplar[yenHak(item)<=0?0:1].items.push(item);});
      gruplar.forEach(g=>{
        if(!g.items.length)return;
        const badge=`<div style="margin-top:3px;"><span class="badge badge-${g.id==='yen_bitti'?'red':'amber'}" style="font-size:10px;">${g.items.length} ${t('lbl_ogrenci_kucuk')}</span></div>`;
        html+=yenAccordion(g.id,g.baslik,g.items,badge,g.renk);
      });
    }
    html+='</div></div>';
  } else {
    html+='<div class="yen-bolum"><div class="sec-header" style="margin-top:0;"><span class="sec-title">'+t('lbl_paket_yenileme')+'</span></div><div class="empty" style="padding:14px 0 10px;"><div class="empty-icon" style="font-size:26px;">✓</div><div class="empty-text">'+t('yaklasan_yok')+'</div></div></div>';
  }

  // Bekleyen Ödeme — sınıfa eklenmiş ama bu ay hiç ödemesi olmayan aktif paket öğrencileri
  const bekGruplar={};
  const bekYeniKayit=[];
  const aktifOgrenciler=S.ogrenciler.filter(ogSayilanAktifMi);
  aktifOgrenciler.forEach(og=>{
    const kayitliSiniflar=S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===og.id));
    if(!kayitliSiniflar.length){
      // Sadece özel ders öğrencisiyse (işaretli ya da en az bir özel paketi varsa) bekleyen ödeme listesine düşmesin
      const ozelDersOgrencisiMi=og.sadeceOzelDers||S.ozelPaketler.some(p=>p.ogrenciId===og.id);
      if(!ozelDersOgrencisiMi)bekYeniKayit.push(og);
      return;
    }
    kayitliSiniflar.forEach(si=>{
      if((si.durum||'aktif')==='pasif')return; // kapalı sınıf için ödeme beklenmez
      const kayit=(si.kayitlar||[]).find(k=>k.ogrenciId===og.id);
      if(kayit&&kayit.donduruldu)return;
      if(kayit&&kayit.tip==='tekders')return;
      const buAyOdendi=S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id&&odemeAyiKapsiyorMu(o,bk));
      if(!buAyOdendi){
        // Daha önce ödeme alınmış ve ders hakkı (manuel dahil) hâlâ sürüyorsa ödeme beklenmez
        const _hicOd=!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id);
        const _h=hesaplaKayit(og.id,si.id);
        if(!_hicOd&&_h&&(_h.hak||0)>0)return;
        if(!bekGruplar[si.ad])bekGruplar[si.ad]={si,ogList:[]};
        bekGruplar[si.ad].ogList.push(og);
      }
    });
  });
  const yaklasanOgSiSet=new Set(yaklasanlar.map(y=>y.og.id+'_'+y.sinif.id));
  Object.values(bekGruplar).forEach(g=>{g.ogList=g.ogList.filter(og=>!yaklasanOgSiSet.has(og.id+'_'+g.si.id));});
  const bekGrupSirali=Object.keys(bekGruplar).sort((a,b)=>a.localeCompare(b,'tr'));
  const herhangiVar=bekYeniKayit.length>0||bekGrupSirali.some(k=>bekGruplar[k].ogList.length>0);

  // Tüm bekleyenler düz liste
  const tumBekleyenler=[];
  bekYeniKayit.forEach(og=>tumBekleyenler.push({og,si:null,hicOdeme:true,yeniKayit:true}));
  bekGrupSirali.forEach(siAd=>{
    const {si,ogList}=bekGruplar[siAd];
    ogList.forEach(og=>{
      const hicOdemeYok=!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id);
      tumBekleyenler.push({og,si,siAd,hicOdeme:hicOdemeYok,yeniKayit:false});
    });
  });

  function ogKarti(item){
    const {og,si,siAd,hicOdeme,yeniKayit}=item;
    if(yeniKayit){
      return `<div class="pay-alert soon" style="margin-bottom:8px;">
        <div class="cs-ust" style="align-items:flex-start;"><div style="min-width:0;flex:1;font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div><span class="cs-sag"><span class="badge badge-amber" style="white-space:nowrap;">${t('yeni_kayit')}</span></span></div>
        <div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;"><span class="bil-hap">${t('henuz_sinifa_eklenmedi')}</span></div>
        <div class="yen-btn-satir" style="margin-top:6px;">${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''))}<button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al','Deactivate','В пассив')}</button></div>
      </div>`;
    }
    const kayitX=(si.kayitlar||[]).find(k=>k.ogrenciId===og.id);
    const alertCls=hicOdeme?'soon':'ok';
    const dotCls=hicOdeme?'gd-amber':'gd-orange';
    const badgeCls=hicOdeme?'badge-amber':'badge-orange';
    const badgeTxt=hicOdeme?t('ilk_odeme'):t('bekliyor');
    const altTxt=hicOdeme?t('ilk_odeme_bekleniyor'):t('bu_ay_odeme_girilmedi');
    return `<div class="pay-alert ${alertCls}" style="margin-bottom:8px;">
      <div class="cs-ust" style="align-items:flex-start;"><div style="min-width:0;flex:1;font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div><span class="cs-sag"><span class="badge ${badgeCls}" style="white-space:nowrap;">${badgeTxt}</span></span></div>
      <div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;"><span class="bil-hap">${siAd}</span>${(()=>{if(hicOdeme)return '';let _h=null;try{_h=hesaplaKayit(og.id,si.id);}catch(e){}if(!_h)return '';return '<span class="bil-hap">'+kalanDersMetni(_h,_h.hak)+'</span>'+(_h.bitisTarih?'<span class="bil-hap">'+bitisKisa(_h.bitisTarih)+'</span>':'');})()}</div>
      <div class="yen-btn-satir" style="margin-top:6px;">
        ${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''),siAd)}
        <button class="btn btn-accent btn-sm" onclick="openOdemeModal('${og.id}','${si.id}')">＋ ${L3('Ödeme','Payment','Оплата')}</button>
        <button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al','Deactivate','В пассив')}</button>
        ${kayitX?`<button class="btn btn-cyan btn-sm" onclick="anaKayitDondur('${si.id}','${kayitX.id}')">${kayitX.donduruldu?'▶ '+(L3('Devam','Resume','Возобн.')):'🥶 '+(L3('Dondur','Freeze','Заморозить'))}</button>`:''}
      </div>
    </div>`;
  }

  function accordionGrup(grupId,baslik,items,badgeHtml='',renkBar=''){
    const acik=BEK_ACIK.has(grupId);
    return `<div class="odeme-sinif-grup" style="margin-bottom:8px;overflow:hidden;${renkBar?`--grup-renk:${renkBar};`:''}">
      <div class="odeme-sinif-baslik" onclick="toggleBekGrup('${grupId}')" style="padding:12px 14px;">
        <div style="min-width:0;">
          <div style="font-size:14px;font-weight:600;color:var(--text);">${baslik}</div>
          ${badgeHtml}
        </div>
        <span class="odeme-sinif-chevron${acik?' open':''}" id="bek-chev-${grupId}">›</span>
      </div>
      <div id="bek-body-${grupId}" style="padding:8px 10px 4px;${acik?'display:block':'display:none'}">
        ${items.map(ogKarti).join('')}
      </div>
    </div>`;
  }

  if(herhangiVar){
    html+=`<div class="yen-bolum yen-bekleyen"><div class="sec-header" style="margin-top:0;">
      <span class="sec-title">${t('bekleyen_odeme')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${tumBekleyenler.length})</span></span>
      <div class="grp-seg">
        <button class="grp-seg-btn${BEK_GRUPLAMA==='sinif'?' active':''}" onclick="setBekGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${BEK_GRUPLAMA==='sure'?' active':''}" onclick="setBekGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>`;

    if(BEK_GRUPLAMA==='sinif'){
      // Yeni kayıt grubu
      if(bekYeniKayit.length){
        const items=bekYeniKayit.map(og=>({og,si:null,yeniKayit:true,hicOdeme:true}));
        const badge=`<div style="margin-top:3px;"><span class="badge badge-amber" style="font-size:10px;">${bekYeniKayit.length} ${t('lbl_ogrenci_kucuk')}</span></div>`;
        html+=accordionGrup('__yeni__',t('yeni_kayit'),items,badge,'var(--amber)');
      }
      // Sınıf grupları — sınıf renk çubuğuyla
      bekGrupSirali.forEach((siAd,i)=>{
        const {si,ogList}=bekGruplar[siAd];
        if(!ogList.length)return;
        const ilkOdemeBek=ogList.filter(og=>!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id)).length;
        const buAyBek=ogList.length-ilkOdemeBek;
        let badgeHtml=`<div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">`;
        if(ilkOdemeBek)badgeHtml+=`<span class="badge badge-amber" style="font-size:10px;">${ilkOdemeBek} ${t('ilk_odeme_kucuk')}</span>`;
        if(buAyBek)badgeHtml+=`<span class="badge badge-cyan" style="font-size:10px;">${buAyBek} ${t('bu_ay_bekliyor')}</span>`;
        badgeHtml+='</div>';
        const items=ogList.map(og=>{
          const hicOdemeYok=!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id);
          return{og,si,siAd,hicOdeme:hicOdemeYok,yeniKayit:false};
        });
        const renk=RENK_BAR[(S.siniflar.findIndex(s=>s.id===si.id))%RENK_BAR.length]||'var(--cyan)';
        html+=accordionGrup('sinif_'+si.id,siAd,items,badgeHtml,renk);
      });
    } else {
      // Süre bazlı gruplama
      const gruplama=[
        {id:'sure_gecmis',baslik:t('son_ders_geldi_baslik'),items:[],badge:'badge-red',renk:'var(--accent)'},
        {id:'sure_doldu',baslik:t('sure_doldu'),items:[],badge:'badge-amber',renk:'var(--amber)'},
        {id:'sure_1_3',baslik:t('gun_1_3_kaldi'),items:[],badge:'badge-amber',renk:'var(--amber)'},
        {id:'sure_4_7',baslik:t('gun_4_7_kaldi'),items:[],badge:'badge-cyan',renk:'var(--cyan)'},
        {id:'sure_ilk',baslik:t('ilk_odeme_bekleniyor_baslik'),items:[],badge:'badge-amber',renk:'var(--amber)'},
        {id:'sure_ay',baslik:t('bu_ay_odeme_bekleniyor'),items:[],badge:'badge-gray',renk:'var(--text3)'},
      ];
      tumBekleyenler.forEach(item=>{
        if(item.yeniKayit){gruplama[4].items.push(item);return;}
        if(item.hicOdeme){gruplama[4].items.push(item);return;}
        const kayit=(item.si.kayitlar||[]).find(k=>k.ogrenciId===item.og.id&&k.tip==='paket');
        if(!kayit){gruplama[5].items.push(item);return;}
        const h=hesaplaKayit(item.og.id,item.si.id);
        const gh=h?h.hak:kayit.hak;
        const dl=daysLeft(h?h.bitisTarih:kayit.bitisTarih);
        if(dl<=0&&gh===0)gruplama[0].items.push(item);
        else if(dl<=0&&gh>0)gruplama[1].items.push(item);
        else if(dl<=3)gruplama[2].items.push(item);
        else if(dl<=7)gruplama[3].items.push(item);
        else gruplama[5].items.push(item);
      });
      gruplama.forEach(g=>{
        if(!g.items.length)return;
        const badge=`<div style="margin-top:3px;"><span class="badge ${g.badge}" style="font-size:10px;">${g.items.length} ${t('lbl_ogrenci_kucuk')}</span></div>`;
        html+=accordionGrup(g.id,g.baslik,g.items,badge,g.renk);
      });
    }
    html+='</div>';
  }

  // Pasife alma önerisi: gecikmesi 2+ ders olan aktif öğrenciler (yalnızca öneri, otomatik işlem yok)
  try{
    const _po=[];
    S.siniflar.forEach(si=>{
      if((si.durum||'aktif')==='pasif')return;
      (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
        if(k.tip!=='paket'||k.donduruldu)return;
        const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
        if(!og||(og.durum||'aktif')!=='aktif'||ogAsistanMi(og))return;
        const h=hesaplaKayit(k.ogrenciId,si.id);
        if(h&&(h.hak||0)<=0&&(h.borc||0)>=1)_po.push({og,si,borc:h.borc});
      });
    });
    _po.sort((a,b)=>b.borc-a.borc||((a.og.ad||'')+' '+(a.og.soyad||'')).localeCompare((b.og.ad||'')+' '+(b.og.soyad||''),'tr'));
    if(_po.length){
      const _ac=!!PASIF_ONERI_ACIK;
      html+=`<div class="odeme-sinif-grup" style="margin:10px 0 8px;overflow:hidden;--grup-renk:var(--accent);">
        <div class="odeme-sinif-baslik" onclick="togglePasifOneri()" style="padding:12px 14px;">
          <div style="min-width:0;">
            <div style="font-size:14px;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${L3('Pasife Alma Önerisi','Suggested to Deactivate','Предложено отключить')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${_po.length})</span></div>
            <div class="tek-satir-sigdir" style="font-size:11.5px;color:var(--text3);margin-top:2px;">${L3('Dersi eksiye düşenler','Lessons overdue','Есть долг по занятиям')}</div>
          </div>
          <span class="odeme-sinif-chevron${_ac?' open':''}" id="pasif-oneri-chev">›</span>
        </div>
        <div id="pasif-oneri-body" style="padding:8px 10px 4px;display:${_ac?'block':'none'};">`
        +_po.map(({og,si,borc})=>`<div class="pay-alert soon" style="margin-bottom:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;">
              <div class="glow-dot gd-red"></div>
              <div style="min-width:0;flex:1 1 auto;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc((og.ad||'')+' '+(og.soyad||''))}</div>
              <div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${waHtmlEsc(si.ad)}</div></div>
            </div>
            <span class="badge badge-red" style="flex-shrink:0;white-space:nowrap;">−${borc} ${t('ders')}</span>
          </div>
          <div class="yen-btn-satir" style="margin-top:6px;">${waBtnPopup(og.tel,(og.ad||'')+' '+(og.soyad||''),si.ad)}<button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al','Deactivate','В пассив')}</button></div>
        </div>`).join('')
        +`</div></div>`;
    }
  }catch(e){console.error('Pasife alma önerisi',e);}

  // Özel ders: ödemesi eksik paketler — ayrı çerçevede (toplam ücretin alınmayan kısmı)
  try{
    const ozelEksik=(S.ozelPaketler||[]).filter(p=>ozelPaketEksikTutar(p)>0.0001).map(p=>({p,og:S.ogrenciler.find(o=>o.id===p.ogrenciId)})).filter(x=>x.og)
      .sort((a,b)=>((a.og.ad||'')+' '+(a.og.soyad||'')).localeCompare((b.og.ad||'')+' '+(b.og.soyad||''),'tr'));
    if(ozelEksik.length){
      const toplamEksik=ozelEksik.reduce((t0,x)=>t0+ozelPaketEksikTutar(x.p),0);
      const _acik=!!OZEL_EKSIK_ACIK;
      const _paketToplam=ozelEksik.reduce((t0,x)=>t0+(Number(x.p.tutar)||0),0);
      const _alinan=Math.max(0,_paketToplam-toplamEksik);
      const _pct=_paketToplam>0?Math.max(0,Math.min(100,Math.round(_alinan/_paketToplam*100))):0;
      const _ogSay=new Set(ozelEksik.map(x=>x.og.id)).size;
      const _ruN=(n,a,b,c)=>(n%10===1&&n%100!==11)?a:((n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?b:c);
      const _para=v=>Math.round(v).toLocaleString(LC())+' ₺';
      const _ogMap={};ozelEksik.forEach(x=>{const k=x.og.id;if(!_ogMap[k])_ogMap[k]={ad:((x.og.ad||'')+' '+(x.og.soyad||'')).trim(),ek:0};_ogMap[k].ek+=ozelPaketEksikTutar(x.p);});
      const _sirali=Object.values(_ogMap).sort((a,b)=>b.ek-a.ek||a.ad.localeCompare(b.ad,'tr'));
      const _tum=_sirali.map(x=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;min-height:26px;margin-bottom:var(--bosluk);">
          <span style="display:flex;align-items:center;box-sizing:border-box;min-width:0;flex:1;height:26px;padding:0 12px;border-radius:99px;font-size:12px;color:var(--text);border:1px solid color-mix(in srgb,var(--text) 24%,transparent);background:color-mix(in srgb,var(--text) 5%,transparent);"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${waHtmlEsc(x.ad)}</span></span>
          <span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:74px;height:26px;padding:0 10px;border-radius:99px;font-size:12px;font-weight:700;font-family:'Fraunces',serif;white-space:nowrap;flex-shrink:0;color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);border:1px solid color-mix(in srgb,var(--accent) 50%,transparent);">${_para(x.ek)}</span></div>`).join('');
      html+=`<div class="yen-bolum yen-bekleyen" id="ozel-eksik-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleOzelEksik()">
        <span class="sec-title">${L3('Özel Ders · Eksik Ödemeler','Private Lessons · Unpaid','Частные · Долги')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${ozelEksik.length})</span></span>
        <span style="display:flex;align-items:center;gap:10px;"><span id="ozel-eksik-hdr-top" style="font-size:12px;font-weight:700;color:var(--accent);display:${_acik?'inline':'none'};">${_para(toplamEksik)}</span><span class="odeme-sinif-chevron${_acik?' open':''}" id="ozel-eksik-chev">›</span></span>
      </div>
      <div id="ozel-eksik-ozet" style="display:${_acik?'none':'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleOzelEksik()">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;">
          <span class="tek-satir-sigdir" style="font-family:'Fraunces',serif;font-size:26px;font-weight:600;line-height:1.2;color:var(--accent);min-width:0;">${_para(toplamEksik)}</span>
          <span class="tek-satir-sigdir" style="flex:none;font-size:12px;color:var(--text3);">${L3('%'+_pct+' tahsil edildi','%'+_pct+' collected','получено %'+_pct)}</span>
        </div>
        <div style="box-sizing:border-box;height:16px;padding:3px;border-radius:999px;margin:8px 0 10px;border:1px solid color-mix(in srgb,var(--accent) 45%,transparent);background:color-mix(in srgb,var(--accent) 14%,transparent);overflow:hidden;"><div style="height:100%;width:${_pct}%;min-width:${_pct>0?6:0}px;border-radius:999px;background:var(--green);"></div></div>
        ${_tum}
      </div>
      <div id="ozel-eksik-liste" style="display:${_acik?'block':'none'};">`+ozelEksik.map(({p,og})=>{
        const ek=ozelPaketEksikTutar(p),tp=Number(p.tutar)||0,ad=((og.ad||'')+' '+(og.soyad||'')).trim();
        return `<div class="pay-alert soon" style="margin-bottom:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;">
              <div class="glow-dot gd-red"></div>
              <div style="min-width:0;flex:1 1 auto;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc(ad)}</div>
              <div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${fmtSaat(p.toplamSaat)} ${t('saatlik_paket')||''} · ${tp.toLocaleString(LC())} ₺ ${L3('toplam','total','всего')}</div></div>
            </div>
            <span class="badge badge-red" style="flex-shrink:0;white-space:nowrap;">${ek.toLocaleString(LC())} ₺ ${t('odeme_eksik_kisa')}</span>
          </div>
          <div class="yen-btn-satir" style="margin-top:6px;">
            ${waBtnPopup(og.tel,ad)}
            <button class="btn btn-accent btn-sm" onclick="openOzelOdemeModal('${p.id}')">＋ ${L3('Ödeme','Payment','Оплата')}</button>
          </div>
        </div>`;
      }).join('')+'</div></div>';
    }
  }catch(e){console.error('Özel eksik ödeme bölümü',e);}

  el.innerHTML=html||'<div class="empty"><div class="empty-icon">✓</div><div class="empty-text">'+t('her_sey_yolunda')+'</div></div>';
  try{odemeSatirSigdir();}catch(e){} // Özel ders eksik ödeme alt satırı tek satıra sığar
}

// Başka modüllerden değiştirilebilen değerler
export function ata_renderAnasayfa(v) { return (renderAnasayfa = v); }
