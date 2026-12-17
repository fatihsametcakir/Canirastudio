"""TELAFİ DERSİ (ÖDEME/HAK KURALI: önce yalnızca test; Fatih 17 Aralık).
Kural (Fatih'in cevapları):
 - Gününde yapılamayan ders için sınıfa özel TATİL girilir (mevcut sistem; paket 1 hafta uzar).
 - Telafi: (a) başka gün/saat ya da (b) bir sonraki hafta ders gününde 2. saat (blok). İkisinde de
   telafi dersi sınıftaki paketli öğrencilerin hakkından 1 ders düşer (blokta o gün 2 ders düşer: normal + telafi).
 - Düşen ders paket bitişini 1 ders GERİ getirir (tatilin uzatması telafiyle kapanır, öğrenci aynı dersi iki kez almaz).
 - Eğitmen hak edişi DEĞİŞMEZ (ek ücret yok, asıl dersin dönemi; hesaplaOdemeDersTarihleri'ne dokunulmadı).
 - Telafiye gelmeyen öğrencinin hakkı yine düşer (hak yoklamaya göre değil takvime göre).
Veri: siniflar/{id}.telafiler=[{id,tarih,saat,tur:'ayri'|'blok',iptalTarih,olusturma,ekleyen}] (yeni alan; olmayan sınıfta hesap aynen).
KIRMIZI ÇİZGİ: telafi kaydı olmayan hiçbir öğrencinin hakkı/bitişi değişmez (kod yolu yalnızca si.telafiler doluysa çalışır)."""

