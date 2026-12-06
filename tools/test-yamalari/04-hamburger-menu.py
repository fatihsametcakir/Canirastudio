"""TEST-only: Hamburger menü yeniden tasarım (sade kart standardı) + kullanım kolaylığı:
bölüm başlıkları (Günlük/Yönetim/Uygulama), tek açık bölüm, rozetler (şüpheli kayıt, yedek durumu), satır alt yazıları,
'Tehlikeli işlemler' bölümü, 44px dokunma alanı, Parametreler'de değer önizlemesi; Eğitmenler/Parametreler/Veri Kontrolü sade kartlar.
Bilgiler ve işlevler aynı; yalnızca yerleşim ve görünüm. GERİ ALMAK: bu dosyayı sil, python3 tools/test-uret.py çalıştır."""
CSS = r'''
/* Hamburger menü: sade standart (Aralık 2026) */
:root:root .drawer{border:1px solid var(--border2)!important;border-radius:26px;box-shadow:0 18px 48px -12px rgba(0,0,0,.7)!important;background:color-mix(in srgb,var(--surface) 94%,transparent)}
:root:root .drawer .drawer-header::after{background:var(--border2)!important;opacity:1;height:1px}
:root:root .drawer .drawer-close{background:color-mix(in srgb,var(--b-no) 12%,transparent)!important;border:1px solid color-mix(in srgb,var(--b-no-k) 55%,transparent)!important;color:var(--b-no-k)!important;box-shadow:none!important}
.mn-grup{font-size:10.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--text3);margin:12px 14px 2px;display:flex;align-items:center;gap:8px}
.mn-grup::after{content:'';flex:1;height:1px;background:var(--border2)}
.mn-grup:first-of-type{margin-top:6px}
:root:root .drawer .drawer-hizli{gap:var(--bosluk)!important;padding:6px 12px 2px!important}
:root:root .drawer .drawer-hizli .drawer-btn{--k:var(--sade-g);background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;color:var(--text)!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;border-radius:var(--kart-r)!important;box-shadow:none!important;margin:0!important;font-weight:600;min-height:46px!important;height:46px}
:root:root .drawer .drawer-hizli .dh-ik{filter:saturate(.7)}
:root:root .drawer .acc-item,:root:root .page .acc-item{--ic:var(--sade-g);--k:var(--sade-g);margin:var(--bosluk) 12px!important;border-radius:var(--kart-r)!important;background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;box-shadow:none!important}
:root:root .acc-item:has(#acc-veri),:root:root .acc-item:has(#acc-tehlike){--ic:color-mix(in srgb,var(--b-no-k) 80%,var(--sade-g));--k:var(--ic)}
:root:root .acc-item:has(.acc-body.open){background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;box-shadow:none!important}
:root:root .acc-head{padding:8px 12px;min-height:48px;box-sizing:border-box}
:root:root .acc-title{font-size:12.5px;font-weight:600;letter-spacing:.07em;gap:10px;min-width:0;flex:1}
:root:root .acc-icon{width:28px;height:28px;flex:none;font-size:14px;border:1px solid color-mix(in srgb,var(--k,var(--sade-g)) 35%,transparent)!important;background:color-mix(in srgb,var(--k,var(--sade-g)) 14%,transparent)!important;box-shadow:none!important;color:var(--text2)!important;transform:none!important}
:root:root .acc-arrow{width:24px;height:24px;flex:none;border:none!important;background:transparent!important;box-shadow:none!important;color:var(--text3)!important;font-size:20px;padding:0 0 2px}
:root:root .acc-arrow.open{color:var(--text)!important}
:root:root .acc-body{border-top:1px solid color-mix(in srgb,var(--k,var(--sade-g)) 22%,var(--border2));padding:8px 10px 10px}
.mn-bt{display:flex;flex-direction:column;min-width:0;gap:1px}
.mn-bt-r{display:flex;align-items:center;gap:6px}
.mn-alt{font-size:11px;font-weight:400;letter-spacing:0;text-transform:none;color:var(--text3);line-height:1.25;white-space:normal}
.mn-roz{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 6px;border-radius:99px;font-size:10.5px;font-weight:700;letter-spacing:0;border:1px solid color-mix(in srgb,var(--b-dk-k) 75%,transparent);color:color-mix(in srgb,var(--b-dk-k) 100%,var(--text) 30%);background:color-mix(in srgb,var(--b-dk) 14%,transparent)}
.mn-nokta{width:9px;height:9px;border-radius:50%;background:var(--sade-g);flex:none}
.mn-nokta.ok{background:var(--b-ok-k)}.mn-nokta.uy{background:var(--b-dk-k)}.mn-nokta.hata{background:var(--b-no-k)}
:root:root:root .drawer .acc-body>.btn:not(.btn-accent):not(.btn-purple):not(.b-ok):not(.btn-danger),:root:root:root .drawer .acc-body>.drawer-btn{background:color-mix(in srgb,var(--sade-g) 8%,transparent)!important;color:var(--text)!important;border:1px solid var(--border2)!important;border-radius:var(--radius-sm)!important;box-shadow:none!important;justify-content:flex-start;text-align:left;font-weight:500;font-size:13.5px;padding:8px 12px;min-height:48px;margin-bottom:var(--bosluk)!important;background-image:none!important}
:root:root:root .drawer .acc-body>.btn.btn-danger,:root:root:root .drawer .acc-body>.btn.b-no{background:color-mix(in srgb,var(--b-no) 14%,transparent)!important;border:1px solid var(--b-no-k)!important;color:var(--b-no-k)!important;justify-content:flex-start;text-align:left;min-height:48px;font-weight:500;font-size:13.5px;padding:8px 12px}
:root:root:root #acc-yonetim>.btn.mn-satir{border:1px solid var(--border2)!important;box-shadow:none!important}
.btn.mn-satir{align-items:center;gap:10px;width:100%}
.btn.mn-satir:not([style*="display:none"]):not([style*="display: none"]){display:flex!important}
.mn-ik{width:24px;text-align:center;flex:none;font-size:16px}
.mn-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.2}
.mn-l{font-size:13.5px;font-weight:600}
.mn-s{font-size:11px;font-weight:400;color:var(--text3);white-space:normal}
.btn.b-no .mn-s{color:color-mix(in srgb,var(--b-no-k) 80%,var(--text3))}
.mn-ok{flex:none;color:var(--text3);font-size:18px;line-height:1}
:root:root .drawer .cikis-btn.cikis-kirmizi{background:var(--b-no)!important;border:1px solid var(--b-no-k)!important;color:#fff!important;box-shadow:none!important;border-radius:var(--radius-sm);min-height:46px}
:root:root .drawer>div:last-child{border-top:1px solid var(--border2)!important}
/* Menüden açılan sayfalar: Eğitmenler / Parametreler kartları sade */
:root:root #pg-egitmenler .kart-acc-hazir,:root:root #pg-egitmen-panel .kart-acc-hazir{--k:var(--sade-g);background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;border-radius:var(--kart-r)!important;box-shadow:none!important;margin-bottom:var(--bosluk)!important}
:root:root #pg-egitmenler .kart-acc-baslik,:root:root #pg-egitmen-panel .kart-acc-baslik{--kart-renk:var(--sade-g)!important;color:var(--text)!important;font-weight:600;letter-spacing:.07em;align-items:center;gap:8px;min-height:44px}
:root:root #pg-egitmenler .kart-acc-baslik::after,:root:root #pg-egitmen-panel .kart-acc-baslik::after{width:24px;height:24px;border:none!important;background:transparent!important;color:var(--text3)!important;margin-left:8px!important}
.mn-onz{margin-left:auto;font-family:Fraunces,serif;font-size:12.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--text2);white-space:nowrap}
:root:root #pg-egitmenler .egitmen-pay-kart{background:color-mix(in srgb,var(--sade-g) 8%,var(--surface))!important;border:1px solid var(--border2)!important;box-shadow:none!important}
/* Veri Kontrolü: renkli kenarlar yerine sade kart */
#veri-kontrol div[style*="border-left:4px solid"]{background:color-mix(in srgb,var(--sade-g) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-left:4px solid var(--sade-g)!important;border-radius:var(--kart-r)!important}
'''
JS = r'''
<script>
/* Hamburger menü düzeni (test): bölümler, alt yazılar, rozetler, tek açık bölüm */
(function(){
var MK={
 g_gunluk:['Günlük','Daily','Ежедневно'],g_yonetim:['Yönetim','Management','Управление'],g_uygulama:['Uygulama','App','Приложение'],
 t_tehlike:['Tehlikeli işlemler','Danger zone','Опасные действия'],
 s_yonetim:['Eğitmenler, parametreler, şubeler','Instructors, parameters, branches','Преподаватели, параметры, филиалы'],
 s_tema:['Görünümü seç','Choose appearance','Выбрать оформление'],
 s_guvenlik:['Şifre, ad ve kullanıcılar','Password, name and users','Пароль, имя и пользователи'],
 s_yedek:['Yedek durumu ve geri yükleme','Backup status and restore','Статус копий и восстановление'],
 s_excel:['Tüm sekmeler tek dosyada','All tabs in one file','Все вкладки в одном файле'],
 s_pwa:['Ana ekrana ekle','Add to home screen','Добавить на главный экран'],
 s_birlestir:['Özel ders öğrencilerini birleştir','Merge private-lesson students','Объединить учеников индивидуальных'],
 s_veri:['Kontrol, günlük ve denetimler','Checks, log and audits','Проверки, журнал и аудит'],
 s_tehlike:['Kalıcı silme işlemleri','Permanent deletions','Безвозвратное удаление'],
 r_egitmen:['Eğitmen listesi ve pay oranları','Instructor list and pay rates','Список преподавателей и ставки'],
 r_param:['Tatil, kira ve ek giderler','Holidays, rent and extra costs','Праздники, аренда и доп. расходы'],
 r_wa:['Hatırlatma mesaj şablonları','Reminder message templates','Шаблоны сообщений'],
 r_sube:['Şubeleri yönet','Manage branches','Управление филиалами'],
 r_studyo:['Stüdyoları yönet','Manage studios','Управление студиями'],
 r_onay:['Onay kuralları','Approval rules','Правила подтверждения'],
 r_vkontrol:['Şüpheli kayıtları gösterir','Shows suspicious records','Показывает подозрительные записи'],
 r_hata:['Bu cihazdaki son hatalar','Recent errors on this device','Последние ошибки на устройстве'],
 r_cakisan:['Çakışan ödemeleri tarar','Scans overlapping payments','Ищет пересекающиеся платежи'],
 r_ozelsaat:['Paket saatlerini denetler','Audits package hours','Проверяет часы пакетов'],
 r_tel:['Telefonu eksik öğrenciler','Students missing a phone number','Ученики без телефона'],
 r_ogsil:['Öğrenciyi kalıcı siler','Deletes a student permanently','Удаляет ученика навсегда'],
 r_sinsil:['Sınıfı kalıcı siler','Deletes a class permanently','Удаляет класс навсегда']
};
var SATIR=[['openEgitmenlerSayfa','r_egitmen'],['openEgitmenGiderler','r_param'],['openWaSablonModal','r_wa'],['subeSayfaAc','r_sube'],['studyoSayfaAc','r_studyo'],['onayAyarAc','r_onay'],['veriKontrolAc','r_vkontrol'],['hataLogAc','r_hata'],['openCakisanOdemelerModal','r_cakisan'],['ozelSaatDenetimi','r_ozelsaat'],['openTelEksikModal','r_tel'],["veriSilAc('ogrenci')",'r_ogsil'],["veriSilAc('sinif')",'r_sinsil']];
var ACCALT={'acc-yonetim':'s_yonetim','acc-tema':'s_tema','acc-guvenlik':'s_guvenlik','acc-yedek':'s_yedek','acc-excel':'s_excel','acc-pwa':'s_pwa','acc-birlestir':'s_birlestir','acc-veri':'s_veri','acc-tehlike':'s_tehlike'};
var DIN={veriN:null,yedekYas:null};
function mt(k){var a=MK[k];if(!a)return '';return LANG==='en'?a[1]:LANG==='ru'?a[2]:a[0];}
function dinMetin(k){
  if(k==='s_veri'&&DIN.veriN>0)return LANG==='en'?DIN.veriN+' suspicious records':LANG==='ru'?DIN.veriN+' подозрительных записей':DIN.veriN+' şüpheli kayıt';
  if(k==='s_yedek'&&DIN.yedekYas!==null){var y=DIN.yedekYas;
    if(y<0)return LANG==='en'?'No backup found':LANG==='ru'?'Копия не найдена':'Yedek bulunamadı';
    var g=y===0?(LANG==='en'?'today':LANG==='ru'?'сегодня':'bugün'):y===1?(LANG==='en'?'yesterday':LANG==='ru'?'вчера':'dün'):(LANG==='en'?y+' days ago':LANG==='ru'?y+' дн. назад':y+' gün önce');
    return (LANG==='en'?'Last backup: ':LANG==='ru'?'Последняя копия: ':'Son yedek: ')+g;}
  return null;
}
window.menuAltYazi=function(){
  document.querySelectorAll('#drawer [data-mk]').forEach(function(e){var k=e.getAttribute('data-mk');var d=dinMetin(k);e.textContent=d!==null?d:mt(k);});
};
function satirYap(b){
  if(b.classList.contains('mn-satir'))return;
  var m=/^\s*(\S+)\s+([\s\S]*)$/.exec(b.innerHTML);if(!m)return;
  var oc=b.getAttribute('onclick')||'',key=null;
  SATIR.forEach(function(s){if(oc.indexOf(s[0])>-1)key=s[1];});
  b.classList.add('mn-satir');
  b.innerHTML='<span class="mn-ik">'+m[1]+'</span><span class="mn-tx"><span class="mn-l">'+m[2]+'</span>'+(key?'<small class="mn-s" data-mk="'+key+'"></small>':'')+'</span><span class="mn-ok">›</span>';
}
function baslikHazirla(item,id){
  var t=item.querySelector('.acc-title');if(!t||t.querySelector('.mn-bt'))return;
  var ic=t.querySelector('.acc-icon');var wrap=document.createElement('span');wrap.className='mn-bt';
  var row=document.createElement('span');row.className='mn-bt-r';
  [].slice.call(t.childNodes).forEach(function(n){if(n!==ic)row.appendChild(n);});
  var s=document.createElement('small');s.className='mn-alt';s.setAttribute('data-mk',ACCALT[id]||'');
  wrap.appendChild(row);wrap.appendChild(s);t.appendChild(wrap);
}
function duzenle(){
  var body=document.querySelector('#drawer .drawer-body');if(!body||body.getAttribute('data-mn'))return;body.setAttribute('data-mn','1');
  var $=function(id){return document.getElementById(id);};
  var hizli=body.querySelector('.drawer-hizli');if(!hizli)return;
  var ayrac=hizli.nextElementSibling;if(ayrac&&ayrac.style&&/height:1px/.test(ayrac.getAttribute('style')||''))ayrac.remove();
  function lbl(k){var d=document.createElement('div');d.className='mn-grup';d.innerHTML='<span data-mk="'+k+'"></span>';return d;}
  var hizli2=document.createElement('div');hizli2.className='drawer-hizli';hizli2.style.cssText='padding:8px 12px 4px;';
  ['drawerBtnKayitTaslak','drawerBtnYarisma'].forEach(function(id){var b=$(id);if(b)hizli2.appendChild(b);});
  // Tehlikeli işlemler bölümü
  var teh=document.createElement('div');teh.className='acc-item';teh.id='acc-tehlike-item';
  teh.innerHTML='<div class="acc-head" onclick="accToggle(\'acc-tehlike\')"><div class="acc-title"><span class="acc-icon">⚠️</span> <span data-mk="t_tehlike"></span></div><span class="acc-arrow" id="arr-acc-tehlike">›</span></div><div class="acc-body" id="acc-tehlike"></div>';
  var tb=teh.querySelector('#acc-tehlike');
  [].slice.call(document.querySelectorAll('#acc-veri .btn-danger')).forEach(function(b){tb.appendChild(b);});
  var par=function(id){var e=$(id);return e?e.parentElement:null;};
  var sira=[lbl('g_gunluk'),hizli,lbl('g_yonetim'),hizli2,$('acc-yonetim-item'),par('acc-guvenlik'),par('acc-yedek'),$('acc-birlestir-item'),par('acc-veri'),teh,lbl('g_uygulama'),par('acc-tema'),par('acc-excel'),par('acc-pwa')];
  sira.forEach(function(e){if(e)body.appendChild(e);});
  // Günlük: Kayıt Formu ve Yarışma yönetim grubuna taşındı; 3 düğme kaldı
  Object.keys(ACCALT).forEach(function(id){var p=par(id);if(p)baslikHazirla(p,id);});
  teh.querySelectorAll('.acc-title').forEach(function(t){});
  [].slice.call(document.querySelectorAll('#acc-yonetim>.btn,#acc-veri>.btn,#acc-tehlike>.btn')).forEach(satirYap);
  // Rozet yerleri
  var vr=document.querySelector('#acc-veri'),vt=vr&&vr.parentElement.querySelector('.mn-bt-r');if(vt){var c=document.createElement('span');c.className='mn-roz';c.id='mn-veri-roz';c.style.display='none';vt.appendChild(c);}
  var yt=document.querySelector('#acc-yedek').parentElement.querySelector('.mn-bt-r');if(yt){var n=document.createElement('span');n.className='mn-nokta';n.id='mn-yedek-nokta';n.style.display='none';yt.appendChild(n);}
  menuAltYazi();
}
window.menuRozetle=function(){
  try{
    var r=veriKontrolHesapla(),K=['manuelHak','ozelDusmeyen','ozelDusumEksik','tekrarKayit','tekrarDonem','hakSifir','cakisma','zincirFark','ilkOdemeGun','tasinmisDonuk','egTutar','ayniAd','kayitsizOdeme','odemesizKayit'];
    var n=0;K.forEach(function(k){n+=((r&&r[k])||[]).length;});DIN.veriN=n;
    var c=document.getElementById('mn-veri-roz');if(c){c.textContent=n;c.style.display=n>0?'inline-flex':'none';}
  }catch(e){}
  try{
    var bitti=function(){
      var G=(typeof _YD!=='undefined'&&_YD.gunler)||null;if(!G)return;
      var bugun=bugunTarih(),yas=-1;
      for(var i=0;i<28;i++){var d=new Date(bugun+'T12:00:00');d.setDate(d.getDate()-i);
        var g=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
        var l=G[g];if(l&&l.some(function(x){return x.durum==='ok'&&!x.eski;})){yas=i;break;}}
      DIN.yedekYas=yas;var nk=document.getElementById('mn-yedek-nokta');
      if(nk){nk.style.display='inline-block';nk.className='mn-nokta '+(yas>=0&&yas<=1?'ok':yas===2?'uy':'hata');}
      menuAltYazi();
    };
    if(typeof _YD!=='undefined'&&_YD.zaman){bitti();}
    var p=yedekDurumYukle();if(p&&p.then)p.then(bitti);else setTimeout(bitti,1500);
  }catch(e){}
  menuAltYazi();
};
// Yalnız menüde tek bölüm açık kalır; açılan bölüm görünür alana kayar
var _acc=window.accToggle;
window.accToggle=function(id){
  var b=document.getElementById(id),ac=b&&!b.classList.contains('open')&&b.closest('#drawer');
  if(ac){document.querySelectorAll('#drawer .acc-body.open').forEach(function(x){if(x.id!==id){x.classList.remove('open');var a=document.getElementById('arr-'+x.id);if(a)a.classList.remove('open');}});}
  _acc(id);
  if(ac)setTimeout(function(){try{b.parentElement.scrollIntoView({block:'nearest',behavior:'smooth'});}catch(e){}},30);
};
var _da=window.drawerAc;
window.drawerAc=function(){_da.apply(this,arguments);try{duzenle();menuAltYazi();setTimeout(window.menuRozetle,80);}catch(e){}};
// Onay Ayarları ve Veri Kontrolü ekranları kapanınca hamburger menüye dönülür (şimdiye dek ana ekrana dönüyordu)
var _ys=window.yonetimSayfaAc;
window.yonetimSayfaAc=function(fn){
  _ys.apply(this,arguments);
  try{
    var ov=document.getElementById('veri-kontrol');
    if(ov&&(fn===window.onayAyarAc||fn===window.veriKontrolAc)){
      var mo=new MutationObserver(function(){if(!document.body.contains(ov)){mo.disconnect();if(!document.querySelector('.overlay.open'))window.drawerAc();}});
      mo.observe(document.body,{childList:true});
    }
  }catch(e){}
};
// Parametreler: kart başlığında güncel değer önizlemesi
function onizle(){
  var pg=document.getElementById('pg-egitmen-panel');if(!pg)return;
  var bugun=bugunTarih(),L=LC(),sa=LANG==='en'?'h':LANG==='ru'?'ч':'sa';
  var para=function(n){return (n||0).toLocaleString(L)+' ₺';};
  var eslem=[
    ['x_grup_kira_baslik',function(){return para(sinifKiraTarihte({},bugun));}],
    ['ozel_ders_studyo_kirasi',function(){return para(ozelStudyoKiraTarihte(bugun));}],
    ['x_pratik_kira_baslik',function(){var p=pratikKiraTarihte(bugun);return p.saat+' '+sa+' · '+para(p.saatlikUcret)+'/'+sa;}],
    ['x_pratik_yok_baslik',function(){var n=((GIDER_AYARLARI&&GIDER_AYARLARI.pratikIptalTarihleri)||[]).length;return n?String(n):'';}]
  ];
  pg.querySelectorAll('.kart-acc-baslik').forEach(function(h){
    if(h.querySelector('.mn-onz'))return;var tx=(h.textContent||'').trim();
    eslem.forEach(function(e){var ad=t(e[0]);if(ad&&ad!==e[0]&&tx.indexOf(ad)>-1){var v='';try{v=e[1]();}catch(x){}if(v){var s=document.createElement('span');s.className='mn-onz';s.textContent=v;h.appendChild(s);}}});
  });
}
var _rep=window.renderEgitmenPanel;
if(_rep)window.renderEgitmenPanel=async function(){var r=await _rep.apply(this,arguments);try{onizle();}catch(e){}return r;};
})();
</script>
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    assert s.count('</body>')>=1
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
