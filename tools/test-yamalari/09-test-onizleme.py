"""YALNIZCA TEST (canlıya ASLA alınmaz): test'te sunucu fonksiyonu olmadığı için öğrenci/eğitmen girişi çalışmaz.
Hamburger menüye iki önizleme düğmesi ekler: öğrenci portalı (mevcut demo öğrenci seçici) ve eğitmen paneli
(ilk eğitmenin sınıf/öğrencileri test verisinden; gelir sekmesi boş olabilir). Çıkış sayfayı yeniler."""
JS = r"""
<script>
/* TEST: portal / eğitmen paneli önizleme düğmeleri */
function testEgOnizle(){
  var eg=(S.egitmenler||[]).find(function(e){return !e.pasif;})||(S.egitmenler||[])[0];
  if(!eg){showToast('Eğitmen yok');return;}
  var sin=(S.siniflar||[]).filter(function(s){return s.egitmenId===eg.id||s.egitmen2Id===eg.id;});
  var ogS={};
  var egAd={};(S.egitmenler||[]).forEach(function(e){egAd[e.id]=e.ad;});
  var siniflar=sin.map(function(s){var ks=(s.kayitlar||[]);ks.forEach(function(k){(ogS[k.ogrenciId]=ogS[k.ogrenciId]||[]).push({id:s.id,ad:s.ad,kayitli:true,dondu:!!(k.dondu||k.donduruldu)});});
    return {id:s.id,ad:s.ad,gun:s.gun,saat:s.saat,durum:s.durum||'aktif',paket:s.paket,tekders:s.tekders,egitmenId:s.egitmenId||null,egitmen2Id:s.egitmen2Id||null,
      egitmenAdlari:[s.egitmenId,s.egitmen2Id].filter(Boolean).map(function(i){return egAd[i];}).filter(Boolean),ogrenciIdler:ks.map(function(k){return k.ogrenciId;})};});
  var ogr=(S.ogrenciler||[]).filter(function(o){return ogS[o.id];}).map(function(o){return Object.assign({},o,{siniflar:ogS[o.id]});});
  egVeriYerlestir({egitmen:eg,siniflar:siniflar,ogrenciler:ogr,paketler:[],seanslar:[],ozelOgrenciler:[]});
  try{drawerKapat(true);}catch(e){}
  document.body.classList.add('portal-modu');
  document.getElementById('egitmen-screen').style.display='flex';
  egTab('ogrenciler');
}
function testPortalOnizle(){try{drawerKapat(true);}catch(e){}demoGiris();}
(function(){
  function ekle(){
    if(document.getElementById('test-onizleme'))return;
    var y=document.getElementById('drawerBtnYarisma');if(!y||!y.parentNode)return;
    var d=document.createElement('div');d.id='test-onizleme';d.className='drawer-hizli';d.style.cssText='padding:4px 12px;display:flex;gap:8px;';
    d.innerHTML='<button class="drawer-btn" style="flex:1;margin:0;" onclick="testPortalOnizle()"><span class="dh-ik">🧪</span><span class="dh-tx">Öğrenci portalı</span></button>'+
                '<button class="drawer-btn" style="flex:1;margin:0;" onclick="testEgOnizle()"><span class="dh-ik">🧪</span><span class="dh-tx">Eğitmen paneli</span></button>';
    y.parentNode.parentNode.insertBefore(d,y.parentNode.nextSibling);
  }
  window.addEventListener('load',function(){setTimeout(ekle,800);setTimeout(ekle,3000);});
})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
