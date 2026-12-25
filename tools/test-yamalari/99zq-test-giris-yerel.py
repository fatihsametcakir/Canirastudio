"""YALNIZCA TEST (canlıya ASLA alınmaz): test'te sunucu yok; giriş, Şifremi Unuttum ve geçici şifre akışının yerel karşılığı.
Şifre/talep/oturum koleksiyonları telefonda (localStorage `test_sifre`) tutulur, veritabanına YAZILMAZ. Hamburger: '🧪 Giriş ekranı'.
Hazır deneme asistanı: kullanıcı adı `deneme`, şifre `deneme1`. Öğrenci/eğitmen ilk şifresi telefonun son 4 hanesi."""
ERKEN = r"""<script id="test-giris-temizle">['asistan_token','egitmen_token','portal_token'].forEach(k=>{try{[sessionStorage,localStorage].forEach(d=>{if((d.getItem(k)||'').startsWith('L:'))d.removeItem(k);});}catch(e){}});</script>
"""
JS = r"""
<script id="test-giris-yerel">
(function(){
  const COL=['asistan_hesaplar','ogrenci_hesaplar','egitmen_hesaplar','sifre_talepleri','portal_oturum','portal_kilit'];
  let D={};try{D=JSON.parse(localStorage.getItem('test_sifre')||'{}');}catch(e){}
  COL.forEach(c=>D[c]=D[c]||{});
  const yaz=()=>{try{localStorage.setItem('test_sifre',JSON.stringify(D));}catch(e){}},kop=x=>JSON.parse(JSON.stringify(x)),no=()=>'y'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const liste=c=>Object.keys(D[c]).map(id=>({...kop(D[c][id]),id})),belge=(c,id)=>({id,exists:!!D[c][id],data:()=>D[c][id]?kop(D[c][id]):{}});
  const dinle=[],haber=c=>dinle.filter(x=>x[0]===c).forEach(x=>x[1]({docs:liste(c).map(v=>({id:v.id,data:()=>v,exists:true})),empty:!liste(c).length}));
  const c0=db.collection;db.collection=function(c){if(!COL.includes(c))return c0(c);
    return {_col:c,add:async v=>{const id=no();D[c][id]=kop(v);yaz();haber(c);return {id};},get:async()=>({docs:liste(c).map(v=>belge(c,v.id)),empty:!liste(c).length}),
      onSnapshot:cb=>{dinle.push([c,cb]);setTimeout(()=>haber(c),0);return ()=>{};},
      doc:id=>({_col:c,_id:id,get:async()=>belge(c,id),set:async v=>{D[c][id]=kop(v);yaz();haber(c);},update:async v=>{D[c][id]=Object.assign(D[c][id]||{},kop(v));yaz();haber(c);},delete:async()=>{delete D[c][id];yaz();haber(c);}})};};
  const f0=fsTumBelgeler;fsTumBelgeler=async c=>COL.includes(c)?liste(c):f0(c);
  const s10=x=>String(x||'').replace(/\D/g,'').slice(-10),s4=x=>String(x||'').replace(/\D/g,'').slice(-4);
  const dogru=async(s,h)=>!!h&&!!h.hash&&(await asSifreOzetle(s,h.tuz))===h.hash;
  const ozet=async s=>{const tuz=no();return {hash:await asSifreOzetle(s,tuz),tuz,iter:100000};};
  const kisiler=(tip,tel)=>(tip==='ogrenci'?S.ogrenciler:S.egitmenler).filter(x=>s10(x.tel)===s10(tel)&&s10(tel).length===10);
  setTimeout(async()=>{if(!D.asistan_hesaplar.deneme){D.asistan_hesaplar.deneme={ad:'Deneme Asistan',kullanici:'deneme',aktif:true,surum:1,...await ozet('deneme1')};yaz();}},1500);
  async function giris(tip,ek){
    if(tip==='asistan'){const h=liste('asistan_hesaplar').find(x=>x.kullanici===String(ek.kullanici).toLowerCase().replace(/\s+/g,''));if(!await dogru(ek.sifre,h))throw new Error('Kullanıcı adı veya şifre hatalı.');return {ok:true,token:'L:asistan:'+h.id,ad:h.ad};}
    for(const k of kisiler(tip,ek.tel)){const h=D[tip+'_hesaplar'][k.id];const ok=h?await dogru(ek.sifre,h):ek.sifre===s4(k.tel);if(ok)return {ok:true,token:'L:'+tip+':'+k.id,ilkGiris:!h||!!h.gecici,ad:k.ad||''};}
    throw new Error(srvMsg('Telefon numarası veya şifre hatalı.'));
  }
  async function sifre(tip,id,ek){
    const c=tip+'_hesaplar',h=D[c][id],ilk=!h||!!h.gecici;
    if(String(ek.yeni||'').length<6)throw new Error(srvMsg('Yeni şifre en az 6 karakter olmalı.'));
    if(ilk){if(h&&await dogru(ek.yeni,h))throw new Error(srvMsg('Yeni şifre geçici şifreyle aynı olamaz.'));}else if(!await dogru(ek.eski,h))throw new Error(srvMsg('Mevcut şifre hatalı.'));
    D[c][id]=tip==='asistan'?{...h,...await ozet(ek.yeni),gecici:false}:await ozet(ek.yeni);yaz();return {ok:true};
  }
  const a0=portalApiAnonim;portalApiAnonim=async(i,ek)=>{
    if(i==='asistan_giris')return giris('asistan',ek);if(i==='egitmen_giris')return giris('egitmen',ek);
    if(i==='sifre_talep'){
      const b=ek.tip==='asistan'?liste('asistan_hesaplar').filter(x=>x.kullanici===String(ek.kimlik).toLowerCase().replace(/\s+/g,'')&&x.aktif!==false):kisiler(ek.tip,ek.kimlik);
      if(!b.length)throw new Error(srvMsg(ek.tip==='asistan'?'Bu kullanıcı adı kayıtlı değil.':'Bu telefon numarası kayıtlı değil.'));
      b.forEach(x=>{const id=ek.tip+'_'+x.id;if((D.sifre_talepleri[id]||{}).durum==='bekliyor')return;D.sifre_talepleri[id]={tip:ek.tip,hedefId:x.id,ad:((x.ad||'')+' '+(x.soyad||'')).trim(),kimlik:ek.tip==='asistan'?'@'+x.kullanici:s10(x.tel),durum:'bekliyor',zaman:Date.now()};});
      yaz();haber('sifre_talepleri');return {ok:true};
    }
    return a0(i,ek);};
  const kim=tk=>{const m=/^L:(\w+):(.+)$/.exec(tk||'');return m?{tip:m[1],id:m[2]}:null;};
  const as0=asApi;asApi=async(i,ek)=>{const k=kim(AS_TOKEN);if(!k)return as0(i,ek);const h=D.asistan_hesaplar[k.id]||{};
    if(i==='a_sifre')return sifre('asistan',k.id,ek);if(i==='a_bugun'&&h.gecici)return {ilkGiris:true,ad:h.ad};const r=await as0(i,ek);if(i==='a_bugun')r.ad=h.ad;return r;};
  const e0=egApi;let ic=null;egApi=async(i,ek)=>{const k=kim(EG_TOKEN);if(!k)return e0(i,ek);window.TEST_EG_ID=k.id;
    if(i==='e_sifre')return sifre('egitmen',k.id,ek);if(!ic){const g=egApi;testEgApiKur();ic=egApi;egApi=g;}return ic(i,ek);};
  const p0=portalApi;portalApi=async(i,ek)=>{
    if(i==='giris')return giris('ogrenci',ek);const k=kim(PORTAL_TOKEN);if(!k)return p0(i,ek);
    if(i==='sifre')return sifre('ogrenci',k.id,ek);
    if(i==='veri'){const r={notlarim:[]};['siniflar','odemeler','yoklamalar','ozelPaketler','ozelSeanslar','ogrenciGecmisi','tatiller','egitmenler'].forEach(c=>r[c]=S[c]||[]);r.ogrenciler=S.ogrenciler.filter(o=>o.id===k.id);return r;}
    return p0(i,ek);};
  // portalda S yalnızca bu öğrenciyi tutar: yönetici verisi arkadan yenilenmesin
  const pa=portalAc;portalAc=function(){if(kim(PORTAL_TOKEN))_poll=()=>{};return pa.apply(this,arguments);};
  window.testGirisAc=function(){try{drawerKapat(true);}catch(e){}const l=document.getElementById('login-screen');l.style.display='flex';document.querySelectorAll('#app,.bottom-nav:not(#portal-nav)').forEach(x=>{if(!x.closest('#egitmen-screen'))x.style.display='none';});loginModeSet('asistan');
    if(!document.getElementById('test-yonetime-don')){const b=document.createElement('button');b.id='test-yonetime-don';b.className='btn btn-ghost';b.style.marginTop='14px';b.textContent='🧪 Yönetime dön';b.onclick=()=>location.reload();l.appendChild(b);}};
  function ekle(){if(document.getElementById('test-giris'))return;const y=document.getElementById('test-onizleme-as');if(!y)return;const b=document.createElement('button');b.id='test-giris';b.className='drawer-btn';b.style.cssText='flex:1;margin:0;';b.innerHTML='<span class="dh-ik">🧪</span><span class="dh-tx">Giriş ekranı</span>';b.onclick=testGirisAc;y.appendChild(b);}
  window.addEventListener('load',()=>{setTimeout(ekle,900);setTimeout(ekle,3200);});
})();
</script>
"""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:80])
    return s.replace(eski, yeni)
def uygula(s):
    s = _de(s, "var eg=(S.egitmenler||[]).find(function(e){return !e.pasif", "var eg=(window.TEST_EG_ID&&(S.egitmenler||[]).find(function(e){return e.id===window.TEST_EG_ID;}))||(S.egitmenler||[]).find(function(e){return !e.pasif")
    i = s.index('<body'); i = s.index('>', i) + 1
    s = s[:i] + ERKEN + s[i:]
    i = s.rindex('</body>')
    return s[:i] + JS.replace('\\\\', '\\') + s[i:]
