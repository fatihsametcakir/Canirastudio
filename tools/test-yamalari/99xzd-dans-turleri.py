"""Dans türleri (Fatih 20 Aralık 14:28; yalnızca arayüz/sınıflandırma, ödeme/hak/hak ediş DEĞİŞMEZ; teknik adı: master data (lookup list) /
category filter (faceted filter) / revenue by category (group-by aggregation)).
- Parametreler → 'Dans Türleri' kartı: tür ekle/düzenle/sil (ayarlar/danslar, şubeden bağımsız ortak liste; kayıt yoksa tek tür: Bachata).
  Kayıt, diğer ayar listeleri gibi onay akışından geçer (ONAY_ISLEM.dans_ayar). Sınıfı olan tür silinemez, en az bir tür kalır.
- Sınıf formu: en üstte ZORUNLU 'Dans Türü' (yeni sınıfta tek tür varsa o seçili gelir). Sınıfta alan yoksa Bachata sayılır (`dansTuruId`).
- Sınıflar sekmesi: şubede (aktif sınıflarda) birden çok dans türü varsa 'Tüm dans türleri' süzgeci çıkar.
- Raporlar → 'Dans Türüne Göre Gelir': ay gezgini; grup dersi geliri dans türüne göre, özel ders ve ek gelir ayrı satır; toplam = Aylık Gelir toplamı.
Hesap/hak kodu DEĞİŞMEZ (`ayHesapla` olduğu gibi okunur), `functions/hesap.js` etkilenmez."""

