import { guvenliDeger } from '../cekirdek/guvenli-metin.js';
import { db } from '../cekirdek/veritabani.js';
import { L3, LANG, LC, t } from '../dil/ceviri.js';
import { portalApiAnonim, srvMsg } from '../egitmen-paneli/baglanti.js';
import { showToast, toastGoster } from '../ortak/bildirim-kutusu.js';
import { closeModal, confirm_, openModal } from '../ortak/pencere.js';
import { odemeSatirSigdir } from '../ortak/sigdirma.js';
import { PORTAL_API } from '../portal/portal-baglanti.js';
import { openRaporSayfa } from '../rapor/rapor-gezinme.js';
import { fsTumBelgeler } from '../yonetim/yedekleme.js';
import { YETKI_SAHIP_MI } from '../yonetim/yetkiler.js';

/* ═══════ ASİSTAN PANELİ ═══════
   Giriş: kullanıcı adı + şifre (sahip Yönetim → Asistanlar'dan tanımlar). Yalnızca BUGÜNÜN sınıflarının yoklaması alınır/güncellenir;
   tarihi sunucu belirler. Kayıtlar yönetim panelindeki yoklamayla aynı koleksiyona (yoklamalar) düşer. */
export let AS_TOKEN=null,AS={tarih:'',ad:'',siniflar:[]},AS_SEC={},AS_ORIJ={},AS_ACIK=null,AS_ILK=true,AS_HATA='',AS_KAYDEDILIYOR=false;
export const asEsc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AS_SRV={
  'Kullanıcı adı ve şifre zorunludur.':['Kullanıcı adı ve şifre zorunludur.','Username and password are required.','Укажите имя пользователя и пароль.'],
  'Kullanıcı adı veya şifre hatalı.':['Kullanıcı adı veya şifre hatalı.','Incorrect username or password.','Неверное имя пользователя или пароль.'],
  'Bu hesap devre dışı. Stüdyo yönetimiyle iletişime geçin.':['Bu hesap devre dışı. Stüdyo yönetimiyle iletişime geçin.','This account is disabled. Please contact the studio management.','Эта учётная запись отключена. Обратитесь в администрацию студии.'],
  'Bugün bu sınıfın dersi yok.':['Bugün bu sınıfın dersi yok.','This class has no lesson today.','Сегодня у этой группы нет занятия.'],
  'Listede olmayan öğrenci seçildi.':['Listede olmayan öğrenci seçildi.','A student who is not on the list was selected.','Выбран ученик, которого нет в списке.'],
  'Sınıf bulunamadı.':['Sınıf bulunamadı.','Class not found.','Группа не найдена.'],
  'Sınıf aktif değil.':['Sınıf aktif değil.','This class is not active.','Группа не активна.'],
};
export function asSrvMsg(m){const x=AS_SRV[m];if(x)return L3(x[0],x[1],x[2]);return srvMsg(m);}
export function asistanLoginKontrol(){
  try{const tk=sessionStorage.getItem('asistan_token')||localStorage.getItem('asistan_token');if(tk){AS_TOKEN=tk;document.getElementById('login-screen').style.display='none';return true;}}catch(e){}
  return false;
}
let k;
export async function asApi(islem,ekstra){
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
export async function asistanLoginDene(){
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
export function asistanCikis(){
  if(AS_TOKEN){try{fetch(PORTAL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({islem:'cikis',token:AS_TOKEN}),keepalive:true});}catch(e){}}
  try{sessionStorage.removeItem('asistan_token');localStorage.removeItem('asistan_token');}catch(e){}
  AS_TOKEN=null;location.reload();
}
export let AS_ILKG=false;
export function asSifreModal(){
  const alan=(id,ad,ac)=>`<div class="field"><label>${ad}</label><input class="eg-in" id="${id}" type="password" maxlength="60" autocomplete="${ac}"/></div>`;
  document.getElementById('m-kayit-islem-title').textContent=AS_ILKG?t('sifre_belirle'):t('sifre_degistir');
  document.getElementById('m-kayit-islem-content').innerHTML=(AS_ILKG?'':alan('ass-eski',t('mevcut_sifre'),'current-password'))+alan('ass-yeni',t('yeni_sifre'),'new-password')+alan('ass-tekrar',t('tekrar'),'new-password')+
    `<div class="as-form-not">${L3('En az 6 karakter. Diğer cihazlardaki oturumların kapanır.','At least 6 characters. You will be signed out on other devices.','Не короче 6 символов. На других устройствах сеансы завершатся.')}</div>
    <div style="display:flex;gap:8px;margin-top:14px;">${AS_ILKG?'':`<button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-kayit-islem')">${t('btn_iptal')}</button>`}<button class="btn btn-accent" style="flex:1;" id="ass-kaydet" onclick="asSifreKaydet()">${t('btn_kaydet')}</button></div>`;
  openModal('m-kayit-islem');
}
export async function asSifreKaydet(){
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
export function asistanBaslat(){
  document.body.classList.add('portal-modu');
  document.getElementById('asistan-screen').style.display='flex';
  const lb=document.getElementById('langBtnAs');if(lb)lb.textContent=LANG.toUpperCase();
  asRender();
  asYukle();
}
const asKirli=id=>{const a=AS_SEC[id],b=AS_ORIJ[id];if(!a||!b)return false;if(a.size!==b.size)return true;for(const x of a)if(!b.has(x))return true;return false;};
const asHerhangiKirli=()=>AS.siniflar.some(s=>s.durum==='acik'&&asKirli(s.id));
export async function asYukle(){
  try{
    const d=await asApi('a_bugun');if(d.ilkGiris){asIlkGiris(d.ad);return;}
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
export function asRender(){
  const el=document.getElementById('as-icerik');if(!el)return;
  document.getElementById('as-selam').textContent=L3('Merhaba','Hello','Здравствуйте')+(AS.ad?', '+AS.ad:'')+'!';try{odemeSatirSigdir();}catch(e){}
  document.getElementById('as-sifre-btn').style.display=AS_ILKG?'none':''; // ilk girişte kartın kendi düğmesi var
  document.getElementById('as-tarih').textContent=AS.tarih?asTarihYaz(AS.tarih):'';
  const cb=document.getElementById('as-cikis-btn');if(cb){const x=L3('Çıkış','Log out','Выйти');cb.title=x;cb.setAttribute('aria-label',x);}
  if(AS_ILKG){const h=asIlkKart();if(el.__ilk!==h||!el.querySelector('.as-bos')){el.innerHTML=h;el.__ilk=h;}return;}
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
  const tel=s.telafi?`<span class="as-telafi">${L3('Telafi Dersi','Make-up Lesson','Отработка')}${s.telafi.ek&&s.telafi.saat?' '+asEsc(s.telafi.saat):''}</span>`:'';
  const alt=[etk,asEsc((s.egitmenler||[]).join(', '))].filter(Boolean).join(' · ');
  return `<div class="as-kart ${s.alindi?'k-tamam':''} ${acikMi?'acik':''}" id="as-k-${asEsc(s.id)}" data-sinif="${asEsc(s.id)}">
    <div class="as-bas" data-bas="${asEsc(s.id)}"><span class="as-saat">${asEsc(s.saat||'—')}</span><div class="as-orta"><div class="as-ad tek-satir-sigdir">${asEsc(s.ad)}</div>${tel?`<div class="as-alt">${tel}</div>`:''}${alt?`<div class="as-alt">${alt}</div>`:''}</div>${rozet}<span class="chev-btn" style="--kart-renk:var(--kc)">›</span></div>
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
/* ═══════ YÖNETİM → ASİSTANLAR (yalnızca sahip) ═══════ */
let ASH=[],ASH_YUKLENDI=false,ASH_DUZ=null;
export async function asistanSayfaAc(){
  if(typeof YETKI_SAHIP_MI!=='undefined'&&!YETKI_SAHIP_MI){showToast(L3('Asistanları yalnızca işletme sahibi yönetebilir.','Only the studio owner can manage assistants.','Ассистентами может управлять только владелец студии.'),'error');return;}
  ASH_YUKLENDI=false;
  openRaporSayfa('asistanlar','asistanlar',asistanSayfaCiz);
  try{ASH=await fsTumBelgeler('asistan_hesaplar');ASH_YUKLENDI=true;}catch(e){showToast(L3('Asistan listesi okunamadı: ','Could not load assistants: ','Не удалось загрузить ассистентов: ')+e.message,'error');}
  asistanSayfaCiz();
}
export function asZamanYaz(ms){try{return new Date(ms).toLocaleString(LC(),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}}
export function asistanSayfaCiz(){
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
      <button class="btn btn-ghost btn-sm" onclick="asHesapDurum('${asEsc(h.id)}')">${aktif?L3('Kapat','Disable','Отключить'):L3('Aç','Enable','Включить')}</button></div></div>`;
  }).join(''):`<div style="text-align:center;color:var(--text3);padding:26px 0;">${L3('Henüz asistan eklenmedi.','No assistants yet.','Ассистентов пока нет.')}</div>`);
}
export async function asSifreOzetle(sifre,tuz){
  const enc=new TextEncoder();
  const k=await crypto.subtle.importKey('raw',enc.encode(sifre),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(tuz),iterations:100000},k,256);
  return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function asSifreOner(){
  const a='abcdefghjkmnpqrstuvwxyz',r='23456789',x=n=>{const b=new Uint32Array(1);crypto.getRandomValues(b);return b[0]%n;};
  let s='';for(let i=0;i<6;i++)s+=a[x(a.length)];for(let i=0;i<2;i++)s+=r[x(r.length)];
  const i=document.getElementById('asf-sifre');if(i){i.type='text';i.value=s;}
}
export function asHesapForm(id,sadeceSifre){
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
    <div class="as-form-not">${L3('En az 6 karakter. Şifre kaydedildikten sonra bir daha görüntülenemez; asistana kaydetmeden önce iletin. Şifre değişince asistanın açık oturumları kapanır; ilk girişte kendi şifresini belirlemek zorundadır.','At least 6 characters. The password cannot be viewed again after saving, so pass it on first. Changing it signs the assistant out everywhere.','Не менее 6 символов. После сохранения пароль посмотреть нельзя — передайте его заранее. После смены пароля все сеансы ассистента завершаются.')}</div>`);
  document.getElementById('m-asistan-content').innerHTML=kisimlar.join('')+`<div style="display:flex;gap:8px;margin-top:6px;"><button class="btn btn-ghost" style="flex:1;" onclick="closeModal('m-asistan')">${t('btn_iptal')}</button><button class="btn btn-accent" style="flex:1;" id="asf-kaydet" onclick="asHesapKaydet(${sadeceSifre?'true':'false'})">${t('btn_kaydet')}</button></div>`;
  openModal('m-asistan');
}
export async function asHesapKaydet(sadeceSifre){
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
      veri.tuz=tuz;veri.iter=100000;veri.hash=await asSifreOzetle(sifre,tuz);veri.surum=((h&&h.surum)||0)+1;veri.gecici=true;
    }
    if(h)await db.collection('asistan_hesaplar').doc(h.id).update(veri);
    else await db.collection('asistan_hesaplar').add({...veri,aktif:true,olusturma:Date.now()});
    closeModal('m-asistan');
    toastGoster('✓ '+(h?L3('Kaydedildi','Saved','Сохранено'):L3('Asistan eklendi','Assistant added','Ассистент добавлен')));
    ASH=await fsTumBelgeler('asistan_hesaplar');asistanSayfaCiz();
  }catch(e){showToast(e.message||'Hata','error');if(btn)btn.disabled=false;}
}
export async function asHesapDurum(id){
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

// Başka modüllerden değiştirilebilen değerler
export function ata_AS_ILK(v) { return (AS_ILK = v); }
export function ata_AS_TOKEN(v) { return (AS_TOKEN = v); }
export function ata_asApi(v) { return (asApi = v); }
export function ata_asistanCikis(v) { return (asistanCikis = v); }

export function baslat() {
k=localStorage.getItem('asistan_kullanici');
document.addEventListener('DOMContentLoaded',()=>{const i=document.getElementById('login-as-kullanici');if(i&&k)i.value=k;});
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
}
