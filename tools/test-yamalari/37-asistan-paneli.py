"""ASİSTAN PANELİ (yeni özellik; önce test'te): giriş ekranına "Asistan" sekmesi, yalnızca BUGÜNÜN derslerinin yoklamasını
alan ekran, Hamburger → Yönetim → Asistanlar (kullanıcı adı + şifre tanımı, yalnızca sahip), Yoklama Günlüğü'nde Asistan filtresi.
Sunucu (functions/index.js: asistan_giris / a_bugun / a_kaydet) ayrıca main'dedir; bu yama yalnızca arayüzdür.
Şifre tarayıcıda PBKDF2-SHA256 ile özetlenir, düz şifre hiçbir yere yazılmaz. Hesap/hak hesabına dokunmaz."""

def rep(s, a, b, adet=1):
    assert s.count(a) == adet, (s.count(a), a[:80])
    return s.replace(a, b)

# ── Sözlük anahtarları (statik HTML için) ──
SOZLUK = {
    'tr': "as_tab:'Asistan', as_kullanici:'Kullanıcı adı', as_kullanici_ph:'Kullanıcı adınız', as_panel:'Asistan Paneli', asistanlar:'Asistanlar',\n    ",
    'en': "as_tab:'Assistant', as_kullanici:'Username', as_kullanici_ph:'Your username', as_panel:'Assistant Panel', asistanlar:'Assistants',\n    ",
    'ru': "as_tab:'Ассистент', as_kullanici:'Имя пользователя', as_kullanici_ph:'Ваше имя пользователя', as_panel:'Панель ассистента', asistanlar:'Ассистенты',\n    ",
}

CSS = r"""
<style id="asistan-paneli-css">
/* Giriş: 4 sekme */
.login-mode-btn{padding:9px 3px;font-size:12.5px;white-space:nowrap;}
/* Asistan ekranı */
#asistan-screen{position:fixed;inset:0;background:var(--bg);display:none;flex-direction:column;z-index:9000;overflow-y:auto;--as-a:#d9ac52;--as-g:#4fa98a;--as-n:#8d8d99;}
:root[data-acik="1"] #asistan-screen{--as-a:#9a6f1c;--as-g:#2f7d5f;--as-n:#6b6b78;}
.as-selam{font-family:Fraunces,serif;font-size:22px;font-weight:600;line-height:1.2;}
.as-tarih{font-size:13px;color:var(--text3);margin-top:2px;}
.as-ozet{background:var(--surface);border:1px solid var(--border2);border-radius:var(--radius);padding:10px 14px;margin:12px 0 var(--bosluk);}
.as-ozet-ust{display:flex;align-items:baseline;justify-content:space-between;gap:10px;font-size:13px;color:var(--text2);}
.as-ozet-ust b{font-size:17px;color:var(--text);font-variant-numeric:tabular-nums;}
.as-cubuk{height:6px;border-radius:99px;background:color-mix(in srgb,var(--text3) 22%,transparent);margin-top:8px;overflow:hidden;}
.as-cubuk>i{display:block;height:100%;border-radius:99px;background:var(--as-g);transition:width .35s ease;}
.as-kart{--kc:var(--as-a);--kart-renk:var(--kc);scroll-margin-top:84px;background:linear-gradient(135deg,color-mix(in srgb,var(--kc) 12%,var(--surface)),color-mix(in srgb,var(--kc) 3%,var(--surface)) 80%);border:1px solid color-mix(in srgb,var(--kc) 24%,var(--border2));border-left:4px solid var(--kc);border-radius:var(--radius);margin-bottom:var(--bosluk);overflow:hidden;}
.as-kart.k-tamam{--kc:var(--as-g);}
.as-kart.k-pasif{--kc:var(--as-n);}
.as-bas{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 10px;min-height:56px;cursor:pointer;-webkit-tap-highlight-color:transparent;}
.as-kart.k-pasif .as-bas{cursor:default;}
.as-saat{flex:none;min-width:54px;box-sizing:border-box;text-align:center;height:26px;line-height:24px;padding:0 8px;border-radius:99px;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--kc);border:1px solid color-mix(in srgb,var(--kc) 50%,transparent);background:color-mix(in srgb,var(--kc) 14%,transparent);}
.as-orta{flex:1 1 0;min-width:0;}
.as-ad{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.as-alt{font-size:12px;color:var(--text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;}
.as-alt .as-simdi{color:var(--kc);font-weight:700;}
.as-rozet{flex:none;box-sizing:border-box;height:24px;line-height:22px;padding:0 10px;border-radius:99px;font-size:11.5px;font-weight:700;white-space:nowrap;color:var(--kc);border:1px solid color-mix(in srgb,var(--kc) 50%,transparent);background:color-mix(in srgb,var(--kc) 14%,transparent);font-variant-numeric:tabular-nums;}
.as-kart .chev-btn{transition:transform .2s;}
.as-kart.acik .chev-btn{transform:rotate(90deg);}
.as-govde{display:none;padding:2px 12px 12px;}
.as-kart.acik .as-govde{display:block;}
.as-arac{display:flex;align-items:center;gap:6px;margin:2px 0 8px;}
.as-say{flex:1;min-width:0;font-size:13px;color:var(--text2);white-space:nowrap;}
.as-say b{font-size:15px;color:var(--text);font-variant-numeric:tabular-nums;}
.as-arac .btn{min-height:0;padding:0 12px;height:30px;font-size:12px;white-space:nowrap;}
.as-og{display:flex;align-items:center;gap:10px;min-height:52px;box-sizing:border-box;padding:0 12px 0 10px;margin-bottom:var(--bosluk);border-radius:12px;border:1px solid var(--border2);background:var(--surface);cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;transition:background .15s,border-color .15s;}
.as-og .og-hap{flex:0 1 auto;min-width:0;max-width:calc(100% - 44px);height:28px;line-height:26px;font-size:14px;font-weight:600;}
.as-og .as-tik{margin-left:auto;}
.as-og.on{background:color-mix(in srgb,var(--as-g) 12%,var(--surface));border-color:color-mix(in srgb,var(--as-g) 50%,var(--border2));}
.as-tik{flex:none;width:30px;height:30px;box-sizing:border-box;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--text3) 55%,transparent);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:800;color:transparent;transition:background .15s,border-color .15s,color .15s;}
.as-og.on .as-tik{background:var(--as-g);border-color:var(--as-g);color:#fff;}
.as-kaydet{width:100%;margin-top:8px;padding:13px;}
.as-kaydeden{font-size:11.5px;color:var(--text3);margin-top:8px;text-align:center;}
.as-kirli{font-size:11.5px;color:var(--as-a);margin-top:6px;text-align:center;font-weight:600;}
.as-bos{text-align:center;color:var(--text3);padding:44px 18px;line-height:1.55;}
.as-bos .as-bos-ik{font-size:38px;margin-bottom:8px;}
.as-bos b{display:block;font-size:16px;color:var(--text);margin-bottom:4px;}
.as-not{font-size:11.5px;color:var(--text3);line-height:1.5;margin:14px 2px 0;text-align:center;}
/* Yönetim → Asistanlar */
.as-hesap{--kc:var(--as-g);--as-g:#4fa98a;--as-n:#8d8d99;background:linear-gradient(135deg,color-mix(in srgb,var(--kc) 12%,var(--surface)),color-mix(in srgb,var(--kc) 3%,var(--surface)) 80%);border:1px solid color-mix(in srgb,var(--kc) 24%,var(--border2));border-left:4px solid var(--kc);border-radius:var(--radius);padding:10px 12px;margin-bottom:var(--bosluk);}
:root[data-acik="1"] .as-hesap{--as-g:#2f7d5f;--as-n:#6b6b78;}
.as-hesap.k-pasif{--kc:var(--as-n);}
.as-hs-ust{display:flex;align-items:center;gap:10px;}
.as-hs-ust .as-orta b{font-size:15px;}
.as-hs-btn{display:flex;gap:6px;margin-top:10px;}
.as-hs-btn .btn{flex:1 1 0;min-width:0;min-height:0;height:34px;padding:0 6px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.as-hs-btn .btn.as-dar{flex:0 0 40px;}
.as-form-not{font-size:12px;color:var(--text3);line-height:1.5;margin:2px 0 12px;}
.as-sifre-satir{display:flex;gap:6px;align-items:stretch;}
.as-sifre-satir .eg-in{flex:1 1 0;min-width:0;}
.as-sifre-satir .btn{flex:none;min-height:0;padding:0 12px;font-size:12px;}
</style>
"""

