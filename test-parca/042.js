
/* TEST: iadesiz pasife alırken ders hakkı uyarısı */
var _pasifTamamOrij=ogrenciPasifeAlTamam;
ogrenciPasifeAlTamam=function(iadeKaydet){
  if(iadeKaydet){return _pasifTamamOrij(true);}
  var c=_PASIF_CTX;if(!c){return _pasifTamamOrij(false);}
  var hak=pasifHakListe(c.id).map(function(x){return x.ad+': '+pasifHakSayi(x.v)+' '+L3('ders','lessons','ур.');}).join(' · ');
  document.getElementById('pu-baslik').textContent=L3('Öğrencinin ders hakkı var','The student has lessons left','У ученика есть оплаченные уроки');
  document.getElementById('pu-metin').textContent=L3('İade yapılmayacak ve ders hakları sıfırlanacaktır. Dersleri saklansın istiyorsanız dondurun.','No refund will be made and the lessons will be reset to 0. Freeze to keep them.','Возврата не будет, уроки обнулятся. Чтобы сохранить их, заморозьте.');
  var _he=Math.round((c.plan&&c.plan.toplam)||0);
  document.getElementById('pu-hak').textContent=hak+(_he?'.\n'+L3('Kalan '+_he.toLocaleString(LC())+' ₺ bugünün dönemine, eğitmen hak edişine yazılır.','The remaining '+_he.toLocaleString(LC())+' ₺ is credited to the instructor for today’s period.','Остаток '+_he.toLocaleString(LC())+' ₺ засчитывается педагогу в текущем периоде.'):'');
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
