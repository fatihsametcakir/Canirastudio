"""YALNIZCA TEST (Fatih denedikten sonra index.html'e taşınır): dondurulmuş öğrenci pasife alınamaz, pasif öğrenci dondurulamaz.
Dondurma sınıf kaydı bazlı, pasif öğrenci bazlı; ikisi aynı anda olmaz. Pasife Al (iadeli/iadesiz, tüm yollar `ogrenciPasifeAlAkis`)
dondurulmuş kayıt varsa engellenir ("Önce çözün"); Dondur (`toggleDondur`, `ogDetayDondurKayit`) pasif öğrencide engellenir. Çöz her zaman serbest.
Yalnızca engel; hesap/veri değişmez. TR/EN/RU `L3`."""
JS = r"""
<script id="test-dondur-pasif-engel">
(function(){
  function donukKayitVar(og){return S.siniflar.some(function(si){return (si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(function(k){return k.ogrenciId===og.id&&k.donduruldu;});});}
  var _p=window.ogrenciPasifeAlAkis;
  window.ogrenciPasifeAlAkis=function(id){
    var og=S.ogrenciler.find(function(o){return o.id===id;});
    if(og&&donukKayitVar(og)){showToast(L3('Dondurulmuş öğrenci pasife alınamaz. Önce çözün.','A frozen student can’t be made inactive. Unfreeze first.','Замороженного ученика нельзя сделать неактивным. Сначала разморозьте.'),'error');return;}
    return _p.apply(this,arguments);
  };
  function pasifDondurEngel(ogId,k){
    var og=S.ogrenciler.find(function(o){return o.id===ogId;});
    if(og&&og.durum==='pasif'&&!(k&&k.donduruldu)){showToast(L3('Pasif öğrenci dondurulamaz. Önce aktife alın.','An inactive student can’t be frozen. Activate first.','Неактивного ученика нельзя заморозить. Сначала активируйте.'),'error');return true;}
    return false;
  }
  var _t=window.toggleDondur;
  window.toggleDondur=async function(){
    var si=S.siniflar.find(function(s){return s.id===CUR_SINIF;});var k=si&&si.kayitlar.find(function(x){return x.id===CUR_KAYIT;});
    if(k&&pasifDondurEngel(k.ogrenciId,k))return;
    return _t.apply(this,arguments);
  };
  var _d=window.ogDetayDondurKayit;
  window.ogDetayDondurKayit=function(siId,kayitId){
    var si=S.siniflar.find(function(x){return x.id===siId;});var k=si&&si.kayitlar.find(function(x){return x.id===kayitId;});
    if(k&&pasifDondurEngel(k.ogrenciId,k))return;
    return _d.apply(this,arguments);
  };
})();
</script>
"""
def uygula(s):
    j = s.rindex('</body>')
    return s[:j] + JS + s[j:]
