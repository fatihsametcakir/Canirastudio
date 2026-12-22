"""Öğrenci portalı ana sayfası (Bilgilerim): Kayıtlı Sınıflar'ın hemen altında tek 'Yoklamaya Katıl' kartı: 'QR Kodu Okut' kamera düğmesi
(Katılım'dan taşındı), altında öğrencinin kendi QR kodu (Fatih 22 Aralık 01:41, tek kart 09:26; card consolidation). Ayrıca yönetici 'QR Tara' ile öğrenci QR'ı okutunca yoklama yalnızca BUGÜN dersi olan sınıfa yazılır
(eskiden kayıtlı olduğu tüm sınıflara yazıyordu). Teknik adı: personal QR code / attendance check-in.
O gün birden fazla dersi olan öğrencide okutunca 'Hangi ders?' penceresi (Fatih 22 Aralık 01:54): seçilen derslere yazılır.
Teknik adı: disambiguation step / multi-select."""

SECIM_HTML = r"""<!-- Öğrenci QR'ı: o gün birden fazla dersi varsa hangi ders? -->
<style>
#m-ders-sec .sheet-title{white-space:nowrap;padding-right:44px;padding-bottom:10px!important;margin-bottom:10px!important;border-bottom:1.5px solid #d9ac52a6}
:root[data-acik="1"] #m-ders-sec .sheet-title{border-bottom-color:#9a6f1ca0}
#ders-sec-liste{display:flex;flex-direction:column;gap:var(--bosluk,4px);margin:10px 0 var(--bosluk,4px)}
.dsc-satir{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 12px;border:1px solid var(--border2);border-radius:12px;background:var(--surface2);color:var(--text);font-family:inherit;text-align:left;cursor:pointer}
.dsc-satir.sec{border-color:var(--green);background:var(--greenbg)}
.dsc-satir:disabled{opacity:.6;cursor:default}
.dsc-saat{flex-shrink:0;min-width:48px;text-align:center;font-size:12.5px;font-weight:600;padding:3px 8px;border:1px solid var(--border2);border-radius:99px;font-variant-numeric:tabular-nums}
.dsc-ad{flex:1;min-width:0;font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsc-kutu{flex-shrink:0;width:22px;height:22px;border:1.5px solid var(--text3);border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:transparent}
.dsc-satir.sec .dsc-kutu{border-color:var(--green);background:var(--green);color:var(--bg)}
.dsc-alindi{flex-shrink:0;font-size:12px;font-weight:600;color:var(--green);white-space:nowrap}
#ders-sec-kaydet:disabled{opacity:.45}
</style>
<div class="overlay" id="m-ders-sec"><div class="sheet">
  <div class="sheet-handle"></div><button class="sheet-close" onclick="closeModal('m-ders-sec')">✕</button>
  <div class="sheet-title" id="ders-sec-baslik"></div>
  <div id="ders-sec-aciklama" style="font-size:13px;color:var(--text2);line-height:1.45;"></div>
  <div id="ders-sec-liste"></div>
  <button class="btn btn-green" id="ders-sec-kaydet" style="width:100%;padding:13px;" onclick="dersSecKaydet()"></button>
</div></div>

"""

