"""Şube ve Stüdyo: 'Tehlikeli İşlemler' bölümü + stüdyo Pasife Al (Fatih 16 Aralık: 'şube silmeyi tehlikeli işlemlerin altına al; stüdyo da pasife alınabilsin,
stüdyo silmeyi de tehlikeli işlemler altına alalım'). Teknik adı: danger zone (destructive actions section) / soft delete.
Hamburger → Yönetim → Şubeler ve Stüdyolar: listede kayıtlı satırlarda Düzenle + Pasife Al; SİL yalnızca sayfanın altındaki varsayılan KAPALI 'Tehlikeli İşlemler' bölümünde
(mat kırmızı kenarlı kart, 28px yuvarlak ok). Sil → ortada onay penceresi → satır taslaktan çıkar → Kaydet → mevcut onay akışı (başka yönetici onayı) aynen.
Şube: verisi (sınıf/ödeme/özel ders) olan şube silinemez ('Pasife al'); tek kalan şube silinemez. Stüdyo: dersi olan stüdyo silinemez (99xg), tek kalan silinemez.
Pasif stüdyo: kapasiteye ve özel ders stüdyo seçicisine girmez; mevcut kayıtlarda adı görünmeye devam eder. En az bir aktif stüdyo şart.
Veri: ayarlar/subeler.liste[].studyolar[].pasif=true. Hesap değişmez. TR/EN/RU L3."""
def rep(s, a, b, n=1):
    assert s.count(a) == n, (s.count(a), a[:70])
    return s.replace(a, b)

