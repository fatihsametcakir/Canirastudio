# Ders Videoları: Aktif / Kapalı sınıflar olarak ayrılır + üstte sınıf filtresi.
# Video sınıfı bir stüdyo sınıfına `sinifId` ile bağlanır (düzenleme penceresinde "Bağlı sınıf"); bağlı değilse ad eşleşmesine bakılır;
# eşleşme yoksa aktif sayılır. Mevcut kayıtlar değiştirilmez (veri taşıma yok).
CSS = r'''
.vs-filtre{display:flex;gap:var(--bosluk);margin:0 0 var(--bosluk)}
.vs-filtre select{flex:1;min-height:44px;border-radius:var(--radius-sm,10px);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:15px;padding:0 12px}
.vs-baslik{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px 2px 6px;font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em}
.vs-baslik.tik{cursor:pointer;user-select:none}
.vs-baslik .vs-ok{display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:var(--ok-boy,28px);height:var(--ok-boy,28px);border-radius:50%;border:1.5px solid var(--sade-g);background:color-mix(in srgb,var(--sade-g) 14%,transparent);color:var(--sade-g);font-size:20px;font-weight:700;line-height:1;padding:0 0 2px;text-transform:none;letter-spacing:0;transition:transform .2s}
.vk-bagsiz{font-size:11px;color:var(--text3);text-decoration:underline;text-underline-offset:2px}
.vs-filtre-kap{margin:0 0 var(--bosluk)}
.vs-sec{width:100%;min-height:44px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 8px 0 14px;border-radius:var(--radius-sm,10px);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:15px;text-align:left;cursor:pointer}
.vs-sec.acik{border-color:var(--b-dk-k,#c58d2f)}
.vs-sec-ad{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vs-sec .vs-ok{display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:var(--ok-boy,28px);height:var(--ok-boy,28px);border-radius:50%;border:1.5px solid var(--sade-g);background:color-mix(in srgb,var(--sade-g) 14%,transparent);color:var(--sade-g);font-size:20px;font-weight:700;line-height:1;padding:0 0 2px;transition:transform .2s}
.vs-liste{margin-top:var(--bosluk);border:1px solid var(--border2);border-radius:var(--radius-sm,10px);background:var(--surface2);max-height:260px;overflow-y:auto;overscroll-behavior:contain}
.vs-sec-op{display:block;width:100%;min-height:44px;padding:0 14px;text-align:left;background:transparent;border:0;border-top:1px solid var(--border2);color:var(--text);font-size:15px;cursor:pointer}
.vs-sec-op:first-child{border-top:0}
.vs-sec-op.sec{background:color-mix(in srgb,var(--b-ok,#2c7a5b) 18%,transparent);font-weight:700}
.vs-bos{padding:14px 2px;font-size:13px;color:var(--text3)}
'''
HTML_ESKI = '''  <div class="field">
    <label>YouTube Playlist ID</label>'''
HTML_YENI = '''  <div class="field"><label>Bağlı Sınıf</label><select id="vs-sinif"></select>
    <div style="font-size:11px;color:var(--text3);margin-top:4px;line-height:1.5;">Sınıf kapatılınca bu videolar "Kapalı sınıflar" bölümüne geçer. Seçmezsen sınıf adı eşleşmesine bakılır.</div></div>
  <div class="field">
    <label>YouTube Playlist ID</label>'''
