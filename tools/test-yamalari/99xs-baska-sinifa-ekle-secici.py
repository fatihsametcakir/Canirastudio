"""Öğrenci Detayı → 'Başka Sınıfa Ekle': kartsız, ÇOKLU seçimli liste + onay penceresi
(Fatih 17 Aralık 22:58 ve 23:07; yalnızca arayüz, ekleme akışı: seçilen her sınıfa EK sınıf olarak kayıt, taşıma değil
-- taşıma 'Taşınacak Sınıf' kartında; teknik adı: multi-select list (checkbox rows) + confirmation dialog)."""
ESKI = r"""      html+=diger.map(si=>`<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface);border-radius:var(--radius-sm);margin-bottom:6px;border:1px solid var(--border2);">
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:600;">${si.ad}</div>
          <div style="font-size:12px;color:var(--text3);">${si.gun} · ${si.saat}</div>
        </div>
        <button onclick="ogDetaySinifEkle('${si.id}')" class="btn btn-accent btn-sm" style="flex-shrink:0;"${(og.durum||'aktif')==='aktif'?'':' disabled title="Önce öğrenciyi aktif edin"'}>${t('btn_ekle')}</button>
      </div>`).join('');"""
YENI = r"""      {const _ogA=(og.durum||'aktif')==='aktif';
      html+=`<div id="oge-liste" class="oge-liste${_ogA?'':' oge-kapali'}">`+diger.map(si=>`<div class="oge-satir" data-id="${si.id}" onclick="ogeSecToggle(this)"><span class="oge-kutu"></span><span class="oge-ad">${si.ad}</span></div>`).join('')+`</div><button class="btn btn-green" id="oge-btn" disabled style="width:100%;margin-top:4px;" onclick="ogDetaySinifEkleSec()">${L3('Seçilen Sınıflara Ekle →','Add to Selected Classes →','Добавить в выбранные классы →')}</button>`;}"""
CSS_JS = r"""
<style id="oge-css">
.oge-liste{display:flex;flex-direction:column;gap:var(--bosluk,4px);max-height:260px;overflow-y:auto;}
.oge-satir{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface);border:1px solid var(--border2);border-radius:var(--radius-sm);cursor:pointer;}
.oge-kutu{flex:0 0 22px;width:22px;height:22px;border-radius:50%;border:1.5px solid var(--border2);display:inline-flex;align-items:center;justify-content:center;font-size:13px;line-height:1;color:transparent;}
.oge-ad{flex:1;min-width:0;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.oge-satir.sec{border-color:var(--green);background:color-mix(in srgb,var(--green) 12%,var(--surface));}
.oge-satir.sec .oge-kutu{border-color:var(--green);background:var(--green);color:var(--bg);}
.oge-satir.sec .oge-kutu::after{content:'✓';}
.oge-kapali{opacity:.5;pointer-events:none;}
</style>
<script>
/* Başka sınıfa ekle: çoklu seçim + onay */
function ogeSecToggle(el){
  el.classList.toggle('sec');
  var n=document.querySelectorAll('#oge-liste .oge-satir.sec').length,b=document.getElementById('oge-btn');
  if(b){b.disabled=!n;b.textContent=n?(L3('Seçilen Sınıflara Ekle','Add to Selected Classes','Добавить в выбранные классы')+' ('+n+') →'):(L3('Seçilen Sınıflara Ekle →','Add to Selected Classes →','Добавить в выбранные классы →'));}
}
function ogDetaySinifEkleSec(){
  var og=S.ogrenciler.find(function(o){return o.id===CUR_OG_DETAY;});if(!og)return;
  if((og.durum||'aktif')!=='aktif'){showToast(L3('Önce öğrenciyi aktif edin','Activate the student first','Сначала активируйте ученика'),'error');return;}
  var ids=[].map.call(document.querySelectorAll('#oge-liste .oge-satir.sec'),function(e){return e.getAttribute('data-id');});
  if(!ids.length){showToast(L3('Önce eklenecek sınıfı seçin','Select a class first','Сначала выберите класс'),'error');return;}
  var ad=ids.map(function(i){var s=S.siniflar.find(function(x){return x.id===i;});return s?s.ad:'';}).filter(Boolean);
  confirm_(L3('Sınıflara ekle','Add to classes','Добавить в классы'),
    og.ad+' '+(og.soyad||'')+' '+L3('şu sınıflara EK sınıf olarak eklenecek (mevcut sınıfları değişmez): ','will be added as an extra class to (current classes stay): ','будет добавлен(а) дополнительно в: ')+ad.join(', '),
    async function(){
      var sayi=0;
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