LOGIN_BTN = """      <button class="login-mode-btn" id="lmode-asistan" onclick="loginModeSet('asistan')" data-i18n="as_tab">Asistan</button>
"""

LOGIN_ALANLAR = """    <!-- Asistan alanları -->
    <div id="login-asistan-fields" style="display:none;">
      <div class="field"><label data-i18n="as_kullanici">Kullanıcı adı</label>
        <input id="login-as-kullanici" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" data-i18n-ph="as_kullanici_ph" placeholder="Kullanıcı adınız" onkeydown="if(event.key==='Enter')document.getElementById('login-as-sifre').focus()"/>
      </div>
      <div class="field"><label data-i18n="lbl_sifre">Şifre</label>
        <div style="position:relative;">
          <input id="login-as-sifre" type="password" autocomplete="current-password" data-i18n-ph="sifreyi_girin" placeholder="Şifreyi girin" onkeydown="if(event.key==='Enter')asistanLoginDene();" style="padding-right:44px;"/>
          <button onclick="sifreGozToggle('login-as-sifre',this)" type="button" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--text3);font-size:18px;padding:4px;line-height:1;">👁</button>
        </div>
      </div>
      <label style="display:flex;align-items:center;gap:8px;margin-bottom:16px;cursor:pointer;font-size:13px;color:var(--text2);">
        <input type="checkbox" id="as-beni-hatirla" checked style="width:16px;height:16px;accent-color:var(--accent);cursor:pointer;"/>
        <span data-i18n="beni_hatirla">Beni hatırla</span>
      </label>
      <button class="btn btn-accent" id="as-giris-btn" data-i18n="giris_yap" style="width:100%;padding:13px;" onclick="asistanLoginDene()">Giriş Yap</button>
    </div>
"""

EKRAN = r"""
<div id="asistan-screen">
  <div class="portal-header">
    <div class="portal-marka">__MARKA__</div>
    <div class="ph-sag">
      <button id="langBtnAs" class="ph-dil" onclick="cycleLang()" title="Dil / Language / Язык">TR</button>
      <button class="ph-daire ph-cikis" onclick="asistanCikis()" id="as-cikis-btn" title="Çıkış" aria-label="Çıkış"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5h-8a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8"/><path d="M10.5 12h10"/><path d="M17 8.5l3.5 3.5-3.5 3.5"/></svg></button>
    </div>
  </div>
  <div class="portal-body">
    <div class="as-selam" id="as-selam"></div>
    <div class="as-tarih" id="as-tarih"></div>
    <div id="as-icerik"></div>
  </div>
</div>
"""

SAYFA = r"""
<div class="page" id="pg-asistanlar">
  <div id="asistanlar-content"></div>
  <button class="btn btn-accent" style="width:100%;padding:13px;margin-top:8px;" onclick="asHesapForm()" id="as-ekle-btn">＋ Asistan ekle</button>
</div>

"""

MODAL = r"""
<!-- Asistan hesabı: ekle / düzenle / şifre -->
<div class="overlay" id="m-asistan"><div class="sheet">
  <div class="sheet-handle"></div><button class="sheet-close" onclick="closeModal('m-asistan')">✕</button>
  <div class="sheet-title" id="m-asistan-title"></div>
  <div id="m-asistan-content"></div>
</div></div>

"""

