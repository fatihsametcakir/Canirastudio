"""Öğrenci Detayı → 'Başka Sınıfa Ekle': çerçeveli kart içinde ÇOKLU seçimli combo box (açılır liste) + onay penceresi
(Fatih 17 Aralık 22:58 ve 23:07; yalnızca arayüz, ekleme akışı: seçilen her sınıfa EK sınıf olarak kayıt, taşıma değil
-- taşıma 'Taşınacak Sınıf' kartında; teknik adı: multi-select combo box / dropdown + confirmation dialog)."""
ESKI = r"""      html+=diger.map(si=>`<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);">
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:600;">${si.ad}</div>
          <div style="font-size:12px;color:var(--text3);">${si.gun} · ${si.saat}</div>
        </div>
        <button onclick="ogDetaySinifEkle('${si.id}')" class="btn btn-accent btn-sm" style="flex-shrink:0;"${(og.durum||'aktif')==='aktif'?'':' disabled title="Önce öğrenciyi aktif edin"'}>${t('btn_ekle')}</button>
      </div>`).join('');"""
YENI = r"""      {const _ogA=(og.durum||'aktif')==='aktif';
      html+=`<div class="og-sinif-kart oge-kart${_ogA?'':' oge-kapali'}" style="padding:10px 12px;background:var(--surface2);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);"><div class="field" style="margin:0 0 6px;" onclick="ogeAc(this)"><select id="oge-sel" class="oge-sel" disabled><option>${ogeOzet()}</option></select></div><button class="btn btn-green" id="oge-btn"${OGE_SEC.length?'':' disabled'} style="width:100%;" onclick="ogDetaySinifEkleSec()">${ogeBtnMetin()}</button></div>`;}"""
