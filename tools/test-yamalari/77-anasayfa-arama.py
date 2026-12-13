"""Ana Sayfa arama çubuğu (Fatih'in isteği 13 Aralık; yalnızca arama/gezinme, hesap/veri değişmez; teknik adı: global search / unified search).
Ana Sayfa'nın en üstünde tek kutu: öğrenci adı/soyadı/telefon ya da sınıf adı/gün/eğitmen yazılınca altında sonuçlar çıkar.
- ÖĞRENCİ sonucu: ad, durum (Pasif/Donuk/Asistan), telefon; kayıtlı olduğu sınıflar (basınca sınıf detayı, kalan ders yazılı); özel ders paketi varsa bilgi; son 3 ödeme; 'Öğrenci Kartı' (openOgDetay) ve sınıfı varsa 'Ödeme Al' düğmeleri.
- SINIF sonucu: ad, gün · saat, eğitmen, öğrenci sayısı; kart basınca sınıf detayı (openSinifDetay).
Türkçe karakter/büyük-küçük harf duyarsız (ı/i, ş/s...). Şube kapsamı: Öğrenciler listesiyle aynı veri (S.ogrenciler, şubeye bağlı S.siniflar/S.odemeler). TR/EN/RU `L3`."""

HTML = '''  <div class="page active" id="pg-anasayfa">
    <div class="ara-kutu" id="ara-kutu">
      <div class="search-wrap"><input id="ara-input" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Öğrenci veya sınıf ara" oninput="araYaz(this.value)" style="width:100%;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:11px 34px 11px 36px;text-overflow:ellipsis;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;outline:none;transition:border-color .25s,box-shadow .25s;-webkit-appearance:none;appearance:none;"/><button id="ara-input-clear" class="search-clear" onclick="araTemizle()" aria-label="✕">✕</button>
        <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:15px;color:var(--text3);pointer-events:none;">🔍</span></div>
      <div id="ara-sonuc" class="ara-sonuc"></div>
    </div>
    <div class="stats-row" id="anasayfa-stats-row">'''

CSS = r"""
<style id="ana-arama">
.ara-kutu{margin:0 0 var(--bosluk,4px)}
#ara-input::-webkit-search-cancel-button{display:none}
.ara-sonuc{display:flex;flex-direction:column;gap:var(--bosluk,4px);margin-top:var(--bosluk,4px)}
.ara-sonuc:empty{display:none}
.ara-baslik{font-size:11px;letter-spacing:.09em;text-transform:uppercase;color:var(--text3);padding:6px 4px 2px;font-weight:600}
.ara-kart{padding:12px 14px!important;cursor:default}
.ara-sinif{cursor:pointer;display:flex;align-items:center;gap:10px}
.ara-sinif .ara-metin{flex:1;min-width:0}
.ara-ad{font-size:15px;font-weight:600;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ara-alt{font-size:12px;color:var(--text3);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ara-ust{display:flex;align-items:center;gap:8px;justify-content:space-between}
.ara-durum{flex:none;height:20px;padding:0 8px;border-radius:10px;font-size:11px;display:inline-flex;align-items:center;border:1px solid var(--border2);color:var(--text3);white-space:nowrap}
.ara-bol{margin-top:8px}
.ara-bol-et{font-size:11px;color:var(--text3);margin-bottom:3px}
.ara-chipler{display:flex;flex-wrap:wrap;gap:4px}
.ara-chip{border:1px solid var(--border2);background:var(--surface2);color:var(--text);border-radius:10px;padding:5px 10px;font:inherit;font-size:12px;line-height:1.25;text-align:left;cursor:pointer;max-width:100%}
.ara-chip small{display:block;font-size:11px;color:var(--text3);white-space:nowrap}
.ara-chip b{font-weight:600;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ara-odeme{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:2px 0}
.ara-odeme span:first-child{color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.ara-odeme span:last-child{white-space:nowrap;font-variant-numeric:tabular-nums}
.ara-islem{display:flex;gap:6px;margin-top:10px}
.ara-islem .btn{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ara-daha{font-size:12px;color:var(--text3);padding:2px 6px}
.ara-bos{font-size:13px;color:var(--text3);padding:14px 6px;text-align:center}
</style>
"""

