"""Şube ve Stüdyo SİLME: Hamburger → Veri Yönetimi (Öğrenci Sil / Sınıf Sil'in yanında) + stüdyo Pasife Al (Fatih 16 Aralık: 'tehlikeli işlemler hamburger menüde zaten var; öğrenci
silme, sınıf silme gibi şube ve stüdyo silmeyi de oraya koy; stüdyo da pasife alınabilsin'). Teknik adı: danger zone (destructive actions) / soft delete.
Şubeler ve Stüdyolar sayfalarında silme YOK (yalnız Düzenle + Pasife Al; henüz kaydedilmemiş yeni satırda ✕ kalır). Hamburger → Veri Yönetimi → 'Şube Sil' / 'Stüdyo Sil':
liste (sheet, üstte) → satıra bas → ortada onay → mevcut onay akışı (sube_ayar / studyo_ayar, başka yönetici onayı) aynen. Yalnız işletme sahibi.
Şube: verisi (sınıf/ödeme/özel ders) olan şube, tek kalan şube ve tek aktif şube silinemez ('Pasife Al' denir). Stüdyo (etkin şubenin): dersi olan, tek kalan, tek aktif stüdyo silinemez.
Pasif stüdyo: kapasiteye ve özel ders stüdyo seçicisine girmez, eski kayıtlarda adı görünür; en az bir aktif stüdyo. Veri `ayarlar/subeler.liste[].studyolar[].pasif`. Hesap değişmez. TR/EN/RU L3."""
def rep(s, a, b, n=1):
    assert s.count(a) == n, (s.count(a), a[:70])
    return s.replace(a, b)