JS = r"""
<script id="asistan-paneli">
/* ═══════ ASİSTAN PANELİ ═══════
   Giriş: kullanıcı adı + şifre (sahip Yönetim → Asistanlar'dan tanımlar). Yalnızca BUGÜNÜN sınıflarının yoklaması alınır/güncellenir;
   tarihi sunucu belirler. Kayıtlar yönetim panelindeki yoklamayla aynı koleksiyona (yoklamalar) düşer. */
let AS_TOKEN=null,AS={tarih:'',ad:'',siniflar:[]},AS_SEC={},AS_ORIJ={},AS_ACIK=null,AS_ILK=true,AS_HATA='',AS_KAYDEDILIYOR=false;
const asEsc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AS_SRV={
  'Kullanıcı adı ve şifre zorunludur.':['Kullanıcı adı ve şifre zorunludur.','Username and password are required.','Укажите имя пользователя и пароль.'],
  'Kullanıcı adı veya şifre hatalı.':['Kullanıcı adı veya şifre hatalı.','Incorrect username or password.','Неверное имя пользователя или пароль.'],
  'Bu hesap devre dışı. Stüdyo yönetimiyle iletişime geçin.':['Bu hesap devre dışı. Stüdyo yönetimiyle iletişime geçin.','This account is disabled. Please contact the studio management.','Эта учётная запись отключена. Обратитесь в администрацию студии.'],
  'Bugün bu sınıfın dersi yok.':['Bugün bu sınıfın dersi yok.','This class has no lesson today.','Сегодня у этой группы нет занятия.'],
  'Listede olmayan öğrenci seçildi.':['Listede olmayan öğrenci seçildi.','A student who is not on the list was selected.','Выбран ученик, которого нет в списке.'],
  'Sınıf bulunamadı.':['Sınıf bulunamadı.','Class not found.','Группа не найдена.'],
  'Sınıf aktif değil.':['Sınıf aktif değil.','This class is not active.','Группа не активна.'],
};
function asSrvMsg(m){const x=AS_SRV[m];if(x)return L3(x[0],x[1],x[2]);return srvMsg(m);}

function asistanLoginKontrol(){
  try{const tk=sessionStorage.getItem('asistan_token')||localStorage.getItem('asistan_token');if(tk){AS_TOKEN=tk;document.getElementById('login-screen').style.display='none';return true;}}catch(e){}
  return false;
}
(function(){try{const k=localStorage.getItem('asistan_kullanici');document.addEventListener('DOMContentLoaded',()=>{const i=document.getElementById('login-as-kullanici');if(i&&k)i.value=k;});}catch(x){}})();
async function asApi(islem,ekstra){
  let r;
  try{r=await fetch(PORTAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem,token:AS_TOKEN,...(ekstra||{})})});}
  catch(e){throw new Error(t('srv_ag_hata'));}
  let d={};try{d=await r.json();}catch(e){}
  if(!r.ok){
    if(r.status===401&&d.oturum===false)asOturumDustu();
    const err=new Error(asSrvMsg(d.hata)||t('srv_islem_basarisiz')+' ('+r.status+')');err.durum=r.status;throw err;
  }
  return d;
}
function asOturumDustu(){try{sessionStorage.removeItem('asistan_token');localStorage.removeItem('asistan_token');}catch(e){}AS_TOKEN=null;location.reload();}
async function asistanLoginDene(){
  const kullanici=document.getElementById('login-as-kullanici').value.trim(),sifre=document.getElementById('login-as-sifre').value;
  const errEl=document.getElementById('login-error'),btn=document.getElementById('as-giris-btn');
  if(!kullanici||!sifre){errEl.style.display='block';errEl.textContent=L3('Kullanıcı adı ve şifre zorunludur.','Username and password are required.','Укажите имя пользователя и пароль.');return;}
  btn.disabled=true;btn.textContent=t('kontrol_ediliyor');
  try{
    const hatirla=!!document.getElementById('as-beni-hatirla')?.checked;
    const d=await portalApiAnonim('asistan_giris',{kullanici,sifre,hatirla});
    AS_TOKEN=d.token;
    try{sessionStorage.removeItem('asistan_token');localStorage.removeItem('asistan_token');(hatirla?localStorage:sessionStorage).setItem('asistan_token',d.token);if(hatirla)localStorage.setItem('asistan_kullanici',kullanici);else localStorage.removeItem('asistan_kullanici');}catch(e){}
    document.getElementById('login-screen').style.display='none';
    asistanBaslat();
  }catch(e){
    errEl.style.display='block';errEl.textContent=asSrvMsg(e.message)||e.message;setTimeout(()=>errEl.style.display='none',5000);
    btn.disabled=false;btn.textContent=t('giris_yap');
  }
}
function asistanCikis(){
  if(AS_TOKEN){try{fetch(PORTAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem:'cikis',token:AS_TOKEN}),keepalive:true});}catch(e){}}
  try{sessionStorage.removeItem('asistan_token');localStorage.removeItem('asistan_token');}catch(e){}
  AS_TOKEN=null;location.reload();
}
function asistanBaslat(){
  document.body.classList.add('portal-modu');
  document.getElementById('asistan-screen').style.display='flex';
  const lb=document.getElementById('langBtnAs');if(lb)lb.textContent=LANG.toUpperCase();
  asRender();
  asYukle();
}
const asKirli=id=>{const a=AS_SEC[id],b=AS_ORIJ[id];if(!a||!b)return false;if(a.size!==b.size)return true;for(const x of a)if(!b.has(x))return true;return false;};
const asHerhangiKirli=()=>AS.siniflar.some(s=>s.durum==='acik'&&asKirli(s.id));
async function asYukle(){
  try{
    const d=await asApi('a_bugun');
    AS.tarih=d.tarih;AS.ad=d.ad;AS.siniflar=(d.siniflar||[]).map(x=>guvenliDeger(x));AS_HATA='';
    AS.siniflar.forEach(s=>{
      if(s.durum!=='acik')return;
      const sunucu=new Set(s.gelenler||[]);
      const kirliydi=AS_SEC[s.id]&&asKirli(s.id);
      AS_ORIJ[s.id]=sunucu;
      if(!kirliydi)AS_SEC[s.id]=new Set(sunucu);   // elle değiştirilmiş seçim yenilemede ezilmez
    });
    if(AS_ILK){AS_ILK=false;AS_ACIK=asIlkAcik();}
  }catch(e){AS_HATA=e.message||'Hata';}
  asRender();
}
const asDk=s=>{const m=/(\d{1,2})[:.](\d{2})/.exec(s||'');return m?(+m[1])*60+(+m[2]):null;};
function asSimdiDk(){const d=new Date();return d.getHours()*60+d.getMinutes();}
// Şimdi: dersin başlamasına 20 dk kala – başladıktan 90 dk sonrasına kadar; Sıradaki: henüz başlamamış ilk ders
function asZamanEtiket(){
  const now=asSimdiDk(),m={};let sirada=false;
  AS.siniflar.filter(s=>s.durum==='acik').forEach(s=>{
    const b=asDk(s.saat);if(b===null)return;
    if(now>=b-20&&now<=b+90)m[s.id]='simdi';
    else if(now<b-20&&!sirada){m[s.id]='sirada';sirada=true;}
  });
  return m;
}
function asIlkAcik(){
  const acik=AS.siniflar.filter(s=>s.durum==='acik');
  if(acik.length===1)return acik[0].id;
  const z=asZamanEtiket();
  const bekleyen=acik.filter(s=>!s.alindi);
  const simdi=bekleyen.find(s=>z[s.id]==='simdi');if(simdi)return simdi.id;
  const sirada=bekleyen.find(s=>z[s.id]==='sirada');if(sirada)return sirada.id;
  return null;
}
const asTarihYaz=ts=>{try{return new Date(ts+'T00:00:00').toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});}catch(e){return ts||'';}};
const asSaatYaz=ms=>{try{return new Date(ms).toLocaleTimeString(LC(),{hour:'2-digit',minute:'2-digit'});}catch(e){return '';}};
function asRender(){
  const el=document.getElementById('as-icerik');if(!el)return;
  document.getElementById('as-selam').textContent=L3('Merhaba','Hello','Здравствуйте')+(AS.ad?', '+AS.ad:'')+'!';
  document.getElementById('as-tarih').textContent=AS.tarih?asTarihYaz(AS.tarih):'';
  const cb=document.getElementById('as-cikis-btn');if(cb){const x=L3('Çıkış','Log out','Выйти');cb.title=x;cb.setAttribute('aria-label',x);}
  if(AS_HATA&&!AS.siniflar.length){
    el.innerHTML=`<div class="as-bos"><div class="as-bos-ik">⚠️</div><b>${asEsc(AS_HATA)}</b><button class="btn btn-ghost" style="margin-top:12px;" onclick="asYukle()">${L3('Tekrar dene','Try again','Повторить')}</button></div>`;return;
  }
  if(!AS.tarih){el.innerHTML=`<div class="as-bos">…</div>`;return;}
  const acik=AS.siniflar.filter(s=>s.durum==='acik');
  if(!AS.siniflar.length){
    el.innerHTML=`<div class="as-bos"><div class="as-bos-ik">🌙</div><b>${L3('Bugün ders yok','No classes today','Сегодня занятий нет')}</b>${L3('Bugün için yoklama alınacak bir sınıf görünmüyor.','There is no class to take attendance for today.','На сегодня нет групп для отметки посещаемости.')}</div>`;return;
  }
  const alinan=acik.filter(s=>s.alindi).length,z=asZamanEtiket();
  const ozet=acik.length?`<div class="as-ozet"><div class="as-ozet-ust"><span>${L3('Bugünün yoklaması','Today’s attendance','Сегодняшняя посещаемость')}</span><span><b>${alinan}/${acik.length}</b> ${L3('ders','classes','занятий')}</span></div><div class="as-cubuk"><i style="width:${Math.round(alinan/acik.length*100)}%"></i></div></div>`:'';
  el.innerHTML=ozet+AS.siniflar.map(s=>asKartHtml(s,z[s.id])).join('')+
    `<div class="as-not">${L3('Yalnızca bugünün yoklaması alınır; aynı gün içinde değiştirebilirsin. Geçmiş günler için yönetimle iletişime geç.','Only today’s attendance can be taken, and you can change it during the same day. For earlier days, contact the studio management.','Можно отмечать только сегодняшнюю посещаемость и менять её в течение дня. За прошлые дни обратитесь в администрацию студии.')}</div>`;
}
function asKartHtml(s,zaman){
  if(s.durum!=='acik'){
    const tx=s.durum==='tatil'?L3('Tatil','Holiday','Выходной'):s.durum==='iptal'?L3('İptal','Cancelled','Отменено'):L3('Öğrenci yok','No students','Нет учеников');
    return `<div class="as-kart k-pasif"><div class="as-bas"><span class="as-saat">${asEsc(s.saat||'—')}</span><div class="as-orta"><div class="as-ad">${asEsc(s.ad)}</div></div><span class="as-rozet">${tx}</span></div></div>`;
  }
  const acikMi=AS_ACIK===s.id,sec=AS_SEC[s.id]||new Set(),n=s.ogrenciler.length;
  const kirli=asKirli(s.id);
  const sayi=s.alindi?`${(AS_ORIJ[s.id]||sec).size}/${n}`:null;
  const rozet=s.alindi?`<span class="as-rozet">✓ ${sayi}</span>`:`<span class="as-rozet">${L3('Bekliyor','Pending','Ожидает')}</span>`;
  const etk=zaman==='simdi'?`<span class="as-simdi">${L3('Şimdi','Now','Сейчас')}</span>`:zaman==='sirada'?`<span class="as-simdi">${L3('Sıradaki','Up next','Следующее')}</span>`:'';
  const alt=[etk,asEsc((s.egitmenler||[]).join(', '))].filter(Boolean).join(' · ');
  return `<div class="as-kart ${s.alindi?'k-tamam':''} ${acikMi?'acik':''}" id="as-k-${asEsc(s.id)}" data-sinif="${asEsc(s.id)}">
    <div class="as-bas" data-bas="${asEsc(s.id)}"><span class="as-saat">${asEsc(s.saat||'—')}</span><div class="as-orta"><div class="as-ad">${asEsc(s.ad)}</div>${alt?`<div class="as-alt">${alt}</div>`:''}</div>${rozet}<span class="chev-btn" style="--kart-renk:var(--kc)">›</span></div>
    <div class="as-govde">${acikMi?asGovdeHtml(s):''}</div></div>`;
}
function asGovdeHtml(s){
  const sec=AS_SEC[s.id]||new Set(),n=s.ogrenciler.length,kirli=asKirli(s.id);
  const satirlar=s.ogrenciler.map(o=>{
    const on=sec.has(o.id),ad=asEsc((o.ad+' '+(o.soyad||'')).trim());
    return `<div class="as-og ${on?'on':''}" role="checkbox" aria-checked="${on}" tabindex="0" data-og="${asEsc(o.id)}"><span class="og-hap og-hap-${o.cinsiyet==='e'?'e':o.cinsiyet==='k'?'k':'yok'}">${ad}</span><span class="as-tik">✓</span></div>`;
  }).join('');
  return `<div class="as-arac"><div class="as-say"><b data-say>${sec.size}</b> / ${n} ${L3('geldi','present','пришли')}</div>
      <button class="btn btn-ghost btn-sm" data-hepsi="${asEsc(s.id)}">${L3('Herkes geldi','Everyone','Все пришли')}</button>
      <button class="btn btn-ghost btn-sm" data-temizle="${asEsc(s.id)}">${L3('Temizle','Clear','Сбросить')}</button></div>
    ${satirlar}
    <div class="as-kirli" data-kirli style="${kirli?'':'display:none;'}">${L3('Değişiklikler henüz kaydedilmedi','Changes not saved yet','Изменения ещё не сохранены')}</div>
    <button class="btn btn-accent as-kaydet" data-kaydet="${asEsc(s.id)}" ${asKaydetAcik(s)?'':'disabled'}>✓ ${s.alindi?L3('Yoklamayı Güncelle','Update Attendance','Обновить отметки'):L3('Yoklamayı Kaydet','Save Attendance','Сохранить отметки')}</button>
    ${s.alindi&&s.kaydeden?`<div class="as-kaydeden">📝 ${asEsc(s.kaydeden)}${s.zaman?' · '+asEsc(asSaatYaz(s.zaman)):''}</div>`:''}`;
}
const asKaydetAcik=s=>{const sec=AS_SEC[s.id]||new Set();return s.alindi?asKirli(s.id):sec.size>0;};
// Satıra dokununca yalnızca ilgili öğeler güncellenir (tüm liste yeniden çizilmez: titreme/kayma olmaz)
function asKartGuncelle(id){
  const s=AS.siniflar.find(x=>x.id===id),kart=document.getElementById('as-k-'+id);if(!s||!kart)return;
  const sec=AS_SEC[id]||new Set();
  kart.querySelectorAll('[data-og]').forEach(r=>{const on=sec.has(r.getAttribute('data-og'));r.classList.toggle('on',on);r.setAttribute('aria-checked',on);});
  const say=kart.querySelector('[data-say]');if(say)say.textContent=sec.size;
  const k=kart.querySelector('[data-kirli]');if(k)k.style.display=asKirli(id)?'':'none';
  const b=kart.querySelector('[data-kaydet]');if(b)b.disabled=!asKaydetAcik(s)||AS_KAYDEDILIYOR;
}
function asKartAc(id){
  const s=AS.siniflar.find(x=>x.id===id);if(!s||s.durum!=='acik')return;
  AS_ACIK=AS_ACIK===id?null:id;asRender();
  if(AS_ACIK===id){const k=document.getElementById('as-k-'+id);if(k&&k.scrollIntoView)k.scrollIntoView({behavior:'smooth',block:'nearest'});}
}
async function asKaydet(id){
  const s=AS.siniflar.find(x=>x.id===id);if(!s||AS_KAYDEDILIYOR||!asKaydetAcik(s))return;
  AS_KAYDEDILIYOR=true;asKartGuncelle(id);
  try{
    await asApi('a_kaydet',{sinifId:id,gelenler:[...(AS_SEC[id]||[])]});
    AS_KAYDEDILIYOR=false;
    await asYukle();
    toastGoster('✓ '+L3('Yoklama kaydedildi','Attendance saved','Посещаемость сохранена'));
    // Kaydedince sıradaki bekleyen derse geç
    const sira=AS.siniflar.filter(x=>x.durum==='acik');
    const i=sira.findIndex(x=>x.id===id);
    const sonraki=sira.slice(i+1).concat(sira.slice(0,i)).find(x=>!x.alindi);
    AS_ACIK=sonraki?sonraki.id:null;asRender();
    if(sonraki){const k=document.getElementById('as-k-'+sonraki.id);if(k&&k.scrollIntoView)k.scrollIntoView({behavior:'smooth',block:'start'});}
    else{const sc=document.getElementById('asistan-screen');if(sc&&sc.scrollTo)sc.scrollTo({top:0,behavior:'smooth'});}
  }catch(e){AS_KAYDEDILIYOR=false;showToast(e.message||'Hata','error');asKartGuncelle(id);}
}
document.addEventListener('click',e=>{
  const scr=document.getElementById('asistan-screen');if(!scr||!scr.contains(e.target))return;
  const og=e.target.closest('[data-og]');
  if(og){const kart=og.closest('[data-sinif]'),id=kart.getAttribute('data-sinif'),o=og.getAttribute('data-og');const k=AS_SEC[id]||(AS_SEC[id]=new Set());if(k.has(o))k.delete(o);else k.add(o);asKartGuncelle(id);return;}
  const h=e.target.closest('[data-hepsi]');
  if(h){const id=h.getAttribute('data-hepsi'),s=AS.siniflar.find(x=>x.id===id);AS_SEC[id]=new Set(s.ogrenciler.map(o=>o.id));asKartGuncelle(id);return;}
  const tm=e.target.closest('[data-temizle]');
  if(tm){const id=tm.getAttribute('data-temizle');AS_SEC[id]=new Set();asKartGuncelle(id);return;}
  const ky=e.target.closest('[data-kaydet]');
  if(ky){asKaydet(ky.getAttribute('data-kaydet'));return;}
  const bas=e.target.closest('[data-bas]');
  if(bas){asKartAc(bas.getAttribute('data-bas'));}
});
document.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&e.target&&e.target.matches&&e.target.matches('.as-og')){e.preventDefault();e.target.click();}});
// Otomatik yenileme: başka cihazda alınan yoklama görünsün; düzenleme sürerken yenilenmez
setInterval(()=>{const sc=document.getElementById('asistan-screen');if(AS_TOKEN&&sc&&sc.style.display==='flex'&&!document.hidden&&!asHerhangiKirli()&&!AS_KAYDEDILIYOR)asYukle();},45000);
document.addEventListener('visibilitychange',()=>{const sc=document.getElementById('asistan-screen');if(!document.hidden&&AS_TOKEN&&sc&&sc.style.display==='flex'&&!asHerhangiKirli()&&!AS_KAYDEDILIYOR)asYukle();});
/*WRAP-BASLA*/
// Dil değişince ekran yeniden çizilir
(function(){const o=window.applyLang;window.applyLang=function(){const r=o.apply(this,arguments);try{const lb=document.getElementById('langBtnAs');if(lb)lb.textContent=LANG.toUpperCase();const sc=document.getElementById('asistan-screen');if(sc&&sc.style.display==='flex')asRender();if(document.getElementById('pg-asistanlar')&&document.getElementById('pg-asistanlar').classList.contains('active'))asistanSayfaCiz();}catch(e){}return r;};})();
// Giriş ekranı: Asistan sekmesi
(function(){const o=window.loginModeSet;window.loginModeSet=function(mod){
  o(mod);
  const f=document.getElementById('login-asistan-fields');if(f)f.style.display=mod==='asistan'?'block':'none';
  const b=document.getElementById('lmode-asistan');if(b)b.classList.toggle('active',mod==='asistan');
  if(mod==='asistan')document.getElementById('login-sub-text').textContent=t('as_panel');
};})();
/*WRAP-BITIS*/

/* ═══════ YÖNETİM → ASİSTANLAR (yalnızca sahip) ═══════ */
let ASH=[],ASH_YUKLENDI=false,ASH_DUZ=null;
async function asistanSayfaAc(){
  if(typeof YETKI_SAHIP_MI!=='undefined'&&!YETKI_SAHIP_MI){showToast(L3('Asistanları yalnızca işletme sahibi yönetebilir.','Only the studio owner can manage assistants.','Ассистентами может управлять только владелец студии.'),'error');return;}
  ASH_YUKLENDI=false;
  openRaporSayfa('asistanlar','asistanlar',asistanSayfaCiz);
  try{ASH=await fsTumBelgeler('asistan_hesaplar');ASH_YUKLENDI=true;}catch(e){showToast(L3('Asistan listesi okunamadı: ','Could not load assistants: ','Не удалось загрузить ассистентов: ')+e.message,'error');}
  asistanSayfaCiz();
}
function asZamanYaz(ms){try{return new Date(ms).toLocaleString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}}
function asistanSayfaCiz(){
  const el=document.getElementById('asistanlar-content');if(!el)return;
  const ek=document.getElementById('as-ekle-btn');if(ek)ek.textContent='＋ '+L3('Asistan ekle','Add assistant','Добавить ассистента');
  const aciklama=`<div style="font-size:12.5px;color:var(--text3);margin:4px 0 14px;line-height:1.5;"><b>${L3('Asistanlar','Assistants','Ассистенты')}</b> — ${L3('giriş ekranındaki Asistan sekmesinden kullanıcı adı ve şifreyle girer; yalnızca o günün derslerinin yoklamasını alabilir. Şifreyi siz belirler ve asistana iletirsiniz.','sign in from the Assistant tab on the login screen with a username and password and can only take attendance for the classes of the current day. You set the password and pass it on to the assistant.','входят через вкладку «Ассистент» на экране входа по имени пользователя и паролю и могут отмечать посещаемость только занятий текущего дня. Пароль задаёте вы и передаёте ассистенту.')}</div>`;
  if(!ASH_YUKLENDI){el.innerHTML=aciklama+'<div style="text-align:center;color:var(--text3);padding:20px 0;">…</div>';return;}
  const liste=ASH.slice().sort((a,b)=>String(a.ad||'').localeCompare(String(b.ad||''),'tr'));
  el.innerHTML=aciklama+(liste.length?liste.map(h=>{
    const aktif=h.aktif!==false;
    return `<div class="as-hesap ${aktif?'':'k-pasif'}"><div class="as-hs-ust"><div class="as-orta"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${asEsc(h.ad)}</b>
      <div class="as-alt">@${asEsc(h.kullanici)} · ${h.sonGiris?L3('Son giriş','Last login','Последний вход')+': '+asEsc(asZamanYaz(h.sonGiris)):L3('Henüz giriş yapmadı','Has not logged in yet','Ещё не входил(а)')}</div></div>
      <span class="as-rozet" style="--kc:${aktif?'var(--as-g)':'var(--as-n)'};">${aktif?L3('Aktif','Active','Активен'):L3('Devre dışı','Disabled','Отключён')}</span></div>
      <div class="as-hs-btn"><button class="btn btn-ghost btn-sm" onclick="asHesapForm('${asEsc(h.id)}')">✎ ${L3('Düzenle','Edit','Изменить')}</button>
      <button class="btn btn-ghost btn-sm" onclick="asHesapForm('${asEsc(h.id)}',true)">🔑 ${L3('Şifre','Password','Пароль')}</button>
      <button class="btn btn-ghost btn-sm" onclick="asHesapDurum('${asEsc(h.id)}')">${aktif?L3('Kapat','Disable','Отключить'):L3('Aç','Enable','Включить')}</button>
      <button class="btn btn-danger btn-sm as-dar" onclick="asHesapSil('${asEsc(h.id)}')" aria-label="${L3('Sil','Delete','Удалить')}">🗑</button></div></div>`;
  }).join(''):`<div style="text-align:center;color:var(--text3);padding:26px 0;">${L3('Henüz asistan eklenmedi.','No assistants yet.','Ассистентов пока нет.')}</div>`);
}
async function asSifreOzetle(sifre,tuz){
  const enc=new TextEncoder();
  const k=await crypto.subtle.importKey('raw',enc.encode(sifre),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(tuz),iterations:100000},k,256);
  return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function asSifreOner(){
  const a='abcdefghjkmnpqrstuvwxyz',r='23456789',x=n=>{const b=new Uint32Array(1);crypto.getRandomValues(b);return b[0]%n;};
  let s='';for(let i=0;i<6;i++)s+=a[x(a.length)];for(let i=0;i<2;i++)s+=r[x(r.length)];
  const i=document.getElementById('asf-sifre');if(i){i.type='text';i.value=s;}
}
function asHesapForm(id,sadeceSifre){
  const h=id?ASH.find(x=>x.id===id):null;ASH_DUZ=id||null;
  document.getElementById('m-asistan-title').textContent=sadeceSifre?L3('Şifre belirle','Set password','Задать пароль'):h?L3('Asistanı düzenle','Edit assistant','Изменить ассистента'):L3('Yeni asistan','New assistant','Новый ассистент');
  const kisimlar=[];
  if(!sadeceSifre){
    kisimlar.push(`<div class="field"><label>${L3('Ad Soyad','Full name','Имя и фамилия')}</label><input class="eg-in" id="asf-ad" type="text" maxlength="40" value="${h?asEsc(h.ad):''}" placeholder="${L3('Örn. Deniz Yılmaz','e.g. Deniz Yilmaz','Напр. Дениз Йылмаз')}"/></div>`);
    kisimlar.push(`<div class="field"><label>${L3('Kullanıcı adı','Username','Имя пользователя')}</label><input class="eg-in" id="asf-kullanici" type="text" maxlength="30" autocapitalize="none" autocorrect="off" spellcheck="false" value="${h?asEsc(h.kullanici):''}" placeholder="deniz"/></div><div class="as-form-not" style="margin-top:-6px;">${L3('3–30 karakter: küçük harf, rakam, nokta, tire, alt çizgi. Büyük/küçük harf fark etmez.','3–30 characters: letters, digits, dot, dash, underscore. Case does not matter.','3–30 символов: буквы, цифры, точка, дефис, подчёркивание. Регистр не важен.')}</div>`);
  }else{
    kisimlar.push(`<div style="font-size:14px;font-weight:600;margin-bottom:10px;">${asEsc(h.ad)} <span style="font-weight:400;color:var(--text3);">@${asEsc(h.kullanici)}</span></div>`);
  }
  kisimlar.push(`<div class="field"><label>${h&&!sadeceSifre?L3('Yeni şifre (boş bırakırsan değişmez)','New password (leave empty to keep)','Новый пароль (пусто — без изменений)'):L3('Şifre','Password','Пароль')}</label><div class="as-sifre-satir"><input class="eg-in" id="asf-sifre" type="password" autocomplete="new-password" maxlength="100"/><button class="btn btn-ghost" type="button" onclick="asSifreOner()">${L3('Öner','Suggest','Подобрать')}</button></div></div>
    <div class="as-form-not">${L3('En az 6 karakter. Şifre kaydedildikten sonra bir daha görüntülenemez; asistana kaydetmeden önce iletin. Şifre değişince asistanın açık oturumları kapanır.','At least 6 characters. The password cannot be viewed again after saving, so pass it on first. Changing it signs the assistant out everywhere.','Не менее 6 символов. После сохранения пароль посмотреть нельзя — передайте его заранее. После смены пароля все сеансы ассистента завершаются.')}</div>`);
  document.getElementById('m-asistan-content').innerHTML=kisimlar.join('')+`<div style="display:flex;gap:8px;margin-top:6px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-asistan')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="asf-kaydet" onclick="asHesapKaydet(${sadeceSifre?'true':'false'})">${t('btn_kaydet')}</button></div>`;
  openModal('m-asistan');
}
async function asHesapKaydet(sadeceSifre){
  const h=ASH_DUZ?ASH.find(x=>x.id===ASH_DUZ):null;
  const hata=m=>{showToast(m,'error');};
  const sifre=(document.getElementById('asf-sifre')||{}).value||'';
  let ad=h?h.ad:'',kullanici=h?h.kullanici:'';
  if(!sadeceSifre){
    ad=((document.getElementById('asf-ad')||{}).value||'').trim();
    kullanici=((document.getElementById('asf-kullanici')||{}).value||'').trim().toLowerCase();
    if(!ad){hata(L3('Ad soyad zorunlu.','Full name is required.','Укажите имя и фамилию.'));return;}
    if(!/^[a-z0-9._-]{3,30}$/.test(kullanici)){hata(L3('Kullanıcı adı 3–30 karakter olmalı (harf, rakam, . - _).','Username must be 3–30 characters (letters, digits, . - _).','Имя пользователя: 3–30 символов (буквы, цифры, . - _).'));return;}
    if(ASH.some(x=>x.kullanici===kullanici&&x.id!==(h&&h.id))){hata(L3('Bu kullanıcı adı başka bir asistanda kullanılıyor.','This username is already used by another assistant.','Это имя пользователя уже занято другим ассистентом.'));return;}
  }
  if((!h||sadeceSifre||sifre)&&sifre.length<6){hata(L3('Şifre en az 6 karakter olmalı.','Password must be at least 6 characters.','Пароль должен быть не короче 6 символов.'));return;}
  const btn=document.getElementById('asf-kaydet');if(btn)btn.disabled=true;
  try{
    const veri={ad,kullanici};
    if(sifre){
      const tuz=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
      veri.tuz=tuz;veri.iter=100000;veri.hash=await asSifreOzetle(sifre,tuz);veri.surum=((h&&h.surum)||0)+1;
    }
    if(h)await db.collection('asistan_hesaplar').doc(h.id).update(veri);
    else await db.collection('asistan_hesaplar').add({...veri,aktif:true,olusturma:Date.now()});
    closeModal('m-asistan');
    toastGoster('✓ '+(h?L3('Kaydedildi','Saved','Сохранено'):L3('Asistan eklendi','Assistant added','Ассистент добавлен')));
    ASH=await fsTumBelgeler('asistan_hesaplar');asistanSayfaCiz();
  }catch(e){showToast(e.message||'Hata','error');if(btn)btn.disabled=false;}
}
async function asHesapDurum(id){
  const h=ASH.find(x=>x.id===id);if(!h)return;
  const yeni=h.aktif===false;
  try{
    await db.collection('asistan_hesaplar').doc(id).update({aktif:yeni});
    h.aktif=yeni;asistanSayfaCiz();
    toastGoster(yeni?L3('Hesap açıldı','Account enabled','Учётная запись включена'):L3('Hesap devre dışı; açık oturum kapanır','Account disabled; open sessions end','Учётная запись отключена; открытые сеансы завершатся'));
  }catch(e){showToast(e.message||'Hata','error');}
}
function asHesapSil(id){
  const h=ASH.find(x=>x.id===id);if(!h)return;
  confirm_(L3('Asistanı sil','Delete assistant','Удалить ассистента'),h.ad+' (@'+h.kullanici+') '+L3('silinsin mi? Bu işlem geri alınamaz; yaptığı yoklama kayıtları durur.','will be deleted. This cannot be undone; the attendance records already taken stay.','будет удалён(а). Это нельзя отменить; уже сделанные отметки сохранятся.'),async()=>{
    try{await db.collection('asistan_hesaplar').doc(id).delete();ASH=ASH.filter(x=>x.id!==id);asistanSayfaCiz();toastGoster(L3('Asistan silindi','Assistant deleted','Ассистент удалён'));}
    catch(e){showToast(e.message||'Hata','error');}
  });
}
</script>
"""

