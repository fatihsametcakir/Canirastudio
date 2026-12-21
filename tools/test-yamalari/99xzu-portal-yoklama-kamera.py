"""Öğrenci portalında kendi yoklamasını QR okutarak alma (Fatih 21 Aralık 14:54:
'Öğrenci kendi portalına girsin, orada bir kamera açma butonu koyalım. Login olmuş haliyle sınıf QR'ını okutursa
öğrencinin kim olduğunu bilerek yoklamaya katılımını sağlarız').
Teknik adı: authenticated self check-in / QR attendance. Sunucu eylemi `o_yoklama` (functions/index.js) zaten depoda;
bu yama yalnızca arayüzdür.
- Portal → Katılım sekmesinin tepesinde 'Yoklamaya Katıl' kartı + 'QR Kodu Okut' düğmesi (kayıtlı sınıfı olan öğrencide).
- Kamera penceresi `m-portal-qr`: sınıf QR'ındaki ?yoklama=<sinifId> okunur, sunucuya yalnızca sinifId gider;
  öğrenciyi oturum belirler, tarihi sunucu belirler.
- Yönetici → Yoklama Günlüğü: 'Öğrenci' süzgeci ve etiketi; Yoklama Al penceresindeki 'kaydeden' etiketi doğru yazar.
Hesap/hak DEĞİŞMEZ."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)

MODAL = r"""<!-- Portal: öğrencinin kendi yoklaması (QR okut) -->
<div class="overlay" id="m-portal-qr"><div class="sheet">
  <div class="sheet-handle"></div><button class="sheet-close" onclick="portalYoklamaKapat()">✕</button>
  <div class="sheet-title tek-satir-sigdir" id="pq-baslik"></div>
  <div id="pq-aciklama" style="font-size:13px;color:var(--text2);margin-bottom:12px;line-height:1.45;"></div>
  <video id="pq-video" class="qr-scan-video" playsinline autoplay muted></video>
  <canvas id="pq-canvas" style="display:none;"></canvas>
  <div id="pq-sonuc" style="margin-top:12px;font-size:13px;color:var(--text3);text-align:center;min-height:36px;line-height:1.4;"></div>
</div></div>