CSS = r"""
<style id="tehlike-css">
.th-satir{padding:10px 12px;border-radius:var(--radius-sm);margin-bottom:var(--bosluk,4px);cursor:pointer;background:var(--surface2)}
.th-satir.th-kilit{opacity:.6}
.th-satir b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.th-satir span{display:block;font-size:11.5px;color:var(--text3);margin-top:2px}
.th-yok{padding:16px;text-align:center;font-size:13px;color:var(--text3)}
</style>
"""
SHEET = """<div class="overlay" id="m-th-sec"><div class="sheet">
  <div class="sheet-handle"></div><button class="sheet-close" onclick="closeModal('m-th-sec')">✕</button>
  <div class="sheet-title" id="th-baslik"></div>
  <div id="th-not" style="font-size:12.5px;color:var(--text3);line-height:1.5;margin:0 0 10px;"></div>
  <div id="th-liste"></div>
</div></div>
"""
JS = r"""
<script id="tehlike-js">
(function(){try{
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');}
  function sahip(){if(typeof YETKI_SAHIP_MI!=='undefined'&&!YETKI_SAHIP_MI){showToast(L3('Bunu yalnızca işletme sahibi yapabilir.','Only the owner can do this.','Это может сделать только владелец.'),'error');return false;}return true;}
  var TH_TUR=null;
  function ac(tur,baslik,not){
    if(!sahip())return;TH_TUR=tur;
    try{drawerKapat();}catch(e){}
    document.getElementById('th-baslik').textContent=baslik;document.getElementById('th-not').textContent=not;
    ciz();openModal('m-th-sec');
  }
  /* ---------- ŞUBE ---------- */
  function subeVeriSay(id){
    var n=0,v=subeVarsayilanId(),H=(typeof S_RAW!=='undefined'&&S_RAW)?S_RAW:S;
    ['siniflar','odemeler','ozelSeanslar','ozelPaketler'].forEach(function(k){(H[k]||[]).forEach(function(x){if(((x.subeId||v)===id))n++;});});
    return n;
  }
  function subeNeden(b){
    if(SUBE.liste.length<=1)return L3('En az bir şube olmalı.','At least one branch must remain.','Должен остаться хотя бы один филиал.');
    var n=subeVeriSay(b.id);
    if(n>0)return L3('Bu şubede '+n+' kayıt var, silinemez. Pasife Al kullan.','This branch has '+n+' record(s) and cannot be deleted. Use Deactivate.','В этом филиале '+n+' записей, удалить нельзя. Используйте «Отключить».');
    if(SUBE.liste.filter(function(x){return x.id!==b.id&&!x.pasif;}).length<1)return L3('En az bir aktif şube olmalı.','At least one branch must stay active.','Должен остаться хотя бы один активный филиал.');
    return '';
  }
  window.subeSilAc=function(){ac('sube',L3('Şube Sil','Delete Branch','Удалить филиал'),L3('Silinen şube geri alınamaz. Verisi olan şube silinemez; onun yerine Şubeler sayfasında Pasife Al kullan. İşlem başka bir yöneticinin onayına gider.','A deleted branch cannot be restored. A branch with data cannot be deleted; use Deactivate on the Branches page. The request goes to another manager for approval.','Удалённый филиал не восстановить. Филиал с данными удалить нельзя, используйте «Отключить». Запрос уйдёт на подтверждение другому руководителю.'));};
  /* ---------- STÜDYO (etkin şubenin) ---------- */
  function stdListe(){var b=studyoSube();return (b&&Array.isArray(b.studyolar)&&b.studyolar.length)?b.studyolar:[{id:1,ad:'Stüdyo 1'}];}
  function stdKullanan(x){
    var H=(typeof S_RAW!=='undefined'&&S_RAW.ozelSeanslar)?S_RAW.ozelSeanslar:S.ozelSeanslar,b=studyoSube();
    return (H||[]).filter(function(se){return String(se.studyo)==='b'+x.id&&((se.subeId||subeVarsayilanId())===(b&&b.id));}).length;
  }
  function stdNeden(x){
    var L=stdListe();
    if(L.length<=1)return L3('En az bir stüdyo olmalı.','At least one studio must remain.','Должна остаться хотя бы одна студия.');
    var n=stdKullanan(x);
    if(n>0)return L3('Bu stüdyoda '+n+' özel ders kaydı var, silinemez. Pasife Al kullan.','This studio has '+n+' private lesson record(s) and cannot be deleted. Use Deactivate.','В этой студии '+n+' записей частных уроков, удалить нельзя. Используйте «Отключить».');
    if(L.filter(function(y){return String(y.id)!==String(x.id)&&!y.pasif;}).length<1)return L3('En az bir aktif stüdyo olmalı.','At least one studio must stay active.','Должна остаться хотя бы одна активная студия.');
    return '';
  }
  window.studyoSilAc=function(){var b=studyoSube();ac('std',L3('Stüdyo Sil','Delete Studio','Удалить студию')+(SUBE.liste.length>1&&b?' · '+b.ad:''),L3('Silinen stüdyo geri alınamaz. Dersi olan stüdyo silinemez; onun yerine Stüdyolar sayfasında Pasife Al kullan. İşlem başka bir yöneticinin onayına gider.','A deleted studio cannot be restored. A studio with lessons cannot be deleted; use Deactivate on the Studios page. The request goes to another manager for approval.','Удалённую студию не восстановить. Студию с занятиями удалить нельзя, используйте «Отключить». Запрос уйдёт на подтверждение другому руководителю.'));};
  function ciz(){
    var el=document.getElementById('th-liste');
    var pas=L3('Pasif','Inactive','Неактивно');
    var items=(TH_TUR==='sube'?SUBE.liste.map(function(b){return {id:b.id,ad:b.ad,pasif:b.pasif,neden:subeNeden(b),alt:subeVeriSay(b.id)+' '+L3('kayıt','records','записей')};}):stdListe().map(function(x){return {id:x.id,ad:x.ad,pasif:x.pasif,neden:stdNeden(x),alt:stdKullanan(x)+' '+L3('özel ders','private lessons','частных уроков')};}));
    el.innerHTML=items.length?items.map(function(o){return '<div class="th-satir'+(o.neden?' th-kilit':'')+'" onclick="thSec(\''+String(o.id).replace(/'/g,"\\'")+'\')"><b>'+esc(o.ad)+(o.pasif?' ('+pas+')':'')+'</b><span>'+(o.neden?'🔒 '+esc(o.neden):esc(o.alt))+'</span></div>';}).join(''):'<div class="th-yok">—</div>';
  }
  window.thSec=function(id){
    if(TH_TUR==='sube'){
      var b=SUBE.liste.find(function(x){return String(x.id)===String(id);});if(!b)return;
      var nd=subeNeden(b);if(nd){showToast(nd,'error');return;}
      confirm_(L3('Şubeyi sil','Delete branch','Удалить филиал'),L3('"'+b.ad+'" şubesi silinecek. Bu işlem geri alınamaz. Devam edilsin mi?','Branch "'+b.ad+'" will be deleted. This cannot be undone. Continue?','Филиал «'+b.ad+'» будет удалён. Это нельзя отменить. Продолжить?'),async function(){
        var liste=SUBE.liste.filter(function(x){return x.id!==b.id;}).map(function(x){return Object.assign({},x);});
        var ok=await onayIste('sube_ayar','subeler',t('onay_i_sube_ayar'),[],listeFarklari(SUBE.liste,liste,'Şube'),{liste:liste});
        if(ok)closeModal('m-th-sec');
      },false,L3('Sil','Delete','Удалить'));
    }else{
      var L=stdListe(),x=L.find(function(y){return String(y.id)===String(id);});if(!x)return;
      var nd2=stdNeden(x);if(nd2){showToast(nd2,'error');return;}
      confirm_(L3('Stüdyoyu sil','Delete studio','Удалить студию'),L3('"'+x.ad+'" stüdyosu silinecek. Bu işlem geri alınamaz. Devam edilsin mi?','Studio "'+x.ad+'" will be deleted. This cannot be undone. Continue?','Студия «'+x.ad+'» будет удалена. Это нельзя отменить. Продолжить?'),async function(){
        var sb=studyoSube(),yeni=L.filter(function(y){return String(y.id)!==String(x.id);}).map(function(y){return Object.assign({},y);});
        var ok=await onayIste('studyo_ayar',sb.id,sb.ad,[],listeFarklari(L,yeni,'Stüdyo'),{subeId:sb.id,studyolar:yeni});
        if(ok)closeModal('m-th-sec');
      },false,L3('Sil','Delete','Удалить'));
    }
  };
  /* ---------- STÜDYO SAYFASI: Pasife Al ---------- */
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
  window.studyoPasifDegistir=function(i){
    var x=STD_TASLAK[i];if(!x)return;
    if(!x.pasif&&STD_TASLAK.filter(function(y){return !y.pasif;}).length<=1){showToast(L3('En az bir aktif stüdyo olmalı.','At least one studio must stay active.','Должна остаться хотя бы одна активная студия.'),'error');return;}
    if(x.pasif)delete x.pasif;else x.pasif=true;
    studyoSayfaCiz();
  };
  var _ssc=window.studyoSayfaCiz;
  window.studyoSayfaCiz=function(){_ssc.apply(this,arguments);stdListeCiz();};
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
    d = """onclick="veriSilAc('sinif')">🏫 Sınıf Sil</button>"""
    s = rep(s, d, d + """
        <button class="btn btn-danger" style="width:100%;margin-bottom:10px;" onclick="subeSilAc()">🏢 Şube Sil</button>
        <button class="btn btn-danger" style="width:100%;margin-bottom:10px;" onclick="studyoSilAc()">🎭 Stüdyo Sil</button>""")
    t = "[`👤 Öğrenci Sil`,`👤 Delete Student`,`👤 Удалить ученика`],"
    s = rep(s, t, t + "\n[`🏢 Şube Sil`,`🏢 Delete Branch`,`🏢 Удалить филиал`],\n[`🎭 Stüdyo Sil`,`🎭 Delete Studio`,`🎭 Удалить студию`],")
    i = s.rindex('</body>')
    return s[:i] + SHEET + CSS + JS + s[i:]