JS = r"""
<script id="telafi-js">
/* TELAFİ DERSİ */
let _TEL=null;
function telafiHm(s){const p=String(s||'').split(':');return {h:parseInt(p[0],10)||0,m:parseInt(p[1]||'0',10)||0};}
function telafiSaatArti(s,dk){const x=telafiHm(s);let t=x.h*60+x.m+dk;t=((t%1440)+1440)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
function telafiGunAd(ts){try{const g=new Date(ts+'T00:00:00').toLocaleDateString(LC(),{weekday:'long'});return g.charAt(0).toLocaleUpperCase(LC())+g.slice(1);}catch(e){return '';}}
function telafiAc(siId){
  const si=S.siniflar.find(x=>x.id===siId);if(!si)return;
  if(sinifGunNo(si)<0){showToast(L3('Sınıfın ders günü belirlenemedi','The class day could not be determined','Не удалось определить день занятия'),'error');return;}
  _TEL={siId,tur:'ayri'};
  telafiCiz();openModal('m-telafi');
}
function telafiBlokTarihleri(si){
  const bugun=bugunTarih();const tatil=new Set([...(S.tatiller||[]).map(t=>t.tarih),...(si.iptalTarihleri||[])]);
  const liste=[];let d=new Date(bugun+'T00:00:00');let g=0;
  while(liste.length<6&&g<400){const ts=otTarihStr(d);if(sinifGunTarihte(si,ts)===d.getDay()&&sinifAcikMi(si,ts)&&!tatil.has(ts))liste.push(ts);d.setDate(d.getDate()+1);g++;}
  return liste;
}
function telafiCiz(){
  const c=_TEL;if(!c)return;
  const si=S.siniflar.find(x=>x.id===c.siId);if(!si)return;
  document.getElementById('tel-baslik').textContent='⏱ '+L3('Telafi Dersi','Make-up Lesson','Отработка')+' — '+si.ad;
  const iptalAdaylari=[...new Set([...(si.iptalTarihleri||[]),...(S.tatiller||[]).map(t=>t.tarih)])].sort().reverse().slice(0,10);
  const blok=telafiBlokTarihleri(si);
  const liste=(si.telafiler||[]).slice().sort((a,b)=>(b.tarih+b.saat).localeCompare(a.tarih+a.saat));
  const seg=(k,ad)=>'<button type="button" class="btn btn-sm '+(c.tur===k?'btn-accent':'btn-ghost')+'" style="flex:1;padding:10px 6px;" onclick="telafiTur(\''+k+'\')">'+ad+'</button>';
  const gec=L3('(geçti)','(past)','(прошло)');
  document.getElementById('tel-icerik').innerHTML=
    '<div style="display:flex;gap:var(--bosluk,4px);margin-bottom:10px;">'+seg('ayri',L3('Başka Gün / Saat','Other Day / Time','Другой день / время'))+seg('blok',L3('Ders Günü 2 Saat','2-Hour Block','2 часа в день занятия'))+'</div>'+
    (c.tur==='ayri'
      ?'<div class="field"><label>'+L3('Telafi tarihi','Make-up date','Дата отработки')+'</label><input id="tel-tarih" type="date" onchange="telafiOnizle()"/></div>'+
       '<div class="field"><label>'+L3('Saat','Time','Время')+'</label><input id="tel-saat" type="time" step="900" value="'+(si.saat||'19:00')+'" onchange="telafiOnizle()"/></div>'
      :(blok.length
        ?'<div class="field"><label>'+L3('Ders günü','Class day','День занятия')+'</label><select id="tel-tarih" onchange="telafiOnizle()">'+blok.map(ts=>'<option value="'+ts+'">'+telafiGunAd(ts)+', '+formatDate(ts)+'</option>').join('')+'</select></div>'+
         '<div class="field"><label>'+L3('2. saatin başlangıcı','Start of the 2nd hour','Начало 2-го часа')+'</label><input id="tel-saat" type="time" step="900" value="'+telafiSaatArti(si.saat||'19:00',60)+'" onchange="telafiOnizle()"/></div>'
        :'<div style="font-size:12.5px;color:var(--text3);margin:6px 0;">'+L3('Önümüzdeki haftalarda uygun ders günü yok','No suitable class day in the coming weeks','Нет подходящих дней занятий в ближайшие недели')+'</div>'))+
    (iptalAdaylari.length?'<div class="field"><label>'+L3('Hangi dersin telafisi (isteğe bağlı)','Which lesson (optional)','Какое занятие (по желанию)')+'</label><select id="tel-iptal"><option value="">'+L3('Seçilmedi','Not selected','Не выбрано')+'</option>'+iptalAdaylari.map(ts=>'<option value="'+ts+'">'+telafiGunAd(ts)+', '+formatDate(ts)+'</option>').join('')+'</select></div>':'')+
    (liste.length?'<div style="font-size:13px;font-weight:600;margin:12px 0 6px;">'+L3('Planlı Telafiler','Planned Make-ups','Запланированные отработки')+'</div>'+liste.map(x=>'<div style="display:flex;align-items:center;gap:8px;padding:6px 10px;margin-bottom:var(--bosluk,4px);border-radius:var(--radius-sm);background:var(--surface2);font-size:12.5px;"><span style="flex:1;min-width:0;">⏱ '+telafiGunAd(x.tarih)+', '+formatDate(x.tarih)+' · '+(x.saat||'')+'<span style="display:block;font-size:11px;color:var(--text3);">'+(x.tur==='blok'?L3('2 Saat Blok','2-Hour Block','Блок 2 часа'):L3('Ayrı Gün','Separate Day','Отдельный день'))+(x.tarih<bugunTarih()?' '+gec:'')+'</span></span><button class="btn btn-ghost btn-sm" style="flex-shrink:0;min-height:26px;padding:2px 9px;" onclick="telafiSil(\''+si.id+'\',\''+x.id+'\')">✕</button></div>').join(''):'');
  telafiOnizle();
}
function telafiTur(k){if(!_TEL)return;_TEL.tur=k;telafiCiz();}
function telafiOgrenciSayisi(si){
  return (si.kayitlar||[]).filter(k=>{const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);return k.tip==='paket'&&og&&(og.durum||'aktif')!=='pasif'&&!k.donduruldu&&S.odemeler.some(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===si.id);}).length;
}
function telafiOnizle(){
  const c=_TEL;if(!c)return;const si=S.siniflar.find(x=>x.id===c.siId);if(!si)return;
  const n=telafiOgrenciSayisi(si);
  const tarih=(document.getElementById('tel-tarih')||{}).value,saat=(document.getElementById('tel-saat')||{}).value;
  const btn=document.getElementById('tel-kaydet'),oz=document.getElementById('tel-ozet');
  const ok=!!(tarih&&saat);
  btn.disabled=!ok;btn.style.opacity=ok?'1':'.5';
  oz.textContent=L3(n+' paketli aktif öğrencinin hakkından 1 ders düşer ve paket bitişi 1 ders geri gelir. Eğitmen hak edişi değişmez.',n+' active package students lose 1 lesson and their package end moves 1 lesson earlier. Instructor earnings do not change.',n+' активных учеников с пакетом теряют 1 занятие, окончание пакета сдвигается на 1 занятие раньше. Заработок тренера не меняется.');
}
async function telafiKaydet(){
  const c=_TEL;if(!c)return;
  const tarih=(document.getElementById('tel-tarih')||{}).value,saat=(document.getElementById('tel-saat')||{}).value;
  const iptalTarih=(document.getElementById('tel-iptal')||{}).value||'';
  if(!tarih||!saat)return;
  setSyncing(true);
  try{
    const fresh=await db.collection('siniflar').doc(c.siId).get();
    if(!fresh.exists)throw new Error('Sınıf bulunamadı');
    const mevcut=fresh.data().telafiler||[];
    if(mevcut.some(x=>x.tarih===tarih&&x.saat===saat)){showToast(L3('Bu tarih ve saatte telafi zaten var','A make-up already exists at this date and time','Отработка на эту дату и время уже есть'),'error');setSyncing(false);return;}
    const yeni={id:'t'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),tarih,saat,tur:c.tur,iptalTarih,olusturma:Date.now(),ekleyen:(typeof AUTH!=='undefined'&&AUTH&&AUTH.email)||''};
    const liste=[...mevcut,yeni].sort((a,b)=>(a.tarih+a.saat).localeCompare(b.tarih+b.saat));
    await db.collection('siniflar').doc(c.siId).update({telafiler:liste});
    sinifOlayEkle(c.siId,'telafi',null,null,{ozet:formatDate(tarih)+' '+saat+' '+L3('telafi dersi eklendi','make-up lesson added','добавлена отработка')+(c.tur==='blok'?' ('+L3('2 saat blok','2-hour block','2 часа')+')':'')});
    const i=S.siniflar.findIndex(x=>x.id===c.siId);
    if(i>=0)S.siniflar[i]={...S.siniflar[i],telafiler:liste};
    _poll('siniflar');renderAll();
    closeModal('m-telafi');
    showToast(L3('Telafi dersi eklendi ✓','Make-up lesson added ✓','Отработка добавлена ✓'),'success');
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function telafiSil(siId,id){
  confirm_(L3('Telafi Silinsin mi?','Delete Make-up?','Удалить отработку?'),L3('Telafi kaldırılırsa öğrencilerin hakkına ve paket bitişine geri yansır (1 ders geri eklenir).','If the make-up is removed, students’ lessons and package end revert (1 lesson is added back).','Если отработку удалить, занятия и окончание пакета вернутся (1 занятие добавится обратно).'),async()=>{
    setSyncing(true);
    try{
      const fresh=await db.collection('siniflar').doc(siId).get();
      const eski=(fresh.exists&&fresh.data().telafiler)||[];
      const hedef=eski.find(x=>x.id===id);
      const liste=eski.filter(x=>x.id!==id);
      await db.collection('siniflar').doc(siId).update({telafiler:liste});
      if(hedef)sinifOlayEkle(siId,'telafi',null,null,{ozet:formatDate(hedef.tarih)+' '+hedef.saat+' '+L3('telafi dersi silindi','make-up lesson deleted','отработка удалена')});
      const i=S.siniflar.findIndex(x=>x.id===siId);
      if(i>=0)S.siniflar[i]={...S.siniflar[i],telafiler:liste};
      _poll('siniflar');renderAll();
      if(_TEL)telafiCiz();
    }catch(e){alert('Hata: '+e.message);}
    setSyncing(false);
  });
}
</script>
"""