JS = r"""
<script>
/* Dans türleri (99xzd) */
var DANS_LISTE=null;
var DANS_VARSAYILAN=[{id:'bachata',ad:'Bachata'}];
var DANS_SOZ={'bachata':['Bachata','Бачата'],'salsa':['Salsa','Сальса'],'reggaeton':['Reggaeton','Реггетон'],'oryantal':['Belly Dance','Восточные танцы'],'hip hop':['Hip Hop','Хип-хоп'],
  'kizomba':['Kizomba','Кизомба'],'zouk':['Zouk','Зук'],'tango':['Tango','Танго'],'vals':['Waltz','Вальс'],'flamenko':['Flamenco','Фламенко'],'bale':['Ballet','Балет'],
  'modern dans':['Modern Dance','Современный танец'],'latin':['Latin','Латина'],'merengue':['Merengue','Меренге'],'swing':['Swing','Свинг'],'jazz':['Jazz','Джаз'],
  'çağdaş dans':['Contemporary Dance','Современный танец'],'halk oyunları':['Folk Dance','Народные танцы'],'dancehall':['Dancehall','Дэнсхолл'],'afro':['Afro','Афро']};
function dansListe(){return (DANS_LISTE&&DANS_LISTE.length)?DANS_LISTE:DANS_VARSAYILAN;}
function dansTuruId(si){return (si&&si.dansTuru)||'bachata';}
function dansAd(id){var x=dansListe().find(function(y){return String(y.id)===String(id);});return x?x.ad:(String(id)==='bachata'?'Bachata':'—');}
function dansAdCevir(ad){
  if(!ad||typeof LANG==='undefined'||LANG==='tr')return ad||'';
  var k=String(ad).toLocaleLowerCase('tr-TR').trim(),s=DANS_SOZ[k];
  return s?(LANG==='ru'?s[1]:s[0]):ad;
}
function dansEsc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}
async function dansYukle(){
  try{
    var d=await db.collection('ayarlar').doc('danslar').get();
    DANS_LISTE=d.exists&&Array.isArray(d.data().liste)?d.data().liste.filter(function(x){return x&&x.id&&x.ad;}):null;
    try{renderAll();}catch(e){}
  }catch(e){console.warn('Dans türleri yüklenemedi',e);}
}
(function(){var o=window.ozelStudyoYukle;if(typeof o!=='function'||o.__dans)return;var w=function(){try{dansYukle();}catch(e){}return o.apply(this,arguments);};w.__dans=1;window.ozelStudyoYukle=w;})();
ONAY_ISLEM.dans_ayar=async function(a,ek){
  await db.collection('ayarlar').doc('danslar').set({liste:a.liste});
  DANS_LISTE=a.liste;
  try{if(PAGE==='egitmen-panel'){dansTaslakYukle();dansCiz();}}catch(e){}
  try{renderAll();}catch(e){}
};
/* Parametreler kartı */
var DANS_TASLAK=[];
function dansTaslakYukle(){DANS_TASLAK=dansListe().map(function(x){return {id:x.id,ad:x.ad};});}
function dansCiz(){
  var el=document.getElementById('dans-liste');if(!el)return;
  el.innerHTML=DANS_TASLAK.map(function(x,i){return adSatirHtml(x.ad,'DANS_TASLAK',i,'dansSil',L3('Dans türü adı','Dance type name','Название танца'));}).join('');
}
function dansEkle(){
  DANS_TASLAK.push({id:'d'+Date.now().toString(36)+Math.floor(Math.random()*1296).toString(36),ad:''});
  dansCiz();adSatirSonuDuzenle('dans-liste');
}
function dansSil(i){
  var x=DANS_TASLAK[i];if(!x)return;
  if(DANS_TASLAK.length<=1){showToast(L3('En az bir dans türü olmalı.','At least one dance type is required.','Должен остаться хотя бы один тип танца.'),'error');return;}
  var ham=(typeof S_RAW!=='undefined'&&S_RAW.siniflar)?S_RAW.siniflar:S.siniflar;
  var n=ham.filter(function(si){return dansTuruId(si)===String(x.id);}).length;
  if(n){showToast(L3('Bu dans türünde '+n+' sınıf var, silinemez. Adı değiştirebilirsin.','This dance type has '+n+' class(es) and cannot be deleted. You can rename it.','В этом типе танца '+n+' класс(ов), удалить нельзя. Можно переименовать.'),'error');return;}
  DANS_TASLAK.splice(i,1);dansCiz();
}
async function dansKaydet(){
  var liste=DANS_TASLAK.map(function(x){return {id:String(x.id),ad:(x.ad||'').trim()};}).filter(function(x){return x.ad;});
  if(!liste.length){showToast(L3('En az bir dans türü adı gerekli.','At least one dance type name is required.','Нужно название хотя бы одного типа танца.'),'error');return;}
  if(new Set(liste.map(function(x){return x.ad.toLocaleLowerCase('tr-TR');})).size!==liste.length){showToast(L3('Aynı isimde iki dans türü olamaz.','Two dance types cannot have the same name.','Два типа танца не могут называться одинаково.'),'error');return;}
  var farklar=listeFarklari(dansListe(),liste,L3('Dans türü','Dance type','Тип танца'));
  if(!farklar.length){showToast(t('onay_degisiklik_yok'),'error');return;}
  confirm_(onayBaslik('dans_ayar'),onayAciklama('dans_ayar'),function(){return onayIste('dans_ayar','danslar',L3('Dans türü değişikliği talebi','Dance type change request','Запрос на изменение типов танца'),[],farklar,{liste:liste});});
}
/* Sınıflar süzgeci */
var SINIF_DANS_FILTRE='hepsi';
function setSinifDansFiltre(g){SINIF_DANS_FILTRE=g;renderSiniflar();}
function dansFiltreGoster(){
  var set={};S.siniflar.forEach(function(x){if((x.durum||'aktif')!=='pasif')set[dansTuruId(x)]=1;});
  return Object.keys(set).length>1;
}
function DANS_SATIR(wrap){
  if(!dansFiltreGoster())return;
  var r=document.createElement('div');r.className='sg-r1';
  var ds=document.createElement('select');ds.className='tema-sel';ds.setAttribute('aria-label',L3('Dans türü','Dance type','Тип танца'));
  ds.style.cssText='flex:1 1 0;min-width:0;';
  var kul={};S.siniflar.forEach(function(x){if((x.durum||'aktif')!=='pasif')kul[dansTuruId(x)]=1;});
  ds.innerHTML='<option value="hepsi">'+L3('Tüm dans türleri','All dance types','Все типы танца')+'</option>'+
    dansListe().filter(function(d){return kul[d.id];}).map(function(d){return '<option value="'+dansEsc(d.id)+'"'+(SINIF_DANS_FILTRE===d.id?' selected':'')+'>'+dansEsc(dansAdCevir(d.ad))+'</option>';}).join('');
  ds.value=SINIF_DANS_FILTRE;
  if(SINIF_DANS_FILTRE!=='hepsi')ds.classList.add('og-durum-act');
  ds.onchange=function(){setSinifDansFiltre(this.value);};
  r.appendChild(ds);wrap.appendChild(r);
}
/* Sınıf formu: üstte zorunlu Dans Türü */
(function(){
  var o=window.openSinifModal;if(typeof o!=='function'||o.__dans)return;
  var w=function(id){
    var r=o.apply(this,arguments);
    try{
      var sel=document.getElementById('si-dans');
      sel.innerHTML='<option value="">'+t('secin')+'</option>'+dansListe().map(function(d){return '<option value="'+dansEsc(d.id)+'">'+dansEsc(dansAdCevir(d.ad))+'</option>';}).join('');
      if(id){var si=S.siniflar.find(function(s){return s.id===id;});sel.value=si?dansTuruId(si):'';}
      else sel.value=(dansListe().length===1)?dansListe()[0].id:'';
    }catch(e){}
    return r;
  };
  w.__dans=1;window.openSinifModal=w;
})();
/* Rapor: Dans Türüne Göre Gelir */
var DG_AY=null;
function dgPara(n){var v=Math.round(n||0);return (v<0?'−':'')+Math.abs(v).toLocaleString(LC())+' ₺';}
function openDansGelir(){
  if(!DG_AY){var d=simdikiZaman();DG_AY=ayKey(d.getFullYear(),d.getMonth()+1);}
  openRaporSayfa('dans-gelir','aylik_gelir_trendi',renderDansGelir);
  var e=document.getElementById('topbarPageTitle');if(e){e.textContent=L3('Dans Türüne Göre Gelir','Income by Dance Type','Доход по типам танца');try{topbarBaslikSigdir();}catch(x){}}
}
function dgAyGit(d){var p=DG_AY.split('-').map(Number);var n=new Date(p[0],p[1]-1+d,1);DG_AY=ayKey(n.getFullYear(),n.getMonth()+1);renderDansGelir();}
function renderDansGelir(){
  var el=document.getElementById('dans-gelir-content');if(!el)return;
  var ay=DG_AY,p=ay.split('-').map(Number);
  var etiket=new Date(p[0],p[1]-1,1).toLocaleDateString(LC(),{month:'long',year:'numeric'});
  var nav='<div class="ts-nav"><button onclick="dgAyGit(-1)" aria-label="‹">‹</button><div class="ts-ay">'+etiket+'</div><button onclick="dgAyGit(1)" aria-label="›">›</button></div>';
  var h;try{h=ayHesapla(ay);}catch(e){el.innerHTML=nav+'<div class="ts-pay" style="text-align:center;padding:14px;">'+L3('Hesaplanamadı.','Could not be calculated.','Не удалось рассчитать.')+'</div>';return;}
  var grup={};
  dansListe().forEach(function(d){grup[d.id]={ad:d.ad,gelir:0,aktif:0,sinifler:[]};});
  S.siniflar.forEach(function(si){var id=dansTuruId(si);if(!grup[id])grup[id]={ad:dansAd(id),gelir:0,aktif:0,sinifler:[]};if((si.durum||'aktif')!=='pasif')grup[id].aktif++;});
  h.siniflar.forEach(function(d){var id=dansTuruId(d.si);if(!grup[id])grup[id]={ad:dansAd(id),gelir:0,aktif:0,sinifler:[]};grup[id].gelir+=d.sinifGelir||0;if((d.sinifGelir||0)>0)grup[id].sinifler.push({ad:d.si.ad,gelir:d.sinifGelir});});
  var satir=Object.keys(grup).map(function(k){return grup[k];}).filter(function(g){return g.gelir>0||g.aktif>0;}).sort(function(a,b){return b.gelir-a.gelir;});
  var toplam=h.toplamGelir||0;
  var pay=function(v){return toplam>0?Math.max(0,Math.round(v/toplam*100)):0;};
  var T='<div class="ts-toplam"><div class="ts-baslik">'+L3('Toplam Gelir','Total Income','Общий доход')+'</div><div class="ts-satir"><span>'+L3('Gelir','Income','Доход')+'</span><b>'+dgPara(toplam)+'</b></div></div>';
  var blok=function(ad,gelir,altSatirlar,ek){
    return '<div class="ts-sube"><div class="ts-sube-ad">'+dansEsc(ad)+'</div><div class="ts-satir"><span>'+L3('Gelir','Income','Доход')+'</span><b>'+dgPara(gelir)+'</b></div>'+(ek||'')+(altSatirlar||'')+
      '<div class="ts-cubuk"><i style="width:'+pay(gelir)+'%"></i></div><div class="ts-pay">'+L3('Toplam gelirin','Share of total income','Доля общего дохода')+': %'+pay(gelir)+'</div></div>';
  };
  var gh=satir.map(function(g){
    var alt=g.sinifler.sort(function(a,b){return b.gelir-a.gelir;}).map(function(s){return '<div class="ts-satir" style="font-size:12px;"><span style="overflow:hidden;text-overflow:ellipsis;">'+dansEsc(s.ad)+'</span><b>'+dgPara(s.gelir)+'</b></div>';}).join('');
    var say='<div class="ts-satir"><span>'+L3('Aktif sınıf','Active classes','Активных классов')+'</span><b>'+g.aktif+'</b></div>';
    return blok(dansAdCevir(g.ad),g.gelir,alt,say);
  }).join('');
  var diger='';
  if((h.ozelGelir||0)>0)diger+=blok(L3('Özel Dersler','Private Lessons','Частные уроки'),h.ozelGelir);
  if((h.ekGelirToplam||0)>0)diger+=blok(L3('Ek Gelirler','Other Income','Прочие доходы'),h.ekGelirToplam);
  el.innerHTML=nav+T+(gh||'')+diger;
}
</script>
"""

