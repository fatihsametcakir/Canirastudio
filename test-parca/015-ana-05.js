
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
// ── EXCEL EXPORT ───────────────────────────────────────
const TX_EXCEL={
en:{Ad:'First Name',Soyad:'Last Name',Telefon:'Phone',Durum:'Status',Cinsiyet:'Gender',Aktif:'Active',Pasif:'Inactive',Kadın:'Female',Erkek:'Male',Gün:'Day',Ay:'Month',Tarih:'Date',Not:'Note',Saat:'Hours',Sınıf:'Class',Öğrenci:'Student',Detay:'Details',Yöntem:'Method','Kapsanan Aylar':'Covered Months','Kayıtlı Sınıflar':'Enrolled Classes','Paket (₺)':'Package (₺)','Tutar (₺)':'Amount (₺)','Ödenen (₺)':'Paid (₺)',Öğrenciler:'Students',Sınıflar:'Classes',Ödemeler:'Payments','Özel Dersler':'Private Lessons','Gelir Özeti':'Income Summary'},
ru:{Ad:'Имя',Soyad:'Фамилия',Telefon:'Телефон',Durum:'Статус',Cinsiyet:'Пол',Aktif:'Активен',Pasif:'Неактивен',Kadın:'Женский',Erkek:'Мужской',Gün:'День',Ay:'Месяц',Tarih:'Дата',Not:'Заметка',Saat:'Часы',Sınıf:'Класс',Öğrenci:'Ученик',Detay:'Детали',Yöntem:'Способ','Kapsanan Aylar':'Охваченные месяцы','Kayıtlı Sınıflar':'Классы','Paket (₺)':'Пакет (₺)','Tutar (₺)':'Сумма (₺)','Ödenen (₺)':'Оплачено (₺)',Öğrenciler:'Ученики',Sınıflar:'Классы',Ödemeler:'Платежи','Özel Dersler':'Частные уроки','Gelir Özeti':'Сводка доходов'}};
function excelIndir(){
  sifreliOnayAc('Excel indirme','Devam etmek için şifrenizi girmeniz gerekmektedir.',()=>excelIndirGercek(),{ikon:'📊',btn:'Excel İndir',satirlar:[{t:'Dosya öğrenci, ödeme ve gelir bilgilerini içerir. Güvenli bir yerde saklayın, kimseyle paylaşmayın.'}]});
}
function excelIndirGercek(){
  const btn=document.getElementById('excel-indir-btn');
  if(btn){btn.textContent='⏳ Hazırlanıyor...';btn.disabled=true;}

  try{
    // Excel başlıkları ve sayfa adları seçili dilde yazılsın
    var _xj=XLSX.utils.json_to_sheet,_xb=XLSX.utils.book_append_sheet;
    const xc=v=>{if(typeof v!=='string'||LANG==='tr')return v;const m=TX_EXCEL[LANG]&&TX_EXCEL[LANG][v];return m!==undefined?m:txCevir(v);};
    XLSX.utils.json_to_sheet=function(rows,o){return _xj.call(this,rows.map(r=>{const n={};Object.keys(r).forEach(k=>{n[xc(k)]=xc(r[k]);});return n;}),o);};
    XLSX.utils.book_append_sheet=function(wb,ws,name){return _xb.call(this,wb,ws,String(xc(name)).slice(0,31));};
    const wb=XLSX.utils.book_new();
    const tarihStr=simdikiZaman().toLocaleDateString(LC()).replace(/\./g,'-');

    // ── 1. Öğrenciler ──────────────────────────────────
    const ogRows=S.ogrenciler.map(og=>{
      const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id)).map(s=>s.ad).join(', ');
      const toplamOdeme=S.odemeler.filter(o=>o.ogrenciId===og.id).reduce((t,o)=>t+(o.tutar||0)-((o.iade&&o.iade.tutar)||0),0);
      return{
        'Ad':og.ad,
        'Soyad':og.soyad||'',
        'Cinsiyet':og.cinsiyet==='e'?'Erkek':'Kadın',
        'Telefon':og.tel||'',
        'Durum':(og.durum||'aktif')==='aktif'?'Aktif':'Pasif',
        'Kayıtlı Sınıflar':siniflar||'—',
        'Toplam Ödeme (₺)':toplamOdeme,
        'Not':og.not||''
      };
    }).sort((a,b)=>a['Ad'].localeCompare(b['Ad'],'tr'));
    const wsOg=XLSX.utils.json_to_sheet(ogRows);
    wsOg['!cols']=[{wch:14},{wch:14},{wch:8},{wch:16},{wch:8},{wch:28},{wch:16},{wch:30}];
    XLSX.utils.book_append_sheet(wb,wsOg,'Öğrenciler');

    // ── 2. Sınıflar ────────────────────────────────────
    const siRows=[];
    [...S.siniflar].sort((a,b)=>a.ad.localeCompare(b.ad,'tr')).forEach(si=>{
      const kayitlar=si.kayitlar||[];
      if(!kayitlar.length){
        siRows.push({'Sınıf':si.ad,'Gün':si.gun,'Saat':si.saat,'Paket (₺)':si.paket||0,'Tek Ders (₺)':si.tekders||0,'Öğrenci':'—','Kayıt Türü':'','Bitiş Tarihi':''});
      } else {
        kayitlar.forEach(k=>{
          const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
          const h=hesaplaKayit(k.ogrenciId,si.id);
          siRows.push({
            'Sınıf':si.ad,'Gün':si.gun,'Saat':si.saat,
            'Paket (₺)':si.paket||0,'Tek Ders (₺)':si.tekders||0,
            'Öğrenci':og?og.ad+' '+(og.soyad||''):'—',
            'Kayıt Türü':k.tip==='paket'?'4 Haftalık Paket':'Tek Ders',
            'Kalan Ders (toplam)':k.tip!=='paket'?'':(h?h.hak:k.hak),
            'Paket Dersi':k.tip!=='paket'?'':(h?Math.max(0,h.hak-(h.manuel>0?h.manuel:0)):k.hak),
            'Manuel Hak':k.tip!=='paket'?'':(h&&h.manuel>0?h.manuel:0),
            'Bitiş Tarihi':k.tip!=='paket'?'':(h?h.bitisTarih:k.bitisTarih)
          });
        });
      }
    });
    const wsSi=XLSX.utils.json_to_sheet(siRows);
    wsSi['!cols']=[{wch:22},{wch:12},{wch:8},{wch:12},{wch:12},{wch:20},{wch:18},{wch:12},{wch:14}];
    XLSX.utils.book_append_sheet(wb,wsSi,'Sınıflar');

    // ── 3. Ödemeler ────────────────────────────────────
    const odRows=[...S.odemeler].sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||'')).map(od=>{
      const og=S.ogrenciler.find(o=>o.id===od.ogrenciId);
      const si=S.siniflar.find(s=>s.id===od.sinifId);
      return{
        'Tarih':od.tarih||'',
        'Öğrenci':og?og.ad+' '+(og.soyad||''):'—',
        'Sınıf':si?si.ad:'—',
        'Tutar (₺)':od.tutar||0,
        'Yöntem':od.yontem||'',
        'Kapsanan Aylar':(od.aylar||[]).map(a=>ayLabel(a)).join(', '),
        'Not':od.not||''
      };
    });
    const wsOd=XLSX.utils.json_to_sheet(odRows);
    wsOd['!cols']=[{wch:12},{wch:20},{wch:22},{wch:12},{wch:12},{wch:30},{wch:20}];
    XLSX.utils.book_append_sheet(wb,wsOd,'Ödemeler');

    // ── 4. Aylık Gelir ─────────────────────────────────
    const ayMap={};
    S.odemeler.forEach(od=>{
      const si=S.siniflar.find(s=>s.id===od.sinifId);
      const odK2=od.tarih?ayKey(new Date(od.tarih+'T00:00:00').getFullYear(),new Date(od.tarih+'T00:00:00').getMonth()+1):null;
      if(odK2){
        if(!ayMap[odK2])ayMap[odK2]={toplam:0,adet:0,siniflar:{}};
        ayMap[odK2].toplam+=od.tutar||0;ayMap[odK2].adet++;
        const sAd=si?si.ad:'Diğer';
        ayMap[odK2].siniflar[sAd]=(ayMap[odK2].siniflar[sAd]||0)+(od.tutar||0);
      }
    });
    ozelGelirKalemleri().forEach(p=>{
      if(!p.tarih)return;
      const d=new Date(p.tarih+'T00:00:00');
      const k=ayKey(d.getFullYear(),d.getMonth()+1);
      const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);
      if(!ayMap[k])ayMap[k]={toplam:0,adet:0,siniflar:{}};
      ayMap[k].toplam+=p.tutar||0;ayMap[k].adet++;
      const label='Özel Ders'+(og?' ('+og.ad+')':'');
      ayMap[k].siniflar[label]=(ayMap[k].siniflar[label]||0)+(p.tutar||0);
    });
    const gelirRows=Object.entries(ayMap).sort((a,b)=>b[0].localeCompare(a[0])).map(([k,v])=>({
      'Ay':ayLabel(k),
      'Toplam Gelir (₺)':v.toplam,
      'Ödeme Adedi':v.adet,
      'Detay':Object.entries(v.siniflar).map(([s,t])=>s+': '+t.toLocaleString(LC())+' ₺').join(' | ')
    }));
    const wsGelir=XLSX.utils.json_to_sheet(gelirRows);
    wsGelir['!cols']=[{wch:14},{wch:16},{wch:14},{wch:60}];
    XLSX.utils.book_append_sheet(wb,wsGelir,'Aylık Gelir');

    // ── 5. Özel Dersler ────────────────────────────────
    const ozelRows=[];
    ozelDersOgrencileri().forEach(og=>{
      const paketler=S.ozelPaketler.filter(p=>p.ogrenciId===og.id).sort((a,b)=>b.olusturma-a.olusturma);
      if(!paketler.length){
        ozelRows.push({'Öğrenci':og.ad+' '+(og.soyad||''),'Telefon':og.tel||'','Toplam Saat':'','Yapılan Saat':'','Kalan Saat':'','Tutar (₺)':'','Ödenen (₺)':'','Kalan Ödeme (₺)':'','Ödeme Tarihi':'','Durum':''});
      } else {
        paketler.forEach(p=>{
          const kalan=Math.round((p.toplamSaat-p.yapilanSaat)*10)/10;
          ozelRows.push({
            'Öğrenci':og.ad+' '+(og.soyad||''),
            'Telefon':og.tel||'',
            'Toplam Saat':p.toplamSaat,
            'Yapılan Saat':p.yapilanSaat,
            'Kalan Saat':kalan,
            'Tutar (₺)':p.tutar||0,
            'Ödenen (₺)':ozelPaketOdenen(p),
            'Kalan Ödeme (₺)':ozelPaketEksikTutar(p),
            'Ödeme Tarihi':p.tarih||'',
            'Durum':kalan<=0?'Tamamlandı':'Aktif'
          });
        });
      }
    });
    const wsOzel=XLSX.utils.json_to_sheet(ozelRows);
    wsOzel['!cols']=[{wch:18},{wch:14},{wch:12},{wch:12},{wch:12},{wch:12},{wch:12},{wch:14},{wch:14},{wch:12}];
    XLSX.utils.book_append_sheet(wb,wsOzel,'Özel Dersler');

    // İndir
    XLSX.writeFile(wb,`dans-studio-${tarihStr}.xlsx`);

  } catch(e){
    alert('Excel oluşturulurken hata: '+e.message);
  } finally {
    try{if(typeof _xj==='function')XLSX.utils.json_to_sheet=_xj;if(typeof _xb==='function')XLSX.utils.book_append_sheet=_xb;}catch(e){}
    if(btn){btn.innerHTML='<span>📥</span> Excel İndir (.xlsx)';btn.disabled=false;}
  }
}

// Uygulamadaki TÜM Firestore koleksiyonları — yedekleme/geri yükleme bunları kapsar
const TUM_KOLEKSIYONLAR=['ogrenciler','siniflar','odemeler','ozelOgrenciler','ozelPaketler','ozelSeanslar','egitmenler','tatiller','videoSiniflar','yoklamalar','gider_ayarlari','ayarlar','ogrenci_hesaplar','ogrenci_notlar','ogrenciGecmisi','sinifGecmisi','onay_talepleri'];

// Bir koleksiyondaki TÜM belgeleri (300 belge sınırını sayfalayarak aşar) çeker
async function fsTumBelgeler(col){
  let acc=[];
  let url=`${FS_API}/${col}?pageSize=300&key=${FS_KEY}`;
  while(true){
    const r=await fsFetch(url);
    const data=await r.json();
    if(data.error)throw new Error(data.error.message||'Firestore hatası');
    acc=acc.concat((data.documents||[]).map(docToObj));
    if(!data.nextPageToken)break;
    url=`${FS_API}/${col}?pageSize=300&pageToken=${encodeURIComponent(data.nextPageToken)}&key=${FS_KEY}`;
  }
  return acc;
}