"""

JS = r"""
<script id="portal-yoklama-kamera">
/* Öğrencinin kendi yoklaması: portal oturumu kimliği belirler; kamera sınıf QR'ını okur, sunucu bugünü/saati/kaydı denetler */
var PQ={akim:null,tim:null,mesgul:false,yaz:''};
var PQ_SRV={
  'Bugün bu sınıfın dersi yok.':['Bugün bu sınıfın dersi yok.','This class has no lesson today.','Сегодня у этой группы нет занятия.'],
  'Bu sınıfa kayıtlı görünmüyorsunuz.':['Bu sınıfa kayıtlı görünmüyorsunuz.','You do not appear to be enrolled in this class.','Вы не числитесь в этой группе.'],
  'Yoklama, ders saatinden 1 saat önce açılır ve 2 saat sonra kapanır.':['Yoklama, ders saatinden 1 saat önce açılır ve 2 saat sonra kapanır.','Check-in opens 1 hour before the class and closes 2 hours after it starts.','Отметка открывается за 1 час до занятия и закрывается через 2 часа после его начала.'],
  'Sınıf bulunamadı.':['Sınıf bulunamadı.','Class not found.','Группа не найдена.'],
  'Sınıf aktif değil.':['Sınıf aktif değil.','This class is not active.','Группа не активна.']
};
function pqMsg(m){var x=PQ_SRV[m];if(x)return L3(x[0],x[1],x[2]);return srvMsg(m);}
function pqSonuc(msg,tur){ // değer aynıysa DOM'a yazmaz (pırpır yasağı)
  var e=document.getElementById('pq-sonuc');if(!e)return;
  var anahtar=tur+'|'+msg;if(PQ.yaz===anahtar)return;PQ.yaz=anahtar;
  e.textContent=msg;e.style.color=tur==='hata'?'var(--accent)':tur==='ok'?'var(--green)':'var(--text3)';
}
function pqDurdur(){
  if(PQ.tim){clearInterval(PQ.tim);PQ.tim=null;}
  if(PQ.akim){try{PQ.akim.getTracks().forEach(function(x){x.stop();});}catch(e){}PQ.akim=null;}
  var v=document.getElementById('pq-video');if(v){try{v.srcObject=null;}catch(e){}}
  PQ.mesgul=false;
}
function portalYoklamaKapat(){pqDurdur();closeModal('m-portal-qr');}
async function portalYoklamaAc(){
  pqDurdur();PQ.yaz='';
  document.getElementById('pq-baslik').textContent=L3('Yoklamaya Katıl','Join Attendance','Отметиться на занятии');
  document.getElementById('pq-aciklama').textContent=L3('Sınıftaki QR kodu kameraya göster. Yoklaman senin adına otomatik alınır.','Show the class QR code to the camera. Your attendance is recorded under your name automatically.','Покажите QR-код группы камере. Ваша посещаемость будет отмечена автоматически.');
  openModal('m-portal-qr');
  pqSonuc(t('kamera_baslatiliyor'),'');
  try{
    PQ.akim=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}}});
    var v=document.getElementById('pq-video');v.srcObject=PQ.akim;var oyn=v.play();if(oyn&&oyn.catch)oyn.catch(function(){});
    pqSonuc(t('qr_kamera_tutun'),'');
    PQ.tim=setInterval(portalQrTara,250);
  }catch(e){pqSonuc(t('kamera_erisim_yok')+(e&&e.message?': '+e.message:''),'hata');}
}
async function portalYoklamaGonder(sinifId){
  if(PORTAL_TOKEN)return await portalApi('o_yoklama',{sinifId:sinifId});
  if(typeof PORTAL_YOKLAMA_YEREL==='function')return await PORTAL_YOKLAMA_YEREL(sinifId,PORTAL_OG_ID);
  throw new Error(L3('Önizleme modunda yoklama kaydedilmez.','Attendance is not saved in preview mode.','В режиме просмотра посещаемость не сохраняется.'));
}
function portalQrTara(){
  if(PQ.mesgul)return;
  var v=document.getElementById('pq-video'),c=document.getElementById('pq-canvas');
  if(!v||!c||!v.videoWidth||typeof jsQR!=='function')return;
  c.width=v.videoWidth;c.height=v.videoHeight;
  var ctx=c.getContext('2d');ctx.drawImage(v,0,0,c.width,c.height);
  var im=ctx.getImageData(0,0,c.width,c.height);
  var kod=jsQR(im.data,im.width,im.height);
  if(!kod||!kod.data)return;
  var sinifId='';
  try{sinifId=new URL(kod.data).searchParams.get('yoklama')||'';}catch(e){}
  if(!sinifId){pqSonuc(t('qr_kod_gecersiz'),'hata');return;}
  PQ.mesgul=true;
  pqSonuc(t('kontrol_ediliyor'),'');
  portalYoklamaGonder(sinifId).then(function(r){
    portalYoklamaKapat();
    showToast(r&&r.zatenVar?L3('Yoklaman zaten alınmış','Your attendance is already recorded','Посещаемость уже отмечена'):L3('✓ Yoklaman alındı','✓ Attendance recorded','✓ Посещаемость отмечена'));
    if(PORTAL_TOKEN){portalVeriYukle().then(function(){renderPortalIcerik();}).catch(function(){});}
    else renderPortalIcerik();
  }).catch(function(e){
    pqSonuc(pqMsg(e&&e.message),'hata');
    setTimeout(function(){PQ.mesgul=false;},3000); // aynı hatayı saniyede 4 kez göndermesin
  });
}
(function(){ // pencere başka yoldan kapanırsa (dışına dokunma, geri tuşu) kamera da kapanır
  function izle(){var m=document.getElementById('m-portal-qr');if(!m)return;
    new MutationObserver(function(){if(!m.classList.contains('open')&&(PQ.akim||PQ.tim))pqDurdur();}).observe(m,{attributes:true,attributeFilter:['class']});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',izle);else izle();
})();
(function(){ // Katılım sekmesinin tepesine kart: tek innerHTML yazımı (aynı içerikse yeniden çizilmez)
  var _o=renderPortalYoklama;
  renderPortalYoklama=function(el,og){
    var tmp=document.createElement('div');_o(tmp,og);
    var kayitli=S.siniflar.some(function(s){return (s.kayitlar||[]).some(function(k){return k.ogrenciId===og.id;});});
    var kart=!kayitli?'':'<div class="portal-card" style="margin-bottom:var(--bosluk,4px);">'
      +'<div style="font-family:Fraunces,serif;font-size:16px;font-weight:600;margin-bottom:4px;">'+L3('Yoklamaya Katıl','Join Attendance','Отметиться на занятии')+'</div>'
      +'<div style="font-size:12.5px;color:var(--text2);line-height:1.45;margin-bottom:12px;">'+L3('Ders başladığında sınıftaki QR kodu kameranla okut; yoklaman otomatik alınır.','When class starts, scan the QR code in the room with your camera; your attendance is recorded automatically.','Когда занятие начнётся, отсканируйте QR-код в зале камерой: посещаемость отметится автоматически.')+'</div>'
      +'<button class="btn" style="width:100%;padding:13px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalYoklamaAc()">📷 '+L3('QR Kodu Okut','Scan QR Code','Сканировать QR-код')+'</button></div>';
    el.innerHTML=kart+tmp.innerHTML;
  };
})();
</script>
"""

def uygula(s):
    # 1) kamera penceresi
    s = _de(s, "<!-- Devamsız Öğrenciler -->", MODAL + "<!-- Devamsız Öğrenciler -->")
    # 2) yönetici Yoklama Günlüğü: 'Öğrenci' süzgeci
    s = _de(s, """<button class="tab-btn" id="ylog-f-asistan" onclick="yoklamaLogFiltre('asistan')" data-i18n="as_tab">Asistan</button>""",
               """<button class="tab-btn" id="ylog-f-asistan" onclick="yoklamaLogFiltre('asistan')" data-i18n="as_tab">Asistan</button>
        <button class="tab-btn" id="ylog-f-ogrenci" onclick="yoklamaLogFiltre('ogrenci')">Öğrenci</button>""")
    assert s.count("['hepsi','egitmen','yonetici','asistan']") == 2
    s = s.replace("['hepsi','egitmen','yonetici','asistan']", "['hepsi','egitmen','yonetici','asistan','ogrenci']")
    s = _de(s, "const eg=l.kaydeden==='egitmen',asi=l.kaydeden==='asistan';",
               "const eg=l.kaydeden==='egitmen',asi=l.kaydeden==='asistan',ogr=l.kaydeden==='ogrenci';")
    s = _de(s, "const renk=eg?'var(--cyan,#22d3ee)':asi?'var(--green,#34d399)':'var(--purple)';",
               "const renk=eg?'var(--cyan,#22d3ee)':asi?'var(--green,#34d399)':ogr?'var(--amber)':'var(--purple)';")
    s = _de(s, """<span class="badge ${eg?'badge-cyan':asi?'badge-green':'badge-purple'}">${eg?'Eğitmen':asi?t('as_tab'):'Yönetici'}</span>""",
               """<span class="badge ${eg?'badge-cyan':asi?'badge-green':ogr?'badge-amber':'badge-purple'}">${eg?'Eğitmen':asi?t('as_tab'):ogr?L3('Öğrenci','Student','Ученик'):'Yönetici'}</span>""")
    # 3) Yoklama Al penceresindeki 'kaydeden' etiketi
    s = _de(s, "${ky.kaydeden==='egitmen'?'Eğitmen':'Yönetici'}",
               "${ky.kaydeden==='egitmen'?'Eğitmen':ky.kaydeden==='asistan'?t('as_tab'):ky.kaydeden==='ogrenci'?L3('Öğrenci','Student','Ученик'):'Yönetici'}")
    # 4) portal arayüzü (betik en sonda; renderPortalYoklama çağrı anında çözülür)
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
