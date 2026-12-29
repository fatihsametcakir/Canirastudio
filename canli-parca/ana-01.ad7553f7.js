
// ── Firestore REST API — harici CDN yok, iOS dahil her yerde çalışır ──
const FS_PROJECT='canirinastudio';
const FS_API=`https://firestore.googleapis.com/v1/projects/${FS_PROJECT}/databases/(default)/documents`;
const FS_KEY='AIzaSyCzk-_5P70Xd6wBgOVZwkfQO8zn6_Vk2gY';

// Saat: sunucu saati (telefonun/bilgisayarın saati değil), hep Türkiye saatiyle. SAAT_FARK = sunucu − cihaz (ms), saatEsitle doldurur
let SAAT_FARK=0;
function simdikiZaman(){const x=new Date(Date.now()+SAAT_FARK);return new Date(x.getTime()+(180+x.getTimezoneOffset())*60000);}

// ── YouTube Data API (Ders Videoları için) ──
const YT_API_KEY='AIzaSyBZYwTKXPhvaetOj8qMCuMbbrqbKyWt0BE';
const YT_CACHE_MS=10*60*1000; // 10 dakika cache, kota tasarrufu için
const VIDEO_CACHE={};

// ── Firebase Authentication (REST) — yönetici girişi ──
// Giriş yapılınca Firestore isteklerine "Authorization: Bearer <token>" eklenir. Kurallar kilitlenince
// kimliği olmayan hiçbir istek veriye ulaşamaz. (Kurallar henüz açıkken de uygulama sorunsuz çalışır.)
const AUTH={idToken:null,refresh:null,exp:0,email:null};
(function(){try{AUTH.refresh=localStorage.getItem('fb_refresh')||sessionStorage.getItem('fb_refresh')||null;}catch(e){}})();
function authSakla(refresh,kalici){
  AUTH.refresh=refresh;
  try{
    localStorage.removeItem('fb_refresh');sessionStorage.removeItem('fb_refresh');
    (kalici?localStorage:sessionStorage).setItem('fb_refresh',refresh);
  }catch(e){}
}
function authTemizle(){
  AUTH.idToken=null;AUTH.refresh=null;AUTH.exp=0;
  try{localStorage.removeItem('fb_refresh');sessionStorage.removeItem('fb_refresh');}catch(e){}
}
async function authGiris(email,sifre){
  const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+FS_KEY,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:sifre,returnSecureToken:true})});
  const d=await r.json();
  if(!r.ok||!d.idToken){
    const kod=(d.error&&d.error.message)||'HATA';
    const e=new Error(kod);e.kod=kod;throw e;
  }
  AUTH.idToken=d.idToken;AUTH.exp=Date.now()+(Number(d.expiresIn)||3600)*1000;AUTH.email=email;
  return d;
}
let _authYenileniyor=null;
async function authToken(){
  if(AUTH.idToken&&Date.now()<AUTH.exp-60000)return AUTH.idToken;
  if(!AUTH.refresh)return null;
  if(!_authYenileniyor){
    _authYenileniyor=fetch('https://securetoken.googleapis.com/v1/token?key='+FS_KEY,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(AUTH.refresh)})
      .then(r=>r.json()).then(d=>{
        if(d.id_token){AUTH.idToken=d.id_token;if(!AUTH.email&&typeof yetkiJwtEposta==='function')AUTH.email=yetkiJwtEposta(d.id_token)||null;AUTH.exp=Date.now()+(Number(d.expires_in)||3600)*1000;if(d.refresh_token&&d.refresh_token!==AUTH.refresh){const kalici=!!localStorage.getItem('fb_refresh');authSakla(d.refresh_token,kalici);}return AUTH.idToken;}
        // Token gerçekten geçersizse (hesap silindi/devre dışı, token iptal) oturum biter; diğer hatalar geçicidir (iPhone arka plandan dönerken ağ henüz hazır olmayabilir)
        const kod=(d.error&&d.error.message)||'';
        if(/INVALID_REFRESH_TOKEN|TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_GRANT_TYPE|MISSING_REFRESH_TOKEN/.test(kod))AUTH.gecersiz=true;
        return null;
      }).catch(()=>null).finally(()=>{_authYenileniyor=null;});
  }
  return _authYenileniyor;
}
// Kilitli veritabanı kimliksiz istekte 401/403 verir → eski (kimliksiz) oturumu kapatıp giriş ekranına dön
function authGerekli(){
  try{
    if(AUTH.refresh&&!AUTH.gecersiz)return; // kimlikli oturum: geçici ağ/token hatasında çıkış yapma
    if(sessionStorage.getItem('auth_yonlendirme')==='1')return;
    // Yalnızca eski (kimliksiz) bir yönetici oturumu açıkken yönlendir; giriş ekranındayken sayfayı yenileme
    if(sessionStorage.getItem('giris_yapildi')!=='1'&&localStorage.getItem('giris_kalici')!=='1')return;
    if(AUTH.gecersiz)authTemizle(); // token gerçekten geçersiz: kayıtlı oturumu da sil
    sessionStorage.setItem('auth_yonlendirme','1');
    sessionStorage.removeItem('giris_yapildi');localStorage.removeItem('giris_kalici');
    location.reload();
  }catch(e){}
}
async function fsFetch(url,opts){
  opts=opts||{};
  let tok=await authToken();
  if(!tok&&AUTH.refresh&&!AUTH.gecersiz){await new Promise(z=>setTimeout(z,700));tok=await authToken();} // iPhone arka plandan dönünce ağ geç gelebilir: bir kez daha dene
  if(tok)opts={...opts,headers:{...(opts.headers||{}),Authorization:'Bearer '+tok}};
  const r=await fetch(url,opts);
  if((r.status===401||r.status===403)&&!tok)authGerekli();
  return r;
}

