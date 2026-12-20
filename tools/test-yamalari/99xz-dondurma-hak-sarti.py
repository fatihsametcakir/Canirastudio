"""YALNIZCA TEST (Fatih onaylayınca canlıya alınır, sonra bu dosya silinir): Dondurma için hak şartı.
Fatih 20 Aralık: 'Öğrencinin en az 1 dersi varsa dondurma butonları aktif; 0, -1, -2 dersi varsa dondurulamaz, ya ödemesini yapar ya da pasife alınır.'
ÖDEME/HAK KURALI olduğu için önce yalnızca test. Hesap (`hesaplaKayit`) DEĞİŞMEZ, `functions/hesap.js` etkilenmez; yalnızca 'dondurulabilir mi' denetimi.
Kural (kayıt bazında): paket kaydında kalan ders >= 1 ise Dondur serbest; kalan ders 0 ya da eksi (−N, ödeme bekliyor) ise Dondur kapalı (soluk; basınca uyarı toast'ı).
KIRMIZI ÇİZGİ: zaten dondurulmuş kayıtlar aynen durur; ÇÖZ her zaman serbest. Tek ders kaydı kuraldan etkilenmez (paket hakkı yok).
Teknik adı: business rule / guard clause (precondition) + disabled state.
Girişler: Kayıt İşlemleri penceresi, Öğrenci Detayı, Öğrenciler listesi satırı, çoklu sınıf seçici, Ana Sayfa Paket Yenileme ve Bekleyen Ödeme kartları (anaKayitDondur; onay penceresi açılmadan ÖNCE denetlenir)."""
JS = r"""
<style id="dondur-hak-sarti-css">
/* Dondur kapalı: soluk ama basılabilir (basınca neden dondurulamadığını söyleyen toast) */
.dondur-kapali{opacity:.4!important;filter:saturate(.5);}
</style>
<script>
/* TEST: dondurma hak şartı (99xz) */
(function(){
  function kayitBul(ogId,siId){var si=S.siniflar.find(function(x){return x.id===siId;});return si&&(si.kayitlar||[]).find(function(x){return x.ogrenciId===ogId;});}
  /* Kayıt bazında: Çöz her zaman serbest; tek ders serbest; paket kaydında kalan ders >= 1 şart */
  window.dondurulabilirMi=function(ogId,siId){
    var k=kayitBul(ogId,siId);if(!k)return false;
    if(k.donduruldu)return true;
    if(k.tip!=='paket')return true;
    var h=hesaplaKayit(ogId,siId);
    return !!h&&(h.hak||0)>=1;
  };
  /* Öğrenci bazında düğme durumu: 'yok' | 'coz' (hepsi donuk) | 'ok' | 'kapali' (hiçbiri dondurulamaz ve donuk kayıt yok) */
  window.ogDondurDurum=function(ogId){
    var acik=[];S.siniflar.forEach(function(si){if((si.durum||'aktif')==='pasif')return;var k=(si.kayitlar||[]).find(function(x){return x.ogrenciId===ogId;});if(k)acik.push({si:si,k:k});});
    if(!acik.length)return 'yok';
    if(acik.every(function(x){return x.k.donduruldu;}))return 'coz';
    if(acik.some(function(x){return x.k.donduruldu||window.dondurulabilirMi(ogId,x.si.id);}))return 'ok';
    return 'kapali';
  };
  function uyari(){showToast(L3('Dersi yok: dondurulamaz. Ödeme alın veya pasife alın.','No lessons left: can’t freeze. Take a payment or make inactive.','Занятий нет: заморозка невозможна. Примите оплату или переведите в неактивные.'),'error');}
  /* Korumalar (tüm yollar buradan geçer) */
  var _t=window.toggleDondur;
  window.toggleDondur=async function(){
    var si=S.siniflar.find(function(s){return s.id===CUR_SINIF;});var k=si&&(si.kayitlar||[]).find(function(x){return x.id===CUR_KAYIT;});
    if(k&&!k.donduruldu&&!window.dondurulabilirMi(k.ogrenciId,CUR_SINIF)){uyari();return;}
    return _t.apply(this,arguments);
  };
  var _k=window.ogDetayDondurKayit;
  window.ogDetayDondurKayit=function(siId,kayitId){
    var si=S.siniflar.find(function(x){return x.id===siId;});var k=si&&(si.kayitlar||[]).find(function(x){return x.id===kayitId;});
    if(k&&!k.donduruldu&&!window.dondurulabilirMi(k.ogrenciId,siId)){uyari();return;}
    return _k.apply(this,arguments);
  };
  var _a=window.anaKayitDondur;
  window.anaKayitDondur=function(siId,kayitId){
    var si=S.siniflar.find(function(x){return x.id===siId;});var k=si&&(si.kayitlar||[]).find(function(x){return x.id===kayitId;});
    if(k&&!k.donduruldu&&!window.dondurulabilirMi(k.ogrenciId,siId)){uyari();return;}
    return _a.apply(this,arguments);
  };
  var _o=window.ogDetayDondur;
  window.ogDetayDondur=function(ogId){
    if(window.ogDondurDurum(ogId)==='kapali'){uyari();return;}
    return _o.apply(this,arguments);
  };
  /* Görünüm: kapalı düğmeler soluk (ekran yeniden çizilince işaretlenir; yalnızca sınıf ekler, çizimi tetiklemez) */
  function isle(b,kapali){
    if(kapali!==b.classList.contains('dondur-kapali')){b.classList.toggle('dondur-kapali',kapali);b.setAttribute('aria-disabled',kapali?'true':'false');}
  }
  var bekle=false;
  function isaretle(){
    bekle=false;
    /* hız: çizim kapsamlı ödeme dizini (99xb) açık tutulur, 1000 öğrencide de hızlı kalır */
    var _kap=(typeof _rdAc==='function'&&typeof _rdKapat==='function');
    if(_kap)_rdAc();
    try{isaretleIc();}finally{if(_kap)_rdKapat();}
  }
  function isaretleIc(){
    document.querySelectorAll('button[onclick^="ogDetayDondur(\'"]').forEach(function(b){
      var m=/ogDetayDondur\('([^']+)'\)/.exec(b.getAttribute('onclick')||'');if(!m)return;
      isle(b,window.ogDondurDurum(m[1])==='kapali');
    });
    document.querySelectorAll('button[onclick^="anaKayitDondur("]').forEach(function(b){
      var m=/anaKayitDondur\('([^']+)','([^']+)'\)/.exec(b.getAttribute('onclick')||'');if(!m)return;
      var si=S.siniflar.find(function(x){return x.id===m[1];});var k=si&&(si.kayitlar||[]).find(function(x){return x.id===m[2];});
      isle(b,!!k&&!k.donduruldu&&!window.dondurulabilirMi(k.ogrenciId,m[1]));
    });
    document.querySelectorAll('#dondur-sec-liste button[onclick*="ogDetayDondurKayit"]').forEach(function(b){
      var m=/ogDetayDondurKayit\('([^']+)','([^']+)'\)/.exec(b.getAttribute('onclick')||'');if(!m)return;
      var si=S.siniflar.find(function(x){return x.id===m[1];});var k=si&&(si.kayitlar||[]).find(function(x){return x.id===m[2];});
      isle(b,!!k&&!k.donduruldu&&!window.dondurulabilirMi(k.ogrenciId,m[1]));
    });
    var kb=document.querySelector('#m-kayit-islem-content button[onclick="toggleDondur()"]');
    if(kb){
      var s2=S.siniflar.find(function(s){return s.id===CUR_SINIF;});var k2=s2&&(s2.kayitlar||[]).find(function(x){return x.id===CUR_KAYIT;});
      isle(kb,!!k2&&!k2.donduruldu&&!window.dondurulabilirMi(k2.ogrenciId,CUR_SINIF));
    }
  }
  new MutationObserver(function(){if(!bekle){bekle=true;requestAnimationFrame(isaretle);}}).observe(document.body,{childList:true,subtree:true});
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