JS = r"""
<script>
/* Ana Sayfa arama */
(function(){
  var zt=0,Q='';
  function ka(x){return String(x||'').toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[̀-ͯ]/g,'');}
  function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function para(n){return Math.round(n||0).toLocaleString((window.LC&&LC())||'tr-TR')+' ₺';}
  function tarih(s){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');if(!m)return '';return new Date(+m[1],+m[2]-1,+m[3]).toLocaleDateString((window.LC&&LC())||'tr-TR',{day:'numeric',month:'long'});}
  function eslesir(hay,tokens){for(var i=0;i<tokens.length;i++){if(hay.indexOf(tokens[i])<0)return false;}return true;}
  function ogSinifKayitlari(og){return S.siniflar.filter(function(si){return (si.kayitlar||[]).some(function(k){return k.ogrenciId===og.id;});});}
  function durumHap(og){
    var d=(og.durum||'aktif');
    if(og.asistan)return L3('Asistan','Assistant','Ассистент');
    if(d==='pasif')return L3('Pasif','Inactive','Неактивен');
    try{if(ogDonukMu(og))return L3('Donuk','Frozen','Заморожен');}catch(e){}
    return '';
  }
  function ogKart(og){
    var sinifs=ogSinifKayitlari(og),hap=durumHap(og);
    var chips=sinifs.map(function(si){
      var h='';try{h=ogDetayHak(og.id,si.id)||'';}catch(e){}
      var pasifSi=(si.durum||'aktif')==='pasif';
      return '<button class="ara-chip" onclick="openSinifDetay(\''+esc(si.id)+'\')"><b>'+esc(si.ad)+(pasifSi?' ('+L3('kapalı','closed','закрыт')+')':'')+'</b>'+(h?'<small>'+esc(h)+'</small>':'')+'</button>';
    }).join('');
    var ozel=false;try{ozel=ozelDersPaketiVarMi(og.id);}catch(e){}
    if(ozel)chips+='<span class="ara-chip" style="cursor:default"><b>'+L3('Özel ders','Private lessons','Индивидуальные')+'</b></span>';
    var od=S.odemeler.filter(function(o){return o.ogrenciId===og.id;}).sort(function(a,b){return String(b.tarih||'').localeCompare(String(a.tarih||''))||((b.olusturma||0)-(a.olusturma||0));}).slice(0,3);
    var odH=od.length?od.map(function(o){
      var si=S.siniflar.find(function(x){return x.id===o.sinifId;});
      var ad=(si?si.ad:'');var net=(o.tutar||0)-((o.iade&&o.iade.tutar)||0);
      var son=o.hediye?L3('Hediye','Gift','Подарок'):(o.iade&&o.iade.tutar?para(net)+' · '+L3('iade','refund','возврат'):para(o.tutar));
      return '<div class="ara-odeme"><span>'+esc(tarih(o.tarih))+(ad?' · '+esc(ad):'')+'</span><span>'+son+'</span></div>';
    }).join(''):'<div class="ara-alt">'+L3('Ödeme yok','No payments','Оплат нет')+'</div>';
    var ilk=sinifs.filter(function(si){return (si.durum||'aktif')!=='pasif';})[0];
    return '<div class="card ara-kart">'+
      '<div class="ara-ust"><div style="min-width:0"><div class="ara-ad">'+esc((og.ad||'')+' '+(og.soyad||''))+'</div>'+(og.tel?'<div class="ara-alt">'+esc(og.tel)+'</div>':'')+'</div>'+(hap?'<span class="ara-durum">'+hap+'</span>':'')+'</div>'+
      (chips?'<div class="ara-bol">'+(sinifs.length?'<div class="ara-bol-et">'+L3('Sınıflar','Classes','Классы')+'</div>':'')+'<div class="ara-chipler">'+chips+'</div></div>':'')+
      '<div class="ara-bol"><div class="ara-bol-et">'+L3('Son ödemeler','Recent payments','Последние оплаты')+'</div>'+odH+'</div>'+
      '<div class="ara-islem"><button class="btn btn-accent btn-sm" onclick="openOgDetay(\''+esc(og.id)+'\')">'+L3('Öğrenci Kartı','Student card','Карточка ученика')+'</button>'+
      (ilk?'<button class="btn btn-ghost btn-sm" onclick="openOdemeModal(\''+esc(og.id)+'\',\''+esc(ilk.id)+'\')">'+L3('Ödeme Al','Take payment','Принять оплату')+'</button>':'')+'</div></div>';
  }
  function siniflKart(si){
    var eg=[si.egitmenId,si.egitmenId2].map(function(id){var e=S.egitmenler.find(function(x){return x.id===id;});return e?e.ad:'';}).filter(Boolean).join(', ');
    var n=(si.kayitlar||[]).filter(function(k,i,a){return a.findIndex(function(x){return x.ogrenciId===k.ogrenciId;})===i;}).filter(function(k){var og=S.ogrenciler.find(function(o){return o.id===k.ogrenciId;});return og&&(og.durum||'aktif')!=='pasif';}).length;
    var kapali=(si.durum||'aktif')==='pasif';
    var alt=[(si.gun||'')+(si.saat?' · '+si.saat:''),eg,L3(n+' öğrenci',n+' students',n+' учеников')].filter(Boolean).join(' · ');
    return '<div class="card ara-kart ara-sinif" onclick="openSinifDetay(\''+esc(si.id)+'\')"><div class="ara-metin"><div class="ara-ad">'+esc(si.ad)+(kapali?' ('+L3('kapalı','closed','закрыт')+')':'')+'</div><div class="ara-alt">'+esc(alt)+'</div></div><span class="chev-btn">›</span></div>';
  }
  window.araCiz=function(){
    var el=document.getElementById('ara-sonuc');if(!el)return;
    var q=ka(Q).trim();
    if(!q){el.innerHTML='';return;}
    var tokens=q.split(/\s+/).filter(Boolean),rakam=q.replace(/\D/g,'');
    var ogs=S.ogrenciler.filter(function(o){
      var hay=ka((o.ad||'')+' '+(o.soyad||'')+' '+(o.tel||''));
      if(eslesir(hay,tokens))return true;
      return rakam.length>=3&&String(o.tel||'').replace(/\D/g,'').indexOf(rakam)>=0;
    });
    ogs.sort(function(a,b){var pa=(a.durum==='pasif')?1:0,pb=(b.durum==='pasif')?1:0;return pa-pb||ka(a.ad+a.soyad).localeCompare(ka(b.ad+b.soyad));});
    var sis=S.siniflar.filter(function(si){
      var eg=[si.egitmenId,si.egitmenId2].map(function(id){var e=S.egitmenler.find(function(x){return x.id===id;});return e?e.ad:'';}).join(' ');
      return eslesir(ka(si.ad+' '+(si.gun||'')+' '+(si.saat||'')+' '+eg),tokens);
    });
    sis.sort(function(a,b){var pa=(a.durum==='pasif')?1:0,pb=(b.durum==='pasif')?1:0;return pa-pb||ka(a.ad).localeCompare(ka(b.ad));});
    var LO=5,LS=4,h='';
    if(ogs.length){h+='<div class="ara-baslik">'+L3('Öğrenciler','Students','Ученики')+'</div>'+ogs.slice(0,LO).map(ogKart).join('');if(ogs.length>LO)h+='<div class="ara-daha">'+L3('+'+(ogs.length-LO)+' daha — aramayı daraltın','+'+(ogs.length-LO)+' more — refine your search','ещё '+(ogs.length-LO)+' — уточните запрос')+'</div>';}
    if(sis.length){h+='<div class="ara-baslik">'+L3('Sınıflar','Classes','Классы')+'</div>'+sis.slice(0,LS).map(siniflKart).join('');if(sis.length>LS)h+='<div class="ara-daha">'+L3('+'+(sis.length-LS)+' daha — aramayı daraltın','+'+(sis.length-LS)+' more — refine your search','ещё '+(sis.length-LS)+' — уточните запрос')+'</div>';}
    if(!h)h='<div class="ara-bos">'+t('no_result')+'</div>';
    el.innerHTML=h;
  };
  window.araYaz=function(v){
    Q=v||'';toggleClear('ara-input-clear',Q);
    clearTimeout(zt);zt=setTimeout(araCiz,120);
  };
  window.araTemizle=function(){var i=document.getElementById('ara-input');if(i){i.value='';i.focus();}Q='';toggleClear('ara-input-clear','');araCiz();};
  function dilYenile(){var i=document.getElementById('ara-input');if(i)i.placeholder=L3('Öğrenci veya sınıf ara','Search student or class','Поиск ученика или класса');araCiz();}
  function sar(ad){var f=window[ad];if(typeof f!=='function'||f.__ara)return;window[ad]=function(){var r=f.apply(this,arguments);try{dilYenile();}catch(e){}return r;};window[ad].__ara=1;}
  window.addEventListener('load',function(){sar('renderAll');sar('cycleLang');setTimeout(dilYenile,300);});
})();
</script>
"""

def uygula(s):
    eski = '''  <div class="page active" id="pg-anasayfa">
    <div class="stats-row" id="anasayfa-stats-row">'''
    assert s.count(eski) == 1, 'pg-anasayfa baslangici bulunamadi'
    s = s.replace(eski, HTML)
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
