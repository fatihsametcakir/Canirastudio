CSS = r'''
/* ── Öğrenci mesajları yönetimi ── */
.om-filtre{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 0 var(--bosluk,4px);padding:3px;background:var(--surface);border:1px solid var(--border2);border-radius:12px}
.om-filtre button{min-height:44px;border:0;background:transparent;color:var(--text2);border-radius:9px;font-size:12px;line-height:1.2;padding:2px;font-family:inherit}
.om-filtre button b{display:block;font-size:15px;color:var(--text)}
.om-filtre button.on{background:color-mix(in srgb,var(--green) 18%,var(--surface2));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--green) 40%,transparent);color:var(--text);font-weight:700}
.om-ara{width:100%;min-height:46px;font-size:15px;background:var(--surface2);border:1px solid var(--border2);border-radius:12px;padding:0 14px;color:var(--text);font-family:inherit;margin-bottom:var(--bosluk,4px);outline:none;box-sizing:border-box}
.om-kart{display:flex;gap:12px;align-items:flex-start;background:var(--surface);border:1px solid var(--border2);border-left:4px solid color-mix(in srgb,var(--text) 30%,var(--surface));border-radius:12px;padding:12px 14px;margin-bottom:var(--bosluk,4px);cursor:pointer}
.om-kart.yeni{border-left-color:color-mix(in srgb,var(--purple) 56%,var(--surface))}
.om-kart.sec{background:color-mix(in srgb,var(--green) 12%,var(--surface));border-color:color-mix(in srgb,var(--green) 45%,var(--border2))}
.om-kutu{flex:0 0 26px;width:26px;height:26px;border-radius:7px;border:2px solid var(--border2);display:flex;align-items:center;justify-content:center;font-size:16px;color:transparent;margin-top:1px}
.om-kart.sec .om-kutu{background:color-mix(in srgb,var(--green) 55%,var(--surface));border-color:transparent;color:#fff}
.om-ust{display:flex;align-items:center;gap:8px;margin:8px 2px;font-size:13px;color:var(--text2)}
.om-ust button{margin-left:auto;min-height:40px;padding:0 12px}
.om-bar{position:fixed;left:0;right:0;bottom:0;z-index:5000;display:flex;gap:4px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:var(--surface);border-top:1px solid var(--border2)}
.om-bar .btn{flex:1;min-height:50px}
.bld-ok{display:flex;margin-top:10px}
.bld-ok .btn{flex:1;min-height:42px}
'''
HTML = r'''
<div class="page" id="pg-ogr-mesajlar"><div id="ogr-mesaj-content" style="max-width:640px;margin:0 auto;padding-bottom:110px;"></div></div>
'''
JS = r'''
<script>
(function(){
var OM={filtre:'yeni',ara:'',sec:new Set(),veri:[]};
function esc(x){return (typeof waHtmlEsc==='function')?waHtmlEsc(x||''):String(x||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function durum(n){return n.arsiv?'arsiv':(n.okundu?'okunmus':'yeni');}
function liste(){
  var f=OM.filtre,q=OM.ara.trim().toLocaleLowerCase('tr');
  return OM.veri.filter(function(n){
    if(f!=='hepsi'){if(f==='yeni'&&durum(n)!=='yeni')return false;if(f==='okunmus'&&durum(n)!=='okunmus')return false;if(f==='arsiv'&&durum(n)!=='arsiv')return false;}
    else if(durum(n)==='arsiv')return false;
    if(q&&((n.ad||'')+' '+(n.mesaj||'')).toLocaleLowerCase('tr').indexOf(q)<0)return false;return true;
  }).sort(function(a,b){return (b.olusturma||0)-(a.olusturma||0);});
}
function sayi(k){return OM.veri.filter(function(n){var d=durum(n);return k==='hepsi'?d!=='arsiv':d===k;}).length;}
function ciz(){
  var el=document.getElementById('ogr-mesaj-content');if(!el)return;
  var L=liste(),f=OM.filtre,secN=OM.sec.size;
  var tabs=[['yeni','Okunmamış','yeni'],['okunmus','Okunmuş','okunmus'],['arsiv','Arşiv','arsiv'],['hepsi','Hepsi','hepsi']];
  var h='<div class="om-filtre">'+tabs.map(function(t){return '<button class="'+(f===t[0]?'on':'')+'" onclick="ogrMesajFiltre(\''+t[0]+'\')"><b>'+sayi(t[2])+'</b>'+t[1]+'</button>';}).join('')+'</div>';
  h+='<input class="om-ara" id="om-ara" type="search" placeholder="İsim veya mesajda ara" value="'+esc(OM.ara)+'" oninput="ogrMesajAra(this.value)">';
  if(L.length){var hepsi=L.every(function(n){return OM.sec.has(n.id);});
    h+='<div class="om-ust"><span>'+L.length+' mesaj</span><button class="btn btn-sm b-nt" onclick="ogrMesajTumunuSec()">'+(hepsi?'Seçimi kaldır':'Tümünü seç')+'</button></div>';}
  if(!L.length)h+='<div class="empty" style="padding:28px 0;"><div class="empty-text">'+(OM.ara?'Eşleşen mesaj yok':'Bu bölümde mesaj yok')+'</div></div>';
  h+=L.map(function(n){var d=durum(n),s=OM.sec.has(n.id);
    return '<div class="om-kart'+(d==='yeni'?' yeni':'')+(s?' sec':'')+'" onclick="ogrMesajSec(\''+n.id+'\')"><div class="om-kutu">✓</div><div style="flex:1;min-width:0;"><div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;"><div style="font-size:14px;font-weight:600;flex:1;min-width:0;">'+esc(n.ad)+'</div>'+(d==='yeni'?'<span class="badge badge-purple" style="font-size:10px;">Yeni</span>':'')+'<span style="font-size:11px;color:var(--text3);white-space:nowrap;">'+(typeof formatDate==='function'?formatDate(n.tarih):esc(n.tarih))+'</span></div><div style="font-size:13px;color:var(--text2);line-height:1.5;word-break:break-word;">'+esc(n.mesaj)+'</div></div></div>';}).join('');
  if(secN){var b='';
    if(f==='arsiv')b='<button class="btn b-nt" onclick="ogrMesajIslem(\'geri\')">Arşivden çıkar</button><button class="btn b-no" onclick="ogrMesajIslem(\'sil\')">Kalıcı sil ('+secN+')</button>';
    else b=(f!=='okunmus'?'<button class="btn b-ok" onclick="ogrMesajIslem(\'okundu\')">✓ Okundu ('+secN+')</button>':'')+'<button class="btn b-nt" onclick="ogrMesajIslem(\'arsiv\')">Arşivle ('+secN+')</button>';
    h+='<div class="om-bar">'+b+'</div>';}
  var ara=document.getElementById('om-ara'),odak=ara&&document.activeElement===ara,pos=odak?ara.selectionStart:0;
  el.innerHTML=h;
  if(odak){var y=document.getElementById('om-ara');y.focus();try{y.setSelectionRange(pos,pos);}catch(e){}}
}
async function yukle(){try{OM.veri=await fsTumBelgeler('ogrenci_notlar');}catch(e){OM.veri=[];}ciz();}
window.ogrMesajSayfaAc=function(){
  OM.sec=new Set();OM.ara='';OM.filtre='yeni';
  if(RAPOR_SAYFA_ID_LISTESI.indexOf('ogr-mesajlar')<0)RAPOR_SAYFA_ID_LISTESI.push('ogr-mesajlar');
  openRaporSayfa('ogr-mesajlar','ogrenci_notlari',null);yukle();
};
window.ogrMesajFiltre=function(f){OM.filtre=f;OM.sec=new Set();ciz();};
window.ogrMesajAra=function(v){OM.ara=v;ciz();};
window.ogrMesajSec=function(id){if(OM.sec.has(id))OM.sec.delete(id);else OM.sec.add(id);ciz();};
window.ogrMesajTumunuSec=function(){var L=liste(),hepsi=L.every(function(n){return OM.sec.has(n.id);});L.forEach(function(n){if(hepsi)OM.sec.delete(n.id);else OM.sec.add(n.id);});ciz();};
async function toplu(ids,alan){
  for(var i=0;i<ids.length;i+=400){var b=db.batch();ids.slice(i,i+400).forEach(function(id){var r=db.collection('ogrenci_notlar').doc(id);if(alan==='sil')b.delete(r);else b.update(r,alan);});await b.commit();}
}
window.ogrMesajIslem=async function(tip){
  var ids=[].concat(Array.from(OM.sec));if(!ids.length)return;
  try{
    if(tip==='sil'){
      var ok=await uyariPencere({baslik:'Kalıcı silinsin mi?',mesaj:ids.length+' mesaj kalıcı olarak silinecek. Bu işlem geri alınamaz.',iptal:true,tamam:'Sil'});
      if(!ok)return;await toplu(ids,'sil');
    }else if(tip==='okundu')await toplu(ids,{okundu:true});
    else if(tip==='arsiv')await toplu(ids,{okundu:true,arsiv:true});
    else if(tip==='geri')await toplu(ids,{arsiv:false});
    OM.sec=new Set();await yukle();
    showToast('✓ '+ids.length+' mesaj '+({sil:'silindi',okundu:'okundu yapıldı',arsiv:'arşivlendi',geri:'arşivden çıkarıldı'}[tip]));
  }catch(e){showToast('İşlem yapılamadı: '+e.message,'error');}
};
window.ogrMesajOkundu=async function(id){
  try{await db.collection('ogrenci_notlar').doc(id).update({okundu:true});}catch(e){showToast('İşlem yapılamadı','error');return;}
  geriAlBildirimi('Mesaj okundu yapıldı',async function(){await db.collection('ogrenci_notlar').doc(id).update({okundu:false});bildirimlerAc();});
  bildirimlerAc();
};
document.addEventListener('DOMContentLoaded',function(){
  var b=document.getElementById('drawerBtnWaSablon');if(!b||!b.parentNode)return;
  var y=b.cloneNode(true);y.removeAttribute('id');y.setAttribute('onclick','yonetimSayfaAc(ogrMesajSayfaAc)');y.innerHTML='✉️ <span>Öğrenci Mesajları</span>';
  b.parentNode.insertBefore(y,b.nextSibling);
});
})();
</script>
'''
def uygula(s):
    # Çan: yalnızca okunmamışlar, kartta "Okundu" düğmesi, yönetim ekranına bağlantı
    a="  const notlar=tumNotlar\n    .sort((a,b)=>b.olusturma-a.olusturma).slice(0,50);"
    assert s.count(a)==1
    s=s.replace(a,"  const notlar=tumNotlar.filter(n=>!n.okundu&&!n.arsiv)\n    .sort((a,b)=>b.olusturma-a.olusturma).slice(0,50);")
    b="html='<div class=\"empty\" style=\"padding:24px 0;\"><div class=\"empty-text\">'+t('henuz_not_gonderilmedi')+'</div></div>';"
    assert s.count(b)==1
    s=s.replace(b,"html='<div class=\"empty\" style=\"padding:24px 0;\"><div class=\"empty-text\">Okunmamış mesaj yok ✓</div></div>';")
    c=""" onclick="notiOkundu('${n.id}',this)">"""
    assert s.count(c)==1
    s=s.replace(c,">")
    d="""      <div style="font-size:13px;color:var(--text2);line-height:1.5;">${waHtmlEsc(n.mesaj)}</div>
    </div>`).join('');"""
    assert s.count(d)==1
    s=s.replace(d,"""      <div style="font-size:13px;color:var(--text2);line-height:1.5;">${waHtmlEsc(n.mesaj)}</div>
      <div class="bld-ok"><button class="btn b-nt" onclick="ogrMesajOkundu('${n.id}')">✓ Okundu</button></div>
    </div>`).join('');""")
    e="  let icerik=ust+html;"
    assert s.count(e)==1
    s=s.replace(e,"  let icerik=ust+html+'<button class=\"btn b-nt\" style=\"width:100%;min-height:48px;margin-top:var(--bosluk,4px);\" onclick=\"ogrMesajSayfaAc()\">Tüm öğrenci mesajlarını yönet ›</button>';")
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    f='  <!-- MENÜ SAYFALARI (hamburger menüden açılır) -->'
    assert s.count(f)==1
    s=s.replace(f,HTML+f)
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