MODAL = """<div class="overlay" id="m-telafi"><div class="confirm-sheet">
  <div class="sheet-handle"></div>
  <div class="tek-satir-sigdir" style="font-size:17px;font-weight:600;margin-bottom:4px;white-space:nowrap;" id="tel-baslik">⏱ Telafi Dersi</div>
  <div style="font-size:12.5px;color:var(--text2);margin-bottom:10px;line-height:1.5;" id="tel-aciklama"></div>
  <div id="tel-icerik" style="max-height:calc(var(--vh,1vh)*50);overflow-y:auto;"></div>
  <div id="tel-ozet" style="font-size:12.5px;color:var(--text2);margin:10px 0 0;line-height:1.5;"></div>
  <button class="btn btn-accent" style="width:100%;padding:13px;margin-top:10px;" id="tel-kaydet" onclick="telafiKaydet()"></button>
  <button class="btn btn-ghost" style="width:100%;padding:13px;margin-top:8px;" id="tel-vazgec" onclick="closeModal('m-telafi')"></button>
</div></div>
"""
MODAL_JS = r"""
<script id="telafi-metin">
(function(){var o=window.telafiAc;window.telafiAc=function(id){o(id);
  var a=document.getElementById('tel-aciklama');if(a)a.textContent=L3('Gününde yapılamayan ders için önce sınıfa tatil gir (paket 1 hafta uzar). Telafi derse öğrencinin hakkından 1 ders düşer ve paket bitişi 1 ders geri gelir.','First set the cancelled lesson as a class holiday (package extends 1 week). A make-up lesson uses 1 lesson from each student and moves the package end back 1 lesson.','Сначала отмените занятие как выходной класса (пакет продлевается на неделю). Отработка списывает 1 занятие и сдвигает окончание пакета на 1 занятие назад.');
  document.getElementById('tel-kaydet').textContent=L3('Telafiyi Kaydet','Save Make-up','Сохранить отработку');
  document.getElementById('tel-vazgec').textContent=L3('Vazgeç','Cancel','Отмена');};})();
</script>
"""