SECIM_JS = r"""  const alindi=si=>S.yoklamalar.some(y=>y.sinifId===si.id&&y.ogrenciId===ogrenciId&&y.tarih===tarih);
  if(siniflar.every(alindi)){
    showToast('✓ '+og.ad+': '+L3('yoklaması zaten alınmış','attendance already recorded','посещение уже отмечено'));
    return;
  }
  // Bugün tek dersi varsa doğrudan kaydet; birden fazlaysa görevli seçer
  if(siniflar.length===1){await ogrenciQRYaz(og,siniflar,tarih);return;}
  dersSecAc(og,siniflar.map(si=>({si,saat:bugunkuDersSaati(si,tarih),alindi:alindi(si)})),tarih);
}

// Ayrı güne konan telafide telafinin saati, diğerinde sınıfın saati
function bugunkuDersSaati(si,tarih){
  const x=(si.telafiler||[]).find(x=>x.tarih===tarih&&x.tur!=='blok');
  return String((x&&x.saat)||si.saat||'');
}

let DERS_SEC=null;
function dersSecAc(og,dersler,tarih){
  const dk=s=>{const m=/^(\d{1,2})[:.](\d{2})/.exec(s);return m?+m[1]*60+ +m[2]:null;};
  const n=simdikiZaman(),simdi=n.getHours()*60+n.getMinutes();
  dersler.sort((a,b)=>(dk(a.saat)??9999)-(dk(b.saat)??9999));
  // Saati en yakın ders hazır seçili (eşitse sonraki); onun yoklaması alınmışsa hiçbiri seçili gelmez
  let yakin=null,fark=Infinity;
  dersler.forEach(d=>{const m=dk(d.saat);if(m===null)return;const f=Math.abs(m-simdi);if(f<=fark){fark=f;yakin=d;}});
  const ilk=yakin&&!yakin.alindi?yakin.si.id:null;
  DERS_SEC={og,tarih,dersler,sec:new Set(ilk?[ilk]:[]),mesgul:false};
  const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  document.getElementById('ders-sec-baslik').textContent=L3('Hangi Ders?','Which Class?','Какое занятие?');
  document.getElementById('ders-sec-aciklama').innerHTML='<strong style="color:var(--text);">'+esc(og.ad+' '+(og.soyad||''))+'</strong> · '+L3('bugün birden fazla dersi var. Katıldığı dersi seçin.','has more than one class today. Select the class attended.','сегодня несколько занятий. Выберите посещённое.');
  document.getElementById('ders-sec-liste').innerHTML=dersler.map((d,i)=>'<button type="button" class="dsc-satir" data-i="'+i+'" '+(d.alindi?'disabled':'onclick="dersSecDegis('+i+')"')+'>'
    +'<span class="dsc-saat">'+esc(d.saat||'–')+'</span><span class="dsc-ad">'+esc(d.si.ad)+'</span>'
    +(d.alindi?'<span class="dsc-alindi">✓ '+L3('Alındı','Recorded','Отмечено')+'</span>':'<span class="dsc-kutu">✓</span>')+'</button>').join('');
  dersSecGoster();
  openModal('m-ders-sec');
}
function dersSecDegis(i){
  if(!DERS_SEC||DERS_SEC.mesgul)return;
  const id=DERS_SEC.dersler[i].si.id;
  if(!DERS_SEC.sec.delete(id))DERS_SEC.sec.add(id);
  dersSecGoster();
}
function dersSecGoster(){
  const D=DERS_SEC;
  document.querySelectorAll('#ders-sec-liste .dsc-satir').forEach((b,i)=>{const s=D.sec.has(D.dersler[i].si.id);b.classList.toggle('sec',s);b.setAttribute('aria-pressed',s?'true':'false');});
  const k=document.getElementById('ders-sec-kaydet');
  k.disabled=!D.sec.size;
  k.textContent=L3('Yoklamayı Kaydet','Save Attendance','Сохранить посещение')+(D.sec.size>1?' ('+D.sec.size+')':'');
}
async function dersSecKaydet(){
  const D=DERS_SEC;
  if(!D||D.mesgul||!D.sec.size)return;
  D.mesgul=true;
  const ok=await ogrenciQRYaz(D.og,D.dersler.filter(d=>D.sec.has(d.si.id)).map(d=>d.si),D.tarih);
  D.mesgul=false;
  if(ok)closeModal('m-ders-sec');
}
async function ogrenciQRYaz(og,siniflar,tarih){
  // Pencere açıkken başka yoldan alınmış olabilir: yazmadan önce tekrar bak
  const yaz=siniflar.filter(si=>!S.yoklamalar.some(y=>y.sinifId===si.id&&y.ogrenciId===og.id&&y.tarih===tarih));
  let ok=true;
  setSyncing(true);
  try{
    await Promise.all(yaz.map(async si=>{
      const y={sinifId:si.id,ogrenciId:og.id,tarih,olusturma:Date.now()};
      const r=await db.collection('yoklamalar').add(y);
      S.yoklamalar.push(Object.assign({id:r&&r.id},y)); // art arda okutmada ikinci kez yazılmasın
    }));
    try{_poll('yoklamalar');}catch(e){}
    showToast('✓ '+og.ad+' — '+siniflar.map(s=>s.ad).join(', '));
  }catch(e){
    ok=false;
    showToast(L3('Yoklama kaydedilemedi','Attendance could not be saved','Не удалось сохранить посещение')+': '+e.message,'error');
  }
  setSyncing(false);
  return ok;
}

"""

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
(function(){ // Bilgilerim: Kayıtlı Sınıflar'ın altında tek kart, kamera düğmesi + öğrencinin QR'ı; tek innerHTML yazımı (aynı içerikse yeniden çizilmez)
  var _o=renderPortalBilgiler;
  renderPortalBilgiler=function(el,og){""")
    a = s.index("    var kart=!kayitli?'':'<div class=\"portal-card\"")
    son = "    el.innerHTML=kart+tmp.innerHTML;\n"
    b = s.index(son, a) + len(son)
    assert b - a < 1500
    s = s[:a] + r"""    var src=ogrenciQrGorsel(og.id);
    var kart='<div class="portal-card" id="portal-yoklama-kart" style="margin-bottom:var(--bosluk,4px);">'
      +'<div style="font-family:Fraunces,serif;font-size:16px;font-weight:600;margin-bottom:4px;">'+L3('Yoklamaya Katıl','Join Attendance','Отметиться на занятии')+'</div>'
      +'<div style="font-size:12.5px;color:var(--text2);line-height:1.45;margin-bottom:12px;">'+(kayitli
        ?L3('Derse geldiğinde kameranı açıp sınıftaki QR kodu okutabilir ya da aşağıdaki kendi kodunu görevliye gösterebilirsin.','When you arrive, you can scan the QR code in the room with your camera or show your own code below to the staff.','Придя на занятие, отсканируйте камерой QR-код в зале или покажите сотруднику свой код ниже.')
        :L3('Derse geldiğinde aşağıdaki kodunu görevliye gösterebilirsin.','When you arrive, you can show your code below to the staff.','Придя на занятие, покажите сотруднику свой код ниже.'))+'</div>'
      +(kayitli?'<button class="btn" style="width:100%;padding:13px;margin-bottom:12px;background:var(--purplebg);color:var(--purple);border:1px solid #a78bfa40;" onclick="portalYoklamaAc()">📷 '+L3('QR Kodu Okut','Scan QR Code','Сканировать QR-код')+'</button>':'')
      +(src?'<img class="og-qr-img" alt="QR" src="'+src+'" style="display:block;width:200px;height:200px;box-sizing:content-box;margin:0 auto;padding:14px;background:#fff;border-radius:12px;">':'<div style="font-size:12.5px;color:var(--accent);text-align:center;">'+t('qr_olusturulamadi')+'</div>')+'</div>';
    var ilk=tmp.querySelector('.portal-card'); // Kayıtlı Sınıflar kartı (öğretmen notu bunun altında kalır)
    if(ilk)ilk.insertAdjacentHTML('afterend',kart);else tmp.insertAdjacentHTML('beforeend',kart);
    el.innerHTML=tmp.innerHTML;
""" + s[b:]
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
    # birden fazla ders: seçim penceresi
    a = s.index("  const zatenKayitliSiniflar=siniflar.filter(si=>\n")
    b = s.index("function adminSifreSifirla(")
    assert a < b < a + 3000
    s = s[:a] + SECIM_JS + s[b:]
    s = _de(s, "<!-- Portal: öğrencinin kendi yoklaması (QR okut) -->\n", SECIM_HTML + "<!-- Portal: öğrencinin kendi yoklaması (QR okut) -->\n")
    return s