TX = [
    ("Dans Türü", "Dance Type", "Тип танца"),
    ("Dans Türüne Göre Gelir", "Income by Dance Type", "Доход по типам танца"),
    ("Dans türü ayarları", "Dance type settings", "Настройки типов танца"),
]


def _bir(s, eski, yeni):
    n = s.count(eski)
    assert n == 1, (n, eski[:80])
    return s.replace(eski, yeni)


def uygula(s):
    # 1) Sınıf formu: en üstte zorunlu Dans Türü
    s = _bir(s, '<div class="field"><label data-i18n="sinif_adi">Sınıf Adı</label>',
             '<div class="field" id="si-dans-alan"><label>Dans Türü</label><select id="si-dans"><option value="" data-i18n="secin">— Seçin —</option></select></div>\n  '
             '<div class="field"><label data-i18n="sinif_adi">Sınıf Adı</label>')
    s = _bir(s, "if(!ad)eksik.push('si-ad');", "if(!document.getElementById('si-dans').value)eksik.push('si-dans');if(!ad)eksik.push('si-ad');")
    s = _bir(s, "const data={ad,gun:document.getElementById('si-gun').value,", "const data={ad,dansTuru:document.getElementById('si-dans').value,gun:document.getElementById('si-gun').value,")
    s = _bir(s, "const farklar=eski?sinifFarklar(eski,data):[];", "const farklar=eski?sinifFarklar({...eski,dansTuru:dansTuruId(eski)},data):[];")
    s = _bir(s, "const SINIF_ALAN=[['ad','Ad',v=>v||'—'],", "const SINIF_ALAN=[['dansTuru','Dans türü',v=>v?dansAdCevir(dansAd(v)):'—'],['ad','Ad',v=>v||'—'],")
    # 2) Onay türü listesi
    s = _bir(s, "{k:'ozel_studyo_ayar',ad:'Özel stüdyo ayarları'}", "{k:'ozel_studyo_ayar',ad:'Özel stüdyo ayarları'},{k:'dans_ayar',ad:'Dans türü ayarları'}")
    # 3) Sınıflar süzgeci (değişken ana betikte erken tanımlı: geç yüklenen betik yüzünden ReferenceError olmasın)
    s = _bir(s, "let SINIF_EGITMEN_FILTRE='hepsi';", "let SINIF_EGITMEN_FILTRE='hepsi';var SINIF_DANS_FILTRE='hepsi';")
    s = _bir(s, "if(SINIF_EGITMEN_FILTRE!=='hepsi')liste=liste.filter(s=>s.egitmenId===SINIF_EGITMEN_FILTRE||s.egitmen2Id===SINIF_EGITMEN_FILTRE);",
             "if(SINIF_EGITMEN_FILTRE!=='hepsi')liste=liste.filter(s=>s.egitmenId===SINIF_EGITMEN_FILTRE||s.egitmen2Id===SINIF_EGITMEN_FILTRE);\n"
             "  if(!(typeof dansFiltreGoster==='function'&&dansFiltreGoster()))SINIF_DANS_FILTRE='hepsi';if(SINIF_DANS_FILTRE!=='hepsi')liste=liste.filter(s=>dansTuruId(s)===SINIF_DANS_FILTRE);")
    s = _bir(s, "if(SINIF_EGITMEN_FILTRE!=='hepsi')liste=liste.filter(x=>x.egitmenId===SINIF_EGITMEN_FILTRE||x.egitmen2Id===SINIF_EGITMEN_FILTRE);",
             "if(SINIF_EGITMEN_FILTRE!=='hepsi')liste=liste.filter(x=>x.egitmenId===SINIF_EGITMEN_FILTRE||x.egitmen2Id===SINIF_EGITMEN_FILTRE);\n"
             "  if(SINIF_DANS_FILTRE!=='hepsi')liste=liste.filter(x=>dansTuruId(x)===SINIF_DANS_FILTRE);")
    s = _bir(s, "const filtreli=SINIF_GUN_FILTRE!=='hepsi'||SINIF_EGITMEN_FILTRE!=='hepsi';", "const filtreli=SINIF_GUN_FILTRE!=='hepsi'||SINIF_EGITMEN_FILTRE!=='hepsi'||SINIF_DANS_FILTRE!=='hepsi';")
    s = _bir(s, "wrap.appendChild(r1);wrap.appendChild(r2);", "wrap.appendChild(r1);if(typeof DANS_SATIR==='function')DANS_SATIR(wrap);wrap.appendChild(r2);")
    s = _bir(s, "if(SINIF_EGITMEN_FILTRE!=='hepsi'){const e=S.egitmenler.find(x=>x.id===SINIF_EGITMEN_FILTRE);if(e)p.push(e.ad);}",
             "if(SINIF_EGITMEN_FILTRE!=='hepsi'){const e=S.egitmenler.find(x=>x.id===SINIF_EGITMEN_FILTRE);if(e)p.push(e.ad);}\n    if(SINIF_DANS_FILTRE!=='hepsi')p.push(dansAdCevir(dansAd(SINIF_DANS_FILTRE)));")
    s = _bir(s, r"SINIF_GUN_FILTRE=\'hepsi\';SINIF_EGITMEN_FILTRE=\'hepsi\';renderSiniflar()",
             r"SINIF_GUN_FILTRE=\'hepsi\';SINIF_EGITMEN_FILTRE=\'hepsi\';SINIF_DANS_FILTRE=\'hepsi\';renderSiniflar()")
    s = _bir(s, "SINIF_EGITMEN_FILTRE!=='hepsi'?t('no_result'):t('empty_sinif')", "(SINIF_EGITMEN_FILTRE!=='hepsi'||SINIF_DANS_FILTRE!=='hepsi')?t('no_result'):t('empty_sinif')")
    # 4) Parametreler kartı
    s = _bir(s, 'onclick="ekGelirYeni()">+ Yeni Ek Gelir</button>\n    </div>`;',
             'onclick="ekGelirYeni()">+ Yeni Ek Gelir</button>\n    </div>\n'
             '    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#a78bfa14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #a78bfa40;">\n'
             '      <div style="font-size:12px;font-weight:600;color:var(--purple);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">🎭 ${L3(\'Dans Türleri\',\'Dance Types\',\'Типы танца\')}</div>\n'
             '      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">${L3(\'Stüdyoda verilen dans türleri (Bachata, Salsa, Reggaeton…). Yeni sınıf açarken seçilir; Sınıflar sekmesinde süzülür, Raporlar\\\'da gelir türe göre görünür.\',\'Dance types taught at the studio (Bachata, Salsa, Reggaeton…). Chosen when a class is created; filters the Classes tab and splits income in Reports.\',\'Типы танца в студии (Бачата, Сальса, Реггетон…). Выбирается при создании класса; фильтр во вкладке «Классы», доход по типам в отчётах.\')}</div>\n'
             '      <div id="dans-liste" style="margin-bottom:10px;"></div>\n'
             '      <button class="btn btn-ghost" style="width:100%;margin-bottom:8px;" onclick="dansEkle()">${L3(\'+ Yeni Dans Türü\',\'+ New Dance Type\',\'+ Новый тип танца\')}</button>\n'
             '      <button class="btn btn-accent" style="width:100%;" onclick="dansKaydet()">${t(\'btn_kaydet\')}</button>\n'
             '    </div>`;')
    s = _bir(s, "  renderEkGelirListe();\n  kartAkordeon('egitmen-panel');", "  renderEkGelirListe();\n  dansTaslakYukle();dansCiz();\n  kartAkordeon('egitmen-panel');")
    # 5) Raporlar kartı + sayfa
    s = _bir(s, '      <button class="gg-card ts-gizli" id="gg-tum-subeler"',
             '      <button class="gg-card" id="gg-dans-gelir" style="--gg-c:var(--purple);" onclick="openDansGelir()">\n'
             '        <div class="gg-card-baslik" id="gg-dans-gelir-b">Dans Türüne Göre Gelir</div>\n'
             '        <div class="gg-card-ikon">💃</div>\n'
             '      </button>\n'
             '      <button class="gg-card ts-gizli" id="gg-tum-subeler"')
    s = _bir(s, '<div class="page" id="pg-tum-subeler">', '<div class="page" id="pg-dans-gelir">\n  <div id="dans-gelir-content"></div>\n</div>\n\n<div class="page" id="pg-tum-subeler">')
    s = _bir(s, "const RAPOR_SAYFA_ID_LISTESI=['doluluk','tum-subeler',", "const RAPOR_SAYFA_ID_LISTESI=['doluluk','dans-gelir','tum-subeler',")
    # 6) Çeviri satırları
    satirlar = ''.join('[`%s`,`%s`,`%s`],\n' % t3 for t3 in TX)
    s = _bir(s, '/*TX_BEGIN*/\n', '/*TX_BEGIN*/\n' + satirlar)
    # 7) Betik
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