// Sunucu saatini alır (Firestore readTime). Ulaşılamazsa son bilinen fark kalır. SAAT_ESIT: null denenmedi, false sürüyor, true bitti
let SAAT_ESIT=null,_SAAT_SON=0,_SAAT_IS=null;
function saatEsitle(){
  if(_SAAT_IS)return _SAAT_IS;
  if(!SAAT_ESIT)SAAT_ESIT=false;
  return _SAAT_IS=(async()=>{
    try{
      const a=Date.now(),r=await fsFetch(`${FS_API}:runQuery?key=${FS_KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{from:[{collectionId:'ayarlar'}],select:{fields:[{fieldPath:'__name__'}]},limit:1}})});
      const b=Date.now(),d=await r.json(),z=Date.parse(((Array.isArray(d)?d:[]).find(x=>x&&x.readTime)||{}).readTime);
      if(z&&b-a<20000){const f=z-(a+b)/2;SAAT_FARK=Math.abs(f)<5000?0:Math.round(f);_SAAT_SON=b;}
    }catch(e){}
    SAAT_ESIT=true;_SAAT_IS=null;dersSaatiKontrol();
  })();
}
// Ders saati gelince (ya da saat düzelince) sayılar kendiliğinden yenilenir; durum aynıysa ekrana dokunulmaz
let _DERS_IMZA=null;
function dersSaatiKontrol(){
  const im=bugunTarih()+'|'+S.siniflar.filter(si=>dersSiniri(si)>bugunTarih()).map(si=>si.id).join();
  if(_DERS_IMZA!==null&&_DERS_IMZA!==im)renderAllSonra();
  _DERS_IMZA=im;
}
setInterval(()=>{if(document.hidden||SAAT_ESIT===null)return;const n=Date.now();if(n-_SAAT_SON>600000||n<_SAAT_SON)saatEsitle();dersSaatiKontrol();},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&SAAT_ESIT!==null)saatEsitle();});

// Firestore değer dönüştürücüleri
function toFS(val){
  if(val===null||val===undefined)return{nullValue:null};
  if(typeof val==='boolean')return{booleanValue:val};
  if(typeof val==='number')return Number.isInteger(val)?{integerValue:String(val)}:{doubleValue:val};
  if(typeof val==='string')return{stringValue:val};
  if(Array.isArray(val))return{arrayValue:{values:val.map(toFS)}};
  if(typeof val==='object'){
    const fields={};
    for(const k in val)fields[k]=toFS(val[k]);
    return{mapValue:{fields}};
  }
  return{stringValue:String(val)};
}
function fromFS(val){
  if(!val)return null;
  if('nullValue' in val)return null;
  if('booleanValue' in val)return val.booleanValue;
  if('integerValue' in val)return Number(val.integerValue);
  if('doubleValue' in val)return val.doubleValue;
  if('stringValue' in val)return val.stringValue;
  if('arrayValue' in val)return(val.arrayValue.values||[]).map(fromFS);
  if('mapValue' in val){
    const o={};
    // Veritabanı alan sırasını her okumada değiştirebilir; sabit sıra olmazsa aynı veri 'değişti' sanılır (teknik adı: canonicalization)
    for(const k of Object.keys(val.mapValue.fields||{}).sort())o[k]=fromFS(val.mapValue.fields[k]);
    return o;
  }
  return null;
}
// ── Güvenlik: veritabanından gelen metinlerdeki HTML/JS enjeksiyonunu etkisizleştirir ──
// Uygulama birçok yerde veriyi innerHTML ile basıyor. Biri (ör. öğrenci notu) <script>, onerror=,
// tırnak kaçışı gibi bir şey yazarsa çalışmasın diye tehlikeli karakterler görsel olarak aynı
// görünen güvenli karşılıklarına çevrilir. Normal adlar/notlar etkilenmez.
// Şifre alanları ve ayarlar belgeleri HARİÇ (şifre karşılaştırması bozulmasın).
const _GUVENLI_ATLA_KOLEKSIYON=['ayarlar','ogrenci_hesaplar'];
const _GUVENLI_ATLA_ALAN=['sifre','deger'];
function guvenliMetin(s){
  return s.replace(/[<>"`\\']/g,c=>({'<':'\uFF1C','>':'\uFF1E','"':'\uFF02','`':'\uFF40','\\':'\uFF3C',"'":'\u2019'}[c]))
          .replace(/&(?=#|[A-Za-z]+;)/g,'\uFF06');
}
function guvenliDeger(v,k){
  if(typeof v==='string')return _GUVENLI_ATLA_ALAN.includes(k)?v:guvenliMetin(v);
  if(Array.isArray(v))return v.map(x=>guvenliDeger(x,k));
  if(v&&typeof v==='object'){const o={};for(const kk in v)o[kk]=guvenliDeger(v[kk],kk);return o;}
  return v;
}
function docToObj(doc){
  const yol=doc.name.split('/');
  const kol=yol[yol.length-2];
  const atla=_GUVENLI_ATLA_KOLEKSIYON.includes(kol);
  const id=yol[yol.length-1];
  const o={id:atla?id:id.replace(/[<>"'`\\]/g,'_')};
  for(const k of Object.keys(doc.fields||{}).sort()){const v=fromFS(doc.fields[k]);o[k]=atla?v:guvenliDeger(v,k);}
  if(kol==='ogrenciler'&&doc.createTime){const _t=Date.parse(doc.createTime);if(_t)o._ct=_t;} if(kol==='ogrenciler'&&o.kayitTarihi){const _k=Date.parse(o.kayitTarihi);if(_k)o._ct=_k;} // Son/İlk Eklenen sıralaması için Firestore oluşturma zamanı (veritabanına geri yazılmaz)
  return o;
}
function objToFields(obj){
  const f={};
  for(const k in obj)if(k!=='id'&&k!=='_ct')f[k]=toFS(obj[k]);
  return f;
}

// Polling tabanlı realtime (Firestore REST stream desteği yoktur, 3sn polling yeterli)
const _listeners={};
function _poll(col){
  // Tüm dokümanları say sayfalı çek (Firestore REST max 300/sayfa)
  const taban=`${FS_API}/${col}?pageSize=300&key=${FS_KEY}`;
  function fetchAll(url,acc){
    return fsFetch(url).then(r=>r.json()).then(data=>{
      if(data.error)throw new Error(data.error.message||'Firestore hatası');
      const docs=(data.documents||[]).map(docToObj);
      const all=[...acc,...docs];
      // sonraki sayfa adresi her zaman tabandan kurulur (önceki sayfanın pageToken'ı adrese birikmesin)
      if(data.nextPageToken)return fetchAll(taban+'&pageToken='+encodeURIComponent(data.nextPageToken),all);
      return all;
    });
  }
  fetchAll(taban,[])
    .then(docs=>{if(_listeners[col])_listeners[col](docs);})
    .catch(()=>{});
}
const _intervals={};
let _paused=false;
// Sekme arka plana geçince polling'i durdur, öne gelince devam ettir
document.addEventListener('visibilitychange',()=>{
  _paused=document.hidden;
  if(!_paused)Object.keys(_listeners).forEach(col=>_poll(col));
});
function _startPoll(col,cb){
  _listeners[col]=cb;
  _poll(col);
  _intervals[col]=setInterval(()=>{if(!_paused)_poll(col);},30000); // 4sn → 30sn
}

// db compat wrapper
window.db={
  collection:(col)=>({
    onSnapshot:(cb,errCb)=>{
      _startPoll(col,docs=>{cb({docs:docs.map(d=>({id:d.id,data:()=>({...d}),exists:true})),empty:docs.length===0});});
      return ()=>{clearInterval(_intervals[col]);delete _listeners[col];};
    },
    add:(data)=>yazmaReddi(col,'add',data)||fsFetch(`${FS_API}/${col}?key=${FS_KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:objToFields(data)})}).then(r=>r.json()).then(d=>{if(d.error)throw new Error(d.error.message||'Firestore hatası');return{id:d.name.split('/').pop()};}),
    get:async()=>{ // tüm sayfalar okunur (Firestore REST tek seferde en fazla 300 belge döndürür)
      const taban=`${FS_API}/${col}?pageSize=300&key=${FS_KEY}`;let url=taban,belgeler=[];
      for(let sayfa=0;sayfa<1000;sayfa++){
        const data=await fsFetch(url).then(r=>r.json());
        belgeler=belgeler.concat(data.documents||[]);
        if(data.error||!data.nextPageToken)break;
        url=taban+'&pageToken='+encodeURIComponent(data.nextPageToken);
      }
      return {docs:belgeler.map(d=>({id:d.name.split('/').pop(),data:()=>docToObj(d),ref:{_col:col,_id:d.name.split('/').pop()}})),empty:!belgeler.length};
    },
    doc:(id)=>({
      update:(data)=>{
        { const red=yazmaReddi(col,'update',data);if(red)return red; }
        const mask=Object.keys(data).filter(k=>k!=='id').map(k=>`updateMask.fieldPaths=${k}`).join('&');
        return fsFetch(`${FS_API}/${col}/${id}?${mask}&key=${FS_KEY}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:objToFields(data)})}).then(r=>r.json()).then(d=>{if(d.error)throw new Error(d.error.message||'Firestore hatası');return d;});
      },
      set:(data)=>yazmaReddi(col,'set',data)||fsFetch(`${FS_API}/${col}/${id}?key=${FS_KEY}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:objToFields(data)})}).then(r=>r.json()).then(d=>{if(d.error)throw new Error(d.error.message||'Firestore hatası');return d;}),
      delete:()=>yazmaReddi(col,'delete')||fsFetch(`${FS_API}/${col}/${id}?key=${FS_KEY}`,{method:'DELETE'}),
      get:()=>fsFetch(`${FS_API}/${col}/${id}?key=${FS_KEY}`).then(r=>{
        if(r.ok)return r.json().then(d=>({exists:true,data:()=>docToObj(d),id}));
        if(r.status===404)return {exists:false,data:()=>({}),id};
        throw new Error('Firestore okuma hatası ('+r.status+')'); // yetki/ağ hatası "belge yok" sayılmaz
      }),
      _col:col,_id:id,
    }),
  }),
  // Hepsi birden ya da hiçbiri. ops=[{col,id,update}|{col,add}]; yeni belgenin numarası burada üretilir, tekrar denemede ikinci kayıt açılmaz
  atomik:async(ops)=>{
    const kok='projects/'+FS_PROJECT+'/databases/(default)/documents/',H='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for(const o of ops){const red=yazmaReddi(o.col,o.sil?'delete':o.add?'add':'update',o.add||o.update);if(red)await red;}
    const ids=ops.map(o=>o.add&&!o.id?Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>H[b%62]).join(''):o.id);
    await fsTopluCommit(ops.map((o,i)=>o.sil?{delete:kok+o.col+'/'+o.id,currentDocument:{exists:true}}:o.add?{update:{name:kok+o.col+'/'+ids[i],fields:objToFields(o.add)},...(o.id?{currentDocument:{exists:false}}:{})}
      :{update:{name:kok+o.col+'/'+o.id,fields:objToFields(o.update)},updateMask:{fieldPaths:Object.keys(o.update)},currentDocument:{exists:true}}));
    return ids;
  },
  batch:()=>{
    const ops=[];
    return{
      update:(ref,data)=>ops.push({type:'update',col:ref._col,id:ref._id,data}),
      delete:(ref)=>ops.push({type:'delete',col:ref._col,id:ref._id}),
      set:(ref,data)=>ops.push({type:'set',col:ref._col,id:ref._id,data}),
      commit:async()=>{for(const op of ops){if(op.type==='delete')await db.collection(op.col).doc(op.id).delete();else if(op.type==='update')await db.collection(op.col).doc(op.id).update(op.data);else await db.collection(op.col).doc(op.id).set(op.data);}},
    };
  }
};
window._firebaseReady=true;

// State
let S={ogrenciler:[],siniflar:[],odemeler:[],ozelOgrenciler:[],ozelPaketler:[],yoklamalar:[],egitmenler:[],tatiller:[],videoSiniflar:[],ozelSeanslar:[],ogrenciGecmisi:[],sinifGecmisi:[]};

/* ── ŞUBE KATMANI ── ayarlar/subeler belgesinde 2+ şube varsa devreye girer; yoksa uygulama eskisi gibi çalışır.
   subeId'si olmayan eski kayıtlar listedeki İLK şubeye (Kadıköy) aittir. Öğrenci ve eğitmen kartları ortak havuzdadır. */
const SUBE_KOLEKSIYON=['siniflar','odemeler','ozelPaketler','ozelSeanslar','yoklamalar','videoSiniflar'];
class OnayGecersiz extends Error{}
const ONAY_ISLEM={}; // onaylanınca çalışacak işlemler (ayrıntı: ÖDEME ONAY SİSTEMİ bölümü)
let SUBE={liste:[],aktif:null}; const S_RAW={}; const S_IMZA={}; /* son gelen verinin imzası: bellekteki nesneler yerinde değişse de aynı veri ekranı yeniden çizmez (pırpır) */
function subeAktifMi(){return SUBE.liste.length>=2&&!!SUBE.aktif;}
function subeVarsayilanId(){return SUBE.liste[0]?SUBE.liste[0].id:null;}
function subeKayitUygun(r){return (r.subeId||subeVarsayilanId())===SUBE.aktif;}
function subeSuz(key,arr){
  if(!subeAktifMi()||!Array.isArray(arr))return arr;
  if(SUBE_KOLEKSIYON.includes(key))return arr.filter(subeKayitUygun);
  if(key==='ogrenciler'){
    const kayitli=new Set();(S_RAW.siniflar||[]).filter(subeKayitUygun).forEach(si=>(si.kayitlar||[]).forEach(k=>kayitli.add(k.ogrenciId)));
    const ilk=SUBE.aktif===subeVarsayilanId();
    return arr.filter(o=>Array.isArray(o.subeIds)?o.subeIds.includes(SUBE.aktif)||kayitli.has(o.id):(kayitli.has(o.id)||ilk));
  }
  return arr;
}
function subeYenidenUygula(){[...SUBE_KOLEKSIYON,'ogrenciler'].forEach(k=>{if(S_RAW[k])S[k]=subeSuz(k,S_RAW[k]);});}
function subeEtiketle(col,data,yeni){
  if(!subeAktifMi()||!data||typeof data!=='object')return data;
  if(SUBE_KOLEKSIYON.includes(col)&&data.subeId===undefined)return {...data,subeId:SUBE.aktif};
  if(yeni&&col==='ogrenciler'&&data.subeIds===undefined)return {...data,subeIds:[SUBE.aktif]};
  return data;
}
(function(){const c0=db.collection;db.collection=function(col){const o=c0(col),a=o.add,d=o.doc;
  o.add=x=>a(subeEtiketle(col,x,true));
  o.doc=id=>{const r=d(id),st=r.set;r.set=x=>st(subeEtiketle(col,x,false));return r;};return o;};})();
function subeSecimCiz(){
  const sel=document.getElementById('sube-sel');if(!sel)return;
  const goster=SUBE.liste.length>=2;const _bl=document.getElementById('drawer-sube-blok');if(_bl)_bl.style.display=goster?'':'none';if(!goster)return;
  const akt=SUBE.liste.filter(b=>!b.pasif);
  if(akt.length&&!akt.some(b=>b.id===SUBE.aktif)){SUBE.aktif=akt[0].id;try{localStorage.setItem('subeAktif',SUBE.aktif);}catch(e){}if(!SUBE.__pasifGecis){SUBE.__pasifGecis=1;try{subeYenidenUygula();}catch(e){}SUBE.__pasifGecis=0;}}
  sel.innerHTML=akt.map(b=>'<option value="'+b.id+'">'+String(b.ad).replace(/</g,'&lt;')+'</option>').join('');
  sel.value=SUBE.aktif;
}
function subeDegistir(id){
  if(!SUBE.liste.some(b=>b.id===id&&!b.pasif))return;
  SUBE.aktif=id;try{localStorage.setItem('subeAktif',id);}catch(e){}const se=document.getElementById('sube-sel');if(se)se.value=id;
  subeYenidenUygula();try{renderAll();}catch(e){}giderSubeYenile();
  try{if(PAGE==='yoklama'){if(document.getElementById('yk-devamsiz').style.display!=='none'){DEVAMSIZ_SECIM=new Set();DEVAMSIZ_ACIK=new Set();devamsizTabSec(DEVAMSIZ_TAB);}else if(document.getElementById('yk-gunluk').style.display!=='none')yoklamaLogAc();}}catch(e){}
}
// Şube/stüdyo listelerinde ekleme-silme-yeniden adlandırma farkı (id'ye göre)
function listeFarklari(eski,yeni,etiket){
  const r=[],e=new Map((eski||[]).map(x=>[String(x.id),x.ad])),y=new Map((yeni||[]).map(x=>[String(x.id),x.ad]));
  for(const [id,ad] of y){if(!e.has(id))r.push({ad:etiket,eski:'—',yeni:ad+' (yeni)'});else if(e.get(id)!==ad)r.push({ad:etiket,eski:e.get(id),yeni:ad});}
  for(const [id,ad] of e){if(!y.has(id))r.push({ad:etiket,eski:ad,yeni:'— (silindi)'});}
  return r;
}
ONAY_ISLEM.sube_ayar=async(a,ek)=>{
  await db.collection('ayarlar').doc('subeler').set({liste:a.liste});
  SUBE.liste=a.liste;if(!a.liste.some(b=>b.id===SUBE.aktif))SUBE.aktif=a.liste[0].id;
  try{localStorage.setItem('subeAktif',SUBE.aktif);}catch(e){}
  subeSecimCiz();subeYenidenUygula();giderSubeYenile();
};
ONAY_ISLEM.studyo_ayar=async(a,ek)=>{
  const d=await db.collection('ayarlar').doc('subeler').get();
  const liste=d.exists&&Array.isArray(d.data().liste)?d.data().liste:[{id:'ana',ad:'Kadıköy'}];
  const b=liste.find(x=>x.id===a.subeId)||liste[0];if(!b)throw new OnayGecersiz();
  b.studyolar=a.studyolar;
  await db.collection('ayarlar').doc('subeler').set({liste});
  SUBE.liste=liste;subeSecimCiz();
};
ONAY_ISLEM.ozel_studyo_ayar=async(a,ek)=>{
  await db.collection('ayarlar').doc('ozelStudyolar').set({liste:a.liste});
  OZEL_STUDYO=a.liste;
};
async function subeYukle(){
  try{
    const d=await db.collection('ayarlar').doc('subeler').get();
    const l=d.exists&&Array.isArray(d.data().liste)?d.data().liste.filter(b=>b&&b.id&&b.ad):[];
    SUBE.liste=l;
    let a=null;try{a=localStorage.getItem('subeAktif');}catch(e){}
    SUBE.aktif=l.some(b=>b.id===a)?a:(l[0]?l[0].id:null);
    subeSecimCiz();subeYenidenUygula();try{renderAll();}catch(e){}if(giderDocId()!=='giderAyarlari')giderSubeYenile();
    ozelStudyoYukle();
  }catch(e){console.warn('Şubeler yüklenemedi',e);}
}
/* ── STÜDYOLAR ── her şubenin kendi stüdyo listesi (ayarlar/subeler içinde). Kayıt yoksa eski düzen: Stüdyo 1-2-3. */
const STUDYO_VARSAYILAN=[{id:1,ad:'Stüdyo 1'},{id:2,ad:'Stüdyo 2'},{id:3,ad:'Stüdyo 3'}];
function studyoSube(){return SUBE.liste.find(b=>b.id===SUBE.aktif)||SUBE.liste[0]||null;}
/* Özel ders stüdyoları: şubeden bağımsız, ortak liste (ayarlar/ozelStudyolar). Kayıt yoksa eski Stüdyo 1-2-3 (eski seans kayıtları bozulmasın). */
let OZEL_STUDYO=null;
function studyoListe(){return (OZEL_STUDYO&&OZEL_STUDYO.length)?OZEL_STUDYO:STUDYO_VARSAYILAN;}
async function ozelStudyoYukle(){
  try{
    const d=await db.collection('ayarlar').doc('ozelStudyolar').get();
    OZEL_STUDYO=d.exists&&Array.isArray(d.data().liste)?d.data().liste.filter(x=>x&&x.ad):null;
    try{renderAll();}catch(e){}
  }catch(e){console.warn('Özel ders stüdyoları yüklenemedi',e);}
}
// Ad satırı: salt okunur çubuk + ✎ (düzenle) + ✕ (sil). ✎'ye basınca çubuk düzenlenebilir olur, odak kaybolunca tekrar kilitlenir.
function adSatirHtml(ad,dizi,i,silFn,ph){
  const e=String(ad).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  return '<div style="display:flex;gap:8px;margin-bottom:8px;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="'+e+'" placeholder="'+ph+'" oninput="'+dizi+'['+i+'].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="'+silFn+'('+i+')" aria-label="Sil">✕</button></div>';
}
function adSatirDuzenle(btn){
  const inp=btn.parentNode.querySelector('input');if(!inp)return;
  inp.readOnly=false;inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length);}catch(e){}
  inp.addEventListener('blur',()=>{inp.readOnly=true;},{once:true});
}
function adSatirSonuDuzenle(kapId){const b=document.querySelectorAll('#'+kapId+' > div > button[aria-label="Düzenle"]');if(b.length)adSatirDuzenle(b[b.length-1]);}
let OZ_STD_TASLAK=[];
function ozStdYukleTaslak(){OZ_STD_TASLAK=studyoListe().map(x=>({id:x.id,ad:x.ad}));}
function ozStdCiz(){
  const el=document.getElementById('oz-std-liste');if(!el)return;
  el.innerHTML=OZ_STD_TASLAK.map((x,i)=>adSatirHtml(x.ad,'OZ_STD_TASLAK',i,'ozStdSil','Stüdyo adı')).join('');
}
function ozStdEkle(){
  const yeni=OZ_STD_TASLAK.reduce((m,x)=>Math.max(m,Number(x.id)||0),0)+1;
  OZ_STD_TASLAK.push({id:yeni,ad:'Stüdyo '+yeni});ozStdCiz();adSatirSonuDuzenle('oz-std-liste');
}
function ozStdSil(i){
  const x=OZ_STD_TASLAK[i];if(!x)return;
  if(OZ_STD_TASLAK.length<=1){showToast('En az bir özel ders stüdyosu olmalı.','error');return;}
  const hamS=(typeof S_RAW!=='undefined'&&S_RAW.ozelSeanslar)?S_RAW.ozelSeanslar:S.ozelSeanslar;
  const kullanan=hamS.filter(se=>String(se.studyo||1)===String(x.id)).length;
  if(kullanan){showToast('Bu stüdyoda '+kullanan+' özel ders kaydı var, silinemez. Ad değiştirebilirsin.','error');return;}
  OZ_STD_TASLAK.splice(i,1);ozStdCiz();
}
async function ozStdKaydet(){
  const liste=OZ_STD_TASLAK.map(x=>({id:Number(x.id),ad:(x.ad||'').trim()})).filter(x=>x.ad);
  if(!liste.length){showToast('En az bir stüdyo adı gerekli.','error');return;}
  if(new Set(liste.map(x=>x.ad.toLocaleLowerCase('tr-TR'))).size!==liste.length){showToast('Aynı isimde iki stüdyo olamaz.','error');return;}
  const farklar=listeFarklari(studyoListe(),liste,'Özel ders stüdyosu');
  if(!farklar.length){showToast(t('onay_degisiklik_yok'),'error');return;}
  confirm_(onayBaslik('ozel_studyo_ayar'),onayAciklama('ozel_studyo_ayar'),()=>onayIste('ozel_studyo_ayar','ozel',t('onay_i_ozel_studyo_ayar'),[],farklar,{liste}));
}
function studyoAd(id){if(subeStudyoMu(id)){const y=subeStudyoBul(id);return y?y.ad:'Stüdyo '+String(id).slice(1);}const x=studyoListe().find(y=>String(y.id)===String(id));return x?x.ad:'Stüdyo '+id;}
const STUDYO_RENKLER=['#34d399','#facc15','#22d3ee','#f87171','#a3e635','#2dd4bf','#e879f9','#fde68a']; // takvimdeki cinsiyet/asistan/eğitmen renkleriyle (pembe, mavi, turuncu, mor) karışmasın
function studyoRenk(id){let i;if(subeStudyoMu(id)){i=studyoListe().length+subeStudyolari().findIndex(y=>String(y.id)===String(id).slice(1));}else i=studyoListe().findIndex(y=>String(y.id)===String(id));return STUDYO_RENKLER[(i<0?0:i)%STUDYO_RENKLER.length];}
function studyoKisa(id){const ad=studyoAd(id);const m=/^Stüdyo\s*(\d+)$/i.exec(ad);if(subeStudyoMu(id))return m?'B'+m[1]:ad.replace(/\s+/g,'').slice(0,3);return m?'S'+m[1]:ad.replace(/\s+/g,'').slice(0,3);}
/* Şube stüdyoları (Yönetim → Stüdyolar): seansa 'b<id>' olarak yazılır, özel ders stüdyosu sayı kalır */
function subeStudyolari(){const b=studyoSube();return (b&&Array.isArray(b.studyolar)&&b.studyolar.length)?b.studyolar:[{id:1,ad:'Stüdyo 1'}];}
function subeStudyolariAktif(){return subeStudyolari().filter(x=>!x.pasif);}
function subeStudyoMu(id){return /^b\d+$/.test(String(id));}
function subeStudyoBul(id){const n=String(id).slice(1);return subeStudyolari().find(y=>String(y.id)===n)||null;}
function studyoTumListe(){return studyoListe().concat(subeStudyolari().map(x=>({id:'b'+x.id,ad:x.ad})));}
function studyoSecenekleri(ilkHepsi){
  const esc=s=>String(s).replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const b=studyoSube();
  return (ilkHepsi||'')
    +'<optgroup label="'+esc(L3('Özel Ders Stüdyoları','Private Lesson Studios','Студии частных уроков'))+'">'+studyoListe().map(x=>'<option value="'+x.id+'">'+esc(x.ad)+'</option>').join('')+'</optgroup>'
    +'<optgroup label="'+esc((b&&b.ad?b.ad+' ':'')+L3('Stüdyoları','Studios','Студии'))+'">'+subeStudyolariAktif().map(x=>'<option value="b'+x.id+'">'+esc(x.ad)+'</option>').join('')+'</optgroup>';
}
function dpStudyoDeger(){const v=document.getElementById('dp-studyo').value;return subeStudyoMu(v)?v:parseInt(v);}
let STD_TASLAK=[],STD_SUBE=null;
function studyoSayfaAc(){
  if(typeof YETKI_SAHIP_MI!=='undefined'&&!YETKI_SAHIP_MI){showToast('Stüdyoları yalnızca işletme sahibi yönetebilir.','error');return;}
  STD_SUBE=(studyoSube()||{}).id||'ana';studyoTaslakYukle();
  ozStdYukleTaslak();
  openRaporSayfa('studyolar','studyo_yonetimi',studyoSayfaCiz);
}
function studyoSubeSec(id){STD_SUBE=id;studyoTaslakYukle();studyoSayfaCiz();}
function studyoTaslakYukle(){
  const b=SUBE.liste.find(x=>x.id===STD_SUBE);
  STD_TASLAK=((b&&Array.isArray(b.studyolar)&&b.studyolar.length)?b.studyolar:[{id:1,ad:'Stüdyo 1'}]).map(x=>({id:x.id,ad:x.ad,...(x.pasif?{pasif:true}:{})}));
}
function studyoSayfaCiz(){
  ozStdCiz();
  const sel=document.getElementById('std-sube-sel');
  const cok=SUBE.liste.length>=2;
  sel.style.display=cok?'':'none';
  if(cok){sel.innerHTML=SUBE.liste.map(b=>'<option value="'+b.id+'">'+String(b.ad).replace(/</g,'&lt;')+'</option>').join('');sel.value=STD_SUBE;}
  document.getElementById('std-liste').innerHTML=STD_TASLAK.map((x,i)=>adSatirHtml(x.ad,'STD_TASLAK',i,'studyoSil','Stüdyo adı')).join('');
}
function studyoEkleSatir(){
  const yeni=STD_TASLAK.reduce((m,x)=>Math.max(m,Number(x.id)||0),0)+1;
  STD_TASLAK.push({id:yeni,ad:'Stüdyo '+yeni});studyoSayfaCiz();adSatirSonuDuzenle('std-liste');
}
function studyoSil(i){
  const x=STD_TASLAK[i];if(!x)return;
  if(STD_TASLAK.length<=1){showToast('En az bir stüdyo olmalı.','error');return;}
  const hamS=(typeof S_RAW!=='undefined'&&S_RAW.ozelSeanslar)?S_RAW.ozelSeanslar:S.ozelSeanslar;
  const kullanan=hamS.filter(se=>String(se.studyo)==='b'+x.id&&(!se.subeId||se.subeId===STD_SUBE||(!STD_SUBE||STD_SUBE===subeVarsayilanId())&&!se.subeId)).length;
  if(kullanan){showToast(L3('Bu stüdyoda '+kullanan+' özel ders kaydı var, silinemez. Ad değiştirebilirsin.','This studio has '+kullanan+' private lesson records and cannot be deleted. You can rename it.','В этой студии '+kullanan+' записей частных уроков, удалить нельзя. Можно переименовать.'),'error');return;}
  STD_TASLAK.splice(i,1);studyoSayfaCiz();
}
async function studyoKaydet(){
  const liste=STD_TASLAK.map(x=>({id:Number(x.id),ad:(x.ad||'').trim(),...(x.pasif?{pasif:true}:{})})).filter(x=>x.ad);
  if(!liste.length){showToast('En az bir stüdyo adı gerekli.','error');return;}
  if(new Set(liste.map(x=>x.ad.toLocaleLowerCase('tr-TR'))).size!==liste.length){showToast('Aynı isimde iki stüdyo olamaz.','error');return;}
  let yeni=SUBE.liste.length?SUBE.liste.map(b=>({...b})):[{id:'ana',ad:'Kadıköy'}];
  const b=yeni.find(x=>x.id===STD_SUBE)||yeni[0];
  const eskiB=SUBE.liste.find(x=>x.id===b.id);
  const farklar=listeFarklari((eskiB&&eskiB.studyolar)||STUDYO_VARSAYILAN,liste,'Stüdyo');
  ((eskiB&&eskiB.studyolar)||[]).forEach(e=>{const y=liste.find(z=>String(z.id)===String(e.id));if(y&&!!e.pasif!==!!y.pasif)farklar.push({ad:'Stüdyo',eski:e.ad+(e.pasif?' ('+L3('pasif','inactive','неактивна')+')':''),yeni:y.ad+' ('+(y.pasif?L3('pasife alındı','deactivated','отключена'):L3('aktif edildi','activated','включена'))+')'});});
  if(!liste.some(x=>!x.pasif)){showToast(L3('En az bir aktif stüdyo olmalı.','At least one studio must stay active.','Должна остаться хотя бы одна активная студия.'),'error');return;}
  if(!farklar.length){showToast(t('onay_degisiklik_yok'),'error');return;}
  confirm_(onayBaslik('studyo_ayar'),onayAciklama('studyo_ayar'),async()=>{if(await onayIste('studyo_ayar',b.id,b.ad,[],farklar,{subeId:b.id,studyolar:liste})&&PAGE==='studyolar')goBack();});
}
let SUBE_TASLAK=[];
function subeSayfaAc(){
  if(typeof YETKI_SAHIP_MI!=='undefined'&&!YETKI_SAHIP_MI){showToast('Şubeleri yalnızca işletme sahibi yönetebilir.','error');return;}
  SUBE_TASLAK=SUBE.liste.length?SUBE.liste.map(b=>({...b})):[{id:'ana',ad:'Kadıköy'}];
  openRaporSayfa('subeler','sube_yonetimi',subeModalCiz);
}
function subeKayitliMi(b){return SUBE.liste.some(x=>x.id===b.id);}
function subeModalCiz(){
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  document.getElementById('sube-liste').innerHTML=SUBE_TASLAK.map((b,i)=>{
    const kayitli=subeKayitliMi(b);
    const sag=kayitli
      ?'<button type="button" class="btn btn-ghost sube-pasif-btn'+(b.pasif?' sp-act':'')+'" onclick="subePasifDegistir('+i+')">'+(b.pasif?L3('Aktif Et','Activate','Включить'):L3('Pasife Al','Deactivate','Отключить'))+'</button>'
      :'<button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="subeSil('+i+')" aria-label="Sil">✕</button>';
    return '<div class="sube-satir'+(b.pasif?' sube-pasif':'')+'" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="'+esc(b.ad)+'" placeholder="Şube adı" oninput="SUBE_TASLAK['+i+'].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button>'+sag+'</div>';
  }).join('');
}
function subePasifDegistir(i){
  const b=SUBE_TASLAK[i];if(!b)return;
  if(!b.pasif&&SUBE_TASLAK.filter(x=>!x.pasif).length<=1){showToast(L3('En az bir aktif şube olmalı.','At least one branch must stay active.','Должен остаться хотя бы один активный филиал.'),'error');return;}
  if(b.pasif)delete b.pasif;else b.pasif=true;
  subeModalCiz();
}
function subeEkleSatir(){SUBE_TASLAK.push({id:'s'+Date.now().toString(36),ad:''});subeModalCiz();adSatirSonuDuzenle('sube-liste');}
function subeSil(i){
  if(SUBE_TASLAK.length<=1){showToast('En az bir şube olmalı.','error');return;}
  SUBE_TASLAK.splice(i,1);subeModalCiz();
}
async function subeKaydet(){
  const liste=SUBE_TASLAK.map(b=>({...b,ad:(b.ad||'').trim()})).filter(b=>b.ad);
  if(!liste.length){showToast('En az bir şube adı gerekli.','error');return;}
  const farklar=listeFarklari(SUBE.liste,liste,'Şube');
  liste.forEach(b=>{const e=SUBE.liste.find(x=>x.id===b.id);if(e&&!!e.pasif!==!!b.pasif)farklar.push({ad:'Şube',eski:e.ad+(e.pasif?' ('+L3('pasif','inactive','неактивен')+')':''),yeni:b.ad+' ('+(b.pasif?L3('pasife alındı','deactivated','отключён'):L3('aktif edildi','activated','включён'))+')'});});
  if(!liste.some(b=>!b.pasif)){showToast(L3('En az bir aktif şube olmalı.','At least one branch must stay active.','Должен остаться хотя бы один активный филиал.'),'error');return;}
  if(!farklar.length){showToast(t('onay_degisiklik_yok'),'error');return;}
  confirm_(onayBaslik('sube_ayar'),onayAciklama('sube_ayar'),async()=>{if(await onayIste('sube_ayar','subeler',t('onay_i_sube_ayar'),[],farklar,{liste})&&PAGE==='subeler')goBack();});
}
let SEG_CINSIYET='k', SEG_TIP='paket';
let CUR_SINIF=null, CUR_KAYIT=null, EDIT_OG=null, EDIT_ODEME=null, EDIT_EGITMEN=null;
let CUR_OZEL_OG=null, CUR_OZEL_PAKET=null;
let CUR_OG_DETAY=null, OG_DETAY_TAB='odemeler';
let PAGE='anasayfa', PREV_PAGE='anasayfa';

// ── ÇOK DİLLİ DESTEK (i18n) ──────────────────────────
let LANG=localStorage.getItem('appLang')||'tr';
const TRANSLATIONS={
  tr:{
    eg_bu_donem_pay:'Bu dönem payın',
    eg_gelir:'Gelir', eg_gelirim:'Gelirim (dönem payın)', eg_bu_donem:'Bu dönem', eg_donem_sonra:'dönem sonra', eg_donem_once:'dönem önce', eg_toplam_payim:'Toplam payın', eg_donem:'Dönem', eg_gelir_yok:'Gelir bilgisi henüz hazır değil. Stüdyo uygulaması açıldığında güncellenir.', eg_tahmini:'Gelecek dönem: şu ana kadar alınan ödemelere göre hesaplanır, değişebilir.', eg_gelir_not:'Yalnızca kendi sınıflarındaki payın gösterilir. Tutarlar stüdyo tarafından hesaplanır.', eg_son_guncelleme:'Son güncelleme',
    eg_yoklama_alindi:'Bu ders için yoklama alındı. Değiştirmek için aşağıdaki butonu kullanabilirsin.', eg_yoklama:'Yoklama', eg_yoklama_yok:'Yoklama alınabilecek ders bulunamadı.', eg_yoklama_not:'Bugün ve geçmiş haftalar için yoklama alabilirsin; gelecek tarihler için alınamaz.', eg_kaydeden:'Kaydeden', eg_yonetici:'Yönetici', eg_egitmen_k:'Eğitmen', eg_geri:'Geri', 
    as_tab:'Asistan', as_kullanici:'Kullanıcı adı', as_kullanici_ph:'Kullanıcı adınız', as_panel:'Asistan Paneli', asistanlar:'Asistanlar',
    eg_tab:'Eğitmen', eg_odendi:'Ödendi', eg_odeme_bekliyor:'Ödeme bekliyor', eg_odeme_gunu:'Ödeme günü', eg_fark_baslik:'Ödendikten sonra tutar değişti', eg_odenen:'ödenen', eg_simdi:'şimdi', eg_fark_eksik:'Eksik ödenen {n}, bir sonraki dönem ödemesine eklenir.', eg_fark_fazla:'Fazla ödenen {n}, bir sonraki dönem ödemesinden düşülür.', eg_panel:'Eğitmen Paneli', eg_giris_btn:'Eğitmen Girişi', eg_giris_basarisiz:'Giriş başarısız.', eg_tel_ph:'Telefon numaranız', eg_cikis:'Çıkış', eg_ogrencilerim:'Öğrencilerim', eg_siniflarim:'Sınıflarım', eg_ozel_plan:'Özel ders planlaması', eg_ara:'Öğrenci ara', eg_hepsi:'Hepsi', eg_aktif_c:'Aktif', eg_pasif_c:'Pasif', eg_aktif:'aktif', eg_pasif:'pasif', eg_asistan:'asistan', eg_kisi:'kişi', eg_gosterilecek_yok:'Gösterilecek öğrenci yok.', eg_sinif_yok:'Size atanmış sınıf yok.', eg_aktif_ogrenci:'aktif öğrenci', eg_birlikte:'birlikte', eg_kapali:'kapalı', eg_kayitli_yok:'Kayıtlı öğrenci yok.', eg_saat_kisa:'saat', eg_islendi:'işlendi', eg_islenmedi:'işlenmedi', eg_ders_planla:'Ders planla', eg_aktif_paket_yok_ogr:'Aktif özel ders paketi olan öğrenciniz yok.', eg_paketlerim:'Paketlerim', eg_saat_kaldi:'saat kaldı', eg_aktif_paket_yok:'Aktif paket yok.', eg_planlanan:'Planlanan dersler', eg_planlanmis_yok:'Planlanmış ders yok.', eg_gecmis:'Geçmiş dersler', eg_ders_duzenle:'Dersi düzenle', eg_tarih:'Tarih', eg_saat:'Saat', eg_sure:'Süre (saat)', eg_ders_not:'Ders, öğrencinin aktif paketine bağlanır. Saat geçince paketten stüdyo tarafından düşülür.', eg_tarih_saat_gir:'Tarih ve saat girin.', eg_ogrenci_sec:'Öğrenci seçin.', eg_ders_kaydedildi:'Ders kaydedildi', eg_ders_sil_aciklama:'Planlanan ders silinecek. Emin misiniz?', eg_ders_silindi:'Ders silindi', eg_sifre_ilk_aciklama:'İlk girişte kendi şifrenizi belirlemeniz gerekir (en az 6 karakter, telefonun son 4 hanesi olmasın).', portal_devam_sifre:'Devam etmek için şifre belirleyin', portal_devam_aciklama:'İlk girişte kendinize özel bir şifre belirlemeniz gerekiyor. Bilgileriniz şifre belirlendikten sonra görünür.', portal_bolum_yuklenemedi:'Bu bölüm yüklenemedi', portal_henuz_sinif_yok:'Henüz sınıf kaydı yok', portal_demo:'Demo hesabı', portal_demo_sifre:'Demo modunda şifre değiştirilmez', srv_ag_hata:'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin ya da daha sonra tekrar deneyin.', srv_islem_basarisiz:'İşlem başarısız', srv_hatali_giris:'Telefon numarası veya şifre hatalı.', srv_oturum:'Oturum süresi doldu. Lütfen tekrar giriş yapın.', srv_kayit_yok:'Kayıt bulunamadı.', srv_eski_hatali:'Mevcut şifre hatalı.', srv_son4:'Yeni şifre telefon numaranızın son 4 hanesi olamaz.', srv_once_sifre:'Önce şifrenizi değiştirin.', srv_mesaj_bos:'Mesaj boş olamaz.', srv_mesaj_limit:'Bugün için mesaj sınırına ulaştınız.', srv_yetkisiz:'Yetkisiz.', srv_sunucu:'Sunucu hatası. Lütfen tekrar deneyin.', srv_tarih_saat:'Tarih ve saat geçerli olmalı.', srv_sure:'Süre 0,5 ile 4 saat arasında, yarım saat adımlarıyla olmalı.', srv_gecmis:'Geçmiş bir tarihe ders planlanamaz.', srv_paket_yok:'Bu öğrencinin sizinle aktif bir özel ders paketi yok.', srv_cakisma:'Bu saatte başka bir dersiniz var.', srv_ders_yok:'Ders bulunamadı.', srv_dusulmus:'Paketten düşülmüş ders değiştirilemez.', srv_kilit:'Çok fazla hatalı deneme. {n} {b} sonra tekrar deneyin.', srv_dk:'dakika', srv_sn:'saniye', egf_tel:'Telefon (eğitmen paneli girişi için)', egf_tel_not:'İlk şifre telefonun son 4 hanesidir; ilk girişte eğitmen kendi şifresini belirler.', egf_sifirla:'🔑 Eğitmen şifresini sıfırla', egf_sifirla_baslik:'Eğitmen şifresini sıfırla', egf_sifirla_acik:'için şifre telefonun son 4 hanesine döndürülecek, açık oturumları kapanacak.', egf_sifirlandi:'Şifre sıfırlandı', egf_tel_min:'Telefon numarası en az 10 haneli olmalı.', egf_tel_cakisma:'Bu telefon başka bir eğitmende kayıtlı.',
    topbar_sub:'Yönetim Paneli', sync_live:'Canlı', sync_saving:'Kaydediliyor...',
    nav_anasayfa:'Ana Sayfa', nav_ogrenciler:'Öğrenciler', nav_siniflar:'Sınıflar', nav_ozel_k:'Özel Dersler', nav_gelirgider_k:'Raporlar',
    nav_takvim:'Takvim', nav_yoklama:'Yoklama', nav_odemeler:'Ödemeler', nav_gelirgider:'Raporlar',
    lbl_aktif_ogrenci:'Aktif Öğrenci', lbl_kayit:'öğrenci sınıfa kayıtlı', kayit_coklu:'{n} kişi birden fazla sınıfta, toplam {k} kayıt', toplam_lbl:'toplam', kirilim_sinif:'sadece sınıf', kirilim_ozel:'sadece özel ders', kirilim_ikisi:'sınıf + özel ders', kirilim_diger:'diğer', lbl_sinif:'Sınıf', lbl_aktif_sinif:'Aktif Sınıf',
    lbl_bu_ay_gelir:'Bu ay gelir', lbl_net:'Net', lbl_paket_yenileme:'Paket yenileme',
    drawer_ozel:'✦ Özel Dersler', drawer_videolar:'🎬 Ders Videoları', drawer_yoklama:'✓ Yoklama', nav_ozel:'Özel Dersler',
    filter_aktif:'Aktif', filter_pasif:'Pasif', filter_hepsi:'Hepsi', og_seg_pasif:'Pasif', og_seg_aktif:'Aktif', og_seg_dondu:'Donuk', lbl_ogrenci_bir:'öğrenci', lbl_ogrenci_az:'öğrenci',
    siniftagore:'Sınıfa Göre', tumunugoster:'Tümünü Göster', donuk_kisa:'Donuk', duzliste:'Düz Liste', temizle_btn:'Temizle', og_adet_sfx:'öğrenci',
    sonEklenen:'Son Eklenen', ilkEklenen:'İlk Eklenen', sonPasif:'Son Pasif',
    ph_og_arama:'İsim / telefon ara', ph_si_arama:'Sınıf ara...',
    btn_duzenle:'✎ Düzenle', btn_sil:'Sil', btn_kaydet:'Kaydet', btn_iptal:'İptal',
    empty_ogrenci:'Henüz öğrenci eklenmedi.', empty_sinif:'Henüz sınıf eklenmedi.',
    no_result:'Sonuç bulunamadı', empty_ogrenci_pasif:'Pasif öğrenci yok',
    btn_detay:'Detay', btn_duzenle_kisa:'Düzenle', lbl_ogrenci_kucuk:'öğrenci', sinifsiz:'Sınıfsız', tel_eksik_btn:'Numarası Eksik Öğrenciler', ozel_saat_baslik:'Özel Paket Saatleri', ders_dus_baslik:'Ders Düşme', tel_eksik_yok:'Numarası eksik öğrenci yok 🎉', tel_gecersiz_kisa:'geçersiz', numara_ekle:'Numara ekle', rehberden_sec:'Rehberden seç', rehber_desteklenmiyor:'Bu cihaz/tarayıcı rehberi açmayı desteklemiyor (Android Chrome gerekir; iPhone desteklemez). Öğrenci kaydını açıp numarayı elle yazmak ister misin?', rehber_acilamadi:'Rehber açılamadı', rehber_numara_yok:'Seçtiğin kişinin kayıtlı telefon numarası yok.', rehber_kaydet_soru:'Bu numara öğrenciye kaydedilsin mi?', rehber_baska_ogrenci:'Bu numara başka bir öğrencide kayıtlı', tel_yok_kisa:'Telefon yok', devamsiz_tab_pasif:'Pasif Öğrenciler', wa_kampanya_etiket:'Pasif Öğrenci Kampanyası', wa_sablon_kampanya:'Kampanya', tumunu_sec:'Tümünü seç', secililere_gonder:'Seçililere gönder', pasif_ogrenci_yok:'Pasif öğrenci yok', wa_kuyruk_baslik:'Toplu WhatsApp Mesajı', wa_kuyruk_aciklama:'WhatsApp mesajları otomatik gönderemez: her öğrenci için sohbet açılır, sen Gönder\'e basarsın. Sonra buraya dönüp sıradakine geçersin.', wa_kuyruk_metin:'Mesaj ({ad} her öğrenci için değişir)', wa_kuyruk_ac:'WhatsApp\'ta aç ve sıradakine geç', wa_kuyruk_atla:'Bu öğrenciyi atla', wa_kuyruk_siradaki:'Sıradaki', wa_kuyruk_bitti:'Sıra tamamlandı', wa_kuyruk_numarasiz:'Numarası olmadığı için atlananlar', ot_sol_serit:'Sol şerit = eğitmen:', ot_kadin:'Kadın', ot_erkek:'Erkek', ot_asistan:'Asistan', og_dagilim_gor:'Dağılımı gör', ozel_aktif_paketsiz:'Aktif paketi olmayanlar', asistanlar:'Asistanlar', asistan_flag:'Asistan (sınıfa eklenmez, ödeme alınmaz, aktif öğrenci sayısına dahil değildir; yalnız özel ders girilebilir)',
    sadece_ozel_ders:'Sadece Özel Ders',
    ozel_ders_icin_ogrenci_sec:'Özel Ders İçin Öğrenci Seç', ogrenci_ara:'Öğrenci Ara', ogrenci_ara_ph:'İsim veya telefon yazarak ara...',
    btn_yeni_ozel:'＋ Yeni Özel Ders',
    btn_yeni_sinif:'＋ Yeni Sınıf',
    btn_yeni_ogrenci:'＋ Yeni Öğrenci',
    ogrenci_bulunamadi:'Eşleşen öğrenci bulunamadı.',
    ders_yapilan_baslik:'Yapılan dersler', ders_planli_baslik:'Planlanan (henüz yapılmadı)', ders_planli_rozet:'Planlı',
    okundu_yap:'Okundu yap', okundu_yapildi:'Okundu yapıldı',
    tema_sistem:'Sistem', tema_koyu:'Koyu', tema_acik:'Açık',
    ozel_ekle_ayrac:'— veya —', yeni_ogrenci_ekle_btn:'＋ Yeni Öğrenci Ekle',
    zaten_ozel_ders:'zaten özel ders alıyor', sec_yonlendir:'seç ›', eslesme_yok_yeni_devam:'Eşleşme bulunamadı — "Yeni Öğrenci Ekle" ile devam edebilirsin.',
    kayitli:'kayıtlı', badge_aktif:'aktif', tek:'tek', pasif_siniflar:'Kapalı Sınıflar', sinif_kucuk_ders:'sınıf', kapali_sinif_etiket:'kapalı sınıf',
    tarih_seciniz:'Tarih seçiniz', tatil_aciklama:'Bayram, resmi tatil gibi dersin yapılmadığı günleri ekle — o günler yoklama ve ders hesabına katılmaz.', tatil_gunleri:'🎌 Tatil Günleri', ph_tatil_ad:'Açıklama (örn: Kurban Bayramı)', btn_tatil_ekle:'＋ Tatil Ekle',
    haftalik:'Haftalık', aylik:'Aylık', bu_hafta:'Bu Hafta',
    btn_ogrenci_ekle:'＋ Öğrenci Ekle', btn_haftalik_takvim:'📅 Haftalık Takvim',
    btn_sinif_playlist_ekle:'＋ Sınıf / Playlist Ekle',
    yoklama_once_sinif:'Yoklama tutmak için önce sınıf ekleyin', bugun:'Bugün', qr_tara:'QR Tara', tatil:'Tatil', ders_var:'Ders var',
    gecmis:'Geçmiş', geldi:'Geldi',
    ozel_bos:'Henüz özel ders öğrencisi yok.', ozel_bos_alt:'Yukarıdaki butona bas ekle.',
    saatlik_paket:'saatlik paket', tamamlandi:'Tamamlandı', saat_kaldi:'saat kaldı', saat_yapildi:'saat yapıldı',
    btn_paket_duzenle:'✎ Bu Paketi ve Eğitmenlerini Düzenle', henuz_paket_yok:'Henüz paket girilmedi',
    kart_render_hata:'kart yüklenirken bir sorun oluştu, lütfen bildir',
    btn_bilgi_duzenle:'✎ Bilgi Düzenle', paket_hint:'Paket detayı, saat düşme ve eğitmen ataması için pakete dokun ›',
    btn_yeni_paket:'＋ Yeni Paket',
    video:'video', henuz_video_yok:'Henüz video yok', yukleniyor:'Yükleniyor...',
    yeniden_eskiye:'Yeniden Eskiye', eskiden_yeniye:'Eskiden Yeniye', playlist_bos:'Bu playlist\'te henüz video yok.',
    videolar_yukleniyor:'Videolar yükleniyor...', videolar_yuklenemedi:'Videolar yüklenemedi. Playlist ID\'yi ve API anahtarını kontrol edin.',
    son_ders_geldi:'Son ders geldi', paket_bitti:'Paketi bitti', paket_bitti_baslik:'Paketi Bitti', sure_doldu_baslik:'Süresi Doldu', paket_bitti_kucuk:'paketi bitti', son_ders_kaldi:'Son ders kaldı', son_ders_kucuk:'son ders kaldı', son_ders_baslik:'Son Ders Kaldı', sure_doldu_kucuk:'süresi doldu', sure_doldu:'Süre doldu', yarin_son_ders:'Yarın son ders', gun_kaldi:'gün kaldı',
    ders:'ders', odeme_al:'Ödeme Al', sureyegore:'Süreye Göre', acil:'acil', yaklasiyor:'yaklaşıyor', bu_hafta_kucuk:'bu hafta',
    son_ders_geldi_baslik:'Son Ders Geldi', gun_1_3_kaldi:'1–3 Gün Kaldı', gun_4_7_kaldi:'4–7 Gün Kaldı',
    yaklasan_yok:'Yaklaşan paket yenilemesi yok', henuz_sinifa_eklenmedi:'Henüz sınıfa eklenmedi', yeni_kayit:'Yeni Kayıt',
    ilk_odeme:'İlk Ödeme', bekliyor:'Bekliyor', ilk_odeme_bekleniyor:'İlk ödeme bekleniyor', bu_ay_odeme_girilmedi:'Bu ay ödeme girilmedi',
    bekleyen_odeme:'Bekleyen Ödeme', ilk_odeme_kucuk:'ilk ödeme', bu_ay_bekliyor:'bu ay bekliyor',
    ilk_odeme_bekleniyor_baslik:'İlk Ödeme Bekleniyor', bu_ay_odeme_bekleniyor:'Bu Ay Ödeme Bekleniyor',
    her_sey_yolunda:'Her şey yolunda!',
    odeme_bekleniyor:'Ödeme Bekleniyor', donduruldu:'Donduruldu', paket:'Paket', henuz_odeme_yok:'Henüz ödeme yok',
    aktife_al:'Aktife Al', pasife_al:'Pasife Al', sinifi_kapat:'Sınıfı Kapat', sinifi_ac:'Sınıfı Yeniden Aç', kapali_kisa:'kapalı', acilis_lbl:'Açılış', hafta_lbl:'hafta', kapanis_lbl:'Kapanış', acilmadi_lbl:'henüz açılmadı', ilk_odeme_lbl:'ilk ödeme haftası', ilk_yoklama_lbl:'ilk yoklama', acilis_yok:'Açılış tarihi yok (henüz ödeme de yok; Düzenle ile girebilirsin)', birlestir:'Birleştir', qr_yoklama:'QR Yoklama', yoklama_gecmisi:'Yoklama Geçmişi',
    telefon_yok:'Telefon yok', toplam:'toplam', qr_sifre:'QR & Şifre', henuz_odeme_kaydi_yok:'Henüz ödeme kaydı yok',
    kayitli_siniflar:'Kayıtlı Sınıflar', ders_kaldi:'ders kaldı', bitis:'Bitiş', cikar:'Çıkar', kayitli_sinif_yok:'Kayıtlı sınıf yok',
    baska_sinifa_ekle:'Başka Sınıfa Ekle', btn_ekle:'Ekle',
    qr_kod_ozel_1:'Bu QR kod', qr_kod_ozel_2:'\'e özel.', qr_kod_ozel_3:'Öğrenci okutunca kendi yoklamasını işaretleyebilir.',
    portal_sifresi:'Portal Şifresi', sifre_sifirla_aciklama:'Öğrenci şifresini sıfırladığınızda telefon numarasının son 4 hanesi tekrar şifre olur. Öğrenci bir sonraki girişte yeni şifre belirlemek zorunda kalır.',
    sifreyi_sifirla:'Şifreyi Sıfırla (Telefon No\'ya Döndür)', qr_olusturulamadi:'QR oluşturulamadı',
    gg_not_sinif:'ℹ Sınıf gelirleri, o ay <b>kasaya giren paradır</b> (ödeme tarihine göre). Kira aylıktır. Asistan payı, ödemesinin yapıldığı (4 haftalık dönem bittiği) ay gider yazılır. Aradaki fark, o ay giren ve çıkan paranın farkıdır.', gg_not_aylik:'ℹ️ Gelir, ödemenin <b>yapıldığı ay</b> yazılır (kasaya giren para; iade, iade edildiği aydan düşer). Kira aylıktır; asistan payı, ödemesinin yapıldığı (4 haftalık dönem bittiği) ay gider yazılır.', gg_ay_devam_not:'● Ay devam ediyor: kira ve pratik ayın başında tam düşüldü, gelir ay boyunca girer. Net ay sonunda netleşir.', gg_ay_devam_kisa:'● ay devam ediyor', gg_not_rapor:'ℹ️ Bu raporda her şey <b>takvim ayına</b> göre hesaplanır: gelir o ay kasaya giren paradır, kira aylıktır. Asistan payı, 4 haftalık dönem ödemesinin yapıldığı ay gider yazılır (sınıf açılış tarihinden başlayan dönemler). Ödeme takvimi sınıf kartındadır.', gg_alinan_odeme:'Alınan ödeme', kalan_tl:'Kalan {n} ₺', reten_birakan_yok:'bırakan yok', reten_kisi_birakti:'{n} kişi bıraktı', reten_hafta_n:'{n}. hafta',
    gelir_gider:'Gelir & Gider', aylik_gelir:'Aylık Gelir', gider_raporu:'Gider Raporu', sinif_detaylari:'Sınıf Detayları', eg_ucret_var:'Ödenmemiş eğitmen ücreti var', eg_en_eski:'En eski ödeme {n} gün gecikmiş', odeme_eksik_kisa:'eksik', eg_odeme_bugun:'Ödeme günü bugün',
    aylik_gelir_trendi:'Aylık Gelir Trendi', egitmenler_giderler:'Eğitmenler & Giderler', parametreler:'Parametreler',
    odeme_bilgileri:'Ödeme Bilgileri', ogrenci_tutma_orani:'Öğrenci Tutma Oranı',
    acc_tema:'Tema', acc_guvenlik:'Güvenlik', acc_wa:'WhatsApp Şablonları', acc_yedek:'Yedekleme',
    acc_excel:'Excel\'e Aktar', acc_pwa:'Uygulamayı Yükle', acc_veri:'Veri Yönetimi', acc_yonetim:'Yönetim', sube_yonetimi:'Şubeler', studyo_yonetimi:'Stüdyolar',
    cikis_yap:'→ Çıkış Yap',
    uygulamadan_cik:'Uygulamadan Çık', uygulamadan_cik_soru:'Uygulamayı kapatmak istiyor musunuz?',
    ios_install_banner_metin:'Bu uygulamayı ana ekranına ekleyebilirsin: Paylaş ↑ simgesine dokun, sonra "Ana Ekrana Ekle" seç.',
    lbl_ad:'Ad', lbl_soyad:'Soyad', lbl_telefon:'Telefon', lbl_not:'Not', lbl_yontem:'Yöntem', lbl_cinsiyet:'Cinsiyet',
    kadin:'Kadın', erkek:'Erkek',
    mevcut_sifre:'Mevcut Şifre', mevcut_sifre_ph:'Mevcut şifre', yeni_sifre:'Yeni Şifre', en_az_6:'En az 6 karakter',
    tekrar:'Tekrar', tekrar_girin:'Tekrar girin', sifreyi_guncelle:'Şifreyi Güncelle',
    degiskenler:'Değişkenler', suresi_dolmus:'Süresi Dolmuş', gun_3_icinde:'3 Gün İçinde',
    gun_4_7_hatirlatma:'4-7 Gün Hatırlatma', genel_mesaj:'Genel Mesaj',
    json_yedek_indir:'↓ JSON Yedek İndir', yedekten_geri_yukle:'↑ Yedekten Geri Yükle',
    yedek_hazirlaniyor:'Hazırlanıyor...', yedek_indirildi:'Yedek indirildi (tüm veriler dahil)',
    gecersiz_yedek:'Geçersiz veya boş yedek dosyası.',
    yedekten_geri_yukle_baslik:'Yedekten Geri Yükle',
    yedekten_geri_yukle_aciklama:'Bu yedekte {k} koleksiyon, toplam {n} kayıt var. Mevcut TÜM veriler silinip yedeğin verileriyle değiştirilecek. Bu işlem geri alınamaz. Emin misiniz?',
    yedek_geri_yuklendi:'Yedek başarıyla geri yüklendi! Sayfa yenileniyor...', kaydedildi:'Kaydedildi',
    github_simdi_yedekle:'☁ GitHub\'a Şimdi Yedekle', github_token_sifirla:'🔑 GitHub Token Sıfırla',
    yedek_otomatik_aciklama:'Her gece 04:00\'te otomatik çalışır. Manuel tetiklemek için tıklayın.',
    excel_aciklama:'Tüm sekmeler tek Excel dosyasında indirilir.', excel_indir:'Excel İndir (.xlsx)',
    excel_icerik:'İçerik: Öğrenciler · Sınıflar · Ödemeler · Aylık Gelir · Özel Dersler',
    pwa_yukle:'↓ Yükle (Android)', pwa_android:'⋮ menü → "Ana ekrana ekle"', pwa_iphone:'Paylaş ↑ → "Ana Ekrana Ekle"',
    sil_odemeler:'Tüm Ödemeleri Sil', sil_ozel_paketler:'Tüm Özel Paketleri Sil', sil_ozel_ogrenciler:'Tüm Özel Öğrencileri Sil',
    sil_siniflar:'Tüm Sınıfları Sil', sil_ogrenciler:'Tüm Öğrencileri Sil', tum_verileri_sifirla:'⚠ Tüm Verileri Sıfırla',
    ogrenci_birlestirme:'Öğrenci Birleştirme',
    birlestirme_aciklama:'Özel ders öğrencilerini, sınıf öğrencileriyle aynı listeye taşır (mevcut ad/telefon eşleşmesi varsa oraya bağlar, yoksa yeni kayıt açar). Hiçbir mevcut veri silinmez, işlem güvenle tekrar çalıştırılabilir.',
    birlestir_btn_metni:'🔗 Şimdi Birleştir', birlestiriliyor:'Birleştiriliyor...',
    birlestirme_onay:'Özel ders öğrencileri, sınıf öğrencileri listesiyle birleştirilecek. Bu işlem geri alınamaz (ama veri silinmez, sadece taşınır). Devam edilsin mi?',
    birlestirilecek_kalmadi:'Birleştirilecek özel öğrenci kalmadı — hepsi zaten birleştirilmiş.',
    birlestirme_sonuc:'Birleştirme tamamlandı!\n\n{e} öğrenci mevcut kayıtla eşleşti\n{y} yeni öğrenci kaydı oluşturuldu\n{h} hata oluştu',
    sinif_birlestir:'⇄ Sınıf Birleştir', hedef_sinif:'Hedef Sınıf (öğrenciler buraya taşınır)',
    birlestir_uyari:'⚠️ Kaynak sınıftaki tüm aktif öğrenciler hedef sınıfa eklenir.<br>Zaten hedef sınıfta olanlar atlanır.<br>Kaynak sınıf otomatik kapatılır.',
    kayit_islemleri:'Kayıt İşlemleri', odeme_ekle:'Ödeme Ekle', aylik_paket:'Aylık Paket', tek_ders:'Tek Ders',
    lbl_ogrenci:'Öğrenci', lbl_tutar:'Tutar (₺)', odeme_tarihi:'Ödeme Tarihi',
    nakit:'Nakit', kart:'Kart', havale:'Havale/EFT', kapsanan_aylar:'Kapsanan Aylar', bu_odeme_hangi_ay:'Bu ödeme hangi ay(lar) için?',
    bu_odemeyi_sil:'Bu Ödemeyi İptal Et', odeme_gecmisi:'Ödeme Geçmişi',
    not_istege_bagli:'Not (isteğe bağlı)', bu_ogrenciyi_sil:'Bu Öğrenciyi Sil',
    sadece_ozel_ders_flag:'Sadece özel ders öğrencisi (sınıfa kayıtlı değil, bekleyen ödeme listesine düşmesin)',
    sinif_adi:'Sınıf Adı', egitmen:'Eğitmen', secin:'— Seçin —', aylik_kira:'Aylık Kira (₺)',
    asistan_pay_orani:'Asistan Pay Oranı (%)', asistan_pay_aciklama:'O ayın gelirinin bu yüzdesi asistan eğitmene ödenir.',
    gun:'Gün', pazartesi:'Pazartesi', sali:'Salı', carsamba:'Çarşamba', persembe:'Perşembe', cuma:'Cuma', cumartesi:'Cumartesi', pazar:'Pazar',
    saat:'Saat', paket_ucreti_4h:'4 Haftalık Paket Ücreti (₺)', tek_ders_ucreti:'Tek Ders Ücreti (₺)',
    ogrenci_tutma_orani_ikon:'📉 Öğrenci Tutma Oranı', aylik_gelir_ikon:'📊 Aylık Gelir', gider_raporu_ikon:'💰 Gider Raporu',
    aylik_gelir_trendi_ikon:'📈 Aylık Gelir Trendi', egitmenler_giderler_ikon:'👨‍🏫 Eğitmenler & Giderler',
    odeme_bilgileri_ikon:'🏦 Ödeme Bilgileri', odeme_bilgi_aciklama:'Öğrenci portalında gösterilecek ödeme bilgileri.',
    ad_soyad_hesap:'Ad Soyad (Hesap Sahibi)', banka_adi:'Banka Adı', qr_kod_gorseli:'QR Kod Görseli',
    qr_gorsel_sec:'📷 QR Görsel Seç', qr_gorseli_kaldir:'✕ QR Görseli Kaldır',
    grup:'Grup', odeme:'ödeme', brut:'Brüt',
    genel_tutma_orani:'Genel Tutma Oranı', birakmis:'bırakmış', sinif_bazinda:'Sınıf Bazında', egf_sil_sahip:'Eğitmeni yalnızca işletme sahibi silebilir.', egf_ozel_pct:'Özel ders payı (%)', eg_ozel_payim:'Özel ders payım', eg_paket_tutari:'Paket tutarı', egf_ozel_pct_not:'Eğitmenin özel ders paket tutarından aldığı yüzde; kalanı stüdyo kârıdır. Baş eğitmen her zaman %100. Boş bırakılırsa pay hesaplanmaz.', ozel_egitmen_paylari:'Özel ders eğitmen payları', paket_tutari:'Paket tutarı', studyo_kari:'Stüdyo kârı', kapali_siniflar:'Kapalı Sınıflar', kapali_sinif_yok:'Kapalı sınıf yok',
    devam:'devam', donduruldu_kucuk:'dondurulmuş', ayrilmis:'ayrılmış',
    bu_ay_brut:'Bu ay brüt', bu_ay_net:'Bu ay net', aylik_ort:'Aylık ort. brüt', ay_12_top:'12 ay top. brüt', aylik_ort_net:'Aylık ort. net', ay_12_top_net:'12 ay top. net',
    brut_gelir:'Brüt Gelir', net_gelir:'Net Gelir',
    egitmenler:'Eğitmenler', bas_egitmen:'Baş Eğitmen', asistan_egitmen:'Asistan Eğitmen', henuz_egitmen_yok:'Henüz eğitmen eklenmedi.',
    egitmen_ekle:'Eğitmen Ekle', ayarlar_kaydedildi:'Ayarlar kaydedildi', egitmeni_duzenle:'Eğitmeni Düzenle', yeni_egitmen:'Yeni Eğitmen',
    ad_soyad:'Ad Soyad', ad_zorunlu:'Ad zorunlu.', egitmen_kaydedildi:'Eğitmen kaydedildi',
    egitmeni_sil:'Eğitmeni Sil', egitmen_silinecek:'silinecek. Sınıflardan bağlantısı kaldırılmaz.',
    gelir:'Gelir', grup_dersler:'Grup Dersler', ozel_dersler:'Özel Dersler', toplam_gelir:'Toplam Gelir',
    giderler:'Giderler', toplam_kira:'Toplam Kira', asistan_odemeleri:'Asistan Ödemeleri', toplam_gider:'Toplam Gider',
    kari:'Kârı', stuydo_kari:'Stüdyo Kârı', kendi_siniflari:'Kendi sınıfları: Gelir − Kira − Asistan',
    kira_yetmedi_uyari:'⚠ Kira karşılanamadığı için bu ay asistana ödeme yapılmadı',
    kira_oncelik_notu:'ℹ Kira + pratik payı ({gider} ₺) bu dönemki geliri ({tutar} ₺) {fark} ₺ aşıyor, bu yüzden pay 0 ₺ görünüyor.',
    kira_oncelik_notu_esit:'ℹ Kira + pratik payı ({gider} ₺) bu dönemki gelirin ({tutar} ₺) tamamını alıyor, bu yüzden pay 0 ₺ görünüyor.',
    net_kar:'Net Kâr', toplam_gelir_kira_asistan:'Toplam Gelir − Kira − Asistan',
    payi:'payı', kira:'Kira', bu_ay_kayit_yok:'Bu ay için kayıt bulunamadı.',
    egitmen_eklenmemis_uyari:'⚠ Eğitmen eklenmemiş. "Eğitmenler" sayfasından eğitmen ekleyin ve sınıflara atayın.',
    cikis:'→ Çıkış', bilgilerim:'Bilgilerim', katilim:'Katılım', ogrenci_notlari:'Öğrenci Notları',
    iletisim:'İletişim', kayitli_siniflar_p:'Kayıtlı Sınıflar', tek_ders:'Tek Ders', henuz_sinif_kaydi_yok:'Henüz sınıf kaydı bulunmuyor',
    ogretmen_notu:'Öğretmen Notu', sifre_degistir:'Şifre Değiştir',
    odeme_yapin:'Ödeme Yapın', qr_indir:'QR İndir', kopyala:'Kopyala', kopyalandi:'Kopyalandı', iban_kopyala:'IBAN Kopyala',
    toplam_odeme:'Toplam Ödeme', kayit:'kayıt',
    son_30_gun_katilim:'Son 30 günde katılım', ders_katilimi:'ders katılımı', son_katilimlar:'Son katılımlar',
    egitime_not_gonder:'Eğitime Not Gönder', not_gonder_aciklama:'Dersle ilgili görüş, öneri veya sorularınızı iletebilirsiniz.',
    mesajiniz:'Mesajınız', mesajinizi_yazin:'Mesajınızı buraya yazın...', gonder:'Gönder', gonderilen_notlar:'Gönderilen Notlar',
    mesaj_bos_olamaz:'Mesaj boş olamaz.', gonderiliyor:'Gönderiliyor...', notunuz_iletildi:'Notunuz iletildi', gonderilemedi:'Gönderilemedi',
    ilk_giris_mesaj:'İlk girişiniz! Lütfen telefon numaranızın son 4 hanesi yerine yeni bir şifre belirleyin.',
    yeni_sifre_gir_mesaj:'Yeni şifrenizi girin (en az 6 karakter).', sifre_belirle:'Şifre Belirle',
    en_az_6_uyari:'En az 6 karakter olmalı.', sifreler_eslesmiyor:'Şifreler eşleşmiyor.', sifre_guncellendi:'Şifre güncellendi',
    henuz_not_gonderilmedi:'Henüz not gönderilmedi', yeni:'Yeni',
    kayitli_sinif_yok:'Kayıtlı sınıf yok', katildim:'Katıldım', gelecek:'Gelecek',
    yonetim_paneli:'Yönetim Paneli', yonetici:'Yönetici', nav_ogrenciler_tekil:'Öğrenci', lbl_sifre:'Şifre',
    sifreyi_girin:'Şifreyi girin', beni_hatirla:'Beni hatırla', giris_yap:'Giriş Yap',
    telefon_no:'Telefon No', sifreniz_ph:'Şifreniz (ilk girişte son 4 hane)', ogrenci_girisi:'Öğrenci Girişi',
    hatali_sifre:'Hatalı şifre, tekrar deneyin.', ogrenci_portali:'Öğrenci Portalı',
    portal_onizleme:'🎯 Portal Önizleme', demo_aciklama:'Bir öğrenci seçerek onun gözünden portala bakın, veya demo modda açın.',
    ogrenci_ara:'Öğrenci ara...', son_odemeler:'Son Ödemeler', son_1_hafta:'Son 1 Hafta', son_1_ay:'Son 1 Ay', tumu:'Tümü',
    gecti:'Geçti', tatil_gunu_eklenmedi:'Tatil günü eklenmedi', bu_donemde_odeme_yok:'Bu dönemde ödeme yok',
    demo_mod:'Demo Mod', gercek_veri_yok:'Gerçek veri yok', sinif_yok:'Sınıf yok',
    hepsi_odedi:'Hepsi ödedi', bu_gun_ders_yok:'Bu gün ders yok', son_12_ay_grup_ozel:'Son 12 ay · Grup + Özel dersler',
    once_sinif_ekle:'Önce sınıf veya özel ders öğrencisi ekleyin', odendi:'Ödendi', aktif_paket_yok:'Aktif paket yok', bitti:'Bitti', derse_git:'Derse Git',
    odeme_duzenle:'Ödeme Düzenle', ogrenci_duzenle:'Öğrenci Düzenle', yeni_ogrenci:'Yeni Öğrenci',
    sinifi_duzenle:'Sınıfı Düzenle', yeni_sinif:'Yeni Sınıf', sinif_playlist_ekle_baslik:'Sınıf / Playlist Ekle',
    ozel_ders_ogrencisi:'Özel Ders Öğrencisi', paketi_duzenle:'Paketi Düzenle', yeni_paket:'Yeni Paket',
    paketi_sil:'Paketi Sil', paket_sil_aciklama:'Bu paket ve buna bağlı tüm ders kayıtları kalıcı olarak silinecek. Bu paketin geliri de gelir raporlarından otomatik düşecek. Bu işlem geri alınamaz.',
    bugune_don:'Bugüne Dön', bu_gun_tatil:'Bu gün tatil', yoklama_henuz_alinmadi:'Henüz alınmadı',
    yoklama_al_aciklama:'Derse gelen öğrencileri işaretle, sonra Yoklama Al\'a bas.',
    sinifta_aktif_ogrenci_yok:'Bu sınıfta aktif öğrenci yok.', yoklama_al_buton:'Yoklama Al',
    yoklama_kaydedildi:'Yoklama kaydedildi', katildi_kucuk:'katıldı',
    duzenle:'Düzenle', yoklama_alindi_aciklama:'Bu ders için yoklama alındı. Bir öğrenciye dokunarak katılım geçmişini görebilir, düzenlemek için aşağıdaki butonu kullanabilirsin.',
    devamsiz_ogrenciler:'🚩 Devamsız Öğrenciler', iki_hafta_ustuste:'2 Hafta Üst Üste', uc_hafta_ustuste:'3+ Hafta',
    devamsiz_ogrenci_yok:'Bu kategoride devamsız öğrenci yok 🎉',
    wa_mesaj_gonder:'WhatsApp Mesajı', wa_sablon_genel:'Genel', wa_sablon_hatirla:'Hatırlatma', wa_sablon_yakin:'Yakında Dolacak', wa_sablon_doldu:'Paket Doldu', wa_gonder:"WhatsApp'ta Gönder",
    ogrenci_gecmisi:'📜 Öğrenci Geçmişi', gecmis_kaydi_yok:'Henüz kayıtlı bir geçmiş yok.',
    olay_giris:'Sınıfa katıldı', olay_cikis:'Sınıftan çıkarıldı', olay_dondur:'Kayıt donduruldu', olay_coz:'Dondurma çözüldü',
    olay_genel_aktif:'Öğrenci aktif edildi', olay_genel_pasif:'Öğrenci pasife alındı',
    olay_ad_degisti_og:'Ad değişti', olay_soyad_degisti_og:'Soyad değişti', olay_tel_degisti:'Telefon değişti', olay_cinsiyet_degisti:'Cinsiyet değişti', olay_ogrenci_eklendi:'Yeni öğrenci eklendi', bld_odemeler:'Ödemeler', bld_ogrenciler:'Öğrenciler', bld_yok:'Yeni bildirim yok', bld_ekleyen:'işlemi yapan', onay_pop_baslik:'Onaya gönderildi', onay_pop_desc:'Talebiniz başka bir yöneticinin onayına gönderildi. Zil simgesinden durumunu takip edebilirsiniz.', onay_pop_tamam:'Tamam', onay_i_sube_ayar:'Şube değişikliği talebi', onay_i_studyo_ayar:'Stüdyo değişikliği talebi', onay_i_ozel_studyo_ayar:'Özel ders stüdyosu değişikliği talebi', olay_ozel_ders_silindi:'Özel ders silindi', onay_i_sinif_cikar:'Sınıftan çıkarma talebi', onay_i_sinif_duzenle:'Sınıf düzenleme talebi', onay_i_sinif_birlestir:'Sınıf birleştirme talebi', onay_i_ogrenci_tasi:'Öğrenci taşıma talebi', onay_i_ogrenci_pasif:'Öğrenci pasife alma talebi', onay_i_sinif_kapat:'Sınıf kapatma talebi', onay_i_sinif_ac:'Sınıf yeniden açma talebi', onay_i_egitmen_duzenle:'Eğitmen düzenleme talebi', onay_i_gider_ayar:'Kira/gider ayarı değişikliği talebi', onay_i_ozel_paket_sil:'Özel ders paketi iptal talebi', onay_i_ozel_odeme_duzenle:'Özel ders ödemesi düzenleme talebi', onay_i_ozel_odeme_sil:'Özel ders ödemesi iptal talebi', onay_gonderilecek:'Bu işlem onaya gönderilecektir.', onay_sube_farkli:'Bu talep başka bir şubeye ait. Şubeyi değiştirip tekrar deneyin:', onay_tumu:'Tüm geçmişi göster', olay_ozel_paket_silindi:'Özel ders paketi silindi', olay_ozel_paket_esitlendi:'Paket saati derslerle eşitlendi', olay_ozel_odeme_eklendi:'Özel ders ödemesi eklendi', olay_ozel_odeme_duzenlendi:'Özel ders ödemesi düzenlendi', olay_ozel_odeme_silindi:'Özel ders ödemesi silindi', olay_hak_degisti:'Ders hakkı değişti', olay_sinif_birlesti:'Sınıf birleştirildi', olay_ders_iptal:'Ders iptali', olay_odeme_eklendi:'Ödeme eklendi', olay_odeme_duzenlendi:'Ödeme düzenlendi', olay_odeme_silindi:'Ödeme silindi', olay_odeme_red:'Ödeme değişiklik talebi reddedildi', olay_odeme_iade:'Ödeme iadesi', bildirimler_baslik:'Bildirimler', onay_bildirimleri:'Onay Bildirimleri', onay_yok:'Onay bekleyen işlem yok', onay_duzenleme_talebi:'Ödeme düzenleme talebi', onay_silme_talebi:'Ödeme iptal talebi', onay_isteyen:'İsteyen', onay_onaylayan:'Onaylayan', onay_onayla:'Onayla', onay_reddet:'Reddet', onay_geri_cek:'Talebi İptal Et', onay_benim_bekleyen:'Onayda Bekleyen İşlemlerim', onay_kendi:'Kendi talebin; başka bir yöneticinin onayı bekleniyor', onay_gonderildi:'Talebiniz onaya gönderildi ✓', onay_baslik:'Onaya Gönder', onay_duzenle_desc:'Değişiklik talebiniz onaya gönderilecektir.', onay_sil_desc:'Ödeme silme talebiniz onaya gönderilecektir.', onay_zaten:'Bu ödeme için onay bekleyen bir talep zaten var.', onay_degisiklik_yok:'Hiçbir değişiklik yapılmadı.', onay_kendi_yasak:'Kendi talebinizi onaylayamazsınız.', onay_gecersiz:'Ödeme talepten sonra değişmiş veya silinmiş; talep geçersiz sayıldı.', onay_ok_uygulandi:'Talep onaylandı ve uygulandı ✓', onay_red_ok:'Talep reddedildi', onay_geri_ok:'Talep iptal edildi', onay_bekleyenler:'Bekleyen Onaylar',onay_bekleyen_yok:'Onayını bekleyen işlemin yok',onay_gecmisi:'Onay Geçmişi',onay_gecmisi_yok:'Henüz sonuçlanmış onay yok',onay_son:'Son sonuçlanan talepler', onay_d_onaylandi:'Onaylandı', onay_d_reddedildi:'Reddedildi', onay_d_geri_cekildi:'İptal edildi', onay_d_gecersiz:'Geçersiz', onay_a_ogrenci:'Öğrenci', onay_a_sinif:'Sınıf', onay_a_tutar:'Tutar', onay_a_tarih:'Tarih', onay_a_yontem:'Yöntem', onay_a_aylar:'Dönemler', onay_a_not:'Not',
    onay_a_odtip:'Ödeme türü', onay_a_hediye:'Hediye', onay_a_hasta:'Hastalık (Raporlu)', onay_a_adet:'Ders adedi', sinif_gecmisi:'📜 Sınıf Geçmişi',
    olay_ad_degisti:'Sınıf adı değişti', olay_gun_degisti:'Ders günü değişti', olay_saat_degisti:'Ders saati değişti',
    olay_egitmen_degisti:'Eğitmen değişti', olay_kira_degisti:'Kira tutarı değişti',
    olay_paket_ucreti_degisti:'Paket ücreti değişti', olay_tekders_ucreti_degisti:'Tek ders ücreti değişti',
    olay_sinif_pasif:'Sınıf kapatıldı', olay_sinif_aktif:'Sınıf yeniden açıldı',
    kontrol_ediliyor:'Kontrol ediliyor...', kamera_baslatiliyor:'Kamera başlatılıyor...', qr_kamera_tutun:'QR kodu kameraya tutun',
    kamera_erisim_yok:'Kamera erişimi sağlanamadı', qr_kod_gecersiz:'Bu kod geçerli değil',
    merhaba:'Merhaba', tel_sifre_zorunlu:'Telefon ve şifre zorunlu.', hata:'Hata',
    dersi_sil:'Dersi Sil', ders_sil_aciklama:'Bu planlanan ders silinecek.',
    ders_sil_saat_geri:'Bu ders paketten düşülmüştü — silinince saat pakete geri eklenecek.',
    dersler:'Dersler', henuz_ders_yok:'Bu pakette henüz ders kaydı yok.', takvimden:'takvimden', saat_dus_ekle:'Saat Düş/Ekle',
    paket_bitti_uyari:'Bu paket bitti — düşülecek saat kalmadı. Devam etmek için yeni saat ekleyin ya da yeni paket açın.',
    ekle:'Ekle', dus:'Düş', aktif_paket_olmadan_ders_engel:'Bu öğrencinin aktif paketi yok — ders planlanamaz. Önce paket ekleyin.',
    wa_numara_yok:'Bu öğrencinin kayıtlı telefon numarası yok, bu yüzden WhatsApp\'a yönlendirilemiyor. Öğrenci bilgilerinden telefon numarası ekleyin.',
    wa_format_gecersiz:'Kayıtlı telefon numarasının formatı WhatsApp için uygun değil, bu yüzden yönlendirilemiyor. Numarayı kontrol edip düzeltin:',
    ozel_ders_studyo_kirasi:'Özel Ders Stüdyo Kirası',
    ozel_kira_aciklama:'Ana eğitmenlerin özel ders verdiği stüdyo için ödenen ortak aylık kira. Bu tutar, kaç ana eğitmen olursa olsun her ay bir kez düşülür.',
    aylik_ortak_kira:'Aylık Ortak Kira (₺)', nin_ozel_dersleri:'{ad}\'in Özel Dersleri', atanmamis_ozel_dersler:'Atanmamış Özel Dersler',
  },
  en:{
    eg_bu_donem_pay:'This period',
    eg_gelir:'Income', eg_gelirim:'My income (share per period)', eg_bu_donem:'This period', eg_donem_sonra:'periods ahead', eg_donem_once:'periods ago', eg_toplam_payim:'Your total share', eg_donem:'Period', eg_gelir_yok:'Income information is not ready yet. It updates when the studio app is opened.', eg_tahmini:'Future period: calculated from payments received so far, may change.', eg_gelir_not:'Only your own share from your classes is shown. Amounts are calculated by the studio.', eg_son_guncelleme:'Last updated',
    eg_yoklama_alindi:'Attendance was taken for this class. Use the button below to change it.', eg_yoklama:'Attendance', eg_yoklama_yok:'No classes available for attendance.', eg_yoklama_not:'You can take attendance for today and past weeks; future dates are not allowed.', eg_kaydeden:'Recorded by', eg_yonetici:'Admin', eg_egitmen_k:'Instructor', eg_geri:'Back', 
    as_tab:'Assistant', as_kullanici:'Username', as_kullanici_ph:'Your username', as_panel:'Assistant Panel', asistanlar:'Assistants',
    eg_tab:'Instructor', eg_odendi:'Paid', eg_odeme_bekliyor:'Payment pending', eg_odeme_gunu:'Payment day', eg_fark_baslik:'Amount changed after payment', eg_odenen:'paid', eg_simdi:'now', eg_fark_eksik:'Underpaid {n}, added to the next period payment.', eg_fark_fazla:'Overpaid {n}, deducted from the next period payment.', eg_panel:'Instructor Panel', eg_giris_btn:'Instructor Login', eg_giris_basarisiz:'Login failed.', eg_tel_ph:'Your phone number', eg_cikis:'Log out', eg_ogrencilerim:'My students', eg_siniflarim:'My classes', eg_ozel_plan:'Private lesson scheduling', eg_ara:'Search students', eg_hepsi:'All', eg_aktif_c:'Active', eg_pasif_c:'Inactive', eg_aktif:'active', eg_pasif:'inactive', eg_asistan:'assistant', eg_kisi:'people', eg_gosterilecek_yok:'No students to show.', eg_sinif_yok:'No classes assigned to you.', eg_aktif_ogrenci:'active students', eg_birlikte:'with', eg_kapali:'closed', eg_kayitli_yok:'No enrolled students.', eg_saat_kisa:'h', eg_islendi:'completed', eg_islenmedi:'not yet', eg_ders_planla:'Schedule lesson', eg_aktif_paket_yok_ogr:'You have no students with an active private package.', eg_paketlerim:'My packages', eg_saat_kaldi:'hours left', eg_aktif_paket_yok:'No active package.', eg_planlanan:'Scheduled lessons', eg_planlanmis_yok:'No scheduled lessons.', eg_gecmis:'Past lessons', eg_ders_duzenle:'Edit lesson', eg_tarih:'Date', eg_saat:'Time', eg_sure:'Duration (hours)', eg_ders_not:'The lesson is linked to the student\'s active package. The studio deducts it from the package after the time has passed.', eg_tarih_saat_gir:'Enter date and time.', eg_ogrenci_sec:'Select a student.', eg_ders_kaydedildi:'Lesson saved', eg_ders_sil_aciklama:'The scheduled lesson will be deleted. Are you sure?', eg_ders_silindi:'Lesson deleted', eg_sifre_ilk_aciklama:'On first login you must set your own password (at least 6 characters, not the last 4 digits of your phone).', portal_devam_sifre:'Set a password to continue', portal_devam_aciklama:'On first login you need to set your own password. Your information appears after the password is set.', portal_bolum_yuklenemedi:'This section could not be loaded', portal_henuz_sinif_yok:'No class enrollment yet', portal_demo:'Demo account', portal_demo_sifre:'Password is not changed in demo mode', srv_ag_hata:'Could not reach the server. Check your internet connection or try again later.', srv_islem_basarisiz:'Request failed', srv_hatali_giris:'Phone number or password is incorrect.', srv_oturum:'Session expired. Please log in again.', srv_kayit_yok:'Record not found.', srv_eski_hatali:'Current password is incorrect.', srv_son4:'New password cannot be the last 4 digits of your phone number.', srv_once_sifre:'Please change your password first.', srv_mesaj_bos:'Message cannot be empty.', srv_mesaj_limit:'You have reached the message limit for today.', srv_yetkisiz:'Not authorized.', srv_sunucu:'Server error. Please try again.', srv_tarih_saat:'Date and time must be valid.', srv_sure:'Duration must be between 0.5 and 4 hours in half-hour steps.', srv_gecmis:'Lessons cannot be scheduled in the past.', srv_paket_yok:'This student has no active private package with you.', srv_cakisma:'You already have a lesson at this time.', srv_ders_yok:'Lesson not found.', srv_dusulmus:'A lesson already deducted from the package cannot be changed.', srv_kilit:'Too many failed attempts. Try again in {n} {b}.', srv_dk:'minutes', srv_sn:'seconds', egf_tel:'Phone (for instructor panel login)', egf_tel_not:'The first password is the last 4 digits of the phone; the instructor sets their own on first login.', egf_sifirla:'🔑 Reset instructor password', egf_sifirla_baslik:'Reset instructor password', egf_sifirla_acik:'\'s password will be reset to the last 4 digits of their phone and open sessions will be closed.', egf_sifirlandi:'Password reset', egf_tel_min:'Phone number must have at least 10 digits.', egf_tel_cakisma:'This phone is already used by another instructor.',
    topbar_sub:'Management Panel', sync_live:'Live', sync_saving:'Saving...',
    nav_anasayfa:'Home', nav_ogrenciler:'Students', nav_siniflar:'Classes', nav_ozel_k:'Private', nav_gelirgider_k:'Reports',
    nav_takvim:'Calendar', nav_yoklama:'Attendance', nav_odemeler:'Payments', nav_gelirgider:'Reports',
    lbl_aktif_ogrenci:'Active Students', lbl_kayit:'students enrolled in classes', kayit_coklu:'{n} in more than one class, {k} enrollments in total', toplam_lbl:'total', kirilim_sinif:'class only', kirilim_ozel:'private only', kirilim_ikisi:'class + private', kirilim_diger:'other', lbl_sinif:'Classes', lbl_aktif_sinif:'Active Classes',
    lbl_bu_ay_gelir:'Monthly Income', lbl_net:'Net', lbl_paket_yenileme:'Package renewals',
    drawer_ozel:'✦ Private Lessons', drawer_videolar:'🎬 Lesson Videos', drawer_yoklama:'✓ Attendance', nav_ozel:'Private Lessons',
    filter_aktif:'Active', filter_pasif:'Inactive', filter_hepsi:'All', og_seg_pasif:'Inactive', og_seg_aktif:'Active', og_seg_dondu:'Frozen', lbl_ogrenci_bir:'student', lbl_ogrenci_az:'students',
    siniftagore:'By Class', tumunugoster:'Show All', donuk_kisa:'Frozen', duzliste:'Flat List', temizle_btn:'Clear', og_adet_sfx:'students',
    sonEklenen:'Newest', ilkEklenen:'Oldest', sonPasif:'Last Inactive',
    ph_og_arama:'Name / phone', ph_si_arama:'Search class...',
    btn_duzenle:'✎ Edit', btn_sil:'Delete', btn_kaydet:'Save', btn_iptal:'Cancel',
    empty_ogrenci:'No students added yet.', empty_sinif:'No classes added yet.',
    no_result:'No results found', empty_ogrenci_pasif:'No inactive students',
    btn_detay:'Details', btn_duzenle_kisa:'Edit', lbl_ogrenci_kucuk:'students', sinifsiz:'No Class', tel_eksik_btn:'Students Missing a Phone Number', ozel_saat_baslik:'Private Package Hours', ders_dus_baslik:'Remove Lessons', tel_eksik_yok:'No students missing a phone number 🎉', tel_gecersiz_kisa:'invalid', numara_ekle:'Add number', rehberden_sec:'From contacts', rehber_desteklenmiyor:'This device/browser cannot open contacts (needs Android Chrome; iPhone is not supported). Open the student record and type the number manually?', rehber_acilamadi:'Could not open contacts', rehber_numara_yok:'The selected contact has no phone number.', rehber_kaydet_soru:'Save this number to the student?', rehber_baska_ogrenci:'This number is already saved on another student', tel_yok_kisa:'No phone', devamsiz_tab_pasif:'Inactive Students', wa_kampanya_etiket:'Inactive Student Campaign', wa_sablon_kampanya:'Campaign', tumunu_sec:'Select all', secililere_gonder:'Send to selected', pasif_ogrenci_yok:'No inactive students', wa_kuyruk_baslik:'Bulk WhatsApp Message', wa_kuyruk_aciklama:'WhatsApp cannot send automatically: a chat opens for each student and you tap Send. Then come back here for the next one.', wa_kuyruk_metin:'Message ({ad} changes per student)', wa_kuyruk_ac:'Open in WhatsApp and go next', wa_kuyruk_atla:'Skip this student', wa_kuyruk_siradaki:'Next', wa_kuyruk_bitti:'Queue complete', wa_kuyruk_numarasiz:'Skipped (no phone number)', ot_sol_serit:'Left stripe = instructor:', ot_kadin:'Female', ot_erkek:'Male', ot_asistan:'Assistant', og_dagilim_gor:'Details', ozel_aktif_paketsiz:'No active package', asistanlar:'Assistants', asistan_flag:'Assistant (not added to classes, no payments, not counted as active student; private lessons only)',
    sadece_ozel_ders:'Private Lessons Only',
    ozel_ders_icin_ogrenci_sec:'Select Student for Private Lesson', ogrenci_ara:'Search Student', ogrenci_ara_ph:'Search by name or phone...',
    btn_yeni_ozel:'＋ New Private Lesson',
    btn_yeni_sinif:'＋ New Class',
    btn_yeni_ogrenci:'＋ New Student',
    ogrenci_bulunamadi:'No matching student found.',
    ders_yapilan_baslik:'Completed lessons', ders_planli_baslik:'Planned (not yet done)', ders_planli_rozet:'Planned',
    okundu_yap:'Mark as read', okundu_yapildi:'Marked as read',
    tema_sistem:'System', tema_koyu:'Dark', tema_acik:'Light',
    ozel_ekle_ayrac:'— or —', yeni_ogrenci_ekle_btn:'＋ Add New Student',
    zaten_ozel_ders:'already has private lessons', sec_yonlendir:'select ›', eslesme_yok_yeni_devam:'No match found — you can continue with "Add New Student".',
    kayitli:'enrolled', badge_aktif:'active', tek:'drop-in', pasif_siniflar:'Closed Classes', sinif_kucuk_ders:'classes', kapali_sinif_etiket:'closed class',
    tarih_seciniz:'Select date', tatil_aciklama:'Add holidays when no classes are held — these days are excluded from attendance and lesson counts.', tatil_gunleri:'🎌 Holidays', ph_tatil_ad:'Description (e.g. Eid Holiday)', btn_tatil_ekle:'＋ Add Holiday',
    haftalik:'Weekly', aylik:'Monthly', bu_hafta:'This Week',
    btn_ogrenci_ekle:'＋ Add Student', btn_haftalik_takvim:'📅 Weekly Calendar',
    btn_sinif_playlist_ekle:'＋ Add Class / Playlist',
    yoklama_once_sinif:'Add a class first to take attendance', bugun:'Today', qr_tara:'Scan QR', tatil:'Holiday', ders_var:'Has class',
    gecmis:'History', geldi:'Present',
    ozel_bos:'No private lesson students yet.', ozel_bos_alt:'Tap the button above to add one.',
    saatlik_paket:'hour package', tamamlandi:'Completed', saat_kaldi:'hours left', saat_yapildi:'hours done',
    btn_paket_duzenle:'✎ Edit This Package and Instructors', henuz_paket_yok:'No package added yet',
    kart_render_hata:'there was a problem loading this card, please report it',
    btn_bilgi_duzenle:'✎ Edit Info', paket_hint:'Tap a package for details, deducting hours and assigning instructors ›',
    btn_yeni_paket:'＋ New Package',
    video:'video', henuz_video_yok:'No videos yet', yukleniyor:'Loading...',
    yeniden_eskiye:'Newest First', eskiden_yeniye:'Oldest First', playlist_bos:'No videos in this playlist yet.',
    videolar_yukleniyor:'Loading videos...', videolar_yuklenemedi:'Could not load videos. Check the Playlist ID and API key.',
    son_ders_geldi:'Last lesson reached', paket_bitti:'Finished', paket_bitti_baslik:'Package Finished', sure_doldu_baslik:'Time Expired', paket_bitti_kucuk:'finished', son_ders_kaldi:'Last lesson', son_ders_kucuk:'last lesson', son_ders_baslik:'Last Lesson Left', sure_doldu_kucuk:'expired', sure_doldu:'Expired', yarin_son_ders:'Last lesson tomorrow', gun_kaldi:'days left',
    ders:'lessons', odeme_al:'Take Payment', sureyegore:'By Time Left', acil:'urgent', yaklasiyor:'soon', bu_hafta_kucuk:'this week',
    son_ders_geldi_baslik:'Last Lesson Reached', gun_1_3_kaldi:'1–3 Days Left', gun_4_7_kaldi:'4–7 Days Left',
    yaklasan_yok:'No upcoming renewals', henuz_sinifa_eklenmedi:'Not added to a class yet', yeni_kayit:'New Enrollment',
    ilk_odeme:'First Payment', bekliyor:'Waiting', ilk_odeme_bekleniyor:'First payment pending', bu_ay_odeme_girilmedi:'No payment this month',
    bekleyen_odeme:'Pending Payments', ilk_odeme_kucuk:'first payment', bu_ay_bekliyor:'waiting this month',
    ilk_odeme_bekleniyor_baslik:'First Payment Pending', bu_ay_odeme_bekleniyor:'Payment Pending This Month',
    her_sey_yolunda:'All good!',
    odeme_bekleniyor:'Payment Pending', donduruldu:'Frozen', paket:'Package', henuz_odeme_yok:'No payment yet',
    aktife_al:'Activate', pasife_al:'Deactivate', sinifi_kapat:'Close Class', sinifi_ac:'Reopen Class', kapali_kisa:'closed', acilis_lbl:'Opened', hafta_lbl:'weeks', kapanis_lbl:'Closed', acilmadi_lbl:'not opened yet', ilk_odeme_lbl:'first payment week', ilk_yoklama_lbl:'first attendance', acilis_yok:'No opening date (no payments yet either; add it via Edit)', birlestir:'Merge', qr_yoklama:'QR Attendance', yoklama_gecmisi:'Attendance History',
    telefon_yok:'No phone', toplam:'total', qr_sifre:'QR & Password', henuz_odeme_kaydi_yok:'No payment records yet',
    kayitli_siniflar:'Enrolled Classes', ders_kaldi:'lessons left', bitis:'Ends', cikar:'Remove', kayitli_sinif_yok:'No enrolled classes',
    baska_sinifa_ekle:'Add to Another Class', btn_ekle:'Add',
    qr_kod_ozel_1:'This QR code is specific to', qr_kod_ozel_2:'.', qr_kod_ozel_3:'The student can scan it to mark their own attendance.',
    portal_sifresi:'Portal Password', sifre_sifirla_aciklama:'When you reset the student\'s password, the last 4 digits of their phone number become the password again. They must set a new password on next login.',
    sifreyi_sifirla:'Reset Password (Revert to Phone Number)', qr_olusturulamadi:'Could not generate QR',
    gg_not_sinif:'ℹ Class income is the money <b>received in that month</b> (by payment date). Rent is monthly. The assistant\'s share is booked as an expense in the month it is paid (when the 4-week period ends). The difference is money in minus money out that month.', gg_not_aylik:'ℹ️ Income is booked in the <b>month the payment is made</b> (cash received; a refund is deducted in the month it is refunded). Rent is monthly; the assistant\'s share is booked as an expense in the month it is paid (when the 4-week period ends).', gg_ay_devam_not:'● Month in progress: rent and practice are deducted in full at the start of the month, income arrives through the month. The net is final at month end.', gg_ay_devam_kisa:'● month in progress', gg_not_rapor:'ℹ️ Everything in this report is calculated by <b>calendar month</b>: income is the cash received that month, rent is monthly. The assistant\'s share is booked as an expense in the month the 4-week period is paid (periods start from the class opening date). The payment schedule is on the class card.', gg_alinan_odeme:'Payment received', kalan_tl:'{n} ₺ left', reten_birakan_yok:'no one left', reten_kisi_birakti:'{n} left', reten_hafta_n:'Week {n}',
    gelir_gider:'Income & Expense', aylik_gelir:'Monthly Income', gider_raporu:'Expense Report', sinif_detaylari:'Class Details', eg_ucret_var:'Unpaid instructor fee', eg_en_eski:'Oldest payment {n} days overdue', odeme_eksik_kisa:'left', eg_odeme_bugun:'Payment day is today',
    aylik_gelir_trendi:'Monthly Income Trend', egitmenler_giderler:'Instructors & Expenses', parametreler:'Parameters',
    odeme_bilgileri:'Payment Details', ogrenci_tutma_orani:'Student Retention Rate',
    acc_tema:'Theme', acc_guvenlik:'Security', acc_wa:'WhatsApp Templates', acc_yedek:'Backup',
    acc_excel:'Export to Excel', acc_pwa:'Install App', acc_veri:'Data Management', acc_yonetim:'Management', sube_yonetimi:'Branches', studyo_yonetimi:'Studios',
    cikis_yap:'→ Log Out',
    uygulamadan_cik:'Exit App', uygulamadan_cik_soru:'Do you want to close the app?',
    ios_install_banner_metin:'You can add this app to your Home Screen: tap Share ↑, then choose "Add to Home Screen".',
    lbl_ad:'First Name', lbl_soyad:'Last Name', lbl_telefon:'Phone', lbl_not:'Note', lbl_yontem:'Method', lbl_cinsiyet:'Gender',
    kadin:'Female', erkek:'Male',
    mevcut_sifre:'Current Password', mevcut_sifre_ph:'Current password', yeni_sifre:'New Password', en_az_6:'At least 6 characters',
    tekrar:'Confirm', tekrar_girin:'Re-enter', sifreyi_guncelle:'Update Password',
    degiskenler:'Variables', suresi_dolmus:'Expired', gun_3_icinde:'Within 3 Days',
    gun_4_7_hatirlatma:'4-7 Day Reminder', genel_mesaj:'General Message',
    json_yedek_indir:'↓ Download JSON Backup', yedekten_geri_yukle:'↑ Restore From Backup',
    yedek_hazirlaniyor:'Preparing...', yedek_indirildi:'Backup downloaded (all data included)',
    gecersiz_yedek:'Invalid or empty backup file.',
    yedekten_geri_yukle_baslik:'Restore From Backup',
    yedekten_geri_yukle_aciklama:'This backup contains {k} collections, {n} records in total. ALL current data will be deleted and replaced with the backup data. This cannot be undone. Are you sure?',
    yedek_geri_yuklendi:'Backup restored successfully! Reloading...', kaydedildi:'Saved',
    github_simdi_yedekle:'☁ Back Up to GitHub Now', github_token_sifirla:'🔑 Reset GitHub Token',
    yedek_otomatik_aciklama:'Runs automatically every night at 04:00. Tap to trigger manually.',
    excel_aciklama:'All tabs are downloaded in a single Excel file.', excel_indir:'Download Excel (.xlsx)',
    excel_icerik:'Contents: Students · Classes · Payments · Monthly Income · Private Lessons',
    pwa_yukle:'↓ Install (Android)', pwa_android:'⋮ menu → "Add to Home screen"', pwa_iphone:'Share ↑ → "Add to Home Screen"',
    sil_odemeler:'Delete All Payments', sil_ozel_paketler:'Delete All Private Packages', sil_ozel_ogrenciler:'Delete All Private Students',
    sil_siniflar:'Delete All Classes', sil_ogrenciler:'Delete All Students', tum_verileri_sifirla:'⚠ Reset All Data',
    ogrenci_birlestirme:'Merge Students',
    birlestirme_aciklama:'Moves private-lesson students into the same list as class students (links to an existing match by name/phone, or creates a new record if none found). No existing data is deleted, and this can be safely run again.',
    birlestir_btn_metni:'🔗 Merge Now', birlestiriliyor:'Merging...',
    birlestirme_onay:'Private-lesson students will be merged into the class student list. This cannot be undone (but no data is deleted, only moved). Continue?',
    birlestirilecek_kalmadi:'No private students left to merge — all already merged.',
    birlestirme_sonuc:'Merge complete!\n\n{e} students matched to existing records\n{y} new student records created\n{h} errors occurred',
    sinif_birlestir:'⇄ Merge Class', hedef_sinif:'Target Class (students move here)',
    birlestir_uyari:'⚠️ All active students in the source class are added to the target class.<br>Those already in the target class are skipped.<br>The source class is automatically closed.',
    kayit_islemleri:'Enrollment Actions', odeme_ekle:'Add Payment', aylik_paket:'Monthly Package', tek_ders:'Drop-in',
    lbl_ogrenci:'Student', lbl_tutar:'Amount (₺)', odeme_tarihi:'Payment Date',
    nakit:'Cash', kart:'Card', havale:'Bank Transfer', kapsanan_aylar:'Covered Months', bu_odeme_hangi_ay:'Which month(s) is this payment for?',
    bu_odemeyi_sil:'Cancel This Payment', odeme_gecmisi:'Payment History',
    not_istege_bagli:'Note (optional)', bu_ogrenciyi_sil:'Delete This Student',
    sadece_ozel_ders_flag:'Private-lesson-only student (not in a class, exclude from pending payments list)',
    sinif_adi:'Class Name', egitmen:'Instructor', secin:'— Select —', aylik_kira:'Monthly Rent (₺)',
    asistan_pay_orani:'Assistant Share (%)', asistan_pay_aciklama:'This percentage of that month\'s income is paid to the assistant instructor.',
    gun:'Day', pazartesi:'Monday', sali:'Tuesday', carsamba:'Wednesday', persembe:'Thursday', cuma:'Friday', cumartesi:'Saturday', pazar:'Sunday',
    saat:'Time', paket_ucreti_4h:'4-Week Package Fee (₺)', tek_ders_ucreti:'Drop-in Fee (₺)',
    ogrenci_tutma_orani_ikon:'📉 Student Retention Rate', aylik_gelir_ikon:'📊 Monthly Income', gider_raporu_ikon:'💰 Expense Report',
    aylik_gelir_trendi_ikon:'📈 Monthly Income Trend', egitmenler_giderler_ikon:'👨‍🏫 Instructors & Expenses',
    odeme_bilgileri_ikon:'🏦 Payment Details', odeme_bilgi_aciklama:'Payment details shown on the student portal.',
    ad_soyad_hesap:'Full Name (Account Holder)', banka_adi:'Bank Name', qr_kod_gorseli:'QR Code Image',
    qr_gorsel_sec:'📷 Choose QR Image', qr_gorseli_kaldir:'✕ Remove QR Image',
    grup:'Group', odeme:'payment(s)', brut:'Gross',
    genel_tutma_orani:'Overall Retention Rate', birakmis:'left', sinif_bazinda:'By Class', egf_sil_sahip:'Only the business owner can delete an instructor.', egf_ozel_pct:'Private lesson share (%)', eg_ozel_payim:'My private lesson share', eg_paket_tutari:'Package amount', egf_ozel_pct_not:'The percentage of the private lesson package amount the instructor receives; the rest is studio profit. Head instructors are always 100%. If left empty, no share is calculated.', ozel_egitmen_paylari:'Private lesson instructor shares', paket_tutari:'Package amount', studyo_kari:'Studio profit', kapali_siniflar:'Closed Classes', kapali_sinif_yok:'No closed classes',
    devam:'continuing', donduruldu_kucuk:'frozen', ayrilmis:'left',
    bu_ay_brut:'This month gross', bu_ay_net:'This month net', aylik_ort:'Monthly avg. gross', ay_12_top:'12-month total gross', aylik_ort_net:'Monthly avg. net', ay_12_top_net:'12-month total net',
    brut_gelir:'Gross Income', net_gelir:'Net Income',
    egitmenler:'Instructors', bas_egitmen:'Head Instructor', asistan_egitmen:'Assistant Instructor', henuz_egitmen_yok:'No instructors added yet.',
    egitmen_ekle:'Add Instructor', ayarlar_kaydedildi:'Settings saved', egitmeni_duzenle:'Edit Instructor', yeni_egitmen:'New Instructor',
    ad_soyad:'Full Name', ad_zorunlu:'Name is required.', egitmen_kaydedildi:'Instructor saved',
    egitmeni_sil:'Delete Instructor', egitmen_silinecek:'will be deleted. Their link to classes will not be removed.',
    gelir:'Income', grup_dersler:'Group Classes', ozel_dersler:'Private Lessons', toplam_gelir:'Total Income',
    giderler:'Expenses', toplam_kira:'Total Rent', asistan_odemeleri:'Assistant Payments', toplam_gider:'Total Expense',
    kari:'Profit', stuydo_kari:'Studio Profit', kendi_siniflari:'Own classes: Income − Rent − Assistant',
    kira_yetmedi_uyari:'⚠ Assistant was not paid this month because rent could not be covered',
    kira_oncelik_notu:'ℹ Rent + practice share ({gider} ₺) exceeds this period\'s income ({tutar} ₺) by {fark} ₺, so the share shows 0 ₺.',
    kira_oncelik_notu_esit:'ℹ Rent + practice share ({gider} ₺) takes all of this period\'s income ({tutar} ₺), so the share shows 0 ₺.',
    net_kar:'Net Profit', toplam_gelir_kira_asistan:'Total Income − Rent − Assistant',
    payi:'share', kira:'Rent', bu_ay_kayit_yok:'No records for this month.',
    egitmen_eklenmemis_uyari:'⚠ No instructors added. Add instructors in "Instructors" and assign them to classes.',
    cikis:'→ Log Out', bilgilerim:'My Info', katilim:'Attendance', ogrenci_notlari:'Student Notes',
    iletisim:'Contact', kayitli_siniflar_p:'Enrolled Classes', tek_ders:'Drop-in', henuz_sinif_kaydi_yok:'No class enrollment yet',
    ogretmen_notu:'Instructor Note', sifre_degistir:'Change Password',
    odeme_yapin:'Make a Payment', qr_indir:'Download QR', kopyala:'Copy', kopyalandi:'Copied', iban_kopyala:'Copy IBAN',
    toplam_odeme:'Total Payments', kayit:'records',
    son_30_gun_katilim:'Attendance in last 30 days', ders_katilimi:'lesson attendances', son_katilimlar:'Recent Attendance',
    egitime_not_gonder:'Send a Note to the Instructor', not_gonder_aciklama:'You can share thoughts, suggestions, or questions about the lesson.',
    mesajiniz:'Your Message', mesajinizi_yazin:'Type your message here...', gonder:'Send', gonderilen_notlar:'Sent Notes',
    mesaj_bos_olamaz:'Message cannot be empty.', gonderiliyor:'Sending...', notunuz_iletildi:'Your note was sent', gonderilemedi:'Could not send',
    ilk_giris_mesaj:'This is your first login! Please set a new password instead of the last 4 digits of your phone.',
    yeni_sifre_gir_mesaj:'Enter your new password (at least 6 characters).', sifre_belirle:'Set Password',
    en_az_6_uyari:'Must be at least 6 characters.', sifreler_eslesmiyor:'Passwords do not match.', sifre_guncellendi:'Password updated',
    henuz_not_gonderilmedi:'No notes sent yet', yeni:'New',
    kayitli_sinif_yok:'No enrolled classes', katildim:'Attended', gelecek:'Upcoming',
    yonetim_paneli:'Management Panel', yonetici:'Admin', nav_ogrenciler_tekil:'Student', lbl_sifre:'Password',
    sifreyi_girin:'Enter password', beni_hatirla:'Remember me', giris_yap:'Log In',
    telefon_no:'Phone Number', sifreniz_ph:'Your password (first login: last 4 digits)', ogrenci_girisi:'Student Login',
    hatali_sifre:'Incorrect password, try again.', ogrenci_portali:'Student Portal',
    portal_onizleme:'🎯 Portal Preview', demo_aciklama:'Pick a student to view the portal through their eyes, or open it in demo mode.',
    ogrenci_ara:'Search student...', son_odemeler:'Recent Payments', son_1_hafta:'Last Week', son_1_ay:'Last Month', tumu:'All',
    gecti:'Past', tatil_gunu_eklenmedi:'No holidays added', bu_donemde_odeme_yok:'No payments in this period',
    demo_mod:'Demo Mode', gercek_veri_yok:'No real data', sinif_yok:'No class',
    hepsi_odedi:'Everyone paid', bu_gun_ders_yok:'No lessons today', son_12_ay_grup_ozel:'Last 12 months · Group + Private lessons',
    once_sinif_ekle:'Add a class or private student first', odendi:'Paid', aktif_paket_yok:'No active package', bitti:'Finished', derse_git:'Go to Lesson',
    odeme_duzenle:'Edit Payment', ogrenci_duzenle:'Edit Student', yeni_ogrenci:'New Student',
    sinifi_duzenle:'Edit Class', yeni_sinif:'New Class', sinif_playlist_ekle_baslik:'Add Class / Playlist',
    ozel_ders_ogrencisi:'Private Lesson Student', paketi_duzenle:'Edit Package', yeni_paket:'New Package',
    paketi_sil:'Delete Package', paket_sil_aciklama:'This package and all lesson records linked to it will be permanently deleted. Its income will also be automatically removed from income reports. This cannot be undone.',
    bugune_don:'Back to Today', bu_gun_tatil:'Holiday today', yoklama_henuz_alinmadi:'Not taken yet',
    yoklama_al_aciklama:'Check the students who attended, then tap Take Attendance.',
    sinifta_aktif_ogrenci_yok:'No active students in this class.', yoklama_al_buton:'Take Attendance',
    yoklama_kaydedildi:'Attendance saved', katildi_kucuk:'attended',
    duzenle:'Edit', yoklama_alindi_aciklama:'Attendance has been taken for this class. Tap a student to see their attendance history, or use the button below to edit.',
    devamsiz_ogrenciler:'🚩 Absent Students', iki_hafta_ustuste:'2 Weeks in a Row', uc_hafta_ustuste:'3+ Weeks',
    devamsiz_ogrenci_yok:'No absent students in this category 🎉',
    wa_mesaj_gonder:'WhatsApp Message', wa_sablon_genel:'General', wa_sablon_hatirla:'Reminder', wa_sablon_yakin:'Expiring Soon', wa_sablon_doldu:'Package Expired', wa_gonder:'Send on WhatsApp',
    ogrenci_gecmisi:'📜 Student History', gecmis_kaydi_yok:'No history recorded yet.',
    olay_giris:'Joined class', olay_cikis:'Removed from class', olay_dondur:'Enrollment frozen', olay_coz:'Freeze lifted',
    olay_genel_aktif:'Student activated', olay_genel_pasif:'Student deactivated',
    olay_ad_degisti_og:'Name changed', olay_soyad_degisti_og:'Surname changed', olay_tel_degisti:'Phone changed', olay_cinsiyet_degisti:'Gender changed', olay_ogrenci_eklendi:'New student added', bld_odemeler:'Payments', bld_ogrenciler:'Students', bld_yok:'No new notifications', bld_ekleyen:'by', onay_pop_baslik:'Sent for approval', onay_pop_desc:'Your request was sent to another manager for approval. You can follow its status from the bell icon.', onay_pop_tamam:'OK', onay_i_sube_ayar:'Branch change request', onay_i_studyo_ayar:'Studio change request', onay_i_ozel_studyo_ayar:'Private studio change request', olay_ozel_ders_silindi:'Private lesson deleted', onay_i_sinif_cikar:'Remove-from-class request', onay_i_sinif_duzenle:'Class edit request', onay_i_sinif_birlestir:'Class merge request', onay_i_ogrenci_tasi:'Student transfer request', onay_i_ogrenci_pasif:'Student deactivation request', onay_i_sinif_kapat:'Class closing request', onay_i_sinif_ac:'Class reopening request', onay_i_egitmen_duzenle:'Instructor edit request', onay_i_gider_ayar:'Rent/expense setting change request', onay_i_ozel_paket_sil:'Private package deletion request', onay_i_ozel_odeme_duzenle:'Private payment edit request', onay_i_ozel_odeme_sil:'Private payment deletion request', onay_gonderilecek:'This action will be sent for approval.', onay_sube_farkli:'This request belongs to another branch. Switch branch and try again:', onay_tumu:'Show full history', olay_ozel_paket_silindi:'Private package deleted', olay_ozel_paket_esitlendi:'Package hours synced with lessons', olay_ozel_odeme_eklendi:'Private payment added', olay_ozel_odeme_duzenlendi:'Private payment edited', olay_ozel_odeme_silindi:'Private payment deleted', olay_hak_degisti:'Lesson credit changed', olay_sinif_birlesti:'Class merged', olay_ders_iptal:'Lesson cancelled', olay_odeme_eklendi:'Payment added', olay_odeme_duzenlendi:'Payment edited', olay_odeme_silindi:'Payment deleted', olay_odeme_red:'Payment change request rejected', olay_odeme_iade:'Payment refund', bildirimler_baslik:'Notifications', onay_bildirimleri:'Approvals', onay_yok:'Nothing waiting for approval', onay_duzenleme_talebi:'Payment edit request', onay_silme_talebi:'Payment cancel request', onay_isteyen:'Requested by', onay_onaylayan:'Approved by', onay_onayla:'Approve', onay_reddet:'Reject', onay_geri_cek:'Cancel Request', onay_benim_bekleyen:'My Requests Awaiting Approval', onay_kendi:'Your own request; waiting for another manager to approve', onay_gonderildi:'Your request was sent for approval ✓', onay_baslik:'Send for Approval', onay_duzenle_desc:'Your change request will be sent for approval.', onay_sil_desc:'Your payment deletion request will be sent for approval.', onay_zaten:'There is already a pending request for this payment.', onay_degisiklik_yok:'Nothing was changed.', onay_kendi_yasak:'You cannot approve your own request.', onay_gecersiz:'The payment changed or was deleted after the request; the request is void.', onay_ok_uygulandi:'Request approved and applied ✓', onay_red_ok:'Request rejected', onay_geri_ok:'Request cancelled', onay_bekleyenler:'Pending Approvals',onay_bekleyen_yok:'You have no requests awaiting approval',onay_gecmisi:'Approval History',onay_gecmisi_yok:'No completed approvals yet',onay_son:'Recently resolved requests', onay_d_onaylandi:'Approved', onay_d_reddedildi:'Rejected', onay_d_geri_cekildi:'Cancelled', onay_d_gecersiz:'Void', onay_a_ogrenci:'Student', onay_a_sinif:'Class', onay_a_tutar:'Amount', onay_a_tarih:'Date', onay_a_yontem:'Method', onay_a_aylar:'Periods', onay_a_not:'Note',
    onay_a_odtip:'Payment type', onay_a_hediye:'Gift', onay_a_hasta:'Sick (With Report)', onay_a_adet:'Lessons', sinif_gecmisi:'📜 Class History',
    olay_ad_degisti:'Class name changed', olay_gun_degisti:'Class day changed', olay_saat_degisti:'Class time changed',
    olay_egitmen_degisti:'Instructor changed', olay_kira_degisti:'Rent amount changed',
    olay_paket_ucreti_degisti:'Package fee changed', olay_tekders_ucreti_degisti:'Drop-in fee changed',
    olay_sinif_pasif:'Class closed', olay_sinif_aktif:'Class reopened',
    kontrol_ediliyor:'Checking...', kamera_baslatiliyor:'Starting camera...', qr_kamera_tutun:'Point the camera at the QR code',
    kamera_erisim_yok:'Could not access camera', qr_kod_gecersiz:'This code is not valid',
    merhaba:'Hello', tel_sifre_zorunlu:'Phone and password are required.', hata:'Error',
    dersi_sil:'Delete Lesson', ders_sil_aciklama:'This planned lesson will be deleted.',
    ders_sil_saat_geri:'This lesson was already deducted from the package — deleting it will restore that hour to the package.',
    dersler:'Lessons', henuz_ders_yok:'No lessons recorded for this package yet.', takvimden:'from calendar', saat_dus_ekle:'Deduct/Add Hours',
    paket_bitti_uyari:'This package is finished — no hours left to deduct. Add more hours or open a new package to continue.',
    ekle:'Add', dus:'Deduct', aktif_paket_olmadan_ders_engel:'This student has no active package — a lesson cannot be scheduled. Add a package first.',
    wa_numara_yok:'This student has no phone number on file, so WhatsApp can\'t be opened. Add a phone number in the student\'s info.',
    wa_format_gecersiz:'The phone number on file isn\'t in a format WhatsApp can use, so it can\'t be opened. Please check and fix the number:',
    ozel_ders_studyo_kirasi:'Private Lesson Studio Rent',
    ozel_kira_aciklama:'The shared monthly rent paid for the studio where head instructors give private lessons. This amount is deducted once per month regardless of how many head instructors there are.',
    aylik_ortak_kira:'Shared Monthly Rent (₺)', nin_ozel_dersleri:'{ad}\'s Private Lessons', atanmamis_ozel_dersler:'Unassigned Private Lessons',
  },
  ru:{
    eg_bu_donem_pay:'Этот период',
    eg_gelir:'Доход', eg_gelirim:'Мой доход (доля за период)', eg_bu_donem:'Этот период', eg_donem_sonra:'периода вперёд', eg_donem_once:'периода назад', eg_toplam_payim:'Ваша общая доля', eg_donem:'Период', eg_gelir_yok:'Данные о доходе пока не готовы. Они обновляются при открытии приложения студии.', eg_tahmini:'Будущий период: рассчитано по полученным платежам, может измениться.', eg_gelir_not:'Показана только ваша доля по вашим группам. Суммы рассчитывает студия.', eg_son_guncelleme:'Обновлено',
    eg_yoklama_alindi:'Посещаемость за это занятие отмечена. Чтобы изменить, используйте кнопку ниже.', eg_yoklama:'Посещаемость', eg_yoklama_yok:'Нет занятий для отметки посещаемости.', eg_yoklama_not:'Можно отмечать посещаемость за сегодня и прошлые недели; будущие даты недоступны.', eg_kaydeden:'Записал', eg_yonetici:'Админ', eg_egitmen_k:'Преподаватель', eg_geri:'Назад', 
    as_tab:'Ассистент', as_kullanici:'Имя пользователя', as_kullanici_ph:'Ваше имя пользователя', as_panel:'Панель ассистента', asistanlar:'Ассистенты',
    eg_tab:'Преподаватель', eg_odendi:'Выплачено', eg_odeme_bekliyor:'Ожидает выплаты', eg_odeme_gunu:'День выплаты', eg_fark_baslik:'Сумма изменилась после выплаты', eg_odenen:'выплачено', eg_simdi:'сейчас', eg_fark_eksik:'Недоплачено {n}, будет добавлено к следующей выплате.', eg_fark_fazla:'Переплачено {n}, будет вычтено из следующей выплаты.', eg_panel:'Панель преподавателя', eg_giris_btn:'Вход для преподавателя', eg_giris_basarisiz:'Не удалось войти.', eg_tel_ph:'Ваш номер телефона', eg_cikis:'Выйти', eg_ogrencilerim:'Мои ученики', eg_siniflarim:'Мои группы', eg_ozel_plan:'Планирование индивидуальных уроков', eg_ara:'Поиск учеников', eg_hepsi:'Все', eg_aktif_c:'Активные', eg_pasif_c:'Неактивные', eg_aktif:'активен', eg_pasif:'неактивен', eg_asistan:'ассистент', eg_kisi:'чел.', eg_gosterilecek_yok:'Нет учеников для показа.', eg_sinif_yok:'Вам не назначено групп.', eg_aktif_ogrenci:'активных учеников', eg_birlikte:'вместе с', eg_kapali:'закрыта', eg_kayitli_yok:'Нет записанных учеников.', eg_saat_kisa:'ч', eg_islendi:'проведён', eg_islenmedi:'не проведён', eg_ders_planla:'Запланировать урок', eg_aktif_paket_yok_ogr:'Нет учеников с активным пакетом индивидуальных уроков.', eg_paketlerim:'Мои пакеты', eg_saat_kaldi:'ч осталось', eg_aktif_paket_yok:'Нет активных пакетов.', eg_planlanan:'Запланированные уроки', eg_planlanmis_yok:'Нет запланированных уроков.', eg_gecmis:'Прошедшие уроки', eg_ders_duzenle:'Изменить урок', eg_tarih:'Дата', eg_saat:'Время', eg_sure:'Длительность (ч)', eg_ders_not:'Урок привязывается к активному пакету ученика. После прошедшего времени студия списывает его с пакета.', eg_tarih_saat_gir:'Введите дату и время.', eg_ogrenci_sec:'Выберите ученика.', eg_ders_kaydedildi:'Урок сохранён', eg_ders_sil_aciklama:'Запланированный урок будет удалён. Вы уверены?', eg_ders_silindi:'Урок удалён', eg_sifre_ilk_aciklama:'При первом входе нужно задать свой пароль (минимум 6 символов, не последние 4 цифры телефона).', portal_devam_sifre:'Задайте пароль, чтобы продолжить', portal_devam_aciklama:'При первом входе нужно задать свой пароль. Ваши данные появятся после этого.', portal_bolum_yuklenemedi:'Не удалось загрузить раздел', portal_henuz_sinif_yok:'Пока нет записи в группы', portal_demo:'Демо-аккаунт', portal_demo_sifre:'В демо-режиме пароль не меняется', srv_ag_hata:'Не удалось связаться с сервером. Проверьте интернет или повторите позже.', srv_islem_basarisiz:'Операция не выполнена', srv_hatali_giris:'Неверный номер телефона или пароль.', srv_oturum:'Сеанс истёк. Войдите снова.', srv_kayit_yok:'Запись не найдена.', srv_eski_hatali:'Текущий пароль неверен.', srv_son4:'Новый пароль не может быть последними 4 цифрами телефона.', srv_once_sifre:'Сначала смените пароль.', srv_mesaj_bos:'Сообщение не может быть пустым.', srv_mesaj_limit:'Вы достигли лимита сообщений на сегодня.', srv_sunucu:'Ошибка сервера. Повторите попытку.', srv_tarih_saat:'Укажите корректные дату и время.', srv_sure:'Длительность — от 0,5 до 4 часов с шагом в полчаса.', srv_gecmis:'Нельзя планировать урок в прошлом.', srv_paket_yok:'У этого ученика нет активного пакета с вами.', srv_cakisma:'В это время у вас уже есть урок.', srv_ders_yok:'Урок не найден.', srv_dusulmus:'Урок, уже списанный с пакета, изменить нельзя.', srv_kilit:'Слишком много неудачных попыток. Повторите через {n} {b}.', srv_dk:'мин', srv_sn:'сек', egf_tel:'Телефон (для входа в панель преподавателя)', egf_tel_not:'Первый пароль — последние 4 цифры телефона; при первом входе преподаватель задаёт свой.', egf_sifirla:'🔑 Сбросить пароль преподавателя', egf_sifirla_baslik:'Сбросить пароль преподавателя', egf_sifirla_acik:': пароль будет сброшен на последние 4 цифры телефона, открытые сеансы закроются.', egf_sifirlandi:'Пароль сброшен', egf_tel_min:'Номер телефона — не менее 10 цифр.', egf_tel_cakisma:'Этот телефон уже указан у другого преподавателя.', srv_yetkisiz:'Нет доступа.',
    topbar_sub:'Панель управления', sync_live:'В сети', sync_saving:'Сохранение...',
    nav_anasayfa:'Главная', nav_ogrenciler:'Ученики', nav_siniflar:'Группы', nav_ozel_k:'Частные', nav_gelirgider_k:'Отчёты',
    nav_takvim:'Календарь', nav_yoklama:'Посещаемость', nav_odemeler:'Платежи', nav_gelirgider:'Отчёты',
    lbl_aktif_ogrenci:'Активные ученики', lbl_kayit:'учеников в группах', kayit_coklu:'{n} в нескольких группах, всего записей: {k}', toplam_lbl:'всего', kirilim_sinif:'только группа', kirilim_ozel:'только индивид.', kirilim_ikisi:'группа + индивид.', kirilim_diger:'другие', lbl_sinif:'Групп', lbl_aktif_sinif:'Актив. группы',
    lbl_bu_ay_gelir:'Доход мес.', lbl_net:'Чистыми', lbl_paket_yenileme:'Обновление пакетов',
    drawer_ozel:'✦ Частные уроки', drawer_videolar:'🎬 Видео уроков', drawer_yoklama:'✓ Посещаемость', nav_ozel:'Частные уроки',
    filter_aktif:'Активные', filter_pasif:'Неактивные', filter_hepsi:'Все', og_seg_pasif:'Неакт.', og_seg_aktif:'Актив.', og_seg_dondu:'Замор.', lbl_ogrenci_bir:'ученик', lbl_ogrenci_az:'ученика',
    siniftagore:'По группам', tumunugoster:'Показать всех', donuk_kisa:'Заморож.', duzliste:'Списком', temizle_btn:'Сбросить', og_adet_sfx:'уч.',
    sonEklenen:'Новые', ilkEklenen:'Старые', sonPasif:'Неактивные',
    ph_og_arama:'Имя / телефон', ph_si_arama:'Поиск группы...',
    btn_duzenle:'✎ Изменить', btn_sil:'Удалить', btn_kaydet:'Сохранить', btn_iptal:'Отмена',
    empty_ogrenci:'Учеников пока нет.', empty_sinif:'Групп пока нет.',
    no_result:'Результат не найден', empty_ogrenci_pasif:'Нет неактивных учеников',
    btn_detay:'Детали', btn_duzenle_kisa:'Изменить', lbl_ogrenci_kucuk:'учеников', sinifsiz:'Без группы', tel_eksik_btn:'Ученики без номера', ozel_saat_baslik:'Часы частных пакетов', ders_dus_baslik:'Списание уроков', tel_eksik_yok:'Нет учеников без номера 🎉', tel_gecersiz_kisa:'неверный', numara_ekle:'Добавить номер', rehberden_sec:'Из контактов', rehber_desteklenmiyor:'Это устройство/браузер не может открыть контакты (нужен Android Chrome; iPhone не поддерживается). Открыть карточку ученика и ввести номер вручную?', rehber_acilamadi:'Не удалось открыть контакты', rehber_numara_yok:'У выбранного контакта нет номера.', rehber_kaydet_soru:'Сохранить этот номер ученику?', rehber_baska_ogrenci:'Этот номер уже сохранён у другого ученика', tel_yok_kisa:'Нет телефона', devamsiz_tab_pasif:'Неактивные', wa_kampanya_etiket:'Кампания для неактивных', wa_sablon_kampanya:'Кампания', tumunu_sec:'Выбрать всех', secililere_gonder:'Отправить выбранным', pasif_ogrenci_yok:'Нет неактивных учеников', wa_kuyruk_baslik:'Массовое сообщение WhatsApp', wa_kuyruk_aciklama:'WhatsApp не отправляет автоматически: для каждого ученика открывается чат, вы нажимаете «Отправить». Затем возвращайтесь за следующим.', wa_kuyruk_metin:'Сообщение ({ad} меняется для каждого)', wa_kuyruk_ac:'Открыть в WhatsApp и перейти к следующему', wa_kuyruk_atla:'Пропустить ученика', wa_kuyruk_siradaki:'Далее', wa_kuyruk_bitti:'Очередь завершена', wa_kuyruk_numarasiz:'Пропущены (нет номера)', ot_sol_serit:'Полоса слева = тренер:', ot_kadin:'Женщина', ot_erkek:'Мужчина', ot_asistan:'Ассистент', og_dagilim_gor:'Детали', ozel_aktif_paketsiz:'Без активного пакета', asistanlar:'Ассистенты', asistan_flag:'Ассистент (не добавляется в группы, без оплаты, не считается активным учеником; только индивидуальные занятия)',
    sadece_ozel_ders:'Только частные уроки',
    ozel_ders_icin_ogrenci_sec:'Выбрать ученика для частного урока', ogrenci_ara:'Поиск ученика', ogrenci_ara_ph:'Поиск по имени или телефону...',
    btn_yeni_ozel:'＋ Новый урок',
    btn_yeni_sinif:'＋ Новый класс',
    btn_yeni_ogrenci:'＋ Новый ученик',
    ogrenci_bulunamadi:'Ученик не найден.',
    ders_yapilan_baslik:'Проведённые занятия', ders_planli_baslik:'Запланированные (ещё не проведены)', ders_planli_rozet:'План',
    okundu_yap:'Отметить прочитанным', okundu_yapildi:'Отмечено прочитанным',
    tema_sistem:'Система', tema_koyu:'Тёмная', tema_acik:'Светлая',
    ozel_ekle_ayrac:'— или —', yeni_ogrenci_ekle_btn:'＋ Добавить нового ученика',
    zaten_ozel_ders:'уже посещает частные уроки', sec_yonlendir:'выбрать ›', eslesme_yok_yeni_devam:'Совпадений не найдено — можно продолжить через "Добавить нового ученика".',
    kayitli:'записано', badge_aktif:'актив.', tek:'разовое', pasif_siniflar:'Закрытые группы', sinif_kucuk_ders:'групп', kapali_sinif_etiket:'закрыта',
    tarih_seciniz:'Выберите дату', tatil_aciklama:'Добавьте праздничные дни без занятий — они не учитываются в посещаемости и подсчёте уроков.', tatil_gunleri:'🎌 Праздничные дни', ph_tatil_ad:'Описание (напр. Ураза-байрам)', btn_tatil_ekle:'＋ Добавить праздник',
    haftalik:'Неделя', aylik:'Месяц', bu_hafta:'Эта неделя',
    btn_ogrenci_ekle:'＋ Добавить ученика', btn_haftalik_takvim:'📅 Недельный календарь',
    btn_sinif_playlist_ekle:'＋ Добавить группу / плейлист',
    yoklama_once_sinif:'Сначала добавьте группу для отметки посещаемости', bugun:'Сегодня', qr_tara:'Сканировать QR', tatil:'Праздник', ders_var:'Есть занятие',
    gecmis:'История', geldi:'Пришёл',
    ozel_bos:'Учеников на частные уроки пока нет.', ozel_bos_alt:'Нажмите кнопку выше, чтобы добавить.',
    saatlik_paket:'ч. пакет', tamamlandi:'Завершено', saat_kaldi:'ч. осталось', saat_yapildi:'ч. проведено',
    btn_paket_duzenle:'✎ Изменить пакет и преподавателей', henuz_paket_yok:'Пакетов пока нет',
    kart_render_hata:'возникла проблема при загрузке карточки, сообщите об этом',
    btn_bilgi_duzenle:'✎ Изменить данные', paket_hint:'Нажмите на пакет для деталей, списания часов и назначения преподавателя ›',
    btn_yeni_paket:'＋ Новый пакет',
    video:'видео', henuz_video_yok:'Видео пока нет', yukleniyor:'Загрузка...',
    yeniden_eskiye:'Сначала новые', eskiden_yeniye:'Сначала старые', playlist_bos:'В этом плейлисте пока нет видео.',
    videolar_yukleniyor:'Загрузка видео...', videolar_yuklenemedi:'Не удалось загрузить видео. Проверьте Playlist ID и API ключ.',
    son_ders_geldi:'Последний урок наступил', paket_bitti:'Закончен', paket_bitti_baslik:'Пакет закончился', sure_doldu_baslik:'Срок истёк', paket_bitti_kucuk:'закончили', son_ders_kaldi:'Последний урок', son_ders_kucuk:'посл. урок', son_ders_baslik:'Остался последний урок', sure_doldu_kucuk:'просрочили', sure_doldu:'Срок истёк', yarin_son_ders:'Последний урок завтра', gun_kaldi:'дн. осталось',
    ders:'уроков', odeme_al:'Принять оплату', sureyegore:'По сроку', acil:'срочно', yaklasiyor:'скоро', bu_hafta_kucuk:'на этой неделе',
    son_ders_geldi_baslik:'Последний урок наступил', gun_1_3_kaldi:'1–3 дня осталось', gun_4_7_kaldi:'4–7 дней осталось',
    yaklasan_yok:'Нет предстоящих продлений', henuz_sinifa_eklenmedi:'Ещё не добавлен в группу', yeni_kayit:'Новая запись',
    ilk_odeme:'Первый платёж', bekliyor:'Ожидает', ilk_odeme_bekleniyor:'Ожидается первый платёж', bu_ay_odeme_girilmedi:'Нет платежа за этот месяц',
    bekleyen_odeme:'Ожидающие платежи', ilk_odeme_kucuk:'первый платёж', bu_ay_bekliyor:'ожидает в этом месяце',
    ilk_odeme_bekleniyor_baslik:'Ожидается первый платёж', bu_ay_odeme_bekleniyor:'Ожидается платёж в этом месяце',
    her_sey_yolunda:'Всё в порядке!',
    odeme_bekleniyor:'Ожидается оплата', donduruldu:'Заморожено', paket:'Пакет', henuz_odeme_yok:'Оплаты пока нет',
    aktife_al:'Активировать', pasife_al:'Деактивировать', sinifi_kapat:'Закрыть группу', sinifi_ac:'Открыть группу снова', kapali_kisa:'закр.', acilis_lbl:'Открыта', hafta_lbl:'нед.', kapanis_lbl:'Закрыта', acilmadi_lbl:'ещё не открыта', ilk_odeme_lbl:'неделя первой оплаты', ilk_yoklama_lbl:'первая отметка посещения', acilis_yok:'Нет даты открытия (оплат тоже пока нет; укажите через «Изменить»)', birlestir:'Объединить', qr_yoklama:'QR посещаемость', yoklama_gecmisi:'История посещений',
    telefon_yok:'Нет телефона', toplam:'всего', qr_sifre:'QR и пароль', henuz_odeme_kaydi_yok:'Платежей пока нет',
    kayitli_siniflar:'Записанные группы', ders_kaldi:'уроков осталось', bitis:'Окончание', cikar:'Удалить', kayitli_sinif_yok:'Нет записанных групп',
    baska_sinifa_ekle:'Добавить в другую группу', btn_ekle:'Добавить',
    qr_kod_ozel_1:'Этот QR-код предназначен для', qr_kod_ozel_2:'.', qr_kod_ozel_3:'Ученик может отсканировать его, чтобы отметить свою посещаемость.',
    portal_sifresi:'Пароль портала', sifre_sifirla_aciklama:'При сбросе пароля последние 4 цифры номера телефона снова станут паролем. Ученику нужно будет задать новый пароль при следующем входе.',
    sifreyi_sifirla:'Сбросить пароль (вернуть к номеру телефона)', qr_olusturulamadi:'Не удалось создать QR',
    gg_not_sinif:'ℹ Доход группы — это деньги, <b>поступившие в кассу за месяц</b> (по дате платежа). Аренда ежемесячная. Доля ассистента записывается в расход в месяц выплаты (когда заканчивается 4-недельный период). Разница — это поступившие за месяц деньги минус ушедшие.', gg_not_aylik:'ℹ️ Доход записывается в <b>месяц платежа</b> (деньги, поступившие в кассу; возврат вычитается в месяц возврата). Аренда ежемесячная; доля ассистента записывается в расход в месяц выплаты (когда заканчивается 4-недельный период).', gg_ay_devam_not:'● Месяц продолжается: аренда и практика списаны полностью в начале месяца, доход поступает в течение месяца. Итог станет ясен в конце месяца.', gg_ay_devam_kisa:'● месяц идёт', gg_not_rapor:'ℹ️ Все в этом отчёте считается по <b>календарному месяцу</b>: доход — деньги, поступившие за месяц, аренда ежемесячная. Доля ассистента записывается в расход в месяц оплаты 4-недельного периода (периоды отсчитываются от даты открытия группы). График оплат — в карточке группы.', gg_alinan_odeme:'Полученные платежи', kalan_tl:'Осталось {n} ₺', reten_birakan_yok:'никто не ушёл', reten_kisi_birakti:'ушли: {n}', reten_hafta_n:'{n}-я неделя',
    gelir_gider:'Доходы и расходы', aylik_gelir:'Доход за месяц', gider_raporu:'Отчёт о расходах', sinif_detaylari:'Детали классов', eg_ucret_var:'Не оплачено преподавателю', eg_en_eski:'Самая старая оплата просрочена на {n} дн.', odeme_eksik_kisa:'осталось', eg_odeme_bugun:'День оплаты сегодня',
    aylik_gelir_trendi:'Динамика дохода по месяцам', egitmenler_giderler:'Преподаватели и расходы', parametreler:'Параметры',
    odeme_bilgileri:'Платёжные реквизиты', ogrenci_tutma_orani:'Удержание учеников',
    acc_tema:'Тема', acc_guvenlik:'Безопасность', acc_wa:'Шаблоны WhatsApp', acc_yedek:'Резервная копия',
    acc_excel:'Экспорт в Excel', acc_pwa:'Установить приложение', acc_veri:'Управление данными', acc_yonetim:'Управление', sube_yonetimi:'Филиалы', studyo_yonetimi:'Студии',
    cikis_yap:'→ Выйти',
    uygulamadan_cik:'Выйти из приложения', uygulamadan_cik_soru:'Вы хотите закрыть приложение?',
    ios_install_banner_metin:'Вы можете добавить это приложение на главный экран: нажмите Поделиться ↑, затем «На экран «Домой»».',
    lbl_ad:'Имя', lbl_soyad:'Фамилия', lbl_telefon:'Телефон', lbl_not:'Заметка', lbl_yontem:'Способ', lbl_cinsiyet:'Пол',
    kadin:'Женский', erkek:'Мужской',
    mevcut_sifre:'Текущий пароль', mevcut_sifre_ph:'Текущий пароль', yeni_sifre:'Новый пароль', en_az_6:'Минимум 6 символов',
    tekrar:'Повтор', tekrar_girin:'Введите ещё раз', sifreyi_guncelle:'Обновить пароль',
    degiskenler:'Переменные', suresi_dolmus:'Истёк срок', gun_3_icinde:'В течение 3 дней',
    gun_4_7_hatirlatma:'Напоминание за 4-7 дней', genel_mesaj:'Общее сообщение',
    json_yedek_indir:'↓ Скачать резервную копию JSON', yedekten_geri_yukle:'↑ Восстановить из копии',
    yedek_hazirlaniyor:'Подготовка...', yedek_indirildi:'Резервная копия скачана (все данные включены)',
    gecersiz_yedek:'Недействительный или пустой файл резервной копии.',
    yedekten_geri_yukle_baslik:'Восстановить из резервной копии',
    yedekten_geri_yukle_aciklama:'В этой копии {k} коллекций, всего {n} записей. ВСЕ текущие данные будут удалены и заменены данными из копии. Это действие нельзя отменить. Вы уверены?',
    yedek_geri_yuklendi:'Резервная копия успешно восстановлена! Перезагрузка...', kaydedildi:'Сохранено',
    github_simdi_yedekle:'☁ Сохранить в GitHub сейчас', github_token_sifirla:'🔑 Сбросить GitHub токен',
    yedek_otomatik_aciklama:'Запускается автоматически каждую ночь в 04:00. Нажмите для ручного запуска.',
    excel_aciklama:'Все вкладки скачиваются в одном файле Excel.', excel_indir:'Скачать Excel (.xlsx)',
    excel_icerik:'Содержимое: Ученики · Группы · Платежи · Доход по месяцам · Частные уроки',
    pwa_yukle:'↓ Установить (Android)', pwa_android:'⋮ меню → "Добавить на главный экран"', pwa_iphone:'Поделиться ↑ → "На экран Домой"',
    sil_odemeler:'Удалить все платежи', sil_ozel_paketler:'Удалить все частные пакеты', sil_ozel_ogrenciler:'Удалить всех частных учеников',
    sil_siniflar:'Удалить все группы', sil_ogrenciler:'Удалить всех учеников', tum_verileri_sifirla:'⚠ Сбросить все данные',
    ogrenci_birlestirme:'Объединение учеников',
    birlestirme_aciklama:'Переносит учеников частных уроков в тот же список, что и учеников групп (привязывает к существующему совпадению по имени/телефону, иначе создаёт новую запись). Существующие данные не удаляются, операцию можно безопасно повторить.',
    birlestir_btn_metni:'🔗 Объединить сейчас', birlestiriliyor:'Объединение...',
    birlestirme_onay:'Ученики частных уроков будут объединены со списком учеников групп. Это действие нельзя отменить (но данные не удаляются, только переносятся). Продолжить?',
    birlestirilecek_kalmadi:'Нет учеников для объединения — все уже объединены.',
    birlestirme_sonuc:'Объединение завершено!\n\n{e} учеников сопоставлено с существующими записями\n{y} новых записей создано\n{h} ошибок',
    sinif_birlestir:'⇄ Объединить группу', hedef_sinif:'Целевая группа (ученики переносятся сюда)',
    birlestir_uyari:'⚠️ Все активные ученики исходной группы добавляются в целевую.<br>Те, кто уже в целевой группе, пропускаются.<br>Исходная группа автоматически закрывается.',
    kayit_islemleri:'Действия с записью', odeme_ekle:'Добавить платёж', aylik_paket:'Месячный пакет', tek_ders:'Разовое занятие',
    lbl_ogrenci:'Ученик', lbl_tutar:'Сумма (₺)', odeme_tarihi:'Дата платежа',
    nakit:'Наличные', kart:'Карта', havale:'Банковский перевод', kapsanan_aylar:'Оплаченные месяцы', bu_odeme_hangi_ay:'За какой месяц(ы) этот платёж?',
    bu_odemeyi_sil:'Отменить этот платёж', odeme_gecmisi:'История платежей',
    not_istege_bagli:'Заметка (необязательно)', bu_ogrenciyi_sil:'Удалить этого ученика',
    sadece_ozel_ders_flag:'Только ученик частных занятий (не состоит в группе, исключить из списка ожидающих оплату)',
    sinif_adi:'Название группы', egitmen:'Преподаватель', secin:'— Выбрать —', aylik_kira:'Аренда в месяц (₺)',
    asistan_pay_orani:'Доля ассистента (%)', asistan_pay_aciklama:'Этот процент от дохода за месяц выплачивается ассистенту-преподавателю.',
    gun:'День', pazartesi:'Понедельник', sali:'Вторник', carsamba:'Среда', persembe:'Четверг', cuma:'Пятница', cumartesi:'Суббота', pazar:'Воскресенье',
    saat:'Время', paket_ucreti_4h:'Пакет на 4 недели (₺)', tek_ders_ucreti:'Разовое занятие (₺)',
    ogrenci_tutma_orani_ikon:'📉 Удержание учеников', aylik_gelir_ikon:'📊 Доход за месяц', gider_raporu_ikon:'💰 Отчёт о расходах',
    aylik_gelir_trendi_ikon:'📈 Динамика дохода по месяцам', egitmenler_giderler_ikon:'👨‍🏫 Преподаватели и расходы',
    odeme_bilgileri_ikon:'🏦 Платёжные реквизиты', odeme_bilgi_aciklama:'Платёжные реквизиты, отображаемые в портале ученика.',
    ad_soyad_hesap:'ФИО (владелец счёта)', banka_adi:'Название банка', qr_kod_gorseli:'Изображение QR-кода',
    qr_gorsel_sec:'📷 Выбрать QR-изображение', qr_gorseli_kaldir:'✕ Удалить QR-изображение',
    grup:'Группа', odeme:'платеж(ей)', brut:'Валовый',
    genel_tutma_orani:'Общий уровень удержания', birakmis:'ушли', sinif_bazinda:'По группам', egf_sil_sahip:'Удалять преподавателей может только владелец.', egf_ozel_pct:'Доля за индивидуальные уроки (%)', eg_ozel_payim:'Моя доля за индивидуальные уроки', eg_paket_tutari:'Сумма пакета', egf_ozel_pct_not:'Процент от суммы пакета индивидуальных уроков, который получает преподаватель; остальное — прибыль студии. У главного преподавателя всегда 100%. Если оставить пустым, доля не рассчитывается.', ozel_egitmen_paylari:'Доли преподавателей за индивидуальные уроки', paket_tutari:'Сумма пакета', studyo_kari:'Прибыль студии', kapali_siniflar:'Закрытые группы', kapali_sinif_yok:'Нет закрытых групп',
    devam:'продолжают', donduruldu_kucuk:'заморожено', ayrilmis:'ушли',
    bu_ay_brut:'Валовый за месяц', bu_ay_net:'Чистый за месяц', aylik_ort:'Средн. в мес. (валовый)', ay_12_top:'Итого за 12 мес. (валовый)', aylik_ort_net:'Средн. в мес. (чистый)', ay_12_top_net:'Итого за 12 мес. (чистый)',
    brut_gelir:'Валовый доход', net_gelir:'Чистый доход',
    egitmenler:'Преподаватели', bas_egitmen:'Главный преподаватель', asistan_egitmen:'Ассистент-преподаватель', henuz_egitmen_yok:'Преподавателей пока нет.',
    egitmen_ekle:'Добавить преподавателя', ayarlar_kaydedildi:'Настройки сохранены', egitmeni_duzenle:'Изменить преподавателя', yeni_egitmen:'Новый преподаватель',
    ad_soyad:'ФИО', ad_zorunlu:'Имя обязательно.', egitmen_kaydedildi:'Преподаватель сохранён',
    egitmeni_sil:'Удалить преподавателя', egitmen_silinecek:'будет удалён. Связь с группами не удаляется.',
    gelir:'Доход', grup_dersler:'Групповые занятия', ozel_dersler:'Частные уроки', toplam_gelir:'Общий доход',
    giderler:'Расходы', toplam_kira:'Общая аренда', asistan_odemeleri:'Выплаты ассистентам', toplam_gider:'Общий расход',
    kari:'Прибыль', stuydo_kari:'Прибыль студии', kendi_siniflari:'Свои группы: Доход − Аренда − Ассистент',
    kira_yetmedi_uyari:'⚠ Ассистенту не выплачено в этом месяце, так как аренда не была покрыта',
    kira_oncelik_notu:'ℹ Аренда + доля за практику ({gider} ₺) превышают доход за этот период ({tutar} ₺) на {fark} ₺, поэтому доля показывает 0 ₺.',
    kira_oncelik_notu_esit:'ℹ Аренда + доля за практику ({gider} ₺) забирают весь доход за этот период ({tutar} ₺), поэтому доля показывает 0 ₺.',
    net_kar:'Чистая прибыль', toplam_gelir_kira_asistan:'Общий доход − Аренда − Ассистент',
    payi:'доля', kira:'Аренда', bu_ay_kayit_yok:'Записей за этот месяц нет.',
    egitmen_eklenmemis_uyari:'⚠ Преподаватели не добавлены. Добавьте их в разделе "Преподаватели" и назначьте на группы.',
    cikis:'→ Выйти', bilgilerim:'Мои данные', katilim:'Посещаемость', ogrenci_notlari:'Заметки учеников',
    iletisim:'Контакты', kayitli_siniflar_p:'Записанные группы', tek_ders:'Разовое занятие', henuz_sinif_kaydi_yok:'Записей в группы пока нет',
    ogretmen_notu:'Заметка преподавателя', sifre_degistir:'Изменить пароль',
    odeme_yapin:'Совершить платёж', qr_indir:'Скачать QR', kopyala:'Копировать', kopyalandi:'Скопировано', iban_kopyala:'Копировать IBAN',
    toplam_odeme:'Всего платежей', kayit:'записей',
    son_30_gun_katilim:'Посещаемость за 30 дней', ders_katilimi:'посещений занятий', son_katilimlar:'Недавние посещения',
    egitime_not_gonder:'Отправить заметку преподавателю', not_gonder_aciklama:'Вы можете поделиться мнением, предложением или вопросом об уроке.',
    mesajiniz:'Ваше сообщение', mesajinizi_yazin:'Введите сообщение здесь...', gonder:'Отправить', gonderilen_notlar:'Отправленные заметки',
    mesaj_bos_olamaz:'Сообщение не может быть пустым.', gonderiliyor:'Отправка...', notunuz_iletildi:'Ваша заметка отправлена', gonderilemedi:'Не удалось отправить',
    ilk_giris_mesaj:'Это ваш первый вход! Пожалуйста, установите новый пароль вместо последних 4 цифр номера телефона.',
    yeni_sifre_gir_mesaj:'Введите новый пароль (минимум 6 символов).', sifre_belirle:'Установить пароль',
    en_az_6_uyari:'Минимум 6 символов.', sifreler_eslesmiyor:'Пароли не совпадают.', sifre_guncellendi:'Пароль обновлён',
    henuz_not_gonderilmedi:'Заметок пока нет', yeni:'Новое',
    kayitli_sinif_yok:'Нет записанных групп', katildim:'Присутствовал', gelecek:'Предстоит',
    yonetim_paneli:'Панель управления', yonetici:'Администратор', nav_ogrenciler_tekil:'Ученик', lbl_sifre:'Пароль',
    sifreyi_girin:'Введите пароль', beni_hatirla:'Запомнить меня', giris_yap:'Войти',
    telefon_no:'Номер телефона', sifreniz_ph:'Ваш пароль (при первом входе — последние 4 цифры)', ogrenci_girisi:'Вход ученика',
    hatali_sifre:'Неверный пароль, попробуйте снова.', ogrenci_portali:'Портал ученика',
    portal_onizleme:'🎯 Предпросмотр портала', demo_aciklama:'Выберите ученика, чтобы посмотреть портал его глазами, или откройте демо-режим.',
    ogrenci_ara:'Поиск ученика...', son_odemeler:'Последние платежи', son_1_hafta:'Последняя неделя', son_1_ay:'Последний месяц', tumu:'Все',
    gecti:'Прошло', tatil_gunu_eklenmedi:'Праздники не добавлены', bu_donemde_odeme_yok:'Платежей за этот период нет',
    demo_mod:'Демо-режим', gercek_veri_yok:'Нет реальных данных', sinif_yok:'Нет группы',
    hepsi_odedi:'Все оплатили', bu_gun_ders_yok:'Сегодня занятий нет', son_12_ay_grup_ozel:'Последние 12 месяцев · Группы + Частные уроки',
    once_sinif_ekle:'Сначала добавьте группу или частного ученика', odendi:'Оплачено', aktif_paket_yok:'Нет активного пакета', bitti:'Завершено', derse_git:'Перейти к уроку',
    odeme_duzenle:'Изменить платёж', ogrenci_duzenle:'Изменить ученика', yeni_ogrenci:'Новый ученик',
    sinifi_duzenle:'Изменить группу', yeni_sinif:'Новая группа', sinif_playlist_ekle_baslik:'Добавить группу / плейлист',
    ozel_ders_ogrencisi:'Ученик на частные уроки', paketi_duzenle:'Изменить пакет', yeni_paket:'Новый пакет',
    paketi_sil:'Удалить пакет', paket_sil_aciklama:'Этот пакет и все связанные с ним записи о занятиях будут удалены безвозвратно. Доход от этого пакета также автоматически исчезнет из отчётов о доходах. Это действие нельзя отменить.',
    kontrol_ediliyor:'Проверка...', kamera_baslatiliyor:'Запуск камеры...', qr_kamera_tutun:'Наведите камеру на QR-код',
    kamera_erisim_yok:'Не удалось получить доступ к камере', qr_kod_gecersiz:'Этот код недействителен',
    merhaba:'Здравствуйте', tel_sifre_zorunlu:'Телефон и пароль обязательны.', hata:'Ошибка',
    bugune_don:'Сегодня', bu_gun_tatil:'Сегодня праздник', yoklama_henuz_alinmadi:'Ещё не отмечена',
    yoklama_al_aciklama:'Отметьте присутствовавших учеников, затем нажмите «Отметить посещаемость».',
    sinifta_aktif_ogrenci_yok:'В этой группе нет активных учеников.', yoklama_al_buton:'Отметить посещаемость',
    yoklama_kaydedildi:'Посещаемость сохранена', katildi_kucuk:'присутствовал',
    duzenle:'Изменить', yoklama_alindi_aciklama:'Посещаемость для этого занятия уже отмечена. Нажмите на ученика, чтобы увидеть историю посещений, или используйте кнопку ниже для изменения.',
    devamsiz_ogrenciler:'🚩 Отсутствующие ученики', iki_hafta_ustuste:'2 недели подряд', uc_hafta_ustuste:'3+ недели',
    devamsiz_ogrenci_yok:'В этой категории нет отсутствующих учеников 🎉',
    wa_mesaj_gonder:'Сообщение WhatsApp', wa_sablon_genel:'Общее', wa_sablon_hatirla:'Напоминание', wa_sablon_yakin:'Скоро истекает', wa_sablon_doldu:'Пакет истёк', wa_gonder:'Отправить в WhatsApp',
    ogrenci_gecmisi:'📜 История ученика', gecmis_kaydi_yok:'История пока не записана.',
    olay_giris:'Присоединился к группе', olay_cikis:'Удалён из группы', olay_dondur:'Запись заморожена', olay_coz:'Заморозка снята',
    olay_genel_aktif:'Ученик активирован', olay_genel_pasif:'Ученик деактивирован',
    olay_ad_degisti_og:'Имя изменено', olay_soyad_degisti_og:'Фамилия изменена', olay_tel_degisti:'Телефон изменён', olay_cinsiyet_degisti:'Пол изменён', olay_ogrenci_eklendi:'Добавлен новый ученик', bld_odemeler:'Платежи', bld_ogrenciler:'Ученики', bld_yok:'Нет новых уведомлений', bld_ekleyen:'сделал(а)', onay_pop_baslik:'Отправлено на подтверждение', onay_pop_desc:'Ваш запрос отправлен другому руководителю на подтверждение. Статус можно отслеживать через значок колокольчика.', onay_pop_tamam:'ОК', onay_i_sube_ayar:'Запрос на изменение филиалов', onay_i_studyo_ayar:'Запрос на изменение студий', onay_i_ozel_studyo_ayar:'Запрос на изменение студий частных уроков', olay_ozel_ders_silindi:'Частный урок удалён', onay_i_sinif_cikar:'Запрос на исключение из группы', onay_i_sinif_duzenle:'Запрос на изменение группы', onay_i_sinif_birlestir:'Запрос на объединение групп', onay_i_ogrenci_tasi:'Запрос на перевод ученика', onay_i_ogrenci_pasif:'Запрос на деактивацию ученика', onay_i_sinif_kapat:'Запрос на закрытие группы', onay_i_sinif_ac:'Запрос на повторное открытие группы', onay_i_egitmen_duzenle:'Запрос на изменение преподавателя', onay_i_gider_ayar:'Запрос на изменение аренды/расходов', onay_i_ozel_paket_sil:'Запрос на удаление пакета частных уроков', onay_i_ozel_odeme_duzenle:'Запрос на изменение платежа за частные уроки', onay_i_ozel_odeme_sil:'Запрос на удаление платежа за частные уроки', onay_gonderilecek:'Это действие будет отправлено на подтверждение.', onay_sube_farkli:'Запрос относится к другому филиалу. Смените филиал и повторите:', onay_tumu:'Показать всю историю', olay_ozel_paket_silindi:'Пакет частных уроков удалён', olay_ozel_paket_esitlendi:'Часы пакета сверены с уроками', olay_ozel_odeme_eklendi:'Платёж за частные уроки добавлен', olay_ozel_odeme_duzenlendi:'Платёж за частные уроки изменён', olay_ozel_odeme_silindi:'Платёж за частные уроки удалён', olay_hak_degisti:'Количество занятий изменено', olay_sinif_birlesti:'Группы объединены', olay_ders_iptal:'Занятие отменено', olay_odeme_eklendi:'Платёж добавлен', olay_odeme_duzenlendi:'Платёж изменён', olay_odeme_silindi:'Платёж удалён', olay_odeme_red:'Запрос на изменение платежа отклонён', olay_odeme_iade:'Возврат платежа', bildirimler_baslik:'Уведомления', onay_bildirimleri:'Подтверждения', onay_yok:'Нет операций, ожидающих подтверждения', onay_duzenleme_talebi:'Запрос на изменение платежа', onay_silme_talebi:'Запрос на отмену платежа', onay_isteyen:'Запросил', onay_onaylayan:'Подтвердил', onay_onayla:'Подтвердить', onay_reddet:'Отклонить', onay_geri_cek:'Отменить запрос', onay_benim_bekleyen:'Мои запросы на подтверждении', onay_kendi:'Ваш запрос; ожидает подтверждения другим менеджером', onay_gonderildi:'Запрос отправлен на подтверждение ✓', onay_baslik:'Отправить на подтверждение', onay_duzenle_desc:'Ваш запрос на изменение будет отправлен на подтверждение.', onay_sil_desc:'Ваш запрос на удаление платежа будет отправлен на подтверждение.', onay_zaten:'По этому платежу уже есть ожидающий запрос.', onay_degisiklik_yok:'Ничего не изменено.', onay_kendi_yasak:'Нельзя подтвердить собственный запрос.', onay_gecersiz:'Платёж изменён или удалён после запроса; запрос недействителен.', onay_ok_uygulandi:'Запрос подтверждён и применён ✓', onay_red_ok:'Запрос отклонён', onay_geri_ok:'Запрос отменён', onay_bekleyenler:'Ожидают согласования',onay_bekleyen_yok:'У вас нет запросов на согласовании',onay_gecmisi:'История согласований',onay_gecmisi_yok:'Завершённых согласований пока нет',onay_son:'Недавно обработанные запросы', onay_d_onaylandi:'Подтверждён', onay_d_reddedildi:'Отклонён', onay_d_geri_cekildi:'Отменён', onay_d_gecersiz:'Недействителен', onay_a_ogrenci:'Ученик', onay_a_sinif:'Группа', onay_a_tutar:'Сумма', onay_a_tarih:'Дата', onay_a_yontem:'Способ', onay_a_aylar:'Периоды', onay_a_not:'Заметка',
    onay_a_odtip:'Тип платежа', onay_a_hediye:'Подарок', onay_a_hasta:'Болезнь (со справкой)', onay_a_adet:'Кол-во уроков', sinif_gecmisi:'📜 История группы',
    olay_ad_degisti:'Название группы изменено', olay_gun_degisti:'День занятия изменён', olay_saat_degisti:'Время занятия изменено',
    olay_egitmen_degisti:'Преподаватель изменён', olay_kira_degisti:'Сумма аренды изменена',
    olay_paket_ucreti_degisti:'Стоимость пакета изменена', olay_tekders_ucreti_degisti:'Стоимость разового занятия изменена',
    olay_sinif_pasif:'Группа закрыта', olay_sinif_aktif:'Группа открыта снова',
    dersi_sil:'Удалить занятие', ders_sil_aciklama:'Это запланированное занятие будет удалено.',
    ders_sil_saat_geri:'Этот час уже был списан с пакета — при удалении он будет возвращён в пакет.',
    dersler:'Занятия', henuz_ders_yok:'Занятий в этом пакете пока нет.', takvimden:'из календаря', saat_dus_ekle:'Списать/Добавить часы',
    paket_bitti_uyari:'Этот пакет исчерпан — часов для списания не осталось. Добавьте часы или откройте новый пакет, чтобы продолжить.',
    ekle:'Добавить', dus:'Списать', aktif_paket_olmadan_ders_engel:'У этого ученика нет активного пакета — занятие нельзя запланировать. Сначала добавьте пакет.',
    wa_numara_yok:'У этого ученика не указан номер телефона, поэтому WhatsApp открыть нельзя. Добавьте номер в данных ученика.',
    wa_format_gecersiz:'Указанный номер телефона имеет формат, непригодный для WhatsApp, поэтому открыть нельзя. Проверьте и исправьте номер:',
    ozel_ders_studyo_kirasi:'Аренда студии для частных уроков',
    ozel_kira_aciklama:'Общая ежемесячная аренда студии, где главные преподаватели проводят частные уроки. Эта сумма списывается один раз в месяц, независимо от количества главных преподавателей.',
    aylik_ortak_kira:'Общая аренда в месяц (₺)', nin_ozel_dersleri:'Частные уроки {ad}', atanmamis_ozel_dersler:'Неназначенные частные уроки',
  },
};