function yedekal(){
  sifreliOnayAc('Yedek indirme','Devam etmek için şifrenizi girmeniz gerekmektedir.',()=>yedekalGercek(),{ikon:'💾',btn:'Yedeği İndir',satirlar:[{t:'Yedek dosyası tüm öğrenci, ödeme ve ayar bilgilerini içerir. Güvenli bir yerde saklayın, kimseyle paylaşmayın.'}]});
}
async function yedekalGercek(){
  const _ilr=geriYukleIlerleme('Yedek hazırlanıyor');
  const btn=document.getElementById('yedek-indir-btn');
  if(btn){btn.disabled=true;btn.textContent=t('yedek_hazirlaniyor');}
  setSyncing(true);
  try{
    const veri={tarih:simdikiZaman().toISOString(),versiyon:3};
    const okunamayan=[];
    let _kI=0;
    for(const col of TUM_KOLEKSIYONLAR){
      _ilr.guncelle(_kI++,TUM_KOLEKSIYONLAR.length,'Okunuyor: '+col);
      try{veri[col]=await fsTumBelgeler(col);}
      catch(e){
        // 'ayarlar' koleksiyonu kurallar gereği toplu listelenemez (belge adına göre yetki var): bilinen belgeler tek tek okunur
        if(col==='ayarlar'){
          try{
            const idler=['subeler','ozelStudyolar','waSablon','giderAyarlari','onayAyarlari','kayitFormu'];
            try{((typeof SUBE!=='undefined'&&SUBE&&SUBE.liste)||[]).forEach(x=>{if(x&&x.id)idler.push('giderAyarlari_'+x.id);});}catch(_){}
            const acc=[];
            for(const id of idler){
              const rr=await fsFetch(`${FS_API}/ayarlar/${id}?key=${FS_KEY}`);
              if(rr.status===404)continue;
              const dj=await rr.json();
              if(dj.error)continue; // bu belgede yetki yoksa atla
              acc.push(docToObj(dj));
            }
            veri[col]=acc;continue;
          }catch(_){}
        }
        veri[col]=[];okunamayan.push(col);if(window.hataKaydet)window.hataKaydet('Yedek',col+': '+e.message,'yedekal');}
    }
    // Temel veriler okunamadıysa boş/yanlış bir yedek indirme
    const temelEksik=['ogrenciler','siniflar','odemeler'].filter(c=>okunamayan.includes(c));
    if(temelEksik.length)throw new Error('Temel veriler okunamadı ('+temelEksik.join(', ')+'). Yedek indirilmedi.');
    veri.okunamayanKoleksiyonlar=okunamayan;
    veri.yerelAyarlar={
      gh_token:localStorage.getItem('gh_token')||'',
      gh_repo:localStorage.getItem('gh_repo')||'',
      wa_sablon:localStorage.getItem('wa_sablon')||'',
      aktif_tema:localStorage.getItem('aktif_tema')||''
    };
    const json=JSON.stringify(veri,null,2);
    const blob=new Blob([json],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    const tarihStr=bugunTarih();
    a.href=url;a.download=`dans-studio-yedek-${tarihStr}.json`;
    document.body.appendChild(a);a.click();
    document.body.removeChild(a);URL.revokeObjectURL(url);
    toastGoster('✓ '+t('yedek_indirildi'));
    if(okunamayan.length)alert('Yedek indirildi ama şu bölümler okunamadı (yetki yok), yedekte boş: '+okunamayan.join(', '));
  }catch(e){alert('Hata: '+e.message);}
  _ilr.kapat();
  if(btn){btn.disabled=false;btn.textContent=t('json_yedek_indir');}
  setSyncing(false);
}

async function sildKoleksiyon(koleksiyon){
  const docs=await fsTumBelgeler(koleksiyon);
  for(const d of docs){
    await db.collection(koleksiyon).doc(d.id).delete();
  }
}

// ── Yedekten geri yükleme yardımcıları: toplu commit + ilerleme göstergesi ──
async function fsTopluCommit(writes){
  const url=`https://firestore.googleapis.com/v1/projects/${FS_PROJECT}/databases/(default)/documents:commit?key=${FS_KEY}`;
  let son=null;
  for(let d=0;d<4;d++){
    let kalici=false;
    try{
      const r=await fsFetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes})});
      if(r.ok)return;
      const j=await r.json().catch(()=>({}));
      son=new Error((j.error&&j.error.message)||('HTTP '+r.status));
      kalici=r.status>=400&&r.status<500&&r.status!==429; // yetki/format hatası: tekrar denemenin anlamı yok
    }catch(e){son=e;}
    if(kalici)throw son;
    await new Promise(z=>setTimeout(z,900*(d+1))); // kısa ağ kopmalarında yeniden dene
  }
  throw son||new Error('Toplu yazma başarısız');
}
function geriYukleIlerleme(baslik){
  const el=document.createElement('div');
  el.style.cssText='position:fixed;left:50%;top:30px;transform:translateX(-50%);width:min(92vw,420px);z-index:2147482000;background:var(--surface2,#16161f);border:1px solid var(--gold,#c9a24b);border-radius:16px;padding:14px 16px 16px;box-shadow:0 12px 36px rgba(0,0,0,.55);font-family:inherit;color:var(--text,#fff);';
  el.innerHTML='<div style="font-weight:800;font-size:15px;color:var(--gold,#c9a24b);">'+(baslik||'Yedek geri yükleniyor')+'</div><div id="gy-metin" style="font-size:13px;color:var(--text2,#bbb);margin:4px 0 10px;">Hazırlanıyor…</div><div style="height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;"><div id="gy-bar" style="height:100%;width:0%;border-radius:99px;background:linear-gradient(90deg,var(--gold,#c9a24b),#e8c872);transition:width .25s;"></div></div><div style="font-size:11px;color:var(--text3,#888);margin-top:8px;">Ekranı kapatmayın, sekmeyi değiştirmeyin.</div>';
  document.body.appendChild(el);
  let kilit=null;try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(k=>{kilit=k;}).catch(()=>{});}catch(e){}
  return{
    guncelle(yapilan,toplam,metin){const b=el.querySelector('#gy-bar'),m=el.querySelector('#gy-metin');if(b)b.style.width=(toplam?Math.min(100,Math.round(yapilan*100/toplam)):100)+'%';if(m)m.textContent=metin+' · '+yapilan+' / '+toplam;},
    kapat(){try{if(kilit)kilit.release();}catch(e){}el.remove();}
  };
}
function geriYukle(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=async(e)=>{
    try{
      const veri=JSON.parse(e.target.result);
      if(!veri||typeof veri!=='object'||Array.isArray(veri)){alert(t('gecersiz_yedek'));input.value='';return;}
      const mevcutKoleksiyonlar=TUM_KOLEKSIYONLAR.filter(k=>Array.isArray(veri[k]));
      if(!mevcutKoleksiyonlar.length){alert(t('gecersiz_yedek'));input.value='';return;}
      // Boş / bozuk dosya koruması: temel koleksiyonlar dolu olmalı, kayıtlar nesne olmalı
      const TEMEL=[['ogrenciler','öğrenci'],['siniflar','sınıf'],['odemeler','ödeme']];
      const eksik=TEMEL.filter(([k])=>!Array.isArray(veri[k])||!veri[k].length).map(([,ad])=>ad);
      if(eksik.length){alert('Bu yedek dosyası boş ya da eksik görünüyor ('+eksik.join(', ')+' kaydı yok). Yanlış dosya olabilir; mevcut veriler korunması için geri yükleme durduruldu.');input.value='';return;}
      const bozuk=mevcutKoleksiyonlar.filter(k=>veri[k].some(x=>!x||typeof x!=='object'||Array.isArray(x)));
      if(bozuk.length){alert('Yedek dosyası bozuk görünüyor ('+bozuk.join(', ')+' içinde geçersiz kayıt var). Geri yükleme durduruldu.');input.value='';return;}
      const kayitSayisi=mevcutKoleksiyonlar.reduce((s,k)=>s+veri[k].length,0);
      const ozet=[{t:'Bu işlem GERİ ALINAMAZ. Şu anki tüm veriler silinip yerine yedekteki veriler yazılır.',uyari:true}];
      if(veri.tarih){try{ozet.push({t:'Yedek tarihi: '+new Date(veri.tarih).toLocaleString(LC(),{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})});}catch(_){}}
      ozet.push({t:'Yedekte '+kayitSayisi+' kayıt, '+mevcutKoleksiyonlar.length+' koleksiyon var.'});
      [['ogrenciler','Öğrenci'],['siniflar','Sınıf'],['odemeler','Ödeme']].forEach(([k,ad])=>{
        const su=(S_RAW[k]||S[k]||[]).length,yd=veri[k].length;
        ozet.push({t:ad+': şu an '+su+' → yedekte '+yd,uyari:yd<su});
      });
      sifreliOnayAc('Yedekten geri yükle','Devam etmek için şifrenizi girmeniz gerekmektedir.',async()=>{
        setSyncing(true);
        try{
          const ilr=geriYukleIlerleme();
          try{
            // 1) Silinecek kayıtları bul, 2) toplu sil, 3) yedektekileri toplu yaz
            const silinecek=[];
            for(const k of mevcutKoleksiyonlar){
              ilr.guncelle(0,1,'Mevcut kayıtlar taranıyor: '+k);
              (await fsTumBelgeler(k)).forEach(d=>silinecek.push({k,id:d.id}));
            }
            const yazilacak=[];
            mevcutKoleksiyonlar.forEach(k=>(veri[k]||[]).forEach(item=>{const{id,...data}=item;yazilacak.push({k,id:id||('id'+Date.now()+Math.random().toString(36).slice(2,8)),data});}));
            const toplam=silinecek.length+yazilacak.length;let yapilan=0;
            const ad=(k,id)=>`projects/${FS_PROJECT}/databases/(default)/documents/${k}/${id}`;
            for(let i=0;i<silinecek.length;i+=400){
              const grup=silinecek.slice(i,i+400);
              await fsTopluCommit(grup.map(x=>({delete:ad(x.k,x.id)})));
              yapilan+=grup.length;ilr.guncelle(yapilan,toplam,'Eski kayıtlar siliniyor');
            }
            for(let i=0;i<yazilacak.length;i+=400){
              const grup=yazilacak.slice(i,i+400);
              await fsTopluCommit(grup.map(x=>({update:{name:ad(x.k,x.id),fields:objToFields(x.data)}})));
              yapilan+=grup.length;ilr.guncelle(yapilan,toplam,'Yedek yazılıyor');
            }
          }finally{ilr.kapat();}
          if(veri.yerelAyarlar){
            const ya=veri.yerelAyarlar;
            if(ya.gh_token)localStorage.setItem('gh_token',ya.gh_token);
            if(ya.gh_repo)localStorage.setItem('gh_repo',ya.gh_repo);
            if(ya.wa_sablon)localStorage.setItem('wa_sablon',ya.wa_sablon);
            if(ya.aktif_tema)localStorage.setItem('aktif_tema',ya.aktif_tema);
          }
          setSyncing(false);
          alert(t('yedek_geri_yuklendi'));
          location.reload();
        }catch(err){setSyncing(false);alert('Hata: '+err.message);}
      },{ikon:'⚠️',btn:'Geri Yükle',tehlike:true,satirlar:ozet});
    }catch(err){alert('Hata: '+err.message);}
    input.value='';
  };
  reader.readAsText(file);
}