def uygula(s):
    # 1) Hesap: hesaplaKayit'ta telafi
    a="  let zincirBitis=null,toplamBitis=null,ilkDonemBas=null,_kesA1='';const gorulenDonem2=new Set();\n  for(const od of siraliOd){\n"
    assert s.count(a)==1
    s=s.replace(a,"  let zincirBitis=null,toplamBitis=null,ilkDonemBas=null,_kesA1='';let gorulenDonem2=new Set();\n  let _kesDiz=null,_ix=-1;\n  const _zincirKur=function(){\n  zincirBitis=null;toplamBitis=null;ilkDonemBas=null;_kesA1='';\n  for(const od of siraliOd){_ix++;\n")
    b="    const dersSayisi=dersSayisiHam-((od.iade&&od.iade.ders)||0); // iade edilen dersler düşülür\n"
    assert s.count(b)==1
    s=s.replace(b,"    const dersSayisi=dersSayisiHam-((od.iade&&od.iade.ders)||0)-(_kesDiz?(_kesDiz[_ix]||0):0); // iade edilen dersler düşülür; telafi dersleri sondaki dönemlerden düşülür\n")
    c="    zincirBitis=donemBitis;\n    toplamBitis=donemBitis;\n  }\n\n  if(!toplamBitis)return{hak:0,bitisTarih:k.bitisTarih}; // tüm ödemeler iade edilmiş\n"
    assert s.count(c)==1
    s=s.replace(c,"""    zincirBitis=donemBitis;
    toplamBitis=donemBitis;
  }
  };
  _zincirKur();
  // TELAFİ: sınıfa kayıtlı telafi dersleri paketli öğrencinin hakkından 1'er ders düşer; paket bitişi o kadar ders geri gelir
  let _telUygun=[];
  if(toplamBitis&&Array.isArray(si.telafiler)&&si.telafiler.length){
    const _ib=dateStr(ilkDonemBas),_tb=dateStr(toplamBitis);
    _telUygun=si.telafiler.filter(x=>x&&x.tarih&&x.tarih>=_ib&&x.tarih<=_tb&&!tarihDondurulmusMu(donukAraliklari,x.tarih)&&!tarihDondurulmusMu(pasifAr,x.tarih));
    if(_telUygun.length){
      const _g=new Set();
      const _say=siraliOd.map(od=>{const t=odemeDersSayisiTekil(od,_g);const h=od.dersSayisiOzel!=null?od.dersSayisiOzel:t;return Math.max(0,h-((od.iade&&od.iade.ders)||0));});
      let _kk=_telUygun.length;const _kd=new Array(_say.length).fill(0);
      for(let i=_say.length-1;i>=0&&_kk>0;i--){const al=Math.min(_kk,_say[i]);_kd[i]=al;_kk-=al;}
      _kesDiz=_kd;_ix=-1;gorulenDonem2=new Set();
      _zincirKur();
    }
  }

  if(!toplamBitis)return{hak:0,bitisTarih:k.bitisTarih}; // tüm ödemeler iade edilmiş
""")
    d="  // Negatif manuel hak (nadir) eski davranışla düşülür\n"
    assert s.count(d)==1
    s=s.replace(d,"  if(_telUygun.length){const _bs=dateStr(bugun);kalan+=_telUygun.filter(x=>x.tarih>=_bs).length;} // henüz yapılmamış telafi dersleri de kalan hak sayılır\n"+d)
    # 2) Yetki: telafiler alanı
    e="if(keys.every(x=>x==='kayitlar'||x==='iptalTarihleri')"
    assert s.count(e)==1
    s=s.replace(e,"if(keys.every(x=>x==='kayitlar'||x==='iptalTarihleri'||x==='telafiler')")
    # 3) Sınıf Detayı düğmesi
    f="""  <button class="btn btn-ghost btn-sm" onclick="dersIptalAc('${si.id}')">🚫 Ders İptal</button>\n"""
    assert s.count(f)==1
    s=s.replace(f,f+"""  <button class="btn btn-ghost btn-sm" onclick="telafiAc('${si.id}')">⏱ ${L3('Telafi Dersi','Make-up Lesson','Отработка')}</button>\n""")
    # 4) Sınıf geçmişi olayı
    g="    ders_iptal:{ikon:'🚫',renk:'var(--amber)',metin:t('olay_ders_iptal')},\n"
    assert s.count(g)==1
    s=s.replace(g,g+"    telafi:{ikon:'⏱',renk:'var(--green)',metin:L3('Telafi dersi','Make-up lesson','Отработка')},\n")
    # 5) Bugünün akışı
    h="    (S.ozelSeanslar||[]).filter(function(x){return x.tarih===tarih&&x.saat!=null;}).forEach(function(x){\n      var b=dk(x.saat);ogeler.push({b:b,e:b==null?null:b+Math.round"
    assert s.count(h)==1
    s=s.replace(h,"""    (S.siniflar||[]).filter(function(s){return s.durum!=='pasif';}).forEach(function(s){(s.telafiler||[]).filter(function(t){return t.tarih===tarih;}).forEach(function(t){
      var b=dk(t.saat);ogeler.push({b:b,e:b==null?null:b+60,saat:t.saat||'–',ad:s.ad+' · '+L3('Telafi','Make-up','Отработка'),alt:[egAd(s.egitmenId),egAd(s.egitmen2Id)].filter(Boolean).join(' · '),tip:'grup',id:s.id,ipt:false});
    });});
"""+h)
    # 6) Modal + betik
    m='<div class="overlay" id="m-pasif-iade"><div class="confirm-sheet">'
    assert s.count(m)==1
    s=s.replace(m,MODAL+m)
    i=s.rindex('</body>')
    s=s[:i]+JS+MODAL_JS+s[i:]
    return s
