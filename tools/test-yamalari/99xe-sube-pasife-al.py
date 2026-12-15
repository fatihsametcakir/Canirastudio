"""Şube silme YOK, yerine PASİFE ALMA (Fatih 16 Aralık: 'şube silme riskli, silmeyelim; şube düzenleme ekranında pasife alma yapalım').
Teknik adı: soft delete / deactivate (archive) instead of hard delete.
Hamburger → Yönetim → Şubeler: kayıtlı şubelerde ✕ (sil) yerine 'Pasife Al' / 'Aktif Et' düğmesi. Pasif şube: satır soluk, şube seçicide görünmez, açılışta etkin şube pasifse
ilk aktif şubeye geçilir; şubenin tüm verisi (sınıf, ödeme, özel ders…) AYNEN durur, 'Tüm Şubeler' raporu pasif şubeyi de gösterir. En az bir aktif şube olmalı.
Henüz kaydedilmemiş yeni satır ✕ ile taslaktan çıkar (veri yok). Kaydet → onay → başka yönetici onayı akışı aynı; onay ekranında 'Ad (pasife alındı / aktif edildi)' görünür.
Veri: ayarlar/subeler.liste[].pasif=true. Hesap değişmez. TR/EN/RU L3."""
E1 = """function subeModalCiz(){
  document.getElementById('sube-liste').innerHTML=SUBE_TASLAK.map((b,i)=>adSatirHtml(b.ad,'SUBE_TASLAK',i,'subeSil','Şube adı')).join('');
}"""
Y1 = """function subeKayitliMi(b){return SUBE.liste.some(x=>x.id===b.id);}
function subeModalCiz(){
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  document.getElementById('sube-liste').innerHTML=SUBE_TASLAK.map((b,i)=>{
    const kayitli=subeKayitliMi(b);
    const sag=kayitli
      ?'<button type="button" class="btn btn-ghost sube-pasif-btn'+(b.pasif?' sp-act':'')+'" onclick="subePasifDegistir('+i+')">'+(b.pasif?L3('Aktif Et','Activate','Включить'):L3('Pasife Al','Deactivate','Отключить'))+'</button>'
      :'<button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="subeSil('+i+')" aria-label="Sil">✕</button>';
    return '<div class="sube-satir'+(b.pasif?' sube-pasif':'')+'" style="display:flex;gap:8px;margin-bottom:8px;align-items:center;"><input class="sube-girdi" readonly style="margin-bottom:0;flex:1;min-width:0;" value="'+esc(b.ad)+'" placeholder="Şube adı" oninput="SUBE_TASLAK['+i+'].ad=this.value"><button type="button" class="btn btn-ghost" style="flex:0 0 46px;width:46px;padding:0;" onclick="adSatirDuzenle(this)" aria-label="Düzenle">✎</button>'+sag+'</div>';
  }).join('');
}
function subePasifDegistir(i){
  const b=SUBE_TASLAK[i];if(!b)return;
  if(!b.pasif&&SUBE_TASLAK.filter(x=>!x.pasif).length<=1){showToast(L3('En az bir aktif şube olmalı.','At least one branch must stay active.','Должен остаться хотя бы один активный филиал.'),'error');return;}
  if(b.pasif)delete b.pasif;else b.pasif=true;
  subeModalCiz();
}"""
E2 = """  const farklar=listeFarklari(SUBE.liste,liste,'Şube');
  if(!farklar.length){showToast(t('onay_degisiklik_yok'),'error');return;}
  confirm_(onayBaslik('sube_ayar')"""
Y2 = """  const farklar=listeFarklari(SUBE.liste,liste,'Şube');
  liste.forEach(b=>{const e=SUBE.liste.find(x=>x.id===b.id);if(e&&!!e.pasif!==!!b.pasif)farklar.push({ad:'Şube',eski:e.ad+(e.pasif?' ('+L3('pasif','inactive','неактивен')+')':''),yeni:b.ad+' ('+(b.pasif?L3('pasife alındı','deactivated','отключён'):L3('aktif edildi','activated','включён'))+')'});});
  if(!liste.some(b=>!b.pasif)){showToast(L3('En az bir aktif şube olmalı.','At least one branch must stay active.','Должен остаться хотя бы один активный филиал.'),'error');return;}
  if(!farklar.length){showToast(t('onay_degisiklik_yok'),'error');return;}
  confirm_(onayBaslik('sube_ayar')"""
E3 = """  sel.innerHTML=SUBE.liste.map(b=>'<option value="'+b.id+'">'+String(b.ad).replace(/</g,'&lt;')+'</option>').join('');
  sel.value=SUBE.aktif;"""
Y3 = """  const akt=SUBE.liste.filter(b=>!b.pasif);
  if(akt.length&&!akt.some(b=>b.id===SUBE.aktif)){SUBE.aktif=akt[0].id;try{localStorage.setItem('subeAktif',SUBE.aktif);}catch(e){}if(!SUBE.__pasifGecis){SUBE.__pasifGecis=1;try{subeYenidenUygula();}catch(e){}SUBE.__pasifGecis=0;}}
  sel.innerHTML=akt.map(b=>'<option value="'+b.id+'">'+String(b.ad).replace(/</g,'&lt;')+'</option>').join('');
  sel.value=SUBE.aktif;"""
E4 = "  if(!SUBE.liste.some(b=>b.id===id))return;\n  SUBE.aktif=id;"
Y4 = "  if(!SUBE.liste.some(b=>b.id===id&&!b.pasif))return;\n  SUBE.aktif=id;"
CSS = """
<style id="sube-pasif-css">
.sube-pasif-btn{flex:0 0 auto;min-width:84px;height:44px;padding:0 10px;font-size:13px;white-space:nowrap}
.sube-pasif-btn.sp-act{color:var(--green);border-color:color-mix(in srgb,var(--green) 55%,transparent)}
.sube-satir.sube-pasif .sube-girdi{opacity:.5}
</style>
"""
def uygula(s):
    for e, y in [(E1,Y1),(E2,Y2),(E3,Y3),(E4,Y4)]:
        assert s.count(e) == 1, e[:50]
        s = s.replace(e, y)
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
