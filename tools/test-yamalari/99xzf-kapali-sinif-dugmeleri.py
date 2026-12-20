"""Kapalı sınıf detayında düğme düzeni (Fatih 20 Aralık 22:33; YALNIZCA TEST; yalnızca arayüz, hesap/hak DEĞİŞMEZ; teknik adı: state-dependent
layout / disabled state / action promotion). Sınıf kapalıysa (durum==='pasif'): 'Öğrenci Ekle' yerine yeşil 'Sınıfı Yeniden Aç' (yanında Düzenle),
'QR Yoklama' pasif (soluk, basılamaz), 'Yoklama Geçmişi' aynen, 'Diğer' yerine doğrudan 'Geçmiş'; Diğer paneli (Ders İptal/Telafi/Geçmiş) hiç çıkmaz.
Aktif sınıf DEĞİŞMEZ. Yeni metin yok (mevcut t('sinifi_ac'), t('gecmis'))."""

JS = r"""
<script id="kapali-sinif-dugmeleri">
/* Kapalı sınıf düğme düzeni (99xzf) */
(function(){
  var o=window.renderSinifDetay;
  window.renderSinifDetay=function(siId){
    var r=o.apply(this,arguments);
    try{
      var si=S.siniflar.find(function(x){return x.id===siId;});
      var el=document.getElementById('sinif-detay-content');
      if(!si||si.durum!=='pasif'||!el)return r;
      var ekle=el.querySelector('button[onclick^="openSinifOgrenci"]');
      if(ekle){ekle.className='btn btn-green btn-sm';ekle.setAttribute('onclick',"sinifDurumToggle('"+si.id+"')");ekle.innerHTML='✓ '+t('sinifi_ac');}
      var qr=el.querySelector('button[onclick^="qrGoster"]');
      if(qr){qr.disabled=true;qr.style.opacity='.4';qr.style.pointerEvents='none';}
      var dg=document.getElementById('sd-diger-btn');
      if(dg){dg.removeAttribute('aria-expanded');dg.removeAttribute('id');dg.setAttribute('onclick',"openSinifGecmisi('"+si.id+"')");dg.innerHTML='📜 '+t('gecmis');}
      var pn=document.getElementById('sd-diger');if(pn)pn.remove();
    }catch(e){}
    return r;
  };
})();
</script>
"""

def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
