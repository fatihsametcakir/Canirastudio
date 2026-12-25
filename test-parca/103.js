
/* TEST: dondurma hak şartı (99xz) */
(function(){
  function kayitBul(ogId,siId){var si=S.siniflar.find(function(x){return x.id===siId;});return si&&(si.kayitlar||[]).find(function(x){return x.ogrenciId===ogId;});}
  /* Kayıt bazında: Çöz her zaman serbest; tek ders serbest; paket kaydında kalan ders >= 1 şart */
  window.dondurulabilirMi=function(ogId,siId){
    var k=kayitBul(ogId,siId);if(!k)return false;
    if(k.donduruldu)return true;
    if(donmaHakBittiMi(ogId,siId))return false;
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
  function uyari(ogId,siId){
    var l=siId?[siId]:S.siniflar.filter(function(si){return (si.durum||'aktif')!=='pasif'&&kayitBul(ogId,si.id);}).map(function(si){return si.id;});
    var b=l.find(function(i){var k=kayitBul(ogId,i),h=k&&k.tip==='paket'?hesaplaKayit(ogId,i):null;return k&&donmaHakBittiMi(ogId,i)&&(k.tip!=='paket'||(h&&(h.hak||0)>=1));});
    if(b){showToast(donmaHakBittiMetni(ogId,b),'error');return;}
    showToast(L3('Dersi yok: dondurulamaz. Ödeme alın veya pasife alın.','No lessons left: can’t freeze. Take a payment or make inactive.','Занятий нет: заморозка невозможна. Примите оплату или переведите в неактивные.'),'error');}
  /* Korumalar (tüm yollar buradan geçer) */
  var _t=window.toggleDondur;
  window.toggleDondur=async function(){
    var si=S.siniflar.find(function(s){return s.id===CUR_SINIF;});var k=si&&(si.kayitlar||[]).find(function(x){return x.id===CUR_KAYIT;});
    if(k&&!k.donduruldu&&!window.dondurulabilirMi(k.ogrenciId,CUR_SINIF)){uyari(k.ogrenciId,CUR_SINIF);return;}
    return _t.apply(this,arguments);
  };
  var _k=window.ogDetayDondurKayit;
  window.ogDetayDondurKayit=function(siId,kayitId){
    var si=S.siniflar.find(function(x){return x.id===siId;});var k=si&&(si.kayitlar||[]).find(function(x){return x.id===kayitId;});
    if(k&&!k.donduruldu&&!window.dondurulabilirMi(k.ogrenciId,siId)){uyari(k.ogrenciId,siId);return;}
    return _k.apply(this,arguments);
  };
  var _a=window.anaKayitDondur;
  window.anaKayitDondur=function(siId,kayitId){
    var si=S.siniflar.find(function(x){return x.id===siId;});var k=si&&(si.kayitlar||[]).find(function(x){return x.id===kayitId;});
    if(k&&!k.donduruldu&&!window.dondurulabilirMi(k.ogrenciId,siId)){uyari(k.ogrenciId,siId);return;}
    return _a.apply(this,arguments);
  };
  var _o=window.ogDetayDondur;
  window.ogDetayDondur=function(ogId){
    if(window.ogDondurDurum(ogId)==='kapali'){uyari(ogId);return;}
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