// ── Otomatik yedek durumu (son 28 gün): GitHub Actions 'backup.yml' çalışmalarından ──
const YEDEK_REPO='fatihsametcakir/Canirastudio';
let _YD={zaman:0,gunler:{}};
function ydTrTarih(iso){return new Date(iso).toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'});}
function ydTrSaat(iso){return new Date(iso).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'});}
async function yedekDurumYukle(zorla){
  const ozet=document.getElementById('yd-ozet'),grid=document.getElementById('yd-grid');
  if(!ozet||!grid)return;
  if(!zorla&&_YD.zaman&&Date.now()-_YD.zaman<120000){yedekDurumCiz();return;}
  ozet.className='yd-ozet';ozet.textContent='Yükleniyor…';
  try{
    const r=await fetch(`https://api.github.com/repos/${YEDEK_REPO}/actions/workflows/backup.yml/runs?per_page=100`,{headers:{Accept:'application/vnd.github+json'}});
    if(!r.ok)throw new Error('GitHub '+r.status);
    const d=await r.json();
    const gunler={};
    (d.workflow_runs||[]).forEach(run=>{
      const g=ydTrTarih(run.created_at);
      const durum=run.status!=='completed'?'bekle':run.conclusion==='success'?'ok':'hata';
      // Eski (tam olmayan) yedek yöntemi: 3 Aralık 2026'da yetkili okuma + tüm koleksiyonlar + şifreli dosya düzeltmesinden önceki çalışmalar
      (gunler[g]=gunler[g]||[]).push({durum,saat:ydTrSaat(run.created_at),tur:run.event==='workflow_dispatch'?'elle':'otomatik',eski:new Date(run.created_at)<new Date(YEDEK_TAM_BASLANGIC)});
    });
    _YD={zaman:Date.now(),gunler};
    yedekDurumCiz();
  }catch(e){
    ozet.className='yd-ozet hata';ozet.textContent='Yedek durumu alınamadı ('+e.message+'). İnternet bağlantını kontrol edip ↻ ile yeniden dene.';
  }
}
const YEDEK_TAM_BASLANGIC='2026-12-03T13:19:51Z'; // düzeltilmiş (tam) yedek yönteminin devreye girdiği an
function yedekDurumCiz(){
  const ozet=document.getElementById('yd-ozet'),grid=document.getElementById('yd-grid');if(!ozet||!grid)return;
  const bugun=bugunTarih(),G=_YD.gunler,GUN=28;
  const gunler=[];
  for(let i=GUN-1;i>=0;i--){const d=new Date(bugun+'T12:00:00');d.setDate(d.getDate()-i);gunler.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'));}
  const durumDe=t=>{const l=G[t];if(!l)return t===bugun?'bekle':'yok';if(l.some(x=>x.durum==='ok'&&!x.eski))return 'ok';if(l.some(x=>x.durum==='ok'))return 'eski';if(l.some(x=>x.durum==='bekle'))return 'bekle';return 'hata';};
  const ilkHaftaGunu=(new Date(gunler[0]+'T12:00:00').getDay()+6)%7; // Pazartesi=0
  let h='';for(let i=0;i<ilkHaftaGunu;i++)h+='<span class="yd-gun yd-bos"></span>';
  let ok=0,hata=0,yok=0,eski=0;
  gunler.forEach(t=>{
    const du=durumDe(t);if(du==='eski')eski++;if(du==='ok')ok++;else if(du==='hata')hata++;else if(du==='yok')yok++;
    h+=`<button class="yd-gun ${du}${t===bugun?' bugun':''}" data-t="${t}" onclick="yedekDurumGun('${t}')" aria-label="${t}">${+t.slice(8)}</button>`;
  });
  grid.innerHTML=h;
  const ar=document.getElementById('yd-aralik');if(ar){const f=x=>new Date(x+'T12:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'});ar.textContent=L3('Son '+GUN+' gün: ','Last '+GUN+' days: ','Последние '+GUN+' дн.: ')+f(gunler[0])+' – '+f(gunler[GUN-1])+' '+gunler[GUN-1].slice(0,4);}
  // En son başarılı yedek
  const hepsi=[];Object.keys(G).forEach(t=>G[t].forEach(x=>{if(x.durum==='ok'&&!x.eski)hepsi.push(t+' '+x.saat);}));
  hepsi.sort();const son=hepsi[hepsi.length-1];
  let metin,sinif='';
  if(!son){metin=L3('Başarılı yedek bulunamadı!','No successful backup found!','Успешная копия не найдена!');sinif='hata';}
  else{
    const [st,ss]=son.split(' ');
    const fark=Math.round((new Date(bugun+'T12:00:00')-new Date(st+'T12:00:00'))/86400000);
    const gunMetin=fark===0?L3('bugün','today','сегодня'):fark===1?L3('dün','yesterday','вчера'):L3(fark+' gün önce',fark+' days ago',fark+' дн. назад');
    metin=L3('Son başarılı yedek: ','Last successful backup: ','Последняя успешная копия: ')+gunMetin+' '+ss+'. '+L3('Son '+GUN+' günde '+ok+' gün başarılı','In the last '+GUN+' days: '+ok+' successful','За последние '+GUN+' дн.: успешно '+ok)+(eski?L3(', '+eski+' gün eski yöntemle (eksik) alınmış',', '+eski+' old method (incomplete)',', '+eski+' по старому методу (неполные)'):'')+(hata?L3(', '+hata+' gün başarısız',', '+hata+' failed',', ошибок: '+hata):'')+(yok?L3(', '+yok+' gün yedek alınmadı',', '+yok+' not taken',', не создано: '+yok):'')+'.';
    sinif=(fark>=2||hata>0)?'hata':'ok';
    if(fark>=2)metin=L3('⚠ Son başarılı yedek '+gunMetin+' alındı! ','⚠ Last successful backup was '+gunMetin+'! ','⚠ Последняя успешная копия: '+gunMetin+'! ')+metin.split('. ').slice(1).join('. ');
  }
  ozet.className='yd-ozet '+sinif;ozet.textContent=metin;
}
function yedekDurumGun(t){
  document.querySelectorAll('#yd-grid .yd-gun').forEach(b=>b.classList.toggle('sec',b.dataset.t===t));
  const l=_YD.gunler[t],el=document.getElementById('yd-detay');if(!el)return;
  const ad=new Date(t+'T12:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long',weekday:'long'});
  if(!l){el.textContent=ad+': '+(t===bugunTarih()?L3('bugünkü yedek henüz alınmadı.','today\'s backup has not been taken yet.','сегодняшняя копия ещё не создана.'):L3('bu gün yedek alınmadı.','no backup was taken this day.','в этот день копия не создана.'));return;}
  el.textContent=ad+': '+l.map(x=>(x.durum==='ok'?(x.eski?L3('◐ eski yöntemle alındı, eksik veri olabilir','◐ taken with the old method, data may be incomplete','◐ создана по старому методу, данные могут быть неполными'):L3('✓ başarılı','✓ successful','✓ успешно')):x.durum==='hata'?L3('✕ başarısız','✕ failed','✕ ошибка'):L3('⏳ sürüyor','⏳ in progress','⏳ выполняется'))+' ('+x.saat+', '+x.tur+')').join(' · ');
}

let _SIFRELI_ISLEM=null;
function sifreliOnayAc(baslik,mesaj,islem,opts){
  opts=opts||{};
  if(typeof drawerKapat==='function')drawerKapat();
  _SIFRELI_ISLEM=islem;
  document.getElementById('so-onay-baslik').textContent=baslik;
  document.getElementById('so-onay-mesaj').textContent=mesaj;
  document.getElementById('so-onay-ikon').textContent=opts.ikon||'🔐';
  const kart=document.querySelector('#m-sifre-onay .so-kart');if(kart)kart.classList.toggle('so-tehlike',!!opts.tehlike);
  const liste=document.getElementById('so-onay-liste');liste.innerHTML='';
  (opts.satirlar||[]).forEach(x=>{const d=document.createElement('div');d.className='so-satir'+(x.uyari?' uyari':'');d.textContent=x.t;liste.appendChild(d);});
  const ob=document.getElementById('so-onay-btn');ob.textContent=opts.btn||'Devam Et';ob.className='btn '+(opts.tehlike?'btn-danger':'btn-cyan');
  document.getElementById('so-onay-sifre').value='';
  document.getElementById('so-onay-hata').style.display='none';
  document.getElementById('so-onay-btn').disabled=false;
  openModal('m-sifre-onay');
  setTimeout(()=>{const e=document.getElementById('so-onay-sifre');if(e)e.focus();},80);
}
function sifreliOnayVazgec(){_SIFRELI_ISLEM=null;closeModal('m-sifre-onay');drawerAc();}
async function sifreliOnayUygula(){
  const hata=document.getElementById('so-onay-hata'),btn=document.getElementById('so-onay-btn');
  const goster=m=>{hata.textContent=m;hata.style.display='block';};
  const girilen=(document.getElementById('so-onay-sifre').value||'').trim();
  if(!girilen){goster('Şifreyi gir.');return;}
  if(btn.disabled)return;
  btn.disabled=true;
  let dogru=false;
  let em=AUTH.email;try{if(!em)em=localStorage.getItem('giris_email');}catch(e){}
  if(girisKilitSaniye('giris_kilit_admin')>0){goster(girisKilitMesaj(girisKilitSaniye('giris_kilit_admin')));btn.disabled=false;return;}
  if(em){try{await authGiris(em,girilen);dogru=true;girisHataSifirla('giris_kilit_admin');}catch(e){girisHataKaydet('giris_kilit_admin');}}
  if(!dogru){goster('Şifre hatalı.');document.getElementById('so-onay-sifre').value='';btn.disabled=false;return;}
  const islem=_SIFRELI_ISLEM;_SIFRELI_ISLEM=null;
  closeModal('m-sifre-onay');
  btn.disabled=false;
  if(islem){try{await islem();}catch(e){alert('Hata: '+e.message);}}
}
function toastGoster(msg,sure=2800){
  document.querySelectorAll('.toast').forEach(t=>t.remove());
  const t=document.createElement('div');
  t.className='toast';t.textContent=msg;
  document.body.appendChild(t);
  setTimeout(()=>t.remove(),sure);
}

// ── YOKLAMA SİSTEMİ ────────────────────────────────────

function bugunTarih(){const d=simdikiZaman();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}

async function yoklamaKaydet(sinifId, ogrenciId){
  const tarih=bugunTarih();
  // Duplicate kontrol
  const var_=S.yoklamalar.find(y=>y.sinifId===sinifId&&y.ogrenciId===ogrenciId&&y.tarih===tarih);
  if(var_)return;
  setSyncing(true);
  try{
    await db.collection('yoklamalar').add({sinifId,ogrenciId,tarih,olusturma:Date.now()});_poll('yoklamalar');
  }catch(e){alert('Yoklama kaydedilemedi: '+e.message);}
  setSyncing(false);
}

function ogBugunGeldiMi(sinifId,ogrenciId){
  const tarih=bugunTarih();
  return S.yoklamalar.find(y=>y.sinifId===sinifId&&y.ogrenciId===ogrenciId&&y.tarih===tarih)||null;
}

// (yoklamaBtnHTML kaldırıldı — sınıf detayındaki eski hızlı yoklama butonu artık kullanılmıyor, yerini Yoklama sekmesi aldı)

let YOK_SEC_TARIH=null;
function yokTarihDegistir(yon){
  // Bir sonraki/önceki DERS GÜNÜNE atla (boş günleri atla), doğru yerel tarih hesabıyla
  let d=new Date((YOK_SEC_TARIH||bugunTarih())+'T00:00:00');
  const aktifGunNolari=new Set(S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif').map(si=>sinifGunNo(si)).filter(g=>g>=0));
  if(!aktifGunNolari.size){
    d.setDate(d.getDate()+yon);
    YOK_SEC_TARIH=otTarihStr(d);
    renderYoklama();
    return;
  }
  let guvenlik=0;
  do{
    d.setDate(d.getDate()+yon);
    guvenlik++;
  }while(!aktifGunNolari.has(d.getDay())&&guvenlik<14);
  YOK_SEC_TARIH=otTarihStr(d);
  renderYoklama();
}
function yokBugune(){YOK_SEC_TARIH=bugunTarih();renderYoklama();}

function renderYoklama(){
  const el=document.getElementById('yoklama-content');
  if(!el)return;
  if(!YOK_SEC_TARIH)YOK_SEC_TARIH=bugunTarih();
  const tarih=YOK_SEC_TARIH;
  const dObj=new Date(tarih+'T00:00:00');
  const gunFmt=dObj.toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});
  const bugunMu=tarih===bugunTarih();

  if(!S.siniflar.length){
    el.innerHTML='<div class="empty"><div class="empty-icon">✓</div><div class="empty-text">'+t('yoklama_once_sinif')+'</div></div>';
    return;
  }

  let html=`<div class="grad-card gc-cyan" style="margin-bottom:14px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <button class="btn btn-ghost btn-sm" style="width:38px;padding:0;flex-shrink:0;" onclick="yokTarihDegistir(-1)">‹</button>
      <div style="text-align:center;flex:1;min-width:0;">
        <div style="font-size:11px;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;">${bugunMu?t('bugun'):''}</div>
        <div style="font-family:Fraunces,serif;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${gunFmt}</div>
      </div>
      <button class="btn btn-ghost btn-sm" style="width:38px;padding:0;flex-shrink:0;" onclick="yokTarihDegistir(1)">›</button>
    </div>
    <div style="display:flex;gap:8px;margin-top:10px;">
      ${!bugunMu?`<button class="btn btn-ghost btn-sm" style="flex:1;" onclick="yokBugune()">${t('bugune_don')}</button>`:''}
      <button class="btn btn-cyan btn-sm" style="flex:1;" onclick="acQrOkuyu()">📷 ${t('qr_tara')}</button>
    </div>
  </div>`;

  const tatilVarMi=S.tatiller.find(tt=>tt.tarih===tarih);
  if(tatilVarMi){
    html+=`<div class="empty" style="padding:24px 0;"><div class="empty-icon">🎌</div><div class="empty-text">${t('bu_gun_tatil')}: ${tatilVarMi.ad}</div></div>`;
    el.innerHTML=html;
    return;
  }

  const gunNo=dObj.getDay();
  const gununSiniflari=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&sinifGunTarihte(si,tarih)===gunNo&&sinifAcikMi(si,tarih)&&!(si.iptalTarihleri||[]).includes(tarih));
  const iptalSiniflar=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&sinifGunTarihte(si,tarih)===gunNo&&sinifAcikMi(si,tarih)&&(si.iptalTarihleri||[]).includes(tarih));

  if(!gununSiniflari.length){
    html+=`<div class="empty" style="padding:24px 0;"><div class="empty-icon">✓</div><div class="empty-text">${t('bu_gun_ders_yok')}</div></div>`;
    el.innerHTML=html;
    return;
  }

  gununSiniflari.forEach((si,idx)=>{
    const aktifOgList=yoklamaOgrenciListesi(si,tarih);
    const gelenSayisi=S.yoklamalar.filter(y=>y.sinifId===si.id&&y.tarih===tarih).length;
    const alindiMi=S.yoklamalar.some(y=>y.sinifId===si.id&&y.tarih===tarih);
    const renk=RENK_BAR[idx%RENK_BAR.length];

    html+=`<div class="yk-kart" style="--kc:${renk};" onclick="yoklamaAlBaslat('${si.id}','${tarih}')">
      <div class="yk-ust"><div class="yk-ad tek-satir-sigdir">${si.ad}</div><span class="chev-btn" style="--kart-renk:var(--k)">›</span></div>
      <div class="yk-orta"><span class="yk-saat">${si.saat}</span><span class="yk-say">${aktifOgList.length} ${t('lbl_ogrenci_kucuk')}</span>
        <span class="badge ${alindiMi?(gelenSayisi===aktifOgList.length&&aktifOgList.length>0?'badge-green':'badge-amber'):'badge-gray'}">${alindiMi?gelenSayisi+'/'+aktifOgList.length:t('yoklama_henuz_alinmadi')}</span></div>
      <div class="yk-alt">${alindiMi?`<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaAlBaslat('${si.id}','${tarih}',true)">✎ ${t('duzenle')}</button>`:''}<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaGecmis('${si.id}')">${t('gecmis')}</button></div>
    </div>`;
  });

  iptalSiniflar.forEach(si=>{
    html+=`<div class="yk-kart yk-iptal" style="--kc:var(--sade-g,#8d8d99);cursor:default;"><div class="yk-ust"><div class="yk-ad tek-satir-sigdir">🚫 ${si.ad}</div></div><div class="yk-orta"><span class="yk-saat">${si.saat}</span><span class="yk-say">${L3('Ders iptal edildi','Class cancelled','Занятие отменено')}</span></div></div>`;
  });

  el.innerHTML=html;
}

// ── Yoklama Al — seçilen sınıf/tarih için toplu işaretleme ─
// Bir öğrencinin bir sınıftaki kaydının, belirli bir tarihte "dondurulmuş" olup olmadığını
// kayıt geçmişi günlüğünden hesaplar. Günlükte kayıt yoksa (eski/geçmiş veri) dondurulmamış varsayılır.
function kayitOTarihteDonukMu(si,ogrenciId,tarih){
  const olaylar=S.ogrenciGecmisi
    .filter(g=>g.sinifId===si.id&&g.ogrenciId===ogrenciId&&(g.olay==='dondur'||g.olay==='coz')&&g.tarih<=tarih)
    .sort((a,b)=>a.tarih.localeCompare(b.tarih)||0);
  if(!olaylar.length)return false;
  return olaylar[olaylar.length-1].olay==='dondur';
}
// Bir öğrencinin GENEL (sınıftan bağımsız) aktif/pasif durumunu, belirli bir tarih için hesaplar.
// O tarihe kadar kaydedilmiş bir aktif/pasif geçmişi varsa ona göre; hiç geçmiş yoksa (bu takip
// başlamadan önceki tarihler için) şu anki duruma göre karar verir.
function ogrenciOTarihteAktifMi(ogrenciId,tarih){
  const tumOlaylar=S.ogrenciGecmisi
    .filter(g=>g.ogrenciId===ogrenciId&&(g.olay==='aktif'||g.olay==='pasif'))
    .sort((a,b)=>a.tarih.localeCompare(b.tarih)||0);
  if(!tumOlaylar.length){
    // Hiç kayıt yok (takip başlamadan önceki tarihler için) — şu anki duruma göre karar ver
    const og=S.ogrenciler.find(o=>o.id===ogrenciId);
    return (og?.durum||'aktif')==='aktif';
  }
  const geceriliOlaylar=tumOlaylar.filter(o=>o.tarih<=tarih);
  if(geceriliOlaylar.length)return geceriliOlaylar[geceriliOlaylar.length-1].olay==='aktif';
  // Sorgulanan tarih, ilk kayıtlı değişiklikten bile önce — o değişiklikten hemen önceki durum, değişikliğin tersidir
  return tumOlaylar[0].olay==='pasif';
}
// Bir sınıf + tarih için yoklamada gösterilecek öğrenci listesini hesaplar.
// Her kayıt için, o TARİHTEKİ gerçek durum (öğrenci geçmişi günlüğüne göre) dikkate alınır —
// şu anki dondurulmuş/çıkarılmış/pasif olması geçmiş tarihleri etkilemez.
function yoklamaOgrenciListesi(si,tarih){
  const eklenenIds=new Set();
  const liste=[];
  // 1) Hâlâ sınıfta kayıtlı olanlar
  (si.kayitlar||[]).forEach(k=>{
    const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
    if(!og)return;
    if(k.basTarih&&k.basTarih>tarih)return; // o tarihte henüz kayıtlı değildi
    if(kayitOTarihteDonukMu(si,og.id,tarih))return; // o tarihte dondurulmuştu
    if(!ogrenciOTarihteAktifMi(og.id,tarih))return; // o tarihte genel olarak pasifti
    if(!eklenenIds.has(og.id)){eklenenIds.add(og.id);liste.push(og);}
  });
  // 2) Artık sınıfta kayıtlı olmayan ama o tarihte hâlâ kayıtlıyken sonradan çıkmış olanlar (öğrenci geçmişinden)
  S.ogrenciGecmisi.filter(g=>g.sinifId===si.id&&g.olay==='cikis'&&g.tarih>tarih).forEach(g=>{
    if(eklenenIds.has(g.ogrenciId))return;
    if((si.kayitlar||[]).some(k=>k.ogrenciId===g.ogrenciId))return; // hâlâ kayıtlıysa 1. adımda zaten işlendi
    if(!ogrenciOTarihteAktifMi(g.ogrenciId,tarih))return; // o tarihte genel olarak pasifti
    const og=S.ogrenciler.find(o=>o.id===g.ogrenciId);
    if(og){eklenenIds.add(og.id);liste.push(og);}
  });
  // 3) O tarihte zaten bir yoklama kaydı varsa (son güvence)
  S.yoklamalar.filter(y=>y.sinifId===si.id&&y.tarih===tarih).forEach(y=>{
    if(eklenenIds.has(y.ogrenciId))return;
    const og=S.ogrenciler.find(o=>o.id===y.ogrenciId);
    if(og){eklenenIds.add(og.id);liste.push(og);}
  });
  return liste.sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'));
}

function yoklamaAlBaslat(sinifId,tarih,zorlaEdit){
  const mevcutVarMi=S.yoklamalar.some(y=>y.sinifId===sinifId&&y.tarih===tarih);
  if(mevcutVarMi&&!zorlaEdit){yoklamaGoster(sinifId,tarih);return;}
  const si=S.siniflar.find(s=>s.id===sinifId);if(!si)return;
  const aktifOgList=yoklamaOgrenciListesi(si,tarih);
  const mevcutGelenler=new Set(S.yoklamalar.filter(y=>y.sinifId===sinifId&&y.tarih===tarih).map(y=>y.ogrenciId));
  const dObj=new Date(tarih+'T00:00:00');
  document.getElementById('m-kayit-islem-title').textContent=si.ad+' — '+dObj.toLocaleDateString(LC(),{day:'numeric',month:'long'});
  document.getElementById('m-kayit-islem-content').innerHTML=`
    <div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('yoklama_al_aciklama')}</div>
    <div id="yal-liste">
      ${aktifOgList.length?aktifOgList.map(og=>`
        <label class="eg-check-row" style="padding:11px 2px;">
          <input type="checkbox" class="yal-cb" value="${og.id}" ${mevcutGelenler.has(og.id)?'checked':''}/>
          <span style="flex:1;">${og.ad} ${og.soyad||''}</span>
        </label>`).join(''):'<div style="font-size:13px;color:var(--text3);padding:12px 0;">'+t('sinifta_aktif_ogrenci_yok')+'</div>'}
    </div>
    ${aktifOgList.length?`<button class="btn btn-accent" style="width:100%;margin-top:14px;" id="yal-kaydet-btn" onclick="yoklamaAlKaydet('${sinifId}','${tarih}')">✓ ${t('yoklama_al_buton')}</button>`:''}
  `;
  openModal('m-kayit-islem');
}

// ── Yoklama Göster — zaten alınmış yoklamayı yeşil/kırmızı liste olarak göster ─
function yoklamaGoster(sinifId,tarih){
  const si=S.siniflar.find(s=>s.id===sinifId);if(!si)return;
  const aktifOgList=yoklamaOgrenciListesi(si,tarih);
  const gelenler=new Set(S.yoklamalar.filter(y=>y.sinifId===sinifId&&y.tarih===tarih).map(y=>y.ogrenciId));
  const dObj=new Date(tarih+'T00:00:00');
  document.getElementById('m-kayit-islem-title').textContent=si.ad+' — '+dObj.toLocaleDateString(LC(),{day:'numeric',month:'long'});
  document.getElementById('m-kayit-islem-content').innerHTML=`
    <div style="font-size:12px;color:var(--text3);margin-bottom:12px;">${t('yoklama_alindi_aciklama')}</div>
    ${(()=>{const ky=S.yoklamalar.filter(y=>y.sinifId===sinifId&&y.tarih===tarih&&y.kaydedenAd).sort((a,b)=>(a.olusturma||0)-(b.olusturma||0)).pop();return ky?`<div style="font-size:11.5px;color:var(--text2);margin:-6px 0 12px;">📝 ${ky.kaydeden==='egitmen'?'Eğitmen':ky.kaydeden==='asistan'?t('as_tab'):ky.kaydeden==='ogrenci'?L3('Öğrenci','Student','Ученик'):'Yönetici'}: ${ky.kaydedenAd}</div>`:'';})()}
    <div>
      ${aktifOgList.map(og=>{
        const geldi=gelenler.has(og.id);
        return `<div class="yg-satir ${geldi?'geldi':'gelmedi'}" onclick="closeModal('m-kayit-islem');openOgDetay('${og.id}','yoklama')" style="display:flex;align-items:center;gap:10px;padding:12px 10px;margin-bottom:7px;border-radius:var(--radius-sm);cursor:pointer;background:${geldi?'#34d39922':'#ff6b6b22'};border:1.5px solid ${geldi?'#34d399':'#ff6b6b'};">
          <span style="flex:1;font-size:14px;font-weight:600;color:${geldi?'#34d399':'#ff6b6b'};">${og.ad} ${og.soyad||''}</span>
          <span style="width:26px;height:26px;border-radius:50%;background:${geldi?'#34d399':'#ff6b6b'};color:#0d0d14;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:800;flex-shrink:0;">${geldi?'✓':'✕'}</span>
        </div>`;
      }).join('')}
    </div>
    <button class="btn btn-ghost" style="width:100%;margin-top:10px;" onclick="yoklamaAlBaslat('${sinifId}','${tarih}',true)">✎ ${t('duzenle')}</button>
  `;
  openModal('m-kayit-islem');
}
async function yoklamaAlKaydet(sinifId,tarih){
  const btn=document.getElementById('yal-kaydet-btn');if(btn)btn.disabled=true;
  const secilenler=new Set([...document.querySelectorAll('.yal-cb')].filter(c=>c.checked).map(c=>c.value));
  const mevcut=S.yoklamalar.filter(y=>y.sinifId===sinifId&&y.tarih===tarih);
  setSyncing(true);
  try{
    const batch=db.batch();
    let degisti=false,ekleSay=0,cikarSay=0;
    secilenler.forEach(ogId=>{
      if(!mevcut.find(y=>y.ogrenciId===ogId)){
        batch.set({_col:'yoklamalar',_id:'yk'+Date.now()+Math.random().toString(36).slice(2)},{sinifId,ogrenciId:ogId,tarih,olusturma:Date.now(),kaydeden:'yonetici',kaydedenAd:(AUTH&&AUTH.email)||''});
        degisti=true;ekleSay++;
      }
    });
    mevcut.forEach(y=>{
      if(!secilenler.has(y.ogrenciId)){
        batch.delete(db.collection('yoklamalar').doc(y.id));
        degisti=true;cikarSay++;
      }
    });
    if(degisti){
      const sObj=S.siniflar.find(x=>x.id===sinifId);
      batch.set({_col:'yoklama_log',_id:'yl'+Date.now()+Math.random().toString(36).slice(2)},{sinifId,sinifAdi:sObj?sObj.ad:'',tarih,kaydeden:'yonetici',kaydedenAd:(AUTH&&AUTH.email)||'',ekle:ekleSay,cikar:cikarSay,gelenSayisi:secilenler.size,ilk:mevcut.length===0,zaman:Date.now()});
      await batch.commit();
    }
    _poll('yoklamalar');
    closeModal('m-kayit-islem');
    toastGoster('✓ '+t('yoklama_kaydedildi'));
  }catch(e){alert('Hata: '+e.message);}
  if(btn)btn.disabled=false;
  setSyncing(false);
}


// ── Yoklama Günlüğü: kim, ne zaman, hangi sınıf/tarih için yoklama kaydetti (yönetici / eğitmen) ──
let YLOG=[],YLOG_FILTRE='hepsi';

// ── HATA GÜNLÜĞÜ (veri: localStorage 'hataGunlugu', yakalama en baştaki script'te) ──
function hataOkunmamis(){
  let son=0;try{son=+localStorage.getItem('hataOkunduZaman')||0;}catch(e){}
  return (window.hataListeOku?hataListeOku():[]).filter(h=>h.z>son).length;
}
function hataRozetGuncelle(){
  const gorunur=(typeof YETKI_SAHIP_MI!=='undefined'&&YETKI_SAHIP_MI)||(typeof YETKI_GIZLI!=='undefined'&&!YETKI_GIZLI.has('veri'));
  const n=gorunur?hataOkunmamis():0;
  const txt=n>99?'99+':String(n);
  ['hata-badge','hata-badge-acc','hata-badge-btn'].forEach(id=>{
    const el=document.getElementById(id);if(!el)return;
    const _d=n?(id==='hata-badge'?'flex':''):'none';if(el.textContent!==txt)el.textContent=txt;if(el.style.display!==_d)el.style.display=_d;
  });
}
setInterval(hataRozetGuncelle,3000);
document.addEventListener('DOMContentLoaded',hataRozetGuncelle);
let HATA_BULUT=null; // ortak koleksiyondan gelen kayıtlar (null = henüz yüklenmedi / okunamadı)
async function hataBulutYukle(){
  try{
    const snap=await db.collection('hata_log').get();
    HATA_BULUT=snap.docs.map(d=>({...(d.data?d.data():{}),_id:d.id})).filter(x=>x&&x.m).sort((a,b)=>(b.z||0)-(a.z||0)).slice(0,200);
  }catch(e){HATA_BULUT=null;}
  hataLogCiz();
}
// Bu cihazın kayıtları + diğer yöneticilerin cihazlarından gelenler (aynı hata iki kez gösterilmez)
function hataListeBirlesik(){
  const yerel=hataListeOku();
  if(!HATA_BULUT)return yerel;
  let uid='';try{uid=yetkiJwtUid(AUTH.idToken);}catch(e){}
  const bulut=HATA_BULUT.map(x=>({...x,n:x.n||1}));
  const var_=new Set(HATA_BULUT.filter(x=>x.uid===uid).map(x=>x.m+'|'+(x.k||'')));
  const yerelEk=yerel.filter(h=>!var_.has(h.m+'|'+(h.k||''))).map(h=>({...h,kullanici:'',cihaz:''}));
  return bulut.concat(yerelEk).sort((a,b)=>(b.z||0)-(a.z||0));
}
function hataLogAc(){
  openModal('m-hata-log');
  hataLogCiz();hataBulutYukle();
  try{localStorage.setItem('hataOkunduZaman',String(Date.now()));}catch(e){}
  hataRozetGuncelle();
}
function hataLogCiz(){
  const el=document.getElementById('hata-log-content');if(!el)return;
  const l=hataListeBirlesik();
  try{const tb=document.querySelector('#pg-hata-log .btn-danger');if(tb)tb.style.display=YETKI_SAHIP_MI?'':'none';}catch(e){}
  if(!l.length){el.innerHTML='<div class="empty" style="padding:30px 0;"><div class="empty-text">Hata kaydı yok. 🎉</div></div>';return;}
  const esc=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  el.innerHTML=l.map(h=>{
    let zaman='';try{zaman=new Date(h.z).toLocaleString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',second:'2-digit'});}catch(e){}
    return `<div style="padding:11px 12px;margin-bottom:8px;border-radius:var(--radius-sm);background:color-mix(in srgb,var(--b-no-k) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--b-no-k) 24%,var(--border2));border-left:4px solid var(--b-no-k);">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="badge badge-red">${esc(h.tur)}</span>${h.kullanici?`<span class="badge badge-purple">${esc(h.kullanici)}${h.cihaz?' · '+esc(h.cihaz):''}</span>`:''}${h.n>1?`<span class="badge badge-purple">×${h.n}</span>`:''}<span style="font-size:12px;color:var(--text3);margin-left:auto;">${esc(zaman)}</span></div>
      <div style="font-size:13px;font-weight:600;margin-top:6px;word-break:break-word;">${esc(h.m)}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:3px;">${h.k?esc(h.k)+' · ':''}sayfa: ${esc(h.s||'—')}</div>
      ${h.y?`<details style="margin-top:6px;"><summary style="font-size:12px;color:var(--text2);cursor:pointer;">Ayrıntı</summary><pre style="font-size:10.5px;white-space:pre-wrap;word-break:break-all;color:var(--text3);margin:6px 0 0;">${esc(h.y)}</pre></details>`:''}
    </div>`;
  }).join('');
}
function hataLogTemizle(){
  confirm_('Hata Günlüğü','Tüm hata kayıtları silinsin mi? Diğer yöneticilerin cihazlarından gelen kayıtlar da silinir.',async()=>{
    hataListeYaz([]);
    try{if(YETKI_SAHIP_MI&&HATA_BULUT){for(const x of HATA_BULUT){await db.collection('hata_log').doc(x._id).delete();}HATA_BULUT=[];}}catch(e){toastGoster('Bazı kayıtlar silinemedi');}
    hataLogCiz();hataRozetGuncelle();
  });
}
function hataLogKopyala(){
  const l=hataListeBirlesik();
  const metin=l.map(h=>{let z='';try{z=new Date(h.z).toLocaleString(LC());}catch(e){}return `[${z}] ${h.tur}${h.n>1?' ×'+h.n:''} — ${h.m}${h.k?' ('+h.k+')':''}${h.kullanici?' · '+h.kullanici+(h.cihaz?' / '+h.cihaz:''):''} · sayfa: ${h.s||'—'}${h.y?'\n'+h.y:''}`;}).join('\n\n')||'Hata kaydı yok';
  const ok=()=>toastGoster('📋 Kopyalandı');
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(metin).then(ok,()=>toastGoster('Kopyalanamadı'));
  else toastGoster('Kopyalanamadı');
}
function yoklamaSekme(k){
  ['yoklama','gunluk','devamsiz'].forEach(x=>{const b=document.getElementById('yk-tab-'+x);if(b)b.classList.toggle('active',x===k);});
  document.getElementById('yoklama-content').style.display=k==='yoklama'?'':'none';
  document.getElementById('yk-gunluk').style.display=k==='gunluk'?'':'none';
  document.getElementById('yk-devamsiz').style.display=k==='devamsiz'?'':'none';
  if(k==='gunluk')yoklamaLogAc();
  if(k==='devamsiz'){DEVAMSIZ_ACIK=new Set();DEVAMSIZ_SECIM=new Set();devamsizTabSec('2');}
}
async function yoklamaLogAc(){
  YLOG_FILTRE='hepsi';
  ['hepsi','egitmen','yonetici','asistan','ogrenci'].forEach(k=>document.getElementById('ylog-f-'+k).classList.toggle('active',k==='hepsi'));
  document.getElementById('ylog-content').innerHTML='<div style="padding:30px 0;text-align:center;color:var(--text3);">…</div>';
  try{
    const snap=await db.collection('yoklama_log').get();
    YLOG=snap.docs.map(d=>({...(d.data?d.data():{}),id:d.id})).sort((a,b)=>(b.zaman||0)-(a.zaman||0)).slice(0,300);
    yoklamaLogCiz();
  }catch(e){document.getElementById('ylog-content').innerHTML='<div style="padding:24px 0;text-align:center;color:var(--accent);">Günlük yüklenemedi: '+(e.message||e)+'</div>';}
}
function yoklamaLogFiltre(k){
  YLOG_FILTRE=k;
  ['hepsi','egitmen','yonetici','asistan','ogrenci'].forEach(x=>document.getElementById('ylog-f-'+x).classList.toggle('active',x===k));
  yoklamaLogCiz();
}
function yoklamaLogCiz(){
  const el=document.getElementById('ylog-content');
  let liste=YLOG.filter(l=>YLOG_FILTRE==='hepsi'||l.kaydeden===YLOG_FILTRE);
  if(typeof subeAktifMi==='function'&&subeAktifMi()){const sm={};(S_RAW.siniflar||[]).forEach(si=>{sm[si.id]=si.subeId||subeVarsayilanId();});liste=liste.filter(l=>(sm[l.sinifId]||subeVarsayilanId())===SUBE.aktif);}
  if(!liste.length){el.innerHTML='<div class="empty" style="padding:30px 0;"><div class="empty-text">Henüz günlük kaydı yok. Bu özellikten sonra kaydedilen yoklamalar burada görünür.</div></div>';return;}
  const esc=x=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  el.innerHTML=liste.map(l=>{
    const eg=l.kaydeden==='egitmen',asi=l.kaydeden==='asistan',ogr=l.kaydeden==='ogrenci';
    const renk=eg?'var(--cyan,#22d3ee)':asi?'var(--green,#34d399)':ogr?'var(--amber)':'var(--purple)';
    let tarih='';try{tarih=new Date(l.tarih+'T00:00:00').toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});}catch(e){tarih=l.tarih||'';}
    let zaman='';try{zaman=new Date(l.zaman).toLocaleString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});}catch(e){}
    const ozet=l.ilk?'İlk kez alındı':((l.ekle?'+'+l.ekle+' geldi':'')+(l.ekle&&l.cikar?' · ':'')+(l.cikar?'−'+l.cikar+' kaldırıldı':'')||'Değişiklik');
    return `<div style="padding:11px 12px;margin-bottom:8px;border-radius:var(--radius-sm);background:var(--surface2);border-left:3px solid ${renk};">
      <div style="display:flex;align-items:center;gap:8px;"><div class="tek-satir-sigdir" style="flex:1;min-width:0;font-weight:600;font-size:14px;">${esc(l.sinifAdi||'Sınıf')}</div>
        <span class="badge ${eg?'badge-cyan':asi?'badge-green':ogr?'badge-amber':'badge-purple'}">${eg?'Eğitmen':asi?t('as_tab'):ogr?L3('Öğrenci','Student','Ученик'):'Yönetici'}</span></div>
      <div class="tek-satir-sigdir" style="font-size:12.5px;color:var(--text);margin-top:4px;font-weight:600;">📅 ${esc(tarih)}</div>
      <div style="font-size:12px;color:var(--text2);margin-top:2px;">${esc(l.kaydedenAd||'—')} · ${esc(zaman)}</div>
      <div style="font-size:12px;color:var(--text3);margin-top:2px;">${esc(ozet)} · toplam ${l.gelenSayisi||0} kişi geldi</div></div>`;
  }).join('');
}

// ── Yoklama Geçmişi — haftalık görünüm ─────────────────
function yoklamaGecmis(sinifId){
  const si=S.siniflar.find(s=>s.id===sinifId);
  if(!si)return;

  const aktifOgList=(si.kayitlar||[])
    .map(k=>S.ogrenciler.find(o=>o.id===k.ogrenciId))
    .filter(o=>o&&(o.durum||'aktif')==='aktif')
    .sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'));

  const kayitlar=S.yoklamalar.filter(y=>y.sinifId===sinifId);

  // Tarihlere göre grupla
  const gunMap={};
  kayitlar.forEach(y=>{
    if(!gunMap[y.tarih])gunMap[y.tarih]=new Set();
    gunMap[y.tarih].add(y.ogrenciId);
  });

  const tumTarihler=Object.keys(gunMap).sort((a,b)=>b.localeCompare(a));

  if(!tumTarihler.length){
    document.getElementById('m-kayit-islem-title').textContent=si.ad+' — Yoklama Geçmişi';
    document.getElementById('m-kayit-islem-content').innerHTML=
      '<div class="empty" style="padding:24px 0;"><div class="empty-text">Henüz yoklama kaydı yok</div></div>';
    openModal('m-kayit-islem');
    return;
  }

  // Haftaları hesapla (Pazartesi başlangıç)
  function haftaBaslangici(tarihStr){
    const d=new Date(tarihStr+'T00:00:00');
    const gun=d.getDay(); // 0=Pazar
    const fark=(gun===0)?-6:(1-gun);
    const pb=new Date(d);pb.setDate(d.getDate()+fark);
    return otTarihStr(pb);
  }

  const haftaMap={};
  tumTarihler.forEach(t=>{
    const pb=haftaBaslangici(t);
    if(!haftaMap[pb])haftaMap[pb]=[];
    haftaMap[pb].push(t);
  });

  // Her öğrenci için toplam istatistik
  const ogIstat={};
  aktifOgList.forEach(og=>{
    ogIstat[og.id]={geldi:0,toplam:tumTarihler.length};
    tumTarihler.forEach(t=>{if(gunMap[t]&&gunMap[t].has(og.id))ogIstat[og.id].geldi++;});
  });

  let html='';

  // Özet: öğrenci başına katılım
  html+=`<div style="margin-bottom:14px;">
    <div class="sec-title" style="margin-bottom:8px;">Katılım Özeti</div>
    <div class="card" style="padding:10px 14px;">
      ${aktifOgList.map(og=>{
        const ist=ogIstat[og.id];
        const pct=ist.toplam?Math.round((ist.geldi/ist.toplam)*100):0;
        const renk=pct>=80?'var(--green)':pct>=50?'var(--amber)':'var(--accent)';
        return `<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid var(--border);">
          <div style="flex:1;min-width:0;">
            <div style="font-size:13px;font-weight:500;">${og.ad} ${og.soyad||''}</div>
            <div style="height:4px;border-radius:2px;background:var(--surface2);margin-top:4px;overflow:hidden;">
              <div style="height:100%;border-radius:2px;background:${renk};width:${pct}%;transition:width .3s;"></div>
            </div>
          </div>
          <div style="font-size:12px;font-weight:600;color:${renk};flex-shrink:0;">${ist.geldi}/${ist.toplam}</div>
        </div>`;
      }).join('')}
    </div>
  </div>`;

  // Haftalık detay
  html+=`<div class="sec-title" style="margin-bottom:8px;">Haftalık Detay</div>`;

  Object.entries(haftaMap).sort((a,b)=>b[0].localeCompare(a[0])).forEach(([haftaBasl,gunler])=>{
    const haftaBitis=new Date(haftaBasl+'T00:00:00');
    haftaBitis.setDate(haftaBitis.getDate()+6);
    const haftaLabel=
      new Date(haftaBasl+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'})+
      ' – '+
      haftaBitis.toLocaleDateString(LC(),{day:'numeric',month:'long'});

    html+=`<div class="card" style="padding:12px 14px;margin-bottom:8px;">
      <div style="font-size:13px;font-weight:600;color:var(--text2);margin-bottom:10px;">📅 ${haftaLabel}</div>`;

    gunler.sort((a,b)=>b.localeCompare(a)).forEach(tarih=>{
      const tarihFmt=new Date(tarih+'T00:00:00').toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});
      const gelenler=aktifOgList.filter(o=>gunMap[tarih]&&gunMap[tarih].has(o.id));
      const gelmeyenler=aktifOgList.filter(o=>!gunMap[tarih]||!gunMap[tarih].has(o.id));

      html+=`<div style="margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid var(--border);">
        <div style="font-size:12px;color:var(--text3);margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;">
          <span>${tarihFmt}</span>
          <span style="color:${gelenler.length===aktifOgList.length?'var(--green)':'var(--text3)'};">${gelenler.length}/${aktifOgList.length}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;">
          ${gelenler.map(o=>`<span class="badge badge-green" style="font-size:10px;">✓ ${o.ad}</span>`).join('')}
          ${gelmeyenler.map(o=>`<span class="badge badge-gray" style="font-size:10px;opacity:.6;">✗ ${o.ad}</span>`).join('')}
        </div>
      </div>`;
    });

    html+='</div>';
  });

  document.getElementById('m-kayit-islem-title').textContent=si.ad+' — Yoklama Geçmişi';
  document.getElementById('m-kayit-islem-content').innerHTML=html;
  openModal('m-kayit-islem');
}
let _qrInstance=null;
function qrGoster(sinifId){
  const si=S.siniflar.find(s=>s.id===sinifId);
  if(!si)return;
  document.getElementById('m-qr-goster-title').textContent=si.ad+' — QR Kod';
  document.getElementById('qr-sinif-adi').textContent=si.gun+' · '+si.saat;

  const wrap=document.getElementById('qr-canvas-wrap');
  wrap.innerHTML='';

  // URL: mevcut sayfa + ?yoklama=sinifId
  const url=location.href.split('?')[0]+'?yoklama='+sinifId;

  try{
    _qrInstance=new QRCode(wrap,{
      text:url,
      width:220,
      height:220,
      colorDark:'#000000',
      colorLight:'#ffffff',
      correctLevel:QRCode.CorrectLevel.M
    });
  }catch(e){
    wrap.innerHTML=`<div style="font-size:13px;color:var(--accent);">QR oluşturulamadı: ${e.message}</div>`;
  }

  openModal('m-qr-goster');
}

// ── QR Okuyucu ─────────────────────────────────────────
let _kameraStream=null;
let _scanInterval=null;

function acQrOkuyu(){
  closeModal('m-qr-goster');
  setTimeout(()=>{
    openModal('m-qr-oku');
    kameraBaslat();
  },200);
}

async function kameraBaslat(){
  const video=document.getElementById('qr-video');
  const result=document.getElementById('qr-scan-result');
  result.textContent=t('kamera_baslatiliyor');

  try{
    _kameraStream=await navigator.mediaDevices.getUserMedia({
      video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}
    });
    video.srcObject=_kameraStream;
    video.play();
    result.textContent=t('qr_kamera_tutun');
    _scanInterval=setInterval(qrTara,200);
  }catch(e){
    result.textContent=t('kamera_erisim_yok')+': '+e.message;
  }
}

function qrTara(){
  const video=document.getElementById('qr-video');
  const canvas=document.getElementById('qr-scan-canvas');
  if(!video.videoWidth)return;

  canvas.width=video.videoWidth;
  canvas.height=video.videoHeight;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(video,0,0,canvas.width,canvas.height);
  const imageData=ctx.getImageData(0,0,canvas.width,canvas.height);

  const code=jsQR(imageData.data,imageData.width,imageData.height);
  if(code&&code.data){
    try{
      const url=new URL(code.data);
      const sinifId=url.searchParams.get('yoklama');
      const ogrenciId=url.searchParams.get('ogQR');
      if(sinifId&&S.siniflar.find(s=>s.id===sinifId)){
        clearInterval(_scanInterval);kameraKapat();
        setTimeout(()=>yoklamaOgrenciModal(sinifId),300);return;
      }
      if(ogrenciId&&S.ogrenciler.find(o=>o.id===ogrenciId)){
        clearInterval(_scanInterval);kameraKapat();
        setTimeout(()=>ogrenciQRYoklama(ogrenciId),300);return;
      }
    }catch(e){}
    document.getElementById('qr-scan-result').textContent=t('qr_kod_gecersiz');
  }
}

function kameraKapat(){
  clearInterval(_scanInterval);
  if(_kameraStream){
    _kameraStream.getTracks().forEach(t=>t.stop());
    _kameraStream=null;
  }
  closeModal('m-qr-oku');
}

// ── Öğrenci Self-Check Modal ───────────────────────────
function yoklamaOgrenciModal(sinifId){
  const si=S.siniflar.find(s=>s.id===sinifId);
  if(!si)return;
  document.getElementById('m-yok-og-title').textContent=si.ad;
  document.getElementById('m-yok-og-sinif').textContent=
    si.gun+' · '+si.saat+' — '+simdikiZaman().toLocaleDateString(LC(),{day:'numeric',month:'long'});

  const kayitlar=(si.kayitlar||[]);
  const aktifOgList=kayitlar
    .map(k=>S.ogrenciler.find(o=>o.id===k.ogrenciId))
    .filter(o=>o&&(o.durum||'aktif')==='aktif')
    .sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'));

  if(!aktifOgList.length){
    document.getElementById('m-yok-og-liste').innerHTML=
      '<div style="text-align:center;color:var(--text3);padding:20px;">Bu sınıfta kayıtlı öğrenci yok</div>';
    openModal('m-yoklama-ogrenci');
    return;
  }

  const renderListe=()=>{
    document.getElementById('m-yok-og-liste').innerHTML=aktifOgList.map(og=>{
      const geldi=ogBugunGeldiMi(si.id,og.id);
      return `<div class="yoklama-og-item">
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:500;">${og.ad} ${og.soyad||''}</div>
          ${geldi?`<div style="font-size:11px;color:var(--green);">✓ Bugün kaydedildi</div>`:''}
        </div>
        ${geldi
          ?`<span class="yoklama-tarih-badge">✓ Geldi</span>`
          :`<button class="btn btn-green btn-sm" onclick="yoklamaOgrenciden('${si.id}','${og.id}')">Geldim!</button>`
        }
      </div>`;
    }).join('');
  };

  renderListe();
  openModal('m-yoklama-ogrenci');

  // Yoklamalar güncellenince listeyi yenile
  window._yoklamaRenderCb=renderListe;
}

async function yoklamaOgrenciden(sinifId,ogrenciId){
  await yoklamaKaydet(sinifId,ogrenciId);
  // Modalı tazele
  if(window._yoklamaRenderCb)window._yoklamaRenderCb();
}

// ── URL parametresi kontrolü (QR tarama sonrası) ───────
function urlYoklamaKontrol(){
  const params=new URLSearchParams(location.search);
  const sinifId=params.get('yoklama');
  const ogrenciId=params.get('ogQR');  // öğrenci QR'ı: ?ogQR=ogrenciId
  if(sinifId||ogrenciId){
    history.replaceState(history.state,'',location.pathname);
    const bekle=setInterval(()=>{
      if(S.siniflar.length>0&&S.ogrenciler.length>0){
        clearInterval(bekle);
        if(ogrenciId){
          // Öğrenci QR — o öğrencinin kayıtlı olduğu sınıfları göster, yoklama yaptır
          ogrenciQRYoklama(ogrenciId);
        } else if(sinifId){
          const si=S.siniflar.find(s=>s.id===sinifId);
          if(si)yoklamaOgrenciModal(sinifId);
        }
      }
    },300);
    setTimeout(()=>clearInterval(bekle),10000);
  }
}

// Öğrenci QR ile yoklama — hoca okutunca direkt kayıt, modal açılmaz
async function ogrenciQRYoklama(ogrenciId){
  const og=S.ogrenciler.find(o=>o.id===ogrenciId);
  if(!og){alert('Öğrenci bulunamadı.');return;}

  const kayitliSiniflar=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(k=>k.ogrenciId===ogrenciId));
  if(!kayitliSiniflar.length){
    alert(og.ad+' henüz bir sınıfa kayıtlı değil.');
    return;
  }

  const tarih=bugunTarih();
  if((og.durum||'aktif')==='pasif'){showToast(og.ad+': '+L3('öğrenci pasif, yoklama alınmadı','inactive student, attendance not recorded','ученик неактивен, посещение не отмечено'),'error');return;}
  // Yalnızca BUGÜN dersi olan sınıflar (tatil/iptal değil, kayıt dondurulmamış; telafi günü dahil)
  const _tatil=(S.tatiller||[]).some(x=>x.tarih===tarih),_gun=new Date(tarih+'T00:00:00').getDay();
  const siniflar=kayitliSiniflar.filter(si=>!(si.kayitlar||[]).some(k=>k.ogrenciId===ogrenciId&&k.donduruldu)&&sinifAcikMi(si,tarih)&&
    ((si.telafiler||[]).some(x=>x.tarih===tarih)||(!_tatil&&!(si.iptalTarihleri||[]).includes(tarih)&&sinifGunTarihte(si,tarih)===_gun)));
  if(!siniflar.length){
    showToast(og.ad+': '+L3('bugün dersi yok, yoklama alınmadı','no lesson today, attendance not recorded','сегодня нет занятия, посещение не отмечено'),'error');
    return;
  }
  const alindi=si=>S.yoklamalar.some(y=>y.sinifId===si.id&&y.ogrenciId===ogrenciId&&y.tarih===tarih);
  if(siniflar.every(alindi)){
    showToast('✓ '+og.ad+': '+L3('yoklaması zaten alınmış','attendance already recorded','посещение уже отмечено'));
    return;
  }
  // Bugün tek dersi varsa doğrudan kaydet; birden fazlaysa görevli seçer
  if(siniflar.length===1){await ogrenciQRYaz(og,siniflar,tarih);return;}
  dersSecAc(og,siniflar.map(si=>({si,saat:bugunkuDersSaati(si,tarih),alindi:alindi(si)})),tarih);
}

// Ayrı güne konan telafide telafinin saati, diğerinde sınıfın saati
function bugunkuDersSaati(si,tarih){
  const x=(si.telafiler||[]).find(x=>x.tarih===tarih&&x.tur!=='blok');
  return String((x&&x.saat)||si.saat||'');
}

let DERS_SEC=null;
function dersSecAc(og,dersler,tarih){
  const dk=s=>{const m=/^(\d{1,2})[:.](\d{2})/.exec(s);return m?+m[1]*60+ +m[2]:null;};
  const n=simdikiZaman(),simdi=n.getHours()*60+n.getMinutes();
  dersler.sort((a,b)=>(dk(a.saat)??9999)-(dk(b.saat)??9999));
  // Saati en yakın ders hazır seçili (eşitse sonraki); onun yoklaması alınmışsa hiçbiri seçili gelmez
  let yakin=null,fark=Infinity;
  dersler.forEach(d=>{const m=dk(d.saat);if(m===null)return;const f=Math.abs(m-simdi);if(f<=fark){fark=f;yakin=d;}});
  const ilk=yakin&&!yakin.alindi?yakin.si.id:null;
  DERS_SEC={og,tarih,dersler,sec:new Set(ilk?[ilk]:[]),mesgul:false};
  const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  document.getElementById('ders-sec-baslik').textContent=L3('Hangi Ders?','Which Class?','Какое занятие?');
  document.getElementById('ders-sec-aciklama').innerHTML='<strong style="color:var(--text);">'+esc(og.ad+' '+(og.soyad||''))+'</strong> · '+L3('bugün birden fazla dersi var. Katıldığı dersi seçin.','has more than one class today. Select the class attended.','сегодня несколько занятий. Выберите посещённое.');
  document.getElementById('ders-sec-liste').innerHTML=dersler.map((d,i)=>'<button type="button" class="dsc-satir" data-i="'+i+'" '+(d.alindi?'disabled':'onclick="dersSecDegis('+i+')"')+'>'
    +'<span class="dsc-saat">'+esc(d.saat||'–')+'</span><span class="dsc-ad">'+esc(d.si.ad)+'</span>'
    +(d.alindi?'<span class="dsc-alindi">✓ '+L3('Alındı','Recorded','Отмечено')+'</span>':'<span class="dsc-kutu">✓</span>')+'</button>').join('');
  dersSecGoster();
  openModal('m-ders-sec');
}
function dersSecDegis(i){
  if(!DERS_SEC||DERS_SEC.mesgul)return;
  const id=DERS_SEC.dersler[i].si.id;
  if(!DERS_SEC.sec.delete(id))DERS_SEC.sec.add(id);
  dersSecGoster();
}
function dersSecGoster(){
  const D=DERS_SEC;
  document.querySelectorAll('#ders-sec-liste .dsc-satir').forEach((b,i)=>{const s=D.sec.has(D.dersler[i].si.id);b.classList.toggle('sec',s);b.setAttribute('aria-pressed',s?'true':'false');});
  const k=document.getElementById('ders-sec-kaydet');
  k.disabled=!D.sec.size;
  k.textContent=L3('Yoklamayı Kaydet','Save Attendance','Сохранить посещение')+(D.sec.size>1?' ('+D.sec.size+')':'');
}
async function dersSecKaydet(){
  const D=DERS_SEC;
  if(!D||D.mesgul||!D.sec.size)return;
  D.mesgul=true;
  const ok=await ogrenciQRYaz(D.og,D.dersler.filter(d=>D.sec.has(d.si.id)).map(d=>d.si),D.tarih);
  D.mesgul=false;
  if(ok)closeModal('m-ders-sec');
}
async function ogrenciQRYaz(og,siniflar,tarih){
  // Pencere açıkken başka yoldan alınmış olabilir: yazmadan önce tekrar bak
  const yaz=siniflar.filter(si=>!S.yoklamalar.some(y=>y.sinifId===si.id&&y.ogrenciId===og.id&&y.tarih===tarih));
  let ok=true;
  setSyncing(true);
  try{
    await Promise.all(yaz.map(async si=>{
      const y={sinifId:si.id,ogrenciId:og.id,tarih,olusturma:Date.now()};
      const r=await db.collection('yoklamalar').add(y);
      S.yoklamalar.push(Object.assign({id:r&&r.id},y)); // art arda okutmada ikinci kez yazılmasın
    }));
    try{_poll('yoklamalar');}catch(e){}
    showToast('✓ '+og.ad+' — '+siniflar.map(s=>s.ad).join(', '));
  }catch(e){
    ok=false;
    showToast(L3('Yoklama kaydedilemedi','Attendance could not be saved','Не удалось сохранить посещение')+': '+e.message,'error');
  }
  setSyncing(false);
  return ok;
}

function adminSifreSifirla(ogId, ad){
  confirm_('Şifreyi Sıfırla', ad+' adlı öğrencinin şifresi telefon numarasının son 4 hanesine döndürülecek. Emin misiniz?', async ()=>{
    setSyncing(true);
    try{
      await db.collection('ogrenci_hesaplar').doc(ogId).delete();
      // Açık/"beni hatırla" oturumlarını kapat ve hatalı deneme kilidini kaldır (sunucu tarafında tutulan kayıtlar)
      try{
        const oturumlar=(await fsTumBelgeler('portal_oturum')).filter(o=>o.ogrenciId===ogId);
        for(const o of oturumlar)await db.collection('portal_oturum').doc(o.id).delete();
        const og=S.ogrenciler.find(x=>x.id===ogId);
        const t10=String((og&&og.tel)||'').replace(/\D/g,'').slice(-10);
        if(t10)await db.collection('portal_kilit').doc('tel_'+t10).delete();
      }catch(e2){console.warn('Oturum temizliği yapılamadı:',e2);}
      toastGoster('✓ '+ad+' şifresi sıfırlandı');
    }catch(e){
      alert('Hata: '+e.message);
    }
    setSyncing(false);
  });
}

// ── TAKVİM ────────────────────────────────────────────

// Günler: Pzt=1, Sal=2, ..., Paz=7 (JS: 0=Paz, 1=Pzt, ...)
const GUN_MAP={
  'pazartesi':1,'salı':2,'çarşamba':3,'perşembe':4,
  'cuma':5,'cumartesi':6,'pazar':0
};
const GUN_KISA=['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
const GUN_KISA_MAP={
  tr:['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'],
  en:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
  ru:['Пн','Вт','Ср','Чт','Пт','Сб','Вс'],
};
function GUN_KISA_PAZ_BASI_F(){return GUN_KISA_MAP[LANG]||GUN_KISA_MAP.tr;}

let TAK_MOD='hafta';          // 'hafta' | 'ay'
let TAK_SEL_GUN=null;         // seçili gün ISO string (YYYY-MM-DD)
let TAK_HAFTA_OFFSET=0;       // bu haftadan kaç hafta ileri/geri
let TAK_AY_OFFSET=0;          // bu aydan kaç ay ileri/geri

// Sınıfın ders günü JS dayOfWeek değeri
// ── SINIF GÜNÜ GEÇMİŞİ ─────────────────────────────────────────────────────
function _gunStr(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function sinifGunSegmentleri(si){
  const gec=(si.gunGecmisi||[]).filter(x=>x&&x.gun&&x.bitis).slice().sort((a,b)=>a.bitis.localeCompare(b.bitis));
  if(!gec.length)return null;
  const gn=g=>{const n=sinifGunNo({gun:g});return n>=0?n:1;};
  const segs=gec.map(x=>({gunNo:gn(x.gun),bitis:x.bitis,bas:null}));
  const gsn=sinifGunNo(si);segs.push({gunNo:gsn>=0?gsn:1,bitis:null,bas:null});
  const pzt=d=>{const x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return _gunStr(x);};
  for(let k=1;k<segs.length;k++){
    const pv=segs[k-1];
    const son=new Date(pv.bitis+'T00:00:00');while(son.getDay()!==pv.gunNo)son.setDate(son.getDate()-1);
    const c=new Date(pv.bitis+'T00:00:00');c.setDate(c.getDate()+1);while(c.getDay()!==segs[k].gunNo)c.setDate(c.getDate()+1);
    if(pzt(c)===pzt(son))c.setDate(c.getDate()+7); // aynı hafta ikinci ders yapılmaz
    segs[k].bas=c;
  }
  return segs;
}
// tarihStr'den itibaren (dahil) ilk ders günü
function sinifIlkDers(si,tarihStr,dersGunu){
  const p=tarihStr.split('-');const d=new Date(+p[0],+p[1]-1,+p[2]);
  const segs=sinifGunSegmentleri(si);
  if(!segs){const fark=(dersGunu-d.getDay()+7)%7;d.setDate(d.getDate()+fark);return d;}
  for(const sg of segs){
    if(sg.bitis&&tarihStr>sg.bitis)continue;
    let c=new Date(d);if(sg.bas&&c<sg.bas)c=new Date(sg.bas);
    while(c.getDay()!==sg.gunNo)c.setDate(c.getDate()+1);
    if(!sg.bitis||_gunStr(c)<=sg.bitis)return c;
  }
  return d;
}
// bir ders gününden sonraki ders günü (tatil/iptal bu fonksiyonda yok sayılır)
function sinifSonrakiDers(si,t){
  const n=new Date(t.getFullYear(),t.getMonth(),t.getDate());n.setDate(n.getDate()+7);
  const segs=sinifGunSegmentleri(si);if(!segs)return n;
  const ts=_gunStr(t);
  const k=segs.findIndex(sg=>(!sg.bitis||ts<=sg.bitis)&&(!sg.bas||t>=sg.bas));
  if(k<0)return n;
  const sg=segs[k];if(!sg.bitis||_gunStr(n)<=sg.bitis)return n;
  return segs[k+1]?new Date(segs[k+1].bas):n;
}
// O tarihte sınıfın ders günü (haftanın günü no); ders olmayan boşluk günleri için -1
function sinifGunTarihte(si,tarihStr){
  const segs=sinifGunSegmentleri(si);if(!segs)return sinifGunNo(si);
  const d=new Date(tarihStr+'T00:00:00');
  for(const sg of segs){
    if(sg.bitis&&tarihStr>sg.bitis)continue;
    if(sg.bas&&d<sg.bas)return -1;
    return sg.gunNo;
  }
  return sinifGunNo(si);
}
function sinifGunNo(si){
  let g=(si.gun||'').trim();
  if(g.normalize)g=g.normalize('NFC'); // farklı klavye/kaynaklardan gelen Unicode kodlama farklarını eşitle
  g=g.toLowerCase();
  const esnekMap={
    'pazartesi':1,'monday':1,
    'sali':2,'salı':2,'tuesday':2,
    'carsamba':3,'çarşamba':3,'wednesday':3,
    'persembe':4,'perşembe':4,'thursday':4,
    'cuma':5,'friday':5,
    'cumartesi':6,'saturday':6,
    'pazar':0,'sunday':0,
  };
  if(esnekMap.hasOwnProperty(g))return esnekMap[g];
  return GUN_MAP[g]??-1;
}

// Bir sınıfın en son N ders tarihini (tatiller hariç), en yeniden eskiye doğru döndürür
function sinifSonDersTarihleri(si,n){
  const gunNo=sinifGunNo(si);
  const tarihler=[];
  if(gunNo<0)return tarihler;
  let d=new Date(bugunTarih()+'T00:00:00');
  d.setDate(d.getDate()-1); // bugünü hariç tut — sadece kesinlikle geçmiş dersleri say
  while(d.getDay()!==gunNo)d.setDate(d.getDate()-1);
  let guvenlik=0;
  while(tarihler.length<n&&guvenlik<80){
    const ts=otTarihStr(d);
    if(!S.tatiller.some(tt=>tt.tarih===ts)&&!(si.iptalTarihleri||[]).includes(ts))tarihler.push(ts);
    d.setDate(d.getDate()-7);
    guvenlik++;
  }
  return tarihler;
}

// ── DEVAMSIZ ÖĞRENCİLER ──────────────────────────────────
function devamsizOgrencileriHesapla(){
  const grup2={},grup3={};
  S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif').forEach(si=>{
    const sonTarihler=sinifSonDersTarihleri(si,3); // en yeniden eskiye [t1,t2,t3]
    if(sonTarihler.length<2)return; // yeterli ders geçmişi yok
    const aktifOgList=(si.kayitlar||[]).map(k=>S.ogrenciler.find(o=>o.id===k.ogrenciId)).filter(o=>o&&(o.durum||'aktif')==='aktif');
    aktifOgList.forEach(og=>{
      const geldiMi=(tarih)=>S.yoklamalar.some(y=>y.sinifId===si.id&&y.ogrenciId===og.id&&y.tarih===tarih);
      const [t1,t2,t3]=sonTarihler;
      const son2Gelmedi=!geldiMi(t1)&&!geldiMi(t2);
      if(!son2Gelmedi)return; // en az son 2 dersi kaçırmadıysa hiçbir listeye girmez
      const ucVeUzeri=t3!==undefined&&!geldiMi(t3);
      if(ucVeUzeri){
        if(!grup3[si.id])grup3[si.id]={si,ogrenciler:[]};
        grup3[si.id].ogrenciler.push(og);
      }else{
        if(!grup2[si.id])grup2[si.id]={si,ogrenciler:[]};
        grup2[si.id].ogrenciler.push(og);
      }
    });
  });
  return {iki:Object.values(grup2),uc:Object.values(grup3)};
}
let DEVAMSIZ_TAB='2';
let DEVAMSIZ_ACIK=new Set();
function devamsizTabSec(tab){
  DEVAMSIZ_TAB=tab;
  document.getElementById('devamsiz-tab-2').classList.toggle('active',tab==='2');
  document.getElementById('devamsiz-tab-3').classList.toggle('active',tab==='3');
  renderDevamsiz();
}
function toggleDevamsizGrup(key){
  if(DEVAMSIZ_ACIK.has(key))DEVAMSIZ_ACIK.delete(key);
  else DEVAMSIZ_ACIK.add(key);
  const body=document.getElementById('devamsiz-body-'+key),chev=document.getElementById('devamsiz-chev-'+key);
  if(!body||!chev)return;
  const a=DEVAMSIZ_ACIK.has(key);
  body.classList.toggle('open',a);
  chev.classList.toggle('open',a);
}
function renderDevamsiz(){
  const {iki,uc}=devamsizOgrencileriHesapla();
  const liste=DEVAMSIZ_TAB==='2'?iki:uc;
  const el=document.getElementById('devamsiz-content');
  const toplamKisi=liste.reduce((s,g)=>s+g.ogrenciler.length,0);
  if(!toplamKisi){
    el.innerHTML='<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">'+t('devamsiz_ogrenci_yok')+'</div></div>';
    return;
  }
  el.innerHTML=liste.filter(g=>g.ogrenciler.length).map(grp=>{
    const key=DEVAMSIZ_TAB+'_'+grp.si.id;
    const acik=DEVAMSIZ_ACIK.has(key);
    const grupRenk=RENK_BAR[S.siniflar.indexOf(grp.si)%RENK_BAR.length]||'var(--border2)';
    return `<div class="odeme-sinif-grup">
      <div class="odeme-sinif-baslik" onclick="toggleDevamsizGrup('${key}')" style="--grup-renk:${grupRenk};">
        <div><div class="odeme-sinif-adi">${grp.si.ad}</div><div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;"><span class="badge badge-red" style="font-size:10px;">${grp.ogrenciler.length} ${t('lbl_ogrenci_kucuk')}</span></div></div>
        <span class="odeme-sinif-chevron${acik?' open':''}" id="devamsiz-chev-${key}">›</span>
      </div>
      <div class="odeme-sinif-body${acik?' open':''}" id="devamsiz-body-${key}">
        ${grp.ogrenciler.map(og=>`
          <div style="display:flex;align-items:center;gap:10px;padding:11px;margin-bottom:7px;border-radius:var(--radius-sm);background:#ff6b6b1e;border:1.5px solid #ff6b6b;">
            <div style="flex:1;min-width:0;">
              <div style="font-size:14px;font-weight:600;color:var(--accent);">${og.ad} ${og.soyad||''}</div>
            </div>
            ${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''),grp.si.ad)}
          </div>`).join('')}
      </div>
    </div>`;
  }).join('');
}

// ── NUMARASI EKSİK ÖĞRENCİLER (Veri Yönetimi) ─────────────────
let TEL_EKSIK_TAB='aktif',TEL_EKSIK_ACIK=new Set();
function telEksikGrupla(durum){
  const gruplar={};
  S.ogrenciler.filter(o=>!o.asistan&&((o.durum||'aktif')==='aktif')===(durum==='aktif')&&!telGecerliMi(o.tel)).forEach(og=>{
    let adlar=durum==='pasif'?pasifOgrenciSinifAdlari(og):S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===og.id)).map(si=>si.ad);
    if(!adlar.length)adlar=[S.ozelPaketler.some(p=>p.ogrenciId===og.id)||og.sadeceOzelDers?t('sadece_ozel_ders'):t('sinifsiz')];
    adlar.forEach(ad=>{(gruplar[ad]=gruplar[ad]||[]).push(og);});
  });
  return Object.keys(gruplar).sort((a,b)=>a.localeCompare(b,'tr')).map(ad=>({ad,ogrenciler:gruplar[ad].sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'))}));
}
function telEksikSayi(durum){return new Set(telEksikGrupla(durum).flatMap(g=>g.ogrenciler.map(o=>o.id))).size;}
function openTelEksikRapor(){
  TEL_EKSIK_TAB='aktif';TEL_EKSIK_ACIK=new Set();
  openRaporSayfa('tel-eksik','tel_eksik_btn',renderTelEksik);
}
function telEksikTabSec(tab){TEL_EKSIK_TAB=tab;renderTelEksik();}
function toggleTelEksikGrup(key){
  if(TEL_EKSIK_ACIK.has(key))TEL_EKSIK_ACIK.delete(key);else TEL_EKSIK_ACIK.add(key);
  const a=TEL_EKSIK_ACIK.has(key),body=document.getElementById('tel-eksik-body-'+key),chev=document.getElementById('tel-eksik-chev-'+key);
  if(body)body.classList.toggle('open',a);if(chev)chev.classList.toggle('open',a);
}
function renderTelEksik(){
  const el=document.getElementById('tel-eksik-content');if(!el)return;
  const ta=document.getElementById('tel-eksik-tab-aktif'),tp=document.getElementById('tel-eksik-tab-pasif');
  ta.textContent=t('filter_aktif')+' ('+telEksikSayi('aktif')+')';tp.textContent=t('filter_pasif')+' ('+telEksikSayi('pasif')+')';
  ta.classList.toggle('active',TEL_EKSIK_TAB==='aktif');tp.classList.toggle('active',TEL_EKSIK_TAB==='pasif');
  const _tur=ad=>(ad===t('sinifsiz')||ad===t('sadece_ozel_ders'))?2:(S.siniflar.some(x=>x.ad===ad&&x.durum!=='pasif')?0:1);
  const gruplar=telEksikGrupla(TEL_EKSIK_TAB).map(g=>Object.assign(g,{tur:_tur(g.ad)})).sort((a,b)=>a.tur-b.tur);
  if(!gruplar.length){el.innerHTML='<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">'+t('tel_eksik_yok')+'</div></div>';return;}
  const _ikili=new Set(gruplar.map(x=>x.tur)).size>1;
  const _turAd=[L3('Açık sınıflar','Active classes','Активные группы'),L3('Kapalı ve eski sınıflar','Closed and former classes','Закрытые и прежние группы'),L3('Diğer','Other','Другое')];
  const st=el.scrollTop;
  el.innerHTML=gruplar.map((g,idx)=>{
    const key=TEL_EKSIK_TAB+'_'+idx,acik=TEL_EKSIK_ACIK.has(key);
    const sinifObj=S.siniflar.find(si=>si.ad===g.ad);
    const renk=sinifObj?(RENK_BAR[S.siniflar.indexOf(sinifObj)%RENK_BAR.length]||'var(--border2)'):'var(--border2)';
    const _bh=_ikili&&(idx===0||gruplar[idx-1].tur!==g.tur)?`<div class="pasif-bolum-baslik">${_turAd[g.tur]} · ${gruplar.filter(x=>x.tur===g.tur).length}</div>`:'';
    return _bh+`<div class="odeme-sinif-grup">
      <div class="odeme-sinif-baslik" onclick="toggleTelEksikGrup('${key}')" style="--grup-renk:${renk};">
        <div><div class="odeme-sinif-adi">${waHtmlEsc(g.ad)}</div><div style="display:flex;gap:5px;margin-top:3px;"><span class="badge badge-amber" style="font-size:10px;">${g.ogrenciler.length} ${t('lbl_ogrenci_kucuk')}</span></div></div>
        <span class="odeme-sinif-chevron${acik?' open':''}" id="tel-eksik-chev-${key}">›</span>
      </div>
      <div class="odeme-sinif-body${acik?' open':''}" id="tel-eksik-body-${key}">
        ${g.ogrenciler.map(og=>`<div onclick="openOgrenciModal('${og.id}')" style="display:flex;align-items:center;gap:10px;padding:10px 11px;margin-bottom:7px;border-radius:var(--radius-sm);background:var(--surface2);border:1px solid var(--border);cursor:pointer;">
          <div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc(og.ad+' '+(og.soyad||''))}</div><div style="font-size:11px;color:var(--amber);">${og.tel?waHtmlEsc(og.tel)+' · '+t('tel_gecersiz_kisa'):t('tel_yok_kisa')}</div></div>
          <span style="color:var(--cyan);font-size:12px;">✎ ${t('btn_duzenle_kisa')}</span></div>`).join('')}
      </div>
    </div>`;
  }).join('');
  el.scrollTop=st;
}

// ── PASİF ÖĞRENCİLER: sınıf gruplu liste, çoklu seçim, WhatsApp kampanya mesajı ──────────
let DEVAMSIZ_SECIM=new Set();
function pasifOgrenciSinifAdlari(og){
  // Önce hâlâ kayıtlı olduğu sınıflar; yoksa geçmişteki son "çıkış" kayıtlarındaki sınıf adları
  let adlar=S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===og.id)).map(si=>si.ad);
  if(!adlar.length){
    const cikislar=(S.ogrenciGecmisi||[]).filter(g=>g.ogrenciId===og.id&&g.olay==='cikis'&&g.sinifAdi)
      .sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||'')||(b.olusturma||0)-(a.olusturma||0));
    adlar=[...new Set(cikislar.map(g=>sinifGuncelAd(g.sinifId,g.sinifAdi)))];
  }
  return adlar;
}
/* Geçmişteki sınıf adını bugünkü adına çevirir: kayıtta sınıf numarası (sinifId) varsa o sınıfın ŞU ANKİ adı;
   yoksa aynı eski adın başka bir geçmiş kaydında (ödeme, kayıt, taşıma…) geçen numaradan bulunur. Sınıf silinmişse eski ad kalır. */
let _SINIF_AD_HARITA=null,_SINIF_AD_HARITA_N=-1;
function sinifGuncelAd(sinifId,eskiAd){
  const bul=id=>id?sinifBulTum(id):null;
  let si=bul(sinifId);
  if(!si&&eskiAd){
    const g=S.ogrenciGecmisi||[];
    if(_SINIF_AD_HARITA_N!==g.length+(S.odemeler||[]).length){
      _SINIF_AD_HARITA={};_SINIF_AD_HARITA_N=g.length+(S.odemeler||[]).length;
      g.forEach(x=>{if(x.sinifId&&x.sinifAdi)(_SINIF_AD_HARITA[x.sinifAdi]=_SINIF_AD_HARITA[x.sinifAdi]||new Set()).add(x.sinifId);});
      (S.odemeler||[]).forEach(x=>{if(x.sinifId&&x.sinifAdi)(_SINIF_AD_HARITA[x.sinifAdi]=_SINIF_AD_HARITA[x.sinifAdi]||new Set()).add(x.sinifId);});
    }
    const ids=[...(_SINIF_AD_HARITA[eskiAd]||[])].filter(id=>bul(id));
    if(ids.length===1)si=bul(ids[0]);
  }
  return si?si.ad:eskiAd;
}
function pasifOgrencileriGrupla(){
  const gruplar={};
  S.ogrenciler.filter(o=>o.durum==='pasif'&&!o.asistan).forEach(og=>{
    const adlar=pasifOgrenciSinifAdlari(og);
    (adlar.length?adlar:[t('sinifsiz')]).forEach(ad=>{(gruplar[ad]=gruplar[ad]||[]).push(og);});
  });
  const turDe=ad=>ad===t('sinifsiz')?2:(S.siniflar.some(x=>x.ad===ad&&x.durum!=='pasif')?0:1);
  const sirali=Object.keys(gruplar).map(ad=>({ad,tur:turDe(ad),kapali:turDe(ad)===1,ogrenciler:gruplar[ad].sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'))}))
    .sort((a,b)=>(a.tur-b.tur)||a.ad.localeCompare(b.ad,'tr'));
  const tekil=new Map();sirali.forEach(g=>g.ogrenciler.forEach(o=>tekil.set(o.id,o)));
  return {gruplar:sirali,tekil:[...tekil.values()]};
}
function devamsizPasifSecimDegis(ogId,secili){
  if(secili)DEVAMSIZ_SECIM.add(ogId);else DEVAMSIZ_SECIM.delete(ogId);
  renderDevamsizPasif();
}
function devamsizPasifGrupSec(idx,secili){
  const g=pasifOgrencileriGrupla().gruplar[idx];if(!g)return;
  g.ogrenciler.forEach(o=>{if(secili)DEVAMSIZ_SECIM.add(o.id);else DEVAMSIZ_SECIM.delete(o.id);});
  renderDevamsizPasif();
}
function devamsizPasifTumunuSec(secili){
  const {tekil}=pasifOgrencileriGrupla();
  tekil.forEach(o=>{if(secili)DEVAMSIZ_SECIM.add(o.id);else DEVAMSIZ_SECIM.delete(o.id);});
  renderDevamsizPasif();
}
function renderDevamsizPasif(){
  const el=document.getElementById('pasif-rapor-content');if(!el)return;
  const {gruplar,tekil}=pasifOgrencileriGrupla();
  // Artık pasif olmayan öğrencileri seçimden temizle
  const idler=new Set(tekil.map(o=>o.id));
  DEVAMSIZ_SECIM.forEach(id=>{if(!idler.has(id))DEVAMSIZ_SECIM.delete(id);});
  if(!tekil.length){
    el.innerHTML='<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">'+t('pasif_ogrenci_yok')+'</div></div>';
    return;
  }
  const hepsiSecili=tekil.length>0&&tekil.every(o=>DEVAMSIZ_SECIM.has(o.id));
  const secilenSayi=DEVAMSIZ_SECIM.size;
  let html='<div style="position:sticky;top:0;z-index:5;background:var(--surface);padding:8px 2px 10px;display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--border);margin-bottom:8px;">'
    +'<label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;flex:1;min-width:0;"><input type="checkbox" '+(hepsiSecili?'checked':'')+' onchange="devamsizPasifTumunuSec(this.checked)" style="width:18px;height:18px;accent-color:var(--green);"/><span>'+t('tumunu_sec')+' <span style="color:var(--text3);">('+tekil.length+')</span></span></label>'
    +'<button class="btn btn-sm" '+(secilenSayi?'':'disabled ')+'onclick="waKuyrukBaslat()" style="background:var(--greenbg);color:var(--green);border:1px solid #34d39940;font-weight:600;'+(secilenSayi?'':'opacity:.45;')+'">📤 '+t('secililere_gonder')+' ('+secilenSayi+')</button>'
    +'</div>';
  html+=gruplar.map((g,idx)=>{
    const key='pasif_'+idx;
    const acik=DEVAMSIZ_ACIK.has(key);
    const grupSecili=g.ogrenciler.every(o=>DEVAMSIZ_SECIM.has(o.id));
    const sinifObj=S.siniflar.find(si=>si.ad===g.ad);
    const grupRenk=sinifObj?(RENK_BAR[S.siniflar.indexOf(sinifObj)%RENK_BAR.length]||'var(--border2)'):'var(--border2)';
    const ikili=new Set(gruplar.map(x=>x.tur)).size>1;
    const turAd=[L3('Açık sınıflar','Active classes','Активные группы'),L3('Kapalı ve eski sınıflar','Closed and former classes','Закрытые и прежние группы'),L3('Sınıfsız','No class','Без группы')];
    const baslikHtml=ikili&&g.tur<2&&(idx===0||gruplar[idx-1].tur!==g.tur)
      ?`<div class="pasif-bolum-baslik">${turAd[g.tur]} · ${gruplar.filter(x=>x.tur===g.tur).length}</div>`:'';
    return baslikHtml+`<div class="odeme-sinif-grup">
      <div class="odeme-sinif-baslik" onclick="toggleDevamsizGrup('${key}')" style="--grup-renk:${grupRenk};">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <input type="checkbox" ${grupSecili?'checked':''} onclick="event.stopPropagation()" onchange="devamsizPasifGrupSec(${idx},this.checked)" style="width:18px;height:18px;accent-color:var(--green);flex-shrink:0;"/>
          <div><div class="odeme-sinif-adi">${waHtmlEsc(g.ad)}</div><div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;"><span class="badge badge-gray" style="font-size:10px;">${g.ogrenciler.length} ${t('lbl_ogrenci_kucuk')}</span></div></div>
        </div>
        <span class="odeme-sinif-chevron${acik?' open':''}" id="devamsiz-chev-${key}">›</span>
      </div>
      <div class="odeme-sinif-body${acik?' open':''}" id="devamsiz-body-${key}">
        ${g.ogrenciler.map(og=>{
          const sec=DEVAMSIZ_SECIM.has(og.id);
          const sinifMetni=pasifOgrenciSinifAdlari(og).join(', ');
          return `<div style="display:flex;align-items:center;gap:10px;padding:10px 11px;margin-bottom:7px;border-radius:var(--radius-sm);background:${sec?'var(--greenbg)':'var(--surface2)'};border:1px solid ${sec?'#34d39950':'var(--border)'};">
            <input type="checkbox" ${sec?'checked':''} onchange="devamsizPasifSecimDegis('${og.id}',this.checked)" style="width:18px;height:18px;accent-color:var(--green);flex-shrink:0;"/>
            <div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc(og.ad+' '+(og.soyad||''))}</div>${telGecerliMi(og.tel)?'':'<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:2px;"><span style="font-size:11px;color:var(--amber);">'+t('tel_yok_kisa')+'</span></div>'}</div>
            ${waBtnPopup(og.tel,og.ad,sinifMetni,null,'kampanya')}
          </div>`;}).join('')}
      </div>
    </div>`;
  }).join('');
  const scrollEl=el;const st=scrollEl.scrollTop;
  el.innerHTML=html;scrollEl.scrollTop=st;
}

// Toplu gönderim: WhatsApp (wa.me) tek seferde tek sohbet açabilir ve mesajı kullanıcı kendisi gönderir;
// bu yüzden seçili öğrenciler sırayla açılır ("sıradaki" akışı).
let WA_KUYRUK={liste:[],i:0,acilan:0,atlanan:[]};
function waKuyrukBaslat(){
  const {tekil}=pasifOgrencileriGrupla();
  const secili=tekil.filter(o=>DEVAMSIZ_SECIM.has(o.id));
  if(!secili.length)return;
  const gecerli=secili.filter(o=>telGecerliMi(o.tel));
  const gecersiz=secili.filter(o=>!telGecerliMi(o.tel)).map(o=>(o.ad+' '+(o.soyad||'')).trim());
  WA_KUYRUK={liste:gecerli.map(o=>({id:o.id,ad:o.ad,tel:o.tel,sinif:pasifOgrenciSinifAdlari(o).join(', ')})),i:0,acilan:0,atlanan:gecersiz};
  document.getElementById('wa-kuyruk-metin').value=WA_SABLON.kampanya||WA_VARSAYILAN.kampanya;
  waKuyrukCiz();
  openModal('m-wa-kuyruk');
}
function waKuyrukMesaj(k){return waReplaceVars(document.getElementById('wa-kuyruk-metin').value,k.ad,k.sinif,'');}
function waKuyrukCiz(){
  const q=WA_KUYRUK,el=document.getElementById('wa-kuyruk-durum'),btn=document.getElementById('wa-kuyruk-ac'),atla=document.getElementById('wa-kuyruk-atla');
  const atlananNot=q.atlanan.length?'<div style="font-size:12px;color:var(--amber);margin-top:8px;">'+t('wa_kuyruk_numarasiz')+': '+q.atlanan.map(waHtmlEsc).join(', ')+'</div>':'';
  if(q.i>=q.liste.length){
    el.innerHTML='<div style="text-align:center;padding:14px 0;"><div style="font-size:32px;">✓</div><div style="font-size:15px;font-weight:600;margin-top:6px;">'+t('wa_kuyruk_bitti')+'</div><div style="font-size:13px;color:var(--text2);margin-top:4px;">'+q.acilan+' / '+q.liste.length+'</div></div>'+atlananNot;
    btn.style.display='none';atla.style.display='none';
    return;
  }
  const k=q.liste[q.i];
  btn.style.display='';atla.style.display='';
  el.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><div style="font-size:12px;color:var(--text3);">'+t('wa_kuyruk_siradaki')+' '+(q.i+1)+' / '+q.liste.length+'</div><div style="height:6px;flex:1;margin-left:10px;background:var(--surface2);border-radius:3px;overflow:hidden;"><div style="height:100%;width:'+Math.round(q.i/q.liste.length*100)+'%;background:var(--green);"></div></div></div>'
    +'<div style="font-size:16px;font-weight:600;">'+waHtmlEsc(k.ad)+'</div>'
    +'<div style="font-size:12px;color:var(--text3);margin:2px 0 8px;">'+waHtmlEsc(k.sinif)+'</div>'
    +'<div style="font-size:13px;line-height:1.5;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;white-space:pre-wrap;">'+waHtmlEsc(waKuyrukMesaj(k))+'</div>'+atlananNot;
}
function waKuyrukAc(){
  const q=WA_KUYRUK;if(q.i>=q.liste.length)return;
  const k=q.liste[q.i];
  window.open(waLink(k.tel,waKuyrukMesaj(k)),'_blank');
  q.acilan++;q.i++;waKuyrukCiz();
}
function waKuyrukAtla(){const q=WA_KUYRUK;if(q.i<q.liste.length){q.i++;waKuyrukCiz();}}

function openOgrenciGecmisi(ogId){
  const og=S.ogrenciler.find(o=>o.id===ogId);if(!og)return;
  document.getElementById('m-ogrenci-gecmisi-title').textContent='📜 '+og.ad+' '+(og.soyad||'')+' — '+t('gecmis');setTimeout(()=>{try{odemeSatirSigdir();}catch(e){}},0);
  const olaylar=S.ogrenciGecmisi.filter(g=>g.ogrenciId===ogId).sort((a,b)=>b.tarih.localeCompare(a.tarih)||(b.olusturma||0)-(a.olusturma||0));
  const el=document.getElementById('ogrenci-gecmisi-content');
  if(!olaylar.length){
    el.innerHTML='<div class="empty" style="padding:28px 0;"><div class="empty-text">'+t('gecmis_kaydi_yok')+'</div></div>';
    openModal('m-ogrenci-gecmisi');
    return;
  }
  const olayBilgi={
    ogrenci_eklendi:{ikon:'🆕',renk:'var(--green)',metin:t('olay_ogrenci_eklendi')},
    giris:{ikon:'➕',renk:'var(--green)',metin:t('olay_giris')},
    cikis:{ikon:'➖',renk:'var(--accent)',metin:t('olay_cikis')},
    dondur:{ikon:'🥶',renk:'var(--amber)',metin:t('olay_dondur')},
    coz:{ikon:'▶',renk:'var(--cyan)',metin:t('olay_coz')},
    aktif:{ikon:'✓',renk:'var(--green)',metin:t('olay_genel_aktif')},
    pasif:{ikon:'✕',renk:'var(--accent)',metin:t('olay_genel_pasif')},
    ad_degisti:{ikon:'✎',renk:'var(--cyan)',metin:t('olay_ad_degisti_og')},
    soyad_degisti:{ikon:'✎',renk:'var(--cyan)',metin:t('olay_soyad_degisti_og')},
    tel_degisti:{ikon:'📞',renk:'var(--cyan)',metin:t('olay_tel_degisti')},
    cinsiyet_degisti:{ikon:'✎',renk:'var(--purple)',metin:t('olay_cinsiyet_degisti')},
    odeme_eklendi:{ikon:'💳',renk:'var(--green)',metin:t('olay_odeme_eklendi')},
    odeme_duzenlendi:{ikon:'✎',renk:'var(--amber)',metin:t('olay_odeme_duzenlendi')},
    odeme_silindi:{ikon:'🗑',renk:'var(--accent)',metin:t('olay_odeme_silindi')},
    odeme_talep_red:{ikon:'⛔',renk:'var(--text2)',metin:t('olay_odeme_red')},
    odeme_iade:{ikon:'↩',renk:'var(--amber)',metin:t('olay_odeme_iade')},
    ozel_paket_silindi:{ikon:'🗑',renk:'var(--accent)',metin:t('olay_ozel_paket_silindi')},
    ozel_paket_esitlendi:{ikon:'⚖',renk:'var(--cyan)',metin:t('olay_ozel_paket_esitlendi')},
    ozel_odeme_eklendi:{ikon:'💳',renk:'var(--green)',metin:t('olay_ozel_odeme_eklendi')},
    ozel_odeme_duzenlendi:{ikon:'✎',renk:'var(--amber)',metin:t('olay_ozel_odeme_duzenlendi')},
    ozel_odeme_silindi:{ikon:'🗑',renk:'var(--accent)',metin:t('olay_ozel_odeme_silindi')},
    hak_degisti:{ikon:'±',renk:'var(--cyan)',metin:t('olay_hak_degisti')},
    ozel_ders_silindi:{ikon:'🗑',renk:'var(--accent)',metin:t('olay_ozel_ders_silindi')},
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
        <div style="font-size:14px;font-weight:500;color:${bilgi.renk};">${bilgi.metin}${g.sinifAdi?' · '+g.sinifAdi:''}</div>
        ${degisimVar?`<div style="font-size:12px;color:var(--text2);margin-top:2px;">${g.eskiDeger} → ${g.yeniDeger}</div>`:''}
        ${g.ozet?`<div style="font-size:12px;color:var(--text2);margin-top:2px;">${waHtmlEsc(g.ozet)}</div>`:''}
        ${Array.isArray(g.detay)?g.detay.map(d=>`<div style="font-size:12px;color:var(--text2);margin-top:2px;">${waHtmlEsc(d.ad)}: <s style="opacity:.75;">${waHtmlEsc(d.eski)}</s> → <b>${waHtmlEsc(d.yeni)}</b></div>`).join(''):''}
        ${g.talepEden?`<div style="font-size:11px;color:var(--text3);margin-top:2px;">${t('onay_isteyen')}: ${waHtmlEsc(g.talepEden)}${g.onaylayan?' · '+t('onay_onaylayan')+': '+waHtmlEsc(g.onaylayan):''}</div>`:''}
        <div style="font-size:11px;color:var(--text3);margin-top:1px;">${dObj.toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'})}${g.olusturma?' · '+new Date(g.olusturma).toLocaleTimeString(LC(),{hour:'2-digit',minute:'2-digit'}):''}${g.kullanici?' · 👤 '+g.kullanici:''}</div>
      </div>
    </div>`;
  }).join('')+'</div>';
  openModal('m-ogrenci-gecmisi');
}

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
    gun_degisti:{ikon:'📅',renk:'var(--cyan)',metin:t('olay_gun_degisti')},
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
        ${g.ozet?`<div style="font-size:12px;color:var(--text2);margin-top:2px;">${waHtmlEsc(g.ozet)}</div>`:''}
        ${g.talepEden?`<div style="font-size:11px;color:var(--text3);margin-top:2px;">${t('onay_isteyen')}: ${waHtmlEsc(g.talepEden)}${g.onaylayan?' · '+t('onay_onaylayan')+': '+waHtmlEsc(g.onaylayan):''}</div>`:''}
        <div style="font-size:11px;color:var(--text3);margin-top:1px;">${dObj.toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'})}${g.olusturma?' · '+new Date(g.olusturma).toLocaleTimeString(LC(),{hour:'2-digit',minute:'2-digit'}):''}${g.kullanici?' · 👤 '+g.kullanici:''}</div>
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
  // Ders = bunlardan tatil/iptal olmayanlar. Böylece fark sadece iptal/tatil kadar olur.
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
  return S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&sinifGunTarihte(si,tarihStr)===gunNo&&sinifAcikMi(si,tarihStr)&&!(si.iptalTarihleri||[]).includes(tarihStr))
    .sort((a,b)=>a.saat.localeCompare(b.saat));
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

  dersler.forEach((si,i)=>{
    const origIdx=S.siniflar.indexOf(si);
    const renk=RENK_BAR[origIdx%RENK_BAR.length];
    const aktifOgList=yoklamaOgrenciListesi(si,tarih);
    const gelenler=S.yoklamalar.filter(y=>y.sinifId===si.id&&y.tarih===tarih);
    const yoklamaYapildi=gelenler.length>0;
    const egitmen=S.egitmenler.find(e=>e.id===si.egitmenId);

    const durumRozet=(gecmis||tarih===bugun)?`<span class="badge ${yoklamaYapildi?'badge-green':'badge-gray'}">${yoklamaYapildi?`✓ ${gelenler.length} ${L3('katıldı','attended','пришли')}`:t('yoklama_henuz_alinmadi')}</span>`:'';
    html+=`<div class="yk-kart" style="--kc:${renk};" onclick="yoklamaAlBaslat('${si.id}','${tarih}')">
      <div class="yk-ust"><div class="yk-ad tek-satir-sigdir">${si.ad}</div><span class="chev-btn" style="--kart-renk:var(--k)">›</span></div>
      <div class="yk-orta"><span class="yk-saat">${si.saat}</span><span class="yk-say">${egitmen?egitmen.ad+' · ':''}${aktifOgList.length} ${t('lbl_ogrenci_kucuk')}</span>${durumRozet}</div>
      ${yoklamaYapildi?`<div class="yk-alt"><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaAlBaslat('${si.id}','${tarih}',true)">✎ ${t('duzenle')}</button></div>`:''}
    </div>`;
  });

  // Bugün veya gelecekse yoklama butonu
  if(!gecmis){
    html+=`<button class="btn btn-cyan" style="width:100%;margin-top:4px;" onclick="goTo('yoklama',null)">✓ Yoklama Sayfasına Git</button>`;
  }

  el.innerHTML=html;
}