CSS_JS = r"""
<style id="oge-css">
.oge-sel{pointer-events:none;opacity:1!important;-webkit-text-fill-color:var(--text);color:var(--text);-webkit-appearance:none;appearance:none;padding-right:34px!important;background-repeat:no-repeat!important;background-position:right 14px center!important;background-size:11px 7px!important;background-color:var(--surface2)!important;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%23d9ac52' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")!important;}
:root[data-acik="1"] .oge-sel.oge-sel{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%239a6f1c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")!important;}
select[id^="ogt-sel-"]{-webkit-appearance:none;appearance:none;padding-right:34px!important;background-repeat:no-repeat!important;background-position:right 14px center!important;background-size:11px 7px!important;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%23d9ac52' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")!important;}
:root[data-acik="1"] select[id^="ogt-sel-"]{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%239a6f1c' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E")!important;}
.oge-kapali{opacity:.5;pointer-events:none;}
</style>
<script>
/* Başka sınıfa ekle: çoklu seçimli combo box + onay */
var OGE_SEC=[];
function ogeDiger(){
  var og=S.ogrenciler.find(function(o){return o.id===CUR_OG_DETAY;});if(!og)return [];
  return S.siniflar.filter(function(s){return s.durum!=='pasif'&&!(s.kayitlar||[]).some(function(k){return k.ogrenciId===og.id;});});
}
function ogeOzet(){
  var l=ogeDiger().filter(function(s){return OGE_SEC.indexOf(s.id)>=0;});
  if(!l.length)return L3('Sınıf seçin…','Select a class…','Выберите класс…');
  if(l.length===1)return l[0].ad;
  return l.length+' '+L3('sınıf seçildi','classes selected','классов выбрано');
}
function ogeBtnMetin(){
  var n=OGE_SEC.length,m=L3('Seçilen Sınıflara Ekle','Add to Selected Classes','Добавить в выбранные классы');
  return n?(m+' ('+n+') →'):(m+' →');
}
function ogeYenile(){
  var sl=document.getElementById('oge-sel'),b=document.getElementById('oge-btn');
  if(sl)sl.innerHTML='<option>'+ogeOzet()+'</option>';
  if(b){b.disabled=!OGE_SEC.length;b.textContent=ogeBtnMetin();}
}
function ogeKapat(){var o=document.getElementById('cb-ov');if(o&&o.getAttribute('data-oge')){o.remove();window.CB_ACIK=false;}}
(function(){var k=window.cbKapat;if(typeof k==='function')window.cbKapat=function(){ogeKapat();return k.apply(this,arguments);};})();
(function(){var f=window.openOgDetay;if(typeof f==='function')window.openOgDetay=function(){OGE_SEC=[];return f.apply(this,arguments);};})();
function ogeAc(alan){
  cbKapat();
  var liste=ogeDiger();if(!liste.length)return;
  var ov=document.createElement('div');ov.id='cb-ov';ov.className='cb-combo';ov.setAttribute('data-oge','1');
  var dd=document.createElement('div');dd.className='cb-dd';
  liste.forEach(function(si){
    var b=document.createElement('button');b.type='button';b.className='cb-op'+(OGE_SEC.indexOf(si.id)>=0?' sec':'');
    var sp=document.createElement('span');sp.textContent=si.ad;b.appendChild(sp);
    var c=document.createElement('span');c.textContent=OGE_SEC.indexOf(si.id)>=0?'✓':'';b.appendChild(c);
    b.onclick=function(){
      var i=OGE_SEC.indexOf(si.id);
      if(i>=0)OGE_SEC.splice(i,1);else OGE_SEC.push(si.id);
      var sec=i<0;b.classList.toggle('sec',sec);c.textContent=sec?'✓':'';ogeYenile();
    };
    dd.appendChild(b);
  });
  if(liste.length>=8){
    var w=document.createElement('div');w.className='search-wrap cb-ara';
    w.innerHTML='<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+L3('Ara...','Search...','Поиск...')+'"/><button type="button" class="search-clear" aria-label="✕">✕</button><span class="cb-ara-ik">🔍</span>';
    dd.insertBefore(w,dd.firstChild);
    var bos=document.createElement('div');bos.className='cb-ara-bos';bos.style.display='none';bos.textContent=L3('Sonuç bulunamadı','No results','Ничего не найдено');dd.appendChild(bos);
    var inp=w.querySelector('input'),x=w.querySelector('.search-clear');
    var nz=function(q){return String(q||'').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c');};
    var suz=function(){var q=nz(inp.value.trim()),say=0;dd.querySelectorAll('.cb-op').forEach(function(b){var g=!q||nz(b.textContent).indexOf(q)>=0;b.style.display=g?'':'none';if(g)say++;});bos.style.display=say?'none':'';x.classList.toggle('visible',inp.value.length>0);};
    inp.addEventListener('input',suz);x.addEventListener('click',function(){inp.value='';suz();});
  }
  ov.appendChild(dd);
  ov.addEventListener('click',function(e){if(e.target===ov)ogeKapat();});
  document.body.appendChild(ov);window.CB_ACIK=true;
  var tr=alan.getBoundingClientRect(),vh=window.innerHeight,vw=window.innerWidth;
  var yuk=Math.min(dd.scrollHeight,Math.round(vh*.5)),asagi=vh-tr.bottom-12,yukari=tr.top-12,acAsagi=asagi>=yuk||asagi>=yukari;
  var mh=Math.max(120,Math.min(yuk,acAsagi?asagi:yukari)),gen=Math.max(tr.width,Math.min(260,vw-24)),sol=Math.max(12,Math.min(tr.left,vw-12-gen));
  dd.style.cssText='left:'+Math.round(sol)+'px;width:'+Math.round(gen)+'px;max-height:'+mh+'px;'+(acAsagi?'top:'+Math.round(tr.bottom+4)+'px;':'bottom:'+Math.round(vh-tr.top+4)+'px;');
}
function ogDetaySinifEkleSec(){
  var og=S.ogrenciler.find(function(o){return o.id===CUR_OG_DETAY;});if(!og)return;
  if((og.durum||'aktif')!=='aktif'){showToast(L3('Önce öğrenciyi aktif edin','Activate the student first','Сначала активируйте ученика'),'error');return;}
  var ids=OGE_SEC.slice();
  if(!ids.length){showToast(L3('Önce eklenecek sınıfı seçin','Select a class first','Сначала выберите класс'),'error');return;}
  var ad=ids.map(function(i){var s=S.siniflar.find(function(x){return x.id===i;});return s?s.ad:'';}).filter(Boolean);
  confirm_(L3('Sınıflara ekle','Add to classes','Добавить в классы'),
    og.ad+' '+(og.soyad||'')+' '+L3('şu sınıflara EK sınıf olarak eklenecek (mevcut sınıfları değişmez): ','will be added as an extra class to (current classes stay): ','будет добавлен(а) дополнительно в: ')+ad.join(', '),
    async function(){
      var sayi=0;OGE_SEC=[];
      for(var k=0;k<ids.length;k++){try{await ogDetaySinifEkleYap(ids[k],null);sayi++;}catch(e){}}
      if(sayi>1)showToast(sayi+' '+L3('sınıfa eklendi ✓','classes added ✓','классов добавлено ✓'),'success');
    },false,L3('Ekle','Add','Добавить'));
}
</script>
"""
def uygula(s):
    assert s.count(ESKI)==1
    s=s.replace(ESKI,YENI)
    i=s.rindex('</body>')
    return s[:i]+CSS_JS+s[i:]
