"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu yama silinir):
Ders hakkı olan öğrenciyi "İade yapmadan pasife al" ile pasife alırken ortada bir uyarı penceresi açılır:
"Öğrencinin ders hakları var. Dondurma ile devam etmek isterseniz ilgili seçeneği seçiniz."
Altta: Vazgeç / Dondur / İadesiz pasife al. Dondur = öğrencinin ders hakkı olan paket kayıtlarını dondurur (pasife almaz)."""
JS = r"""
<style>
#m-pasif-uyari{z-index:10000;}
#m-pasif-uyari .pu-sheet{border:1.5px solid color-mix(in srgb,var(--amber) 70%,transparent);}
#m-pasif-uyari .pu-hero{display:flex;align-items:center;gap:12px;margin-bottom:12px;}
#m-pasif-uyari .pu-ikon{flex:0 0 auto;width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:26px;background:color-mix(in srgb,var(--amber) 20%,transparent);border:1.5px solid color-mix(in srgb,var(--amber) 55%,transparent);}
#m-pasif-uyari .pu-baslik{font-family:Fraunces,serif;font-size:19px;font-weight:600;line-height:1.2;color:var(--amber);}
#m-pasif-uyari .pu-metin{font-size:14px;color:var(--text2);line-height:1.55;margin-bottom:14px;}
#m-pasif-uyari .pu-hak{font-size:12.5px;color:var(--text3);margin:-6px 0 14px;line-height:1.5;}
#m-pasif-uyari .pu-btnler{display:flex;flex-direction:column;gap:var(--bosluk,4px);}
#m-pasif-uyari .pu-btnler .btn{width:100%;padding:13px;white-space:nowrap;}
</style>
<div class="overlay" id="m-pasif-uyari"><div class="confirm-sheet pu-sheet">
  <div class="sheet-handle"></div>
  <div class="pu-hero"><div class="pu-ikon">🥶</div><div class="pu-baslik" id="pu-baslik"></div></div>
  <div class="pu-metin" id="pu-metin"></div>
  <div class="pu-hak" id="pu-hak"></div>
  <div class="pu-btnler">
    <button class="btn btn-ghost" id="pu-vazgec" onclick="closeModal('m-pasif-uyari')"></button>
    <button class="btn btn-cyan" id="pu-dondur" onclick="pasifUyariDondur()"></button>
    <button class="btn btn-amber" id="pu-pasif" onclick="pasifUyariIadesizPasif()"></button>
  </div>
</div></div>
<script>
/* TEST: iadesiz pasife alırken ders hakkı uyarısı */
var _pasifTamamOrij=ogrenciPasifeAlTamam;
ogrenciPasifeAlTamam=function(iadeKaydet){
  if(iadeKaydet){return _pasifTamamOrij(true);}
  var c=_PASIF_CTX;if(!c){return _pasifTamamOrij(false);}
  var hak=(c.plan&&c.plan.siniflar||[]).map(function(x){return x.si.ad+': '+x.toplamHak+' '+L3('ders','lessons','ур.');}).join(' · ');
  document.getElementById('pu-baslik').textContent=L3('Öğrencinin ders hakkı var','The student has lessons left','У ученика есть оплаченные уроки');
  document.getElementById('pu-metin').textContent=L3('Öğrencinin ders hakları var. Dondurma ile devam etmek isterseniz ilgili seçeneği seçiniz.','The student has lesson credits left. If you want to continue with freezing, choose the relevant option.','У ученика остались уроки. Если хотите продолжить с заморозкой, выберите соответствующий вариант.');
  document.getElementById('pu-hak').textContent=hak;
  document.getElementById('pu-vazgec').textContent=L3('Vazgeç','Cancel','Отмена');
  document.getElementById('pu-dondur').textContent='🥶 '+L3('Dondur','Freeze','Заморозить');
  document.getElementById('pu-pasif').textContent='⏸ '+L3('İadesiz pasife al','Deactivate without refund','В пассив без возврата');
  openModal('m-pasif-uyari');
};
function pasifUyariIadesizPasif(){closeModal('m-pasif-uyari');_pasifTamamOrij(false);}
async function pasifUyariDondur(){
  var c=_PASIF_CTX;closeModal('m-pasif-uyari');if(!c)return;
  closeModal('m-pasif-iade');_PASIF_CTX=null;
  var ogId=c.id,sayi=0;
  setSyncing(true);
  try{
    for(var i=0;i<S.siniflar.length;i++){
      var si=S.siniflar[i];if((si.durum||'aktif')==='pasif')continue;
      var k=(si.kayitlar||[]).find(function(x){return x.ogrenciId===ogId;});
      if(!k||k.tip!=='paket'||k.donduruldu)continue;
      var h=hesaplaKayit(ogId,si.id);if(!h||!(h.hak>0))continue;
      var kayitlar=si.kayitlar.map(function(x){return x.id!==k.id?x:Object.assign({},x,{donduruldu:true});});
      await db.collection('siniflar').doc(si.id).update({kayitlar:kayitlar});
      await kayitGecmisineEkle(si.id,ogId,'dondur');
      si.kayitlar=kayitlar;sayi++;
    }
    _poll('siniflar');_poll('odemeler');try{renderAll();}catch(e){}
    showToast(sayi?L3('Dondurma uygulandı ✓','Freeze applied ✓','Заморозка применена ✓'):L3('Dondurulacak kayıt bulunamadı','No record to freeze','Нет записей для заморозки'),sayi?'success':'error');
    try{kayitIslemAcikysaYenile();}catch(e){}
  }catch(e){showToast('İşlem tamamlanamadı: '+e.message,'error');}
  setSyncing(false);
}
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
