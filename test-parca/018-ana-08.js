
function demoAra(q){
  const liste=document.getElementById('demo-liste');
  const aktifler=S.ogrenciler.filter(ogSayilanAktifMi);
  const filtre=q.trim().toLowerCase();
  const sonuclar=filtre?aktifler.filter(o=>(o.ad+' '+(o.soyad||'')).toLowerCase().includes(filtre)):aktifler;
  let html=`<div onclick="demoOgrenciSec(null)" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border2);background:var(--surface2);cursor:pointer;">
    <div style="width:36px;height:36px;border-radius:50%;background:var(--purplebg);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;">🎭</div>
    <div><div style="font-size:14px;font-weight:600;">${t('demo_mod')}</div><div style="font-size:12px;color:var(--text3);">${t('gercek_veri_yok')}</div></div>
  </div>`;
  html+=sonuclar.map(og=>{
    const initials=(og.ad[0]+(og.soyad?og.soyad[0]:'')).toUpperCase();
    const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
    return `<div onclick="demoOgrenciSec('${og.id}')" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--border2);background:var(--surface);cursor:pointer;">
      <div><div style="font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div><div style="font-size:12px;color:var(--text3);">${siniflar.map(s=>s.ad).join(', ')||t('sinif_yok')}</div></div>
    </div>`;
  }).join('');
  liste.innerHTML=html;
}
// ── ÇAKIŞAN ÖDEMELER (aynı öğrenci, farklı sınıf, çakışan aylar) ────────
let SO_TIP='hafta', SO_ARAMA='';
function openSonOdemelerModal(){SO_ARAMA='';{const i=document.getElementById('so-arama-input');if(i)i.value='';}sonOdemelerFiltre('hafta');openModal('m-son-odemeler');}
function soAramaDegisti(val){
  SO_ARAMA=val;
  sonOdemelerFiltre(SO_TIP);
  const inp=document.getElementById('so-arama-input');
  if(inp){inp.focus();inp.setSelectionRange(inp.value.length,inp.value.length);}
}
function soAramaTemizle(){SO_ARAMA='';const i=document.getElementById('so-arama-input');if(i){i.value='';i.focus();}sonOdemelerFiltre(SO_TIP);}
function sonOdemelerFiltre(tip){
  SO_TIP=tip;
  ['hafta','ay','tumu'].forEach(t=>{
    const b=document.getElementById('so-'+t+'-btn');
    if(b){b.className='btn btn-'+(tip===t?'accent':'ghost')+' btn-sm';b.style.flex='1';}
  });
  const temizleBtn=document.getElementById('so-arama-temizle');
  if(temizleBtn)temizleBtn.style.display=SO_ARAMA?'block':'none';
  const simdi=Date.now();
  const limit=tip==='hafta'?7*24*60*60*1000:tip==='ay'?30*24*60*60*1000:null;
  // Grup ödemeleri + özel ders paket ödemeleri tek listede, zamana göre yeni → eski
  const _ozelZaman=(o,p)=>{
    if(o.olusturma)return{ts:o.olusturma,saatli:true};
    const m=/^od([0-9a-z]{8})/.exec(o.id||'');if(m){const v=parseInt(m[1],36);if(v>1e12&&v<4e12)return{ts:v,saatli:true};}
    const t0=new Date((o.tarih||p.tarih||'')+'T12:00:00').getTime();return{ts:isNaN(t0)?0:t0,saatli:false};
  };
  let liste=S.odemeler.map(o=>{ // 'olusturma' alanı olmayan (eski/başka yoldan girilmiş) ödemeler de listelenir: zaman ödeme tarihinden alınır
    const ts=o.olusturma||(o.tarih?new Date(o.tarih+'T12:00:00').getTime():0);
    return ts&&!isNaN(ts)?{...o,_ts:ts,_saatli:!!o.olusturma,_tarih:o.tarih||''}:null;
  }).filter(Boolean);
  S.ozelPaketler.forEach(p=>ozelPaketOdemeleri(p).forEach(o=>{const z=_ozelZaman(o,p);if(!z.ts)return;liste.push({id:o.id,tutar:o.tutar,yontem:o.yontem,ogrenciId:p.ogrenciId,_ozel:true,_paket:p,_ts:z.ts,_saatli:z.saatli,_tarih:o.tarih||p.tarih||''});}));
  if(limit)liste=liste.filter(o=>(simdi-o._ts)<=limit);
  liste.sort((a,b)=>(b._tarih||'').localeCompare(a._tarih||'')||b._ts-a._ts); // ödeme tarihine göre yeni → eski, aynı günde girilme sırasına göre
  const aramaKucuk=SO_ARAMA.trim().toLocaleLowerCase('tr');
  if(aramaKucuk){
    liste=liste.filter(od=>{
      const og=S.ogrenciler.find(o=>o.id===od.ogrenciId);
      return og&&(og.ad+' '+(og.soyad||'')).toLocaleLowerCase('tr').includes(aramaKucuk);
    });
  }
  const el=document.getElementById('son-odemeler-liste');
  if(!liste.length){el.innerHTML='<div class="empty"><div class="empty-icon">◎</div><div class="empty-text">'+(aramaKucuk?`"${SO_ARAMA}" ile eşleşen ödeme bulunamadı.`:t('bu_donemde_odeme_yok'))+'</div></div>';return;}
  el.innerHTML=liste.map(od=>{
    const og=S.ogrenciler.find(o=>o.id===od.ogrenciId);
    const si=S.siniflar.find(s=>s.id===od.sinifId);
    // Görünen tarih (grup ve özel ders), ödemenin girilen "Ödeme Tarihi"dir (ödeme ekranıyla aynı); saat, girildiği güne denk geliyorsa eklenir
    let tarihFmt;
    if(od._tarih){
      const gun=new Date(od._tarih+'T12:00:00');
      const ayniGun=od._saatli&&new Date(od._ts).toDateString()===gun.toDateString();
      tarihFmt=ayniGun?new Date(od._ts).toLocaleDateString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):gun.toLocaleDateString(LC(),{day:'numeric',month:'long'});
    }else tarihFmt=new Date(od._ts).toLocaleDateString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
    const ayFmt=[...new Set((od.aylar||[]).map(a=>ogDonemNoG(a,od.ogrenciId,od.sinifId)))].join(', ');
    const siIdx=si?S.siniflar.indexOf(si):-1;
    const kRenk=siIdx>=0?RENK_BAR[siIdx%RENK_BAR.length]:'var(--purple)'; // sınıf rengi; sınıfsız (özel ders vb.) mor
    const odTikla=od._ozel?`openOzelOdemeModal('${od._paket.id}')`:`openOdemeModal('${od.ogrenciId}','${od.sinifId}','${od.id}')`;
    const odAlt=od._ozel?(t('ozel_dersler')+' · '+fmtSaat(Number(od._paket.toplamSaat)||0)+' '+t('saatlik_paket')):((si?si.ad:'—')+(ayFmt?' · '+ayFmt:''));
    return `<div class="odeme-gecmis-item" style="cursor:pointer;--k:${kRenk};background:linear-gradient(135deg,color-mix(in srgb,var(--k) 15%,var(--surface2)),color-mix(in srgb,var(--k) 4%,var(--surface)) 75%);border:1px solid color-mix(in srgb,var(--k) 45%,var(--border2));border-left:3px solid var(--k);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px;" onclick="${odTikla}">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:3px;">
        <div style="font-size:14px;font-weight:600;">${og?og.ad+' '+(og.soyad||''):'—'}</div>
        <span style="color:var(--green);font-size:15px;font-weight:700;">${odTutarMetni(od)}</span>
      </div>
      <div style="font-size:12px;color:var(--text3);">${odAlt}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:2px;">${tarihFmt} · ${od.yontem||'—'}${od._tarih&&od._tarih>bugunTarih()?' <span class="badge badge-amber" style="font-size:10px;margin-left:4px;">⏳ İleri tarihli</span>':''}</div>
    </div>`;
  }).join('');
}
