"""Öğrenci portalı ana sayfası (Bilgilerim): en altta öğrencinin kendi QR kodu, altında 'QR Kodu Okut' kamera kartı (Katılım'dan taşındı).
(Fatih 22 Aralık 01:41). Ayrıca yönetici 'QR Tara' ile öğrenci QR'ı okutunca yoklama yalnızca BUGÜN dersi olan sınıfa yazılır
(eskiden kayıtlı olduğu tüm sınıflara yazıyordu). Teknik adı: personal QR code / attendance check-in."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "(function(){ // Katılım sekmesinin tepesine kart: tek innerHTML yazımı (aynı içerikse yeniden çizilmez)\n  var _o=renderPortalYoklama;\n  renderPortalYoklama=function(el,og){",
    r"""var OG_QR_KAYIT={}; // öğrenci başına bir kez üretilir (yeniden çizimde aynı görüntü: kıpırdama yok)
function ogrenciQrGorsel(ogId){ // yönetici 'QR Tara' ekranının okuduğu bağlantı: ?ogQR=<öğrenci>
  if(OG_QR_KAYIT[ogId])return OG_QR_KAYIT[ogId];
  try{
    var d=document.createElement('div');
    new QRCode(d,{text:location.href.split(/[?#]/)[0]+'?ogQR='+encodeURIComponent(ogId),width:600,height:600,colorDark:'#000000',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});
    var c=d.querySelector('canvas');return c?(OG_QR_KAYIT[ogId]=c.toDataURL('image/png')):'';
  }catch(e){return '';}
}
(function(){ // Ana sayfanın (Bilgilerim) en altı: öğrencinin QR'ı, altında kamera kartı; tek innerHTML yazımı (aynı içerikse yeniden çizilmez)
  var _o=renderPortalBilgiler;
  renderPortalBilgiler=function(el,og){""")
    s = _de(s, "    var kart=!kayitli?'':'<div class=\"portal-card\" style=\"margin-bottom:var(--bosluk,4px);\">'",
    r"""    var src=ogrenciQrGorsel(og.id);
    var qr='<div class="portal-card" style="margin:var(--bosluk,4px) 0;text-align:center;">'
      +'<div style="font-family:Fraunces,serif;font-size:16px;font-weight:600;margin-bottom:4px;">'+L3('QR Kodun','Your QR Code','Твой QR-код')+'</div>'
      +'<div style="font-size:12.5px;color:var(--text2);line-height:1.45;margin-bottom:12px;">'+L3('Derse geldiğinde bu kodu görevliye göster; okutunca yoklaman alınır.','Show this code to the staff when you arrive; your attendance is recorded once it is scanned.','Покажи этот код сотруднику, когда придёшь: после сканирования посещение отметится.')+'</div>'
      +(src?'<img class="og-qr-img" alt="QR" src="'+src+'" style="display:block;width:200px;height:200px;box-sizing:content-box;margin:0 auto;padding:14px;background:#fff;border-radius:12px;">':'<div style="font-size:12.5px;color:var(--accent);">'+t('qr_olusturulamadi')+'</div>')+'</div>';
    var kart=!kayitli?'':'<div class="portal-card" style="margin-bottom:var(--bosluk,4px);">'""")
    s = _de(s, "    el.innerHTML=kart+tmp.innerHTML;\n", "    el.innerHTML=tmp.innerHTML+qr+kart;\n")
    # yönetici: öğrenci QR'ı yalnızca bugün dersi olan sınıfa yoklama yazar
    s = _de(s, """  // Öğrencinin kayıtlı olduğu aktif sınıflar
  const siniflar=S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===ogrenciId));
  if(!siniflar.length){
    alert(og.ad+' henüz bir sınıfa kayıtlı değil.');
    return;
  }

  const tarih=bugunTarih();
""", """  const kayitliSiniflar=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(k=>k.ogrenciId===ogrenciId));
  if(!kayitliSiniflar.length){
    alert(og.ad+' henüz bir sınıfa kayıtlı değil.');
    return;
  }

  const tarih=bugunTarih();
  if((og.durum||'aktif')==='pasif'){showToast(og.ad+': '+L3('öğrenci pasif, yoklama alınmadı','inactive student, attendance not recorded','ученик неактивен, посещение не отмечено'),'error');return;}
  // Yalnızca BUGÜN dersi olan sınıflar (tatil/iptal değil, kayıt dondurulmamış; telafi günü dahil)
  const _tatil=(S.tatiller||[]).some(x=>x.tarih===tarih),_gun=new Date(tarih+'T00:00:00').getDay();
  const siniflar=kayitliSiniflar.filter(si=>!(si.kayitlar||[]).some(k=>k.ogrenciId===ogrenciId&&k.donduruldu)&&sinifAcikMi(si,tarih)&&
    ((si.telafiler||[]).some(x=>x.tarih===tarih)||(!_tatil&&!(si.iptalTarihleri||[]).includes(tarih)&&sinifGunTarihte(si,tarih)===_gun)));
  if(!siniflar.length){
    showToast(og.ad+': '+L3('bugün dersi yok, yoklama alınmadı','no lesson today, attendance not recorded','сегодня нет занятия, посещение не отмечено'),'error');
    return;
  }
""")
    return s