CSS = r"""
<style id="tehlike-css">
.th-kart{margin-top:22px;border:1px solid color-mix(in srgb,var(--accent) 38%,transparent);border-left:3px solid color-mix(in srgb,var(--accent) 70%,transparent);border-radius:var(--radius-sm,12px);background:color-mix(in srgb,var(--accent) 6%,var(--surface));overflow:hidden}
.th-bas{display:flex;align-items:center;gap:8px;width:100%;padding:10px 12px;background:none;border:0;color:var(--text);font:inherit;font-size:13.5px;font-weight:600;text-align:left;cursor:pointer}
.th-bas .th-ad{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:color-mix(in srgb,var(--accent) 85%,var(--text))}
.th-ok{flex:none;width:var(--ok-boy,28px);height:var(--ok-boy,28px);border-radius:50%;border:1.5px solid color-mix(in srgb,var(--accent) 60%,transparent);color:color-mix(in srgb,var(--accent) 85%,var(--text));display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1;transition:transform .2s}
.th-kart.th-acik .th-ok{transform:rotate(180deg)}
.th-ic{display:none;padding:0 12px 10px}
.th-kart.th-acik .th-ic{display:block}
.th-not{font-size:11.5px;color:var(--text3);line-height:1.45;margin:0 0 8px}
.th-satir{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid color-mix(in srgb,var(--text) 12%,transparent)}
.th-satir .th-isim{flex:1;min-width:0;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.th-sil{flex:none;min-width:64px;height:36px;padding:0 12px;font-size:13px;white-space:nowrap;color:color-mix(in srgb,var(--accent) 90%,var(--text));border-color:color-mix(in srgb,var(--accent) 55%,transparent)}
</style>
"""
JS = r"""
<script id="tehlike-js">
(function(){try{
  var TH={sube:false,std:false};
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');}
  window.tehlikeAc=function(k){TH[k]=!TH[k];var e=document.getElementById(k==='sube'?'sube-tehlike':'std-tehlike');var c=e&&e.querySelector('.th-kart');if(c)c.classList.toggle('th-acik',TH[k]);};
  function kutu(k,not,satirlar){
    var h='<div class="th-kart'+(TH[k]?' th-acik':'')+'"><button type="button" class="th-bas" onclick="tehlikeAc(\''+k+'\')"><span class="th-ad">⚠️ '+L3('Tehlikeli İşlemler','Danger Zone','Опасные действия')+'</span><span class="th-ok">⌄</span></button><div class="th-ic"><div class="th-not">'+not+'</div>'+satirlar+'</div></div>';
    return h;
  }
  /* ---------- ŞUBE ---------- */
  function subeVeriSay(id){
    var n=0,v=(typeof subeVarsayilanId==='function')?subeVarsayilanId():null,H=(typeof S_RAW!=='undefined'&&S_RAW)?S_RAW:S;
    ['siniflar','odemeler','ozelSeanslar','ozelPaketler'].forEach(function(k){(H[k]||[]).forEach(function(x){if(((x.subeId||v)===id))n++;});});
    return n;
  }
  function subeTehlikeCiz(){
    var el=document.getElementById('sube-tehlike');if(!el)return;
    var kayitli=SUBE_TASLAK.map(function(b,i){return {b:b,i:i};}).filter(function(o){return subeKayitliMi(o.b);});
    var s=kayitli.map(function(o){return '<div class="th-satir"><span class="th-isim">'+esc(o.b.ad)+(o.b.pasif?' <span style="color:var(--text3);font-size:11.5px">('+L3('Pasif','Inactive','Неактивен')+')</span>':'')+'</span><button type="button" class="btn btn-ghost th-sil" onclick="subeSilTehlike('+o.i+')">'+L3('Sil','Delete','Удалить')+'</button></div>';}).join('');
    el.innerHTML=kutu('sube',L3('Şube silinirse geri alınamaz. Verisi olan şube silinemez; onun yerine Pasife Al kullan. Silme Kaydet ve onay sonrası geçerli olur.','A deleted branch cannot be restored. A branch with data cannot be deleted; use Deactivate instead. Deleting takes effect after Save and approval.','Удалённый филиал не восстановить. Филиал с данными удалить нельзя, используйте «Отключить». Удаление вступает в силу после сохранения и подтверждения.'),s);
  }
  window.subeSilTehlike=function(i){
    var b=SUBE_TASLAK[i];if(!b)return;
    if(SUBE_TASLAK.length<=1){showToast(L3('En az bir şube olmalı.','At least one branch must remain.','Должен остаться хотя бы один филиал.'),'error');return;}
    var n=subeVeriSay(b.id);
    if(n>0){showToast(L3('Bu şubede '+n+' kayıt var, silinemez. Pasife Al kullan.','This branch has '+n+' record(s) and cannot be deleted. Use Deactivate.','В этом филиале '+n+' записей, удалить нельзя. Используйте «Отключить».'),'error');return;}
    if(SUBE_TASLAK.filter(function(x,j){return j!==i&&!x.pasif;}).length<1){showToast(L3('En az bir aktif şube olmalı.','At least one branch must stay active.','Должен остаться хотя бы один активный филиал.'),'error');return;}
    confirm_(L3('Şubeyi sil','Delete branch','Удалить филиал'),L3('"'+b.ad+'" şubesi silinecek. Bu işlem geri alınamaz. Devam edilsin mi?','Branch "'+b.ad+'" will be deleted. This cannot be undone. Continue?','Филиал «'+b.ad+'» будет удалён. Это нельзя отменить. Продолжить?'),function(){SUBE_TASLAK.splice(i,1);subeModalCiz();},false,L3('Sil','Delete','Удалить'));
  };
  var _smc=window.subeModalCiz;
  window.subeModalCiz=function(){_smc.apply(this,arguments);subeTehlikeCiz();};
  /* ---------- STÜDYO ---------- */
  function stdKayitli(x){var b=SUBE.liste.find(function(y){return y.id===STD_SUBE;});return !!(b&&Array.isArray(b.studyolar)&&b.studyolar.some(function(y){return String(y.id)===String(x.id);}));}
  function stdListeCiz(){
    var el=document.getElementById('std-liste');if(!el)return;
    el.innerHTML=STD_TASLAK.map(function(x,i){
      var sag=stdKayitli(x)
        ?'<button type="button" class="btn btn-ghost sube-pasif-btn'+(x.pasif?' sp-act':'')+'" onclick="studyoPasifDegistir('+i+')">'+(x.pasif?L3('Aktif Et','Activate','Включить'):L3('Pasife Al','Deactivate','Отключить'))+'</button>'
        :'<button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="studyoSil('+i+')" aria-label="Sil">✕</button>';
      return '<div class="sube-satir'+(x.pasif?' sube-pasif':'')+'" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="'+esc(x.ad)+'" placeholder="Stüdyo adı" oninput="STD_TASLAK['+i+'].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button>'+sag+'</div>';
    }).join('');
  }
  function stdTehlikeCiz(){
    var el=document.getElementById('std-tehlike');if(!el)return;
    var s=STD_TASLAK.map(function(x,i){return stdKayitli(x)?'<div class="th-satir"><span class="th-isim">'+esc(x.ad)+(x.pasif?' <span style="color:var(--text3);font-size:11.5px">('+L3('Pasif','Inactive','Неактивна')+')</span>':'')+'</span><button type="button" class="btn btn-ghost th-sil" onclick="studyoSilTehlike('+i+')">'+L3('Sil','Delete','Удалить')+'</button></div>':'';}).join('');
    el.innerHTML=kutu('std',L3('Stüdyo silinirse geri alınamaz. Dersi olan stüdyo silinemez; onun yerine Pasife Al kullan. Silme Kaydet ve onay sonrası geçerli olur.','A deleted studio cannot be restored. A studio with lessons cannot be deleted; use Deactivate instead. Deleting takes effect after Save and approval.','Удалённую студию не восстановить. Студию с занятиями удалить нельзя, используйте «Отключить». Удаление вступает в силу после сохранения и подтверждения.'),s);
  }
  window.studyoPasifDegistir=function(i){
    var x=STD_TASLAK[i];if(!x)return;
    if(!x.pasif&&STD_TASLAK.filter(function(y){return !y.pasif;}).length<=1){showToast(L3('En az bir aktif stüdyo olmalı.','At least one studio must stay active.','Должна остаться хотя бы одна активная студия.'),'error');return;}
    if(x.pasif)delete x.pasif;else x.pasif=true;
    studyoSayfaCiz();
  };
  window.studyoSilTehlike=function(i){
    var x=STD_TASLAK[i];if(!x)return;
    if(STD_TASLAK.length<=1){showToast(L3('En az bir stüdyo olmalı.','At least one studio must remain.','Должна остаться хотя бы одна студия.'),'error');return;}
    if(STD_TASLAK.filter(function(y,j){return j!==i&&!y.pasif;}).length<1){showToast(L3('En az bir aktif stüdyo olmalı.','At least one studio must stay active.','Должна остаться хотя бы одна активная студия.'),'error');return;}
    confirm_(L3('Stüdyoyu sil','Delete studio','Удалить студию'),L3('"'+x.ad+'" stüdyosu silinecek. Bu işlem geri alınamaz. Devam edilsin mi?','Studio "'+x.ad+'" will be deleted. This cannot be undone. Continue?','Студия «'+x.ad+'» будет удалена. Это нельзя отменить. Продолжить?'),function(){studyoSil(i);},false,L3('Sil','Delete','Удалить'));
  };
  var _ssc=window.studyoSayfaCiz;
  window.studyoSayfaCiz=function(){_ssc.apply(this,arguments);stdListeCiz();stdTehlikeCiz();};
}catch(e){console.error('tehlike',e);}})();
</script>
"""
def uygula(s):
    s = rep(s, "STD_TASLAK=((b&&Array.isArray(b.studyolar)&&b.studyolar.length)?b.studyolar:[{id:1,ad:'Stüdyo 1'}]).map(x=>({id:x.id,ad:x.ad}));",
               "STD_TASLAK=((b&&Array.isArray(b.studyolar)&&b.studyolar.length)?b.studyolar:[{id:1,ad:'Stüdyo 1'}]).map(x=>({id:x.id,ad:x.ad,...(x.pasif?{pasif:true}:{})}));")
    s = rep(s, "const liste=STD_TASLAK.map(x=>({id:Number(x.id),ad:(x.ad||'').trim()})).filter(x=>x.ad);",
               "const liste=STD_TASLAK.map(x=>({id:Number(x.id),ad:(x.ad||'').trim(),...(x.pasif?{pasif:true}:{})})).filter(x=>x.ad);")
    s = rep(s, "  const farklar=listeFarklari((eskiB&&eskiB.studyolar)||STUDYO_VARSAYILAN,liste,'Stüdyo');\n",
               "  const farklar=listeFarklari((eskiB&&eskiB.studyolar)||STUDYO_VARSAYILAN,liste,'Stüdyo');\n"
               "  ((eskiB&&eskiB.studyolar)||[]).forEach(e=>{const y=liste.find(z=>String(z.id)===String(e.id));if(y&&!!e.pasif!==!!y.pasif)farklar.push({ad:'Stüdyo',eski:e.ad+(e.pasif?' ('+L3('pasif','inactive','неактивна')+')':''),yeni:y.ad+' ('+(y.pasif?L3('pasife alındı','deactivated','отключена'):L3('aktif edildi','activated','включена'))+')'});});\n"
               "  if(!liste.some(x=>!x.pasif)){showToast(L3('En az bir aktif stüdyo olmalı.','At least one studio must stay active.','Должна остаться хотя бы одна активная студия.'),'error');return;}\n")
    s = rep(s, 'onclick="studyoKaydet()">Kaydet</button>', 'onclick="studyoKaydet()">Kaydet</button>\n  <div id="std-tehlike"></div>')
    s = rep(s, 'onclick="subeKaydet()">Kaydet</button>', 'onclick="subeKaydet()">Kaydet</button>\n  <div id="sube-tehlike"></div>')
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