def uygula(s):
    # 1) Sözlük anahtarları (statik HTML ve sayfa başlığı için)
    for dil, ek in SOZLUK.items():
        eg = {'tr': "eg_tab:'Eğitmen',", 'en': "eg_tab:'Instructor',", 'ru': "eg_tab:'Преподаватель',"}[dil]
        s = rep(s, "    " + eg, "    " + ek + eg)

    # 2) CSS: </head> öncesi
    i = s.index('</head>')
    s = s[:i] + CSS + s[i:]

    # 3) Giriş sekmesi + alanları
    s = rep(s, """<button class="login-mode-btn" id="lmode-egitmen" onclick="loginModeSet('egitmen')" data-i18n="eg_tab">Eğitmen</button>
""", """<button class="login-mode-btn" id="lmode-egitmen" onclick="loginModeSet('egitmen')" data-i18n="eg_tab">Eğitmen</button>
""" + LOGIN_BTN)
    s = rep(s, """    <div class="login-error" id="login-error" data-i18n="hatali_sifre">""", LOGIN_ALANLAR + """    <div class="login-error" id="login-error" data-i18n="hatali_sifre">""")
    s = rep(s, "['login-eg-tel',0],['login-eg-sifre',1]];", "['login-eg-tel',0],['login-eg-sifre',1],['login-as-kullanici',0],['login-as-sifre',1]];")

    # 4) Asistan ekranı (eğitmen ekranının başlığıyla aynı marka)
    i = s.index('<div id="egitmen-screen">')
    j = s.index('<div class="portal-marka">', i)
    k = s.index('</div></div>', j)  # marka kapanışı: ...</div></div> (portal-marka + topbar-title)
    marka = s[j + len('<div class="portal-marka">'):k + len('</div>')]
    ekran = EKRAN.replace('__MARKA__', marka.replace('id="tbgp2"', 'id="tbgp3"').replace('url(#tbgp2)', 'url(#tbgp3)'))
    s = rep(s, "<!-- Admin Bildirimler Modal -->", ekran + "\n<!-- Admin Bildirimler Modal -->")

    # 5) Yönetim sayfası + modal + menü düğmesi
    s = rep(s, '<div class="page" id="pg-subeler">', SAYFA + '<div class="page" id="pg-subeler">')
    s = rep(s, "<!-- Admin Bildirimler Modal -->", MODAL + "<!-- Admin Bildirimler Modal -->")
    s = rep(s, """onclick="yonetimSayfaAc(studyoSayfaAc)">🎛 <span data-i18n="studyo_yonetimi">Stüdyolar</span></button>
""", """onclick="yonetimSayfaAc(studyoSayfaAc)">🎛 <span data-i18n="studyo_yonetimi">Stüdyolar</span></button>
        <button class="btn" id="drawerBtnAsistan" style="width:100%;margin-bottom:10px;background:var(--greenbg,rgba(52,211,153,.12));color:var(--green,#34d399);border:1px solid #34d39945;" onclick="yonetimSayfaAc(asistanSayfaAc)">🙋 <span data-i18n="asistanlar">Asistanlar</span></button>
""")
    s = rep(s, "#pg-studyolar>*,#pg-subeler>*,", "#pg-studyolar>*,#pg-subeler>*,#pg-asistanlar>*,")
    s = rep(s, "const RAPOR_SAYFA_ID_LISTESI=['studyolar','subeler',", "const RAPOR_SAYFA_ID_LISTESI=['studyolar','subeler','asistanlar',")

    # 6) Yoklama günlüğü: Asistan filtresi + rozet
    s = rep(s, """<button class="tab-btn" id="ylog-f-yonetici" onclick="yoklamaLogFiltre('yonetici')">Yönetici</button>""",
            """<button class="tab-btn" id="ylog-f-yonetici" onclick="yoklamaLogFiltre('yonetici')">Yönetici</button>
        <button class="tab-btn" id="ylog-f-asistan" onclick="yoklamaLogFiltre('asistan')" data-i18n="as_tab">Asistan</button>""")
    s = rep(s, "['hepsi','egitmen','yonetici'].forEach(k=>document.getElementById('ylog-f-'+k).classList.toggle('active',k==='hepsi'));",
            "['hepsi','egitmen','yonetici','asistan'].forEach(k=>document.getElementById('ylog-f-'+k).classList.toggle('active',k==='hepsi'));")
    s = rep(s, "['hepsi','egitmen','yonetici'].forEach(x=>document.getElementById('ylog-f-'+x).classList.toggle('active',x===k));",
            "['hepsi','egitmen','yonetici','asistan'].forEach(x=>document.getElementById('ylog-f-'+x).classList.toggle('active',x===k));")
    s = rep(s, "    const eg=l.kaydeden==='egitmen';\n    const renk=eg?'var(--cyan,#22d3ee)':'var(--purple)';",
            "    const eg=l.kaydeden==='egitmen',asi=l.kaydeden==='asistan';\n    const renk=eg?'var(--cyan,#22d3ee)':asi?'var(--green,#34d399)':'var(--purple)';")
    s = rep(s, """<span class="badge ${eg?'badge-cyan':'badge-purple'}">${eg?'Eğitmen':'Yönetici'}</span>""",
            """<span class="badge ${eg?'badge-cyan':asi?'badge-green':'badge-purple'}">${eg?'Eğitmen':asi?t('as_tab'):'Yönetici'}</span>""")

    # 7) Ekran, sayfa mantığı (JS) — </body> öncesi
    # JS iki parça: işlevler ana betikten ÖNCE (açılış zinciri asistanLoginKontrol'ü ana betik içinde çağırır), sarmalayıcılar ana betikten SONRA
    b = JS.index('/*WRAP-BASLA*/'); c = JS.index('/*WRAP-BITIS*/') + len('/*WRAP-BITIS*/')
    wrap = '<script id="asistan-paneli-sarmal">\n' + JS[b:c] + '\n</script>\n'
    ana = JS[:b] + JS[c:]
    ac = s.index('<script>\n// ── Firestore REST API')   # ana betiğin başı (açılış zinciri bu betiğin sonunda)
    assert ac < s.index('// Başlangıç\napplyLang();')
    s = s[:ac] + ana + s[ac:]
    i = s.rindex('</body>')
    s = s[:i] + wrap + s[i:]

    # 8) Açılış zinciri: asistan oturumu önce kontrol edilir
    s = rep(s, "if(egitmenLoginKontrol()){\n  egitmenBaslat();", "if(asistanLoginKontrol()){\n  asistanBaslat();\n} else if(egitmenLoginKontrol()){\n  egitmenBaslat();")
    return s
