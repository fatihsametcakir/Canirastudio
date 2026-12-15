"""Şube silme koruması (Fatih 16 Aralık: 'şube silme çok kolay, büyük bir şey; öğrenci/sınıf silme gibi zorlaştıralım').
Teknik adı: destructive action guard / confirmation friction (typed confirmation + re-authentication).
ESKİ: Hamburger → Yönetim → Şubeler'de çöp kutusu şubeyi taslaktan hemen çıkarıyordu (sonra Kaydet → onay).
YENİ: 1) İçinde sınıf, ödeme, özel ders paketi/dersi, yoklama ya da video sınıfı olan şube SİLİNEMEZ (ödemesi olan öğrenci/sınıf kuralıyla aynı; sayılar gösterilir).
2) Boş şube için ortada pencere: şubenin ADI yazılır + giriş ŞİFRESİ girilir (Firebase ile yeniden doğrulanır, yanlış denemede kilit). Doğru olunca şube listeden çıkar.
3) Sonra yine Kaydet → onay → (varsa) başka yöneticinin onayı akışı aynen sürer. Henüz kaydedilmemiş, yeni eklenen satır korumasız silinir.
Veri/hesap değişmez; yalnızca silme akışı. TR/EN/RU L3."""
import re
ESKI = """function subeSil(i){
  if(SUBE_TASLAK.length<=1){showToast('En az bir şube olmalı.','error');return;}
  SUBE_TASLAK.splice(i,1);subeModalCiz();
}"""
YENI = """function subeSil(i){
  if(SUBE_TASLAK.length<=1){showToast(L3('En az bir şube olmalı.','At least one branch is required.','Должен остаться хотя бы один филиал.'),'error');return;}
  const b=SUBE_TASLAK[i];if(!b)return;
  if(!SUBE.liste.some(x=>x.id===b.id)){SUBE_TASLAK.splice(i,1);subeModalCiz();return;}
  subeSilKorumaAc(b.id);
}"""
HTML = r"""
<div class="overlay" id="m-sube-sil"><div class="confirm-sheet">
  <div class="sheet-handle"></div>
  <div style="font-size:17px;font-weight:600;margin-bottom:8px;" id="sube-sil-baslik"></div>
  <div id="sube-sil-ozet" style="font-size:13px;line-height:1.55;margin-bottom:10px;"></div>
  <div id="sube-sil-alan">
    <div class="field"><label id="sube-sil-ad-etiket"></label><input id="sube-sil-ad" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"/></div>
    <div class="field"><label id="sube-sil-sifre-etiket"></label><input id="sube-sil-sifre" type="password" autocomplete="new-password" onkeydown="if(event.key==='Enter')subeSilOnayla()"/></div>
    <div id="sube-sil-hata" style="display:none;color:var(--accent);font-size:12.5px;margin:-4px 0 8px;"></div>
    <button class="btn btn-danger" style="width:100%;padding:13px;" id="sube-sil-btn" onclick="subeSilOnayla()"></button>
  </div>
  <button class="btn btn-ghost" style="width:100%;padding:13px;margin-top:8px;" id="sube-sil-vazgec" onclick="closeModal('m-sube-sil')"></button>
</div></div>
"""
JS = r"""
<script>
/* Şube silme koruması */
(function(){
  var ID=null;
  function esc(x){return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
  function veri(id){
    var ilk=subeVarsayilanId();
    function say(k){return ((typeof S_RAW!=='undefined'&&S_RAW[k])||[]).filter(function(x){return (x.subeId||ilk)===id;}).length;}
    return {sinif:say('siniflar'),odeme:say('odemeler'),paket:say('ozelPaketler'),seans:say('ozelSeanslar'),yoklama:say('yoklamalar'),video:say('videoSiniflar')};
  }
  window.subeSilKorumaAc=function(id){
    var b=SUBE.liste.find(function(x){return x.id===id;});if(!b)return;
    ID=id;var v=veri(id);
    var dolu=v.sinif+v.odeme+v.paket+v.seans+v.yoklama+v.video>0;
    var ad=esc(b.ad);
    document.getElementById('sube-sil-baslik').textContent=L3('Şubeyi Sil','Delete Branch','Удалить филиал');
    document.getElementById('sube-sil-vazgec').textContent=dolu?L3('Tamam','OK','ОК'):L3('Vazgeç','Cancel','Отмена');
    document.getElementById('sube-sil-hata').style.display='none';
    document.getElementById('sube-sil-ad').value='';document.getElementById('sube-sil-sifre').value='';
    if(dolu){
      var p=[];
      if(v.sinif)p.push(L3('Sınıf','Classes','Группы')+': '+v.sinif);
      if(v.odeme)p.push(L3('Ödeme','Payments','Платежи')+': '+v.odeme);
      if(v.paket)p.push(L3('Özel ders paketi','Private packages','Пакеты частных уроков')+': '+v.paket);
      if(v.seans)p.push(L3('Özel ders','Private lessons','Частные уроки')+': '+v.seans);
      if(v.yoklama)p.push(L3('Yoklama','Attendance records','Отметки')+': '+v.yoklama);
      if(v.video)p.push(L3('Video sınıfı','Video classes','Видеогруппы')+': '+v.video);
      document.getElementById('sube-sil-ozet').innerHTML='<b>'+ad+'</b> '+L3('silinemez','cannot be deleted','нельзя удалить')+': '+esc(p.join(', '))+'.<br><br><span style="color:var(--text2);">'+L3('Geçmiş kayıtlar ve gelir-gider raporları bozulmasın diye içinde kayıt olan şube silinmez.','A branch that has records is not deleted, so past records and income-expense reports stay intact.','Филиал с записями не удаляется, чтобы не нарушить историю и отчёты о доходах и расходах.')+'</span>';
      document.getElementById('sube-sil-alan').style.display='none';
    }else{
      document.getElementById('sube-sil-ozet').innerHTML='<b>'+ad+'</b> '+L3('şubesi silinecek. Şubede kayıt yok. Bu işlem, Kaydet\'e basınca onay akışına da girer.','will be deleted. The branch has no records. This also goes through the approval flow when you press Save.','будет удалён. В филиале нет записей. Это также пройдёт подтверждение после нажатия «Сохранить».');
      document.getElementById('sube-sil-ad-etiket').textContent=L3('Onay için şube adını yaz','Type the branch name','Введите название филиала');
      document.getElementById('sube-sil-sifre-etiket').textContent=L3('Giriş şifresi','Login password','Пароль входа');
      document.getElementById('sube-sil-btn').textContent=L3('Şubeyi Sil','Delete Branch','Удалить филиал');
      document.getElementById('sube-sil-alan').style.display='block';
    }
    openModal('m-sube-sil');
    if(!dolu)setTimeout(function(){var e=document.getElementById('sube-sil-ad');if(e)e.focus();},60);
  };
  window.subeSilOnayla=async function(){
    var b=SUBE.liste.find(function(x){return x.id===ID;});if(!b)return;
    var hata=document.getElementById('sube-sil-hata'),btn=document.getElementById('sube-sil-btn');
    function h(m){hata.textContent=m;hata.style.display='block';}
    if(btn.disabled)return;
    if(veri(ID).sinif+veri(ID).odeme+veri(ID).paket+veri(ID).seans+veri(ID).yoklama+veri(ID).video>0){h(L3('Kayıtlı şube silinemez.','A branch with records cannot be deleted.','Филиал с записями удалить нельзя.'));return;}
    var yaz=(document.getElementById('sube-sil-ad').value||'').trim().toLocaleLowerCase('tr-TR');
    if(yaz!==String(b.ad||'').trim().toLocaleLowerCase('tr-TR')){h(L3('Şube adı eşleşmiyor.','The branch name does not match.','Название филиала не совпадает.'));return;}
    var girilen=(document.getElementById('sube-sil-sifre').value||'').trim();
    if(!girilen){h(L3('Şifreyi gir.','Enter the password.','Введите пароль.'));return;}
    btn.disabled=true;
    var dogru=false;
    try{
      var em=AUTH.email;try{if(!em)em=localStorage.getItem('giris_email');}catch(e){}
      if(girisKilitSaniye('giris_kilit_admin')>0){h(girisKilitMesaj(girisKilitSaniye('giris_kilit_admin')));btn.disabled=false;return;}
      if(em){try{await authGiris(em,girilen);dogru=true;girisHataSifirla('giris_kilit_admin');}catch(e){girisHataKaydet('giris_kilit_admin');}}
    }catch(e){}
    if(!dogru){h(L3('Şifre hatalı.','Wrong password.','Неверный пароль.'));document.getElementById('sube-sil-sifre').value='';btn.disabled=false;return;}
    var i=SUBE_TASLAK.findIndex(function(x){return x.id===ID;});
    if(i>=0)SUBE_TASLAK.splice(i,1);
    subeModalCiz();closeModal('m-sube-sil');btn.disabled=false;
    showToast(L3('Şube listeden çıkarıldı. Kaydet\'e basınca onaya gider.','Branch removed from the list. Press Save to send it for approval.','Филиал убран из списка. Нажмите «Сохранить», чтобы отправить на подтверждение.'),'success');
  };
})();
</script>
"""
def uygula(s):
    assert s.count(ESKI) == 1, 'subeSil bulunamadi'
    s = s.replace(ESKI, YENI)
    i = s.rindex('</body>')
    return s[:i] + HTML + JS + s[i:]