JS = r"""
<script>
/* Ders Videoları: aktif/kapalı gruplar + sınıf filtresi */
var VS_FILTRE='',VS_KAPALI_ACIK=false;
function vsEsc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function vsNorm(x){return (x||'').toString().trim().toLocaleLowerCase('tr');}
function vsBagliSinif(vs){
  var l=S.siniflar||[];
  if(vs.sinifId){var b=l.find(function(s){return s.id===vs.sinifId;});if(b)return b;}
  var n=vsNorm(vs.ad);
  var tam=l.filter(function(s){return vsNorm(s.ad)===n;});if(tam.length)return tam.sort(function(a,b){return (a.durum==='pasif'?1:0)-(b.durum==='pasif'?1:0);})[0];
  if(n.length<4)return null;
  var kismi=l.filter(function(s){var a=vsNorm(s.ad);return a.length>=4&&(a.indexOf(n)>=0||n.indexOf(a)>=0);});
  return kismi.length===1?kismi[0]:null;
}
function vsKapaliMi(vs){var s=vsBagliSinif(vs);return !!(s&&s.durum==='pasif');}
var VS_FILTRE_KAPALI='';
var VS_LISTE='';
function vsListeAc(k){VS_LISTE=(VS_LISTE===k?'':k);renderVideolar();}
function vsFiltreSec(v){VS_FILTRE=v;VS_LISTE='';renderVideolar();}
function vsFiltreKapaliSec(v){VS_FILTRE_KAPALI=v;VS_LISTE='';VS_KAPALI_ACIK=true;renderVideolar();}
function vsKapaliToggle(){VS_KAPALI_ACIK=!VS_KAPALI_ACIK;renderVideolar();}
function vsKartHtml(vs,i){
  var acik=VS_ACIK.has(vs.id),renk=RENK_BAR[i%RENK_BAR.length],cached=VIDEO_CACHE[vs.playlistId];
  var badgeMetin=cached?(cached.items.length?cached.items.length+' '+t('video'):t('henuz_video_yok')):t('yukleniyor');
  return '<div class="video-kart'+(acik?' expanded':'')+'" id="vs-card-'+vs.id+'" style="--vk-c:'+renk+';" onclick="toggleVideoSinif(\''+vs.id+'\')">'+
   '<div class="vk-satir"><div class="vk-ikon">🎬</div><div class="vk-metin"><div class="vk-ad">'+vs.ad+'</div><span class="vk-badge" id="vs-badge-'+vs.id+'">'+badgeMetin+'</span>'+(vsBagliSinif(vs)?'':'<span class="vk-bagsiz" onclick="event.stopPropagation();openVideoSinifModal(\''+vs.id+'\')">Sınıf bağlı değil · bağla ›</span>')+'</div>'+
   '<span class="vk-dots" onclick="event.stopPropagation();toggleVideoMenu(\''+vs.id+'\')">⋯</span><span class="vk-chevron">⌄</span></div>'+
   (VS_MENU_OPEN===vs.id?'<div class="vk-menu" onclick="event.stopPropagation();"><button onclick="toggleVideoMenu(null);openVideoSinifModal(\''+vs.id+'\')">'+t('btn_duzenle')+'</button><div class="vk-menu-divider"></div><button class="danger" onclick="toggleVideoMenu(null);silVideoSinif(\''+vs.id+'\')">🗑 '+t('btn_sil')+'</button></div>':'')+
   (acik?'<div id="vs-videos-'+vs.id+'"></div>':'')+'</div>';
}
function vsSelectBlur(){var a=document.activeElement;if(a&&a.tagName==='SELECT'&&a.closest&&a.closest('#videolar-list'))a.blur();}
function renderVideolar(){
  var el=document.getElementById('videolar-list');if(!el)return;
  /* Filtre listesi açıkken (arka plan yenilemesi) öğeyi yeniden çizme: aksi halde açılır liste ekranda asılı kalır. Seçim yapılınca zaten çizilir. */
  var tum=[].concat(S.videoSiniflar).sort(function(a,b){return a.ad.localeCompare(b.ad,'tr');});
  if(!tum.length){el.className='';el.innerHTML='<div class="empty"><div class="empty-icon">🎬</div><div class="empty-text">'+t('empty_sinif')+'</div>'+bosCta('İlk sınıfı ekle','openVideoSinifModal()')+'</div>';return;}
  var idx={};tum.forEach(function(v,i){idx[v.id]=i;});
  var tumAktif=tum.filter(function(v){return !vsKapaliMi(v);}),tumKapali=tum.filter(vsKapaliMi);
  if(VS_FILTRE&&!tumAktif.some(function(v){return v.id===VS_FILTRE;}))VS_FILTRE='';
  if(VS_FILTRE_KAPALI&&!tumKapali.some(function(v){return v.id===VS_FILTRE_KAPALI;}))VS_FILTRE_KAPALI='';
  var aktif=VS_FILTRE?tumAktif.filter(function(v){return v.id===VS_FILTRE;}):tumAktif;
  var kapali=VS_FILTRE_KAPALI?tumKapali.filter(function(v){return v.id===VS_FILTRE_KAPALI;}):tumKapali;
  var liste=aktif.concat(kapali);
  function sel(l,sec,fn,ad,key){
    var cur=l.find(function(v){return v.id===sec;});
    var acik=VS_LISTE===key;
    var s='<div class="vs-filtre-kap"><button type="button" class="vs-sec'+(acik?' acik':'')+'" onclick="vsListeAc(\''+key+'\')"><span class="vs-sec-ad">'+(cur?vsEsc(cur.ad):ad+' ('+l.length+')')+'</span><span class="vs-ok" style="transform:rotate('+(acik?180:0)+'deg)">⌄</span></button>';
    if(acik){
      s+='<div class="vs-liste"><button type="button" class="vs-sec-op'+(sec?'':' sec')+'" onclick="'+fn+'(\'\')">'+ad+' ('+l.length+')</button>'+
        l.map(function(v){return '<button type="button" class="vs-sec-op'+(v.id===sec?' sec':'')+'" onclick="'+fn+'(\''+v.id+'\')">'+vsEsc(v.ad)+'</button>';}).join('')+'</div>';
    }
    return s+'</div>';
  }
  var h='';
  if(tumAktif.length)h+=sel(tumAktif,VS_FILTRE,'vsFiltreSec','Tüm aktif sınıflar','akt');
  h+='<div class="vs-baslik"><span>Aktif sınıflar ('+aktif.length+')</span></div>';
  h+=aktif.length?aktif.map(function(v){return vsKartHtml(v,idx[v.id]);}).join(''):'<div class="vs-bos">Aktif sınıf yok</div>';
  if(tumKapali.length){
    h+='<div class="vs-baslik tik" onclick="vsKapaliToggle()"><span>🔒 Kapalı sınıflar ('+tumKapali.length+')</span><span class="vs-ok" style="transform:rotate('+(VS_KAPALI_ACIK?180:0)+'deg)">⌄</span></div>';
    if(VS_KAPALI_ACIK){h+=sel(tumKapali,VS_FILTRE_KAPALI,'vsFiltreKapaliSec','Tüm kapalı sınıflar','kap')+kapali.map(function(v){return vsKartHtml(v,idx[v.id]);}).join('');}
  }
  el.className='';el.innerHTML=h;
  VS_ACIK.forEach(function(id){var vs=liste.find(function(v){return v.id===id;});if(vs&&document.getElementById('vs-videos-'+id))loadPlaylistInto(vs.playlistId,id);});
  liste.forEach(function(vs){if(vs.playlistId)ensureVideoCount(vs.id,vs.playlistId);});
}
(function(){
  var sp=window.showPage;
  function sifirla(){VS_LISTE='';VS_FILTRE='';VS_FILTRE_KAPALI='';VS_KAPALI_ACIK=false;}
  if(typeof sp==='function')window.showPage=function(p){
    sifirla(); /* sayfaya girerken de, sayfadan çıkarken de filtreler sıfırlanır */
    var r=sp.apply(this,arguments);
    if(p==='videolar'){try{renderVideolar();}catch(e){}}
    return r;
  };
})();
(function(){
  var da=window.drawerAc;
  if(typeof da==='function')window.drawerAc=function(){VS_LISTE='';return da.apply(this,arguments);};
})();
(function(){
  var orj=openVideoSinifModal;
  openVideoSinifModal=function(id){
    orj(id);
    var sel=document.getElementById('vs-sinif');if(!sel)return;
    var vs=id?S.videoSiniflar.find(function(v){return v.id===id;}):null;
    var l=[].concat(S.siniflar).sort(function(a,b){var ap=a.durum==='pasif'?1:0,bp=b.durum==='pasif'?1:0;return ap-bp||a.ad.localeCompare(b.ad,'tr');});
    sel.innerHTML='<option value="">Otomatik (ada göre)</option>'+l.map(function(s){return '<option value="'+s.id+'">'+vsEsc(s.ad)+(s.durum==='pasif'?' (kapalı)':'')+'</option>';}).join('');
    sel.value=(vs&&vs.sinifId)||'';
  };
})();
</script>
"""
def uygula(s):
    a = "</style>\n<script>"
    assert s.count(a) == 1
    s = s.replace(a, CSS + a)
    assert s.count(HTML_ESKI) == 1
    s = s.replace(HTML_ESKI, HTML_YENI)
    e = "const data={ad,playlistId};"
    assert s.count(e) == 1
    s = s.replace(e, "const data={ad,playlistId,sinifId:(document.getElementById('vs-sinif')||{}).value||null};")
    # Geri tuşu: açık filtre listesi varsa önce onu kapatır (sayfadan çıkmaz)
    e1 = "const mudahaleGerekli=ogPop||acikModal||drawerAcik||PAGE!=='anasayfa';"
    assert s.count(e1) == 1
    s = s.replace(e1, "const vsAcik=(typeof VS_LISTE!=='undefined'&&VS_LISTE);const mudahaleGerekli=vsAcik||ogPop||acikModal||drawerAcik||PAGE!=='anasayfa';")
    e2 = "      if(ogPop)ogPop.remove();\n      else if(acikModal)closeModal(acikModal.id);"
    assert s.count(e2) == 1
    s = s.replace(e2, "      if(vsAcik){VS_LISTE='';renderVideolar();}\n      else if(ogPop)ogPop.remove();\n      else if(acikModal)closeModal(acikModal.id);")
    e3 = "    if(ogPop){ogPop.remove();geriTusuTamponDoldur(1);return;}"
    assert s.count(e3) == 1
    s = s.replace(e3, "    if(typeof VS_LISTE!=='undefined'&&VS_LISTE){VS_LISTE='';renderVideolar();geriTusuTamponDoldur(1);return;}\n"+e3)
    i = s.rfind('</body>')
    return s[:i] + JS + s[i:]
