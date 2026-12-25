"""Şifre işleri (Fatih 25 Aralık 15:44–15:48; teknik adı: self-service password change / password reset request with approval workflow + forced password change).
1) Asistan panelinde anahtar düğmesi: kendi şifresini değiştirir (`a_sifre`).
2) Giriş ekranında Öğrenci/Eğitmen/Asistan sekmelerinde 'Şifremi Unuttum' → telefon/kullanıcı adı → talep (`sifre_talep`).
3) Çan (yalnızca sahip): Onayla (geçici şifre alanı) / Reddet; sonuçlananlar Onay Geçmişi'nde.
4) Yönetimin verdiği her şifre geçicidir (`gecici:true`): ilk girişte değiştirmeden panel açılmaz."""
import re
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:80])
    return s.replace(eski, yeni)
JS = r"""
let AS_ILKG=false;
function asSifreModal(){
  const alan=(id,ad,ac)=>`<div class="field"><label>${ad}</label><input class="eg-in" id="${id}" type="password" maxlength="60" autocomplete="${ac}"/></div>`;
  document.getElementById('m-kayit-islem-title').textContent=AS_ILKG?t('sifre_belirle'):t('sifre_degistir');
  document.getElementById('m-kayit-islem-content').innerHTML=(AS_ILKG?'':alan('ass-eski',t('mevcut_sifre'),'current-password'))+alan('ass-yeni',t('yeni_sifre'),'new-password')+alan('ass-tekrar',t('tekrar'),'new-password')+
    `<div class="as-form-not">${L3('En az 6 karakter. Diğer cihazlardaki oturumların kapanır.','At least 6 characters. You will be signed out on other devices.','Не короче 6 символов. На других устройствах сеансы завершатся.')}</div>
    <div style="display:flex;gap:8px;margin-top:14px;">${AS_ILKG?'':`<button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')">${t('btn_iptal')}</button>`}<button class="btn btn-accent" style="flex:1;" id="ass-kaydet" onclick="asSifreKaydet()">${t('btn_kaydet')}</button></div>`;
  openModal('m-kayit-islem');
}
async function asSifreKaydet(){
  const v=id=>(document.getElementById(id)||{}).value||'',eski=v('ass-eski'),yeni=v('ass-yeni'),b=document.getElementById('ass-kaydet');
  if(b.disabled)return;
  if(!AS_ILKG&&!eski){showToast(L3('Mevcut şifreni yaz','Enter your current password','Введите текущий пароль'),'error');return;}
  if(yeni.length<6){showToast(t('en_az_6_uyari'),'error');return;}
  if(yeni!==v('ass-tekrar')){showToast(t('sifreler_eslesmiyor'),'error');return;}
  b.disabled=true;
  try{await asApi('a_sifre',{eski,yeni});closeModal('m-kayit-islem');toastGoster('✓ '+t('sifre_guncellendi'));if(AS_ILKG){AS_ILKG=false;AS_ILK=true;await asYukle();}}
  catch(e){showToast(e.message||'Hata','error');}
  b.disabled=false;
}
// Geçici şifreyle giriş: şifre belirlenmeden ders listesi açılmaz
function asIlkGiris(ad){
  const yeni=!AS_ILKG;AS_ILKG=true;AS.ad=ad||'';AS.tarih='';AS.siniflar=[];AS_HATA='';
  if(yeni){asRender();asSifreModal();}
}
const asIlkKart=()=>`<div class="as-bos"><div class="as-bos-ik">🔑</div><b>${L3('Geçici şifreyle girdin','You signed in with a temporary password','Вы вошли с временным паролем')}</b>${L3('Devam etmek için kendi şifreni belirle.','Set your own password to continue.','Чтобы продолжить, задайте свой пароль.')}<button class="btn btn-accent" style="margin-top:12px;width:100%;" onclick="asSifreModal()">${t('sifre_belirle')}</button></div>`;
"""
CSS = """
<style id="sifre-talep-stil">
#m-sifre-talep{z-index:10001!important}
.su-link{display:block;margin:12px auto 0;background:none;border:none;color:var(--text3);font-size:13px;cursor:pointer;text-decoration:underline;padding:6px;}
#su-hata:not(:empty){font-size:13px;line-height:1.4;color:var(--accent);margin-top:6px;}
.su-sonuc{text-align:center;padding:10px 4px 4px;font-size:14px;line-height:1.5;color:var(--text2);}
.su-sonuc b{display:block;font-size:16px;color:var(--text);margin-bottom:6px;}
.st-sifre{font-size:24px;font-weight:700;letter-spacing:1px;text-align:center;padding:14px 8px;margin:10px 0;border:1.5px solid #d9ac52a6;border-radius:14px;background:var(--surface2);user-select:all;overflow-wrap:anywhere;}
</style>
"""
MODAL = """<div class="overlay" id="m-sifre-talep"><div class="sheet">
  <div class="sheet-handle"></div><button class="sheet-close" onclick="closeModal('m-sifre-talep')">✕</button>
  <div class="sheet-title" id="m-sifre-talep-title"></div>
  <div id="m-sifre-talep-content"></div>
</div></div>
"""
TALEP = r"""
<script id="sifre-talep">
/* ═══════ ŞİFREMİ UNUTTUM → TALEP → GEÇİCİ ŞİFRE ═══════ */
let SU_TIP='',ST_LISTE=[],ST_BASLADI=false,ST_AKTIF=null;
const suAd=()=>L3('Şifremi Unuttum','Forgot My Password','Забыл(а) пароль');
const stTipAd=t=>t==='asistan'?L3('Asistan','Assistant','Ассистент'):t==='egitmen'?L3('Eğitmen','Instructor','Преподаватель'):L3('Öğrenci','Student','Ученик');
function sifreUnuttumAc(tip){
  SU_TIP=tip;const as=tip==='asistan',kaynak=document.getElementById(as?'login-as-kullanici':tip==='egitmen'?'login-eg-tel':'login-tel');
  document.getElementById('m-sifre-talep-title').textContent=suAd();
  document.getElementById('m-sifre-talep-content').innerHTML=`<div class="field"><label>${as?t('as_kullanici'):t('telefon_no')}</label><input class="eg-in" id="su-kimlik" type="${as?'text':'tel'}" maxlength="40" autocapitalize="none" autocorrect="off" spellcheck="false" oninput="suHata('')"/><div id="su-hata" role="alert"></div></div>
    <div class="as-form-not">${L3('Talebin yönetime gider. Onaylanınca yönetim sana geçici bir şifre iletir.','Your request goes to the studio management. Once approved, they will give you a temporary password.','Запрос уйдёт администрации студии. После одобрения вам сообщат временный пароль.')}</div>
    <div style="display:flex;gap:8px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-sifre-talep')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="su-gonder" onclick="sifreTalepGonder()">${L3('Talep Gönder','Send Request','Отправить')}</button></div>`;
  document.getElementById('su-kimlik').value=(kaynak&&kaynak.value||'').trim();
  openModal('m-sifre-talep');
}
const suHata=m=>{const h=document.getElementById('su-hata');if(h&&h.textContent!==m)h.textContent=m;};
async function sifreTalepGonder(){
  const kimlik=document.getElementById('su-kimlik').value.trim(),b=document.getElementById('su-gonder'),as=SU_TIP==='asistan';
  if(b.disabled)return;
  if(as?!kimlik:kimlik.replace(/\D/g,'').length<10){suHata(as?L3('Kullanıcı adını yaz','Enter your username','Введите имя пользователя'):L3('Telefon numaranı yaz','Enter your phone number','Введите номер телефона'));return;}
  suHata('');b.disabled=true;
  try{
    await portalApiAnonim('sifre_talep',{tip:SU_TIP,kimlik});
    document.getElementById('m-sifre-talep-content').innerHTML=`<div class="su-sonuc"><b>${L3('Talep Gönderildi','Request Sent','Запрос отправлен')}</b>${L3('Talebin yönetime ulaştı. Geçici şifreni yönetimden al.','Your request has reached the management. Get your temporary password from them.','Запрос получен администрацией. Она сообщит вам временный пароль.')}</div><button class="btn btn-accent" style="width:100%;margin-top:12px;" onclick="closeModal('m-sifre-talep')">${L3('Tamam','OK','ОК')}</button>`;
  }catch(e){suHata(e.message||'Hata');b.disabled=false;}
}
// ── Yönetim (yalnızca sahip): çandaki talepler ──
const stBekleyen=()=>ST_LISTE.filter(x=>x.durum==='bekliyor').sort((a,b)=>(b.zaman||0)-(a.zaman||0));
function sifreTalepBasla(){
  if(ST_BASLADI||!YETKI_SAHIP_MI)return;ST_BASLADI=true;
  db.collection('sifre_talepleri').onSnapshot(s=>{ST_LISTE=s.docs.map(x=>({...x.data(),id:x.id}));notifBadgeGuncelle();},e=>console.warn('sifre-talep',e));
}
function sifreTalepKart(x){
  const bekliyor=x.durum==='bekliyor',e=waHtmlEsc;
  const alt=bekliyor?`<div style="display:flex;gap:8px;margin-top:10px;"><button class="btn btn-sm b-ok" style="flex:1;" onclick="sifreTalepOnayla('${e(x.id)}')">✓ ${t('onay_onayla')}</button><button class="btn btn-sm b-no" style="flex:1;" onclick="sifreTalepReddet('${e(x.id)}')">✕ ${t('onay_reddet')}</button></div>`
    :`<div style="font-size:11.5px;color:var(--text3);margin-top:6px;">${onayDurumEtiket(x.durum)}${x.karar&&x.karar.kisi?' · '+e(x.karar.kisi):''}</div>`;
  return `<div class="portal-not-item st-kart" style="--k:var(--amber);cursor:default;"><div style="display:flex;align-items:center;gap:8px;"><div style="font-size:13px;font-weight:600;flex:1;color:var(--amber);">🔑 ${L3('Şifre Sıfırlama Talebi','Password Reset Request','Запрос на сброс пароля')}</div><span style="font-size:11px;color:var(--text3);">${asEsc(asZamanYaz(x.zaman))}</span></div>
    <div style="font-size:13.5px;font-weight:600;margin-top:4px;">${e(x.ad||'?')}</div><div style="font-size:12.5px;color:var(--text2);margin-top:2px;">${stTipAd(x.tip)} · ${e(x.kimlik||'')}</div>${alt}</div>`;
}
const sifreTalepHtml=()=>YETKI_SAHIP_MI?stBekleyen().map(sifreTalepKart).join(''):'';
const sifreTalepGecmisHtml=()=>YETKI_SAHIP_MI?ST_LISTE.filter(x=>x.durum!=='bekliyor').sort((a,b)=>((b.karar||{}).zaman||0)-((a.karar||{}).zaman||0)).slice(0,20).map(sifreTalepKart).join(''):'';
async function sifreTalepKarar(x,durum){
  const karar={kisi:onayKendiEposta(),zaman:Date.now()};
  await db.collection('sifre_talepleri').doc(x.id).update({durum,karar});
  Object.assign(ST_LISTE.find(z=>z.id===x.id)||{},{durum,karar});notifBadgeGuncelle();
}
function sifreTalepReddet(id){
  const x=ST_LISTE.find(z=>z.id===id);if(!x)return;
  confirm_(L3('Talep Reddedilsin mi?','Reject the Request?','Отклонить запрос?'),x.ad+' · '+stTipAd(x.tip)+'. '+L3('Şifresi değişmez.','The password stays the same.','Пароль не изменится.'),async()=>{
    try{await sifreTalepKarar(x,'reddedildi');toastGoster(L3('Talep reddedildi','Request rejected','Запрос отклонён'));bildirimlerAc();}catch(e){showToast(e.message||'Hata','error');}
  });
}
function sifreTalepOnayla(id){
  const x=ST_LISTE.find(z=>z.id===id);if(!x)return;ST_AKTIF=x;
  document.getElementById('m-asistan-title').textContent=L3('Geçici Şifre Belirle','Set a Temporary Password','Задать временный пароль');
  document.getElementById('m-asistan-content').innerHTML=`<div style="font-size:14px;font-weight:600;padding-bottom:12px;">${waHtmlEsc(x.ad)} <span style="font-weight:400;color:var(--text3);">${stTipAd(x.tip)} · ${waHtmlEsc(x.kimlik)}</span></div>
    <div class="field"><label>${L3('Geçici şifre','Temporary password','Временный пароль')}</label><div class="as-sifre-satir"><input class="eg-in" id="asf-sifre" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="60"/><button class="btn btn-ghost" type="button" onclick="asSifreOner()">${L3('Öner','Suggest','Новый')}</button></div></div>
    <div class="as-form-not">${L3('En az 6 karakter. Kişi bu şifreyle girince kendi şifresini belirlemek zorunda; eski şifresi ve açık oturumları kapanır.','At least 6 characters. After signing in with it, the person must set their own password; the old password and open sessions stop working.','Не короче 6 символов. После входа нужно задать свой пароль; старый пароль и открытые сеансы перестанут действовать.')}</div>
    <div style="display:flex;gap:8px;margin-top:6px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-asistan')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="st-kaydet" onclick="sifreTalepKaydet()">${t('btn_kaydet')}</button></div>`;
  openModal('m-asistan');
}
async function sifreTalepKaydet(){
  const x=ST_AKTIF,sifre=document.getElementById('asf-sifre').value.trim(),b=document.getElementById('st-kaydet');
  if(!x||b.disabled)return;
  if(sifre.length<6){showToast(L3('Şifre en az 6 karakter olmalı.','Password must be at least 6 characters.','Пароль должен быть не короче 6 символов.'),'error');return;}
  b.disabled=true;
  try{
    const tuz=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''),veri={hash:await asSifreOzetle(sifre,tuz),tuz,iter:100000,gecici:true};
    if(x.tip==='asistan'){
      const h=(await fsTumBelgeler('asistan_hesaplar')).find(z=>z.id===x.hedefId);
      if(!h)throw new Error(L3('Bu asistan hesabı artık yok.','This assistant account no longer exists.','Этой учётной записи больше нет.'));
      await db.collection('asistan_hesaplar').doc(h.id).update({...veri,surum:(h.surum||0)+1}); // sürüm artınca açık oturumlar düşer
    }else{
      const og=x.tip==='ogrenci',kisi=(og?S.ogrenciler:S.egitmenler).find(z=>z.id===x.hedefId),alan=og?'ogrenciId':'egitmenId';
      await db.collection(og?'ogrenci_hesaplar':'egitmen_hesaplar').doc(x.hedefId).set({...veri,guncelleme:Date.now()});
      for(const o of (await fsTumBelgeler('portal_oturum')).filter(o=>o[alan]===x.hedefId))await db.collection('portal_oturum').doc(o.id).delete();
      const t10=String((kisi&&kisi.tel)||x.kimlik||'').replace(/\D/g,'').slice(-10);
      if(t10)await db.collection('portal_kilit').doc((og?'tel_':'etel_')+t10).delete();
      if(og)await ogrenciOlayEkle(x.hedefId,null,null,'sifre_gecici',null,null,{kisi:onayKendiEposta()});
    }
    await sifreTalepKarar(x,'onaylandi');
    document.getElementById('m-asistan-title').textContent=L3('Geçici Şifre Hazır','Temporary Password Ready','Временный пароль готов');
    document.getElementById('m-asistan-content').innerHTML=`<div style="font-size:14px;color:var(--text2);line-height:1.5;">${L3('Bu şifreyi ilet:','Pass this password on to:','Передайте этот пароль:')} <b style="color:var(--text);">${waHtmlEsc(x.ad)}</b></div><div class="st-sifre" id="st-sifre"></div>
      <div class="as-form-not">${L3('Pencere kapanınca şifre bir daha görüntülenemez.','The password cannot be viewed again after closing.','После закрытия окна пароль больше не увидеть.')}</div>
      <div style="display:flex;gap:8px;"><button class="btn btn-ghost" style="flex:1;" onclick="sifreKopyala()">${L3('Kopyala','Copy','Копировать')}</button><button class="btn btn-accent" style="flex:1;" onclick="closeModal('m-asistan')">${L3('Tamam','OK','ОК')}</button></div>`;
    document.getElementById('st-sifre').textContent=sifre;
    bildirimlerAc();
  }catch(e){showToast(e.message||'Hata','error');b.disabled=false;}
}
async function sifreKopyala(){
  const m=document.getElementById('st-sifre').textContent;
  try{await navigator.clipboard.writeText(m);toastGoster('✓ '+L3('Şifre kopyalandı','Password copied','Пароль скопирован'));}
  catch(e){showToast(L3('Kopyalanamadı, şifreyi elle yaz','Could not copy, type it manually','Не удалось скопировать'),'error');}
}
// Dil değişince giriş ekranındaki bağlantılar
(function(){const ciz=()=>document.querySelectorAll('.su-link').forEach(b=>{const a=suAd();if(b.textContent!==a)b.textContent=a;});const o=window.applyLang;window.applyLang=function(){const r=o.apply(this,arguments);ciz();return r;};ciz();})();
</script>
"""
def uygula(s):
    # eğitmen panelindeki anahtar düğmesinin aynısı
    d = re.search(r'<button class="ph-daire" onclick="egSifreModal\(false\)".*?</button>', s).group(0)
    s = _de(s, '<button class="ph-daire ph-cikis" onclick="asistanCikis()"', d.replace('egSifreModal(false)', 'asSifreModal()') + '\n      <button class="ph-daire ph-cikis" onclick="asistanCikis()"')
    s = _de(s, '@media(max-width:380px){:root:root #egitmen-screen .portal-header', '@media(max-width:380px){:root:root #asistan-screen .portal-header .portal-marka .topbar-title{flex-direction:column;align-items:flex-start;gap:0;line-height:1.05;overflow:visible}:root:root #asistan-screen .portal-header .portal-marka .topbar-title span{font-size:13px}}\n@media(max-width:380px){:root:root #egitmen-screen .portal-header')
    s = _de(s, 'function asistanBaslat(){', JS.strip() + '\nfunction asistanBaslat(){')
    s = _de(s, "    const d=await asApi('a_bugun');\n", "    const d=await asApi('a_bugun');if(d.ilkGiris){asIlkGiris(d.ad);return;}\n")
    s = _de(s, "  if(AS_HATA&&!AS.siniflar.length){\n    el.innerHTML", "  if(AS_ILKG){const h=asIlkKart();if(el.__ilk!==h||!el.querySelector('.as-bos')){el.innerHTML=h;el.__ilk=h;}return;}\n  if(AS_HATA&&!AS.siniflar.length){\n    el.innerHTML")
    # giriş ekranı bağlantıları
    for tip, dugme in (('ogrenci', 'onclick="portalLoginDene()"'), ('egitmen', 'onclick="egitmenLoginDene()"'), ('asistan', 'onclick="asistanLoginDene()"')):
        m = re.search(r'<button class="btn btn-accent"[^>]*' + re.escape(dugme) + r'[^>]*>Giriş Yap</button>\n', s)
        s = s[:m.end()] + '      <button type="button" class="su-link" onclick="sifreUnuttumAc(\'' + tip + '\')">Şifremi Unuttum</button>\n' + s[m.end():]
    s = _de(s, '<div class="overlay" id="m-asistan">', MODAL + '<div class="overlay" id="m-asistan">')
    # çan
    s = _de(s, "  const sayi=_NOTIF_N+_NOTIF_B+_NOTIF_O+", "  sifreTalepBasla();const sayi=stBekleyen().length+_NOTIF_N+_NOTIF_B+_NOTIF_O+")
    s = _de(s, "  let tab='notlar';\n  if(bildirimYeniSayi", "  let tab='notlar';\n  if(stBekleyen().length)tab='onay';\n  else if(bildirimYeniSayi")
    s = _de(s, "t('onay_bildirimleri'),_NOTIF_O)", "t('onay_bildirimleri'),_NOTIF_O+stBekleyen().length)")
    s = _de(s, "if(BILDIRIM_TAB==='onay')icerik=await onayPanelHtml();", "if(BILDIRIM_TAB==='onay'){const st=sifreTalepHtml(),o=await onayPanelHtml();icerik=st+(st&&!ONAY_LISTE.length?'':o);}")
    s = _de(s, "if(BILDIRIM_TAB==='onaygecmis')icerik=await onayGecmisiHtml();", "if(BILDIRIM_TAB==='onaygecmis'){const st=sifreTalepGecmisHtml(),o=await onayGecmisiHtml();icerik=st+(st&&!ONAY_LISTE.some(x=>x.durum!=='bekliyor')?'':o);}")
    s = _de(s, "{icerik=bildirimHareketHtml(BILDIRIM_TAB);}", "{icerik=(BILDIRIM_TAB==='tumu'?sifreTalepHtml():'')+bildirimHareketHtml(BILDIRIM_TAB);}")
    s = _de(s, "    uye_turu_degisti:{ikon", "    sifre_gecici:{ikon:'🔑',renk:'var(--amber)',metin:L3('Geçici Şifre Verildi','Temporary Password Set','Выдан временный пароль')},\n    uye_turu_degisti:{ikon")
    s = _de(s, ",onay_talepleri:'serbest',", ",onay_talepleri:'serbest',sifre_talepleri:'sahip',")
    # yönetimin Asistanlar ekranından verdiği şifre de geçicidir
    s = _de(s, "veri.surum=((h&&h.surum)||0)+1;", "veri.surum=((h&&h.surum)||0)+1;veri.gecici=true;")
    s = _de(s, "Şifre değişince asistanın açık oturumları kapanır.'", "Şifre değişince asistanın açık oturumları kapanır; ilk girişte kendi şifresini belirlemek zorundadır.'")
    # sunucu mesajları + eğitmen ilk giriş kartında kod metni görünüyordu
    s = _de(s, "  const k=SRV_MESAJLAR[m];if(k)return t(k);", "  if(m==='Yeni şifre geçici şifreyle aynı olamaz.')return L3(m,'The new password must differ from the temporary one.','Новый пароль должен отличаться от временного.');\n  if(m==='Telefon numaranızı yazın.')return L3(m,'Enter your phone number.','Введите номер телефона.');\n  if(m==='Bu kullanıcı adı kayıtlı değil.')return L3(m,'This username is not registered.','Такое имя пользователя не зарегистрировано.');\n  if(m==='Bu telefon numarası kayıtlı değil.')return L3(m,'This phone number is not registered.','Этот номер телефона не зарегистрирован.');\n  if(m==='Kullanıcı adınızı yazın.')return L3(m,'Enter your username.','Введите имя пользователя.');\n  const k=SRV_MESAJLAR[m];if(k)return t(k);")
    s = _de(s, """document.getElementById('eg-icerik').innerHTML=`<div class="portal-card" style="text-align:center;padding:28px 18px;"><div style="font-size:34px;margin-bottom:8px;">🔑</div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">'+t('portal_devam_sifre')+'</div>""", """document.getElementById('eg-icerik').innerHTML=`<div class="portal-card" style="text-align:center;padding:28px 18px;"><div style="font-size:34px;margin-bottom:8px;">🔑</div><div style="font-size:15px;font-weight:600;margin-bottom:6px;">${t('portal_devam_sifre')}</div>""")
    i = s.rindex('</body>')
    return s[:i] + CSS + TALEP + s[i:]
