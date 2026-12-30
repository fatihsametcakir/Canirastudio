
const TX={built:false,en:new Map(),ru:new Map(),pat:{en:[],ru:[]},frag:{en:null,ru:null},fragList:[]};
function txNorm(s){return String(s).replace(/\s+/g,' ').trim();}
function txKur(){
  if(TX.built)return;TX.built=true;if(!TX.rev)TX.rev=new Map();
  const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const ekle=(tr,en,ru)=>{
    // İkon sistemi baştaki emojiyi SVG'ye çeviriyor; ekranda kalan metin emojisiz: emojisiz eşini de sözlüğe ekle
    try{const ON=/^[^\p{L}\p{N}"'(«{\[]+/u;if(typeof tr==='string'&&ON.test(tr)){const s2=x=>typeof x==='string'?x.replace(ON,''):x;const t2=s2(tr);if(t2&&t2!==tr)ekle(t2,s2(en),s2(ru));}}catch(e){}
    const k=txNorm(tr);if(!k||!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(k))return;
    [['en',en],['ru',ru]].forEach(([l,v])=>{
      if(v===undefined||v===null)return;
      if(k.includes('{}')){
        const re=new RegExp('^'+k.split('{}').map(esc).join('([\\s\\S]*?)')+'$');
        const parca=k.split('{}').map(x=>x.trim()).filter(x=>x.length>=3);
        TX.pat[l].push([re,m=>{if(m.slice(1).some(g=>g&&(parca.some(x=>g.includes(x))||/ · | — |[.!?] \p{Lu}\p{Ll}+ \p{Ll}/u.test(g))))return undefined; // '3. Dönem, 4. Dönem' gibi listeyi tek kalıp sanıp yutmasın
          let i=0;return v.replace(/\{(\d*)\}/g,(_,n)=>{const g=n?m[+n]:m[++i];return g===undefined?'':g;});}]);
      }else{if(!TX[l].has(k))TX[l].set(k,v);}
    });
    if(!k.includes('{}')&&k.length>=3){TX.fragList.push([k,en,ru]);[en,ru].forEach(v=>{if(typeof v==='string'){const q=txNorm(v);if(q&&q!==k&&!TX.rev.has(q))TX.rev.set(q,k);}});}
  };
  const D=TRANSLATIONS;
  Object.keys(D.tr).forEach(key=>{const v=D.tr[key];if(typeof v==='string')ekle(v,D.en[key],D.ru[key]);});
  TX_EKSTRA.forEach(a=>ekle(a[0],a[1],a[2]));
  ['en','ru'].forEach((l,ix)=>{
    const liste=TX.fragList.map(f=>[f[0],f[ix+1]]).filter(f=>f[1]!==undefined&&f[0]!==f[1]).sort((a,b)=>b[0].length-a[0].length);
    const mp=new Map(liste);
    if(liste.length)TX.frag[l]={re:new RegExp(liste.filter(f=>f[0].length>=4).map(f=>esc(f[0])).join('|'),'g'),mp};
  });
}
function txCevir(s,lang){
  lang=lang||LANG;if(lang==='tr'||!s||typeof s!=='string')return s;
  if(!TX.built)txKur();
  const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(s);const core=txNorm(m[2]);
  if(!core||!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(core))return s;
  let r=TX[lang].get(core);
  if(r===undefined){for(const p of TX.pat[lang]){const mm=p[0].exec(core);if(mm){r=p[1](mm);if(r!==undefined)break;}}}
  if(r===undefined&&(/ · | — /.test(core)||(core.includes(', ')&&!/[.!?] \S/.test(core)))){ // " · ", " — " ve ", " ile ayrılmış parçaları tek tek çevir
    const sep=core.includes(' · ')?' · ':core.includes(' — ')?' — ':', ';const ps=core.split(sep);const ts=ps.map(x=>txCevir(x,lang));
    if(ts.some((x,i)=>x!==ps[i]))r=ts.join(sep);
  }
  if(r===undefined&&/[.!?:;] \S/.test(core)){ // birden çok cümle: cümle cümle çevir (karışık TR/EN uyarılar dahil)
    const ps=core.split(/[.!?] \S/.test(core)?/(?<=[.!?]) +/:/(?<=[:;]) +/);if(ps.length>1){const ts=ps.map(x=>txCevir(x,lang));if(ts.some((x,i)=>x!==ps[i]))r=ts.join(' ');}
  }
  if(r===undefined){ // baştaki/sondaki simgeleri (＋ ✓ ⚠ …) ayırıp dene
    const mm=/^([^\p{L}\p{N}{]*)([\s\S]*?)([^\p{L}\p{N}}.!?:)]*)$/u.exec(core);
    if(mm&&mm[2]&&(mm[1]||mm[3])&&mm[2]!==core){const t2=txCevir(mm[2],lang);if(t2!==mm[2])r=mm[1]+t2+mm[3];}
  }
  if(r===undefined){ // gün ve ay adları (kelime olarak)
    const x=core.replace(TX_SOZ_RE,(q,pre,w)=>pre+((TX_SOZ[lang]||{})[w]||w));if(x!==core)r=x;
  }
  if(r===undefined)r=txGiderAd(core,lang); // kullanıcının girdiği ek gider adları (Ev Kirası, Reklam Gideri…)
  if(r!==undefined)r=r.replace(/(\d{1,2}) (Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)(?![\p{L}])/gu,(q,d,a)=>d+' '+((TX_KISA_AY[lang]||{})[a]||a));
  return r===undefined?s:m[1]+r+m[3];
}
const TX_GIDER_SOZ={ev:['House','жилья'],kira:['Rent','Аренда'],kirası:['Rent','Аренда'],kirasi:['Rent','Аренда'],reklam:['Advertising','Реклама'],gideri:['Expense','Расходы'],gider:['Expense','Расходы'],giderleri:['Expenses','Расходы'],kredi:['Loan','Кредит'],ödeme:['Payment','Платёж'],ödemesi:['Payment','Платёж'],odeme:['Payment','Платёж'],odemesi:['Payment','Платёж'],maaş:['Salary','Зарплата'],maaşı:['Salary','Зарплата'],maas:['Salary','Зарплата'],taksit:['Installment','Взнос'],taksiti:['Installment','Взнос'],fatura:['Bill','Счёт'],faturası:['Bill','Счёт'],elektrik:['Electricity','Электричество'],su:['Water','Вода'],doğalgaz:['Gas','Газ'],internet:['Internet','Интернет'],sigorta:['Insurance','Страховка'],vergi:['Tax','Налог'],muhasebe:['Accounting','Бухгалтерия'],temizlik:['Cleaning','Уборка'],bakım:['Maintenance','Обслуживание'],malzeme:['Supplies','Материалы'],ekipman:['Equipment','Оборудование'],aidat:['Dues','Взнос'],ek:['Extra','Доп.'],telefon:['Phone','Телефон'],ofis:['Office','Офис'],stüdyo:['Studio','Студия'],ses:['Sound','Звук'],müzik:['Music','Музыка'],lisans:['License','Лицензия'],abonelik:['Subscription','Подписка'],yemek:['Food','Питание'],ulaşım:['Transport','Транспорт'],diğer:['Other','Прочее'],gelir:['Income','Доход'],geliri:['Income','Доход'],bağış:['Donation','Пожертвование'],bağışı:['Donation','Пожертвование'],etkinlik:['Event','Мероприятие'],satış:['Sales','Продажи'],satışı:['Sales','Продажи'],sponsor:['Sponsor','Спонсор'],sponsorluk:['Sponsorship','Спонсорство'],workshop:['Workshop','Воркшоп'],kurs:['Course','Курс'],kayıt:['Registration','Регистрация'],ücreti:['Fee','Плата'],ücret:['Fee','Плата'],katkı:['Contribution','Вклад'],katkısı:['Contribution','Вклад']};
function txGiderAd(core,lang){
  if(lang!=='en'&&lang!=='ru')return undefined;const i=lang==='en'?0:1;
  const lc=x=>x.toLocaleLowerCase('tr');
  let mm=/^(.+?)['’](?:n?[ıiuü]n|n?[ıiuü]) (ödemesi|odemesi|maaşı|maası|faturası|taksiti)$/i.exec(core);
  if(mm){const k=TX_GIDER_SOZ[lc(mm[2])];if(!k)return undefined;return i===0?mm[1]+"'s "+k[0]:k[1]+' '+(lc(mm[2]).startsWith('maa')?'':'')+mm[1].replace(/$/,'')+(lang==='ru'?'':'');}
  const w=core.split(/\s+/);if(w.length>4)return undefined;const o=[];
  for(const x of w){const k=TX_GIDER_SOZ[lc(x)];if(!k)return undefined;o.push(k[i]);}
  if(lang==='ru'&&o.length===2&&TX_GIDER_SOZ[lc(w[0])]&&['ev','ek','stüdyo','ofis'].indexOf(lc(w[0]))>=0)return o[1]+' '+o[0];
  return o.join(' ');
}
const TX_KISA_AY={en:{Oca:'Jan',Şub:'Feb',Mar:'Mar',Nis:'Apr',May:'May',Haz:'Jun',Tem:'Jul',Ağu:'Aug',Eyl:'Sep',Eki:'Oct',Kas:'Nov',Ara:'Dec'},ru:{Oca:'янв',Şub:'фев',Mar:'мар',Nis:'апр',May:'мая',Haz:'июн',Tem:'июл',Ağu:'авг',Eyl:'сен',Eki:'окт',Kas:'ноя',Ara:'дек'}};
const TX_SOZ={en:{Pazartesi:'Monday',Salı:'Tuesday',Çarşamba:'Wednesday',Perşembe:'Thursday',Cuma:'Friday',Cumartesi:'Saturday',Pazar:'Sunday',Pzt:'Mon',Sal:'Tue',Çar:'Wed',Per:'Thu',Cum:'Fri',Cmt:'Sat',Paz:'Sun',Ocak:'January',Şubat:'February',Mart:'March',Nisan:'April',Mayıs:'May',Haziran:'June',Temmuz:'July',Ağustos:'August',Eylül:'September',Ekim:'October',Kasım:'November',Aralık:'December'},
ru:{Pazartesi:'Понедельник',Salı:'Вторник',Çarşamba:'Среда',Perşembe:'Четверг',Cuma:'Пятница',Cumartesi:'Суббота',Pazar:'Воскресенье',Pzt:'Пн',Sal:'Вт',Çar:'Ср',Per:'Чт',Cum:'Пт',Cmt:'Сб',Paz:'Вс',Ocak:'Январь',Şubat:'Февраль',Mart:'Март',Nisan:'Апрель',Mayıs:'Май',Haziran:'Июнь',Temmuz:'Июль',Ağustos:'Август',Eylül:'Сентябрь',Ekim:'Октябрь',Kasım:'Ноябрь',Aralık:'Декабрь'}};
const TX_SOZ_RE=/(^|[^\p{L}\p{N}])(Pazartesi|Salı|Çarşamba|Perşembe|Cumartesi|Cuma|Pazar|Pzt|Sal|Çar|Per|Cum|Cmt|Paz|Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)(?![\p{L}\p{N}])/gu;
const TX_ORJ=new WeakMap(),TX_ATTR=['placeholder','title','aria-label'];
let TX_MESGUL=false;
// Metin zaten seçili dildeki bir çeviriyse (ör. kısa etiket 'Неакт.') yeniden çevrilmez; yoksa uzun haline dönüp kutudan taşıyordu
function txHazir(core){
  if(!TX.hazir||TX.hazir.l!==LANG)TX.hazir={l:LANG,s:new Set(Object.values(TRANSLATIONS[LANG]||{}).filter(v=>typeof v==='string').map(txNorm))};
  return TX.hazir.s.has(core);
}
function txMetin(n){
  const v=n.nodeValue,o=TX_ORJ.get(n);
  if(o&&v===o.out)return;
  let r=LANG==='tr'?v:txCevir(v);
  if(r!==v){TX_ORJ.set(n,{tr:v,out:r});n.nodeValue=r;}
  else{
    if(LANG!=='tr'&&!o){const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(v);const k=TX.rev&&TX.rev.get(txNorm(m[2]));if(k){const r2=txHazir(txNorm(m[2]))?v:txCevir(m[1]+k+m[3]);TX_ORJ.set(n,{tr:m[1]+k+m[3],out:r2});if(r2!==v)n.nodeValue=r2;return;}}
    if(o)TX_ORJ.delete(n);
  }
}
function txOznitelik(e,a){
  const v=e.getAttribute(a);if(v==null)return;
  const k='_txa_'+a,o=e[k];
  if(o&&v===o.out)return;
  const r=LANG==='tr'?v:txCevir(v);
  if(r!==v){e[k]={tr:v,out:r};e.setAttribute(a,r);}else if(o)e[k]=null;
}
function txGez(kok){
  if(!kok)return;
  if(kok.nodeType===3){const p=kok.parentElement;if(p&&!/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)&&!p.closest('[translate="no"]'))txMetin(kok);return;}
  if(kok.nodeType!==1||/^(SCRIPT|STYLE)$/.test(kok.tagName))return;
  const w=document.createTreeWalker(kok,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  let n=w.currentNode;
  const isle=x=>{
    if(x.nodeType===3){const p=x.parentElement;if(p&&!/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)&&!p.closest('[translate="no"]'))txMetin(x);}
    else if(x.nodeType===1&&x.attributes.length)TX_ATTR.forEach(a=>{if(x.hasAttribute(a))txOznitelik(x,a);});
  };
  isle(n);while((n=w.nextNode()))isle(n);
}
// Dil değişince: önce Türkçe asıllarına dön, sonra yeni dile çevir
function txYenidenUygula(){
  TX_MESGUL=true;
  try{
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);let n=w.currentNode;
    const geri=x=>{
      if(x.nodeType===3){const o=TX_ORJ.get(x);if(o&&x.nodeValue===o.out)x.nodeValue=o.tr;TX_ORJ.delete(x);}
      else if(x.nodeType===1)TX_ATTR.forEach(a=>{const o=x['_txa_'+a];if(o&&x.getAttribute(a)===o.out)x.setAttribute(a,o.tr);x['_txa_'+a]=null;});
    };
    geri(n);while((n=w.nextNode()))geri(n);
    if(LANG!=='tr')txGez(document.body);
  }finally{TX_MESGUL=false;}
  try{TX_GOZ.takeRecords();}catch(e){}
}
const TX_GOZ=new MutationObserver(ml=>{
  if(TX_MESGUL||LANG==='tr')return;
  TX_MESGUL=true;
  try{
    ml.forEach(m=>{
      if(m.type==='childList')m.addedNodes.forEach(txGez);
      else if(m.type==='characterData')txGez(m.target);
      else if(m.type==='attributes')txOznitelik(m.target,m.attributeName);
    });
  }finally{TX_MESGUL=false;}
  try{TX_GOZ.takeRecords();}catch(e){}
});
TX_GOZ.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:TX_ATTR});
// Yerel pencereler (alert/confirm/prompt) de çevrilsin
['alert','confirm','prompt'].forEach(fn=>{const o=window[fn].bind(window);window[fn]=function(m,...r){return o(txCevir(String(m==null?'':m)),...r);};});

function applyLang(){
  const map={
    'navlbl-anasayfa':'nav_anasayfa','navlbl-ogrenciler':'nav_ogrenciler',
    'navlbl-siniflar':'nav_siniflar','navlbl-takvim':'nav_takvim','navlbl-yoklama':'nav_yoklama',
    'navlbl-odemeler':'nav_odemeler','navlbl-gelirgider':'nav_gelirgider_k',
    'lbl-aktif-ogrenci':'lbl_aktif_ogrenci','lbl-kayit':'lbl_kayit','lbl-sinif':'lbl_aktif_sinif','gg-lbl-gelir':'lbl_bu_ay_gelir','gg-lbl-net':'lbl_net',
    'lbl-bu-ay-gelir':'lbl_bu_ay_gelir','lbl-net':'lbl_net','lbl-paket-yenileme':'lbl_paket_yenileme',
    'navlbl-ozel':'nav_ozel_k',
    'lbl-filter-aktif':'filter_aktif','lbl-filter-pasif':'filter_pasif','lbl-filter-hepsi':'filter_hepsi',
    'lbl-siniftagore':'siniftagore','lbl-tumunugoster':'tumunugoster',
    'lbl-sonEklenen':'sonEklenen','lbl-ilkEklenen':'ilkEklenen','lbl-sonPasif':'sonPasif',
  };
  Object.keys(map).forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=t(map[id]);});
  try{if(typeof egBildirimGuncelle==='function')egBildirimGuncelle();}catch(e){} // dinamik uyarı metinleri yeni dilde yeniden yazılsın
  [['drawerBtnYoklama','drawer_yoklama'],['drawerBtnVideolar','drawer_videolar']].forEach(([id,k])=>{const el=document.querySelector('#'+id+' .dh-tx');if(el)el.textContent=t(k).replace(/^\S+\s+/,'');});
  document.querySelectorAll('[data-i18n]').forEach(el=>{el.innerHTML=t(el.getAttribute('data-i18n'));});
  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{el.placeholder=t(el.getAttribute('data-i18n-ph'));});
  document.querySelectorAll('[data-i18n-title]').forEach(el=>{const v=t(el.getAttribute('data-i18n-title'));el.title=v;el.setAttribute('aria-label',v);});
  const ph={'og-arama':'ph_og_arama','ozel-arama':'ph_og_arama','si-arama':'ph_si_arama'};
  Object.keys(ph).forEach(id=>{const el=document.getElementById(id);if(el)el.placeholder=t(ph[id]);});
  const syncText=document.getElementById('syncText');
  if(syncText)syncText.textContent=syncText.textContent==='Kaydediliyor...'||syncText.textContent==='Saving...'||syncText.textContent==='Сохранение...'?t('sync_saving'):t('sync_live');
  const langBtn=document.getElementById('langBtn');if(langBtn)langBtn.textContent=LANG.toUpperCase();
  const langBtnPortal=document.getElementById('langBtnPortal');if(langBtnPortal)langBtnPortal.textContent=LANG.toUpperCase();
  ['langBtnEg','langBtnLogin'].forEach(i=>{const b=document.getElementById(i);if(b)b.textContent=LANG.toUpperCase();});
  const loginMod=document.getElementById('lmode-egitmen')?.classList.contains('active');const lst=document.getElementById('login-sub-text');if(lst&&loginMod)lst.textContent=t('eg_panel');
  if(typeof EG_TOKEN!=='undefined'&&EG_TOKEN&&document.getElementById('egitmen-screen').style.display==='flex'&&document.querySelector('#egitmen-screen .bottom-nav').style.display!=='none'){try{egTab(EG_TAB);}catch(e){}}
  document.documentElement.lang=LANG;
  if(typeof renderAll==='function'&&document.getElementById('app')&&document.getElementById('app').style.display!=='none'){
    try{renderAll();}catch(e){}
  }
  if(PORTAL_OG_ID&&typeof renderPortalIcerik==='function'){
    try{renderPortalIcerik();}catch(e){}
  }
  try{txYenidenUygula();}catch(e){console.warn('çeviri katmanı',e);}
}
function cycleLang(){
  LANG=LANG==='tr'?'en':LANG==='en'?'ru':'tr';
  localStorage.setItem('appLang',LANG);
  applyLang();
}
let OG_EGITMEN='hepsi', OG_SINIF='hepsi';var OG_DANS='hepsi';
let OG_CINSIYET='hepsi', OG_FILTER='aktif', OG_GRUPLU=true, OG_SIRALAMA='ad', OG_AD_TERS=false, ODEME_TAB='odemeler';
let OD_AYLAR=[], OD_ONCEKI=new Set(), OD_ESKI_AYLAR=[], OD_BASKA=new Set();
let OD_SIRA=[]; // yeni ödemede sırayla seçilebilen dönemler: [{key,no}]
let ODEME_ACIK=new Set(), GELIR_ACIK=new Set();
const OZEL_ODEME_OG_ACIK=new Set(); // Ödemeler > Özel Dersler: paket dökümü açık öğrenciler
function toggleOzelOdemeOg(id){if(OZEL_ODEME_OG_ACIK.has(id))OZEL_ODEME_OG_ACIK.delete(id);else OZEL_ODEME_OG_ACIK.add(id);renderOdemeler();}
let GIDER_RAPOR_ACIK=new Set();
let ODEME_ARAMA='';
let BEK_GRUPLAMA='sure', BEK_ACIK=new Set();
let YEN_GRUPLAMA='sinif', YEN_ACIK=new Set();
let GIDER_AY=null;
let GIDER_DONEM_IDX={}; // sinifId -> seçili dönem index (yoksa güncel dönem kullanılır)
let PORTAL_OG_ID=null, PORTAL_TAB='bilgiler';
let _adminNotifUnsub=null;

function toggleBekGrup(id){
  if(BEK_ACIK.has(id))BEK_ACIK.delete(id);
  else BEK_ACIK.add(id);
  const acik=BEK_ACIK.has(id);
  const body=document.getElementById('bek-body-'+id);
  const chev=document.getElementById('bek-chev-'+id);
  if(body)body.style.display=acik?'block':'none';
  if(chev){chev.style.transform='';chev.classList.toggle('open',acik);}
}
function setBekGruplama(tip){
  BEK_GRUPLAMA=tip;
  BEK_ACIK.clear();
  renderAnasayfa();
}
function toggleYenGrup(id){
  if(YEN_ACIK.has(id))YEN_ACIK.delete(id);
  else YEN_ACIK.add(id);
  const acik=YEN_ACIK.has(id);
  const body=document.getElementById('yen-body-'+id);
  const chev=document.getElementById('yen-chev-'+id);
  if(body)body.style.display=acik?'block':'none';
  if(chev){chev.style.transform='';chev.classList.toggle('open',acik);}
}
function setYenGruplama(tip){
  YEN_GRUPLAMA=tip;
  YEN_ACIK.clear();
  renderAnasayfa();
}

const AYLAR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const RENK_BAR=['#ff6b6b','#a78bfa','#22d3ee','#34d399','#f472b6','#fbbf24'];
const RENK_GC=['gc-red','gc-purple','gc-cyan','gc-green','gc-pink','gc-amber'];
let CONFIRM_CB=null;

// helpers
function ayKey(y,m){return y+'-'+(m<10?'0':'')+m;}

// Bir sınıfın (ham) gelirinden, atanmış eğitmen(ler)e gidecek toplam payı hesaplar.
// 1. eğitmen "asistan" (baş eğitmen değil) ise kendi yüzdesini alır, baş eğitmense
// kalanı aldığı için burada bir gider oluşturmaz. 2. eğitmen (varsa) her zaman
// sabit yüzdesini alır. İkisi de kira düştükten sonraki havuzu aşamaz.
// Not: bu hızlı özet kartlarında (Ana Sayfa, Gelir Trendi) HAM ödeme tutarı
// kullanılır — ders bazlı ay dağılımı (sinifGelirAyProrated) sadece Gider
// Raporu'ndaki detaylı sınıf bazlı hesaplamada kullanılır.
function sinifAsistanGideriHesapla(si,siGelir,tarihStr){
  const eg1=S.egitmenler.find(e=>e.id===si.egitmenId);
  const eg2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  const kira=tarihStr?sinifKiraTarihte(si,tarihStr):(si.kira||0);
  let odeme1=0;
  let kalan=Math.max(0,siGelir-kira);
  if(eg1&&!eg1.basEgitmen){
    odeme1=Math.min(Math.round(siGelir*(si.asistanPct||0)/100),kalan);
    kalan-=odeme1;
  }
  let odeme2=0;
  if(eg2&&(si.asistan2Pct||0)>0){
    odeme2=Math.min(Math.round(siGelir*(si.asistan2Pct||0)/100),Math.max(0,kalan));
  }
  return odeme1+odeme2;
}
function ayLabel(k){
  if(!k)return'';
  const donemEs=/^d(\d+)$/.exec(k);
  if(donemEs)return (parseInt(donemEs[1],10)+1)+'. Dönem'; // yeni sistem: dönem anahtarı (d0, d1, ...)
  const[y,m]=k.split('-');const d=new Date(parseInt(y),parseInt(m)-1,1);return d.toLocaleDateString(LC(),{month:'long'})+' '+y;
}
// Öğrencinin KENDİ dönemleri ÖDEME SIRASINA göre zincirlenir: 1. ödeme 1. Dönem, 2. ödeme 2. Dönem...
// Her ödemenin dönemi, ödeme gününden (önceki dönem bitmemişse onun bittiği günden) başlar.
// Ara/boşluk dönem numarasını kaydırmaz. Yalnızca GÖSTERİM — saklanan anahtarlar (d0, d1...) sınıf dönemine bağlıdır.
function ogDonemZinciri(ogId,siId,ovr){ // ovr={id,tarih}: düzenlenen ödemenin formdaki (henüz kaydedilmemiş) tarihi — zincir önizlemesi için
  const harita={};let sayac=0,sonBitis=null,ilkIdx=null,sonIdx=null;
  const ods=ogSiOd(ogId,siId).map(o=>{if(!(ovr&&ovr.id&&o.id===ovr.id))return o;const x={...o};if(/^\d{4}-\d{2}-\d{2}$/.test(ovr.tarih||''))x.tarih=ovr.tarih;if(ovr.aylar)x.aylar=ovr.aylar;return x;}).filter(o=>o.tarih).slice().sort((x,y)=>x.tarih<y.tarih?-1:x.tarih>y.tarih?1:0);
  ods.forEach(o=>{
    const keys=[...new Set((o.aylar||[]).filter(a=>/^d\d+$/.test(a)&&!harita[a]))].sort((x,y)=>parseInt(x.slice(1),10)-parseInt(y.slice(1),10));
    if(!keys.length){
      // Hediye tek ders (1–3 ders): dönem numarası almaz, ama sonraki dönemlerin tarihlerini ders sayısı kadar hafta öteler
      if(o.odTip==='tekders'&&o.hediye&&sonBitis){
        const n=Math.max(1,parseInt(o.dersSayisiOzel,10)||1);
        let b=new Date(o.tarih+'T00:00:00');const g=new Date(sonBitis);g.setDate(g.getDate()+1);if(g>b)b=g;
        const e=new Date(b);e.setDate(e.getDate()+n*7-1);sonBitis=e;
      }
      return;
    }
    let bas=new Date(o.tarih+'T00:00:00');
    if(sonBitis){const g=new Date(sonBitis);g.setDate(g.getDate()+1);if(g>bas)bas=g;}
    sayac++;
    // Taşıma/bölme ile tam dönemden az ders taşıyan ödeme (dersSayisiOzel < dönem×4): kaç ders ise o kadar haftalık TEK dönem gösterilir
    // (takvimde boş dönem yemez). Yalnızca gösterim; ders/hak hesabı bu fonksiyonu kullanmaz.
    const nOz=o.dersSayisiOzel!=null?parseInt(o.dersSayisiOzel,10):0;
    const tekDonem=nOz>0&&nOz<keys.length*4;
    keys.forEach((k,j)=>{
      let b,e;
      if(tekDonem){b=new Date(bas);e=new Date(bas);e.setDate(e.getDate()+nOz*7-1);harita[k]={no:sayac,bas:b,bitis:e,ek:j>0,ana:keys[0]};}
      else{b=new Date(bas);b.setDate(b.getDate()+j*DONEM_GUN);e=new Date(b);e.setDate(e.getDate()+DONEM_GUN-1);harita[k]={no:sayac+j,bas:b,bitis:e};}
      sonBitis=e;
      const ix=parseInt(k.slice(1),10);if(ilkIdx==null||ix<ilkIdx)ilkIdx=ix;if(sonIdx==null||ix>sonIdx)sonIdx=ix;
    });
    if(!tekDonem)sayac+=keys.length-1;
  });
  return{harita,adet:sayac,sonBitis,ilkIdx,sonIdx};
}
// Dönem kartlarının tarihleri GERÇEK ders zincirinden (ilk ders–son ders): 'Bitiş' ile aynı hesap (geç ödeme, tatil, dondurma, taşınan ders dahil).
// Sıradaki dönemler, ödeme bugün/formdaki tarihle girilseydi ne olacaksa odur. Yalnızca gösterim; bulunamazsa null (eski takvim tarihleri kalır).
function ogDonemGercek(ogId,siId,z,ovr,formTarih){
  const yedek=S.odemeler;
  try{
    const si=S.siniflar.find(x=>x.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);if(!si||(k&&k.donduruldu&&!donmaAktif(ogId,siId)))return null; // süresiz (eski) dondurmada dönüş belli değil; süreli dondurmada dönüş günü bilinir
    const tg=x=>new Date(x+'T00:00:00'),ar=l=>l.length?{bas:tg(l[0]),bitis:tg(l[l.length-1])}:null,gecerli=x=>/^\d{4}-\d{2}-\d{2}$/.test(x||'');
    if(ovr)S.odemeler=yedek.map(o=>o.id===ovr.id?{...o,...(gecerli(ovr.tarih)?{tarih:ovr.tarih}:{}),...(ovr.aylar?{aylar:ovr.aylar}:{})}:o);
    const od=_hodAsil(ogId,siId),harita={},hep=ogSiOd(ogId,siId).filter(o=>o.tarih);let sonL=null,sonK=[];
    od.forEach(r=>{
      const keys=[...new Set((r.od.aylar||[]).filter(a=>z.harita[a]&&!harita[a]))].sort((x,y)=>parseInt(x.slice(1),10)-parseInt(y.slice(1),10));
      const tek=keys.length>1&&keys.some(a=>z.harita[a].ek);
      keys.forEach((a,j)=>{const l=tek?r.tarihler:r.tarihler.slice(j*4,j===keys.length-1?undefined:(j+1)*4),g=ar(l);harita[a]=g||{};if(g){sonL=l;sonK=tek?keys:[a];}});
    });
    const t=[...hep.map(o=>o.tarih),ovr?'':(gecerli(formTarih)?formTarih:bugunTarih())].sort().pop()||bugunTarih();
    const sim={id:'__sim',ogrenciId:ogId,sinifId:siId,tutar:1,tarih:t,odTip:'aylik',aylar:Array.from({length:14},(_,i)=>'d'+(9000+i)),paketTipi:true,zincirDevam:true,sinir4:true};
    try{manuelKuralEkle(sim);}catch(e){}
    S.odemeler=[...S.odemeler,sim];
    let l=(_hodAsil(ogId,siId).find(r=>r.od.id==='__sim')||{tarihler:[]}).tarihler;
    S.odemeler=S.odemeler.filter(o=>o!==sim);
    if(sonL&&(si.telafiler||[]).length){ // telafi dersi paketin sonunu geri çeker: kesilen günler sonraki döneme kayar
      const h=hesaplaKayit(ogId,siId,true),kes=h&&h.bitisTarih?sonL.filter(d=>d>h.bitisTarih):[];
      if(kes.length&&kes.length<sonL.length){const g=ar(sonL.slice(0,-kes.length));sonK.forEach(a=>{harita[a]=g;});if(l[0]&&otTarihStr(sinifSonrakiDers(si,tg(kes[kes.length-1])))===l[0])l=[...kes,...l];}
    }
    const sonraki=[];for(let i=0;i+4<=l.length;i+=4)sonraki.push(ar(l.slice(i,i+4)));
    return {harita,sonraki};
  }catch(e){return null;}finally{S.odemeler=yedek;}
}
// Gösterim için: '3. Dönem' → EN 'Period 3', RU 'Период 3' (kayıtlı/onay metinleri Türkçe kalır)
function ogDonemNoG(a,ogId,siId){const x=ogDonemNo(a,ogId,siId),m=/^(\d+)\. Dönem$/.exec(x);return m?L3(x,'Period '+m[1],'Период '+m[1]):x;}
function ogDonemNo(a,ogId,siId){const m=/^d(\d+)$/.exec(a);if(!m)return ayLabel(a);const z=ogDonemZinciri(ogId,siId).harita[a];return z?z.no+'. Dönem':ayLabel(a);}
function addDays(s,d){const dt=new Date(s+'T00:00:00');dt.setDate(dt.getDate()+d);return otTarihStr(dt);}
function formatDate(d){if(!d)return'—';try{return new Date(d+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'});}catch(e){return d;}}
function formatDateUzun(d){if(!d)return'—';try{return new Date(d+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long'});}catch(e){return d;}}
function formatDateTamYil(d){if(!d)return'—';try{return new Date(d+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'});}catch(e){return d;}}
function bitisCumle(d,gecmisAyir){
  if(!d)return'—';
  try{
    const dt=new Date(d+'T00:00:00');
    const gecti=d<bugunTarih(); // geçmişse "bitti"; geçmiş değilse "bitecek" (gecmisAyir) ya da "bitiyor"
    if(LANG==='tr'){
      const ek=['ta','ta','ta','da','ta','da','da','ta','de','de','da','ta'][dt.getMonth()];
      const ay=dt.toLocaleDateString('tr-TR',{month:'long'});
      return dt.getDate()+' '+ay+"'"+ek+' '+(gecti?'bitti':gecmisAyir?'bitecek':'bitiyor');
    }
    const tam=dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});
    if(LANG==='ru')return (gecti?'закончился ':gecmisAyir?'закончится ':'до ')+tam;
    return (gecti?'ended ':'ends ')+tam;
  }catch(e){return d;}
}
function bitisEtiket(d){const gecti=!!d&&d<bugunTarih();return gecti?(L3('Bitti','Ended','Закончился')):t('bitis');}
function daysLeft(d){if(!d)return 999;return Math.ceil((new Date(d+'T00:00:00')-simdikiZaman())/864e5);}
function initials(a,b){return((a||'')[0]||'').toUpperCase()+((b||'')[0]||'').toUpperCase();}

// ── ÖZEL DERS / GRUP ÖĞRENCİ BİRLEŞTİRME ────────────────
// Bir öğrencinin "özel ders öğrencisi" sayılması için tek koşul:
// S.ogrenciler içindeki kaydına bağlı en az bir ozelPaketler kaydı olması.
// Asistan: sınıfa eklenmez, ödeme alınmaz, aktif öğrenci sayılmaz (yalnız özel ders girilebilir)
function ogAsistanMi(o){return !!(o&&o.asistan);}
// Özel ders takviminde "öğrenci" yerine eğitmen de seçilebilir (id: 'eg:<egitmenId>') — asistan gibi davranır
function seansKisi(id){
  if(typeof id==='string'&&id.indexOf('eg:')===0){
    const e=S.egitmenler.find(x=>x.id===id.slice(3));
    return e?{id,ad:e.ad+' ★',soyad:'',asistan:true,durum:'aktif',_egitmen:true}:null;
  }
  return S.ogrenciler.find(o=>o.id===id);
}
function dpEgitmenCombo(secili){
  const el=document.getElementById('dp-ogrenci-eg');if(!el)return;
  const seciliEg=(document.getElementById('dp-egitmen-select')||{}).value||''; // dersi veren eğitmen, ders alan listesinde çıkmaz
  el.innerHTML='<option value="">'+t('secin')+'</option>'+egSecilir([String(secili||'').slice(3)]).filter(e=>e.id!==seciliEg).map(e=>`<option value="eg:${e.id}" ${('eg:'+e.id)===secili?'selected':''}>${e.ad} ★</option>`).join('');
  dpOgrenciKilit();
}
// Ders alan kişi öğrenci listesinden seçildiyse 'Eğitmen ★' pasif olur, eğitmenlerden seçildiyse öğrenci pasif olur
function dpOgrenciKilit(){
  const og=document.getElementById('dp-ogrenci'),ge=document.getElementById('dp-ogrenci-eg');if(!og||!ge)return;
  og.disabled=!!ge.value;ge.disabled=!!og.value; // ikisinden biri seçiliyse diğeri pasif, seçim kalkınca tekrar açılır
  og.style.opacity=ge.value?'.45':'';ge.style.opacity=og.value?'.45':'';
}
function dpKisiId(){return document.getElementById('dp-ogrenci').value||document.getElementById('dp-ogrenci-eg').value;}
function dpKisiSecildi(kaynak){
  // iki combodan biri seçilince diğeri boşalır
  if(kaynak==='o'&&document.getElementById('dp-ogrenci').value)document.getElementById('dp-ogrenci-eg').value='';
  if(kaynak==='e'&&document.getElementById('dp-ogrenci-eg').value)document.getElementById('dp-ogrenci').value='';
  dpOgrenciKilit();
  dpOgrenciChange();
}
function ogSayilanAktifMi(o){return !!o&&(o.durum||'aktif')==='aktif'&&!o.asistan;}
function ozelDersOgrencileri(){
  const idSet=new Set(S.ozelPaketler.map(p=>p.ogrenciId));
  return S.ogrenciler.filter(o=>idSet.has(o.id)&&!o.asistan); // asistanlar özel ders listelerinde görünmez
}
// Takvimden ders planlarken seçilebilecek öğrenciler: paketi olanlar + aktif asistanlar (asistan için paket gerekmez)
function dpOgrenciSecenekleri(){
  const ids=new Set(S.ozelPaketler.map(p=>p.ogrenciId));
  return S.ogrenciler.filter(o=>o.asistan?(o.durum||'aktif')==='aktif':ids.has(o.id));
}
function ozelDersPaketiVarMi(ogrenciId){
  return S.ozelPaketler.some(p=>p.ogrenciId===ogrenciId);
}
function ogrenciEslesirMi(ozel,adayListesi){
  const normTel=t=>(t||'').replace(/\D/g,'');
  const ozelTel=normTel(ozel.tel);
  const ozelAdSoyad=((ozel.ad||'')+' '+(ozel.soyad||'')).trim().toLocaleLowerCase('tr-TR');
  if(ozelTel.length>=7){
    const telMatch=adayListesi.find(o=>normTel(o.tel)===ozelTel);
    if(telMatch)return telMatch;
  }
  return adayListesi.find(o=>((o.ad||'')+' '+(o.soyad||'')).trim().toLocaleLowerCase('tr-TR')===ozelAdSoyad)||null;
}
async function ozelOgrencileriBirlestir(){
  const bekleyenler=S.ozelOgrenciler.filter(o=>!o.migrasyonTamamlandi);
  if(!bekleyenler.length){alert(t('birlestirilecek_kalmadi'));return;}
  const btn=document.getElementById('birlestir-btn');
  if(btn){btn.disabled=true;btn.textContent=t('birlestiriliyor');}
  setSyncing(true);
  let eslesen=0,yeniEklenen=0,hataSay=0;
  const gunlukOgrenciler=[...S.ogrenciler]; // eşleştirme sırasında yeni eklenenleri de aday listesine katmak için
  for(const ozel of bekleyenler){
    try{
      const eslesme=ogrenciEslesirMi(ozel,gunlukOgrenciler);
      let hedefId;
      if(eslesme){
        hedefId=eslesme.id;eslesen++;
      }else{
        const yeniData={ad:ozel.ad,soyad:ozel.soyad||'',cinsiyet:ozel.cinsiyet||'k',tel:ozel.tel||'',not:''};
        const eklendi=await db.collection('ogrenciler').add(yeniData);
        hedefId=eklendi.id;
        gunlukOgrenciler.push({id:hedefId,...yeniData});
        yeniEklenen++;
      }
      const paketler=S.ozelPaketler.filter(p=>p.ogrenciId===ozel.id);
      for(const p of paketler){
        await db.collection('ozelPaketler').doc(p.id).update({ogrenciId:hedefId});
      }
      const seanslar=S.ozelSeanslar.filter(s=>s.ogrenciId===ozel.id);
      for(const s of seanslar){
        await db.collection('ozelSeanslar').doc(s.id).update({ogrenciId:hedefId});
      }
      await db.collection('ozelOgrenciler').doc(ozel.id).update({migrasyonTamamlandi:true,migrasyonHedefId:hedefId});
    }catch(e){hataSay++;}
  }
  _poll('ogrenciler');_poll('ozelPaketler');_poll('ozelSeanslar');_poll('ozelOgrenciler');
  setSyncing(false);
  if(btn){btn.disabled=false;btn.textContent=t('birlestir_btn_metni');}
  alert(t('birlestirme_sonuc').replace('{e}',eslesen).replace('{y}',yeniEklenen).replace('{h}',hataSay));
  setTimeout(()=>renderAll(),300);
}
function setSyncing(v){const d=document.getElementById('syncDot'),tx=document.getElementById('syncText');if(v){d.classList.add('syncing');tx.textContent=t('sync_saving');}else{d.classList.remove('syncing');tx.textContent=t('sync_live');}}
// Hamburger menüden açılan bu üç ekran artık açılır pencere değil, tam sayfa
const MENU_SAYFALAR={
  'm-wa-sablon':{pg:'wa-sablon',baslik:()=>'💬 '+t('acc_wa')},
  'm-hata-log':{pg:'hata-log',baslik:()=>'🐞 Hata Günlüğü'}
};
function menuSayfaAc(ms){
  if(!Object.values(MENU_SAYFALAR).some(m=>m.pg===PAGE))PREV_PAGE=PAGE;
  PAGE=ms.pg;showPage(ms.pg);setTopbar(true,ms.baslik());
  const fab=document.getElementById('mainFab');if(fab)fab.style.display='none';
  const pg=document.getElementById('pg-'+ms.pg);if(pg){pg.classList.remove('gec-ileri','gec-geri','gec-bitti');void pg.offsetWidth;pg.classList.add('gec-ileri');clearTimeout(pg._gecT);pg._gecT=setTimeout(()=>{pg.classList.remove('gec-ileri');pg.classList.add('gec-bitti');},400);}
  window.scrollTo(0,0);
}
function openModal(id){
  const gk=YAZMA_MODAL[id];
  if(gk&&!yazabilir(gk)){toastGoster('🔒 '+YAZMA_RED_MESAJ);return;}
  const drawerKok=(Date.now()-_DRAWER_FLAG<4000);
  if(MENU_SAYFALAR[id]){menuSayfaAc(MENU_SAYFALAR[id]);if(drawerKok){_SAYFA_DRAWER=true;_DRAWER_FLAG=0;}return;}
  if(drawerKok){_MODAL_DRAWER.add(id);_DRAWER_FLAG=0;}
  document.getElementById(id).classList.add('open');
}

// ── Uygulama içi uyarı/onay/giriş pencereleri (tarayıcının alert/confirm/prompt'unun yerine) ──
let _UYARI_KUYRUK=[],_UYARI_ACIK=false;
function uyariPencere(o){
  return new Promise(res=>{_UYARI_KUYRUK.push({o,res});if(!_UYARI_ACIK)_uyariSiradaki();});
}
function _uyariSiradaki(){
  const it=_UYARI_KUYRUK.shift();if(!it){_UYARI_ACIK=false;return;}
  _UYARI_ACIK=true;
  const o=it.o,ov=document.getElementById('m-uyari');
  const b=document.getElementById('uyari-baslik'),m=document.getElementById('uyari-mesaj'),g=document.getElementById('uyari-girdi'),ip=document.getElementById('uyari-iptal'),ta=document.getElementById('uyari-tamam');
  b.textContent=o.baslik||'Uyarı';m.textContent=o.mesaj||'';
  g.style.display=o.girdi?'block':'none';g.value='';g.type=o.sifre?'password':'text';g.placeholder=o.yerTutucu||'';
  ip.style.display=(o.iptal||o.girdi)?'block':'none';ip.textContent='İptal';ta.textContent=o.tamam||(o.iptal||o.girdi?'Onayla':'Tamam');
  const bitir=v=>{ov.classList.remove('open');ta.onclick=ip.onclick=null;it.res(v);setTimeout(_uyariSiradaki,120);};
  ta.onclick=()=>bitir(o.girdi?g.value.trim():true);
  ip.onclick=()=>bitir(o.girdi?null:false);
  g.onkeydown=e=>{if(e.key==='Enter')ta.click();};
  ov.classList.add('open');
  if(o.girdi)setTimeout(()=>g.focus(),80);
}
window.alert=function(m){
  m=String(m==null?'':m);
  if(/^(hata|.*hatas)/i.test(m)&&window.hataKaydet)window.hataKaydet('Hata penceresi',m,'');
  uyariPencere({baslik:/^(hata|.*hatas)/i.test(m)?'⚠ Hata':'Uyarı',mesaj:m});
};
const onayAsync=(mesaj,baslik)=>uyariPencere({baslik:baslik||'Emin misiniz?',mesaj,iptal:true,tamam:'Evet'});
const girdiAsync=(mesaj,yerTutucu,baslik)=>uyariPencere({baslik:baslik||'Bilgi gir',mesaj,girdi:true,yerTutucu});
const bosCta=(etiket,fn)=>'<button class="btn btn-accent" style="margin-top:14px;padding:12px 22px;" onclick="'+fn+'">＋ '+etiket+'</button>';
// Silmeden sonra birkaç saniye "Geri al" bildirimi gösterir
function geriAlBildirimi(mesaj,geriAl){
  const c=document.getElementById('toast-container');if(!c)return;
  const t=document.createElement('div');t.className='toast toast-success';t.style.pointerEvents='auto';t.style.display='flex';t.style.alignItems='center';t.style.gap='12px';
  const m=document.createElement('span');m.textContent=mesaj;
  const b=document.createElement('button');b.textContent=L3('Geri al','Undo','Вернуть');b.style.cssText='background:transparent;color:#fff;border:1.5px solid #ffffffb0;border-radius:99px;padding:4px 12px;font:inherit;font-size:13px;cursor:pointer;';
  const kapat=()=>{t.classList.remove('show');setTimeout(()=>t.remove(),300);};
  b.onclick=async()=>{b.disabled=true;kapat();try{await geriAl();showToast('Geri alındı ✓');}catch(e){showToast('Geri alınamadı: '+(e.message||e),'error');}};
  t.append(m,b);c.appendChild(t);
  requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.add('show')));
  setTimeout(kapat,8000);
}
// Silmeden ÖNCE etkilenecek kayıtların kopyasını alır; geri alınca aynen yazar
function yedekAl(liste){
  const h={ozelPaketler:S.ozelPaketler,ozelSeanslar:S.ozelSeanslar,siniflar:S.siniflar,odemeler:S.odemeler,egitmenler:S.egitmenler,videoSiniflar:S.videoSiniflar,tatiller:S.tatiller};
  const gor=new Set();
  return liste.map(([c,id])=>{if(!id||gor.has(c+id))return null;gor.add(c+id);const d=(h[c]||[]).find(x=>x.id===id);return d?[c,JSON.parse(JSON.stringify(d))]:null;}).filter(Boolean);
}
async function yedegiGeriYukle(yedek,sonra){
  for(const [c,d] of yedek){const {id,...veri}=d;await db.collection(c).doc(id).set(veri);
    const arr=S[c];if(Array.isArray(arr)){const i=arr.findIndex(x=>x.id===id);if(i>=0)arr[i]=d;else arr.push(d);}}
  [...new Set(yedek.map(y=>y[0]))].forEach(c=>_poll(c));
  try{renderAll();}catch(e){}
  if(sonra)try{sonra();}catch(e){}
}
const seansYedegi=(s)=>yedekAl([['ozelSeanslar',s.id],...(Array.isArray(s.dusumler)?s.dusumler.map(d=>['ozelPaketler',d.paketId]):[]),['ozelPaketler',s.paketId]]);
// Öğrenciyi sınıftan çıkarır; geri alınabilir (sınıf kaydı + işaretlenen ödemeler + geçmiş olayı)
async function sinifCikarGeriAlli(siId,kayitId){
  const si=S.siniflar.find(s=>s.id===siId);const k=si&&(si.kayitlar||[]).find(x=>x.id===kayitId);
  const yedek=k?yedekAl([['siniflar',siId],...S.odemeler.filter(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===siId).map(o=>['odemeler',o.id])]):[];
  const ogId=k&&k.ogrenciId,ad=si&&si.ad;
  const sonuc=await ogrenciSinifCikarCekirdek(siId,kayitId);
  if(sonuc&&yedek.length)geriAlBildirimi((ad||'Sınıf')+' sınıfından çıkarıldı',async()=>{
    await yedegiGeriYukle(yedek);
    const olay=[...(S.ogrenciGecmisi||[])].reverse().find(x=>x.ogrenciId===ogId&&x.sinifId===siId&&x.olay==='cikis');
    if(olay){try{await db.collection('ogrenciGecmisi').doc(olay.id).delete();S.ogrenciGecmisi=S.ogrenciGecmisi.filter(x=>x.id!==olay.id);}catch(e){}}
    try{renderOgDetay();}catch(e){}
  });
  return sonuc;
}
async function odemeGeriYukle(kopya){
  const {id,...veri}=kopya;
  await db.collection('odemeler').doc(id).set(veri);
  if(!S.odemeler.some(o=>o.id===id))S.odemeler.push(kopya);_poll('odemeler');
  try{renderAll();}catch(e){}
}
function confirm_(title,desc,cb,aciklamaAlani,okMetin,tarihEtiketi){
  CONFIRM_CB=cb;
  {const _ta=document.getElementById('confirm-tarih-alan');if(_ta){_ta.style.display=tarihEtiketi?'block':'none';if(tarihEtiketi){document.getElementById('confirm-tarih-etiket').textContent=tarihEtiketi;document.getElementById('confirm-tarih').value=bugunTarih();}}}{const _ok=document.getElementById('confirm-ok');if(_ok)_ok.textContent=okMetin||'Onayla';}
  const _not=document.getElementById('confirm-not');if(_not){_not.value='';_not.style.display=aciklamaAlani?'block':'none';}
  document.getElementById('confirm-title').textContent=title;
  document.getElementById('confirm-desc').textContent=desc;
  document.getElementById('confirm-ok').onclick=()=>{const _n=aciklamaAlani?((document.getElementById('confirm-not')||{}).value||'').trim():'';
    let _tr;if(tarihEtiketi){_tr=document.getElementById('confirm-tarih').value;if(!_tr){showToast('Lütfen bir tarih seç','error');return;}}
    CONFIRM_CB&&CONFIRM_CB(_n,_tr);closeModal('m-confirm');};
  // Drawer açıksa geçici olarak arkaya al
  const drawer=document.getElementById('drawer');
  if(drawer.classList.contains('open'))drawer.style.zIndex='1';
  openModal('m-confirm');
}
function closeModal(id){
  if(MENU_SAYFALAR[id]){if(PAGE===MENU_SAYFALAR[id].pg)goBack();return;}
  const el=document.getElementById(id);
  el.classList.remove('open');
  if(id==='m-demo-sec')el.style.display='none';
  document.body.style.overflow='';
  // Son Ödemeler arkada açıksa: kaydırma kilidini koru, listeyi yenile (arama/filtre aynen kalır)
  const _so=document.getElementById('m-son-odemeler');
  if(_so&&_so.classList.contains('open')&&id!=='m-son-odemeler'){if(id==='m-odeme'||id==='m-ozel-paket'){try{sonOdemelerFiltre(SO_TIP);}catch(e){}}}
  // Drawer z-index'ini geri ver
  if(id==='m-confirm'){
    const drawer=document.getElementById('drawer');
    drawer.style.zIndex='';
  }
  if(_MODAL_DRAWER.delete(id)&&!document.querySelector('.overlay.open'))drawerAc();
}

// ── LISTENERS ──────────────────────────────────────────
// iOS'ta otomatik "Yükle" önerisi (beforeinstallprompt) desteklenmediği için,
// Safari'de ve henüz ana ekrana eklenmemişse kullanıcıya bunu kendiliğinden hatırlatan bir banner
function iosInstallBanneriGoster(){
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)&&!window.MSStream;
  const isStandalone=window.navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches;
  if(!isIOS||isStandalone||PORTAL_OG_ID)return;
  const sonKapatma=localStorage.getItem('ios_install_banner_kapatildi');
  if(sonKapatma&&(Date.now()-Number(sonKapatma))<14*24*60*60*1000)return;
  if(document.getElementById('ios-install-banner'))return;
  const banner=document.createElement('div');
  banner.id='ios-install-banner';
  banner.style.cssText='position:fixed;left:12px;right:12px;bottom:96px;z-index:500;background:linear-gradient(135deg,#a78bfa,#22d3ee);color:#0d0d14;border-radius:16px;padding:12px 14px;box-shadow:0 10px 30px -8px rgba(0,0,0,.5);display:flex;align-items:center;gap:10px;font-family:Inter,sans-serif;max-width:456px;margin:0 auto;';
  banner.innerHTML=`
    <div style="font-size:22px;flex-shrink:0;">📲</div>
    <div style="flex:1;font-size:12.5px;line-height:1.4;font-weight:600;">${t('ios_install_banner_metin')}</div>
    <button onclick="iosInstallBanneriKapat()" style="background:rgba(13,13,20,.15);border:none;border-radius:50%;width:26px;height:26px;font-size:14px;cursor:pointer;flex-shrink:0;color:#0d0d14;">✕</button>
  `;
  document.body.appendChild(banner);
}
function iosInstallBanneriKapat(){
  localStorage.setItem('ios_install_banner_kapatildi',String(Date.now()));
  const b=document.getElementById('ios-install-banner');
  if(b)b.remove();
}
// Veri yenilemelerinden (polling) gelen yeniden çizimler: art arda gelenleri tek çizimde birleştirir ve
// sayfa geçiş animasyonu sürerken çizmez (kartlar baştan animasyon oynatıp "pırpır" ediyordu).
let _RA_T=null,_RA_N=0;
function renderAllSonra(){
  clearTimeout(_RA_T);_RA_N=0;
  const dene=()=>{
    const pg=document.querySelector('.page.active');
    if(pg&&(pg.classList.contains('gec-ileri')||pg.classList.contains('gec-geri'))&&_RA_N++<10){_RA_T=setTimeout(dene,120);return;}
    _RA_T=null;renderAll();
  };
  _RA_T=setTimeout(dene,150);
}
function startListeners(){
  saatEsitle();
  document.getElementById('loading').style.display='flex';
  document.getElementById('app').style.display='none';
  yetkiYukle();
  subeYukle();
  applyLang();
  const done={og:false,si:false,od:false,oog:false,op:false,yk:false,eg:false,tt:false,vs:false,oz2:false,ogh:false,sgh:false};

  const timeout=setTimeout(()=>{
    document.getElementById('loading').style.display='none';
    document.getElementById('app').style.display='flex';
    renderAll();
    setTimeout(iosInstallBanneriGoster,1500);
  },12000);
  const check=()=>{
    if(Object.values(done).every(Boolean)){
      clearTimeout(timeout);
      document.getElementById('loading').style.display='none';
      document.getElementById('app').style.display='flex';
      setTimeout(iosInstallBanneriGoster,1500);
      giderAyarlariTazele(true).then(ch=>{if(ch)renderAll();}); // giriş sonrası kira/gider ayarlarını (yeniden) yükle
    }
  };
  function snap(col,key,doneKey){
    db.collection(col).onSnapshot(
      snap=>{
        const yeni=snap.docs.map(d=>{const obj=d.data?d.data():{...d};return{...obj,id:d.id};});
        const _imza=JSON.stringify(yeni);if(done[doneKey]&&S_IMZA[key]===_imza){return;} S_IMZA[key]=_imza; // yoklamada veri aynıysa ekranı yeniden çizme (titreme/kaydırma sıfırlanması olmasın)
        const ilkGelis=!done[doneKey];
        S_RAW[key]=yeni;S[key]=subeSuz(key,yeni);if(key==='siniflar')subeYenidenUygula();done[doneKey]=true;check();if(ilkGelis)renderAll();else renderAllSonra();},
      err=>{console.warn(col,err);done[doneKey]=true;check();}
    );
  }
  snap('ogrenciler','ogrenciler','og');
  snap('siniflar','siniflar','si');
  snap('odemeler','odemeler','od');
  snap('ozelOgrenciler','ozelOgrenciler','oog');
  snap('ozelPaketler','ozelPaketler','op');
  snap('yoklamalar','yoklamalar','yk');
  snap('egitmenler','egitmenler','eg');
  snap('tatiller','tatiller','tt');
  snap('videoSiniflar','videoSiniflar','vs');
  snap('ozelSeanslar','ozelSeanslar','oz2');
  snap('ogrenciGecmisi','ogrenciGecmisi','ogh');
  snap('sinifGecmisi','sinifGecmisi','sgh');
  // Admin bildirimlerini sadece admin oturumunda başlat
  if(!PORTAL_OG_ID) adminNotifBaslat();
}

// Nav
function showPage(p){document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));document.getElementById('pg-'+p).classList.add('active');if(p==='ozel'&&typeof ozelSekme==='function')ozelSekme('takvim',true);}

// ── SEKMELER ARASI KAYDIRMA (izole özellik — sorun çıkarsa sadece bu bloğu geri al) ──
// Sağa/sola kaydırınca bitişik alt sekmeye (döngüsel) geçer. Hiçbir yerde preventDefault yok,
// dinleyiciler passive: dikey kaydırmayı engelleyemez.
// Hassasiyet: kısa mesafe (~%11 genişlik, en az 40px) YA DA hızlı fırlatma yeterli.
// Yanlış tetiklenmemesi için: dikey niyet erken fark edilirse iptal, kenardan başlayan (sistem geri
// hareketi), çoklu parmak, açık pencere/menü, form alanı, yatay kaydırılabilir alan, metin seçimi ve
// ana sekme olmayan sayfalar (detay/rapor) yok sayılır; geçişten sonra 500 ms kilit vardır.
(function(){
  const appEl=document.querySelector('.app');
  if(!appEl)return;
  const ANA_SAYFALAR=['anasayfa','ogrenciler','siniflar','takvim','yoklama','odemeler','gelirgider','ozel'];
  let bx=0,by=0,bt=0,iptal=true,son=0;
  const yatayKaydirilabilir=el=>{
    for(;el&&el!==appEl&&el.nodeType===1;el=el.parentElement){
      if(el.scrollWidth>el.clientWidth+2){const ox=getComputedStyle(el).overflowX;if(ox==='auto'||ox==='scroll')return true;}
    }
    return false;
  };
  appEl.addEventListener('touchstart',function(e){
    iptal=true;
    if(e.touches.length!==1)return;
    const t=e.touches[0],w=window.innerWidth||360;
    if(t.clientX<14||t.clientX>w-14)return; // kenar: sistem geri/ileri hareketi
    if(document.querySelector('.overlay.open,.drawer-overlay.open'))return; // pencere/menü açık
    if(ANA_SAYFALAR.indexOf(PAGE)<0)return; // detay/rapor sayfaları
    const el=e.target;
    if(el.closest&&el.closest('input:not([type=button]),textarea,[contenteditable="true"],canvas,.hafta-gunler,.gelir-chart-wrap,.yatay-kaydirma-alani'))return;
    if(yatayKaydirilabilir(el))return;
    bx=t.clientX;by=t.clientY;bt=Date.now();iptal=false;
  },{passive:true});
  appEl.addEventListener('touchmove',function(e){
    if(iptal)return;
    if(e.touches.length!==1){iptal=true;return;}
    const dx=e.touches[0].clientX-bx,dy=e.touches[0].clientY-by;
    if(Math.abs(dy)>16&&Math.abs(dy)>Math.abs(dx)*0.8)iptal=true; // dikey kaydırma niyeti
  },{passive:true});
  appEl.addEventListener('touchcancel',function(){iptal=true;},{passive:true});
  appEl.addEventListener('touchend',function(e){
    if(iptal)return;iptal=true;
    const t=e.changedTouches[0];if(!t)return;
    const dx=t.clientX-bx,dy=t.clientY-by,sure=Math.max(1,Date.now()-bt),ax=Math.abs(dx),ay=Math.abs(dy);
    if(sure>900)return; // yavaş sürükleme (seçme/okuma) sayılmaz
    if(ax<ay*1.25)return; // yeterince yatay değil
    const minMesafe=Math.max(40,(window.innerWidth||360)*0.11);
    const hizli=ax>=26&&(ax/sure)>0.3; // kısa ama hızlı fırlatma
    if(ax<minMesafe&&!hizli)return;
    if(Date.now()-son<500)return;
    try{if(window.getSelection&&String(window.getSelection()).length>0)return;}catch(_){}
    // Yalnızca GÖRÜNEN yönetici sekmeleri: eğitmen paneli çubuğundaki gizli düğmeler (egTab) listeye girmesin
    // (eski kodda bunlar da sayılıyor, ilk 'active' gizli eğitmen düğmesi bulunduğu için kaydırma çoğu zaman boşa gidiyordu)
    const navItems=Array.from(document.querySelectorAll('.nav-item')).filter(b=>!b.classList.contains('yetki-gizli')&&b.offsetParent!==null&&/goTo\(/.test(b.getAttribute('onclick')||''));
    const suankiIdx=navItems.findIndex(b=>b.classList.contains('active'));
    if(suankiIdx===-1)return;
    const hedefIdx=dx<0?(suankiIdx+1)%navItems.length:(suankiIdx-1+navItems.length)%navItems.length;
    son=Date.now();
    navItems[hedefIdx].click();
  },{passive:true});
})();

function goTo(p,btn){
  if(p==='gelirgider'&&YETKI_GIZLI.has('gelirgider'))return; // yetkisiz
  // Geçiş yönü: alt çubuktaki sekme sırasına göre (sağdaki sekmeye → soldan kayarak, soldakine → tersi)
  const navler=[...document.querySelectorAll('.nav-item')];
  const eskiIdx=navler.findIndex(b=>b.classList.contains('active'));
  const yeniIdx=btn?navler.indexOf(btn):-1;
  const yon=(eskiIdx>=0&&yeniIdx>=0&&yeniIdx<eskiIdx)?'gec-geri':'gec-ileri';
  const ayniSayfa=(p===PAGE);
  _SAYFA_DRAWER=false;
  PREV_PAGE=PAGE;PAGE=p;showPage(p);
  if(!ayniSayfa){try{window.scrollTo({top:0,left:0,behavior:'instant'});}catch(e){window.scrollTo(0,0);}} /* her sekme en üstten açılır */
  if(!ayniSayfa){const pg=document.getElementById('pg-'+p);if(pg){pg.classList.remove('gec-ileri','gec-geri','gec-bitti');void pg.offsetWidth;pg.classList.add(yon);clearTimeout(pg._gecT);pg._gecT=setTimeout(()=>{pg.classList.remove('gec-ileri','gec-geri');pg.classList.add('gec-bitti');},800);if(pg._gecObs)pg._gecObs.disconnect();const _t0=Date.now();const _ob=new MutationObserver(()=>{if(Date.now()-_t0>250){pg.classList.remove('gec-ileri','gec-geri');pg.classList.add('gec-bitti');_ob.disconnect();}});_ob.observe(pg,{childList:true,subtree:true});pg._gecObs=_ob;setTimeout(()=>_ob.disconnect(),1200);}} // animasyon bitince sınıf kalkar: veri yenilenince kartlar yeniden belirip kaybolmasın
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'));
  if(btn){btn.classList.add('active');if(!ayniSayfa){btn.classList.remove('nav-pop');void btn.offsetWidth;btn.classList.add('nav-pop');}}
  setTopbar(false);
  const fab=document.getElementById('mainFab');
  if(fab)fab.style.display=(p==='anasayfa'||p==='ayarlar'||p==='yoklama'||p==='takvim'||p==='videolar'||p==='gelirgider'||p==='odemeler'||p==='ozel'||p==='siniflar'||p==='ogrenciler')?'none':'flex';
  renderAll();
}
// ── Bilgisayarda (geniş ekran) kartlar yeni sayfa yerine kartın hemen altında açılır ──
const MASAUSTU=()=>window.matchMedia&&window.matchMedia('(min-width:900px)').matches;
const INLINE_ORG={};
function inlineYerlestir(pgId,anchor,grid){
  const pg=document.getElementById('pg-'+pgId);if(!pg||!anchor)return null;
  if(!INLINE_ORG[pgId])INLINE_ORG[pgId]={parent:pg.parentNode,next:pg.nextSibling};
  let slot=pg.parentNode&&pg.parentNode.classList&&pg.parentNode.classList.contains('inline-slot')?pg.parentNode:null;
  if(!slot){slot=document.createElement('div');slot.className='inline-slot';pg.classList.add('inline-page');slot.appendChild(pg);}
  if(grid)slot.style.gridColumn='1 / -1';
  anchor.after(slot);
  return slot;
}
function inlineKaldir(pgId){
  const o=INLINE_ORG[pgId];if(!o)return;
  const pg=document.getElementById('pg-'+pgId);
  if(pg){const slot=pg.parentNode;pg.classList.remove('inline-page');
    if(o.parent&&o.parent.isConnected)o.parent.insertBefore(pg,o.next&&o.next.parentNode===o.parent?o.next:null);
    if(slot&&slot.classList&&slot.classList.contains('inline-slot'))slot.remove();}
  delete INLINE_ORG[pgId];
}
let INLINE_SINIF=null;
function sinifInlineGoster(){
  const id=INLINE_SINIF;if(!id)return;
  const kart=document.querySelector('#sinif-list .sinif-karti[onclick*="\''+id+'\'"]');
  if(!kart||!S.siniflar.some(x=>x.id===id)){INLINE_SINIF=null;inlineKaldir('sinif-detay');return;}
  CUR_SINIF=id;
  inlineYerlestir('sinif-detay',kart,false);
  document.querySelectorAll('#sinif-list .sinif-karti').forEach(k=>k.classList.toggle('inline-acik',k===kart));
  renderSinifDetay(id);
}
function sinifInlineToggle(id){
  if(INLINE_SINIF===id){INLINE_SINIF=null;inlineKaldir('sinif-detay');document.querySelectorAll('#sinif-list .sinif-karti').forEach(k=>k.classList.remove('inline-acik'));return;}
  inlineKaldir('sinif-detay');INLINE_SINIF=id;sinifInlineGoster();
  const sl=document.querySelector('.inline-slot');if(sl&&sl.scrollIntoView)setTimeout(()=>sl.scrollIntoView({block:'nearest',behavior:'smooth'}),60);
}
const _renderSiniflarOrj=renderSiniflar;
renderSiniflar=function(){inlineKaldir('sinif-detay');_renderSiniflarOrj.apply(this,arguments);if(INLINE_SINIF)sinifInlineGoster();};
let GG_INLINE=null;
const GG_BTN={'aylik-gelir':'openAylikGelir','gider-rapor':'openGiderRaporu','sinif-detaylari':'openSinifDetaylari','gelir-trend':'openAylikGelirTrend','egitmen-panel':'openEgitmenGiderler','egitmenler':'openEgitmenlerSayfa','tutma-orani':'openTutmaOrani','pasif-ogr':'openPasifOgrRapor','tel-eksik':'openTelEksikRapor'};
function ggInline(id,renderFn){
  const fn=GG_BTN[id];if(!fn)return false;
  const btn=document.querySelector('#pg-gelirgider .gg-card[onclick^="'+fn+'("]');if(!btn)return false;
  if(GG_INLINE===id){inlineKaldir(id);GG_INLINE=null;btn.classList.remove('inline-acik');return true;}
  if(GG_INLINE){inlineKaldir(GG_INLINE);document.querySelectorAll('#pg-gelirgider .gg-card').forEach(b=>b.classList.remove('inline-acik'));}
  GG_INLINE=id;inlineYerlestir(id,btn,true);btn.classList.add('inline-acik');
  if(renderFn)renderFn();
  giderAyarlariTazele(true).then(ch=>{if(ch&&renderFn&&GG_INLINE===id)renderFn();});
  setTimeout(()=>btn.scrollIntoView({block:'nearest',behavior:'smooth'}),60);
  return true;
}
function openSinifDetay(id){if(MASAUSTU()&&PAGE==='siniflar'){sinifInlineToggle(id);return;}inlineKaldir('sinif-detay');INLINE_SINIF=null;PREV_PAGE=PAGE;PAGE='sinif-detay';CUR_SINIF=id;showPage('sinif-detay');{const f=document.getElementById('mainFab');if(f)f.style.display='none';}const si=S.siniflar.find(s=>s.id===id);setTopbar(true,si?si.ad:'Sınıf');renderSinifDetay(id);}
// Gelir/Gider ekranındaki rapor kartları: popup yerine tam sayfa olarak açılır
// (mobil ve masaüstünde aynı — sadece geri tuşu/topbar back ile kapanır).
function openRaporSayfa(id,i18nKey,renderFn){
  if(MASAUSTU()&&PAGE==='gelirgider'&&ggInline(id,renderFn))return;
  if(GG_INLINE){inlineKaldir(GG_INLINE);GG_INLINE=null;}
  PREV_PAGE=PAGE;PAGE=id;showPage(id);setTopbar(true,t(i18nKey));
  const fab=document.getElementById('mainFab');if(fab)fab.style.display='none';
  if(renderFn)renderFn();
  // Kira/gider ayarları başka cihazda değişmiş ya da yüklenememiş olabilir: güncelini oku, değiştiyse yeniden çiz
  giderAyarlariTazele(true).then(ch=>{if(ch&&renderFn&&PAGE===id)renderFn();});
}
function openAylikGelir(){openRaporSayfa('aylik-gelir','aylik_gelir',renderGelir);}
function openGiderRaporu(){openRaporSayfa('gider-rapor','gider_raporu',renderGiderRapor);}
function openSinifDetaylari(){openRaporSayfa('sinif-detaylari','sinif_detaylari',renderGiderRapor);}
function openAylikGelirTrend(){openRaporSayfa('gelir-trend','aylik_gelir_trendi',renderGelirTrend);}
// Hamburger menüdeki Yönetim ekranları: geri dönünce hamburger menü açılır
function yonetimSayfaAc(fn){
  drawerKapat();
  const onceki=PAGE;fn();
  if(PAGE!==onceki&&typeof RAPOR_SAYFA_ID_LISTESI!=='undefined'&&RAPOR_SAYFA_ID_LISTESI.includes(PAGE)){_SAYFA_DRAWER=true;_DRAWER_FLAG=0;}
}
function openEgitmenGiderler(){openRaporSayfa('egitmen-panel','parametreler',renderEgitmenPanel);}
function openEgitmenlerSayfa(){openRaporSayfa('egitmenler','egitmenler',renderEgitmenlerSayfa);}
// Kartları kapalı/açılır (akordeon) yap — render sonrası çağrılır, açık kalan kartlar yeniden çizimde korunur
const KART_ACIK=new Set();
const KART_ILK_ACIK=new Set();
function kartAkordeon(sayfaId){
  const pg=document.getElementById('pg-'+sayfaId);if(!pg)return;
  const kartlar=[];
  [...pg.children].forEach(c=>{
    if(c.id==='egitmen-panel-content2'||c.id==='egitmenler-content'||c.id==='kayit-admin-content')kartlar.push(...c.children);
    else kartlar.push(c);
  });
  kartlar.forEach(k=>{
    if(k.tagName!=='DIV'||k.classList.contains('kart-acc-hazir')||!k.firstElementChild)return;
    const bas=k.firstElementChild;
    const anahtar=sayfaId+'|'+bas.textContent.trim();
    k.classList.add('kart-acc-hazir');
    const govde=document.createElement('div');govde.className='kart-acc-govde';
    while(bas.nextSibling)govde.appendChild(bas.nextSibling);
    k.appendChild(govde);
    bas.classList.add('kart-acc-baslik');
    try{bas.style.setProperty('--kart-renk',getComputedStyle(bas).color);}catch(e){} // ok rengi = kartın başlık rengi
    const ayarla=ac=>{bas.classList.toggle('acik',ac);govde.classList.toggle('acik',ac);};
    // Eğitmenler sayfasındaki kart ilk gösterimde açık gelir (kullanıcı kapatırsa kapalı kalır)
    if(sayfaId==='egitmenler'&&!KART_ILK_ACIK.has(anahtar)){KART_ILK_ACIK.add(anahtar);KART_ACIK.add(anahtar);}
    ayarla(KART_ACIK.has(anahtar));
    bas.addEventListener('click',()=>{const ac=!govde.classList.contains('acik');ac?KART_ACIK.add(anahtar):KART_ACIK.delete(anahtar);ayarla(ac);});
  });
}
function renderEgitmenlerSayfa(){
  const el=document.getElementById('egitmenler-content');if(!el)return;
  el.innerHTML=egitmenKartHtml();
  const ilkB=el.firstElementChild&&el.firstElementChild.firstElementChild;
  if(ilkB&&!window._egitmenKartIlk){window._egitmenKartIlk=1;KART_ACIK.add('egitmenler|'+ilkB.textContent.trim());}
  kartAkordeon('egitmenler');
  if(typeof yetkiPasifTara==='function')try{yetkiPasifTara();}catch(e){}
}
function openTutmaOrani(){openRaporSayfa('tutma-orani','ogrenci_tutma_orani',renderRetention);}
function openPasifOgrRapor(){DEVAMSIZ_SECIM=new Set();DEVAMSIZ_ACIK=new Set();openRaporSayfa('pasif-ogr','devamsiz_tab_pasif',renderDevamsizPasif);}
const RAPOR_SAYFA_ID_LISTESI=['ders-dus','islem','yedek','veri','tehlike','guvenlik','doluluk','dans-gelir','tum-subeler','studyolar','subeler','asistanlar','aylik-gelir','gider-rapor','sinif-detaylari','gelir-trend','egitmen-panel','egitmenler','odeme-bilgi-ayar','tutma-orani','pasif-ogr','tel-eksik','ozel-saat','devamsiz','yoklama-log','wa-sablon','hata-log'];
function goBack(){
  const donDrawer=_SAYFA_DRAWER;_SAYFA_DRAWER=false;
  let bt=(PAGE==='sinif-detay'||PREV_PAGE==='sinif-detay')?'siniflar':PREV_PAGE; // sınıf detayından geri → her zaman Sınıflar
  if(RAPOR_SAYFA_ID_LISTESI.includes(bt))bt='gelirgider';
  if(PAGE==='bildirimler'&&(bt==='bildirimler'||!bt))bt='anasayfa';
  PAGE=bt;showPage(bt);setTopbar(false);
  const map={anasayfa:0,ogrenciler:1,siniflar:2,'sinif-detay':2,takvim:-1,ozel:3,odemeler:4,gelirgider:5,yoklama:-1};
  document.querySelectorAll('.nav-item[onclick^="goTo("]').forEach((b,i)=>b.classList.toggle('active',i===(map[bt]??-1)));
  const fab=document.getElementById('mainFab');
  if(fab)fab.style.display=(bt==='anasayfa'||bt==='ayarlar'||bt==='yoklama'||bt==='takvim'||bt==='videolar'||bt==='gelirgider'||bt==='odemeler'||bt==='ozel'||bt==='siniflar'||bt==='ogrenciler')?'none':'flex';
  renderAll();
  if(donDrawer)drawerAc();
}
// Sayfa başlığı üst çubuğa sığmıyorsa yazı puntosunu küçültür
function topbarBaslikSigdir(){
  const e=document.getElementById('topbarPageTitle');if(!e)return;
  const p=e.parentElement;
  e.style.fontSize='';e.style.textOverflow='clip';
  const av=p.clientWidth;
  if(!(av>40)){clearTimeout(topbarBaslikSigdir.__t);topbarBaslikSigdir.__t=setTimeout(topbarBaslikSigdir,120);return;}
  let px=parseFloat(getComputedStyle(e).fontSize)||17;
  const px0=px;
  let n=0;const gen=()=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect().width;};
  while(gen()>av-2&&px>9&&n++<60){px-=0.5;e.style.fontSize=px+'px';}
  if(!topbarBaslikSigdir.__r){topbarBaslikSigdir.__r=1;requestAnimationFrame(()=>{topbarBaslikSigdir.__r=0;if(document.getElementById('topbarPageTitle').parentElement.clientWidth!==av)topbarBaslikSigdir();});}
}
window.addEventListener('resize',()=>{try{const p=document.getElementById('topbar-page-name');if(p&&p.style.display!=='none')topbarBaslikSigdir();}catch(x){}});
function setTopbar(d,t=''){
  document.getElementById('backBtn').style.display=d?'flex':'none';
  document.getElementById('topbar-brand').style.display=d?'none':'block';
  document.getElementById('topbar-page-name').style.display=d?'block':'none';
  if(d)document.getElementById('topbarPageTitle').textContent=t;
  // Sağ taraf (Canlı + Ayarlar) sadece ana sayfalarda görünsün
  const sagTaraf=document.getElementById('topbar-sag');
  if(sagTaraf)sagTaraf.style.display=d?'none':'flex';
  if(d)topbarBaslikSigdir(); /* düğmeler gizlendikten sonra: önce dar alana göre küçülüp sonra büyüyordu */
}
function fabAction(){if(PAGE==='ogrenciler')openOgrenciModal();else if(PAGE==='siniflar')openSinifModal();else if(PAGE==='sinif-detay')openSinifOgrenci(CUR_SINIF);else if(PAGE==='ozel')ozelEkleBaslat();else if(PAGE==='odemeler')openOdemeModal();else openOgrenciModal();}

// Filtreler

window._ogSiraArr=[];
function setOgEgitmen(v){OG_EGITMEN=v;renderOgrenciler();}
function setOgSinif(v){OG_SINIF=v;setOgGruplu(true);}
function setOgGruplu(gruplu){
  OG_GRUPLU=gruplu;
  const gb=document.getElementById('og-sinif-sel');
  const tb=document.getElementById('btn-tumunu');
  const sr=document.getElementById('og-siralama-row');
  if(gb){gb.style.setProperty('background-color',gruplu?'var(--greenbg)':'var(--surface2)','important');gb.style.setProperty('color',gruplu?'var(--green)':'var(--text)','important');}
  if(tb){tb.style.background=gruplu?'var(--surface2)':'var(--greenbg)';tb.style.color=gruplu?'var(--text2)':'var(--green)';tb.style.border=gruplu?'1px solid var(--border2)':'1px solid #34d39966';tb.style.boxShadow=gruplu?'none':'0 3px 10px -3px #34d39970';}
  if(sr)sr.style.display=gruplu?'none':'flex';
  renderOgrenciler();
}
function setOgSiralama(tip){
  if(tip==='ad')OG_AD_TERS=(OG_SIRALAMA==='ad')?!OG_AD_TERS:false; // A-Z butonuna tekrar basınca Z-A
  OG_SIRALAMA=tip;
  if(tip==='pasif'&&OG_FILTER==='aktif')setOgrenciFilter('pasif'); // pasif sıralaması aktif listede anlamsız
  {const ab=document.getElementById('sir-ad');if(ab)ab.textContent=OG_AD_TERS?'↑ Z-A':'A-Z ↓';} /* ok: A-Z yukarıdan aşağı ↓ (Z'nin sağında), Z-A aşağıdan yukarı ↑ (Z'nin solunda) */
  ['ad','son','ilk','pasif'].forEach(t=>{
    const b=document.getElementById('sir-'+t);
    if(!b)return;
    b.classList.toggle('sir-act',tip===t);
    if(tip===t){b.style.background='var(--greenbg)';b.style.color='var(--green)';b.style.border='1px solid #34d39966';b.style.boxShadow='0 3px 10px -3px #34d39970';}
    else{b.style.background='var(--surface2)';b.style.color='var(--text2)';b.style.border='1px solid var(--border2)';b.style.boxShadow='none';}
  });
  renderOgrenciler();
}
function toggleOgGrupByIdx(gi){
  const ad=window._ogSiraArr[gi];
  if(ad===undefined)return;
  if(!window._ogGrupAcik)window._ogGrupAcik=new Set();
  if(window._ogGrupAcik.has(ad))window._ogGrupAcik.delete(ad);
  else window._ogGrupAcik.add(ad);
  renderOgrenciler();
  ogGrupUsteAl(gi,ad); // açılan grubun başlığı ekranın üstüne gelir (alttaki grup açılınca da)
}
function ogGrupUsteAl(gi,ad){
  try{
    if(!window._ogGrupAcik.has(ad)||!window.__kartUste)return;
    const h=document.querySelector('#ogrenci-list [onclick="toggleOgGrupByIdx('+gi+')"]');
    if(h)window.__kartUste(h);
  }catch(e){}
}
function toggleOgGrup(ad){
  if(!window._ogGrupAcik)window._ogGrupAcik=new Set();
  if(window._ogGrupAcik.has(ad))window._ogGrupAcik.delete(ad);
  else window._ogGrupAcik.add(ad);
  renderOgrenciler();
}
function setOgrenciFilter(f){OG_FILTER=f;OG_CINSIYET='hepsi';renderOgrenciler();}
function setOgDurumSel(d,c){OG_FILTER=d;OG_CINSIYET=c;renderOgrenciler();}
function setOgDurum(d){OG_FILTER=d;renderOgrenciler();}
function setOgCinsiyet(c){OG_CINSIYET=c;renderOgrenciler();}
function ogFiltreTemizle(){OG_FILTER='aktif';OG_CINSIYET='hepsi';OG_EGITMEN='hepsi';OG_SINIF='hepsi';OG_DANS='hepsi';renderOgrenciler();}
function ogOzetYaz(adet){
  const kutu=document.getElementById('og-ozet'),mt=document.getElementById('og-ozet-metin');if(!kutu||!mt)return;
  const varsayilan=OG_FILTER==='aktif'&&OG_CINSIYET==='hepsi'&&OG_EGITMEN==='hepsi'&&OG_SINIF==='hepsi'&&OG_DANS==='hepsi';
  if(varsayilan){kutu.style.display='none';return;}
  const p=[{aktif:t('filter_aktif'),pasif:t('og_seg_pasif')||t('filter_pasif'),dondu:t('donuk_kisa'),hepsi:t('tumu')||'Tümü'}[OG_FILTER]];
  if(OG_CINSIYET!=='hepsi')p.push(OG_CINSIYET==='k'?t('ot_kadin'):t('ot_erkek'));
  if(OG_EGITMEN!=='hepsi'){const e=S.egitmenler.find(x=>x.id===OG_EGITMEN);if(e)p.push(e.ad);}
  if(OG_SINIF!=='hepsi')p.push(OG_SINIF);
  if(OG_DANS!=='hepsi'&&typeof dansAd==='function')p.push(dansAdCevir(dansAd(OG_DANS)));
  mt.innerHTML=p.join(' · ')+' → <b style="color:var(--green);">'+adet+' '+t('og_adet_sfx')+'</b>';
  kutu.style.display='flex';
}
// Ders satırı (örn. '4 ders (0 paket + 4 manuel = toplam 4) · Bitiş: 23 Ara') sığmazsa puntosu küçülür; alt satıra geçmez
// Gizliyken çizilen yazı ölçülemez; içerik aynı kalırsa ekran açılınca yeniden de çizilmez. Görünür olduğu an, boyanmadan sığdırılır
var yaziTuru=0; // yazı tipi inince artar: yedek yazı tipiyle alınan ölçü geçersiz sayılır
var gorununce=typeof ResizeObserver==='function'?new ResizeObserver(l=>{l=l.filter(x=>x.target.offsetParent);l.forEach(x=>gorununce.unobserve(x.target));if(l.length)odemeSatirSigdir();}):null;
function odemeSatirSigdir(){
  // Eşzamanlı çalışır: içerik yeniden çizildiğinde ilk boyamadan ÖNCE sığdırılır (büyüyüp küçülme titremesi olmasın)
  document.querySelectorAll('.tek-satir-sigdir').forEach(el=>{
    if(!el.offsetParent){if(gorununce)gorununce.observe(el);return;}
    // Metin, genişlik ve son punto aynıysa baştan denemez (pırpır yasağı)
    const _tk=()=>el.textContent+'|'+el.clientWidth+'|'+el.style.fontSize+'|'+yaziTuru;
    if(el.__tk&&el.__tk===_tk())return;
    if(!el.dataset.f0)el.dataset.f0=parseFloat(getComputedStyle(el).fontSize)||11;
    let f=parseFloat(el.dataset.f0),g=0;
    if(el.style.fontSize!==f+'px')el.style.fontSize=f+'px';
    if(el.dataset.lhi===undefined)el.dataset.lhi=el.style.lineHeight||'';
    if(!el.dataset.lh0){var _lh=parseFloat(getComputedStyle(el).lineHeight);if(!(_lh>0))_lh=Math.round(f*1.3);el.dataset.lh0=_lh;}
    while(el.scrollWidth>el.clientWidth+0.5&&f>7&&g++<20){f-=0.5;el.style.fontSize=f+'px';}
    if(f<parseFloat(el.dataset.f0)&&parseFloat(el.dataset.lh0)>0)el.style.lineHeight=el.dataset.lh0+'px';else el.style.lineHeight=el.dataset.lhi;
    el.__tk=_tk();
  });
}
document.addEventListener('DOMContentLoaded',()=>{
  ['odeme-content','sinif-detay-content','ozel-list','pg-aylik-gelir','pg-gider-rapor','pg-sinif-detaylari'].forEach(id=>{
    const el=document.getElementById(id);
    if(el)new MutationObserver(()=>{try{odemeSatirSigdir();}catch(e){}}).observe(el,{childList:true,subtree:true});
  });
});
window.addEventListener('resize',()=>{try{odemeSatirSigdir();}catch(e){}});
// Yazı tipi geç inerse (ilk açılış) yedek yazı tipiyle alınan ölçü yanlış kalıp yazı kesiliyordu: inince bir kez daha
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>{yaziTuru++;try{odemeSatirSigdir();}catch(e){}});
function toggleOdemeSinif(id){try{setTimeout(odemeSatirSigdir,30);}catch(e){}if(ODEME_ACIK.has(id))ODEME_ACIK.delete(id);else ODEME_ACIK.add(id);const body=document.getElementById('odeme-body-'+id),chev=document.getElementById('odeme-chev-'+id);if(!body||!chev)return;const a=ODEME_ACIK.has(id);body.classList.toggle('open',a);chev.classList.toggle('open',a);}
function toggleGiderKart(id){if(GIDER_RAPOR_ACIK.has(id))GIDER_RAPOR_ACIK.delete(id);else GIDER_RAPOR_ACIK.add(id);const body=document.getElementById('gr-body-'+id),chev=document.getElementById('gr-chev-'+id);if(!body||!chev)return;const a=GIDER_RAPOR_ACIK.has(id);body.classList.toggle('open',a);chev.classList.toggle('open',a);}
// Aylık Gelir: ayın sınıfları güne (Pazartesi → Pazar), sonra saate, sonra ada göre; günü bilinmeyen en sonda
function gelirSinifSirala(gruplar){
  const sira=ad=>{const si=S.siniflar.find(x=>x.ad===ad)||{},g=SINIF_GUNLER.indexOf(si.gun);return [g<0?99:g,saatSiraDegeri(si.saat)];};
  return Object.entries(gruplar).map(x=>[x,sira(x[0])]).sort((a,b)=>a[1][0]-b[1][0]||a[1][1]-b[1][1]||a[0][0].localeCompare(b[0][0],'tr')).map(x=>x[0]);
}
function toggleGelirSinif(id){
  if(GELIR_ACIK.has(id))GELIR_ACIK.delete(id);
  else GELIR_ACIK.add(id);
  renderGelir();
}
function toggleGelirAy(key){if(GELIR_ACIK.has(key))GELIR_ACIK.delete(key);else GELIR_ACIK.add(key);const el=document.getElementById('gelir-detay-'+key);if(el){el.classList.toggle('open',GELIR_ACIK.has(key));const hd=el.previousElementSibling,cv=hd&&hd.querySelector('.chev-btn');if(cv)cv.style.transform=GELIR_ACIK.has(key)?'rotate(90deg)':'rotate(0deg)';}}

// ── WhatsApp şablon sistemi ────────────────────────────
const WA_VARSAYILAN={
  doldu:`Merhaba {ad}, {sinif} ders paketinizin süresi dolmuştur. Devam etmek için yenileme yapabilirsiniz 🎶`,
  yakin:`Merhaba {ad}, {sinif} ders paketiniz {gun} gün içinde dolacak. Yenileme için uygun bir zaman belirleyelim 🎶`,
  hatirla:`Merhaba {ad}, {sinif} ders paketiniz {gun} gün içinde doluyor. Hatırlatmak istedik 🎶`,
  genel:`Merhaba {ad}, Can & Irina Studio'dan yazıyoruz 🎶`,
  kampanya:`Merhaba {ad}, Can & Irina Studio'dan yazıyoruz 🎶`
};
let WA_SABLON={...WA_VARSAYILAN};

async function waSablonYukle(){
  // Önce Firestore'dan dene (tüm cihazlarda ortak)
  try{
    const snap=await db.collection('ayarlar').doc('waSablon').get();
    if(snap.exists){
      WA_SABLON={...WA_VARSAYILAN,...snap.data()};
      localStorage.setItem('wa_sablon',JSON.stringify(WA_SABLON)); // yerel önbelleği de güncelle
    }else{
      // Firestore'da yok — bu cihazda daha önce özelleştirilmiş mi bak, varsa Firestore'a taşı
      let yerel=null;
      try{const k=localStorage.getItem('wa_sablon');if(k)yerel=JSON.parse(k);}catch(e){}
      if(yerel){
        WA_SABLON={...WA_VARSAYILAN,...yerel};
        try{await db.collection('ayarlar').doc('waSablon').set(WA_SABLON);}catch(e){}
      }
    }
  }catch(e){
    // Firestore'a erişilemedi — yerel önbelleğe düş
    try{const k=localStorage.getItem('wa_sablon');if(k)WA_SABLON={...WA_VARSAYILAN,...JSON.parse(k)};}catch(e2){}
  }
  // Ayarlar sayfasındaki alanları doldur
  const el=id=>document.getElementById(id);
  if(el('wa-tpl-doldu'))el('wa-tpl-doldu').value=WA_SABLON.doldu;
  if(el('wa-tpl-yakın'))el('wa-tpl-yakın').value=WA_SABLON.yakin;
  if(el('wa-tpl-hatirla'))el('wa-tpl-hatirla').value=WA_SABLON.hatirla;
  if(el('wa-tpl-genel'))el('wa-tpl-genel').value=WA_SABLON.genel;
  if(el('wa-tpl-kampanya'))el('wa-tpl-kampanya').value=WA_SABLON.kampanya;
}
function openWaSablonModal(){
  waSablonYukle();
  openModal('m-wa-sablon');
}
async function waSablonKaydet(){
  WA_SABLON.doldu=document.getElementById('wa-tpl-doldu').value||WA_VARSAYILAN.doldu;
  WA_SABLON.yakin=document.getElementById('wa-tpl-yakın').value||WA_VARSAYILAN.yakin;
  WA_SABLON.hatirla=document.getElementById('wa-tpl-hatirla').value||WA_VARSAYILAN.hatirla;
  WA_SABLON.genel=document.getElementById('wa-tpl-genel').value||WA_VARSAYILAN.genel;
  WA_SABLON.kampanya=document.getElementById('wa-tpl-kampanya').value||WA_VARSAYILAN.kampanya;
  const btn=event.target;const org=btn.textContent;
  btn.textContent=t('yedek_hazirlaniyor');
  try{
    await db.collection('ayarlar').doc('waSablon').set(WA_SABLON);
    localStorage.setItem('wa_sablon',JSON.stringify(WA_SABLON)); // yerel önbellek, çevrimdışı hız için
    btn.textContent='✓ '+t('kaydedildi');
    btn.style.background='var(--greenbg)';btn.style.color='var(--green)';btn.style.border='1px solid #34d39930';
  }catch(e){
    btn.textContent='✕ Hata';btn.style.background='var(--accentbg)';btn.style.color='var(--accent)';
  }
  setTimeout(()=>{btn.textContent=org;btn.style.background='';btn.style.color='';btn.style.border='';},1800);
}
function waReplaceVars(tpl,ad,sinif,gun){
  return tpl.replace(/\{ad\}/g,ad).replace(/\{sinif\}/g,sinif||'').replace(/\{gun\}/g,gun!=null?gun:'');
}

// WhatsApp
function telGecerliMi(tel){
  if(!tel)return false;
  const c=String(tel).replace(/\D/g,'');
  return c.length>=5;
}
function waLink(tel,msg){const c=tel.replace(/\D/g,'');const n=c.startsWith('0')?'90'+c.slice(1):c.startsWith('90')?c:'90'+c;return'https://wa.me/'+n+'?text='+encodeURIComponent(msg);}
function waNumaraUyari(tel){
  const mesaj=tel?t('wa_format_gecersiz')+' ('+tel+')':t('wa_numara_yok');
  alert(mesaj);
}
function waBtnAlert(tel,ad,si,dl){
  const tpl=dl<=0?WA_SABLON.doldu:dl<=3?WA_SABLON.yakin:WA_SABLON.hatirla;
  const msg=waReplaceVars(tpl,ad,si,dl);
  return waBR(tel,msg);
}
function waBtnG(tel,ad){return waBR(tel,waReplaceVars(WA_SABLON.genel,ad,'',''));}
function waHtmlEsc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function waTikla(btn){
  const tel=btn.getAttribute('data-tel')||'';
  const msg=btn.getAttribute('data-msg')||'';
  if(telGecerliMi(tel)){
    window.open(waLink(tel,msg),'_blank');
  }else{
    waNumaraUyari(tel);
  }
}
function waBR(tel,msg){
  const gecerli=telGecerliMi(tel);
  return `<button class="wa-btn${gecerli?'':' wa-btn-devre-disi'}" data-tel="${waHtmlEsc(tel||'')}" data-msg="${waHtmlEsc(msg||'')}" onclick="waTikla(this)"><svg width="13" height="13" viewBox="0 0 24 24" fill="${gecerli?'#25D366':'#5c5a78'}"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.125.554 4.12 1.524 5.847L.057 23.57l5.938-1.56C7.68 22.949 9.765 23.5 12 23.5 18.627 23.5 24 18.127 24 11.5S18.627 0 12 0zm0 21.5c-1.944 0-3.752-.545-5.28-1.484l-.379-.225-3.523.927.94-3.433-.246-.392A9.469 9.469 0 012.5 11.5C2.5 6.253 6.753 2 12 2s9.5 4.253 9.5 9.5S17.247 21.5 12 21.5z"/></svg>WA</button>`;
}
function waBtnPopup(tel,ad,sinif,gun,startKey){
  const gecerli=telGecerliMi(tel);
  return `<button class="wa-btn${gecerli?'':' wa-btn-devre-disi'}" data-tel="${waHtmlEsc(tel||'')}" data-ad="${waHtmlEsc(ad||'')}" data-sinif="${waHtmlEsc(sinif||'')}" data-gun="${waHtmlEsc(gun!=null?gun:'')}" data-start="${waHtmlEsc(startKey||'genel')}" onclick="waPopupAcBtn(this)"><svg width="13" height="13" viewBox="0 0 24 24" fill="${gecerli?'#25D366':'#5c5a78'}"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.125.554 4.12 1.524 5.847L.057 23.57l5.938-1.56C7.68 22.949 9.765 23.5 12 23.5 18.627 23.5 24 18.127 24 11.5S18.627 0 12 0zm0 21.5c-1.944 0-3.752-.545-5.28-1.484l-.379-.225-3.523.927.94-3.433-.246-.392A9.469 9.469 0 012.5 11.5C2.5 6.253 6.753 2 12 2s9.5 4.253 9.5 9.5S17.247 21.5 12 21.5z"/></svg>WA</button>`;
}
let WA_POPUP_TEL='',WA_POPUP_AD='',WA_POPUP_SINIF='',WA_POPUP_GUN='';
function waPopupAcBtn(btn){
  const tel=btn.getAttribute('data-tel')||'';
  const ad=btn.getAttribute('data-ad')||'';
  const sinif=btn.getAttribute('data-sinif')||'';
  const gun=btn.getAttribute('data-gun')||'';
  const startKey=btn.getAttribute('data-start')||'genel';
  if(!telGecerliMi(tel)){waNumaraUyari(tel);return;}
  waPopupAc(tel,ad,sinif,gun,startKey);
}
function waPopupAc(tel,ad,sinif,gun,startKey){
  WA_POPUP_TEL=tel||'';WA_POPUP_AD=ad||'';WA_POPUP_SINIF=sinif||'';WA_POPUP_GUN=gun!=null?gun:'';
  document.getElementById('wa-popup-kime').textContent=ad||'';
  waPopupSablonSec(startKey||'genel');
  // Kampanya (pasif öğrenci) mesajında diğer şablon sekmeleri gösterilmez
  const tabsEl=document.getElementById('wa-popup-tabs');if(tabsEl)tabsEl.style.display=(startKey==='kampanya')?'none':'';
  openModal('m-wa-popup');
}
function waPopupSablonSec(key){
  document.querySelectorAll('#wa-popup-tabs .tab-btn').forEach(b=>b.classList.toggle('active',b.getAttribute('data-key')===key));
  const tpl=WA_SABLON[key]||WA_SABLON.genel;
  document.getElementById('wa-popup-metin').value=waReplaceVars(tpl,WA_POPUP_AD,WA_POPUP_SINIF,WA_POPUP_GUN);
}
function waPopupGonder(){
  const msg=document.getElementById('wa-popup-metin').value;
  if(!telGecerliMi(WA_POPUP_TEL)){waNumaraUyari(WA_POPUP_TEL);return;}
  window.open(waLink(WA_POPUP_TEL,msg),'_blank');
  closeModal('m-wa-popup');
}

// ── DRAWER ────────────────────────────────────────────
// Yarışma uygulamasına aktif öğrenci listesini "köprü" olarak aktarır (aynı adreste çalıştıkları için localStorage paylaşılabiliyor)
function yarismayaAc(){
  try{
    // Öğrenciler hangi şube(ler)de? (sınıf kaydı olduğu şubeler + öğrenciye atanmış şubeler). Tüm şubelerin öğrencileri alınır; süzme yarışma ekranında yapılır.
    const cok=typeof subeAktifMi==='function'&&subeAktifMi();
    const varsayilan=cok?subeVarsayilanId():null;
    const hamSiniflar=(typeof S_RAW!=='undefined'&&S_RAW.siniflar)?S_RAW.siniflar:S.siniflar;
    const hamOgr=(typeof S_RAW!=='undefined'&&S_RAW.ogrenciler)?S_RAW.ogrenciler:S.ogrenciler;
    const subeMap={};
    if(cok){
      hamSiniflar.filter(si=>(si.durum||'aktif')!=='pasif').forEach(si=>{const sid=si.subeId||varsayilan;(si.kayitlar||[]).forEach(k=>{(subeMap[k.ogrenciId]=subeMap[k.ogrenciId]||new Set()).add(sid);});});
    }
    const gor=new Set();
    const liste=hamOgr
      .filter(ogSayilanAktifMi)
      .filter(o=>{if(gor.has(o.id))return false;gor.add(o.id);return true;})
      .map(o=>{
        const set=new Set(subeMap[o.id]||[]);
        if(cok){(Array.isArray(o.subeIds)?o.subeIds:[]).forEach(x=>set.add(x));if(!set.size)set.add(varsayilan);}
        return {isim:(o.ad+' '+(o.soyad||'')).trim(),cinsiyet:o.cinsiyet==='e'?'E':'K',subeler:[...set]};
      })
      .sort((a,b)=>a.isim.localeCompare(b.isim,'tr'));
    localStorage.setItem('canira_ogrenci_listesi',JSON.stringify(liste));
    localStorage.setItem('canira_subeler',JSON.stringify(cok?SUBE.liste:[]));
    localStorage.setItem('canira_sube_aktif',cok?SUBE.aktif:'');
  }catch(e){/* köprü veri yazılamazsa sessizce geç, yarışma uygulaması yine de manuel girişle çalışır */}
  // Menü açık kalır: Jack & Jill yeni sekmede açılır, geri dönünce hamburger menü yerinde durur (Fatih 21 Aralık 00:08)
  window.open('./yarisma.html','_blank');
}
function drawerAc(){
  try{const b=document.getElementById('drawerBtnOnayAyar');if(b)b.style.display=onayAyarYetkili()?'block':'none';}catch(e){}
  document.getElementById('drawer').classList.add('open');
  try{if(window.__sigdirHepsi)window.__sigdirHepsi();}catch(e){}
  document.getElementById('drawerOverlay').classList.add('open');
  document.body.style.overflow='hidden';
  waSablonYukle();
  renderTemaGrid();
}
// Menüden bir ekran/pencere açılınca, o kapanınca hamburger menüye geri dönülür
let _DRAWER_FLAG=0,_SAYFA_DRAWER=false;const _MODAL_DRAWER=new Set();
function drawerSayfaAc(p,btn){
  goTo(p,null);
  if(p==='kayit-taslak')renderKayitAdmin();
  let b=(btn&&btn.textContent||p).trim();
  setTopbar(true,b);
  _SAYFA_DRAWER=true;_DRAWER_FLAG=0;
  {const f=document.getElementById('mainFab');if(f)f.style.display='none';}
}
function drawerKapat(manuel){
  if(manuel!==true&&document.getElementById('drawer').classList.contains('open'))_DRAWER_FLAG=Date.now();
  document.getElementById('drawer').classList.remove('open');
  document.getElementById('drawerOverlay').classList.remove('open');
  document.body.style.overflow='';
}
function accToggle(id){
  const body=document.getElementById(id);
  const arr=document.getElementById('arr-'+id);
  if(!body)return;
  const acik=body.classList.toggle('open');
  if(arr)arr.classList.toggle('open',acik);
  if(acik&&id==='acc-yedek'&&typeof yedekDurumYukle==='function')yedekDurumYukle();
  if(acik&&id==='acc-guvenlik'){if(typeof benimAdimiDoldur==='function')benimAdimiDoldur();if(typeof kullaniciListele==='function')kullaniciListele();}
}
// ── KAYIT FORMU (yönetim) ─────────────────────────────
const KAYIT_VARSAYILAN={
  surum:1,
  aydinlatma:{baslik:'Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni',metin:'Veri sorumlusu: Can & Irina Studio (şahıs işletmesi). Adres: Acıbadem, Fatih Sk. Alkan İş Merkezi No:6 Kat:2 Kısım:26, 34718 Kadıköy/İstanbul. E-posta: gayesidaryigit@gmail.com\n\nİşlenen kişisel veriler: Kimlik bilgileri (ad-soyad, doğum tarihi, cinsiyet); iletişim bilgileri (telefon, e-posta, acil durum iletişim bilgisi); öğrenci 18 yaşından küçükse veli/vasi bilgileri; ders, devam ve ödeme kayıtları; dansa engel olabilecek bir sağlık durumu veya sakatlığa ilişkin öğrencinin kendi beyanı; rıza verilmişse fotoğraf ve video kayıtları; bu formun gönderilmesi sırasında IP adresi, cihaz/tarayıcı bilgileri ve gönderim zamanı.\n\nİşleme amaçları: Kayıt işlemlerinin yapılması ve derslerin organize edilmesi; ders, devam ve ödeme takibi; ders duyurularının ve gerekli bilgilendirmelerin iletilmesi; ders güvenliğinin sağlanması; verilen onayların ispatı ve formun güvenliği; yasal yükümlülüklerin yerine getirilmesi.\n\nHukuki sebepler (KVKK m.5/2 ve m.6): Sözleşmenin kurulması veya ifası; hukuki yükümlülüğün yerine getirilmesi; bir hakkın tesisi, kullanılması veya korunması; meşru menfaat (IP adresi ve cihaz bilgisi, onayların ispatı ve güvenlik amacıyla). Sağlık durumuna ilişkin beyan ile fotoğraf/video paylaşımı için ayrıca açık rıza. Ders duyuruları ve ders/ödeme bilgilendirmeleri kayıt ilişkisinin gereğidir; stüdyo reklam veya kampanya amaçlı ileti göndermez.\n\nToplama yöntemi: Veriler bu kayıt formu ile, sözlü veya yazılı beyanla ve ders/ödeme süreçleri sırasında toplanır.\n\nAktarım: Kişisel veriler, yasal yükümlülükler çerçevesinde yetkili kamu kurum ve kuruluşlarına aktarılabilir. Verilerin saklandığı yazılım ve barındırma hizmetleri (Google / Firebase) yurt dışındaki sunucularda yer alabilir; yurt dışına aktarım KVKK m.9\'a uygun şekilde ve gerekli önlemler alınarak yapılır. Veriler bunun dışında üçüncü kişilerle paylaşılmaz.\n\nSaklama süreleri: Kimlik, iletişim, ders ve ödeme kayıtları ile IP/cihaz ve onay kayıtları, öğrencilik ilişkisinin sona ermesinden itibaren 5 yıl saklanır; sağlık durumuna ilişkin beyan öğrencilik sona erince silinir; fotoğraf ve video paylaşımları rıza geri alınana kadar tutulur; onaylanmayan veya reddedilen başvurular 1 yıl saklanır. Süresi dolan veriler en geç 6 ayda bir periyodik olarak silinir, yok edilir veya anonim hale getirilir.\n\nHaklarınız: KVKK m.11 uyarınca verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, aktarılan üçüncü kişileri öğrenme, eksik veya yanlış verilerin düzeltilmesini, silinmesini veya yok edilmesini isteme, itiraz etme ve zarar halinde tazminat talep etme haklarına sahipsiniz. Başvurularınızı gayesidaryigit@gmail.com adresine iletebilirsiniz; başvurular en geç 30 gün içinde sonuçlandırılır.'},
  rizalar:[
    {id:'iletisim',baslik:'İletişim İzni (Açık Rıza)',metin:'Ders duyuruları dışındaki tanıtım, kampanya ve etkinlik bilgilendirmelerinin telefon/WhatsApp/e-posta ile tarafıma iletilmesine açık rıza veriyorum. Rızamı dilediğim zaman geri alabileceğimi biliyorum.',kutu:'İletişim izni için açık rıza veriyorum.',aktif:false},
    {id:'gorsel',baslik:'Fotoğraf ve Video Paylaşımına İlişkin Açık Rıza Beyanı',metin:'Can & Irina Studio tarafından dersler veya stüdyo etkinlikleri sırasında çekilen, öğrencinin fotoğrafını ve/veya görüntüsünü içeren fotoğraf ve videoların; stüdyonun kendisine ait Instagram hesabı ve diğer sosyal medya hesaplarında, stüdyonun faaliyetlerini, derslerini ve çalışmalarını tanıtmak amacıyla paylaşılmasına ilişkin açık rızamla onay veriyorum.\n\nStüdyo içinde çekilen fotoğraf/video, tanıtım amaçlı kullanılabilir (istemeyen öğrenciler bunu kayıt sırasında belirtebilir).\n\nVerilen açık rıza, stüdyoya yazılı bildirimde bulunularak her zaman geri alınabilir. Geri alma bildirimi sonrasında yeni paylaşım yapılmaz ve stüdyonun kontrolündeki hesaplarda bulunan içeriklerin kaldırılması için işlem yapılır.',kutu:'Fotoğraf ve video paylaşımına açık rıza veriyorum.',aktif:true}
  ],
  kurallar:{baslik:'Bilgilendirme',metin:'1. Öğrenci, katılmadığı dersin hakkını kaybeder; telafi dersi verilmez.\n2. Ödenen ücretler hiçbir koşulda iade edilmez.\n3. Derslere kıyafet temizliğine ve kişisel koku konusuna dikkat ederek gelinmelidir.\n4. Derslere zamanında katılım önemlidir; geç kalan öğrenciler dersin akışını bozmamak için eğitmenin yönlendirmesine uymalıdır.\n5. Sağlık durumu, sakatlık veya fiziksel kısıtlama varsa kayıt sırasında stüdyoya bildirilmelidir.\n6. İletişim bilgilerinde (telefon, adres vb.) değişiklik olması durumunda stüdyoya bilgi verilmelidir.\n7. Kayıt, belirtilen dönem/paket için geçerlidir; dondurma veya iptal talepleri yönetime iletilmelidir.'},
  veli:{metin:'18 yaşından küçük öğrencinin velisi/vasisi olduğumu, yukarıdaki aydınlatma metnini ve bilgilendirmeleri okuduğumu ve öğrencinin kaydına izin verdiğimi beyan ederim.'}
};
let KAYIT_DATA={basvurular:[],linkler:[],metin:null};
// ── Form metinleri: çeviri (EN/RU) ──
const KAYIT_CEVIRI_VARSAYILAN={
en:{
ayd_baslik:'Privacy Notice on the Processing of Personal Data',
ayd_metin:'Data controller: Can & Irina Studio (sole proprietorship). Address: Acıbadem, Fatih Sk. Alkan İş Merkezi No:6 Kat:2 Kısım:26, 34718 Kadıköy/İstanbul. E-mail: gayesidaryigit@gmail.com\n\nPersonal data processed: Identity details (full name, date of birth, gender); contact details (telephone, e-mail, emergency contact); if the student is under 18, parent/guardian details; class, attendance and payment records; the student’s own statement of any health condition or injury that may affect dancing; photographs and videos, where consent has been given; and, when this form is submitted, the IP address, device/browser information and time of submission.\n\nPurposes of processing: Carrying out registration and organising classes; tracking classes, attendance and payments; sending class announcements and necessary notices; ensuring safety in classes; evidencing the consents given and securing the form; and complying with legal obligations.\n\nLegal bases (KVKK Articles 5/2 and 6): Establishment or performance of a contract; compliance with a legal obligation; establishment, exercise or protection of a right; and legitimate interests (for the IP address and device information, to evidence consents and for security). Explicit consent is additionally relied on for the health statement and for sharing photographs/videos. Class announcements and class/payment notices are part of the registration relationship; the studio does not send advertising or promotional messages.\n\nMethod of collection: Data is collected through this registration form, through oral or written statements, and during class and payment processes.\n\nTransfers: Personal data may be transferred to authorised public bodies and institutions where legally required. The software and hosting services that store the data (Google / Firebase) may be located on servers abroad; any transfer abroad is carried out in accordance with Article 9 of the KVKK and with the necessary safeguards. Otherwise, data is not shared with third parties.\n\nRetention periods: Identity, contact, class and payment records, as well as IP/device and consent records, are retained for 5 years after the student relationship ends; the health statement is deleted when the student relationship ends; photographs and videos that have been shared are kept until consent is withdrawn; applications that are not approved or are rejected are kept for 1 year. Data whose retention period has expired is deleted, destroyed or anonymised at periodic intervals of no more than 6 months.\n\nYour rights: Under Article 11 of the KVKK you have the right to learn whether your data is processed, to request information, to learn the purpose of processing and whether it is used accordingly, to learn the third parties to whom it is transferred, to request correction, deletion or destruction of incomplete or inaccurate data, to object, and to claim compensation for damage. You may send your requests to gayesidaryigit@gmail.com; requests are concluded within 30 days at the latest.',
r_iletisim_baslik:'Communication Consent (Explicit Consent)',
r_iletisim_metin:'I give my explicit consent to receive promotional, campaign and event information, other than class announcements, by phone/WhatsApp/e-mail. I understand that I may withdraw my consent at any time.',
r_iletisim_kutu:'I give my explicit consent to be contacted for these purposes.',
r_gorsel_baslik:'Explicit Consent Statement on Sharing Photographs and Videos',
r_gorsel_metin:'I give my explicit consent to photographs and videos showing the student’s photograph and/or image, taken by Can & Irina Studio during classes or studio events, being shared on the studio’s own Instagram account and other social media accounts for the purpose of promoting the studio’s activities, classes and work.\n\nPhotographs/videos taken inside the studio may be used for promotional purposes (students who do not wish this may say so at registration).\n\nThe explicit consent given may be withdrawn at any time by written notice to the studio. After a withdrawal notice, no new content will be shared, and steps will be taken to remove content on accounts under the studio’s control.',
r_gorsel_kutu:'I give my explicit consent to the sharing of photographs and videos.',
kur_baslik:'Information',
kur_metin:'1. A student who does not attend a class forfeits the right to that class; no make-up class is given.\n2. Fees paid are not refundable under any circumstances.\n3. Students must come to classes with attention to the cleanliness of their clothing and to personal odour.\n4. Punctuality is important; students who arrive late must follow the instructor’s directions so as not to disrupt the flow of the class.\n5. Any health condition, injury or physical limitation must be reported to the studio at the time of registration.\n6. The studio must be informed of any change in contact details (telephone, address, etc.).\n7. Registration is valid for the stated term/package; requests for freezing or cancellation must be submitted to the management.',
veli_metin:'I declare that I am the parent/legal guardian of the student, who is under 18, that I have read the privacy notice and the information above, and that I consent to the student’s registration.'},
ru:{
ayd_baslik:'Уведомление об обработке персональных данных',
ayd_metin:'Оператор персональных данных: Can & Irina Studio (индивидуальное предприятие). Адрес: Acıbadem, Fatih Sk. Alkan İş Merkezi No:6 Kat:2 Kısım:26, 34718 Kadıköy/İstanbul. Эл. почта: gayesidaryigit@gmail.com\n\nОбрабатываемые персональные данные: идентификационные данные (фамилия и имя, дата рождения, пол); контактные данные (телефон, адрес электронной почты, контакт для экстренной связи); если ученику нет 18 лет, данные родителя/законного представителя; данные о занятиях, посещаемости и платежах; собственное заявление ученика о состоянии здоровья или травме, которые могут мешать танцам; фотографии и видеозаписи (при наличии согласия); а также при отправке этой формы – IP-адрес, сведения об устройстве и браузере и время отправки.\n\nЦели обработки: оформление регистрации и организация занятий; учёт занятий, посещаемости и платежей; направление объявлений о занятиях и необходимых уведомлений; обеспечение безопасности на занятиях; подтверждение данных согласий и защита формы; исполнение требований законодательства.\n\nПравовые основания (статьи 5/2 и 6 Закона KVKK): заключение или исполнение договора; исполнение юридической обязанности; установление, осуществление или защита права; законные интересы (в отношении IP-адреса и данных об устройстве – для подтверждения согласий и в целях безопасности). Для заявления о состоянии здоровья и для публикации фотографий и видеозаписей дополнительно требуется явное согласие. Объявления о занятиях и уведомления о занятиях и платежах являются частью отношений по регистрации; студия не рассылает рекламных сообщений.\n\nСпособ сбора: данные собираются через эту регистрационную форму, из устных или письменных заявлений, а также в ходе процессов проведения занятий и оплаты.\n\nПередача данных: персональные данные могут передаваться уполномоченным государственным органам в случаях, предусмотренных законом. Программное обеспечение и хостинг, в которых хранятся данные (Google / Firebase), могут находиться на серверах за пределами Турции; передача за границу осуществляется в соответствии со статьёй 9 Закона KVKK и с принятием необходимых мер. В остальных случаях данные третьим лицам не передаются.\n\nСроки хранения: идентификационные и контактные данные, данные о занятиях и платежах, а также записи об IP-адресе, устройстве и согласиях хранятся 5 лет после прекращения отношений с учеником; заявление о состоянии здоровья удаляется по окончании этих отношений; опубликованные фотографии и видео хранятся до отзыва согласия; неодобренные или отклонённые заявки хранятся 1 год. Данные, срок хранения которых истёк, удаляются, уничтожаются или обезличиваются периодически, не реже одного раза в 6 месяцев.\n\nВаши права: в соответствии со статьёй 11 Закона KVKK вы вправе узнать, обрабатываются ли ваши данные, запросить информацию, узнать цель обработки и использование данных по назначению, узнать третьих лиц, которым передаются данные, требовать исправления, удаления или уничтожения неполных или неточных данных, возражать против обработки и требовать возмещения ущерба. Обращения можно направлять на адрес gayesidaryigit@gmail.com; они рассматриваются не позднее чем в течение 30 дней.',
r_iletisim_baslik:'Согласие на связь (явное согласие)',
r_iletisim_metin:'Даю явное согласие на получение рекламной информации, информации об акциях и мероприятиях (помимо объявлений о занятиях) по телефону/WhatsApp/электронной почте. Мне известно, что я могу отозвать согласие в любое время.',
r_iletisim_kutu:'Даю явное согласие на связь с этой целью.',
r_gorsel_baslik:'Явное согласие на публикацию фотографий и видеозаписей',
r_gorsel_metin:'Я даю явное согласие на публикацию фотографий и видеозаписей с моим изображением, сделанных Can & Irina Studio во время занятий или мероприятий студии, на официальной странице студии в Instagram и в других её аккаунтах в социальных сетях в целях продвижения деятельности, занятий и работы студии.\n\nФотографии и видеозаписи, сделанные в студии, могут использоваться в рекламных целях (ученики, не желающие этого, могут сообщить об этом при регистрации).\n\nДанное явное согласие может быть в любой момент отозвано путём письменного уведомления студии. После получения уведомления об отзыве новые публикации не производятся, и принимаются меры для удаления материалов с аккаунтов, находящихся под контролем студии.',
r_gorsel_kutu:'Я даю явное согласие на публикацию фотографий и видеозаписей.',
kur_baslik:'Информация',
kur_metin:'1. Ученик, не посетивший занятие, теряет право на него; отработка пропущенного занятия не предоставляется.\n2. Уплаченные суммы ни при каких условиях не возвращаются.\n3. На занятия следует приходить, соблюдая чистоту одежды и личную гигиену (в том числе в отношении запаха).\n4. Своевременное посещение занятий важно; опоздавшие ученики должны следовать указаниям преподавателя, чтобы не нарушать ход занятия.\n5. О состоянии здоровья, травмах или физических ограничениях необходимо сообщить студии при регистрации.\n6. В случае изменения контактных данных (телефон, адрес и т. д.) необходимо сообщить об этом студии.\n7. Регистрация действительна на указанный период/пакет; запросы на заморозку или отмену направляются администрации.',
veli_metin:'Заявляю, что являюсь родителем/законным представителем ученика, которому нет 18 лет, что ознакомился(лась) с приведёнными выше уведомлением о персональных данных и информацией и даю согласие на регистрацию ученика.'}
};
const KAYIT_DILLER=[['tr','Türkçe'],['en','English'],['ru','Русский']];
let KAYIT_DIL='tr',KAYIT_ONAY={},KAYIT_CEVIRI_YUKLU={};
// Türkçe metnin düz anahtar haritası (alan değerlerinden)
function kayitTrAnahtar(m){
  const k={ayd_baslik:m.aydinlatma.baslik,ayd_metin:m.aydinlatma.metin,kur_baslik:m.kurallar.baslik,kur_metin:m.kurallar.metin,veli_metin:(m.veli&&m.veli.metin)||''};
  (m.rizalar||[]).forEach(r=>{k['r_'+r.id+'_baslik']=r.baslik;k['r_'+r.id+'_metin']=r.metin;k['r_'+r.id+'_kutu']=r.kutu;});
  return k;
}
const KAYIT_ETIKET={ayd_baslik:'Aydınlatma başlığı',ayd_metin:'Aydınlatma metni',kur_baslik:'Kurallar başlığı',kur_metin:'Kurallar',veli_metin:'Veli/vasi beyanı'};
function kayitEtiket(a){if(KAYIT_ETIKET[a])return KAYIT_ETIKET[a];const mm=a.match(/^r_(.+)_(baslik|metin|kutu)$/);return mm?('Rıza ('+mm[1]+') '+({baslik:'başlığı',metin:'metni',kutu:'onay kutusu yazısı'})[mm[2]]):a;}
function kayitCeviriDeger(dil,a,trDeger){
  const st=(((KAYIT_DATA.metinTaslak||KAYIT_DATA.metin)||{}).ceviri||{})[dil]||{};
  if(st[a])return st[a];
  const dv=(KAYIT_CEVIRI_VARSAYILAN[dil]||{})[a],dtr=kayitTrAnahtar(KAYIT_VARSAYILAN)[a];
  if(dv&&dtr===trDeger)return {m:dv,k:dtr};
  return {m:'',k:''};
}
function kayitDilSec(d){KAYIT_DIL=d;KAYIT_DILLER.forEach(([k])=>{const p=document.getElementById('kf-pane-'+k),b=document.getElementById('kf-tab-'+k);if(p)p.style.display=k===d?'block':'none';if(b){b.classList.toggle('btn-accent',k===d);b.classList.toggle('b-ok',k===d);b.classList.toggle('b-nt',k!==d);}});} /* b-ok/b-nt: ortak düğme rengi; yalnız btn-accent değişince seçili düğme eski renginde kalıyordu */
function kayitCevirePaneHtml(dil,m){
  const tr=kayitTrAnahtar(m);KAYIT_CEVIRI_YUKLU[dil]={};
  const bolumler=[['Aydınlatma metni',['ayd_baslik','ayd_metin']],...(m.rizalar||[]).map(r=>['Açık rıza: '+r.id,['r_'+r.id+'_baslik','r_'+r.id+'_metin','r_'+r.id+'_kutu']]),['Stüdyo kuralları',['kur_baslik','kur_metin']],['Veli/vasi beyanı',['veli_metin']]];
  let h=`<div style="font-size:12px;color:var(--text2);margin:6px 0 8px;">Türkçe metni güncelleyince çeviri otomatik yapılmaz. <b>📋 Çeviri için kopyala</b> ile Türkçe metni kopyalayıp Claude'a yapıştırın, size verdiği JSON'u <b>📥 İçe aktar</b> ile buraya yapıştırın. Türkçe metin değiştiğinde çevirisi eski kalan bölümler formda <b>Türkçe</b> gösterilir (yanlış çeviri gösterilmez).</div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;"><button class="btn btn-sm" onclick="kayitCeviriKopyala()">📋 Çeviri için kopyala</button><button class="btn btn-sm" onclick="kayitCeviriIceAktarAc('${dil}')">📥 İçe aktar</button><button class="btn btn-sm" onclick="kayitCeviriGuncelSay('${dil}')">✔ Çeviriyi güncel say</button></div>
  <div id="kf-ice-${dil}" style="display:none;margin-bottom:8px;"><textarea id="kf-ice-ta-${dil}" class="input" rows="5" placeholder='{"en":{"ayd_baslik":"…"},"ru":{…}}'></textarea><button class="btn btn-accent btn-sm" style="margin-top:6px;" onclick="kayitCeviriIceAktar()">Uygula</button></div>`;
  bolumler.forEach(([ad,keys])=>{
    const dur=keys.map(a=>{const c=kayitCeviriDeger(dil,a,tr[a]);KAYIT_CEVIRI_YUKLU[dil][a]=c;return !tr[a]||(c.m&&c.k===tr[a])?'ok':(c.m?'eski':'yok');});
    const durum=dur.every(x=>x==='ok')?'<span style="color:#34d399;">✔ güncel</span>':dur.includes('eski')?'<span style="color:#fbbf24;">⚠ Türkçe değişti — formda Türkçe gösterilir</span>':'<span style="color:var(--text3);">— çeviri yok, formda Türkçe gösterilir</span>';
    h+=`<div style="margin-top:10px;padding:10px;border:1px solid #d9ac5240;border-radius:8px;"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;"><b>${_kEsc(ad)}</b><span>${durum}</span></div>`;
    keys.forEach(a=>{
      const c=KAYIT_CEVIRI_YUKLU[dil][a];const satir=a.endsWith('_metin');
      h+=`<label style="display:block;font-size:11px;color:var(--text3);margin:8px 0 2px;">${_kEsc(kayitEtiket(a))} — Türkçesi</label><div style="font-size:12px;color:var(--text2);white-space:pre-line;max-height:90px;overflow:auto;background:var(--surface);border-radius:6px;padding:6px 8px;">${_kEsc(tr[a]||'—')}</div>
      <label style="display:block;font-size:11px;color:var(--text3);margin:6px 0 2px;">${_kEsc(kayitEtiket(a))} — ${dil==='en'?'English':'Русский'}</label>${satir?`<textarea id="kc-${dil}-${a}" class="input" rows="6" style="width:100%;resize:vertical;">${_kEsc(c.m)}</textarea>`:`<input id="kc-${dil}-${a}" class="input" value="${_kEsc(c.m)}">`}`;
    });
    h+='</div>';
  });
  return h;
}
function kayitCeviriGuncelSay(dil){KAYIT_ONAY[dil]=true;showToast('Kaydettiğinizde '+dil.toUpperCase()+' çevirisi güncel sayılacak.');}
function kayitMetinAlanlariOku(){
  const g=id=>{const e=document.getElementById(id);return e?e.value.trim():'';};
  const rizalar=KAYIT_VARSAYILAN.rizalar.map((r,i)=>({id:r.id,baslik:g('kf-r'+i+'-baslik'),metin:g('kf-r'+i+'-metin'),kutu:g('kf-r'+i+'-kutu'),aktif:!!(document.getElementById('kf-r'+i+'-aktif')||{}).checked}));
  return {aydinlatma:{baslik:g('kf-aydinlatma-baslik'),metin:g('kf-aydinlatma-metin')},rizalar,kurallar:{baslik:g('kf-kurallar-baslik'),metin:g('kf-kurallar-metin')},veli:{metin:g('kf-veli-metin')}};
}
function kayitCeviriKopyala(){
  const m=kayitMetinAlanlariOku(),tr=kayitTrAnahtar(m);Object.keys(tr).forEach(a=>{if(!tr[a])delete tr[a];});
  const metin='Aşağıdaki öğrenci kayıt formu metinlerini İngilizce (en) ve Rusça (ru) çevir. Çeviriler kaliteli, doğal ve hukuki metne uygun olsun; anahtar adlarını aynen koru. Yanıtı yalnızca şu biçimde tek bir JSON olarak ver: {"en":{anahtar:çeviri,…},"ru":{anahtar:çeviri,…}}\n\n'+JSON.stringify(tr,null,1);
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(metin).then(()=>showToast('Kopyalandı. Claude\'a yapıştırın.'),()=>girdiAsync('Kopyalayın:',metin,'Metin'));else girdiAsync('Kopyalayın:',metin,'Metin');
}
function kayitCeviriIceAktarAc(dil){const e=document.getElementById('kf-ice-'+dil);if(e)e.style.display=e.style.display==='none'?'block':'none';}
function kayitCeviriIceAktar(){
  const ta=document.getElementById('kf-ice-ta-'+KAYIT_DIL);let o;
  try{let t=(ta.value||'').trim();const a=t.indexOf('{'),b=t.lastIndexOf('}');t=t.slice(a,b+1);o=JSON.parse(t);}catch(e){showToast('JSON okunamadı.','error');return;}
  if(!o.en&&!o.ru&&typeof o==='object')o={[KAYIT_DIL]:o};
  let sayi=0;
  ['en','ru'].forEach(d=>{if(!o[d]||typeof o[d]!=='object')return;Object.keys(o[d]).forEach(a=>{const e=document.getElementById('kc-'+d+'-'+a);if(e&&typeof o[d][a]==='string'){e.value=o[d][a];sayi++;}});KAYIT_ONAY[d]=true;});
  showToast(sayi?sayi+' alan dolduruldu. Gözden geçirip "Metinleri kaydet ve yayınla"ya basın.':'Eşleşen alan bulunamadı.',sayi?'success':'error');
}

const _kEsc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function kayitZamanStr(ms){if(!ms)return '';const d=new Date(ms);const p=n=>String(n).padStart(2,'0');return p(d.getDate())+'.'+p(d.getMonth()+1)+'.'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes());}
function kayitLinkUrl(kod,dil){return location.origin+location.pathname.replace(/[^/]*$/,'')+'kayit.html?k='+kod+(dil?'&lang='+dil:'');}
const KAYIT_DIL_AD={tr:'Türkçe',en:'English',ru:'Русский'};
async function renderKayitAdmin(){
  const el=document.getElementById('kayit-admin-content');if(!el)return;
  if(!KAYIT_DATA._yuklendi)el.innerHTML='<div style="padding:24px;text-align:center;color:var(--text2);">Yükleniyor…</div>';
  try{
    const [b,l,m]=await Promise.all([db.collection('kayit_basvurulari').get(),db.collection('kayit_linkleri').get(),db.collection('ayarlar').doc('kayitFormu').get()]);
    KAYIT_DATA.basvurular=b.docs.map(d=>({...(d.data?d.data():{}),id:d.id})).sort((x,y)=>(y.olusturma||0)-(x.olusturma||0));
    KAYIT_DATA.linkler=l.docs.map(d=>({...(d.data?d.data():{}),id:d.id})).sort((x,y)=>(y.olusturma||0)-(x.olusturma||0));
    KAYIT_DATA.metin=m.exists?m.data():null;KAYIT_DATA._yuklendi=true;
  }catch(e){el.innerHTML='<div style="padding:24px;text-align:center;color:var(--accent);">Yüklenemedi: '+_kEsc(e.message||e)+'</div>';return;}
  kayitAdminCiz();
}
function kayitAdminCiz(){
  const el=document.getElementById('kayit-admin-content');if(!el)return;
  const kart=(baslik,icerik)=>`<div style="margin-bottom:14px;padding:14px;background:var(--surface2);border-radius:var(--radius);border:1px solid #d9ac52a6;"><div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${baslik}</div>${icerik}</div>`;
  const bek=KAYIT_DATA.basvurular.filter(x=>x.durum==='beklemede').length;
  el.innerHTML=kart('📥 Başvurular'+(bek?' ('+bek+' bekliyor)':''),kayitBasvuruHtml())+kart('🔗 Bağlantılar',kayitLinkHtml())+kart('📝 Form Metinleri',kayitMetinHtml());
  kartAkordeon('kayit-taslak');
  if(typeof yetkiPasifTara==='function')try{yetkiPasifTara();}catch(e){}
}
function kayitCihazHtml(k){
  const c=k.cihaz||{};if(!Object.keys(c).length)return '';
  const sat=[['Cihaz kimliği',c.cihazId],['Model',[c.uadModel,c.uadPlatform,c.uadSurum].filter(Boolean).join(' ')],['Platform',c.platform],['Tarayıcı',c.uadMarka],['Ekran/pencere',(c.ekran||'')+' / '+(c.pencere||'')+' @'+(c.dpr||'')],['GPU',c.gpu],['Dil',c.diller],['Saat dilimi',(c.tz||'')+' (ofset '+c.tzOfset+')'],['İstemci saati',c.saat],['Dokunma/tuş',(c.dokunma||0)+' / '+(c.tus||0)+' · form süresi '+(c.formSuresiSn||0)+' sn'],['Onay kutuları (1=tik, ms)',c.tiklar],['IP zinciri',k.ipZinciri],['Bütünlük özeti',(k.kanitOzeti||'').slice(0,16)]];
  return sat.filter(x=>x[1]).map(x=>_kEsc(x[0])+': '+_kEsc(x[1])).join('<br>')+'<br>';
}
function kayitBasvuruHtml(){
  const L=KAYIT_DATA.basvurular;
  if(!L.length)return '<div style="font-size:13px;color:var(--text2);">Henüz başvuru yok.</div>';
  return L.map(b=>{
    const o=b.ogrenci||{},v=b.veli,k=b.kanit||{},r=(b.onaylar||{}).rizalar||{};
    const durum=b.durum==='beklemede'?'<span style="color:var(--amber);">⏳ Bekliyor</span>':b.durum==='onaylandi'?'<span style="color:var(--green,#34d399);">✔ Öğrenci olarak eklendi</span>':'<span style="color:var(--accent);">✖ Reddedildi</span>';
    const rz=((b.metinKopya||{}).rizalar||[]).map(x=>_kEsc(x.baslik)+': '+(r[x.id]?'✔ verdi':'✖ vermedi')).join('<br>');
    return `<div style="background:var(--surface);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:12px;margin-bottom:8px;font-size:13px;line-height:1.5;">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;"><b>${_kEsc(o.ad)} ${_kEsc(o.soyad)}</b><span style="font-size:12px;">${durum}</span></div>
      <div style="color:var(--text2);">📞 ${_kEsc(o.tel)} · 🎂 ${_kEsc(o.dogum)}${o.eposta?' · ✉ '+_kEsc(o.eposta):''}${o.acil?'<br>🚑 Acil: '+_kEsc(o.acil):''}</div>
      ${b.kucuk&&v?`<div style="margin-top:4px;padding:6px 8px;background:var(--amberbg);border-radius:6px;">👪 18 yaş altı · Veli: ${_kEsc(v.ad)} (${_kEsc(v.yakinlik)}) · ${_kEsc(v.tel)}<br>Veli beyanı: ${(b.onaylar||{}).veli?'✔ onaylandı':'✖'}</div>`:''}
      ${b.linkNot?`<div style="color:var(--text2);">Bağlantı notu: ${_kEsc(b.linkNot)}</div>`:''}
      <div style="margin-top:4px;font-size:12px;color:var(--text2);">Aydınlatma: ${(b.onaylar||{}).aydinlatma?'✔':'✖'} · Kurallar: ${(b.onaylar||{}).kural?'✔':'✖'}${rz?'<br>'+rz:''}</div>
      <details style="margin-top:6px;font-size:11px;color:var(--text2);"><summary style="cursor:pointer;">Kanıt bilgisi</summary>
        Sunucu zamanı: ${_kEsc(k.sunucuZamaniISO)}<br>IP: ${_kEsc(k.ip)}<br>Cihaz: ${_kEsc(k.userAgent)}<br>Dil/Saat dilimi: ${_kEsc(k.dil)} / ${_kEsc(k.saatDilimi)} · Ekran: ${_kEsc(k.ekran)}<br>${kayitCihazHtml(k)}Metin sürümü: ${_kEsc(k.metinSurum)}<br>Özet (SHA-256) aydınlatma: ${_kEsc(((k.ozetler||{}).aydinlatma||'').slice(0,16))}…</details>
      ${b.durum==='beklemede'?`<div style="display:flex;gap:6px;margin-top:8px;"><button class="btn btn-sm" style="background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="kayitBasvuruEkle('${b.id}')">Öğrenci olarak ekle</button><button class="btn btn-danger btn-sm" onclick="kayitBasvuruReddet('${b.id}')">Reddet</button></div>`:''}
    </div>`;}).join('');
}
function kayitLinkHtml(){
  const simdi=Date.now();
  const liste=KAYIT_DATA.linkler.map(l=>{
    const d=l.kullanildi?'✔ Kullanıldı':(l.bitis||0)<simdi?'⌛ Süresi doldu':'🟢 Aktif · '+kayitZamanStr(l.bitis)+'’e kadar';
    const aktif=!l.kullanildi&&(l.bitis||0)>=simdi;
    return `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #d9ac5240;font-size:12px;"><div style="flex:1;min-width:0;"><div>${d}</div><div style="color:var(--text2);">${_kEsc(l.not||'(not yok)')} · ${KAYIT_DIL_AD[l.dil||'tr']||'Türkçe'} · ${kayitZamanStr(l.olusturma)}</div></div>${aktif?`<button class="btn btn-sm" onclick="kayitLinkKopyala('${l.id}')">Kopyala</button>`:''}<button class="btn btn-danger btn-sm" onclick="kayitLinkSil('${l.id}')">Sil</button></div>`;}).join('');
  return `<div style="font-size:12px;color:var(--text2);margin-bottom:8px;">Her bağlantı yalnızca <b>bir kez</b> kullanılabilir; öğrenci formu gönderince bağlantı kapanır. Her öğrenci için ayrı bağlantı oluşturun.</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;"><input id="kf-link-not" class="input" placeholder="Not (örn. öğrenci adı)" style="flex:1;min-width:140px;" maxlength="60"><select id="kf-link-sure" class="input" style="width:auto;"><option value="1">1 gün</option><option value="3">3 gün</option><option value="7" selected>7 gün</option><option value="30">30 gün</option></select><select id="kf-link-dil" class="input" style="width:auto;" title="Formun açılış dili"><option value="tr">Türkçe</option><option value="en">English</option><option value="ru">Русский</option></select></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;"><button class="btn btn-accent btn-sm" onclick="kayitLinkOlustur()">+ Bağlantı oluştur</button><button class="btn btn-sm" onclick="kayitOnizle()">👁 Formu önizle</button></div>${liste}`;
}
// ── Form metinleri: belge olarak önizle / PDF / Word ──
const KAYIT_BELGE_ET={
tr:{lang:'tr-TR',baslik:'Öğrenci Kayıt Formu',b1:'1. Öğrenci bilgileri',alanlar:['Ad','Soyad','Cinsiyet (Kadın / Erkek)','Doğum tarihi','Telefon','E-posta (isteğe bağlı)','Acil durumda aranacak kişi ve telefonu'],veliBaslik:'Veli / vasi bilgileri (öğrenci 18 yaşından küçükse)',veliAlan:['Veli / vasi ad soyad','Yakınlık','Veli / vasi telefon'],b2:'2. Aydınlatma metni',aydOnay:'Aydınlatma metnini okudum ve anladım.',b3:'3. Açık rıza beyanları',rizaNot:'İsteğe bağlıdır; vermemeniz kaydınızı etkilemez. Rızanızı dilediğiniz zaman geri alabilirsiniz.',b4:'4. Bilgilendirme',kurOnay:'Yukarıdaki bilgilendirmeleri okudum, anladım ve kabul ediyorum.',veliB:'5. Veli / vasi beyanı',veliOnay:'Veli/vasi olarak yukarıdaki beyanı onaylıyorum.',tarih:'Tarih',imza:'İmza',surum:'Metin sürümü',trNot:'[Bu bölümün çevirisi yok – Türkçe metin gösteriliyor]',onay:'☐'},
en:{lang:'en',baslik:'Student Registration Form',b1:'1. Student details',alanlar:['First name','Last name','Gender (Female / Male)','Date of birth','Phone','E-mail (optional)','Emergency contact (name and phone)'],veliBaslik:'Parent / guardian details (if the student is under 18)',veliAlan:['Parent / guardian full name','Relationship','Parent / guardian phone'],b2:'2. Privacy notice',aydOnay:'I have read and understood the privacy notice.',b3:'3. Explicit consent statements',rizaNot:'These are optional; declining will not affect your registration. You may withdraw your consent at any time.',b4:'4. Information',kurOnay:'I have read, understood and accept the information above.',veliB:'5. Parent / guardian declaration',veliOnay:'As parent / guardian, I confirm the declaration above.',tarih:'Date',imza:'Signature',surum:'Text version',trNot:'[No translation for this section – Turkish text shown]',onay:'☐'},
ru:{lang:'ru',baslik:'Регистрационная форма ученика',b1:'1. Данные ученика',alanlar:['Имя','Фамилия','Пол (женский / мужской)','Дата рождения','Телефон','Электронная почта (по желанию)','Контакт на случай экстренной ситуации (имя и телефон)'],veliBaslik:'Данные родителя / опекуна (если ученику нет 18 лет)',veliAlan:['ФИО родителя / опекуна','Степень родства','Телефон родителя / опекуна'],b2:'2. Уведомление о персональных данных',aydOnay:'Я прочитал(а) и понял(а) уведомление о персональных данных.',b3:'3. Заявления о явном согласии',rizaNot:'Эти согласия необязательны: отказ не повлияет на вашу регистрацию. Вы можете отозвать согласие в любое время.',b4:'4. Информация',kurOnay:'Я прочитал(а), понял(а) и принимаю изложенную выше информацию.',veliB:'5. Заявление родителя / опекуна',veliOnay:'Как родитель / опекун, я подтверждаю приведённое выше заявление.',tarih:'Дата',imza:'Подпись',surum:'Версия текста',trNot:'[Перевода этого раздела нет – показан турецкий текст]',onay:'☐'}
};
function kayitBelgeHtml(dil){
  const E=KAYIT_BELGE_ET[dil]||KAYIT_BELGE_ET.tr,tr=kayitMetinAlanlariOku(),trk=kayitTrAnahtar(tr);
  const esc=x=>_kEsc(String(x||'')).replace(/\n/g,'<br>');
  let eksik=false;
  const al=a=>{ // seçilen dildeki metin; yoksa Türkçe + uyarı
    if(dil==='tr')return {m:trk[a]||'',tr:false};
    const e=document.getElementById('kc-'+dil+'-'+a),v=e?e.value.trim():'';
    if(v)return {m:v,tr:false};
    if(trk[a])eksik=true;
    return {m:trk[a]||'',tr:!!trk[a]};
  };
  const blok=(bas,metin,notla)=>`<div class="bl"><h3>${esc(bas)}</h3><p>${esc(metin)}</p>${notla?`<p class="nt">${esc(E.trNot)}</p>`:''}</div>`;
  const kutu=t=>`<p class="ck">${E.onay} ${esc(t)}</p>`;
  const alanSatir=a=>`<tr><td class="lb">${esc(a)}</td><td class="ln">&nbsp;</td></tr>`;
  const ayB=al('ayd_baslik'),ayM=al('ayd_metin'),kB=al('kur_baslik'),kM=al('kur_metin'),vM=al('veli_metin');
  let h=`<h1>CAN &amp; IRINA STUDIO</h1><h2>${esc(E.baslik)}</h2>
  <div class="bl"><h3>${esc(E.b1)}</h3><table>${E.alanlar.map(alanSatir).join('')}</table>
  <p class="alt">${esc(E.veliBaslik)}</p><table>${E.veliAlan.map(alanSatir).join('')}</table></div>
  ${blok(E.b2.split('. ')[0]+'. '+(ayB.m||E.b2.split('. ')[1]),ayM.m,ayB.tr||ayM.tr)}${kutu(E.aydOnay)}`;
  const riz=tr.rizalar.filter(r=>r.aktif);
  if(riz.length){
    h+=`<div class="bl"><h3>${esc(E.b3)}</h3><p class="nt">${esc(E.rizaNot)}</p></div>`;
    riz.forEach(r=>{const b=al('r_'+r.id+'_baslik'),m=al('r_'+r.id+'_metin'),k=al('r_'+r.id+'_kutu');h+=blok(b.m,m.m,b.tr||m.tr||k.tr)+kutu(k.m);});
  }
  h+=`${blok(E.b4.split('. ')[0]+'. '+(kB.m||E.b4.split('. ')[1]),kM.m,kB.tr||kM.tr)}${kutu(E.kurOnay)}
  ${blok(E.veliB,vM.m,vM.tr)}${kutu(E.veliOnay)}
  <table class="im"><tr><td>${esc(E.tarih)}: ____ / ____ / ________</td><td>${esc(E.imza)}: ______________________</td></tr></table>
  <p class="alt">${esc(E.surum)}: ${esc(((KAYIT_DATA.metin||{}).surum)||1)} · ${new Date().toLocaleDateString(E.lang)}</p>`;
  return h;
}
const KAYIT_BELGE_CSS=`body{font-family:Arial,Helvetica,sans-serif;color:#111;font-size:12.5px;line-height:1.5;margin:0;padding:0}h1{font-size:20px;letter-spacing:.08em;text-align:center;margin:0 0 2px}h2{font-size:15px;text-align:center;font-weight:600;margin:0 0 14px}h3{font-size:14px;margin:0 0 4px;border-bottom:1px solid #b8872a;padding-bottom:2px}.bl{margin:12px 0 4px}h3{page-break-after:avoid}p{margin:4px 0}.nt{font-style:italic;color:#666;font-size:12px}.alt{margin-top:10px;font-weight:600}.ck{margin:4px 0 10px;font-weight:600}table{width:100%;border-collapse:collapse}td.lb{width:42%;padding:5px 6px 5px 0}td.ln{border-bottom:1px solid #666}table.im{margin-top:24px}table.im td{padding:10px 0;width:50%}`;
function kayitBelgeSayfa(dil,yazdirDugme){
  const E=KAYIT_BELGE_ET[dil]||KAYIT_BELGE_ET.tr;
  return `<!doctype html><html lang="${E.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Can &amp; Irina Studio – ${_kEsc(E.baslik)}</title><style>${KAYIT_BELGE_CSS}body{max-width:760px;margin:0 auto;padding:24px 18px}.pr{position:sticky;top:0;background:#fff;padding:8px 0;text-align:right}.pr button{font:inherit;padding:8px 16px;border:1.5px solid #b8872a;border-radius:99px;background:#fff;cursor:pointer}@media print{.pr{display:none}body{padding:0}}</style></head><body>${yazdirDugme?'<div class="pr"><button onclick="window.print()">🖨 Yazdır / PDF olarak kaydet</button></div>':''}${kayitBelgeHtml(dil)}</body></html>`;
}
function kayitBelgeDil(){return (document.getElementById('kf-belge-dil')||{value:'tr'}).value;}
function kayitBelgeOnizle(){
  const w=window.open('','_blank');
  if(!w){showToast('Açılır pencere engellendi. Tarayıcıdan izin verin.','error');return;}
  w.document.open();w.document.write(kayitBelgeSayfa(kayitBelgeDil(),true));w.document.close();
}
function kayitBelgeIndir(blob,ad){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=ad;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(u);},1500);}
function kayitBelgeWord(){
  const d=kayitBelgeDil();
  const html=kayitBelgeSayfa(d,false).replace('<html ','<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" ');
  kayitBelgeIndir(new Blob(['﻿',html],{type:'application/msword'}),'CanIrina_Kayit_Formu_'+d.toUpperCase()+'.doc');
}
async function kayitBelgePdf(){
  const d=kayitBelgeDil();
  try{
    if(!window.html2pdf){await new Promise((ok,hata)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';s.onload=ok;s.onerror=hata;document.head.appendChild(s);});}
    // dış kap ekran dışında konumlanır; html2pdf'e konumsuz iç öğe verilir (aksi halde kopyası 0 yükseklikte kalır)
    const kap=document.createElement('div');
    kap.id='kf-pdf-kap';kap.style.cssText='position:absolute;left:-10000px;top:0;width:714px;';
    const ic=document.createElement('div');
    ic.style.cssText="width:714px;box-sizing:border-box;padding-right:18px;background:#fff;font-family:Arial,Helvetica,sans-serif;color:#111;font-size:12.5px";
    ic.innerHTML=`<style>${KAYIT_BELGE_CSS}</style>${kayitBelgeHtml(d)}`;
    kap.appendChild(ic);document.body.appendChild(kap);
    showToast('PDF hazırlanıyor…');
    await window.html2pdf().set({margin:[12,12,14,12],filename:'CanIrina_Kayit_Formu_'+d.toUpperCase()+'.pdf',image:{type:'jpeg',quality:.98},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:['.ck','table.im','h3']}}).from(ic).save();
    kap.remove();
  }catch(e){
    document.querySelectorAll('#kf-pdf-kap').forEach(x=>x.remove());
    showToast('PDF oluşturulamadı; önizleme açılıyor (Yazdır → PDF olarak kaydet).','error');kayitBelgeOnizle();
  }
}

function kayitMetinHtml(){
  const m=KAYIT_DATA.metinTaslak||(KAYIT_DATA.metin?{...KAYIT_VARSAYILAN,...KAYIT_DATA.metin}:KAYIT_VARSAYILAN);
  const ta=(id,et,v,s)=>`<label style="display:block;font-size:12px;color:var(--text2);margin:8px 0 3px;">${et}</label>${s?`<input id="${id}" class="input" value="${_kEsc(v)}">`:`<textarea id="${id}" class="input" rows="6" style="width:100%;resize:vertical;">${_kEsc(v)}</textarea>`}`;
  const rz=(m.rizalar||[]).map((r,i)=>`<div style="margin-top:10px;padding:10px;border:1px solid #d9ac5240;border-radius:8px;"><b style="font-size:12px;">Açık rıza ${i+1}</b> <label style="font-size:12px;margin-left:8px;"><input type="checkbox" id="kf-r${i}-aktif" ${r.aktif!==false?'checked':''}> formda göster</label>${ta('kf-r'+i+'-baslik','Başlık',r.baslik,1)}${ta('kf-r'+i+'-metin','Metin',r.metin)}${ta('kf-r'+i+'-kutu','Onay kutusu yazısı',r.kutu,1)}</div>`).join('');
  const tr=`<div style="margin-bottom:8px;"><button class="btn btn-sm" onclick="kayitAvukatYukle()">⚖️ Hazır metni yükle</button></div><div style="font-size:12px;color:var(--text2);">Metinler hukuki inceleme sonrası burada güncellenir. Her kayıtta metnin o anki sürümü başvuruyla birlikte saklanır; sonradan değiştirmek eski onayları etkilemez. Mevcut sürüm: <b>${_kEsc(m.surum||1)}</b>${KAYIT_DATA.metin?'':' (henüz yayınlanmadı – kaydedene kadar form çalışmaz)'}</div>
   ${ta('kf-aydinlatma-baslik','Aydınlatma metni başlığı',m.aydinlatma.baslik,1)}${ta('kf-aydinlatma-metin','Aydınlatma metni',m.aydinlatma.metin)}${rz}
   ${ta('kf-kurallar-baslik','Stüdyo kuralları başlığı',m.kurallar.baslik,1)}${ta('kf-kurallar-metin','Stüdyo kuralları',m.kurallar.metin)}${ta('kf-veli-metin','Veli/vasi beyanı (18 yaş altı)',m.veli.metin)}`;
  const sek=KAYIT_DILLER.map(([k,ad])=>`<button class="btn btn-sm${k===KAYIT_DIL?' btn-accent':''}" id="kf-tab-${k}" onclick="kayitDilSec('${k}')">${ad}</button>`).join('');
  return `<div style="display:flex;gap:6px;margin-bottom:6px;">${sek}</div>
   <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px;padding:8px;border:1px solid #d9ac5240;border-radius:10px;"><span style="font-size:12px;color:var(--text2);">📄 Form belgesi:</span><select id="kf-belge-dil" class="input" style="width:auto;"><option value="tr">Türkçe</option><option value="en">English</option><option value="ru">Русский</option></select><button class="btn btn-sm" onclick="kayitBelgeOnizle()">👁 Önizle</button><button class="btn btn-sm" onclick="kayitBelgePdf()">⬇ PDF</button><button class="btn btn-sm" onclick="kayitBelgeWord()">⬇ Word</button></div>
   <div id="kf-pane-tr" style="display:${KAYIT_DIL==='tr'?'block':'none'};">${tr}</div>
   <div id="kf-pane-en" style="display:${KAYIT_DIL==='en'?'block':'none'};">${kayitCevirePaneHtml('en',m)}</div>
   <div id="kf-pane-ru" style="display:${KAYIT_DIL==='ru'?'block':'none'};">${kayitCevirePaneHtml('ru',m)}</div>
   <div style="margin-top:10px;"><button class="btn btn-accent btn-sm" onclick="kayitMetinKaydet()">Metinleri kaydet ve yayınla</button></div>`;
}
async function kayitAvukatYukle(){
  if(!(await onayAsync('Aydınlatma metni, bilgilendirme maddeleri, veli beyanı ve fotoğraf/video rızası hazır metinle değiştirilir, iletişim izni kutusu kapatılır; İngilizce/Rusça çeviriler hazır metinle gelir. Kaydedene kadar yayınlanmaz.','Hazır metin yüklensin mi?')))return;
  const cur=KAYIT_DATA.metinTaslak||(KAYIT_DATA.metin?{...KAYIT_VARSAYILAN,...KAYIT_DATA.metin}:KAYIT_VARSAYILAN);
  const riz=(cur.rizalar||[]).map(r=>r.id==='gorsel'?{...r,...KAYIT_VARSAYILAN.rizalar.find(x=>x.id==='gorsel')}:r.id==='iletisim'?{...r,aktif:false}:r);
  KAYIT_DATA.metinTaslak={...cur,aydinlatma:KAYIT_VARSAYILAN.aydinlatma,kurallar:KAYIT_VARSAYILAN.kurallar,veli:KAYIT_VARSAYILAN.veli,rizalar:riz,ceviri:{}};
  kayitAdminCiz();showToast('Hazır metin yüklendi. Kontrol edip "Metinleri kaydet ve yayınla"ya basın.');
}
async function kayitMetinKaydet(){
  const eski=KAYIT_DATA.metin;
  const mm=kayitMetinAlanlariOku(),rizalar=mm.rizalar;
  const veri={surum:((eski&&eski.surum)||0)+1,guncelleme:Date.now(),aydinlatma:mm.aydinlatma,rizalar,kurallar:mm.kurallar,veli:mm.veli};
  if(!veri.aydinlatma.metin||!veri.kurallar.metin){showToast('Aydınlatma ve kurallar metni boş olamaz.','error');return;}
  if(rizalar.some(r=>r.aktif&&(!r.metin||!r.kutu))){showToast('Gösterilen rıza metinlerinin yazısı ve kutu metni dolu olmalı.','error');return;}
  // Çeviriler: elle değiştirilen / "güncel say" denen alanın kaynağı yeni Türkçe metin olur; dokunulmayanın kaynağı eski kalır (Türkçe değiştiyse "eski" sayılır)
  const trYeni=kayitTrAnahtar(veri),ceviri={};
  ['en','ru'].forEach(d=>{
    const c={};
    Object.keys(trYeni).forEach(a=>{
      const e=document.getElementById('kc-'+d+'-'+a);if(!e)return;
      const v=e.value.trim();if(!v||!trYeni[a])return;
      const y=(KAYIT_CEVIRI_YUKLU[d]||{})[a]||{m:'',k:''};
      c[a]={m:v,k:(KAYIT_ONAY[d]||v!==y.m)?trYeni[a]:y.k};
    });
    if(Object.keys(c).length)ceviri[d]=c;
  });
  if(Object.keys(ceviri).length)veri.ceviri=ceviri;
  try{await db.collection('ayarlar').doc('kayitFormu').set(veri);KAYIT_DATA.metin=veri;KAYIT_DATA.metinTaslak=null;KAYIT_ONAY={};showToast('Metinler yayınlandı (sürüm '+veri.surum+').');kayitAdminCiz();}catch(e){showToast('Kaydedilemedi: '+(e.message||e),'error');}
}
function kayitOnizle(){window.open(location.origin+location.pathname.replace(/[^/]*$/,'')+'kayit.html?onizle=1','_blank');}
async function kayitLinkOlustur(){
  const a=new Uint8Array(16);crypto.getRandomValues(a);
  const kod=btoa(String.fromCharCode(...a)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const gun=+(document.getElementById('kf-link-sure')||{value:7}).value||7;
  const not=((document.getElementById('kf-link-not')||{}).value||'').trim().slice(0,60);
  const dil=(document.getElementById('kf-link-dil')||{value:'tr'}).value;
  const veri={olusturma:Date.now(),bitis:Date.now()+gun*86400000,not,dil:KAYIT_DIL_AD[dil]?dil:'tr',kullanildi:false};
  try{await db.collection('kayit_linkleri').doc(kod).set(veri);KAYIT_DATA.linkler.unshift({...veri,id:kod});kayitAdminCiz();kayitLinkKopyala(kod);}
  catch(e){showToast('Bağlantı oluşturulamadı: '+(e.message||e),'error');}
}
function ogBaskaSubeNot(o){
  try{
    if(!subeAktifMi()||!o||S.ogrenciler.some(x=>x.id===o.id))return '';
    const ids=Array.isArray(o.subeIds)&&o.subeIds.length?o.subeIds:[subeVarsayilanId()];
    if(ids.includes(SUBE.aktif))return '';
    const ad=ids.map(id=>(SUBE.liste.find(b=>b.id===id)||{}).ad).filter(Boolean).join(', ');
    return ' ('+L3('başka şubede','at another branch','в другом филиале')+(ad?': '+ad:'')+')';
  }catch(e){return '';}
}
function kayitLinkKopyala(kod){
  const lk=KAYIT_DATA.linkler.find(x=>x.id===kod);
  const u=kayitLinkUrl(kod,lk&&lk.dil);
  const ok=()=>showToast('Bağlantı kopyalandı.');
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(u).then(ok,()=>girdiAsync('Bağlantıyı kopyalayın:',u,'Bağlantı').then(()=>{}));else girdiAsync('Bağlantıyı kopyalayın:',u,'Bağlantı');
}
async function kayitLinkSil(id){
  try{await db.collection('kayit_linkleri').doc(id).delete();KAYIT_DATA.linkler=KAYIT_DATA.linkler.filter(x=>x.id!==id);kayitAdminCiz();}catch(e){showToast('Silinemedi: '+(e.message||e),'error');}
}
function kayitBasvuruSil(id){
  const b=KAYIT_DATA.basvurular.find(x=>x.id===id)||{},o=b.ogrenci||{};
  document.getElementById('kayit-sil-mesaj').textContent='"'+(o.ad||'')+' '+(o.soyad||'')+'" başvurusu ve kanıt kaydı kalıcı olarak silinecek. Bu işlem geri alınamaz.';
  document.getElementById('kayit-sil-btn').onclick=()=>{closeModal('m-kayit-sil');kayitBasvuruSilUygula(id);};
  openModal('m-kayit-sil');
}
async function kayitBasvuruSilUygula(id){
  try{await db.collection('kayit_basvurulari').doc(id).delete();KAYIT_DATA.basvurular=KAYIT_DATA.basvurular.filter(x=>x.id!==id);kayitAdminCiz();}catch(e){showToast('Silinemedi: '+(e.message||e),'error');}
}
async function kayitBasvuruReddet(id){
  try{await db.collection('kayit_basvurulari').doc(id).update({durum:'reddedildi'});const b=KAYIT_DATA.basvurular.find(x=>x.id===id);if(b)b.durum='reddedildi';kayitAdminCiz();}catch(e){showToast('Hata: '+(e.message||e),'error');}
}
async function kayitBasvuruEkle(id){
  const b=KAYIT_DATA.basvurular.find(x=>x.id===id);if(!b||b.durum!=='beklemede')return;
  const o=b.ogrenci||{};
  let tel=telNormalizeEt(o.tel)||String(o.tel||'').replace(/\D/g,'');
  const adSoyad=(S_RAW.ogrenciler||S.ogrenciler).find(x=>(x.ad||'').toLowerCase()===(o.ad||'').toLowerCase()&&(x.soyad||'').toLowerCase()===(o.soyad||'').toLowerCase());
  if(adSoyad){showToast('"'+o.ad+' '+o.soyad+'" adında öğrenci zaten var'+ogBaskaSubeNot(adSoyad)+'.','error');return;}
  const telEsles=tel&&(S_RAW.ogrenciler||S.ogrenciler).find(x=>x.tel&&telNormalizeEt(x.tel)===tel);
  if(telEsles){showToast('Bu numara "'+telEsles.ad+' '+(telEsles.soyad||'')+'" adına kayıtlı'+ogBaskaSubeNot(telEsles)+'.','error');return;}
  const not=['Kayıt formu ('+kayitZamanStr(b.olusturma)+')','Doğum: '+o.dogum,o.eposta?'E-posta: '+o.eposta:'',o.acil?'Acil: '+o.acil:'',b.kucuk&&b.veli?'Veli: '+b.veli.ad+' ('+b.veli.yakinlik+') '+b.veli.tel:''].filter(Boolean).join(' | ');
  const data={ad:o.ad,soyad:o.soyad,cinsiyet:o.cinsiyet==='e'?'e':'k',tel,not,sadeceOzelDers:false,asistan:false,kayitBasvuruId:id};
  try{
    const r=await db.collection('ogrenciler').add({...data,durum:'aktif',kayitTarihi:new Date().toISOString()});
    S.ogrenciler.push({...data,durum:'aktif',id:r.id,_ct:Date.now()});
    ogrenciOlayEkle(r.id,null,null,'ogrenci_eklendi',null,null,{ozet:(data.ad+' '+(data.soyad||'')).trim()});
    await db.collection('kayit_basvurulari').doc(id).update({durum:'onaylandi',ogrenciId:r.id});
    b.durum='onaylandi';b.ogrenciId=r.id;showToast('Öğrenci eklendi.');kayitAdminCiz();
    try{renderAll();}catch(e){}
  }catch(e){showToast('Eklenemedi: '+(e.message||e),'error');}
}

function goToAyarlar(){drawerAc();}

// ── GRUP ÖĞRENCİ ──────────────────────────────────────
function setSeg(v){SEG_CINSIYET=v;document.getElementById('seg-k').classList.toggle('active',v==='k');document.getElementById('seg-e').classList.toggle('active',v==='e');}
// ── Telefon: ülke kodu + numara ──────────────────────────
const ULKE_KODLARI=[
  {kod:'90',ad:'Türkiye',bayrak:'🇹🇷'},
  {kod:'49',ad:'Almanya',bayrak:'🇩🇪'},
  {kod:'7',ad:'Rusya',bayrak:'🇷🇺'},
  {kod:'1',ad:'ABD/Kanada',bayrak:'🇺🇸'},
  {kod:'44',ad:'İngiltere',bayrak:'🇬🇧'},
  {kod:'33',ad:'Fransa',bayrak:'🇫🇷'},
  {kod:'39',ad:'İtalya',bayrak:'🇮🇹'},
  {kod:'34',ad:'İspanya',bayrak:'🇪🇸'},
  {kod:'31',ad:'Hollanda',bayrak:'🇳🇱'},
  {kod:'994',ad:'Azerbaycan',bayrak:'🇦🇿'},
  {kod:'380',ad:'Ukrayna',bayrak:'🇺🇦'},
  {kod:'995',ad:'Gürcistan',bayrak:'🇬🇪'},
  {kod:'30',ad:'Yunanistan',bayrak:'🇬🇷'},
  {kod:'359',ad:'Bulgaristan',bayrak:'🇧🇬'},
  {kod:'971',ad:'BAE',bayrak:'🇦🇪'},
];
function ulkeSelectDoldur(){
  const sel=document.getElementById('og-tel-ulke');
  if(!sel||sel.options.length)return; // zaten dolu
  sel.innerHTML=ULKE_KODLARI.map(u=>`<option value="${u.kod}">${u.bayrak} +${u.kod}</option>`).join('')+'<option value="diger">🌍 Diğer</option>';
  sel.onchange=()=>{document.getElementById('og-tel-diger-wrap').style.display=sel.value==='diger'?'block':'none';};
}
// Kaydedilmiş tam telefon numarasını (ör. "905554442211") ülke kodu + yerel numara olarak ayırır
function telAyristir(tamTel){
  const d=(tamTel||'').replace(/\D/g,'');
  if(!d)return{ulke:'90',numara:''};
  // En uzun eşleşen ülke kodunu bul (994, 380 gibi 3 haneli kodlar 90'dan önce denenir çakışmasın diye)
  const siraliKodlar=[...ULKE_KODLARI].sort((a,b)=>b.kod.length-a.kod.length);
  for(const u of siraliKodlar){
    if(d.startsWith(u.kod))return{ulke:u.kod,numara:d.slice(u.kod.length)};
  }
  // Bilinen kod yoksa: tamamını "diğer" olarak numara alanına koy
  return{ulke:'diger',numaraDiger:d,numara:''};
}
function telFormuDoldur(tamTel){
  ulkeSelectDoldur();
  const{ulke,numara,numaraDiger}=telAyristir(tamTel);
  const selEl=document.getElementById('og-tel-ulke');
  const digerWrap=document.getElementById('og-tel-diger-wrap');
  if(ulke==='diger'){
    selEl.value='diger';
    digerWrap.style.display='block';
    document.getElementById('og-tel-diger-kod').value='';
    document.getElementById('og-tel-numara').value=numaraDiger||'';
  }else{
    selEl.value=ulke;
    digerWrap.style.display='none';
    document.getElementById('og-tel-diger-kod').value='';
    document.getElementById('og-tel-numara').value=numara;
  }
}
// Formdaki ülke kodu + yerel numara alanlarını tek bir temiz telefon dizisine birleştirir
function telFormuBirlestir(){
  const selEl=document.getElementById('og-tel-ulke');
  const ulke=selEl.value==='diger'?(document.getElementById('og-tel-diger-kod').value||'').replace(/\D/g,''):selEl.value;
  let numara=(document.getElementById('og-tel-numara').value||'').replace(/\D/g,'');
  if(numara.startsWith('0'))numara=numara.slice(1); // başında 0 kalırsa temizle
  if(!numara)return '';
  return ulke+numara;
}

// ── Telefon numaralarını topluca temizle ─────────────────
function telNormalizeEt(raw){
  let d=(raw||'').replace(/\D/g,'');
  if(!d)return '';
  // Türk numarası kalıpları: 90+10 hane, 0+10 hane, ya da çıplak 10 hane (5 ile başlayan)
  if(d.startsWith('90')&&d.length===12)return d;
  if(d.startsWith('0')&&d.length===11)return '90'+d.slice(1);
  if(d.length===10&&d.startsWith('5'))return '90'+d;
  // Tanınmayan/yabancı: sadece biçimlendirmeyi temizle, olduğu gibi bırak
  return d;
}

function openOgrenciModal(id){
  EDIT_OG=id||null;ogUyeCiz(id?S.ogrenciler.find(o=>o.id===id):null);eksikTemizle('m-ogrenci');
  if(id){
    const og=S.ogrenciler.find(o=>o.id===id);
    document.getElementById('og-ad').value=og.ad;
    document.getElementById('og-soyad').value=og.soyad||'';
    telFormuDoldur(og.tel||'');
    document.getElementById('og-not').value=og.not||'';
    document.getElementById('og-sadece-ozel').checked=ogSadeceOzelMi(og);document.getElementById('og-asistan').checked=!!og.asistan;
    setSeg(og.cinsiyet||'k');
    document.getElementById('m-ogrenci-title').textContent=t('ogrenci_duzenle');
  } else {
    ['og-ad','og-soyad','og-not'].forEach(i=>document.getElementById(i).value='');
    telFormuDoldur('');
    document.getElementById('og-sadece-ozel').checked=false;document.getElementById('og-asistan').checked=false;
    // Cinsiyet seçili olmasın, kullanıcı seçmek zorunda
    SEG_CINSIYET='';
    document.getElementById('seg-k').classList.remove('active');
    document.getElementById('seg-e').classList.remove('active');
    document.getElementById('m-ogrenci-title').textContent=t('yeni_ogrenci');
  }
  openModal('m-ogrenci');
}

// Öğrenci bilgisi düzenlemesinde hangi alanların değiştiğini tespit edip ogrenciGecmisi'ne kaydeder
function ogrenciBilgiDegisiklikleriGunlukle(ogId,eski,yeni){
  if('okulOgrencisi' in yeni&&yeni.okulOgrencisi!==eski.okulOgrencisi)ogrenciOlayEkle(ogId,null,null,'uye_turu_degisti',null,null,{uyeTuru:{eski:eski.okulOgrencisi??null,yeni:yeni.okulOgrencisi}});
  const cinsiyetMetni=c=>c==='e'?'Erkek':c==='k'?'Kadın':'—';
  const alanlar=[
    {key:'ad',olay:'ad_degisti',fmt:v=>v||'—'},
    {key:'soyad',olay:'soyad_degisti',fmt:v=>v||'—'},
    {key:'tel',olay:'tel_degisti',fmt:v=>v||'—'},
    {key:'cinsiyet',olay:'cinsiyet_degisti',fmt:cinsiyetMetni},
  ];
  for(const a of alanlar){
    const eskiDeger=eski[a.key]||'';
    const yeniDeger=yeni[a.key]||'';
    if(String(eskiDeger)===String(yeniDeger))continue;
    ogrenciOlayEkle(ogId,null,null,a.olay,a.fmt(eskiDeger),a.fmt(yeniDeger));
  }
}
async function saveOgrenci(){
  const ad=document.getElementById('og-ad').value.trim(),so=document.getElementById('og-soyad').value.trim();
  const tel=telFormuBirlestir();
  {
    // Boş zorunlu alanlar: pop-up yok, alanlar kızarıp parlar, altta uyarı çıkar
    const eksik=[];
    if(!ad)eksik.push('og-ad');
    if(!EDIT_OG&&!SEG_CINSIYET)eksik.push('seg-k','seg-e');
    if(!EDIT_OG&&!document.getElementById('og-asistan').checked&&!tel)eksik.push('og-tel-numara');
    if(eksik.length){eksikGoster('m-ogrenci',eksik);return;}
    eksikTemizle('m-ogrenci');
  }
  // Mükerrer kayıt kontrolü (kendisi hariç)
  const adSoyadEsles=S.ogrenciler.find(o=>
    o.id!==EDIT_OG&&
    o.ad.toLowerCase()===ad.toLowerCase()&&
    (o.soyad||'').toLowerCase()===(so||'').toLowerCase()
  );
  if(adSoyadEsles){showToast('"'+ad+' '+so+'" adında öğrenci zaten var.','error');return;}
  // Yeni öğrenci kaydında telefon zorunlu (asistanlar hariç)
  const asistanMi=document.getElementById('og-asistan').checked;
  if(!EDIT_OG&&!asistanMi&&!telGecerliMi(tel)){showToast('Telefon numarası zorunludur.','error');return;}
  if(tel){
    if(tel.startsWith('90')&&tel.length!==12){showToast('Telefon numarası geçersiz: 90 ile başlayan numara 12 haneli olmalı (10 haneli cep numarası girin).','error');return;}
    // Aynı numara başka bir öğrencide kayıtlı olamaz (biçimden bağımsız karşılaştırılır)
    const telYeni=telNormalizeEt(tel);
    const telEsles=S.ogrenciler.find(o=>o.id!==EDIT_OG&&o.tel&&telNormalizeEt(o.tel)===telYeni);
    if(telEsles){showToast('Bu numara "'+telEsles.ad+' '+(telEsles.soyad||'')+'" adına kayıtlı. Aynı numarayla ikinci öğrenci eklenemez.','error');return;}
  }
  const btn=document.getElementById('btn-save-og');
  if(btn.disabled)return; // Çift tıklamayı önle
  btn.disabled=true;setSyncing(true);const data={ad,soyad:so,cinsiyet:SEG_CINSIYET,tel,not:document.getElementById('og-not').value.trim(),sadeceOzelDers:document.getElementById('og-sadece-ozel').checked,asistan:document.getElementById('og-asistan').checked,...(EDIT_OG&&OG_UYE!==null?{okulOgrencisi:OG_UYE}:{})};try{
    if(EDIT_OG){
      const eski=S.ogrenciler.find(o=>o.id===EDIT_OG);
      await db.collection('ogrenciler').doc(EDIT_OG).update(data);
      const idx=S.ogrenciler.findIndex(o=>o.id===EDIT_OG);
      if(idx>=0)S.ogrenciler[idx]={...S.ogrenciler[idx],...data};
      if(eski)ogrenciBilgiDegisiklikleriGunlukle(EDIT_OG,eski,data);
    } else {
      const result=await db.collection('ogrenciler').add({...data,durum:'aktif',kayitTarihi:new Date().toISOString()});
      S.ogrenciler.push({...data,durum:'aktif',id:result.id,_ct:Date.now()});
      ogrenciOlayEkle(result.id,null,null,'ogrenci_eklendi',null,null,{ozet:(data.ad+' '+(data.soyad||'')).trim()});
      if(OZEL_PAKET_SONRASI_ACILSIN){
        OZEL_PAKET_SONRASI_ACILSIN=false;
        closeModal('m-ogrenci');
        renderAll();
        setTimeout(()=>openOzelPaketModal(result.id),300);
        btn.disabled=false;setSyncing(false);
        return;
      }
    }
    closeModal('m-ogrenci');
    renderAll();
    showToast(EDIT_OG?'Öğrenci güncellendi ✓':'Öğrenci kaydedildi ✓','success');
    _poll('ogrenciler');
  }catch(e){
    showToast('Kayıt başarısız: '+e.message,'error');
  }
  btn.disabled=false;setSyncing(false);
}
// Öğrencinin aktif/pasif durumu değişince açık olan "Kayıt işlemleri" penceresi güncel haliyle (buton dahil) yeniden çizilir
function kayitIslemAcikysaYenile(){try{const m=document.getElementById('m-kayit-islem');if(m&&m.classList.contains('open')&&CUR_SINIF&&CUR_KAYIT)openKayitIslem(CUR_SINIF,CUR_KAYIT);}catch(e){}}
async function ogrenciAktifeAlYap(id,ozet){
  setSyncing(true);try{await durumTekKayit(id,{durum:'aktif'},[ogrenciOlayKaydi(id,null,null,'aktif',null,null,{dersYapildi:dersYapilanlar(id),...(ozet?{ozet}:{})})]);}catch(e){setSyncing(false);alert(ozet?L3('Paket kaydedildi ama öğrenci aktife alınamadı. Paketi yeniden girmeyin, öğrenciyi listeden aktife alın.','The package was saved, but the student could not be activated. Do not add the package again; activate the student from the list.','Пакет сохранён, но активировать ученика не удалось. Не вводите пакет снова, активируйте ученика из списка.'):e.message);return false;}
  _poll('ogrenciler');setSyncing(false);kayitIslemAcikysaYenile();try{renderAll();renderOgDetay();}catch(e){}aktifHakKaydet(id);aktifHakUyari(id);return true;
}
async function toggleOgrenciDurum(id){
  const og=S.ogrenciler.find(o=>o.id===id);if(!og)return;
  const y=og.durum==='aktif'?'pasif':'aktif';
  if(y==='pasif'){ogrenciPasifeAlAkis(id);return;}
  confirm_('Aktife Al','Öğrenci aktif yapılacak.',()=>ogrenciAktifeAlYap(id));
}

// ── SINIF ──────────────────────────────────────────────
let EDIT_SINIF=null;
function openSinifModal(id){
  EDIT_SINIF=id||null;eksikTemizle('m-sinif');
  const egSel=document.getElementById('si-egitmen');
  egSel.innerHTML='<option value="">'+t('secin')+'</option>'+
    egSecilir((x=>x?[x.egitmenId,x.egitmen2Id]:[])(id&&S.siniflar.find(z=>z.id===id))).map(e=>`<option value="${e.id}">${e.ad}${e.basEgitmen?' ⭐':''}</option>`).join('');
  const egSel2=document.getElementById('si-egitmen2');
  egSel2.innerHTML='<option value="">'+t('x_yok')+'</option>'+
    egSecilir((x=>x?[x.egitmenId,x.egitmen2Id]:[])(id&&S.siniflar.find(z=>z.id===id))).map(e=>`<option value="${e.id}">${e.ad}${e.basEgitmen?' ⭐':''}</option>`).join('');

  const guncelleSinifAlani=()=>{
    const seciliId=egSel.value;
    const eg=S.egitmenler.find(e=>e.id===seciliId);
    const asistanAlan=document.getElementById('si-asistan-alan');
    if(asistanAlan) asistanAlan.style.display=(eg&&!eg.basEgitmen)?'block':'none';
  };
  egSel.onchange=guncelleSinifAlani;
  const guncelleSinif2Alani=()=>{
    const eg2=S.egitmenler.find(e=>e.id===egSel2.value);
    const asistan2Alan=document.getElementById('si-asistan2-alan');
    // İki eğitmen de baş eğitmense yüzde sorulmaz — kira sonrası kalan otomatik %50-%50 bölünür.
    if(asistan2Alan) asistan2Alan.style.display=(eg2&&!eg2.basEgitmen)?'block':'none';
  };
  egSel2.onchange=guncelleSinif2Alani;

  if(id){
    const si=S.siniflar.find(s=>s.id===id);
    document.getElementById('si-ad').value=si.ad;
    document.getElementById('si-gun').value=si.gun;
    document.getElementById('si-saat').value=si.saat;
    document.getElementById('si-paket').value=si.paket||'';
    document.getElementById('si-tekders').value=si.tekders||'';
    document.getElementById('si-asistan-pct').value=si.asistanPct||'';
    egSel.value=si.egitmenId||'';
    document.getElementById('si-asistan2-pct').value=si.asistan2Pct||'';
    egSel2.value=si.egitmen2Id||'';
    document.getElementById('si-donem-baslangic').value=si.donemBaslangic||'';
    document.getElementById('si-acilis').value=si.acilisTarihi||'';
    sinifAcilisIpucuGuncelle(si);
    document.getElementById('m-sinif-title').textContent=t('sinifi_duzenle');
    const legacyBox=document.getElementById('si-legacy-kira-box');
    if(legacyBox){
      if(si.kira){legacyBox.style.display='block';document.getElementById('si-legacy-kira-tutar').textContent=si.kira.toLocaleString(LC())+' ₺';}
      else legacyBox.style.display='none';
    }
  } else {
    ['si-ad','si-paket','si-tekders','si-asistan-pct','si-asistan2-pct'].forEach(i=>document.getElementById(i).value='');
    document.getElementById('si-saat').value='';
    document.getElementById('si-gun').value=''; // yeni sınıfta gün ve saat bilinçli seçilir
    document.getElementById('si-donem-baslangic').value=''; // yeni sınıfta açılış ve dönem başlangıcı bilinçli seçilmeli (zorunlu)
    document.getElementById('si-acilis').value='';
    sinifAcilisIpucuGuncelle(null);
    egSel.value='';
    egSel2.value='';
    document.getElementById('m-sinif-title').textContent=t('yeni_sinif');
    const legacyBox=document.getElementById('si-legacy-kira-box');
    if(legacyBox)legacyBox.style.display='none';
  }
  kaymaFormKur(id?S.siniflar.find(s=>s.id===id):null);
  guncelleSinifAlani();
  guncelleSinif2Alani();
  openModal('m-sinif');
}
// 'Yeni Gündeki İlk Ders' alanı: yalnızca düzenlemede; formda gün değiştirilince yeni gündeki ilk ders kendiliğinden yazılır
function kaymaFormKur(si){
  const al=document.getElementById('si-kayma-alan'),el=document.getElementById('si-kayma'),g=document.getElementById('si-gun');
  const son=si?((si.donemGunKayma||[]).slice(-1)[0]||''):'';
  el.value=son;al.style.display=si?'':'none';
  g.onchange=!si?null:()=>{
    if(!g.value||g.value===si.gun){el.value=son;return;}
    const sg=sinifGunSegmentleri({gun:g.value,gunGecmisi:[...(si.gunGecmisi||[]),{gun:si.gun,bitis:bugunTarih()}]});
    el.value=_gunStr(sg[sg.length-1].bas);
  };
}
// Formdaki tarihe göre yeni liste; hatalıysa {hata}
function kaymaFormOku(si,gun){
  const v=document.getElementById('si-kayma').value,L=(si.donemGunKayma||[]).slice(),son=L[L.length-1]||'';
  if(gun!==si.gun){if(!v||v===son)return{liste:L};}
  else{if(v===son)return{liste:L};L.pop();if(!v)return{liste:L};}
  if(new Date(v+'T00:00:00').getDay()!==sinifGunNo({gun}))return{hata:L3('Bu tarih sınıfın ders gününe denk gelmiyor','This date is not the class day','Эта дата не совпадает с днём занятий')};
  if(v<=sinifDonemBaslangic(si)||(L.length&&v<=L[L.length-1]))return{hata:L3('Tarih dönem başlangıcından sonra olmalı','The date must be after the period start','Дата должна быть позже начала периода')};
  L.push(v);return{liste:L};
}
async function saveSinif(){
  const ad=document.getElementById('si-ad').value.trim();
  {const eksik=[];if(!document.getElementById('si-dans').value)eksik.push('si-dans');if(!document.getElementById('si-seviye').value&&(!EDIT_SINIF||seviyeAd((S.siniflar.find(s=>s.id===EDIT_SINIF)||{}).seviye)))eksik.push('si-seviye');if(!ad)eksik.push('si-ad');if(!document.getElementById('si-saat').value)eksik.push('si-saat');if(!document.getElementById('si-egitmen').value)eksik.push('si-egitmen');if(!document.getElementById('si-gun').value)eksik.push('si-gun');
   let _msj;
   if(!EDIT_SINIF){ // yeni sınıf: açılış tarihi ve dönem başlangıcı zorunlu (asistan ödemeleri bu tarihlerden hesaplanır)
     if(!document.getElementById('si-acilis').value)eksik.push('si-acilis');
     if(!document.getElementById('si-donem-baslangic').value)eksik.push('si-donem-baslangic');
   }
   if(eksik.length){eksikGoster('m-sinif',eksik,_msj);return;}eksikTemizle('m-sinif');}
  const btn=document.getElementById('btn-save-si');btn.disabled=true;setSyncing(true);
  // Not: "kira" alanı artık bu formda yok — sınıf bazlı kira, "Eğitmenler & Giderler"
  // panelindeki ortak "Grup Dersleri Kirası" geçmişinden geliyor. Burada göndermediğimiz
  // için .update() eski (varsa) legacy si.kira değerine dokunmaz, sadece bu formdan
  // kaldırılmış olur — sinifKiraTarihte() hâlâ varsa onu geçersiz kılma olarak kullanır.
  const data={ad,dansTuru:document.getElementById('si-dans').value,seviye:document.getElementById('si-seviye').value,gun:document.getElementById('si-gun').value,saat:document.getElementById('si-saat').value,paket:parseFloat(document.getElementById('si-paket').value)||0,tekders:parseFloat(document.getElementById('si-tekders').value)||0,asistanPct:parseFloat(document.getElementById('si-asistan-pct').value)||0,egitmenId:document.getElementById('si-egitmen').value||null,egitmen2Id:document.getElementById('si-egitmen2').value||null,asistan2Pct:parseFloat(document.getElementById('si-asistan2-pct').value)||0,donemBaslangic:document.getElementById('si-donem-baslangic').value||bugunTarih(),acilisTarihi:document.getElementById('si-acilis').value||null};
  try{
    if(EDIT_SINIF){
      // Sınıf düzenleme doğrudan uygulanmaz: başka bir yöneticinin onayına gider
      const sid=EDIT_SINIF,eski=S.siniflar.find(s=>s.id===sid);
      if(eski&&eski.gun&&data.gun&&eski.gun!==data.gun)data.gunGecmisi=[...(eski.gunGecmisi||[]),{gun:eski.gun,bitis:bugunTarih()}]; // ders günü geçmişi: bu tarihe kadar eski günde
      if(eski){
        const _k=kaymaFormOku(eski,data.gun);
        if(_k.hata){btn.disabled=false;setSyncing(false);eksikGoster('m-sinif',['si-kayma'],_k.hata);return;}
        if(String(_k.liste)!==String(eski.donemGunKayma||[]))data.donemGunKayma=_k.liste;
      }
      if(eski){ // hak edişi ödenmemiş eğitmen sınıftan ayrılırsa borcu kaybolur: önce ödenir
        let _b=[];try{egOdemeBekleyenler().filter(x=>x.siId===sid).forEach(x=>x.kisiler.forEach(k=>{if(!k.odendi&&![data.egitmenId,data.egitmen2Id].includes(k.egId))_b.push(k);}));}catch(e){}
        if(_b.length){btn.disabled=false;setSyncing(false);alert(_b[0].ad+': '+Math.round(_b.reduce((a,k)=>a+k.tutar,0)).toLocaleString(LC())+' ₺ '+L3('ödenmemiş hak edişi var. Önce Sınıf Detayları\'nda ödendi işaretleyin, sonra eğitmeni değiştirin.','unpaid. Mark it as paid in Class Details first, then change the instructor.','не выплачено. Сначала отметьте выплату, затем меняйте преподавателя.'));return;}
      }
      const farklar=eski?sinifFarklar({...eski,dansTuru:dansTuruId(eski)},data):[];
      btn.disabled=false;setSyncing(false);
      if(!farklar.length){showToast(t('onay_degisiklik_yok'),'error');return;}
      confirm_(onayBaslik('sinif_duzenle'),onayAciklama('sinif_duzenle'),async()=>{if(await onayIste('sinif_duzenle',sid,eski.ad,[],farklar,{id:sid,data}))closeModal('m-sinif');});
      return;
    } else {
      await db.collection('siniflar').add({...data,kayitlar:[]});
    }
    closeModal('m-sinif');_poll('siniflar');
  }catch(e){alert('Hata: '+e.message);}
  btn.disabled=false;setSyncing(false);
}
function seviyeListe(){return [['baslangic',L3('Başlangıç','Beginner','Начальный')],['baslangic_orta',L3('Başlangıç Orta','Lower Intermediate','Базовый')],['orta',L3('Orta','Intermediate','Средний')],['orta_ileri',L3('Orta İleri','Upper Intermediate','Средний+')],['ileri',L3('İleri','Advanced','Высокий')]];}
const SEVIYE_TR={baslangic:'Başlangıç',baslangic_orta:'Başlangıç Orta',orta:'Orta',orta_ileri:'Orta İleri',ileri:'İleri'};
function seviyeAd(v){const x=seviyeListe().find(a=>a[0]===v);return x?x[1]:'';}
function seviyeCubuk(v){const n=seviyeListe().findIndex(a=>a[0]===v)+1;return '<span class="sv-cb" aria-hidden="true">'+[4,5.5,7,8.5,10].map((h,i)=>'<i'+(i<n?' class="on"':'')+' style="height:'+h+'px"></i>').join('')+'</span>';}
function sinifHaftaMetni(si){try{const b=sinifAcilisBilgisi(si);if(!b||b.durum==='yok'||b.durum==='gelecek'||!(parseInt(b.hafta,10)>0))return '';
  const n=parseInt(b.hafta,10);return '('+L3(n+' Hafta',n+(n===1?' Week':' Weeks'),n+' нед.')+')';}catch(e){return '';}}
function seviyeHap(si){const a=seviyeAd(si.seviye);return a?'<span class="sv-hap">'+seviyeCubuk(si.seviye)+'<span>'+a+'</span></span>':'';}
var SINIF_SEVIYE_FILTRE='hepsi';
function setSinifSeviyeFiltre(g){SINIF_SEVIYE_FILTRE=g;renderSiniflar();}
function seviyeUygun(s){return SINIF_SEVIYE_FILTRE==='hepsi'||(SINIF_SEVIYE_FILTRE==='yok'?!seviyeAd(s.seviye):s.seviye===SINIF_SEVIYE_FILTRE);}
/* 'Seviyesi Boş' seçeneği yalnızca seviyesi girilmemiş sınıf varken çıkar */
function seviyeSecici(){
  const bos=S.siniflar.some(x=>!seviyeAd(x.seviye)),d=document.createElement('select');
  d.className='tema-sel';d.setAttribute('aria-label',L3('Sınıf Seviyesi','Class Level','Уровень группы'));d.style.flex='1 1 0';d.style.minWidth='0';
  d.innerHTML='<option value="hepsi">'+L3('Tüm seviyeler','All levels','Все уровни')+'</option>'+seviyeListe().map(a=>'<option value="'+a[0]+'"'+(SINIF_SEVIYE_FILTRE===a[0]?' selected':'')+'>'+a[1]+'</option>').join('')+(bos?'<option value="yok"'+(SINIF_SEVIYE_FILTRE==='yok'?' selected':'')+'>'+L3('Seviyesi Boş','No Level Set','Без уровня')+'</option>':'');
  if(SINIF_SEVIYE_FILTRE!=='hepsi')d.classList.add('og-durum-act');
  d.onchange=function(){setSinifSeviyeFiltre(this.value);};
  return d;
}
const SINIF_ALAN=[['seviye','Sınıf Seviyesi',v=>seviyeAd(v)||'—'],['dansTuru','Dans türü',v=>v?dansAdCevir(dansAd(v)):'—'],['ad','Ad',v=>v||'—'],['gun','Gün',v=>v||'—'],['saat','Saat',v=>v||'—'],['paket','Paket ücreti',v=>(Number(v)||0).toLocaleString(LC())+' ₺'],['tekders','Tek ders ücreti',v=>(Number(v)||0).toLocaleString(LC())+' ₺'],['asistanPct','Asistan %',v=>'%'+(Number(v)||0)],['egitmenId','Eğitmen',v=>v?((S.egitmenler.find(e=>e.id===v)||{}).ad||'?'):'—'],['egitmen2Id','2. eğitmen',v=>v?((S.egitmenler.find(e=>e.id===v)||{}).ad||'?'):'—'],['asistan2Pct','2. asistan %',v=>'%'+(Number(v)||0)],['donemBaslangic','Dönem başlangıcı',v=>v?formatDate(v):'—'],['acilisTarihi','Açılış tarihi',v=>v?formatDate(v):'—'],['donemGunKayma','Yeni gündeki ilk ders',v=>v&&v.length?formatDate(v[v.length-1]):'—']];
function sinifFarklar(eski,yeni){
  const r=[];
  for(const [k,ad,f] of SINIF_ALAN){if(k==='donemGunKayma'&&!(k in yeni))continue;const a=eski[k]??(typeof yeni[k]==='number'?0:null),b=yeni[k]??(typeof yeni[k]==='number'?0:null);if(String(a??'')!==String(b??''))r.push({ad,eski:f(eski[k]),yeni:f(yeni[k])});}
  return r;
}
ONAY_ISLEM.sinif_duzenle=async(a,ek)=>{
  const d=await db.collection('siniflar').doc(a.id).get();if(!d.exists)throw new OnayGecersiz();
  const eski=d.data();
  await db.collection('siniflar').doc(a.id).update(a.data);
  await sinifDegisiklikleriGunlukle(a.id,eski,a.data,ek);
  _poll('siniflar');
};
async function sinifLegacyKiraTemizle(){
  if(!EDIT_SINIF)return;
  setSyncing(true);
  try{
    await db.collection('siniflar').doc(EDIT_SINIF).update({kira:null});
    const si=S.siniflar.find(s=>s.id===EDIT_SINIF);
    if(si)si.kira=null;
    const legacyBox=document.getElementById('si-legacy-kira-box');
    if(legacyBox)legacyBox.style.display='none';
    _poll('siniflar');
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
// 'Yeni Gündeki İlk Ders' kaydının yanına yazılacak eski/yeni ders günü (yalnızca geçmiş bilgisi; hesap okumaz)
function kaymaGunleri(eski,yeni){
  const L=yeni.donemGunKayma||[];if(!L.length)return null;
  const G=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'],gunu=x=>x?G[new Date(x+'T00:00:00').getDay()]:'';
  const y=gunu(L[L.length-1]),gg=(eski.gunGecmisi||[]).slice(-1)[0];
  const e=[eski.gun,L.length<2&&gg&&gg.gun,gunu(L[L.length-2]||eski.donemBaslangic||eski.acilisTarihi)].find(x=>x&&x!==y);
  return e?{eski:e,yeni:y}:null;
}
// Sınıf düzenlemesinde hangi alanların değiştiğini tespit edip sinifGecmisi'ne kaydeder
async function sinifDegisiklikleriGunlukle(sinifId,eski,yeni,ek){
  const egAd=id=>id?(S.egitmenler.find(e=>e.id===id)?.ad||'—'):'—';
  const alanlar=[
    {key:'ad',olay:'ad_degisti',fmt:v=>v},
    {key:'seviye',olay:'seviye_degisti',fmt:v=>SEVIYE_TR[v]||'—'},
    {key:'gun',olay:'gun_degisti',fmt:v=>v},
    {key:'donemGunKayma',olay:'donem_kayma',fmt:v=>v&&v.length?formatDate(v[v.length-1]):'—'},
    {key:'saat',olay:'saat_degisti',fmt:v=>v},
    {key:'egitmenId',olay:'egitmen_degisti',fmt:v=>egAd(v)},
    {key:'paket',olay:'paket_ucreti_degisti',fmt:v=>(v||0).toLocaleString(LC())+' ₺'},
    {key:'tekders',olay:'tekders_ucreti_degisti',fmt:v=>(v||0).toLocaleString(LC())+' ₺'},
  ];
  for(const a of alanlar){
    const eskiDeger=eski[a.key]??(a.key==='ad'?'':0);
    const yeniDeger=yeni[a.key]??(a.key==='ad'?'':0);
    if(String(eskiDeger)===String(yeniDeger)||(a.key==='donemGunKayma'&&!('donemGunKayma' in yeni)))continue;
    const _kg=a.key==='donemGunKayma'?kaymaGunleri(eski,yeni):null;
    await sinifOlayEkle(sinifId,a.olay,a.fmt(eskiDeger),a.fmt(yeniDeger),_kg?{...(ek||{}),gunler:_kg}:ek);
  }
}
// ── DERS VİDEOLARI ──────────────────────────────────────
let EDIT_VIDEO_SINIF=null;
let VS_ACIK=new Set();

function openVideoSinifModal(id){
  EDIT_VIDEO_SINIF=id||null;
  if(id){
    const vs=S.videoSiniflar.find(v=>v.id===id);
    document.getElementById('vs-ad').value=vs?vs.ad:'';
    document.getElementById('vs-playlist').value=vs?vs.playlistId:'';
    document.getElementById('m-video-sinif-title').textContent=t('sinifi_duzenle');
  } else {
    document.getElementById('vs-ad').value='';
    document.getElementById('vs-playlist').value='';
    document.getElementById('m-video-sinif-title').textContent=t('sinif_playlist_ekle_baslik');
  }
  openModal('m-video-sinif');
}
async function saveVideoSinif(){
  const ad=document.getElementById('vs-ad').value.trim();
  const playlistId=document.getElementById('vs-playlist').value.trim();
  if(!ad||!playlistId)return;
  const btn=document.getElementById('btn-save-vs');btn.disabled=true;setSyncing(true);
  const data={ad,playlistId,sinifId:(document.getElementById('vs-sinif')||{}).value||null};
  try{
    if(EDIT_VIDEO_SINIF){
      await db.collection('videoSiniflar').doc(EDIT_VIDEO_SINIF).update(data);
      delete VIDEO_CACHE[playlistId];
    } else {
      await db.collection('videoSiniflar').add(data);
    }
    closeModal('m-video-sinif');_poll('videoSiniflar');
  }catch(e){alert('Hata: '+e.message);}
  btn.disabled=false;setSyncing(false);
}
async function silVideoSinif(id){
  confirm_('Sınıfı Sil','Bu sınıf kaydı silinecek (YouTube\'daki videolar etkilenmez).',async()=>{
    setSyncing(true);
    const _y=yedekAl([['videoSiniflar',id]]);
    await db.collection('videoSiniflar').doc(id).delete();
    _poll('videoSiniflar');setSyncing(false);
    if(_y.length)geriAlBildirimi('Sınıf silindi',()=>yedegiGeriYukle(_y));
  });
}
function toggleVideoSinif(id){
  if(VS_ACIK.has(id))VS_ACIK.delete(id);else VS_ACIK.add(id);
  renderVideolar();
}
let VS_MENU_OPEN=null;
function toggleVideoMenu(id){
  VS_MENU_OPEN=(VS_MENU_OPEN===id)?null:id;
  renderVideolar();
}
document.addEventListener('click',(e)=>{
  if(VS_MENU_OPEN&&!e.target.closest('.vk-dots')&&!e.target.closest('.vk-menu')){
    VS_MENU_OPEN=null;renderVideolar();
  }
});
let VS_SORT={}; // id -> 'desc' (yeni->eski, varsayılan) | 'asc' (eski->yeni)
function setVideoSort(id,playlistId,order){
  VS_SORT[id]=order;
  renderCardVideos(id,playlistId);
}
// Başlığın başındaki "4 Ağustos 2026" gibi Türkçe tarihi ayrıştırır
function parseTitleDate(title){
  if(!title)return null;
  const m=title.match(/(\d{1,2})\s+(Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık)\s+(\d{4})/i);
  if(!m)return null;
  const gun=parseInt(m[1]);
  const ayIdx=AYLAR.findIndex(a=>a.toLocaleLowerCase(LC())===m[2].toLocaleLowerCase(LC()));
  const yil=parseInt(m[3]);
  if(ayIdx<0||isNaN(gun)||isNaN(yil))return null;
  return new Date(yil,ayIdx,gun).getTime();
}
async function loadPlaylistInto(playlistId,id){
  const elId='vs-videos-'+id;
  const el=document.getElementById(elId);
  if(!el)return;
  const cached=VIDEO_CACHE[playlistId];
  if(cached&&(Date.now()-cached.ts)<YT_CACHE_MS){
    renderCardVideos(id,playlistId);
    return;
  }
  el.innerHTML='<div style="padding:14px 0;font-size:13px;color:var(--text3);">'+t('videolar_yukleniyor')+'</div>';
  try{
    const items=await fetchPlaylistVideos(playlistId);
    VIDEO_CACHE[playlistId]={items,ts:Date.now()};
    renderCardVideos(id,playlistId);
  }catch(e){
    el.innerHTML='<div style="padding:14px 0;font-size:13px;color:var(--text3);">'+t('videolar_yuklenemedi')+'<br><span style="opacity:.7;">'+(e.message||'')+'</span></div>';
  }
}
function renderCardVideos(id,playlistId){
  const el=document.getElementById('vs-videos-'+id);
  if(!el)return;
  const cached=VIDEO_CACHE[playlistId];
  const items=cached?cached.items:[];
  const order=VS_SORT[id]||'desc';
  const sorted=[...items].sort((a,b)=>order==='asc'?a.parsedTs-b.parsedTs:b.parsedTs-a.parsedTs);
  const sortRow=items.length?`<div style="display:flex;gap:8px;margin-bottom:10px;">
    <button class="btn ${order==='desc'?'btn-accent':'btn-ghost'} btn-sm" style="flex:1;" onclick="event.stopPropagation();setVideoSort('${id}','${playlistId.replace(/'/g,"\\'")}','desc')">↓ ${t('yeniden_eskiye')}</button>
    <button class="btn ${order==='asc'?'btn-accent':'btn-ghost'} btn-sm" style="flex:1;" onclick="event.stopPropagation();setVideoSort('${id}','${playlistId.replace(/'/g,"\\'")}','asc')">↑ ${t('eskiden_yeniye')}</button>
  </div>`:'';
  el.innerHTML=sortRow+renderVideoListHtml(sorted);
}
async function fetchPlaylistVideos(playlistId){
  const url=`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(playlistId)}&key=${YT_API_KEY}`;
  const r=await fetch(url);
  const data=await r.json();
  if(data.error)throw new Error(data.error.message||'YouTube API hatası');
  return (data.items||[]).filter(it=>it.snippet&&it.snippet.resourceId).map(it=>{
    const title=it.snippet.title;
    const tarih=it.snippet.publishedAt?it.snippet.publishedAt.slice(0,10):'';
    const parsedTs=parseTitleDate(title)??(tarih?new Date(tarih+'T00:00:00').getTime():0);
    return{
      videoId:it.snippet.resourceId.videoId,
      title,
      thumb:(it.snippet.thumbnails&&(it.snippet.thumbnails.medium||it.snippet.thumbnails.default)||{}).url||'',
      tarih,
      parsedTs,
    };
  });
}
function updateCardBadge(id){
  const vs=S.videoSiniflar.find(v=>v.id===id);
  if(!vs)return;
  const cached=VIDEO_CACHE[vs.playlistId];
  const badgeEl=document.getElementById('vs-badge-'+id);
  if(badgeEl&&cached)badgeEl.textContent=cached.items.length?cached.items.length+' '+t('video'):t('henuz_video_yok');
}
async function ensureVideoCount(id,playlistId){
  const cached=VIDEO_CACHE[playlistId];
  if(cached&&(Date.now()-cached.ts)<YT_CACHE_MS){updateCardBadge(id);return;}
  try{
    const items=await fetchPlaylistVideos(playlistId);
    VIDEO_CACHE[playlistId]={items,ts:Date.now()};
    updateCardBadge(id);
    if(VS_ACIK.has(id))renderCardVideos(id,playlistId);
  }catch(e){
    const badgeEl=document.getElementById('vs-badge-'+id);
    if(badgeEl)badgeEl.textContent='—';
  }
}
function renderVideoListHtml(items){
  if(!items.length)return '<div style="padding:14px 0;font-size:13px;color:var(--text3);">'+t('playlist_bos')+'</div>';
  return '<div style="display:flex;flex-direction:column;gap:8px;">'+items.map(v=>`
    <a href="https://www.youtube.com/watch?v=${v.videoId}" target="_blank" rel="noopener" onclick="event.stopPropagation();" style="display:flex;gap:10px;text-decoration:none;color:inherit;background:var(--surface2);border:1px solid var(--border2);border-radius:var(--radius-sm);padding:8px;">
      <img src="${v.thumb}" style="width:88px;height:50px;object-fit:cover;border-radius:6px;flex-shrink:0;background:var(--border);" loading="lazy"/>
      <div style="min-width:0;flex:1;">
        <div style="font-size:13px;font-weight:500;line-height:1.3;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">${v.title}</div>
        <div style="font-size:11px;color:var(--text3);margin-top:3px;">${formatDate(v.tarih)}</div>
      </div>
    </a>`).join('')+'</div>';
}
function renderVideolar(){
  const el=document.getElementById('videolar-list');
  if(!el)return;
  const liste=[...S.videoSiniflar].sort((a,b)=>a.ad.localeCompare(b.ad,'tr'));
  if(!liste.length){
    el.className='';
    el.innerHTML='<div class="empty"><div class="empty-icon">🎬</div><div class="empty-text">'+t('empty_sinif')+'</div>'+bosCta('İlk sınıfı ekle','openVideoSinifModal()')+'</div>';
    return;
  }
  el.className='video-grid';
  el.innerHTML=liste.map((vs,i)=>{
    const acik=VS_ACIK.has(vs.id);
    const renk=RENK_BAR[i%RENK_BAR.length];
    const cached=VIDEO_CACHE[vs.playlistId];
    const badgeMetin=cached?(cached.items.length?cached.items.length+' '+t('video'):t('henuz_video_yok')):t('yukleniyor');
    return `<div class="video-kart${acik?' expanded':''}" id="vs-card-${vs.id}" style="--vk-c:${renk};" onclick="toggleVideoSinif('${vs.id}')">
      <div class="vk-satir">
      <div class="vk-ikon">🎬</div>
      <div class="vk-metin"><div class="vk-ad">${vs.ad}</div><span class="vk-badge" id="vs-badge-${vs.id}">${badgeMetin}</span></div>
      <span class="vk-dots" onclick="event.stopPropagation();toggleVideoMenu('${vs.id}')">⋯</span>
      <span class="vk-chevron">⌄</span>
      </div>
      ${VS_MENU_OPEN===vs.id?`
        <div class="vk-menu" onclick="event.stopPropagation();">
          <button onclick="toggleVideoMenu(null);openVideoSinifModal('${vs.id}')">${t('btn_duzenle')}</button>
          <div class="vk-menu-divider"></div>
          <button class="danger" onclick="toggleVideoMenu(null);silVideoSinif('${vs.id}')">🗑 ${t('btn_sil')}</button>
        </div>
      `:''}
      ${acik?`<div id="vs-videos-${vs.id}"></div>`:''}
    </div>`;
  }).join('');
  // Açık olan kartlar için video listesini (yeniden render sonrası) tazele
  VS_ACIK.forEach(id=>{
    const vs=liste.find(v=>v.id===id);
    if(vs)loadPlaylistInto(vs.playlistId,id);
  });
  // Tüm kartlar için video sayısını arka planda getir (badge güncellensin)
  liste.forEach(vs=>{if(vs.playlistId)ensureVideoCount(vs.id,vs.playlistId);});
}

// Sınıf geçmişi günlüğü — ad/gün/saat/eğitmen/ücret/pasife-alma değişikliklerini tarihiyle tutar
async function sinifOlayEkle(sinifId,olay,eskiDeger,yeniDeger,ek){
  try{
    const yeniKayit={sinifId,olay,eskiDeger:eskiDeger??null,yeniDeger:yeniDeger??null,tarih:bugunTarih(),olusturma:Date.now(),kullanici:(typeof AUTH!=='undefined'&&AUTH&&AUTH.email)||null,...(ek||{})};
    const result=await db.collection('sinifGecmisi').add(yeniKayit);
    S.sinifGecmisi.push({...yeniKayit,id:result.id});
  }catch(e){/* günlük tutulamazsa sessizce geç, ana işlemi engellemez */}
}
function sinifDigerToggle(){const d=document.getElementById('sd-diger'),b=document.getElementById('sd-diger-btn');if(!d||!b)return;const ac=d.style.display==='none';d.style.display=ac?'block':'none';b.setAttribute('aria-expanded',ac?'true':'false');b.textContent=b.textContent.replace(/[▾▴]/,ac?'▴':'▾');}
async function sinifDurumToggle(id){
  const si=S.siniflar.find(s=>s.id===id);
  if(!si)return;
  const yeniDurum=si.durum==='pasif'?'aktif':'pasif';
  const mesaj=yeniDurum==='pasif'
    ?si.ad+L3(' kapatılacak. Sınıf listesinde "Kapalı Sınıflar" bölümüne taşınır; ödemeler ve geçmiş kayıtlar korunur.',' will be closed. It moves to the "Closed Classes" section of the class list; payments and past records are kept.',' будет закрыт. Он переместится в раздел «Закрытые классы» списка классов; платежи и прошлые записи сохраняются.')
    :si.ad+L3(' yeniden açılacak.',' will be reopened.',' будет открыт заново.');
  confirm_(yeniDurum==='pasif'?'Sınıfı Kapat':'Sınıfı Yeniden Aç', onayMesaji(mesaj,'sinif_kapat'), (_n,kapanis)=>onayIste(yeniDurum==='pasif'?'sinif_kapat':'sinif_ac',id,si.ad,[(si.gun||'')+' '+(si.saat||'')].concat(yeniDurum==='pasif'&&kapanis?['Kapanış tarihi: '+formatDate(kapanis)]:[]),[],{id,durum:yeniDurum,kapanisTarihi:yeniDurum==='pasif'?kapanis:null}),false,undefined,yeniDurum==='pasif'?L3('Sınıfın son açık olduğu gün (kapanış tarihi)','Last day the class is open (closing date)','Последний день работы класса (дата закрытия)'):undefined);
}
ONAY_ISLEM.sinif_durum=async(a,ek)=>{
  const d=await db.collection('siniflar').doc(a.id).get();if(!d.exists)throw new OnayGecersiz();
  await db.collection('siniflar').doc(a.id).update({durum:a.durum,kapanisTarihi:a.durum==='pasif'?(a.kapanisTarihi||bugunTarih()):null});
  await sinifOlayEkle(a.id,a.durum==='pasif'?'sinif_pasif':'sinif_aktif',null,null,ek);
  _poll('siniflar');
};
ONAY_ISLEM.sinif_kapat=ONAY_ISLEM.sinif_durum;ONAY_ISLEM.sinif_ac=ONAY_ISLEM.sinif_durum;
function setSOSeg(v){SEG_TIP=v;document.getElementById('so-seg-paket').classList.toggle('active',v==='paket');document.getElementById('so-seg-tekders').classList.toggle('active',v==='tekders');updateSOInfo();}
function updateSOInfo(){const s=S.siniflar.find(x=>x.id===CUR_SINIF);if(!s)return;const el=document.getElementById('so-paket-info');if(SEG_TIP==='paket')el.innerHTML=`<span style="color:var(--green);font-weight:600;">4 ders hakkı</span> · <span style="color:var(--accent);font-weight:600;">${(s.paket||0).toLocaleString(LC())} ₺</span> · 28 gün`;else el.innerHTML=`<span style="color:var(--cyan);font-weight:600;">1 ders hakkı</span> · <span style="color:var(--accent);font-weight:600;">${(s.tekders||0).toLocaleString(LC())} ₺</span> · 7 gün`;}
function openSinifOgrenci(id){
  CUR_SINIF=id;SEG_TIP='paket';
  const si=S.siniflar.find(s=>s.id===id);
  const kayitliIds=new Set((si.kayitlar||[]).map(k=>k.ogrenciId));
  SO_MUSAIT=S.ogrenciler
    .filter(o=>!kayitliIds.has(o.id)&&ogSayilanAktifMi(o))
    .sort((a,b)=>(a.ad+' '+(a.soyad||'')).localeCompare(b.ad+' '+(b.soyad||''),'tr'));
  SO_SECILEN=[];
  document.getElementById('so-search').value='';
  document.getElementById('so-chips').style.display='none';
  document.getElementById('so-chips').innerHTML='';
  soAra('');
  openModal('m-sinif-ogrenci');
}
async function saveSinifOgrenci(){
  if(!SO_SECILEN.length||!CUR_SINIF)return;
  const btn=document.getElementById('btn-save-so');btn.disabled=true;setSyncing(true);
  const si=S.siniflar.find(s=>s.id===CUR_SINIF);
  const hak=4;
  const bas=bugunTarih();
  const bit=addDays(bas,28);
  const yeniKayitlar=SO_SECILEN.map((o,i)=>({id:'k'+(Date.now()+i),ogrenciId:o.id,tip:SEG_TIP,hak,basTarih:bas,bitisTarih:bit}));
  // Firestore'daki güncel kayitlar'ı çek, sonra üzerine ekle (race condition önlemi)
  try{
    const fresh=await db.collection('siniflar').doc(CUR_SINIF).get();
    const mevcutKayitlar=fresh.exists?(fresh.data().kayitlar||[]):(si.kayitlar||[]);
    const zatenVar=new Set(mevcutKayitlar.map(k=>k.ogrenciId));const kayitlar=[...mevcutKayitlar,...yeniKayitlar.filter((k,i,a)=>!zatenVar.has(k.ogrenciId)&&a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i)];
    await db.collection('siniflar').doc(CUR_SINIF).update({kayitlar});
    // Local state güncelle
    const idx=S.siniflar.findIndex(s=>s.id===CUR_SINIF);
    if(idx>=0)S.siniflar[idx]={...S.siniflar[idx],kayitlar};
    Promise.all(yeniKayitlar.map(k=>ogrenciOlayEkle(k.ogrenciId,CUR_SINIF,si?si.ad:null,'giris')));
    closeModal('m-sinif-ogrenci');
    renderAll();
    _poll('siniflar');
  }catch(e){alert('Hata: '+e.message);}
  btn.disabled=false;setSyncing(false);
}

// ── KAYIT İŞLEM ────────────────────────────────────────
// Zincirde bir ödemenin paketinin NEREDEN başlayacağı. ESKİ ödemeler (zincirDevam bayrağı yok) birebir eski kuralla hesaplanır
// (mevcut ders haklarına dokunulmaz). YENİ girilen ödemelerde (zincirDevam:true) paket, ödeme gecikse de önceki paketin
// bittiği yerden devam eder; yalnızca öğrenci arada pasife alınmış/sınıftan çıkmışsa ya da 28 günden fazla gecikmişse ödeme gününden başlar.
// Manuel haklar önceki paketin hemen ardında durur ve ders günü geçtikçe tükenir. Yeni ödeme (manuelKural) onların yerini
// değiştirmez, arkalarına eklenir: ödeme eklenince/silinince manuel sayısı değişmez, geçmiş manuel geri gelmez.
function manuelTuket(D,k,od,zincirBitis,si,gecersizFn,dsFn,pasifAr){
  if(!od||!od.manuelKural)return zincirBitis;
  D.kural=true;if(!zincirBitis)return zincirBitis;
  const ot=od.tarih||'';let kes='',dur='';
  (pasifAr||[]).forEach(a=>{if(!pasifUzunMu(a)||a[1]<PASIF_ARTI_KURAL_TARIHI)return;if(a[1]<=ot){if(a[1]>kes)kes=a[1];}else if(!dur||pasifKesGun(a)<dur)dur=pasifKesGun(a);}); // sonraki uzun pasif: oradan itibaren manuel sıfırlanır
  let havuz=od.manuelHavuz||0,azalt=0,azGun='';
  if(k){
    // ödemeden SONRA verilen manuel ödemenin arkasında durur; sonra düşülen, geçmiş günlere dokunmaz (önce ileride duran manuelden, yoksa paketin sonundan)
    const sn=(k.manuelGecmis||[]).filter(e=>(e.zaman||0)>od.manuelKural&&e.adet);
    const net=sn.reduce((t,e)=>t+e.adet,0);
    havuz=(kes?pasifArtiManuel(k,kes):(k.manuelHak||0))-net-D.kul.filter(x=>x>=kes).length;
    if(net<0){azalt=-net;azGun=sn.filter(e=>e.adet<0).map(e=>e.tarih||bugunTarihDe(new Date(e.zaman))).sort().pop();}
  }
  const gun=[];let t=sinifSonrakiDers(si,zincirBitis),g=0;
  while(gun.length<havuz&&g++<900){const d=dsFn(t);if(dur&&d>=dur)break;if(!gecersizFn(d))gun.push([d,new Date(t.getFullYear(),t.getMonth(),t.getDate())]);t=sinifSonrakiDers(si,t);}
  while(azalt>0&&gun.length&&gun[gun.length-1][0]>=azGun){gun.pop();azalt--;}
  gun.forEach(x=>D.kul.push(x[0]));
  return gun.length?gun[gun.length-1][1]:zincirBitis;
}
function zincirDonemBasi(od,zincirBitis,odemeIlkDers,ogId,siId,gecersizFn,dateStrFn,pasifAr){
  const _si=S.siniflar.find(x=>x.id===siId);
  const sonraki=()=>{let d=sinifSonrakiDers(_si,zincirBitis);while(gecersizFn(dateStrFn(d)))d=sinifSonrakiDers(_si,d);return d;};
  // Normal TEK DERS ödemeleri (hediye olmayanlar) geldikçe ödenir: ödeme gününe sabit kalır, zincire geriye doğru yedirilmez
  if(!(od&&od.zincirDevam)||(od.odTip==='tekders'&&!od.hediye)){
    if(odemeIlkDers.getTime()===zincirBitis.getTime())return od&&od.manuelKural?sonraki():new Date(zincirBitis);
    if(odemeIlkDers<zincirBitis)return sonraki();
    return odemeIlkDers;
  }
  if(pasifAr&&pasifAr.length){const _zb=dateStrFn(zincirBitis),_od=(od&&od.tarih)||'';if(pasifAr.some(a=>pasifUzunMu(a)&&(a[0]>_zb||a[2]||a[1]>=PASIF_ARTI_KURAL_TARIHI)&&_od>=a[1]&&(_zb<a[1]||!(od.sinir4||_od>=PASIF_SIFIR_TARIHI))))return odemeIlkDers;} // üst üste binme düzeltmesi yalnız yeni girilen ödemede (mevcut haklar değişmez) // paket pasife alınmadan ÖNCE bitmişti, 4 haftadan uzun pasif kaldı: yeni ödeme sıfırdan başlar
  const sn=sonraki();
  if(odemeIlkDers<=sn)return sn;
  if((od.tarih||'')>='2026-12-16'){const _on=(S.odemeler||[]).filter(x=>x.id!==od.id&&x.ogrenciId===ogId&&x.sinifId===siId&&x.tarih&&x.tarih<(od.tarih||'')).sort((a,b)=>a.tarih.localeCompare(b.tarih)).pop();if(_on&&_on.odTip==='tekders'&&!_on.hediye)return odemeIlkDers;} // tek dersten pakete geçiş: ödeme gününden başlar
  let _pg=0;if(pasifAr&&pasifAr.length){for(let d=new Date(sn.getFullYear(),sn.getMonth(),sn.getDate());d<odemeIlkDers;d.setDate(d.getDate()+1)){if(tarihDondurulmusMu(pasifAr,dateStrFn(d)))_pg++;}} // pasifken geçen günler boşluğa sayılmaz
  if(od.sinir4){let _k=0,_t=new Date(sn);while(_t<odemeIlkDers&&_k<4){if(!gecersizFn(dateStrFn(_t)))_k++;_t=sinifSonrakiDers(_si,_t);}if(_k>=4)return odemeIlkDers;}
  else if(Math.round((odemeIlkDers-sn)/86400000)-_pg>28)return odemeIlkDers;
  const bas=dateStrFn(zincirBitis),son=od.tarih||'';
  const ara=(S.ogrenciGecmisi||[]).some(e=>e.ogrenciId===ogId&&e.tarih&&e.tarih>bas&&e.tarih<=son&&((e.olay==='pasif'&&!(pasifAr&&pasifAr.some(a=>a[0]===e.tarih)))||((e.olay==='cikis'||e.olay==='giris')&&e.sinifId===siId&&!(e.cikarma&&(od.olusturma||0)<(e.olusturma||0)))));
  return ara?odemeIlkDers:sn; // cikarma: 'Sınıftan Çıkar' ödemeden SONRA yapıldıysa ödemenin ders günleri kaymaz
}
// Bir öğrencinin bir sınıftaki ödemelerinden, GÜNCEL TARİHİ GERÇEKTEN KAPSAYAN
// (süresi henüz dolmamış) ödemeyi bulur. Süresi geçmiş ödemeler döndürülmez.
function guncelDonemOdemesiBul(ogId,siId){
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return null;
  const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  if(!k)return null;
  const ods=odemelerOgSinif(ogId,siId);
  const bugunStr=(()=>{const d=simdikiZaman();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');})();
  // Önce aylık tip ödemelerde, güncel ayı doğrudan kapsayan var mı bak
  const aylikEslesen=ods.find(o=>o.odTip==='aylik'&&odemeAyiKapsiyorMu(o,bugunStr));
  if(aylikEslesen)return aylikEslesen;
  if(k.tip!=='paket')return null;
  // Paket tipi kayıt: hesaplaKayit ile aynı zincir mantığını, hangi ödemenin
  // dönem aralığının bugünü kapsadığını bulmak için ödeme bazında tekrar kuruyoruz.
  const gunNoTespit=sinifGunNo(si);
  const dersGunu=gunNoTespit>=0?gunNoTespit:1;
  const bugun=simdikiZaman();bugun.setHours(0,0,0,0);
  const tatilSet=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);
  function dateStr(t){const y=t.getFullYear(),m=String(t.getMonth()+1).padStart(2,'0'),d=String(t.getDate()).padStart(2,'0');return y+'-'+m+'-'+d;}
  function ilkDersGunu(tarihStr){return sinifIlkDers(si,tarihStr,dersGunu);}
  function nDersSonra(bas,n){let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());let sayac=1;while(tatilSet.has(dateStr(t))){t=sinifSonrakiDers(si,t);}while(sayac<n){t=sinifSonrakiDers(si,t);if(!tatilSet.has(dateStr(t)))sayac++;}return t;}
  const siraliOd=ods.filter(o=>o.tarih).sort(odSirala);
  if(!siraliOd.length)return null;
  let zincirBitis=null;const gorulenDonem1=new Set(),_mD={kul:[]};
  for(const od of siraliOd){
    const dersSayisi=odemeDersSayisiTekil(od,gorulenDonem1);
    let donemBas;
    if(!zincirBitis){
      donemBas=ilkDersGunu(od.zincirBas&&od.zincirBas>odBasGun(od)?od.zincirBas:odBasGun(od));
    } else {
      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,si,x=>tatilSet.has(x),dateStr);
      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(odBasGun(od)),ogId,siId,x=>tatilSet.has(x),dateStr);
    }
    const donemBitis=nDersSonra(donemBas,dersSayisi);
    if(donemBas<=bugun&&bugun<=donemBitis)return od;
    zincirBitis=donemBitis;
  }
  return null;
}
// Bir öğrencinin bir sınıftaki kaydı için, "dondur"/"çöz" günlüğünden (bkz.
// toggleDondur → ogrenciOlayEkle) DONDURULMUŞ takvim aralıklarını çıkarır.
// Her aralık [baslangic, bitis) — baslangic dondurma tarihi (o günden itibaren
// ders sayılmaz), bitis ise çözme tarihi (o günden itibaren tekrar sayılır).
// Hâlâ dondurulmuş durumdaysa (son olay "dondur", eşleşen bir "çöz" yok) aralık
// ileriye doğru açık bırakılır — dondurma çözülene kadar hiçbir hafta sayılmaz.
// Bu sayede "kaç ders kaldı"/"bitiş tarihi" ve hakediş hesapları, dondurulan
// haftaları atlayıp devam ettiği yerden saymaya devam eder — dondurulan
// haftalar boyunca ders verilmiş/kazanılmış gibi görünmez, çözülünce de
// dönem/bitiş tarihi otomatik olarak dondurulan süre kadar ileri kayar.
// Pasif süresince hak donar (bkz. 17-pasif-hak-devam): öğrenci geçmişindeki pasif→aktif aralıkları. Yalnızca KURAL_TARIHI ve sonrasında kapanan ya da hâlâ açık aralıklar.
const PASIF_KURAL_TARIHI='2026-12-10';
function bugunTarihDe(t){return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');}
// ── DERS SAATİ ── o günün dersi, sınıfın ders saati gelince yapılmış sayılır
function dersDk(s){const m=/^(\d{1,2})[:.](\d{2})/.exec(String(s||'').trim());return m?+m[1]*60+ +m[2]:null;}
function saatGeldiMi(saat){const d=dersDk(saat),n=simdikiZaman();return d!=null&&n.getHours()*60+n.getMinutes()>=d;}
function dersSiniri(si){ // henüz yapılmamış derslerin başladığı gün: bugün; bugünkü dersin saati geldiyse yarın
  const b=bugunTarih();return si&&saatGeldiMi(si.saat)&&sinifGunTarihte(si,b)===new Date(b+'T00:00:00').getDay()?donmaGun(b,1):b;
}
function dersYapilanlar(ogId){ // öğrencinin bugün dersi yapılmış sınıfları (pasif/aktif olayına yazılır)
  const b=bugunTarih(),l={};[...S.siniflar,...((typeof S_RAW!=='undefined'&&S_RAW&&S_RAW.siniflar)||[])].forEach(si=>{if((si.kayitlar||[]).some(k=>k.ogrenciId===ogId)&&dersSiniri(si)>b)l[si.id]=1;});return Object.keys(l);
}
function cozGun(g){return g.dersYapildi?donmaGun(g.tarih,1):g.tarih;} // çözme dersten sonraysa o günün dersi donuk kalır
function pasifKesGun(a){return a.d0?donmaGun(a[0],1):a[0];} // pasife alma dersten sonraysa o günün dersi yapılmıştır
function odBasGun(od){return od.dersBas&&od.dersBas>od.tarih?od.dersBas:od.tarih;}
function pasifUzunMu(a){return a[0]>=PASIF_SIFIR_TARIHI?a[0]<a[1]:Math.round((new Date(a[1]+'T00:00:00')-new Date(a[0]+'T00:00:00'))/86400000)>=28;} // bu tarihten sonra pasife alınanın hakkı hemen, öncekilerin 4 haftada sıfırlanır
const PASIF_SIFIR_TARIHI='2026-12-25';
const PASIF_ARTI_KURAL_TARIHI='2026-12-13'; // artı ders sıfırlama kuralı: bu tarih ve sonrasında biten/süren uzun pasif aralıklar
function pasifArtiKesTarihi(pasifAr,dsFn,bas,bitis,odT){ // paket pasife alındığında hâlâ derslik, pasiflik 28 gün+ sürdü: kesim tarihi (pasife alınma günü), yoksa ''
  for(const a of (pasifAr||[])){if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&String(odT||'')<a[1]&&dsFn(bitis)>=a[1])return pasifKesGun(a);}
  return '';
}
function pasifArtiSonDers(si,bas,kt,gecersizFn,dsFn){ // kesim tarihinden önceki son geçerli ders; yoksa başlangıçtan 1 gün önce
  let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()),son=null,g=0;
  while(g++<400&&dsFn(t)<kt){if(!gecersizFn(dsFn(t)))son=new Date(t);t=sinifSonrakiDers(si,t);}
  if(!son&&kt>=PASIF_SIFIR_TARIHI){son=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());while(dsFn(son)>=kt)son.setDate(son.getDate()-7);}
  return son||new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()-1);
}
function pasifArtiManuel(k,a1){ // uzun pasif sonrası: yalnızca aktife alma gününden SONRA verilen manuel haklar kalır (eskiler sıfırlanır)
  let t=0;(k.manuelGecmis||[]).forEach(e=>{const d=e.tarih||(e.zaman?bugunTarihDe(new Date(e.zaman)):'');if(d&&d>=a1)t+=(e.adet||0);});
  return Math.max(0,Math.min(k.manuelHak||0,t));
}
function pasifBaslangicTahmin(og){ // pasife alınma tarihi kayıtlı olmayan eski pasif: son ödeme + 28 gün (en geç bugün−28), yoksa null
  const ds=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
  const ts=(S.odemeler||[]).filter(o=>o.ogrenciId===og.id&&o.tarih).map(o=>String(o.tarih).slice(0,10)).sort();
  if(!ts.length)return null;
  const d=new Date(ts[ts.length-1]+'T00:00:00');d.setDate(d.getDate()+28);
  const lim=simdikiZaman();lim.setHours(0,0,0,0);lim.setDate(lim.getDate()-28);
  const e=ds(d);return e<=ds(lim)?e:null;
}
function ogrenciPasifAraliklari(ogId,siId){
  const og=(S.ogrenciler||[]).find(x=>x.id===ogId);if(!og)return[];
  const ds=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
  const ev=(S.ogrenciGecmisi||[]).filter(g=>g.ogrenciId===ogId&&(g.olay==='pasif'||g.olay==='aktif')&&g.tarih)
    .sort((a,b)=>a.tarih.localeCompare(b.tarih)||(a.olusturma||0)-(b.olusturma||0));
  const ar=[];let acik=null,_d0=false;const _yap=g=>!!siId&&(g.dersYapildi||[]).includes(siId);
  let _bilK=false;const _pasifOlay=ev.some(g=>g.olay==='pasif');
  ev.forEach(g=>{if(g.olay==='pasif'){if(acik==null||g.tarih>=PASIF_SIFIR_TARIHI){acik=g.tarih;_d0=_yap(g);}}else if(acik!=null){const a=[acik,g.tarih];if(_d0)a.d0=true;if(_yap(g)&&acik<g.tarih)a.d1=true;ar.push(a);acik=null;_d0=false;}
    else if(!_pasifOlay&&!_bilK){_bilK=true;const t=pasifBaslangicTahmin(og);if(t&&t<g.tarih)ar.push([t,g.tarih,true]);}}); // tarihsiz eski pasif aktife alındı: pasif olayı yok, tahmini başlangıç
  if((og.durum||'aktif')==='pasif'){
    if(acik==null&&og.pasifTarih)acik=ds(new Date(og.pasifTarih));
    let bil=false;if(acik==null&&!ev.some(g=>g.olay==='pasif')){const t=pasifBaslangicTahmin(og);if(t){acik=t;bil=true;}}
    if(acik!=null){const y=simdikiZaman();y.setHours(0,0,0,0);y.setDate(y.getDate()+1);const a=bil?[acik,ds(y),true]:[acik,ds(y)];if(_d0)a.d0=true;ar.push(a);}
  }
  return ar.filter(a=>a[1]>=PASIF_KURAL_TARIHI);
}
// ── SÜRELİ DONDURMA ── kural: 12 ayda sınıf başına standart 4 ders (tek seferde), okul öğrencisi 8 ders (bölünebilir). Tatil/iptal günü haktan düşmez.
// Olay: ogrenciGecmisi 'dondur' + donma:{son (son donuk gün), ders (verilen ders), acik (bitiş seçilmedi), onceki (taşınan dondurma)}; tarih = başlangıç
const DONMA_HAK=4,DONMA_HAK_OGR=8,DONMA_EN_AZ=2;
const donmaEnAz=kalan=>Math.max(1,Math.min(DONMA_EN_AZ,kalan)); // en az 2 ders; hakkı 1 ders kalan o 1 dersi dondurabilir
function donmaGun(t,n){const d=new Date(t+'T00:00:00');d.setDate(d.getDate()+n);return _gunStr(d);}
function donmaDersYuru(si,bas,fn){ // başlangıçtan itibaren geçerli (tatil/iptal olmayan) ders günleri; fn true dönünce durur
  const no=sinifGunNo(si),kapali=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);
  let d=sinifIlkDers(si,bas,no>=0?no:1);
  for(let i=0;i<300;i++){const t=_gunStr(d);if(!kapali.has(t)&&fn(t))return t;d=sinifSonrakiDers(si,d);}
  return null;
}
function donmaDersSay(si,bas,bit){let n=0;if(si&&bas<bit)donmaDersYuru(si,bas,t=>{if(t>=bit)return true;n++;});return n;} // [bas,bit)
function donmaSonu(si,bas,n){let k=0;const donus=donmaDersYuru(si,bas,()=>k++===n);return donmaGun(donus||donmaGun(bas,n*7),-1);} // n ders donunca son donuk gün = dönüş dersinden bir önceki gün
function donmaOlaylari(ogId,siId){return S.ogrenciGecmisi.filter(g=>g.ogrenciId===ogId&&g.sinifId===siId&&g.olay==='dondur'&&g.donma&&g.tarih);}
function donmaBitisi(g){ // ilk donuk OLMAYAN gün: elle çözme / sınıftan ayrılma / süre sonu, hangisi önceyse
  let b=donmaGun(g.donma.son,1);
  S.ogrenciGecmisi.forEach(x=>{if(x.ogrenciId===g.ogrenciId&&x.sinifId===g.sinifId&&(x.olay==='coz'||x.olay==='cikis')&&x.tarih&&(x.olusturma||0)>=(g.olusturma||0)&&x!==g&&cozGun(x)<b)b=cozGun(x);});
  return b<g.tarih?g.tarih:b;
}
// Günü henüz gelmemiş otomatik çözme sayılmaz: tarihi ileri olan bir cihaz erken çözdüyse dondurma sürer (donmaEsitle geri düzeltir)
function donmaErkenCoz(g){return S.ogrenciGecmisi.find(x=>x.otomatik&&x.olay==='coz'&&x.id==='coz_'+g.id&&x.tarih>bugunTarih());}
function donmaKapandiMi(g){return S.ogrenciGecmisi.some(x=>!(x.otomatik&&x.olay==='coz'&&x.tarih>bugunTarih())&&x.ogrenciId===g.ogrenciId&&x.sinifId===g.sinifId&&(x.olay==='coz'||x.olay==='cikis')&&(x.olusturma||0)>=(g.olusturma||0));}
function donmaAktif(ogId,siId){const l=donmaOlaylari(ogId,siId).filter(g=>!donmaKapandiMi(g)).sort((a,b)=>(a.olusturma||0)-(b.olusturma||0));return l.length?l[l.length-1]:null;} // süren ya da planlı
function donmaPlan(ogId,siId){const g=donmaAktif(ogId,siId);return g&&g.tarih>bugunTarih()?g:null;}
function donmaDonemi(og,tarih){ // öğrencinin stüdyoya kayıt tarihinden itibaren 12 aylık dönem [bas,bit)
  const k=og&&og._ct?bugunTarihDe(new Date(og._ct)):tarih.slice(0,4)+'-01-01',p=k.split('-').map(Number),yil=y=>_gunStr(new Date(y,p[1]-1,p[2]));
  let y=+tarih.slice(0,4);if(yil(y)>tarih)y--;if(y<p[0])y=p[0];
  return{bas:yil(y),bit:yil(y+1)};
}
function donmaKullanim(ogId,siId,tarih,ogrenciMi){ // o tarihin 12 aylık döneminde bu sınıfta (taşındığı sınıflar dahil) kullanılan ve kalan dondurma hakkı
  const og=S.ogrenciler.find(o=>o.id===ogId),don=donmaDonemi(og,tarih||bugunTarih()),ids=new Set(donmaOlaylari(ogId,siId).map(g=>g.id));
  S.ogrenciGecmisi.forEach(g=>{if(g.ogrenciId===ogId&&g.sinifId===siId&&g.olay==='giris')(g.donmaDevir||[]).forEach(i=>ids.add(i));});
  let ders=0;
  S.ogrenciGecmisi.forEach(g=>{if(!ids.has(g.id)||!g.donma||g.tarih<don.bas||g.tarih>=don.bit)return;
    const si=sinifBulTum(g.sinifId);ders+=si?donmaDersSay(si,g.tarih,donmaBitisi(g)):(g.donma.ders||0);});
  const ogr=ogrenciMi==null?!!(og&&og.okulOgrencisi):!!ogrenciMi,hak=ogr?DONMA_HAK_OGR:DONMA_HAK;
  let kalan=Math.max(0,hak-ders);if(!ogr&&ders>0)kalan=0; // standart: tek seferde, bölünmez
  return{ogr,hak,ders,kalan,donem:don,ids:[...ids]};
}
function ogrenciDonukAraliklariniHesapla(ogId,siId){
  const olaylar=S.ogrenciGecmisi
    .filter(g=>g.ogrenciId===ogId&&g.sinifId===siId&&(g.olay==='dondur'||g.olay==='coz'||g.olay==='cikis')&&g.tarih)
    .sort((a,b)=>a.tarih.localeCompare(b.tarih)||(a.olusturma||0)-(b.olusturma||0));
  const araliklar=[];
  let acikBaslangic=null,sonGun=null; // sonGun: süreli dondurmanın son donuk günü (eski, süresiz dondurmada null)
  const kapat=t=>{const b=sonGun?donmaGun(sonGun,1):t;araliklar.push([acikBaslangic,b<t?b:t]);acikBaslangic=null;sonGun=null;};
  olaylar.forEach(g=>{
    if(g.olay==='dondur'){
      if(sonGun&&sonGun<g.tarih)kapat(g.tarih); // süresi dolmuş, sonra yeniden dondurulmuş
      if(acikBaslangic==null)acikBaslangic=g.tarih; // zaten dondurulmuşsa yinelenen olayı yok say
      if(g.donma&&g.donma.son)sonGun=g.donma.son;
    } else if(acikBaslangic!=null&&(g.olay==='coz'||sonGun))kapat(cozGun(g)); // süreli dondurma sınıftan ayrılınca da biter
  });
  if(acikBaslangic!=null&&sonGun)kapat('9999-12-31');
  if(acikBaslangic!=null){
    // Hâlâ dondurulmuş (çözülmemiş) — ileriye açık, ama nDersSonra/nDersTarihleri'nin
    // haftalık arama döngüsü sonsuza kadar (yıl 9999'a kadar!) dönmesin diye makul
    // bir ufuk (bugünden 2 yıl) ile sınırlıyoruz. Çözüldüğü an gerçek "çöz" tarihi
    // bu sınırın yerini alır ve tarihler doğru şekilde yeniden hesaplanır.
    const simdi=simdikiZaman();
    const sinir=new Date(simdi.getFullYear()+2,simdi.getMonth(),simdi.getDate());
    const sinirStr=sinir.getFullYear()+'-'+String(sinir.getMonth()+1).padStart(2,'0')+'-'+String(sinir.getDate()).padStart(2,'0');
    araliklar.push([acikBaslangic,sinirStr]);
  }
  return araliklar;
}
function tarihDondurulmusMu(araliklar,tarihStr){
  return araliklar.some(a=>(tarihStr>=a[0]&&tarihStr<a[1]&&!(a.d0&&tarihStr===a[0]))||(a.d1&&tarihStr===a[1]));
}
// Bir ödemenin kaç ders hakkı verdiği: Tek Ders ödemesi = 1 ders,
// aylık paket = kapsadığı ay sayısı × 4 (ay seçilmemişse 1 ay).
function odemeDersSayisi(od){
  if(od&&od.odTip==='tekders')return 1;
  const aySayisi=(od&&od.aylar||[]).length>0?od.aylar.length:1;
  return aySayisi*4;
}
// Bir ödemenin kapsadığı ders sayısı — AYNI dönem anahtarı (örn. d5) önceki bir ödemede zaten
// sayıldıysa tekrar sayılmaz. (Hatalı/tekrarlı "aylar" kaydı örn. '6. Dönem, 11. Dönem' ikinci
// ödemeye 4 ders fazla yazdırıp öğrenciye olmayan ders hakkı veriyordu.)
function odemeDersSayisiTekil(od,gorulen){
  if(od&&od.odTip==='tekders')return 1;
  const ay=(od&&od.aylar)||[];
  if(!ay.length)return 4;
  let yeni=0;
  ay.forEach((a,i)=>{if(ay.indexOf(a)===i&&!gorulen.has(a)){gorulen.add(a);yeni++;}});
  return yeni*4;
}
// Tarih sırası; aynı günde önce ücretli, sonra hediye paket, sonra hediye ders (eski günlerde sıra aynen: mevcut haklar değişmez)
function odSirala(a,b){const h=o=>!o.hediye?0:o.odTip==='tekders'?2:1;return a.tarih.localeCompare(b.tarih)||(a.tarih>=PASIF_SIFIR_TARIHI?h(a)-h(b):0);}
function dusBosBitis(bas,gecersizFn,dsFn){ // 0 derslik ödemenin bitişi: başlangıcından önceki son geçerli ders günü
  let g=0;const d=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate()-7);while(g++<200&&gecersizFn(dsFn(d)))d.setDate(d.getDate()-7);return d;
}
function hesaplaKayit(ogId,siId,manuelYok){
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return null;
  const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  if(!k)return null;
  const ods=odemelerOgSinif(ogId,siId);

  if(k.tip!=='paket')return{hak:k.hak,bitisTarih:k.bitisTarih};
  if(!ods.length)return{hak:0,bitisTarih:k.bitisTarih};

  const gunNoTespit=sinifGunNo(si);
  const dersGunu=gunNoTespit>=0?gunNoTespit:1;
  const bugun=new Date(dersSiniri(si)+'T00:00:00'); // bugünkü dersin saati geldiyse yarın: o ders yapılmış sayılır
  const tatilSet=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);
  const donukAraliklari=ogrenciDonukAraliklariniHesapla(ogId,siId);
  const pasifAr=ogrenciPasifAraliklari(ogId,siId);

  function dateStr(t){
    const y=t.getFullYear(),m=String(t.getMonth()+1).padStart(2,'0'),d=String(t.getDate()).padStart(2,'0');
    return y+'-'+m+'-'+d;
  }
  function gecersiz(tarihStr){return tatilSet.has(tarihStr)||tarihDondurulmusMu(donukAraliklari,tarihStr)||tarihDondurulmusMu(pasifAr,tarihStr);}
  function ilkDersGunu(tarihStr){return sinifIlkDers(si,tarihStr,dersGunu);}

  function nDersSonra(bas,n){
    let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());
    let sayac=1;
    while(gecersiz(dateStr(t))){t=sinifSonrakiDers(si,t);}
    while(sayac<n){
      t=sinifSonrakiDers(si,t);
      if(!gecersiz(dateStr(t)))sayac++;
    }
    return t;
  }

  const siraliOd=ods.filter(o=>o.tarih).sort(odSirala);
  if(!siraliOd.length)return{hak:0,bitisTarih:k.bitisTarih};

  let zincirBitis=null,toplamBitis=null,ilkDonemBas=null,_kesA1='';let gorulenDonem2=new Set();
  let _kesDiz=null,_ix=-1,_mD={kul:[]};
  const _zincirKur=function(){
  zincirBitis=null;toplamBitis=null;ilkDonemBas=null;_kesA1='';_mD={kul:[]};
  for(const od of siraliOd){_ix++;
    const aySayisi=(od.aylar||[]).length>0?od.aylar.length:1;
    // Normalde bir ödeme her zaman TAM dönem(ler) (4'er ders) kapsar, o yüzden
    // "kaç ders" = dönem sayısı × 4. AMA sınıf değiştirme/birleştirmede bölünen
    // ödemeler (bkz. ogrenciSinifDegistirOdemeleriBol) tam dönem kapsamayabilir
    // (örn. kalan 2 ders yeni sınıfın dönem sınırını ortadan kesebilir, bu da
    // "aylar" alanına 2 farklı dönem anahtarı düşürüp 4×2=8 gibi yanlış bir
    // sayı üretebilir). Böyle durumlarda ödeme kaydı üzerindeki dersSayisiOzel
    // gerçek ders sayısını override eder.
    const dersSayisiTekil=odemeDersSayisiTekil(od,gorulenDonem2);
    const dersSayisiHam=od.dersSayisiOzel!=null?od.dersSayisiOzel:dersSayisiTekil;
    const dersSayisi=dersSayisiHam-((od.iade&&od.iade.ders)||0)-(_kesDiz?(_kesDiz[_ix]||0):0); // iade edilen dersler düşülür; telafi dersleri sondaki dönemlerden düşülür
    const _bosDus=dersSayisi===0&&!!od.dersDusum; // dersleri elle tamamen düşülmüş
    if(dersSayisi<=0&&!_bosDus)continue; // tamamen iade edilmiş ödeme
    let donemBas;
    if(!zincirBitis){
      donemBas=ilkDersGunu(od.zincirBas&&od.zincirBas>odBasGun(od)?od.zincirBas:odBasGun(od));
      ilkDonemBas=new Date(donemBas);
    } else {
      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,si,gecersiz,dateStr,pasifAr);
      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(odBasGun(od)),ogId,siId,gecersiz,dateStr,pasifAr);
    }
    if(_bosDus){zincirBitis=toplamBitis=dusBosBitis(donemBas,gecersiz,dateStr);continue;}
    let donemBitis=nDersSonra(donemBas,dersSayisi);
    {const _kt=pasifArtiKesTarihi(pasifAr,dateStr,donemBas,donemBitis,od.tarih);if(_kt){donemBitis=pasifArtiSonDers(si,donemBas,_kt,gecersiz,dateStr);_kesA1=(pasifAr.find(a=>pasifKesGun(a)===_kt)||[])[1]||'';}} // 4 hafta+ pasif: kalan artı dersler sıfırlanır
    zincirBitis=donemBitis;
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
  const bitisTarih=dateStr(toplamBitis);
  // Manuel (+) haklar ödenen paketin SONUNA eklenen ekstra ders günleridir (tatil/iptal/donukluk günleri atlanır).
  // Ders günü geçtikçe bu haklar da diğer haklar gibi tükenir; sabit bir sayı olarak kalmaz.
  if(!_kesA1||(pasifAr||[]).some(a=>a[0]>=PASIF_SIFIR_TARIHI)){ // kesilen paket yoksa da (paket pasiften önce bitmiş / ödemesiz kayıt) uzun pasif sonrası eski manuel haklar sıfırlanır
    (pasifAr||[]).forEach(a=>{if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]>_kesA1)_kesA1=a[1];});
  }
  const _mKul=_mD.kul.filter(x=>x>=_kesA1).length; // yeni ödemelerin ÖNÜNDE duran manueller (geçmiş + kalan)
  const _mTaban=_kesA1?pasifArtiManuel(k,_kesA1):(k.manuelHak||0);
  const manuelHak=manuelYok?0:_mTaban-_mKul;
  let genisBitis=new Date(toplamBitis.getFullYear(),toplamBitis.getMonth(),toplamBitis.getDate());
  if(manuelHak>0){
    for(let i=0;i<manuelHak;i++){
      genisBitis=sinifSonrakiDers(si,genisBitis);
      while(gecersiz(dateStr(genisBitis)))genisBitis=sinifSonrakiDers(si,genisBitis);
    }
  }
  if(manuelHak<0&&_mD.kural){let _t=new Date(ilkDonemBas.getFullYear(),ilkDonemBas.getMonth(),ilkDonemBas.getDate()),_l=[new Date(_t.getTime()-86400000)];while(_t<=toplamBitis){if(!gecersiz(dateStr(_t)))_l.push(new Date(_t));_t=sinifSonrakiDers(si,_t);}genisBitis=_l[Math.max(0,_l.length-1+manuelHak)];}
  let kalan=0,kalanManuel=0;
  let tLoop=new Date(ilkDonemBas.getFullYear(),ilkDonemBas.getMonth(),ilkDonemBas.getDate());
  while(tLoop<=genisBitis){
    if(!gecersiz(dateStr(tLoop))&&tLoop>=bugun){kalan++;if(tLoop>toplamBitis)kalanManuel++;}
    tLoop=sinifSonrakiDers(si,tLoop);
  }
  if(_telUygun.length){const _bs=bugunTarih();kalan+=_telUygun.filter(x=>x.tarih>_bs||(x.tarih===_bs&&!saatGeldiMi(x.saat||si.saat))).length;} // henüz yapılmamış telafi dersleri de kalan hak sayılır
  // Negatif manuel hak (nadir) eski davranışla düşülür
  const hakSonuc=Math.max(0,manuelHak<0&&!_mD.kural?kalan+manuelHak:kalan);
  const bitisTarihSonuc=manuelHak>0||(manuelHak<0&&_mD.kural)?dateStr(genisBitis):bitisTarih;
  // Gecikme (borç): paket bitmiş, yeni ödeme girilmemiş ve ders günleri geçmişse kaç ders geçti (hak 0 kalır; ekranlarda −N gösterilir)
  let borc=0;
  if(kalan===0&&!manuelYok&&(siraliOd[siraliOd.length-1].odTip!=='tekders'||siraliOd[siraliOd.length-1].hediye||k.paketeGecis)){ // son ödemesi tek ders olanlar (geldikçe ödeyenler) gecikmiş sayılmaz
    const og0=S.ogrenciler.find(x=>x.id===ogId);
    if(og0&&(og0.durum||'aktif')==='aktif'&&!k.donduruldu&&(si.durum||'aktif')!=='pasif'){
      let tb=new Date(genisBitis.getFullYear(),genisBitis.getMonth(),genisBitis.getDate());
      tb=sinifSonrakiDers(si,tb);
      if(k.paketeGecis&&siraliOd[siraliOd.length-1].odTip==='tekders'&&!siraliOd[siraliOd.length-1].hediye){while(tb<bugun&&dateStr(tb)<k.paketeGecis)tb=sinifSonrakiDers(si,tb);} // pakete çevrilmeden önceki dersler gecikme sayılmaz
      const _R=(pasifAr.filter(pasifUzunMu).map(a=>a[1]).sort().pop())||'';
      while(tb<bugun&&borc<60){if(!gecersiz(dateStr(tb))&&dateStr(tb)>=_R)borc++;tb=sinifSonrakiDers(si,tb);}
    }
  }
  return{hak:hakSonuc,bitisTarih:bitisTarihSonuc,manuel:(manuelHak>0?kalanManuel:(_mD.kural?0:manuelHak))+(manuelYok?0:_mD.kul.filter(x=>x>=_kesA1&&x>=dateStr(bugun)).length),borc,...(_mKul?{manuelKul:_mKul}:{})};
}
// Toplam ders hakkının kaç tanesinin elle eklendiğini gösteren kısa etiket: " (+2 manuel)"
// '3 paket + 12 manuel = toplam 15' (manuel hak yoksa boş)
// Hak 0 ama paket bittikten sonra ders günleri geçmişse −N (gecikme) göster; aksi halde hakkı olduğu gibi yaz
function hakGoster(h,gh){return(gh<=0&&h&&h.borc>0)?'−'+h.borc:gh;}
function manuelHakDokum(h){
  const m=h&&h.manuel;if(!(m>0)||h.hak==null)return'';
  const w=({en:['package','manual','total'],ru:['пакет','вручную','всего']})[LANG]||['paket','manuel','toplam'];
  return Math.max(0,h.hak-m)+' '+w[0]+' + '+m+' '+w[1]+' = '+w[2]+' '+h.hak;
}
function manuelHakEtiketi(h,uzun){
  const m=h&&h.manuel;
  if(!m)return'';
  // Manuel hak varsa: kaç ders ödemeli paketten, kaç ders manuel, toplam kaç ders — açıkça yazılır
  if(m>0&&h.hak!=null){const paket=Math.max(0,h.hak-m);const w=({en:['package','manual','total'],ru:['пакет','вручную','всего']})[LANG]||['paket','manuel','toplam'];return ` (${paket} ${w[0]} + ${m} ${w[1]} = ${w[2]} ${h.hak})`;}
  const sayi=(m>0?'+':'−')+Math.abs(m);
  return uzun?` (${sayi} manuel hak dahil)`:` (${sayi} manuel)`;
}

// ── DERS HAREKETLERİ (hesap hareketi gibi; yalnızca gösterim) ──────────
// hesaplaKayit ile AYNI zinciri kurar, ama her artı/eksiyi tarihli satır olarak döker. Satır: {t:tarih,tur,n:ders,b:bakiye,…}
function dersHareketYoklama(si,oturum,tarih,ogId){ // 'geldi' | 'gelmedi' | 'yok' (yoklama alınmamış: belirsiz)
  const l=(S.yoklamalar||[]).filter(y=>y.sinifId===oturum&&y.tarih===tarih);
  if(l.some(y=>y.ogrenciId===ogId))return'geldi';
  return l.some(y=>y.kaydeden==='yonetici'||y.kaydeden==='egitmen'||y.kaydeden==='asistan')?'gelmedi':'yok'; // yalnız QR okutanların olduğu derste kimin gelmediği bilinmez
}
function dersHareketleri(ogId,siId){
  const si=(S.siniflar||[]).find(s=>s.id===siId);if(!si)return null;
  const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  const ods=odemelerOgSinif(ogId,siId).filter(o=>o.tarih).sort(odSirala);
  const bugunS=bugunTarih(),R=[],ekle=(t,s,tur,n,x)=>R.push({t,s,tur,n,i:R.length,...(x||{})});
  const odEk=od=>({tutar:od.tutar||0,...(od.hediye?{hediye:od.hastalik?'hasta':od.odTip==='tekders'?'ders':'paket'}:{}),...((od.not||'').indexOf('Sınıf değişikliği')>=0?{tas:true}:{})});
  if(k?k.tip!=='paket':!ods.some(o=>o.paketTipi===true)){ // tek ders kaydı: ders bakiyesi tutulmaz, yalnız ödemeler
    ods.forEach(od=>{ekle(od.tarih,0,'odeme',null,odEk(od));if(od.iade)ekle(od.iade.tarih||od.tarih,4,'iade',null,{tutar:od.iade.tutar||0});});
    R.sort((a,b)=>a.t.localeCompare(b.t)||a.s-b.s||a.i-b.i);return{tek:true,satirlar:R,bakiye:null,fark:0};
  }
  if(!ods.length)return{satirlar:[],bakiye:0,fark:0};
  const gn=sinifGunNo(si),dersGunu=gn>=0?gn:1,sinir=dersSiniri(si),dS=bugunTarihDe;
  const tatilAd={};(S.tatiller||[]).forEach(x=>{if(x.tarih)tatilAd[x.tarih]=x.ad||'';});const iptal=new Set(si.iptalTarihleri||[]);
  const donuk=ogrenciDonukAraliklariniHesapla(ogId,siId),pasifAr=ogrenciPasifAraliklari(ogId,siId);
  const tatilMi=d=>tatilAd[d]!==undefined||iptal.has(d),gecersiz=d=>tatilMi(d)||tarihDondurulmusMu(donuk,d)||tarihDondurulmusMu(pasifAr,d);
  const kopya=t=>new Date(t.getFullYear(),t.getMonth(),t.getDate()),sonraki=t=>{let d=sinifSonrakiDers(si,t),g=0;while(gecersiz(dS(d))&&g++<900)d=sinifSonrakiDers(si,d);return d;};
  let Z;
  const kur=kes=>{
    Z={paket:[],kul:[],ilk:null,bitis:null,kesA1:'',kural:false};const D={kul:[]},gor=new Set();
    ods.forEach((od,ix)=>{
      const tekil=odemeDersSayisiTekil(od,gor),ham=od.dersSayisiOzel!=null?od.dersSayisiOzel:tekil,n=ham-((od.iade&&od.iade.ders)||0)-(kes?kes[ix]||0:0),bos=n===0&&!!od.dersDusum;
      const P={od,ham,gun:[],sifir:0,sifirT:''};Z.paket.push(P);
      if(n<=0&&!bos)return;
      const ilkGun=sinifIlkDers(si,!Z.bitis&&od.zincirBas&&od.zincirBas>odBasGun(od)?od.zincirBas:odBasGun(od),dersGunu);let bas;
      if(!Z.bitis){bas=ilkGun;Z.ilk=kopya(bas);}
      else{Z.bitis=manuelTuket(D,k,od,Z.bitis,si,gecersiz,dS,pasifAr);bas=zincirDonemBasi(od,Z.bitis,ilkGun,ogId,siId,gecersiz,dS,pasifAr);}
      if(bos){Z.bitis=dusBosBitis(bas,gecersiz,dS);return;}
      let t=kopya(bas);if(gecersiz(dS(t)))t=sonraki(t);P.gun=[dS(t)];while(P.gun.length<n){t=sonraki(t);P.gun.push(dS(t));}
      const kt=pasifArtiKesTarihi(pasifAr,dS,bas,t,od.tarih);
      if(kt){const a=pasifAr.find(x=>pasifKesGun(x)===kt)||[kt,''];P.gun=P.gun.filter(d=>d<kt);P.sifir=n-P.gun.length;P.sifirT=od.tarih>a[0]?od.tarih:a[0];t=pasifArtiSonDers(si,bas,kt,gecersiz,dS);Z.kesA1=a[1]||'';}
      Z.bitis=t;
    });
    Z.kul=D.kul;Z.kural=!!D.kural;
  };
  kur(null);
  // Telafi dersleri (hesaplaKayit ile aynı seçim): sondaki dersler yerine telafi günü düşer
  let tel=[];
  if(Z.bitis&&Array.isArray(si.telafiler)&&si.telafiler.length){
    const ib=dS(Z.ilk),tb=dS(Z.bitis);tel=si.telafiler.filter(x=>x&&x.tarih&&x.tarih>=ib&&x.tarih<=tb&&!tarihDondurulmusMu(donuk,x.tarih)&&!tarihDondurulmusMu(pasifAr,x.tarih));
    if(tel.length){let kk=tel.length;const say=Z.paket.map(p=>Math.max(0,p.ham-((p.od.iade&&p.od.iade.ders)||0))),kd=say.map(()=>0);for(let i=say.length-1;i>=0&&kk>0;i--){kd[i]=Math.min(kk,say[i]);kk-=kd[i];}kur(kd);}
  }
  const h=k?hesaplaKayit(ogId,siId):null,ders=new Map(),dersEkle=(d,x)=>{if(d<sinir)ders.set(d,(ders.get(d)||[]).concat(x||{}));};
  Z.paket.forEach(p=>{
    const od=p.od,dus=od.dersDusum||[];
    ekle(od.tarih,od.dersBas&&od.dersBas>od.tarih?4:0,'odeme',p.ham+dus.reduce((t,x)=>t+(x.adet||0),0),odEk(od));
    dus.forEach(x=>{if(x.adet)ekle(x.tarih||od.tarih,5,'dusum',-x.adet,x.neden?{neden:x.neden}:{});});
    if(od.iade&&od.iade.ders)ekle(od.iade.tarih||od.tarih,4,'iade',-Math.min(p.ham,od.iade.ders)||0,{tutar:od.iade.tutar||0});
    if(p.sifir>0)ekle(p.sifirT,6,'sifir',-p.sifir);
    p.gun.forEach(d=>dersEkle(d));
  });
  tel.forEach(x=>{if(x.tarih<bugunS||(x.tarih===bugunS&&saatGeldiMi(x.saat||si.saat))){const ot=!gecersiz(x.tarih)&&sinifGunTarihte(si,x.tarih)===new Date(x.tarih+'T00:00:00').getDay()?siId+'~'+(x.saat||''):siId;ekle(x.tarih,3,'telafi',-1,{y:dersHareketYoklama(si,ot,x.tarih,ogId)});}});
  let genis=Z.bitis;
  if(Z.bitis&&k){ // manuel (elle verilmiş) dersler: giriş, tüketim, sıfırlanma
    if(!Z.kesA1||pasifAr.some(a=>a[0]>=PASIF_SIFIR_TARIHI))pasifAr.forEach(a=>{if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]>Z.kesA1)Z.kesA1=a[1];});
    const top=k.manuelHak||0,taban=Z.kesA1?pasifArtiManuel(k,Z.kesA1):top,eski=Z.kul.filter(d=>d<Z.kesA1).length,arka=taban-(Z.kul.length-eski);
    let yazili=0;(k.manuelGecmis||[]).forEach(e=>{if(!e.adet)return;yazili+=e.adet;ekle(e.tarih||(e.zaman?bugunTarihDe(new Date(e.zaman)):dS(Z.ilk)),1,'manuel',e.adet);});
    if(top-yazili)ekle('',0,'manuelEski',top-yazili);
    if(top-taban-eski)ekle((pasifAr.find(a=>a[1]===Z.kesA1)||[Z.kesA1])[0],6,'sifir',-(top-taban-eski));
    Z.kul.forEach(d=>dersEkle(d));
    let t=Z.bitis;for(let i=0;i<arka;i++){t=sonraki(t);dersEkle(dS(t));}genis=t;
    if(h&&h.borc>0){let n=0,g=0,b=arka<0&&Z.kural?new Date(h.bitisTarih+'T00:00:00'):genis;const R0=pasifAr.filter(pasifUzunMu).map(a=>a[1]).sort().pop()||'',gec=k.paketeGecis&&ods[ods.length-1].odTip==='tekders'&&!ods[ods.length-1].hediye?k.paketeGecis:'';
      while(n<h.borc&&g++<400){b=sonraki(b);const d=dS(b);if(d>=sinir)break;if(d<R0||d<gec)continue;n++;if(!ders.has(d))dersEkle(d);}}
  }
  ders.forEach((l,d)=>l.forEach((x,i)=>ekle(d,2,'ders',-1,{y:dersHareketYoklama(si,siId,d,ogId),...(i?{ayni:true}:{})})));
  // Hakka dokunmayan günler: tatil/iptal, paketsiz geçen dersler, dondurma ve pasiflik
  if(Z.ilk){
    let t=kopya(Z.ilk),g=0,bos=null;const kapat=()=>{if(bos)ekle(bos.t,2,'bosluk',0,{t0:bos.t0,adet:bos.n});bos=null;},son=(si.durum||'aktif')==='pasif'||!k?dS(genis||Z.ilk):'9999';
    while(dS(t)<sinir&&dS(t)<=son&&g++<1500){const d=dS(t);
      if(tatilMi(d)&&!tarihDondurulmusMu(donuk,d)&&!tarihDondurulmusMu(pasifAr,d))ekle(d,2,iptal.has(d)?'iptal':'tatil',0,tatilAd[d]?{ad:tatilAd[d]}:{});
      else if(!gecersiz(d)){if(ders.has(d))kapat();else bos=bos?{t0:bos.t0,t:d,n:bos.n+1}:{t0:d,t:d,n:1};}
      t=sinifSonrakiDers(si,t);}
    kapat();
    const ilk=dS(Z.ilk);
    donuk.forEach(a=>{if(a[0]<=bugunS&&a[1]>a[0]){ekle(a[0],5,'dondur',0);if(a[1]<=bugunS)ekle(a[1],0,'coz',0);}});
    pasifAr.forEach(a=>{if(a[1]>=ilk&&a[0]<=bugunS){ekle(a[0],5,'pasif',0);if(a[1]<=bugunS)ekle(a[1],0,'aktif',0);}});
  }
  // Mutabakat: son bakiye ekrandaki hakla aynı olmak zorunda; değilse fark en başa 'Devreden Bakiye' yazılır
  const topla=R.reduce((t,x)=>t+x.n,0),hedef=h?(h.hak>0?h.hak:0-(h.borc||0)):topla,fark=hedef-topla;
  if(fark)ekle('',0,'devreden',fark);
  R.sort((a,b)=>a.t.localeCompare(b.t)||a.s-b.s||a.i-b.i);let b=0;R.forEach(x=>{b+=x.n;x.b=b;delete x.s;delete x.i;});
  return{satirlar:R,bakiye:b,fark,...(h&&h.hak>0?{bitis:h.bitisTarih}:{})};
}

// ── EĞİTMEN ÖDEMESİ: AY BAZLI DERS DAĞILIMI ────────────────────────────
// Bir öğrencinin bir sınıftaki TÜM ödemelerini, hesaplaKayit ile AYNI zincir
// mantığıyla (hangi ödeme hangi tarihten başlayıp kaç ders sürüyor) işler,
// ama sonuçta sadece "kaç ders kaldı" değil, her ödemenin kapsadığı GERÇEK
// ders tarihlerinin tam listesini döndürür. Böylece bir ödeme takvimde iki
// aya yayılıyorsa (örn. ayın ortasında başlayan bir paket), o ödemenin hangi
// dersinin hangi aya düştüğünü, dolayısıyla tutarının aylar arasında nasıl
// bölüneceğini hesaplayabiliriz. Eğitmene "bu ay kaç ders verildiyse o kadar
// öde" mantığı bunun üzerine kurulu.
// ── İADE YARDIMCILARI ──────────────────────────────────────────────────
// İade bilgisi ilgili ödeme kaydının üzerinde tutulur: od.iade={tarih,tutar,ders}.
// Nakit raporlarında iade, YAPILDIĞI ayın gelirinden düşülür.
function iadeAyToplami(ayKeyHedef){
  return S.odemeler.reduce((s,o)=>{
    const t=o.iade&&o.iade.tarih;
    if(!t)return s;
    const d=new Date(t+'T00:00:00');
    return ayKey(d.getFullYear(),d.getMonth()+1)===ayKeyHedef?s+(o.iade.tutar||0):s;
  },0);
}
function odemelerIadeToplami(liste){return liste.reduce((s,o)=>s+((o.iade&&o.iade.tutar)||0),0);}
// iadeUygula=false: iade kayıtları yok sayılır (ödeme kaydına yazan işlemler için ham dağılım)
function hesaplaOdemeDersTarihleri(ogId,siId,iadeUygula=true){
  if(typeof _hodCache!=='undefined'&&_hodCache){const _k=ogId+'|'+siId+'|'+iadeUygula;return _hodCache[_k]||(_hodCache[_k]=_hodAsil(ogId,siId,iadeUygula));}
  return _hodAsil(ogId,siId,iadeUygula);
}
function _hodAsil(ogId,siId,iadeUygula=true){
  const si=S.siniflar.find(s=>s.id===siId);
  if(!si)return[];
  const ods=odemelerOgSinif(ogId,siId);
  const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  // Öğrenci bu sınıftan ayrılmış olabilir (sınıf değiştirme/birleştirme sonrası
  // kayıt kaldırılır), ama GEÇMİŞ ödemeleri hâlâ bu sınıfa ait ve hakediş
  // hesaplarında (sinifGelirDonemProrated/sinifGelirAyProrated) doğru şekilde
  // sayılmaya devam etmeli. Böyle durumlarda ogrenciSinifDegistirOdemeleriBol'un
  // ödeme kaydına işlediği paketTipi bayrağına bakılır.
  const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
  if(!paketMi)return[]; // paket dışı kayıtlarda ders bazlı tarih takibi yok

  const siraliOd=ods.filter(o=>o.tarih).sort(odSirala);
  if(!siraliOd.length)return[];

  const gunNoTespit=sinifGunNo(si);
  const dersGunu=gunNoTespit>=0?gunNoTespit:1;
  const tatilSet=new Set([...(S.tatiller||[]).map(t=>t.tarih),...((si&&si.iptalTarihleri)||[])]);
  const donukAraliklari=ogrenciDonukAraliklariniHesapla(ogId,siId);
  const pasifAr=ogrenciPasifAraliklari(ogId,siId);

  function dateStr(t){
    const y=t.getFullYear(),m=String(t.getMonth()+1).padStart(2,'0'),d=String(t.getDate()).padStart(2,'0');
    return y+'-'+m+'-'+d;
  }
  function gecersiz(tarihStr){return tatilSet.has(tarihStr)||tarihDondurulmusMu(donukAraliklari,tarihStr)||tarihDondurulmusMu(pasifAr,tarihStr);}
  function ilkDersGunu(tarihStr){return sinifIlkDers(si,tarihStr,dersGunu);}
  // nDersSonra ile birebir aynı ilerleme mantığı, ama sadece son tarihi değil
  // yol boyunca geçtiği TÜM geçerli (tatil olmayan VE dondurulmamış) ders
  // tarihlerini toplar.
  function nDersTarihleri(bas,n){
    const liste=[];
    let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());
    while(gecersiz(dateStr(t))){t=sinifSonrakiDers(si,t);}
    liste.push(dateStr(t));
    let sayac=1;
    while(sayac<n){
      t=sinifSonrakiDers(si,t);
      if(!gecersiz(dateStr(t))){sayac++;liste.push(dateStr(t));}
    }
    return{liste,sonTarih:new Date(t.getFullYear(),t.getMonth(),t.getDate())};
  }

  const sonuc=[];
  let zincirBitis=null;const gorulenDonem3=new Set(),_mD={kul:[]};
  for(const od of siraliOd){
    const aySayisi=(od.aylar||[]).length>0?od.aylar.length:1;
    // bkz. hesaplaKayit'teki aynı isimli yorum — bölünmüş ödemelerde dönem
    // sayısı × 4 gerçek ders sayısını yansıtmayabilir, dersSayisiOzel varsa
    // onu kullan.
    const dersSayisiTekil3=odemeDersSayisiTekil(od,gorulenDonem3);
    const dersSayisiHam=od.dersSayisiOzel!=null?od.dersSayisiOzel:dersSayisiTekil3;
    // İade edilmiş kalan dersler (bkz. ogrenciIadeHesapla): ödemenin kapsadığı
    // ders sayısından düşülür, tutardan da iade tutarı düşülür — böylece ders
    // başı ücret aynı kalır, ama iade edilen dersler hakedişe hiç yansımaz.
    const iadeDers=(iadeUygula&&od.iade&&od.iade.ders)||0;
    const dersSayisi=dersSayisiHam-iadeDers;
    const _bosDus=dersSayisi===0&&!!od.dersDusum;
    if(dersSayisi<=0&&!_bosDus)continue; // tamamen iade edilmiş ödeme: ders de gelir de yok
    let donemBas;
    if(!zincirBitis){
      donemBas=ilkDersGunu(od.zincirBas&&od.zincirBas>odBasGun(od)?od.zincirBas:odBasGun(od));
    } else {
      zincirBitis=manuelTuket(_mD,k,od,zincirBitis,si,gecersiz,dateStr,pasifAr);
      donemBas=zincirDonemBasi(od,zincirBitis,ilkDersGunu(odBasGun(od)),ogId,siId,gecersiz,dateStr,pasifAr);
    }
    let _pasifKes=false,_dus=od.dersDusum?od.dersDusum.flatMap(x=>Array(x.adet||0).fill(x.tarih)):null; // elle düşülen dersler: ücreti düşüldüğü günün dönemine yazılır
    if(_bosDus){sonuc.push({od:(iadeUygula&&od.iade)?{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:[],dusum:_dus});zincirBitis=dusBosBitis(donemBas,gecersiz,dateStr);continue;}
    let{liste,sonTarih}=nDersTarihleri(donemBas,dersSayisi);
    {const _kt=pasifArtiKesTarihi(pasifAr,dateStr,donemBas,sonTarih,od.tarih);if(_kt){const _tum=liste.length;liste=liste.filter(d=>d<_kt);sonTarih=pasifArtiSonDers(si,donemBas,_kt,gecersiz,dateStr);
      if(_kt>=PASIF_SIFIR_TARIHI&&_tum>liste.length){_pasifKes=true;const _kg=(pasifAr.find(a=>pasifKesGun(a)===_kt)||[_kt])[0];_dus=(_dus||[]).concat(Array(_tum-liste.length).fill(od.tarih>_kg?od.tarih:_kg));}}} // sıfırlanan derslerin ücreti pasife alındığı günün dönemine yazılır (25 Aralık öncesi pasifler eskisi gibi)
    sonuc.push({od:(iadeUygula&&od.iade)?{...od,tutar:(od.tutar||0)-(od.iade.tutar||0)}:od,tarihler:liste,...(_dus?{dusum:_dus}:{}),...(_pasifKes?{pasifKes:true}:{})});
    zincirBitis=sonTarih;
  }
  return sonuc;
}

// ── Sınıf değişikliğinde (Sınıf Birleştir / Bu Sınıfa Taşı) ödemeleri
// GERÇEKTEN VERİLEN DERSE göre eski/yeni sınıf arasında böler. Hakediş usulü
// eğitmen ödemesi ders tarihine göre hesaplandığı için (bkz. sinifGelirDonemProrated),
// bir öğrencinin devam eden dönemi ortasında sınıf/eğitmen değiştirirse: değişim
// tarihinden ÖNCEKİ dersler eski sınıfta (eski eğitmene) kalmalı, o tarihten
// İTİBAREN kalan dersler yeni sınıfa (yeni eğitmene) geçmeli — aksi halde henüz
// verilmemiş derslerin parası yanlış eğitmene, verilmiş derslerin parası da hiç
// kimseye gitmeyecek şekilde eski sınıfta unutulmuş olurdu.
//
// Sadece "paket" (4 haftalık dönem) tipi kayıtlarda ders-tarihi bazlı takip
// mümkün; tek ders kayıtlarında (veya dönem formatı öncesi eski "ay" formatlı
// ödemelerde) her ödeme zaten tek bir geçmiş derse ait olduğu için dokunulmuyor,
// olduğu gibi eski sınıfta kalıyor.
//
// Bir tarih listesini, VERİLEN sınıfın KENDİ dönem numaralandırmasına göre
// (bkz. sinifDonemIndex/sinifDonemBaslangic — her sınıfın dönem başlangıcı
// kendine özeldir) benzersiz "dN" anahtarlarına çevirir. Bir sınıftan diğerine
// geçen bir ödemenin "aylar" alanını asla OLDUĞU GİBİ taşımayız — eski
// sınıftaki "d3" anahtarı yeni sınıfta apayrı bir takvim aralığına denk
// gelebilir, bu da "ödendi mi" / "kaç ders kaldı" göstergelerinin yeni
// sınıfta yanlış (çoğu zaman sıfır) çıkmasına yol açar.
function donemAnahtarlariniHesapla(si,tarihler){
  const set=new Set(tarihler.map(t=>'d'+sinifDonemIndex(si,t)));
  return[...set].sort((a,b)=>parseInt(a.slice(1),10)-parseInt(b.slice(1),10));
}
// Dönup: {tasinanTam, bolunen, dokunulmayan} — sadece bilgilendirme/toast için.
// Taşıma listesi için: diğer şubelerin aktif sınıfları (2+ şube varsa)
function digerSubeSinifleri(){
  if(!(SUBE.liste.length>=2&&SUBE.aktif))return [];
  return ((S_RAW&&S_RAW.siniflar)||[]).filter(x=>sinifSubeIdsi(x)!==SUBE.aktif&&(x.durum||'aktif')!=='pasif');
}
// Aktif şubenin sınıfları: 2+ şube varsa şube adıyla gruplanır
function buSubeSecenekHtml(liste){
  const o=liste.map(x=>'<option value="'+x.id+'">'+x.ad+'</option>').join('');
  if(!(SUBE.liste.length>=2&&SUBE.aktif))return o;
  const b=SUBE.liste.find(z=>z.id===SUBE.aktif);
  return '<optgroup label="'+String(b?b.ad:'?').replace(/"/g,'&quot;')+' şubesi (bu şube)">'+o+'</optgroup>';
}
function subeAdiSinif(si){const b=SUBE.liste.find(z=>z.id===sinifSubeIdsi(si));return b?b.ad:'';}
function digerSubeSecenekHtml(){
  const l=digerSubeSinifleri();if(!l.length)return '';
  const by={};l.forEach(x=>{const b=SUBE.liste.find(z=>z.id===sinifSubeIdsi(x));const ad=b?b.ad:'?';(by[ad]=by[ad]||[]).push(x);});
  return Object.keys(by).map(ad=>'<optgroup label="'+String(ad).replace(/"/g,'&quot;')+' şubesi">'+by[ad].map(x=>'<option value="'+x.id+'">'+x.ad+'</option>').join('')+'</optgroup>').join('');
}
// Sınıfı şubeden bağımsız bulur (aktif şube filtresi dışındaki sınıflar için S_RAW'a bakar)
function sinifBulTum(id){return S.siniflar.find(x=>x.id===id)||((S_RAW&&S_RAW.siniflar)||[]).find(x=>x.id===id)||null;}
function sinifSubeIdsi(si){return (si&&si.subeId)||subeVarsayilanId();}
async function ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,degisimTarihStr,yeniBas){
  const _gunT=bugunTarih()<degisimTarihStr?bugunTarih():degisimTarihStr,_yb=yeniBas&&yeniBas>_gunT?yeniBas:''; // _gunT: işlemin yapıldığı gün
  const sonuc={tasinanTam:0,bolunen:0,dokunulmayan:0};
  const eskiSi=S.siniflar.find(s=>s.id===eskiSiId);
  const yeniSi=sinifBulTum(yeniSiId);
  const subeArasi=SUBE.liste.length>=2&&!!yeniSi&&sinifSubeIdsi(eskiSi)!==sinifSubeIdsi(yeniSi);
  const hedefSube=sinifSubeIdsi(yeniSi);
  const kayit=(eskiSi?.kayitlar||[]).find(k=>k.ogrenciId===ogId);
  if(!kayit||kayit.tip!=='paket'||!yeniSi)return sonuc;

  const dagilim=hesaplaOdemeDersTarihleri(ogId,eskiSiId,false);

  for(const{od,tarihler,dusum} of dagilim){
    const _dn=dusum?dusum.length:0;
    if(_dn&&!od.paketTipi&&!tarihler.length){await db.collection('odemeler').doc(od.id).update({paketTipi:true});const _i=S.odemeler.findIndex(o=>o.id===od.id);if(_i>=0)S.odemeler[_i]={...S.odemeler[_i],paketTipi:true};}
    if(od.iade){sonuc.dokunulmayan++;continue;} // iade kaydı olan ödemeye dokunulmaz
    if(!tarihler.length){sonuc.dokunulmayan++;continue;}
    const gecmis=tarihler.filter(d=>d<degisimTarihStr);
    const kalan=tarihler.filter(d=>d>=degisimTarihStr);
    if(!kalan.length){
      // Tamamen geçmiş — eski sınıfta/eğitmende kalır. Öğrenci kayıttan
      // çıktıktan sonra da bu ödemenin hakediş hesaplarında sayılmaya devam
      // etmesi için "paket" olduğunu ödeme kaydının üzerine de işaretliyoruz
      // (bkz. hesaplaOdemeDersTarihleri / sinifIlgiliOgrenciIdleri).
      if(!od.paketTipi){
        await db.collection('odemeler').doc(od.id).update({paketTipi:true});
        const idx=S.odemeler.findIndex(o=>o.id===od.id);
        if(idx>=0)S.odemeler[idx]={...S.odemeler[idx],paketTipi:true};
      }
      sonuc.dokunulmayan++;continue;
    }
    if(!gecmis.length&&!_dn){
      // Hiç dersi verilmemiş — tamamı yeni sınıfa. Dönem anahtarları YENİ
      // sınıfın kendi numaralandırmasıyla yeniden hesaplanır. Bu, yeni
      // sınıfın dönem sınırını ortadan kesip birden fazla anahtar üretebilir
      // (örn. 4 ders iki farklı döneme bölünebilir) — bu yüzden gerçek ders
      // sayısını dersSayisiOzel ile AYRICA sabitliyoruz, "dönem sayısı × 4"
      // varsayımına güvenmiyoruz (bkz. hesaplaKayit/hesaplaOdemeDersTarihleri).
      const yeniAylarTam=donemAnahtarlariniHesapla(yeniSi,tarihler);
      const notT=(od.not?od.not+' — ':'')+`Sınıf değişikliği (${formatDate(_gunT)}): ${eskiSi?eskiSi.ad:'?'} → ${yeniSi.ad} sınıfından taşındı.`;
      const _tamEk={...(subeArasi?{subeId:hedefSube}:{}),...(od.manuelKural?{zincirBas:_yb||degisimTarihStr}:{}),...(_yb?{dersBas:_yb}:{})};
      await db.collection('odemeler').doc(od.id).update({sinifId:yeniSiId,aylar:yeniAylarTam,paketTipi:true,dersSayisiOzel:tarihler.length,not:notT,..._tamEk});
      const idx=S.odemeler.findIndex(o=>o.id===od.id);
      if(idx>=0){if(subeArasi)S.odemeler.splice(idx,1); // başka şubeye geçti: bu şubenin görünümünden çıkar
        else S.odemeler[idx]={...S.odemeler[idx],sinifId:yeniSiId,aylar:yeniAylarTam,paketTipi:true,dersSayisiOzel:tarihler.length,not:notT,..._tamEk};}
      sonuc.tasinanTam++;
      continue;
    }
    // Dönem ortasında değişiklik — ödemeyi ders sayısına göre orantılı böl.
    // Her parçanın dönem anahtarı, o parçanın ait olduğu sınıfın (eski/yeni)
    // KENDİ numaralandırmasına göre yeniden hesaplanır. Aynı sebepten (dönem
    // sınırı ortadan kesebilir) her iki parçaya da GERÇEK ders sayısını
    // dersSayisiOzel ile sabitliyoruz.
    const eskiAylar=donemAnahtarlariniHesapla(eskiSi,gecmis);
    const yeniAylar=donemAnahtarlariniHesapla(yeniSi,kalan);
    const eskiTutar=Math.round((od.tutar||0)*(gecmis.length+_dn)/(tarihler.length+_dn));
    const yeniTutar=(od.tutar||0)-eskiTutar;
    const not_=(od.not?od.not+' — ':'')+`Sınıf değişikliği (${formatDate(_gunT)}): ${gecmis.length} ders eski, ${kalan.length} ders yeni sınıfta. (${eskiSi?eskiSi.ad:'?'} → ${yeniSi.ad})`;
    await db.collection('odemeler').doc(od.id).update({tutar:eskiTutar,aylar:eskiAylar,not:not_,paketTipi:true,dersSayisiOzel:gecmis.length});
    const eskiIdx=S.odemeler.findIndex(o=>o.id===od.id);
    if(eskiIdx>=0)S.odemeler[eskiIdx]={...S.odemeler[eskiIdx],tutar:eskiTutar,aylar:eskiAylar,not:not_,paketTipi:true,dersSayisiOzel:gecmis.length};
    const yeniData={ogrenciId:ogId,sinifId:yeniSiId,tutar:yeniTutar,tarih:_gunT,...(_yb?{dersBas:_yb}:{}),yontem:od.yontem||'nakit',odTip:'aylik',aylar:yeniAylar,not:not_,olusturma:Date.now(),tip:'grup',paketTipi:true,dersSayisiOzel:kalan.length};
    if(subeArasi)yeniData.subeId=hedefSube; // aksi halde o an seçili şubenin etiketi vurulurdu
    const yeniSonuc=await db.collection('odemeler').add(yeniData);
    if(!subeArasi)S.odemeler.push({...yeniData,id:yeniSonuc.id}); // şubeler arası: hedef şube görünümünde yoklama/poll ile gelir
    sonuc.bolunen++;
  }
  return sonuc;
}

// Bir sınıfın belirli bir takvim ayındaki gelirini, o ay içinde GERÇEKTEN
// verilen derslere göre böler (ham ödeme tutarını değil). Bir öğrencinin
// ödemesi iki aya yayılıyorsa (örn. ayın 3. haftasında kaydolan öğrencinin
// 4 derslik paketinin 2 dersi bu ay, 2 dersi gelecek ay düşüyorsa), tutar
// da aynı oranda bölünür. Eğitmen ödemesi bu bölünmüş tutar üzerinden
// hesaplanır — böylece bir öğrencinin henüz verilmemiş derslerinin parası
// bu ay eğitmene ödenmez, dersler verildiği ay ödenir.
// Bir sınıfın gelir hesabına dahil edilecek TÜM öğrenci id'lerini döndürür:
// hâlâ o sınıfa kayıtlı olanlar + sınıftan ayrılmış olsa bile o sınıfa ait
// (sinifId ile eşleşen) geçmiş ödemesi bulunanlar. Sınıf birleştirme/taşıma
// sonrası öğrenci kayıttan çıksa da geçmişte kazanılmış geliri o sınıfın
// (ve eski eğitmenin) raporlarından kaybolmasın diye.
function sinifIlgiliOgrenciIdleri(si){
  const set=new Set((si.kayitlar||[]).map(k=>k.ogrenciId));
  S.odemeler.forEach(o=>{if(o.sinifId===si.id)set.add(o.ogrenciId);});
  return set;
}
function sinifGelirAyProrated(si,ayKeyHedef){
  let toplam=0;
  sinifIlgiliOgrenciIdleri(si).forEach(ogId=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
    const ods=odemelerOgSinif(ogId,si.id);
    const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
    if(!paketMi){
      // Paket dışı (ders bazlı takibi olmayan) kayıtlarda eski davranış:
      // ödeme hangi takvim ayında girildiyse tamamı o aya sayılır.
      ods.forEach(o=>{
        if(!o.tarih)return;
        const d=new Date(o.tarih+'T00:00:00');
        if(ayKey(d.getFullYear(),d.getMonth()+1)===ayKeyHedef)toplam+=(o.tutar||0);
      });
      return;
    }
    const dagilim=hesaplaOdemeDersTarihleri(ogId,si.id);
    dagilim.forEach(({od,tarihler,dusum})=>{
      if(dusum)tarihler=tarihler.concat(dusum);
      if(!tarihler.length)return;
      const buAySayisi=tarihler.filter(d=>d.slice(0,7)===ayKeyHedef).length;
      if(buAySayisi>0)toplam+=(od.tutar||0)*(buAySayisi/tarihler.length);
    });
  });
  return Math.round(toplam);
}

// Sınıfın verilen bir tarihte GEÇERLİ OLAN kira tutarını döndürür.
// Öncelik sırası:
//  1) Sınıfın kendi veritabanı kaydında (artık sınıf formunda alanı yok, ama
//     eski/legacy bir kayıtta hâlâ doluysa) si.kira set edilmişse — sabit,
//     tarihsiz bir geçersiz kılma olarak kullanılır.
//  2) Değilse, TÜM grup sınıfları için ortak olan "Grup Dersleri Kirası"
//     geçmişine bakılır (Eğitmenler & Giderler bölümünde tek yerden yönetilir):
//     sorgulanan tarihe kadarki (o tarih dahil) en güncel değişiklik kullanılır;
//     sorgulanan tarih listedeki en eski kayıttan da önceyse, bilinen en eski
//     değer kullanılır (öncesi hakkında bilgimiz yok).
function sinifKiraTarihte(si,tarihStr){
  if(si.kira)return si.kira;
  const gecmis=(GIDER_AYARLARI&&GIDER_AYARLARI.grupKiraGecmisi)||[];
  if(!gecmis.length)return 0;
  const siralı=gecmis.slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));
  let uygun=null;
  for(const g of siralı){ if(g.tarih<=tarihStr)uygun=g; else break; }
  return uygun?(uygun.tutar||0):(siralı[0].tutar||0);
}

// Özel ders stüdyo kirası için verilen bir tarihte GEÇERLİ OLAN tutarı döndürür
// — "Grup Dersleri Kirası" geçmişiyle birebir aynı mantık. Henüz hiç geçmiş
// kaydı girilmemişse (özellik yeni kullanılmaya başlanıyorsa) eski sabit
// GIDER_AYARLARI.kira değerine düşer; geçmiş bir kez girildiyse artık o
// tarihe göre değişen değerler kullanılır (sabit değer bir daha öncelikli olmaz).
function ozelStudyoKiraTarihte(tarihStr){
  const gecmis=(GIDER_AYARLARI&&GIDER_AYARLARI.ozelKiraGecmisi)||[];
  if(!gecmis.length)return (GIDER_AYARLARI&&GIDER_AYARLARI.kira)||0;
  const siralı=gecmis.slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));
  let uygun=null;
  for(const g of siralı){ if(g.tarih<=tarihStr)uygun=g; else break; }
  return uygun?(uygun.tutar||0):(siralı[0].tutar||0);
}

// Cumartesi pratik günü için verilen bir tarihte GEÇERLİ OLAN {saat, saatlikUcret}
// bilgisini döndürür — "Grup Dersleri Kirası" geçmişiyle birebir aynı mantık
// (Eğitmenler & Giderler bölümünde tek yerden yönetilir, tüm sınıflar için ortak).
function pratikKiraTarihte(tarihStr){
  const gecmis=(GIDER_AYARLARI&&GIDER_AYARLARI.pratikKiraGecmisi)||[];
  if(!gecmis.length)return {saat:0,saatlikUcret:0};
  const siralı=gecmis.slice().sort((a,b)=>a.tarih.localeCompare(b.tarih));
  let uygun=null;
  for(const g of siralı){ if(g.tarih<=tarihStr)uygun=g; else break; }
  const kayit=uygun||siralı[0];
  return {saat:kayit.saat||0,saatlikUcret:kayit.saatlikUcret||0};
}
// [bas,bitis] tarih aralığındaki (ikisi de dahil) Cumartesi sayısını döndürür —
// "Eğitmenler & Giderler" bölümünde pratik yapılmadığı işaretlenen tarihler
// (tatil, iptal vb.) sayılmaz. Normalde 28 günlük bir dönemde tam 4 Cumartesi
// olur; bir/birkaç tanesi iptal işaretliyse o kadar eksik sayılır.
function pratikCumartesiSayisi(bas,bitis){
  const iptaller=new Set((GIDER_AYARLARI&&GIDER_AYARLARI.pratikIptalTarihleri)||[]);
  let sayac=0;
  const d=new Date(bas);
  while(d<=bitis){
    if(d.getDay()===6){
      const ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      if(!iptaller.has(ds))sayac++;
    }
    d.setDate(d.getDate()+1);
  }
  return sayac;
}
// Takvim ayı bazlı (Ana Sayfa / Gelir sekmesi / Gelir Trendi gibi dönem değil
// takvim ayı kullanan ekranlar için) o aydaki toplam Cumartesi pratik kirası.
// ayBasStr = 'YYYY-MM-01' formatında, o ayın ilk günü.
function pratikKiraAyToplami(ayBasStr){
  const bas=new Date(ayBasStr+'T00:00:00');
  const bitis=new Date(bas.getFullYear(),bas.getMonth()+1,0);
  const bilgi=pratikKiraTarihte(ayBasStr);
  const sayisi=pratikCumartesiSayisi(bas,bitis);
  return (bilgi.saat||0)*(bilgi.saatlikUcret||0)*sayisi;
}
// ── Sınıfın KENDİ dönemi (takvim ayı değil) ─────────────────────────
// Eğitmen ödeme dönemleri, sınıfın "Dönem Başlangıç Tarihi" alanından itibaren
// 4'er haftalık (28 gün) bloklar halinde ilerler. Böylece ayın sonunda açılan
// bir sınıfın ilk paketi "takvim ayı sona erdi" diye yapay şekilde bölünmez —
// sınıfın kendi 1. dönemi, açıldığı günden itibaren tam 4 hafta sürer.
const DONEM_GUN=28;
var _RD=0,_ODX=null,_ODX_ARR=null,_ODX_LEN=-1,_SDB_MAP=null;
function _rdAc(){_RD++;}
function _rdKapat(){if(--_RD<=0){_RD=0;_ODX=null;_ODX_ARR=null;_SDB_MAP=null;}}
// Bir öğrencinin bir sınıftaki ödemeleri (S.odemeler sırasıyla). Çizim sürerken dizinden, aksi halde eski yoldan.
function odemelerOgSinif(ogId,siId){
  if(_RD>0){
    const A=S.odemeler||[];
    if(_ODX===null||_ODX_ARR!==A||_ODX_LEN!==A.length){
      const m=new Map();
      for(let i=0;i<A.length;i++){const o=A[i],k=o.ogrenciId+'\u0001'+o.sinifId,g=m.get(k);if(g)g.push(o);else m.set(k,[o]);}
      _ODX=m;_ODX_ARR=A;_ODX_LEN=A.length;
    }
    const g=_ODX.get(ogId+'\u0001'+siId);return g?g.slice():[];
  }
  return S.odemeler.filter(o=>o.ogrenciId===ogId&&o.sinifId===siId);
}
function sinifDonemBaslangic(si){
  if(si.donemBaslangic)return si.donemBaslangic;
  // Alan boşsa (eski sınıflar), sabit bir tarihe ihtiyaç var — her seferinde
  // "bugün" kullanırsak dönemler her gün kayar. Onun yerine o sınıfın en eski
  // ödeme tarihini kullanıyoruz; hiç ödeme yoksa bugünün tarihine düşüyoruz.
  if(_RD>0){
    if(!_SDB_MAP){
      const m=new Map();
      (S.odemeler||[]).forEach(o=>{if(o.sinifId&&o.tarih){const c=m.get(o.sinifId);if(c===undefined||o.tarih<c)m.set(o.sinifId,o.tarih);}});
      _SDB_MAP=m;
    }
    const en=_SDB_MAP.get(si.id);
    if(en!==undefined)return en;
    return bugunTarih();
  }
  const ods=S.odemeler.filter(o=>o.sinifId===si.id&&o.tarih);
  if(ods.length){
    return ods.reduce((min,o)=>o.tarih<min?o.tarih:min,ods[0].tarih);
  }
  return bugunTarih();
}
const _TMS=new Map();
function _tarihMs(str){ // 'YYYY-AA-GG' → yerel gece yarısı (ms); saf işlev, kalıcı önbellek
  let v=_TMS.get(str);
  if(v===undefined){v=new Date(str+'T00:00:00').getTime();if(_TMS.size>6000)_TMS.clear();_TMS.set(str,v);}
  return v;
}
function sinifDonemIndex(si,tarihStr){
  const bas=_tarihMs(sinifDonemBaslangic(si));
  const t=_tarihMs(tarihStr);
  const gunFarki=Math.floor((t-bas)/864e5);
  return Math.floor(gunFarki/DONEM_GUN);
}
// ── Ders günü değişen sınıfta EĞİTMEN dönemi ──: yeni gündeki ilk ders (donemGunKayma) sonrasındaki dönemler, aynı takvim haftasında yeni günde başlar.
// Öğrenci hesapları bunu kullanmaz (sinifDonemIndex / sinifDonemAraligi aynen).
function egDonemBas(si,idx){
  const b=sinifDonemAraligi(si,idx).bas,L=(si.donemGunKayma||[]).filter(Boolean).slice().sort();
  if(idx<1)return b;
  for(let i=L.length-1;i>=0;i--){
    const g=new Date(L[i]+'T00:00:00'),y=new Date(b);
    y.setDate(y.getDate()-(y.getDay()+6)%7+(g.getDay()+6)%7);
    if(y>=g)return y;
  }
  return b;
}
function egDonemAraligi(si,idx){
  if(!(si.donemGunKayma||[]).length)return sinifDonemAraligi(si,idx);
  const bitis=egDonemBas(si,idx+1);bitis.setDate(bitis.getDate()-1);
  return{bas:egDonemBas(si,idx),bitis};
}
function egDonemIndex(si,tarihStr){
  const i=sinifDonemIndex(si,tarihStr);
  if(i<0||!(si.donemGunKayma||[]).length)return i;
  const t=_tarihMs(tarihStr);
  if(t<egDonemBas(si,i).getTime())return i-1;
  return t>=egDonemBas(si,i+1).getTime()?i+1:i;
}
function egGuncelDonemIndex(si){return egDonemIndex(si,bugunTarih());}
function sinifDonemAraligi(si,idx){
  const bas=new Date(sinifDonemBaslangic(si)+'T00:00:00');
  const donemBas=new Date(bas);donemBas.setDate(donemBas.getDate()+idx*DONEM_GUN);
  const donemBitis=new Date(donemBas);donemBitis.setDate(donemBitis.getDate()+DONEM_GUN-1);
  return{bas:donemBas,bitis:donemBitis};
}
// Bir ödemenin "aylar" listesini GERÇEK takvim ay(lar)ına çevirir. Eski (takvim-ayı,
// "YYYY-AA") ve yeni (dönem, "dN") anahtar formatlarının ikisini de anlar — bir dönem
// iki takvim ayına yayılıyorsa ikisi de sete eklenir. "Bu ay ödendi mi" rozetleri ve
// çakışan-ödeme tespiti gibi hâlâ takvim ayına göre çalışan yerler bunu kullanır.
function odemeGercekAylar(od){
  const set=new Set();
  (od?.aylar||[]).forEach(a=>{
    const donemEs=/^d(\d+)$/.exec(a);
    if(!donemEs){set.add(a);return;}
    const si=S.siniflar.find(s=>s.id===od.sinifId);
    if(!si)return;
    const{bas,bitis}=sinifDonemAraligi(si,parseInt(donemEs[1],10));
    let t=new Date(bas.getFullYear(),bas.getMonth(),1);
    const son=new Date(bitis.getFullYear(),bitis.getMonth(),1);
    while(t<=son){
      set.add(t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0'));
      t.setMonth(t.getMonth()+1);
    }
  });
  return set;
}
function odemeAyiKapsiyorMu(od,ayKeyHedef){return odemeGercekAylar(od).has(ayKeyHedef);}
function sinifGuncelDonemIndex(si){
  const simdi=simdikiZaman();
  const s=simdi.getFullYear()+'-'+String(simdi.getMonth()+1).padStart(2,'0')+'-'+String(simdi.getDate()).padStart(2,'0');
  return sinifDonemIndex(si,s);
}
// Bir sınıfın bir dönemindeki geliri, iade edilen derslerin payı kadar azalmıştır.
// Bu fonksiyon o azalmayı (öğrenci bazında) gösterir; kâr hesabına tekrar katılmaz.
function sinifIadeEtkisiDonem(si,donemIdx){
  const kalemler=[];
  sinifIlgiliOgrenciIdleri(si).forEach(ogId=>{
    const ods=odemelerOgSinif(ogId,si.id);
    if(!ods.some(o=>o.iade))return;
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
    const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
    if(!paketMi)return;
    const pay=(iadeUygula)=>{
      let t=0;
      hesaplaOdemeDersTarihleri(ogId,si.id,iadeUygula).forEach(({od,tarihler,dusum})=>{
        if(dusum)tarihler=tarihler.concat(dusum);
        if(!tarihler.length)return;
        const n=tarihler.filter(d=>egDonemIndex(si,d)===donemIdx).length;
        if(n>0)t+=(od.tutar||0)*(n/tarihler.length);
      });
      return t;
    };
    const fark=Math.round(pay(false)-pay(true));
    if(fark>0){
      const og=S.ogrenciler.find(o=>o.id===ogId);
      kalemler.push({ad:og?((og.ad||'')+' '+((og.soyad||'')[0]||'')+'.').trim():'?',tutar:fark});
    }
  });
  return{toplam:kalemler.reduce((a,x)=>a+x.tutar,0),kalemler};
}

function sinifGelirDonemProrated(si,donemIdx){
  let toplam=0;
  sinifIlgiliOgrenciIdleri(si).forEach(ogId=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
    const ods=odemelerOgSinif(ogId,si.id);
    const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
    if(!paketMi){
      ods.forEach(o=>{
        if(!o.tarih)return;
        if(egDonemIndex(si,o.tarih)===donemIdx)toplam+=(o.tutar||0);
      });
      return;
    }
    const dagilim=hesaplaOdemeDersTarihleri(ogId,si.id);
    dagilim.forEach(({od,tarihler,dusum})=>{
      if(dusum)tarihler=tarihler.concat(dusum);
      if(!tarihler.length)return;
      const buDonemSayisi=tarihler.filter(d=>egDonemIndex(si,d)===donemIdx).length;
      if(buDonemSayisi>0)toplam+=(od.tutar||0)*(buDonemSayisi/tarihler.length);
    });
  });
  return Math.round(toplam);
}


// ══ AYLIK GELİR/GİDER HESABI (takvim ayı) ══════════════════════════
// GELİR = o ay KASAYA GİREN para (ödeme tarihine göre; iade, iade edildiği ayın gelirinden düşer).
// Bilgi olarak "hak ediş" (o ay verilen derslere düşen kısım) ayrıca gösterilir.
// Kira takvim ayı başınadır. Asistan payı, 4 haftalık dönemi bittiği (ödeme günü geldiği) ay gider yazılır.
// Kâr eksiye düşebilir (zarar gizlenmez).
var _hodCache=null;
function sinifGelirAyHaritasi(si){
  const harita={};
  const ekle=(ay,ogId,od,tutar)=>{
    const h=harita[ay]||(harita[ay]={toplam:0,kalemler:[]});
    h.toplam+=tutar;
    let kl=h.kalemler.find(x=>x.odemeId===(od&&od.id)&&x.ogrenciId===ogId);
    if(!kl){kl={ogrenciId:ogId,odemeId:od&&od.id,tutar:0};h.kalemler.push(kl);}
    kl.tutar+=tutar;
  };
  sinifIlgiliOgrenciIdleri(si).forEach(ogId=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
    const ods=odemelerOgSinif(ogId,si.id);
    const paketMi=k?k.tip==='paket':ods.some(o=>o.paketTipi===true);
    if(!paketMi){
      ods.forEach(o=>{if(!o.tarih)return;ekle(o.tarih.slice(0,7),ogId,o,(o.tutar||0)-((o.iade&&o.iade.tutar)||0));});
      return;
    }
    hesaplaOdemeDersTarihleri(ogId,si.id).forEach(({od,tarihler,dusum})=>{
      if(dusum)tarihler=tarihler.concat(dusum);
      if(!tarihler.length)return;
      const pay=(od.tutar||0)/tarihler.length;
      tarihler.forEach(d=>ekle(d.slice(0,7),ogId,od,pay));
    });
  });
  return harita;
}
function sinifNakitAyHaritasi(si){
  const harita={};
  const ekle=(ay,ogId,od,tutar,iade)=>{
    const h=harita[ay]||(harita[ay]={toplam:0,kalemler:[]});
    h.toplam+=tutar;
    const kl=h.kalemler.find(x=>x.odemeId===od.id&&!!x.iade===!!iade);
    if(kl)kl.tutar+=tutar;else h.kalemler.push({ogrenciId:ogId,odemeId:od.id,tutar,iade:!!iade});
  };
  S.odemeler.forEach(o=>{
    if(o.sinifId!==si.id)return;
    if(o.tarih)ekle(o.tarih.slice(0,7),o.ogrenciId,o,o.tutar||0,false);
    if(o.iade&&o.iade.tarih&&o.iade.tutar)ekle(o.iade.tarih.slice(0,7),o.ogrenciId,o,-o.iade.tutar,true);
  });
  return harita;
}
function ayBilgiHazirla(){
  _hodCache={};setTimeout(()=>{_hodCache=null;},0); // aynı çizim içinde ders-tarihi hesapları tekrar yapılmasın
  return S.siniflar.map(si=>{
    const h=sinifGelirAyHaritasi(si),n=sinifNakitAyHaritasi(si);
    const aylar=[...Object.keys(h).filter(k=>h[k].toplam>0.5),...Object.keys(n).filter(k=>Math.abs(n[k].toplam)>0.5)].sort();
    return{si,h,n,ilk:aylar[0]||null};
  });
}
// O ay ÖDEME GÜNÜ gelen (dönem bitişinin ertesi günü o ayda olan) asistan dönem ödemeleri toplamı
function sinifAsistanOdemeleriAyda(si,ay,aktifSay){
  const eg1=S.egitmenler.find(e=>e.id===si.egitmenId),eg2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  if(!((eg1&&!eg1.basEgitmen)||(eg2&&!eg2.basEgitmen&&(si.asistan2Pct||0)>0)))return{a1:0,a2:0};
  const [y,m]=ay.split('-').map(Number);
  const ds=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const i0=Math.max(0,egDonemIndex(si,ds(new Date(y,m-1,1)))-1),i1=egDonemIndex(si,ds(new Date(y,m,0)))+1;
  let a1=0,a2=0;
  for(let idx=i0;idx<=i1;idx++){
    const ar=egDonemAraligi(si,idx);const og=new Date(ar.bitis);og.setDate(og.getDate()+1);
    if(ds(og).slice(0,7)!==ay)continue;
    let d;try{d=sinifDonemPayHesapla(si,idx,aktifSay);}catch(e){continue;}
    if(!d)continue;a1+=d.asistanOdeme;a2+=d.asistan2Odeme;
  }
  return{a1,a2};
}
// ── GİDERLERİN SINIFLARA BÖLÜNMESİ (gün oranlı) ─────────────────────────────
// Pratik kirası, özel ders stüdyo kirası ve ek giderlerin her tarihli kaydında "bol" (sınıflara bölünsün) bayrağı vardır.
// Bölünür: açık kaldıkları gün oranında sınıflara paylaştırılır (sınıfın kâr ve asistan havuzundan düşer).
// Bölünmez: yalnızca toplam gelirden / net kârdan düşer. Kaydında bayrak yoksa: pratik = bölünür, diğerleri = bölünmez.
// Gün oranlı paylaşım ve pratikteki yeni sayım BOL_YENI_BASLANGIC'ten itibaren geçerlidir; öncesi eski mantık.
const BOL_YENI_BASLANGIC='2026-12-01';
function bolKayitDeger(tip,k){return (k&&k.bol!==undefined&&k.bol!==null)?!!k.bol:(tip==='pratik');}
function gecerliKayit(liste,tarihStr){
  const s=(liste||[]).slice().sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||''));
  let u=null;for(const k of s){if((k.tarih||'')<=tarihStr)u=k;else break;}
  return u||s[0]||null;
}
function pratikBolunurMu(tarihStr){const l=(GIDER_AYARLARI&&GIDER_AYARLARI.pratikKiraGecmisi)||[];if(!l.length)return true;return bolKayitDeger('pratik',gecerliKayit(l,tarihStr));}
function ozelKiraBolunurMu(tarihStr){const l=(GIDER_AYARLARI&&GIDER_AYARLARI.ozelKiraGecmisi)||[];if(!l.length)return false;return bolKayitDeger('ozel',gecerliKayit(l,tarihStr));}
function ekGiderBolunurAyda(id,ay){
  const g=ekGiderlerListe().find(x=>x.id===id);if(!g)return false;
  let u=null;(g.gecmis||[]).slice().sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')).forEach(x=>{if((x.tarih||'').slice(0,7)<=ay)u=x;});
  return u?bolKayitDeger('ek',u):false;
}
// Sınıfın [bas,bit] (Date, dahil) aralığında açık kaldığı gün sayısı. Açılış tarihi yoksa baştan beri açık sayılır;
// pasif ve kapanış tarihi olmayan eski sınıflar hesaba girmez.
function sinifAcikGun(si,bas,bit){
  if((si.durum||'aktif')==='pasif'&&!si.kapanisTarihi)return 0;
  const a=si.acilisTarihi?new Date(si.acilisTarihi+'T00:00:00'):new Date(1900,0,1);
  const k=si.kapanisTarihi?new Date(si.kapanisTarihi+'T00:00:00'):null;
  const bs=a>bas?a:bas,bt=(k&&k<bit)?k:bit;
  const gun=Math.round((bt-bs)/86400000)+1;
  return gun>0?gun:0;
}
// ── Cumartesi pratik kirası: her Cumartesinin kirası yalnız o gün AÇIK olan sınıflara eşit bölünür (Fatih 26 Aralık 2026) ──
const PRATIK_CMT_ZAMAN=new Date('2026-12-26T13:45:00+03:00').getTime();
// [{n: o gün açık sınıf sayısı, ben: bu sınıf o gün açık mı}] — pratik yapılmayan Cumartesiler hariç
function pratikCumartesileri(si,bas,bit){
  const L=[],d=new Date(bas);
  for(;d<=bit;d.setDate(d.getDate()+1)){
    if(d.getDay()!==6||!pratikCumartesiSayisi(d,d))continue;
    const g=new Date(d.getFullYear(),d.getMonth(),d.getDate()),acik=S.siniflar.filter(c=>sinifAcikGun(c,g,g)>0);
    L.push({n:acik.length,ben:acik.some(c=>c.id===si.id)});
  }
  return L;
}
// Bu sınıfın [bas,bit] aralığındaki payı. Kuruş yuvarlaması toplamı bozmaz: artan liralar küsuratı büyük sınıflara yazılır
function pratikCmtPay(si,bas,bit,cmtTutar){
  const say=S.siniflar.map(c=>({id:c.id,p:0}));let top=0;
  for(const d=new Date(bas);d<=bit;d.setDate(d.getDate()+1)){
    if(d.getDay()!==6||!pratikCumartesiSayisi(d,d))continue;
    const g=new Date(d.getFullYear(),d.getMonth(),d.getDate()),ac=say.filter((x,i)=>sinifAcikGun(S.siniflar[i],g,g)>0);
    if(!ac.length)continue;top+=cmtTutar;ac.forEach(x=>{x.p+=cmtTutar/ac.length;});
  }
  let kal=Math.round(top);say.forEach(x=>{x.t=Math.floor(x.p+1e-6);x.f=x.p-x.t;kal-=x.t;});
  say.slice().sort((a,b)=>b.f-a.f).slice(0,Math.max(0,kal)).forEach(x=>x.t++);
  const m=say.find(x=>x.id===si.id);return m?m.t:0;
}
// Dönem eski hesapla mı kalır: kural gelmeden ödenmiş, ya da asistanı olmayan sınıfın kuraldan önce bitmiş dönemi
function pratikEskiKural(si,idx,bit){
  const o=(GIDER_AYARLARI&&GIDER_AYARLARI.egOdemeler)||{},on=si.id+'|'+idx+'|';
  if(Object.keys(o).some(k=>k.startsWith(on)&&o[k]&&Number(o[k])<PRATIK_CMT_ZAMAN))return true;
  const e1=S.egitmenler.find(e=>e.id===si.egitmenId),e2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  return !((e1&&!e1.basEgitmen)||(e2&&!e2.basEgitmen&&(si.asistan2Pct||0)>0))&&bit.getTime()+86400000<=PRATIK_CMT_ZAMAN;
}
// Tutarı açık kalınan gün oranında sınıflara paylaştırır (toplam tam tutar eder); bu sınıfın payını döndürür
function bolunmusPay(si,bas,bit,tutar){
  tutar=Math.round(tutar||0);
  const ws=S.siniflar.map(c=>({id:c.id,w:sinifAcikGun(c,bas,bit)})).filter(x=>x.w>0);
  const sg=ws.reduce((s,x)=>s+x.w,0);if(!(sg>0))return null;
  let dagit=0;const pay=ws.map(x=>{const p=Math.floor(tutar*x.w/sg);dagit+=p;return{id:x.id,p,fr:tutar*x.w/sg-p};});
  pay.slice().sort((a,b)=>b.fr-a.fr).slice(0,Math.max(0,tutar-dagit)).forEach(x=>x.p++);
  const m=pay.find(x=>x.id===si.id);return m?m.p:0;
}
// Dönem (4 hafta) için bölünecek diğer kalemler: aylık tutar × 12 ÷ 13 (kiradaki gibi), dönem başlangıcındaki ay baz alınır
function bolunenDonemKalemleri(donemBasStr){
  const ay=donemBasStr.slice(0,7),out=[];
  const ozelIlk=ozelGelirKalemleri().reduce((mm,p)=>(p.tarih&&(!mm||p.tarih.slice(0,7)<mm))?p.tarih.slice(0,7):mm,null);
  if(ozelIlk&&ozelIlk<=ay&&ozelKiraBolunurMu(ay+'-01')){const a=ozelStudyoKiraTarihte(ay+'-01');if(a>0)out.push({ad:'Özel ders stüdyo kirası',tutar:Math.round(a*12/13)});}
  ekGiderlerListe().forEach(g=>{const a=ekGiderTutarAyda(g,ay);if(a>0&&ekGiderBolunurAyda(g.id,ay))out.push({ad:g.ad,tutar:Math.round(a*12/13)});});
  return out;
}
// Eksi stüdyo kârının nedeni: gelir kira+pratiğe mi yetmedi, yoksa eğitmen ödemesi (4 haftalık dönem) mi eksiye düşürdü
function zararNotu(d){
  const gider=d.kira+d.pratikPay+(d.bolunenPay||0),f=x=>Math.round(x).toLocaleString(LC())+' ₺';
  if(d.sinifGelir<gider){ // giren para kira+pratiğe yetmedi: ders ücretleri (hak ediş) karşılıyorsa zarar değil, ödeme zamanı farkı
    const a=f(gider-d.sinifGelir),h=f(d.hakedis||0);
    return L3('Bu ay giren para kira ve pratiğe '+a+' yetmedi.','Money in this month was '+a+' short of rent and practice.','Поступлений за месяц не хватило на аренду и практику: '+a+'.')+' '
      +((d.hakedis||0)>=gider?L3('Zarar değildir: bu ayki derslerin ücreti ('+h+') giderleri karşılıyor.','Not a loss: fees for this month\'s lessons ('+h+') cover the costs.','Это не убыток: оплата уроков месяца ('+h+') покрывает расходы.')
        :L3('Bu ayki derslerin ücreti '+h+'.','Fees for this month\'s lessons: '+h+'.','Оплата уроков месяца: '+h+'.')+(ayDevamMi(d.donemIdx)?' '+L3('Ay bitmedi, yeni ödemelerle değişir.','The month is not over; new payments will change this.','Месяц не закончен, новые платежи изменят сумму.'):''));
  }
  const n=(-d.basEgitmenKar).toLocaleString(LC())+' ₺';
  return L3('('+n+' önceki aylarda giren paradan karşılandı)','('+n+' covered by money received in earlier months)','('+n+' покрыто деньгами прошлых месяцев)');
}
function sinifAyPayHesapla(si,ay,sinifGelir,pratikPay,gelecek,as,bolPay){
  const egitmen=S.egitmenler.find(e=>e.id===si.egitmenId);
  const egitmen2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  const [y,m]=ay.split('-').map(Number);
  const kira=sinifKiraTarihte(si,ay+'-01'); // gelecek ayda da güncel kira geçerli (tarihçeye göre)
  const kalan=sinifGelir-(kira+pratikPay+(bolPay||0));            // eksi olabilir (zarar)
  let asistanOdeme=0,asistan2Odeme=0,asistanAd=null,asistan2Ad=null,basEgitmenKar=0,karPaylari;
  const ikiBasEgitmen=!!(egitmen&&egitmen.basEgitmen&&egitmen2&&egitmen2.basEgitmen);
  if(ikiBasEgitmen){
    const pay1=Math.round(kalan/2);
    karPaylari=[{egitmenId:egitmen.id,ad:egitmen.ad,tutar:pay1},{egitmenId:egitmen2.id,ad:egitmen2.ad,tutar:kalan-pay1}];
    basEgitmenKar=kalan;
  }else{
    // Asistan payı: 4 haftalık dönem ödemeleri; ödeme günü bu ayda olan dönemlerin toplamı
    if(egitmen&&!egitmen.basEgitmen){asistanAd=egitmen.ad;asistanOdeme=as.a1;}
    if(egitmen2&&(si.asistan2Pct||0)>0&&(!egitmen.basEgitmen||egitmen.basEgitmen)){if(egitmen2){asistan2Ad=egitmen2.ad;asistan2Odeme=as.a2;}}
    basEgitmenKar=kalan-asistanOdeme-asistan2Odeme;
    karPaylari=[{egitmenId:(egitmen&&egitmen.basEgitmen)?egitmen.id:null,ad:(egitmen&&egitmen.basEgitmen)?egitmen.ad:null,tutar:basEgitmenKar}];
  }
  return{si,egitmen,egitmen2,sinifGelir,iade:{toplam:0,kalemler:[]},kira,pratikPay,bolunenPay:bolPay||0,bolunenKalemler:[],
    asistanOdeme,asistanAd,asistanPct:si.asistanPct||0,asistan2Odeme,asistan2Ad,asistan2Pct:si.asistan2Pct||0,
    ikiBasEgitmen,karPaylari,basEgitmenKar,donemIdx:ay,
    donemAralik:{bas:new Date(y,m-1,1),bitis:new Date(y,m,0)}};
}
// Asistan eğitmen ödemesi: sınıfın açılış tarihinden itibaren 4'er haftalık dönemlerle; dönem bitince (5. haftadan itibaren) ödenir.
// Eğitmen dönem ödemesi ödendi işaretlenirken tutar da saklanır; sonradan tutar değişirse (iade, geç ödeme, taşıma) fark gösterilir
function egDonemKisiTutar(siId,idx,egId){
  const si=S.siniflar.find(x=>x.id===siId);if(!si)return null;
  const aktifSay=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif').length;
  let d;try{d=sinifDonemPayHesapla(si,idx,aktifSay);}catch(e){return null;}
  if(!d)return null;
  if(d.egitmen&&d.egitmen.id===egId)return d.asistanOdeme;
  if(d.egitmen2&&d.egitmen2.id===egId)return d.asistan2Odeme;
  return null;
}
function egTutarFarklari(){
  const tut=(GIDER_AYARLARI&&GIDER_AYARLARI.egOdemeTutarlari)||{},ode=(GIDER_AYARLARI&&GIDER_AYARLARI.egOdemeler)||{};
  const out=[];
  Object.keys(tut).forEach(k=>{
    if(!ode[k])return;
    const p=k.split('|'),siId=p[0],idx=+p[1],egId=p[2];
    const si=S.siniflar.find(x=>x.id===siId);if(!si)return;
    const simdi=egDonemKisiTutar(siId,idx,egId);if(simdi===null)return;
    const odenen=Math.round(tut[k]),fark=Math.round(simdi)-odenen;
    if(Math.abs(fark)<1)return;
    const eg=S.egitmenler.find(e=>e.id===egId);
    out.push({k,siId,siAd:si.ad,idx,egId,ad:eg?eg.ad:'?',odenen,simdi:Math.round(simdi),fark});
  });
  return out;
}
function egFarkMetin(f){
  const tl=n=>Math.abs(n).toLocaleString(LC())+' ₺';
  return t('eg_fark_baslik')+': '+t('eg_odenen')+' '+tl(f.odenen)+' → '+t('eg_simdi')+' '+tl(f.simdi)+'. '+t(f.fark<0?'eg_fark_fazla':'eg_fark_eksik').replace('{n}',tl(f.fark));
}
async function egTutarOnayla(k){
  const f=egTutarFarklari().find(x=>x.k===k);if(!f)return;
  const eski=GIDER_AYARLARI.egOdemeTutarlari||{},yeni=Object.assign({},eski);yeni[k]=f.simdi;
  GIDER_AYARLARI.egOdemeTutarlari=yeni;try{renderGiderRapor();}catch(e){}
  try{await db.collection('ayarlar').doc(giderDocId()).update({egOdemeTutarlari:yeni});}
  catch(e){GIDER_AYARLARI.egOdemeTutarlari=eski;try{renderGiderRapor();}catch(e2){}showToast('Kaydedilemedi, tekrar deneyin');}
}
// Pratik payının hesabı: '(43.200 ÷ 9 sınıf)'; sınıflar farklı gün açık kaldıysa '(43.200 × 31 ÷ 251 gün)'. Tutarı tam vermeyen açıklama yazılmaz
function pratikHesapNot(si,bas,bit,toplam,pay){
  const f=n=>n.toLocaleString(LC()),yaz=x=>' <small>('+f(Math.round(toplam))+' '+x+')</small>',tut=n=>Math.abs(n-pay)<=1.01;
  if(!(toplam>0)||!(pay>0))return '';
  { // '(3 Cumartesi × 8.400 ÷ 6 sınıf + 1 Cumartesi × 8.400 ÷ 7 sınıf)'
    const L=pratikCumartesileri(si,bas,bit),c=toplam/(L.length||1),g=[];
    L.filter(x=>x.ben).forEach(x=>{const q=g.find(y=>y.n===x.n);if(q)q.k++;else g.push({n:x.n,k:1});});
    if(g.length&&tut(g.reduce((a,x)=>a+x.k*c/x.n,0)))return ' <small style="white-space:normal;">('+g.map((x,i)=>'<span style="white-space:nowrap;">'+(i?'+ ':'')+x.k+' '+L3('Cumartesi',x.k===1?'Saturday':'Saturdays','суб.')+' × '+f(Math.round(c))+' ÷ '+x.n+' '+L3('sınıf',x.n===1?'class':'classes','гр.')+(i===g.length-1?')':'')+'</span>').join(' ')+'</small>';
  }
  const w=S.siniflar.map(c=>({id:c.id,g:sinifAcikGun(c,bas,bit)})).filter(x=>x.g>0),sg=w.reduce((a,x)=>a+x.g,0),ben=(w.find(x=>x.id===si.id)||{}).g||0;
  const bolum=n=>'÷ '+n+' '+L3('sınıf',n===1?'class':'classes','гр.');
  if(w.length&&w.every(x=>x.g===w[0].g)&&tut(toplam/w.length))return yaz(bolum(w.length));
  if(ben&&tut(toplam*ben/sg))return yaz('× '+ben+' ÷ '+f(sg)+' '+L3('gün','days','дн.'));
  const a=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif').length;
  return a&&tut(toplam/a)?yaz(bolum(a)):'';
}
function hesapSatir(ad,tutar,toplam){ // Sınıf Detayları hesap satırı: ad solda, tutar sağda
  const n=Math.round(tutar||0);
  return `<div class="gider-satir hs-satir${toplam?' hs-top':''}"><span>${ad}</span><b${n<0?' style="color:var(--sr-neg);"':''}>${(n<0?'−':'')+Math.abs(n).toLocaleString(LC())} ₺</b></div>`;
}
// Dönemde eğitmene henüz pay çıkmıyorsa: ne toplandı, giderleri karşılamak için ne kadar daha gerekiyor (kutu gizlenince para kaybolmuş sanılıyordu)
function egPayYokHtml(si,idx,d,aylikKira){
  const tarih=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const fmt=x=>x.toLocaleDateString(LC(),{day:'numeric',month:'long'}),tl=n=>Math.round(n).toLocaleString(LC())+' ₺';
  const bas=d.donemAralik.bas,bitis=d.donemAralik.bitis,bugun=bugunTarih(),bitti=tarih(bitis)<bugun;
  const eksik=d.kira+d.pratikPay+(d.bolunenPay||0)-d.sinifGelir;
  if(!(eksik>0)||(si.durum||'aktif')==='pasif'||(tarih(bas)>bugun&&!d.sinifGelir))return ''; // başlamamış ve ödemesi olmayan dönem yazılmaz
  const g=tl(d.sinifGelir),e=tl(eksik),p=pratikKiraTarihte(tarih(bas));
  const not=bitti?L3('Bu dönem için '+g+' toplandı. Giderleri karşılamaya '+e+' yetmedi, eğitmen payı çıkmadı.','Collected for this period: '+g+'. This was '+e+' short of the costs, so there is no instructor share.','За период собрано '+g+'. До покрытия расходов не хватило '+e+', доли преподавателя нет.')
    :L3('Şu ana kadar '+g+' toplandı. Giderleri karşılamak için '+e+' daha gerekiyor, üstü eğitmen payına ayrılır.','Collected so far: '+g+'. Another '+e+' is needed to cover the costs; the instructor share comes from what is above that.','Пока собрано '+g+'. Для покрытия расходов нужно ещё '+e+', доля преподавателя считается из суммы сверх этого.');
  return `<div class="hs-kutu hs-payyok"><div class="hs-bas">${L3('Eğitmen Hak Edişi','Instructor Earnings','Заработок преподавателей')}</div><div class="hs-alt">${L3((idx+1)+'. Dönem','Period '+(idx+1),'Период '+(idx+1))} · ${fmt(bas)} – ${fmt(bitis)}</div>
      ${hesapSatir(L3('Toplanan Ders Ücreti','Lesson Fees Collected','Собрано за уроки'),d.sinifGelir)}
      ${hesapSatir(t('kira')+' <small>('+aylikKira.toLocaleString(LC())+' × 12 ÷ 13)</small>',-d.kira)}
      ${d.pratikPay>0?hesapSatir(t('x_pratik_kira_payi')+pratikHesapNot(si,bas,bitis,(p.saat||0)*(p.saatlikUcret||0)*pratikCumartesiSayisi(bas,bitis),d.pratikPay),-d.pratikPay):''}
      ${(d.bolunenKalemler||[]).map(k=>hesapSatir(egEsc(k.ad),-k.tutar)).join('')}
      ${hesapSatir(L3('Eğitmen Payı','Instructor Share','Доля преподавателя'),0,true)}
      <div class="hs-not">${not}</div></div>`;
}
function egDonemBlokHtml(si,ay){
  const eg1=S.egitmenler.find(e=>e.id===si.egitmenId),eg2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  const asist=[eg1,eg2].filter((e,i)=>e&&!e.basEgitmen&&(i===0||(si.asistan2Pct||0)>0));
  if(!asist.length)return '';
  const [y,m]=ay.split('-').map(Number);
  const ds=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const i1=Math.max(0,egDonemIndex(si,ds(new Date(y,m-1,1)))-1),i2=Math.max(0,egDonemIndex(si,ds(new Date(y,m,0))));
  const aktifSay=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif').length;
  const fmt=dt=>dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});
  let cikti='';
  for(let idx=i1;idx<=i2;idx++){
    let d;try{d=sinifDonemPayHesapla(si,idx,aktifSay);}catch(e){continue;}
    if(!d)continue;
    const odemeGunu=new Date(d.donemAralik.bitis);odemeGunu.setDate(odemeGunu.getDate()+1);
    if(ds(odemeGunu).slice(0,7)!==ay)continue; // yalnız ödeme günü bu ayda olan dönemler
    const _aylikKira=sinifKiraTarihte(si,ds(d.donemAralik.bas));let h='';
    [[d.egitmen,d.asistanOdeme],[d.egitmen2,d.asistan2Odeme]].forEach(([eg,tutar])=>{
      if(!eg||eg.basEgitmen||!(tutar>0))return;
      h+=`<div class="gider-satir${egSatirSinif(si.id,idx,eg.id,d.donemAralik.bitis,tutar)}" style="font-size:12px;">
        <span style="color:var(--text2);min-width:0;flex:1 1 auto;">👤 ${eg.ad}<br><span style="font-size:10.5px;color:var(--text3);">${L3('Ödeme Günü','Payment Day','День выплаты')}: ${fmt(odemeGunu)}</span></span>
        <span style="display:flex;align-items:center;gap:8px;flex:none;white-space:nowrap;"><span style="font-weight:600;white-space:nowrap;">${tutar.toLocaleString(LC())} ₺</span>${egSatirTik(si.id,idx,eg.id,d.donemAralik.bitis,tutar)}</span>
      </div>`;
      {const _f=egTutarFarklari().find(x=>x.siId===si.id&&x.idx===idx&&x.egId===eg.id);
       if(_f)h+=`<div style="font-size:10.5px;color:var(--amber);margin:-2px 0 6px;line-height:1.4;">⚠ ${egFarkMetin(_f)} <button type="button" class="btn btn-sm btn-ghost" style="padding:1px 8px;font-size:10.5px;" onclick="egTutarOnayla('${_f.k}')">Not edildi</button></div>`;}
    });
    if(!h){cikti+=egPayYokHtml(si,idx,d,_aylikKira);continue;}
    const _kalan=Math.max(0,d.sinifGelir-d.kira-d.pratikPay-(d.bolunenPay||0));
    cikti+=`<div class="hs-kutu"><div class="hs-bas">${L3('Eğitmen Hak Edişi','Instructor Earnings','Заработок преподавателей')}</div><div class="hs-alt">${L3((idx+1)+'. Dönem','Period '+(idx+1),'Период '+(idx+1))} · ${fmt(d.donemAralik.bas)} – ${fmt(d.donemAralik.bitis)}</div>
      ${hesapSatir(L3('Yapılan Derslerin Ücreti','Fees for Lessons Held','Оплата проведённых уроков'),d.sinifGelir)}
      ${hesapSatir(t('kira')+' <small>('+_aylikKira.toLocaleString(LC())+' × 12 ÷ 13)</small>',-d.kira)}
      ${d.pratikPay>0?hesapSatir(t('x_pratik_kira_payi')+(p=>pratikHesapNot(si,d.donemAralik.bas,d.donemAralik.bitis,(p.saat||0)*(p.saatlikUcret||0)*pratikCumartesiSayisi(d.donemAralik.bas,d.donemAralik.bitis),d.pratikPay))(pratikKiraTarihte(ds(d.donemAralik.bas))),-d.pratikPay):''}
      ${(d.bolunenKalemler||[]).map(k=>hesapSatir(egEsc(k.ad),-k.tutar)).join('')}
      ${hesapSatir(L3('Kalan','Left','Остаток'),_kalan,true)}
      ${h}
      ${hesapSatir(d.egitmen&&d.egitmen.basEgitmen?'⭐ '+d.egitmen.ad:'⭐ '+t('stuydo_kari'),d.basEgitmenKar,true)}
      <div class="hs-not">${L3('Eğitmen payı, yapılan derslerin ücretinin yüzdesidir. Kalan yetmezse kalan bölüşülür.','The instructor share is a percentage of the lesson fees. If what is left is not enough, it is split.','Доля преподавателя — процент от оплаты проведённых уроков. Если остатка не хватает, делится остаток.')}</div></div>`;
  }
  return cikti;
}
function sonrakiAyKey(ay){const [y,m]=ay.split('-').map(Number);return ayKey(m===12?y+1:y,m===12?1:m+1);}
function ayDevamMi(ay){const s=simdikiZaman();return ay===ayKey(s.getFullYear(),s.getMonth()+1);}
// Dönemi henüz bitmemiş (devam eden) asistan payları: giderlere dönem bitince yazılır, ama para şimdiden ayrılmalı
function asistanBirikenHtml(){
  const aktifler=S.siniflar.filter(si=>(si.durum||'aktif')!=='pasif');
  const bugun=bugunTarih();
  const fmt=dt=>dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});
  const satirlar=[];let top=0;
  aktifler.forEach(si=>{
    const eg1=S.egitmenler.find(e=>e.id===si.egitmenId),eg2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
    if(!((eg1&&!eg1.basEgitmen)||(eg2&&!eg2.basEgitmen&&(si.asistan2Pct||0)>0)))return;
    let idx;try{idx=egGuncelDonemIndex(si);}catch(e){return;}
    if(idx<0)return;
    let d;try{d=sinifDonemPayHesapla(si,idx,aktifler.length);}catch(e){return;}
    if(!d)return;
    const tutar=d.asistanOdeme+d.asistan2Odeme;
    if(!(tutar>0))return;
    const bitisStr=d.donemAralik.bitis.getFullYear()+'-'+String(d.donemAralik.bitis.getMonth()+1).padStart(2,'0')+'-'+String(d.donemAralik.bitis.getDate()).padStart(2,'0');
    if(bitisStr<bugun)return; // bitmiş dönem zaten gider yazıldı
    const odeme=new Date(d.donemAralik.bitis);odeme.setDate(odeme.getDate()+1);
    if(odeme.getFullYear()+'-'+String(odeme.getMonth()+1).padStart(2,'0')<=bugun.slice(0,7))return; // ödeme günü bu ay: bu ayın giderinde
    top+=tutar;satirlar.push({ad:si.ad,tutar,odeme:fmt(odeme),tarih:odeme,no:idx+1});
  });
  if(!(top>0))return '';
  // Ödeme günü hep bir sonraki aydadır. Tutar ders verildikçe değil, yeni ödeme girildikçe artar (dönemin 4 dersine düşen gelir baştan sayılır)
  const ayAd=dt=>dt.toLocaleDateString(LC(),{month:'long'}),simdi=new Date(+bugun.slice(0,4),+bugun.slice(5,7)-1,1),bu=ayAd(simdi),ay=ayAd(satirlar[0].tarih);
  const gunler=[...new Set(satirlar.map(x=>x.odeme))],tek=gunler.length===1?gunler[0]:'';
  const ek=["'ta","'ta","'ta","'da","'ta","'da","'da","'ta","'de","'de","'da","'ta"][satirlar[0].tarih.getMonth()];
  const not=L3(bu+' giderine dahil değil. '+(tek?tek+ek:ay+' ayında')+' ödenecek, '+ay+' giderine yazılacak. Yeni ödeme girildikçe artar.',
    'Not included in '+bu+' expenses. To be paid '+(tek?'on '+tek:'in '+ay)+' and recorded in '+ay+' expenses. Grows as new payments are entered.',
    'Не входит в расходы за '+bu+'. Выплата '+(tek||'за '+ay)+', войдёт в расходы за '+ay+'. Растёт по мере новых оплат.');
  return `<div class="gider-ozet-kart" id="gr-ayrilacak" style="background:linear-gradient(135deg,var(--amberbg),transparent);border:1px solid #fbbf2440;margin-bottom:10px;">
    <div style="display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;justify-content:space-between;align-items:baseline;gap:8px;">
      <div class="tek-satir-sigdir" style="font-size:13px;font-weight:700;white-space:nowrap;min-width:0;">🧑‍🏫 ${L3('Eğitmenler İçin Ayrılacak Para','To Set Aside for Instructors','Отложить для преподавателей')}</div>
      <div style="font-size:16px;font-weight:700;color:var(--amber);white-space:nowrap;">${top.toLocaleString(LC())} ₺</div>
    </div>
    <div style="font-size:10.5px;color:var(--text3);margin:3px 0 6px;line-height:1.4;">${not}</div>
    ${satirlar.map(x=>`<div class="gider-satir" style="font-size:12px;"><span style="color:var(--text2);">${x.ad} · ${L3(x.no+'. Dönem','Period '+x.no,'Период '+x.no)}<br><span style="font-size:10.5px;color:var(--text3);">${L3('Ödeme: ','Payment: ','Выплата: ')+x.odeme}</span></span><span style="font-weight:600;">${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
  </div>`;
}
// Bir takvim ayının tüm gelir/gider tablosu — Ana Sayfa, Aylık Gelir, Gider Raporu, Trend hep bunu kullanır
function ayHesapla(ay,bilgi){
  bilgi=bilgi||ayBilgiHazirla();
  const simdi=simdikiZaman();
  const curAy=ayKey(simdi.getFullYear(),simdi.getMonth()+1);
  const ayBas=ay+'-01';
  const gelecek=ay>curAy;
  const aktifSay=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif').length;
  const kayit=bilgi.map(b=>({b,n:Math.round((b.n[ay]&&b.n[ay].toplam)||0),hak:Math.round((b.h[ay]&&b.h[ay].toplam)||0),as:sinifAsistanOdemeleriAyda(b.si,ay,aktifSay)}));
  const dahil=kayit.filter(x=>{
    if(x.n!==0||(x.as.a1+x.as.a2)>0)return true;
    return (x.b.si.durum||'aktif')!=='pasif'&&x.b.ilk&&x.b.ilk<=curAy&&x.b.ilk<=ay; // çalışan sınıfın kirası, tahsilat olmasa da işler
  });
  const pratikToplam=dahil.length?pratikKiraAyToplami(ayBas):0;
  const taban=dahil.length?Math.floor(pratikToplam/dahil.length):0,artan=dahil.length?pratikToplam-taban*dahil.length:0;
  const [_ay_y,_ay_m]=ay.split('-').map(Number);const aBas=new Date(_ay_y,_ay_m-1,1),aBit=new Date(_ay_y,_ay_m,0);
  const yeniMantik=ay>=BOL_YENI_BASLANGIC.slice(0,7);
  const ozelKalemler=ozelGelirKalemleri().filter(p=>p.tarih&&p.tarih.slice(0,7)===ay);
  const ozelGelir=ozelKalemler.reduce((s,p)=>s+(p.tutar||0),0);
  const ozelIlk=ozelGelirKalemleri().reduce((mm,p)=>(p.tarih&&(!mm||p.tarih.slice(0,7)<mm))?p.tarih.slice(0,7):mm,null);
  const ozelStudyoKira=(ozelGelir>0||(ozelIlk&&ozelIlk<=curAy&&ozelIlk<=ay))?ozelStudyoKiraTarihte(ayBas):0;
  const _ek=ekGiderAyToplami(ay);
  const _eg=ekGelirAyToplami(ay);
  const bolKalemler=[]; // sınıflara bölünecek kalemler (aylık tutar)
  if(yeniMantik){
    if(ozelStudyoKira>0&&ozelKiraBolunurMu(ayBas))bolKalemler.push({ad:'Özel ders stüdyo kirası',tutar:ozelStudyoKira});
    _ek.liste.forEach(x=>{if(x.tutar>0&&ekGiderBolunurAyda(x.id,ay))bolKalemler.push({ad:x.ad,tutar:x.tutar});});
  }
  const pratikBol=yeniMantik&&pratikToplam>0&&pratikBolunurMu(ayBas);
  const siniflar=dahil.map((x,i)=>{
    const si_=x.b.si;
    let pp=yeniMantik?0:taban+(i<artan?1:0);
    if(pratikBol)pp=pratikCmtPay(si_,aBas,aBit,pratikToplam/pratikCumartesiSayisi(aBas,aBit));
    const kal=[];bolKalemler.forEach(k=>{const v=bolunmusPay(si_,aBas,aBit,k.tutar);if(v)kal.push({ad:k.ad,tutar:v});});
    const d=sinifAyPayHesapla(si_,ay,x.n,pp,gelecek,x.as,kal.reduce((s,k)=>s+k.tutar,0));
    d.bolunenKalemler=kal;
    d.kalemler=(x.b.n[ay]&&x.b.n[ay].kalemler)||[];
    d.hakedis=Math.round((x.b.h[ay]&&x.b.h[ay].toplam)||0);
    return d;
  });
  const hakedisGrup=bilgi.reduce((s,b)=>s+Math.round((b.h[ay]&&b.h[ay].toplam)||0),0);
  const ozelKom=ozelKomisyonPayToplam(ay);
  const grupGelir=siniflar.reduce((s,d)=>s+d.sinifGelir,0);
  const kira=siniflar.reduce((s,d)=>s+d.kira,0);
  const pratik=pratikToplam; // bölünen + bölünmeyen toplam pratik kirası
  const asistan=siniflar.reduce((s,d)=>s+d.asistanOdeme+d.asistan2Odeme,0);
  const toplamGelir=grupGelir+ozelGelir+_eg.toplam;
  const toplamGider=kira+pratik+asistan+ozelKom+ozelStudyoKira+_ek.toplam;
  return{ay,gelecek,siniflar,grupGelir,ozelGelir,toplamGelir,hakedis:hakedisGrup+ozelGelir,kira,pratik,asistan,ozelKom,ozelStudyoKira,ek:_ek.liste,ekToplam:_ek.toplam,ekGelir:_eg.liste,ekGelirToplam:_eg.toplam,toplamGider,net:toplamGelir-toplamGider};
}

function openKayitIslem(siId,kayitId){
  CUR_SINIF=siId;CUR_KAYIT=kayitId;
  const si=S.siniflar.find(s=>s.id===siId);
  const k=si.kayitlar.find(x=>x.id===kayitId);
  const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
  document.getElementById('m-kayit-islem-title').textContent=og?og.ad+' '+(og.soyad||''):'İşlemler';
  const diger=S.siniflar.filter(s=>s.id!==siId&&(s.durum||'aktif')!=='pasif');
  const tasHTML=(diger.length||digerSubeSinifleri().length)?`<div class="ki-kart" id="ki-tasi-kart"><div class="ki-kart-bas" onclick="kiKartAc(this)"><div class="ki-baslik">Taşınacak Sınıf</div><span class="odeme-sinif-chevron">›</span></div><div class="ki-kart-govde"><div class="field"><select id="ki-sinif" onchange="document.getElementById('ki-tasi-btn').disabled=!this.value"><option value="" selected>Sınıf seçin…</option>${buSubeSecenekHtml(diger)}${digerSubeSecenekHtml()}</select></div><button class="btn btn-purple" id="ki-tasi-btn" disabled style="width:100%;" onclick="tasiKayit()">Bu Sınıfa Taşı →</button></div></div>`:'';
  const h=hesaplaKayit(k.ogrenciId,siId);
  const gh=h?h.hak:k.hak,gb=h?h.bitisTarih:k.bitisTarih;
  const turKilit=kayitTurKilitli(k.ogrenciId,siId);
  const donduruldu=!!k.donduruldu;
  const _kiPasifMi=((S.ogrenciler.find(o=>o.id===k.ogrenciId)||{}).durum||'aktif')==='pasif';
  const dondurBtn=(_kiPasifMi&&!donduruldu)?'':`<button class="btn ${donduruldu?'btn-green':'btn-cyan'} btn-sm" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="toggleDondur()">${donduruldu?L3('▶ Çöz','▶ Unfreeze','▶ Разморозить'):L3('🥶 Dondur','🥶 Freeze','🥶 Заморозить')}</button>`;
  document.getElementById('m-kayit-islem-content').innerHTML=`
    <div class="grad-card ${donduruldu?'gc-amber':'gc-cyan'}" style="margin-bottom:14px;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
        ${donduruldu?'<span style="font-size:18px;">🥶</span><span style="font-size:13px;color:var(--amber);font-weight:600;">Donduruldu</span>':''}
        <div style="font-size:13px;color:var(--text2);">${si.ad} · ${k.tip==='paket'?'4 Haftalık Paket':'Tek Ders'}</div>
      </div>
      <div class="hak-sigdir" style="font-size:20px;font-family:Inter,sans-serif;font-weight:600;margin:5px 0;white-space:nowrap;overflow:hidden;">
        ${k.tip==='paket'?`<span style="color:${donduruldu?'var(--amber)':'var(--cyan)'}">${hakGoster(h,gh)}</span>
        <span style="font-size:13px;color:var(--text2);"> ders kaldı${manuelHakEtiketi(h,true)}</span>`:`<span style="color:${donduruldu?'var(--amber)':'var(--cyan)'}">${L3('Tek Ders','Drop-in','Разовое занятие')}</span>`}
      </div>
      <div class="bil-satir bil-sar" style="font-size:11px;margin:2px 0 4px;">${donmaKisa(k.ogrenciId,siId)?`<span class="bil-hap">${donmaKisa(k.ogrenciId,siId)}</span>`:''}<span class="bil-hap">${donmaHakMetni(k.ogrenciId,siId)}</span></div>
      ${donduruldu?'':k.tip==='paket'?`<div style="font-size:12px;color:var(--text3);">${bitisEtiket(gb)}: ${formatDateUzun(gb)}</div>`:(()=>{const _so=S.odemeler.filter(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===siId&&o.tarih).map(o=>o.tarih).sort().pop();return _so?`<div style="font-size:12px;color:var(--text3);">${L3('Son Ödeme','Last Payment','Последняя оплата')}: ${formatDateUzun(_so)}</div>`:'';})()}
      <div class="ki-eylem" style="display:flex;gap:8px;margin-top:10px;"><button class="btn btn-amber btn-sm tek-satir-sigdir" id="btn-pasife-al" style="flex:1 1 0;min-width:0;white-space:nowrap;" onclick="kayitOgrenciPasife()">${L3('Pasife Al','Make Inactive','В неактивные')}</button>${dondurBtn}</div>
    </div>
    <div class="ki-kart" id="ki-har-kart"><div class="ki-kart-bas" onclick="kiHareketAc(this,'${k.ogrenciId}','${siId}')"><div class="ki-baslik">${L3('Ders Hareketleri','Lesson Activity','Движение уроков')}</div><span class="odeme-sinif-chevron">›</span></div><div class="ki-kart-govde" id="ki-hareket"></div></div>
    ${tasHTML}
    <div class="ki-kart">
      <div class="ki-baslik">${L3('Kayıt türü','Enrollment type','Тип записи')}</div>
      <div class="kt-sw${k.tip==='paket'?'':' kt-tek'}${turKilit?' kt-kilit':''}" id="kt-sw" role="switch" aria-disabled="${turKilit}" tabindex="0" aria-checked="${k.tip==='paket'?'false':'true'}" data-p="${k.tip==='paket'?0:1}" data-a="${L3('4 Haftalık Paket','4-Week Package','4-недельный пакет')}" data-b="${L3('Tek Ders','Single Lesson','Разовое занятие')}" style="--p:${k.tip==='paket'?0:1}">
        <span class="kt-l a">${L3('4 Haftalık Paket','4-Week Package','4-недельный пакет')}</span><span class="kt-l b">${L3('Tek Ders','Single Lesson','Разовое занятие')}</span>
        <span class="kt-knob"><span class="kt-ktxt">${k.tip==='paket'?L3('4 Haftalık Paket','4-Week Package','4-недельный пакет'):L3('Tek Ders','Single Lesson','Разовое занятие')}</span></span>
      </div>
      <div class="kt-not">${turKilit?L3('Paketinde ders hakkı var. Tür, dersler bitince değiştirilebilir.','The package still has lessons. The type can be changed once they are used.','В пакете ещё есть занятия. Тип можно изменить, когда они закончатся.'):L3('Kaydırın ya da dokunun; değişiklik onayınızla yapılır.','Swipe or tap; the change is made after you confirm.','Проведите или нажмите; изменение — после подтверждения.')}</div>
    </div>
    ${sinifCikarDugme(k.ogrenciId,siId,'silKayit()')}
`;
  const og2=S.ogrenciler.find(o=>o.id===k.ogrenciId);
  const pasifeBtn=document.getElementById('btn-pasife-al');
  if(pasifeBtn&&og2){const aktif=(og2.durum||'aktif')==='aktif';pasifeBtn.textContent=aktif?L3('Pasife Al','Make Inactive','В неактивные'):L3('Aktife Al','Make Active','В активные');pasifeBtn.className='btn '+(aktif?'btn-amber':'btn-green')+' btn-sm tek-satir-sigdir';}
  openModal('m-kayit-islem');
}

function kayitOdemeAc(ogId,siId){closeModal('m-kayit-islem');openOdemeModal(ogId,siId);}
// Kayıt geçmişi günlüğü — dondurma/çözme/çıkış olaylarını tarihiyle birlikte kaydeder.
// Mevcut "kayitlar" yapısına dokunmaz, ayrı ve ek bir alan olarak tutulur.
// Öğrenci geçmişi günlüğü — dondurma/çözme/çıkış/giriş/pasif/aktif gibi tüm olayları tek merkezi koleksiyonda tutar
function ogrenciOlayKaydi(ogrenciId,sinifId,sinifAdi,olay,eskiDeger,yeniDeger,ek){
  return {ogrenciId,sinifId:sinifId||null,sinifAdi:sinifAdi||null,olay,eskiDeger:eskiDeger??null,yeniDeger:yeniDeger??null,tarih:bugunTarih(),olusturma:Date.now(),kullanici:(typeof AUTH!=='undefined'&&AUTH&&AUTH.email)||null,...(ek||{})};
}
// Öğrenci durumu + geçmiş olayları (+ iade) tek seferde; yazılamazsa ekrandaki veri de değişmez
async function durumTekKayit(id,alan,olaylar,odemeler){
  const ops=[{col:'ogrenciler',id,update:alan},...(odemeler||[]).map(x=>({col:'odemeler',id:x.id,update:{iade:x.iade}})),...olaylar.map(o=>({col:'ogrenciGecmisi',add:o}))];
  let ids;try{ids=await db.atomik(ops);}catch(e){throw new Error(L3('Kaydedilemedi, hiçbir şey değişmedi. İnternetinizi kontrol edip tekrar deneyin.','Could not be saved, nothing was changed. Check your connection and try again.','Не удалось сохранить, ничего не изменено. Проверьте интернет и попробуйте снова.')+' ('+(e.message||e)+')');}
  const bas=ops.length-olaylar.length;
  olaylar.forEach((o,i)=>{if(!S.ogrenciGecmisi.some(g=>g.id===ids[bas+i]))S.ogrenciGecmisi.push({...o,id:ids[bas+i]});});
  (odemeler||[]).forEach(x=>{const i=S.odemeler.findIndex(z=>z.id===x.id);if(i>=0)S.odemeler[i]={...S.odemeler[i],iade:x.iade};});
  const o=S.ogrenciler.find(z=>z.id===id);if(o)Object.assign(o,alan);
}
async function ogrenciOlayEkle(ogrenciId,sinifId,sinifAdi,olay,eskiDeger,yeniDeger,ek){
  try{
    const yeniKayit=ogrenciOlayKaydi(ogrenciId,sinifId,sinifAdi,olay,eskiDeger,yeniDeger,ek);
    const result=await db.collection('ogrenciGecmisi').add(yeniKayit);
    S.ogrenciGecmisi.push({...yeniKayit,id:result.id});return true;
  }catch(e){/* günlük tutulamazsa ana işlemi engellemez */return false;}
}
// Geriye dönük uyumluluk: eski çağrı adı, yeni fonksiyona yönlendirir
async function kayitGecmisineEkle(sinifId,ogrenciId,olay){
  const si=S.siniflar.find(s=>s.id===sinifId);
  await ogrenciOlayEkle(ogrenciId,sinifId,si?si.ad:null,olay);
}
// Dondurma çözülünce (dondurulmuş haftalar artık gerçek ders tarihlerini
// ileri ittiği için) bu öğrencinin o sınıftaki ödemelerinin "Kapsanan Aylar"
// etiketini (od.aylar) GÜNCEL (dondurma sonrası kaymış) ders tarihlerine göre
// yeniden hesaplar. Aksi halde ödeme kaydı hâlâ dondurmadan ÖNCEKİ takvim
// dönemlerini ("5,6,7. Dönem" gibi) gösterirdi — halbuki dersler artık o
// dönemlerde değil, çözülme tarihinden itibaren farklı bir takvim aralığında
// veriliyor. Not: bu sadece görünüm/etiket düzeltmesi — hakediş ve "kaç ders
// kaldı" zaten hesaplaKayit/hesaplaOdemeDersTarihleri üzerinden dondurmaya
// duyarlı hesaplanıyor, burada sadece ödeme kaydındaki etiket eşitleniyor.
async function paketOdemeleriniYenidenEtiketle(ogId,siId){
  const si=S.siniflar.find(s=>s.id===siId);
  const k=(si?.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  if(!si||!k||k.tip!=='paket')return;
  const dagilim=hesaplaOdemeDersTarihleri(ogId,siId,false);
  for(const{od,tarihler,pasifKes} of dagilim){
    if(!tarihler.length||od.iade||pasifKes)continue;
    const yeniAylar=donemAnahtarlariniHesapla(si,tarihler);
    const eskiAylarStr=(od.aylar||[]).slice().sort().join(',');
    const yeniAylarStr=yeniAylar.slice().sort().join(',');
    if(eskiAylarStr===yeniAylarStr&&od.dersSayisiOzel===tarihler.length)continue; // değişiklik yok, gereksiz yazma
    try{
      await db.collection('odemeler').doc(od.id).update({aylar:yeniAylar,dersSayisiOzel:tarihler.length});
      const idx=S.odemeler.findIndex(o=>o.id===od.id);
      if(idx>=0)S.odemeler[idx]={...S.odemeler[idx],aylar:yeniAylar,dersSayisiOzel:tarihler.length};
    }catch(e){/* etiket güncellenemezse ana işlemi engellemez */}
  }
}
let _DONMA_COZ_ONAY=false;
function donmaCozMetni(ogId,siId){ // süreli dondurmada çözme onayına eklenir
  const g=donmaAktif(ogId,siId);if(!g)return '';
  const si=S.siniflar.find(s=>s.id===siId),n=donmaDersSay(si,g.tarih,dersSiniri(si)),u=donmaKullanim(ogId,siId,g.tarih),top=u.ders-donmaDersSay(si,g.tarih,donmaBitisi(g))+n;
  const kal=n&&!u.ogr?0:Math.max(0,u.hak-top);
  return '\n'+L3('Donan ders: '+n+'. Çözünce kalan dondurma hakkı: '+kal+' ders.','Frozen lessons: '+n+'. Freeze allowance left after unfreezing: '+kal+'.','Заморожено уроков: '+n+'. Останется права на заморозку: '+kal+' ур.');
}
// Kayıt + geçmiş olayı tek seferde yazılır (99zg'deki atomik yazım); yazılamazsa ekrandaki veri de değişmez
async function donmaKaydet(siId,kayitId,degis,olay,ogAlan){
  const taze=await db.collection('siniflar').doc(siId).get(),ham=taze&&taze.exists&&taze.data().kayitlar,si=S.siniflar.find(s=>s.id===siId);
  const eski=ham||si.kayitlar,k=eski.find(x=>x.id===kayitId);if(!k)throw new Error(L3('Öğrenci bu sınıfta kayıtlı değil.','The student is not in this class.','Ученика нет в этой группе.'));
  const kayitlar=eski.map(x=>x.id!==kayitId?x:degis({...x}));
  const ops=[{col:'siniflar',id:siId,update:{kayitlar}}];if(ogAlan)ops.push({col:'ogrenciler',id:k.ogrenciId,update:ogAlan});
  const {_id,...veri}=olay;ops.push({col:'ogrenciGecmisi',add:veri,id:_id});
  const ids=await db.atomik(ops);
  si.kayitlar=kayitlar;const rs=((typeof S_RAW!=='undefined'&&S_RAW.siniflar)||[]).find(x=>x.id===siId);if(rs)rs.kayitlar=kayitlar;
  if(ogAlan){const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(o)Object.assign(o,ogAlan);}
  const yid=ids[ids.length-1];if(!S.ogrenciGecmisi.some(g=>g.id===yid))S.ogrenciGecmisi.push({...veri,id:yid});
  return k;
}
async function donmaYaz(siId,kayitId,p){ // p:{bas,son,ders,acik,ogr,not,onceki}
  const si=S.siniflar.find(s=>s.id===siId),k=si.kayitlar.find(x=>x.id===kayitId),donuk=p.bas<=bugunTarih();
  await donmaKaydet(siId,kayitId,x=>{if(x.donduruldu||(x.donmaSon&&x.donmaSon>=bugunTarih()))throw new Error(L3('Bu öğrenci zaten dondurulmuş.','This student is already frozen.','Этот ученик уже заморожен.'));return{...x,donduruldu:donuk,donmaBas:p.bas,donmaSon:p.son};},
    ogrenciOlayKaydi(k.ogrenciId,siId,si.ad,'dondur',null,null,{tarih:p.bas,donma:{son:p.son,ders:p.ders,acik:!!p.acik,ogr:!!p.ogr},...(p.not?{ozet:p.not}:{})}),p.ogr==null?null:{okulOgrencisi:!!p.ogr});
}
// Süresi başlayan/dolan dondurmalar: ekran hemen doğru görünür, veritabanına da işlenir (çözüldü bildirimi buradan doğar)
const _DONMA_ISTE=new Set(),_DONMA_HATA={};
function agHatasiMi(e){return /failed to fetch|networkerror|load failed|network request failed/i.test(String((e&&e.message)||e));}
function donmaEsitle(){
  const bugun=bugunTarih(),is=[];
  S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;(si.kayitlar||[]).forEach(k=>{
    const g=donmaAktif(k.ogrenciId,si.id);if(!g)return;
    let uzat=null;
    if(g.donma.acik&&g.donma.ders){const s=donmaSonu(si,g.tarih,g.donma.ders);if(s!==g.donma.son){g.donma={...g.donma,son:s};uzat=s;}} // sonradan girilen/silinen tatil: bitiş seçilmemişse hak ders sayısıyla sürer
    const doldu=bugun>g.donma.son,donuk=!doldu&&bugun>=g.tarih;
    if(!!k.donduruldu!==donuk||uzat||doldu){k.donduruldu=donuk;is.push({si,k,g,donuk,doldu,uzat});}
  });});
  if(!is.length||SAAT_ESIT===false||!onayKendiEposta()||!yazabilir('ogrenci')||!S_IMZA.siniflar||!S_IMZA.ogrenciGecmisi||!S_IMZA.tatiller)return;
  is.forEach(x=>{const an=x.g.id+(x.doldu?'c':x.donuk?'d':'p')+(x.uzat||'');if(!x.g.id||_DONMA_ISTE.has(an))return;[..._DONMA_ISTE].forEach(y=>{if(y.startsWith(x.g.id))_DONMA_ISTE.delete(y);});_DONMA_ISTE.add(an);donmaIsle(x).then(()=>{delete _DONMA_HATA[an];}).catch(e=>{const n=_DONMA_HATA[an]=(_DONMA_HATA[an]||0)+1;if(n===5||(n===1&&!agHatasiMi(e)))console.error('Dondurma işlenemedi',e);setTimeout(()=>{_DONMA_ISTE.delete(an);donmaEsitle();},60000);});});
}
async function donmaIsle(x){
  if(x.uzat)await db.collection('ogrenciGecmisi').doc(x.g.id).update({donma:x.g.donma});
  if(!x.doldu){
    const t=await db.collection('siniflar').doc(x.si.id).get();if(!t.exists)return;
    await db.collection('siniflar').doc(x.si.id).update({kayitlar:(t.data().kayitlar||[]).map(k=>k.id===x.k.id?{...k,donduruldu:x.donuk,donmaBas:x.g.tarih,donmaSon:x.g.donma.son}:k)});
    const er=donmaErkenCoz(x.g);if(er){await db.collection('ogrenciGecmisi').doc(er.id).delete();S.ogrenciGecmisi=S.ogrenciGecmisi.filter(y=>y.id!==er.id);await paketOdemeleriniYenidenEtiketle(x.k.ogrenciId,x.si.id);_poll('siniflar');_poll('ogrenciGecmisi');renderAllSonra();}
    return;
  }
  const ol=ogrenciOlayKaydi(x.k.ogrenciId,x.si.id,x.si.ad,'coz',null,null,{tarih:donmaGun(x.g.donma.son,1),otomatik:true,kullanici:null});
  await donmaKaydet(x.si.id,x.k.id,k=>{const{donmaBas,donmaSon,...kal}=k;return{...kal,donduruldu:false};},{...ol,_id:'coz_'+x.g.id}); // sabit numara: iki yönetici aynı anda açsa da tek kayıt
  await paketOdemeleriniYenidenEtiketle(x.k.ogrenciId,x.si.id);
  _poll('siniflar');_poll('ogrenciGecmisi');_poll('odemeler');renderAllSonra();try{notifBadgeGuncelle();}catch(e){}
}
async function toggleDondur(){
  const si=S.siniflar.find(s=>s.id===CUR_SINIF);
  const k=si.kayitlar.find(x=>x.id===CUR_KAYIT);
  if(!k.donduruldu){dondurmaAc(CUR_SINIF,CUR_KAYIT);return;}
  const onayli=_DONMA_COZ_ONAY;_DONMA_COZ_ONAY=false;
  if(!onayli&&donmaAktif(k.ogrenciId,CUR_SINIF)){const sId=CUR_SINIF,kId=CUR_KAYIT;
    confirm_(L3('Dondurma çözülsün mü?','Unfreeze?','Разморозить?'),si.ad+donmaCozMetni(k.ogrenciId,CUR_SINIF),()=>{CUR_SINIF=sId;CUR_KAYIT=kId;_DONMA_COZ_ONAY=true;return toggleDondur();});return;}
  setSyncing(true);
  try{
    await donmaKaydet(CUR_SINIF,CUR_KAYIT,x=>{const{donmaBas,donmaSon,...kal}=x;return{...kal,donduruldu:false};},ogrenciOlayKaydi(k.ogrenciId,CUR_SINIF,si.ad,'coz',null,null,dersSiniri(si)>bugunTarih()?{dersYapildi:true}:null));
    await paketOdemeleriniYenidenEtiketle(k.ogrenciId,CUR_SINIF); // çözüldü — etiketleri güncel tarihlere göre yenile
    _poll('siniflar');_poll('odemeler');
  }catch(e){
    showToast(L3('İşlem tamamlanamadı: ','Could not complete: ','Не удалось: ')+e.message,'error');
  }
  setSyncing(false);
  openKayitIslem(CUR_SINIF,CUR_KAYIT);
}
// ── Dondurma penceresi ──
let DNM=null;
function donmaTarihUzun(d){return new Date(d+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long',weekday:'long'});}
function donmaDersYaz(n){return LANG==='en'?n+' Lesson'+(n===1?'':'s'):LANG==='ru'?n+' ур.':n+' Ders';}
function donmaKisa(ogId,siId){ // hap metni: donuksa/planlıysa tarihleri
  const g=donmaAktif(ogId,siId);if(!g)return '';
  return (g.tarih>bugunTarih()?L3('Planlı Dondurma','Planned Freeze','План заморозки'):L3('Dondurma','Freeze','Заморозка'))+': '+formatDateUzun(g.tarih)+' – '+formatDateUzun(donmaGun(g.donma.son,1));
}
function donmaHakMetni(ogId,siId){
  const u=donmaKullanim(ogId,siId);
  return L3('Dondurma Hakkı','Freeze Allowance','Право на заморозку')+': '+(u.kalan>0?donmaDersYaz(u.kalan)+(u.ders?' / '+u.hak:''):L3('Kullanıldı','Used','Использовано'));
}
// Dondurma hakkı bitmişse (planlı dondurma iptal edilebilir kalır) düğme kapanır
function donmaHakBittiMi(ogId,siId){return donmaKullanim(ogId,siId).kalan<1&&!donmaPlan(ogId,siId);}
function donmaHakBittiMetni(ogId,siId){return L3('Dondurma hakkı bitti. Yeni hak: ','No freeze allowance left. Renews on: ','Права на заморозку больше нет. Обновится: ')+formatDateTamYil(donmaKullanim(ogId,siId).donem.bit);}
function dondurmaAc(siId,kayitId){
  const si=S.siniflar.find(s=>s.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.id===kayitId);if(!k)return;
  if(!yazabilir('ogrenci')){showToast(YAZMA_RED_MESAJ,'error');return;}
  const og=S.ogrenciler.find(o=>o.id===k.ogrenciId)||{},plan=donmaPlan(k.ogrenciId,siId);
  if(plan){
    confirm_(L3('Planlı dondurma iptal edilsin mi?','Cancel the planned freeze?','Отменить план заморозки?'),(og.ad||'')+' '+(og.soyad||'')+' · '+si.ad+'\n'+donmaKisa(k.ogrenciId,siId),async()=>{
      setSyncing(true);
      try{await donmaKaydet(siId,kayitId,x=>{const{donmaBas,donmaSon,...kal}=x;return{...kal,donduruldu:false};},ogrenciOlayKaydi(k.ogrenciId,siId,si.ad,'coz',null,null,{tarih:plan.tarih,iptal:true}));showToast(L3('Planlı dondurma iptal edildi ✓','Planned freeze cancelled ✓','План заморозки отменён ✓'),'success');}
      catch(e){showToast(L3('İşlem tamamlanamadı: ','Could not complete: ','Не удалось: ')+e.message,'error');}
      setSyncing(false);donmaSonrasi();
    });return;
  }
  DNM={siId,kayitId,ogId:k.ogrenciId};
  document.getElementById('dnm-baslik').textContent=((og.ad||'')+' '+(og.soyad||'')).trim();
  document.getElementById('dnm-alt').textContent=si.ad+' · '+ogDetayHak(k.ogrenciId,siId);
  donmaTurSec(null);if(og.okulOgrencisi)donmaTurSec('ogr'); // Öğrenci olarak dondurulmuş kişi hep Öğrenci'dir; diğerlerinde seçim zorunlu
  document.getElementById('dnm-tur-et').textContent=L3('Üye Türü (Zorunlu)','Member Type (Required)','Тип участника (обязат.)');
  [['std',L3('Standart Üye','Standard Member','Обычный участник'),L3('4 ders, tek seferde','4 lessons, one time','4 урока, один раз')],['ogr',L3('Öğrenci','Student','Учащийся'),L3('8 ders, bölünebilir','8 lessons, can be split','8 уроков, частями')]].forEach(x=>{const e=document.getElementById('dnm-tur-'+x[0]);e.querySelector('b').textContent=x[1];e.querySelector('small').textContent=x[2];});
  document.getElementById('dnm-bas-et').textContent=L3('Başlangıç','Start','Начало');
  document.getElementById('dnm-son-et').textContent=L3('Bitiş (opsiyonel)','End (optional)','Конец (необяз.)');
  document.getElementById('dnm-not-et').textContent=L3('Açıklama (opsiyonel)','Note (optional)','Комментарий (необяз.)');
  document.getElementById('dnm-not').value='';
  const b=document.getElementById('dnm-bas'),s=document.getElementById('dnm-son');b.min=dersSiniri(si);b.value=dersSiniri(si);s.value='';
  donmaCiz();openModal('m-dondur');
}
function donmaPlanla(si,k,bas,son,ogr){ // seçimin sonucu; hata varsa yalnız {hata,...}
  const bugun=bugunTarih(),sinir=dersSiniri(si),u=donmaKullanim(k.ogrenciId,si.id,bas||sinir,ogr),r={u};
  if(ogr==null)return{...r,secimYok:true,hata:L3('Önce üye türünü seçin: Standart Üye ya da Öğrenci.','First pick the member type: Standard Member or Student.','Сначала выберите тип: обычный участник или учащийся.')};
  if(!bas)return{...r,hata:L3('Başlangıç tarihi seçin.','Pick a start date.','Выберите дату начала.')};
  if(bas<bugun)return{...r,hata:L3('Başlangıç geçmiş bir tarih olamaz.','The start can’t be in the past.','Начало не может быть в прошлом.')};
  if(bas<sinir)return{...r,hata:L3('Bugünkü dersin saati geçti, yapılmış sayılır. Dondurma en erken yarın başlar.','Today’s lesson time has passed, it counts as done. The freeze can start tomorrow at the earliest.','Время сегодняшнего урока прошло, он засчитан. Заморозка возможна только с завтрашнего дня.')};
  if(u.kalan<1)return{...r,hata:L3('Bu dönem için dondurma hakkı kalmadı. Yeni hak: ','No freeze allowance left. Renews on: ','Права на заморозку больше нет. Обновится: ')+formatDateTamYil(u.donem.bit)};
  if(k.tip==='paket'){const h=hesaplaKayit(k.ogrenciId,si.id);if(!h||donmaDersSay(si,sinir,bas)>=(h.hak||0))return{...r,hata:L3('Bu tarihte dersi kalmıyor, dondurulamaz.','No lessons will be left by that date.','К этой дате уроков не останется.')};}
  // Bitiş = yeniden açıldığı gün; o günkü derse girer. En geç: hak dolunca dönülen ders günü; en erken: 2. donan dersin ertesi günü
  r.enGec=donmaGun(donmaSonu(si,bas,u.kalan),1);r.enErken=donmaGun(donmaSonu(si,bas,donmaEnAz(u.kalan)-1),2);
  if(son){
    if(son<r.enErken)return{...r,hata:L3('En az 2 ders dondurulur. En erken bitiş: ','At least 2 lessons. Earliest end: ','Минимум 2 урока. Самый ранний конец: ')+formatDateUzun(r.enErken)};
    if(son>r.enGec)return{...r,hata:L3('En fazla '+u.kalan+' ders dondurulur. En geç bitiş: ','At most '+u.kalan+' lessons. Latest end: ','Максимум уроков: '+u.kalan+'. Самый поздний конец: ')+formatDateUzun(r.enGec)};
  }
  r.son=donmaGun(son||r.enGec,-1);r.acik=!son;r.ders=donmaDersSay(si,bas,donmaGun(r.son,1));
  r.donus=donmaDersYuru(si,donmaGun(r.son,1),()=>true);
  if(k.tip==='paket'){ // yeni bitiş: olay bellekte denenir, hemen geri alınır
    const h0=hesaplaKayit(k.ogrenciId,si.id),g={id:'_dene',ogrenciId:k.ogrenciId,sinifId:si.id,olay:'dondur',tarih:bas,olusturma:Date.now()+1e6,donma:{son:r.son}};
    S.ogrenciGecmisi.push(g);let h1;try{h1=hesaplaKayit(k.ogrenciId,si.id);}finally{S.ogrenciGecmisi.pop();}
    r.once=h0&&h0.bitisTarih;r.sonra=h1&&h1.bitisTarih;
  }
  return r;
}
function donmaTurSec(t){ // 'std' | 'ogr' | null
  const kilit=!!(DNM&&(S.ogrenciler.find(o=>o.id===DNM.ogId)||{}).okulOgrencisi);
  if(kilit&&t==='std'){showToast(L3('Öğrenci olarak kayıtlı. Öğrenci Düzenle’den değişir.','Registered as Student. Change it in Edit Student.','Записан как учащийся. Меняется в карточке.'),'error');return;}
  ['std','ogr'].forEach(x=>{const e=document.getElementById('dnm-tur-'+x);e.classList.toggle('sec',x===t);e.setAttribute('aria-checked',x===t?'true':'false');e.classList.toggle('kapali',kilit&&x==='std');});
  if(DNM)DNM.tur=t;
}
function donmaOku(){const v=id=>document.getElementById(id).value;return{bas:v('dnm-bas'),son:v('dnm-son'),ogr:DNM&&DNM.tur?DNM.tur==='ogr':null,not:v('dnm-not').trim()};}
// Bitiş takviminde yalnızca ders günleri açık: en az sayıdan kalan hakka kadar, her biri yeniden derse girdiği gün
function donmaBitisGunleri(si,bas,kalan){const l=[];for(let n=donmaEnAz(kalan);n<=kalan;n++)l.push(donmaGun(donmaSonu(si,bas,n),1));return l;}
function donmaBitisListesi(si,k){
  const s=document.getElementById('dnm-son'),o=donmaOku(),r=donmaPlanla(si,k,o.bas,'',o.ogr),l=r.hata?[]:donmaBitisGunleri(si,o.bas,r.u.kalan),h=l.join(',');
  if(s.getAttribute('data-gunler')!==h)s.setAttribute('data-gunler',h);
  if(s.value&&!l.includes(s.value))s.value='';
  if(s.disabled!==!l.length)s.disabled=!l.length;
}
function donmaCiz(){
  if(!DNM)return;const si=S.siniflar.find(s=>s.id===DNM.siId),k=si&&si.kayitlar.find(x=>x.id===DNM.kayitId);if(!k)return;
  donmaBitisListesi(si,k);const o=donmaOku(),r=donmaPlanla(si,k,o.bas,o.son,o.ogr);
  const sat=(a,b)=>'<div class="dnm-sat"><span>'+a+'</span><b>'+b+'</b></div>';
  document.getElementById('dnm-ozet').className='dnm-ozet'+(r.hata?' hatali':'');
  document.getElementById('dnm-ozet').innerHTML=(r.secimYok?'':sat(L3('Kalan dondurma hakkı','Freeze allowance left','Осталось права на заморозку'),r.u.kalan>0?donmaDersYaz(r.u.kalan):L3('Yok','None','Нет')))
    +(r.hata?'<div class="dnm-uyari">'+r.hata+'</div>'
      :sat(L3('Dondurulacak','To freeze','Заморозится'),donmaDersYaz(r.ders))+sat(L3('Dönüş dersi','First lesson back','Первый урок после'),donmaTarihUzun(r.donus))
      +(r.sonra?sat(L3('Paket bitişi','Package ends','Конец пакета'),(r.once!==r.sonra?formatDateUzun(r.once)+' → ':'')+formatDateUzun(r.sonra)):'')
      +'<div class="dnm-not">'+(dersSiniri(si)>bugunTarih()?L3('Bugünkü dersin saati geçti, yapılmış sayılır. ','Today’s lesson time has passed, it counts as done. ','Время сегодняшнего урока прошло, он засчитан. '):'')+(r.acik?L3('Bitiş seçmediniz: hakkı dolunca kendiliğinden çözülür.','No end picked: it unfreezes by itself when the allowance is used.','Конец не выбран: разморозится сама, когда право закончится.'):L3('Bitiş günü kendiliğinden çözülür, o gün ders varsa girer.','It unfreezes by itself on the end date, that day’s lesson counts.','Разморозится сама в день окончания, урок в этот день засчитывается.'))
      +(!r.u.ogr&&r.ders<r.u.kalan?' '+L3('Standart hak tek seferdir: kalan '+(r.u.kalan-r.ders)+' ders sonra kullanılamaz.','The standard allowance is one-time: the other '+(r.u.kalan-r.ders)+' can’t be used later.','Стандартное право разовое: оставшиеся уроки ('+(r.u.kalan-r.ders)+') потом использовать нельзя.'):'')+'</div>');
  const b=document.getElementById('dnm-kaydet');b.disabled=!!r.hata;b.textContent=r.hata?L3('Dondur','Freeze','Заморозить'):L3(r.ders+' Ders Dondur','Freeze '+donmaDersYaz(r.ders),'Заморозить: '+donmaDersYaz(r.ders));
}
async function dondurKaydet(){
  if(!DNM||DNM.mesgul)return;const c=DNM,si=S.siniflar.find(s=>s.id===c.siId),k=si&&si.kayitlar.find(x=>x.id===c.kayitId);if(!k)return;
  const o=donmaOku(),r=donmaPlanla(si,k,o.bas,o.son,o.ogr);if(r.hata){donmaCiz();return;}
  c.mesgul=true;setSyncing(true);
  try{
    await donmaYaz(c.siId,c.kayitId,{bas:o.bas,son:r.son,ders:r.ders,acik:r.acik,ogr:o.ogr,not:o.not});
    closeModal('m-dondur');_poll('siniflar');_poll('ogrenciGecmisi');
    showToast(o.bas>bugunTarih()?L3('Dondurma planlandı ✓','Freeze planned ✓','Заморозка запланирована ✓'):L3('Dondurma uygulandı ✓','Freeze applied ✓','Заморозка применена ✓'),'success');
    donmaSonrasi();
  }catch(e){showToast(L3('Kaydedilemedi: ','Not saved: ','Не сохранено: ')+(e.message||e),'error');}
  setSyncing(false);c.mesgul=false;
}
function donmaSonrasi(){try{renderAll();}catch(e){}try{kayitIslemAcikysaYenile();}catch(e){}try{const m=document.getElementById('m-og-detay');if(m&&m.classList.contains('open'))renderOgDetay();}catch(e){}}
// Öğrenci Düzenle → Üye Türü (yanlış seçim buradan düzeltilir; süren dondurma ve geçmiş dondurmalar değişmez)
let OG_UYE=null; // null: dokunulmadı
const uyeTuruAd=v=>v===true?L3('Öğrenci','Student','Учащийся'):v===false?L3('Standart Üye','Standard Member','Обычный участник'):'—';
function ogUyeCiz(og){ // og: düzenlenen kişi; yeni öğrencide alan gizli
  OG_UYE=null;const a=document.getElementById('og-uye-alan');if(!a)return;a.style.display=og&&!og.asistan?'':'none';
  document.getElementById('og-uye-et').textContent=L3('Üye Türü','Member Type','Тип участника');
  document.getElementById('og-uye-std').textContent=uyeTuruAd(false);document.getElementById('og-uye-ogr').textContent=uyeTuruAd(true);
  ogUyeIsaret(og?og.okulOgrencisi:null);
}
function ogUyeIsaret(v){[['std',false],['ogr',true]].forEach(x=>{const e=document.getElementById('og-uye-'+x[0]);e.classList.toggle('active',v===x[1]);e.setAttribute('aria-checked',v===x[1]?'true':'false');});}
function ogUyeSec(v){OG_UYE=v;ogUyeIsaret(v);}
const donmaCozAd=g=>g.otomatik?L3('Dondurması Otomatik Çözüldü','Unfrozen Automatically','Разморожен автоматически'):L3('Dondurması Manuel Çözüldü','Unfrozen Manually','Разморожен вручную'); // zil
function donmaOlayAlt(g){ // öğrenci geçmişi satırı
  if(g.olay==='uye_turu_degisti'&&g.uyeTuru)return uyeTuruAd(g.uyeTuru.eski)+' → '+uyeTuruAd(g.uyeTuru.yeni);
  if(g.olay==='dondur'&&g.donma)return formatDateTamYil(g.tarih)+' – '+formatDateTamYil(donmaGun(g.donma.son,1))+' · '+donmaDersYaz(g.donma.ders)+(g.donma.ogr?' · '+L3('Öğrenci','Student Status','Учащийся'):'');
  if(g.olay==='coz'&&g.otomatik)return L3('Süresi doldu, kendiliğinden çözüldü','Time was up, unfrozen automatically','Срок истёк, разморожено автоматически');
  if(g.olay==='coz'&&g.iptal)return L3('Planlı dondurma iptal edildi','Planned freeze cancelled','План заморозки отменён');
  return '';
}
function anaKayitDondur(siId,kayitId){
  const si=S.siniflar.find(x=>x.id===siId);const k=si&&si.kayitlar.find(x=>x.id===kayitId);if(!k)return;
  const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
  if(!k.donduruldu){dondurmaAc(siId,kayitId);return;}
  confirm_('Devam Ettir',(og?og.ad+' '+(og.soyad||''):'')+' · '+si.ad+'\n'+L3('Kayıt yeniden başlatılacak.','The registration will be resumed.','Участие будет возобновлено.')+donmaCozMetni(k.ogrenciId,siId),async()=>{
    CUR_SINIF=siId;CUR_KAYIT=kayitId;_DONMA_COZ_ONAY=true;
    await toggleDondur();
    closeModal('m-kayit-islem');
  });
}
// Kayıt türünü (4 haftalık paket ↔ tek ders) değiştirir. Tek ders kayıtları ana sayfada "bekleyen ödeme" sayılmaz. Ödeme/hak verisine dokunmaz.
function kayitTurKilitli(ogId,siId){ // paketinde ders hakkı varken tür değişmez; 0/eksi ve tek ders serbest
  const si=S.siniflar.find(s=>s.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  if(!k||k.tip!=='paket')return false;
  const h=hesaplaKayit(ogId,siId);return !!h&&(h.hak||0)>=1;
}
function kayitTurKilitUyari(){showToast(L3('Paketinde dersi var: kayıt türü değiştirilemez.','Package has lessons left: type can’t be changed.','В пакете есть занятия: тип изменить нельзя.'),'error');}
function kayitTipDegistir(){
  const si=S.siniflar.find(s=>s.id===CUR_SINIF);const k=si&&(si.kayitlar||[]).find(x=>x.id===CUR_KAYIT);if(!k)return;
  if(kayitTurKilitli(k.ogrenciId,CUR_SINIF)){kayitTurKilitUyari();return;}
  const yeni=k.tip==='paket'?'tekders':'paket';
  const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
  confirm_('Kayıt türü değişsin mi?',`${og?og.ad+' '+(og.soyad||''):''} · ${si.ad}\n${k.tip==='paket'?L3('4 Haftalık Paket','4-Week Package','4-недельный пакет'):L3('Tek Ders','Single Lesson','Разовое занятие')} → ${yeni==='paket'?L3('4 Haftalık Paket','4-Week Package','4-недельный пакет'):L3('Tek Ders','Single Lesson','Разовое занятие')}\n\n${L3('Ödemelere dokunulmaz.','Payments are not affected.','Платежи не затрагиваются.')}`,async()=>{window.__ktOk=1;
    setSyncing(true);
    try{
      const kayitlar=si.kayitlar.map(x=>x.id!==CUR_KAYIT?x:{...x,tip:yeni,paketeGecis:(yeni==='paket'?dersSiniri(si):null)});
      await db.collection('siniflar').doc(CUR_SINIF).update({kayitlar});
      si.kayitlar=kayitlar;
      ogrenciOlayEkle(k.ogrenciId,CUR_SINIF,si.ad,'hak_degisti',null,null,{ozet:'Kayıt türü: '+(yeni==='paket'?'Tek Ders → Paket':'Paket → Tek Ders')});
      _poll('siniflar');try{renderAll();}catch(_){}
      showToast('Kayıt türü güncellendi ✓','success');
    }catch(e){showToast('Güncellenemedi: '+e.message,'error');}
    setSyncing(false);
    openKayitIslem(CUR_SINIF,CUR_KAYIT);
  });
}
// Kalan manuel dersleri aynı sayıda HEDİYE derse çevirir. Önce bellekte dener: hak ya da bitiş değişiyorsa hiçbir şey yazmaz.
function manuelHediyePlan(siId,ogId){
  const si=S.siniflar.find(x=>x.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);if(!k)return null;
  const once=hesaplaKayit(ogId,siId),n=once&&once.manuel>0?once.manuel:0;if(!n)return null;
  const kayitlar=si.kayitlar.map(x=>x!==k?x:{...x,manuelHak:(x.manuelHak||0)-n,manuelGecmis:[...(x.manuelGecmis||[]),{tur:'hediyeye_cevrildi',adet:-n,tarih:bugunTarih(),zaman:Date.now()}]});
  const eskiK=si.kayitlar,eskiO=S.odemeler;let od,sonra;
  try{
    si.kayitlar=kayitlar;
    od={ogrenciId:ogId,sinifId:siId,tutar:0,hediye:true,tarih:bugunTarih(),yontem:'nakit',odTip:'tekders',aylar:[],dersSayisiOzel:n,not:L3('Manuel dersten çevrildi','Converted from manual lessons','Из ручных уроков'),olusturma:Date.now(),tip:'grup',zincirDevam:true};
    manuelKuralEkle(od);S.odemeler=[...eskiO,{...od,id:'_dene'}];sonra=hesaplaKayit(ogId,siId);
  }finally{si.kayitlar=eskiK;S.odemeler=eskiO;}
  return{si,k,n,once,sonra,kayitlar,od,uygun:!!sonra&&sonra.hak===once.hak&&sonra.bitisTarih===once.bitisTarih&&!(sonra.manuel>0)};
}
function manuelHediyeyeCevir(siId,ogId){
  if(!yazabilir('sinif')){showToast(YAZMA_RED_MESAJ,'error');return;}
  const p=manuelHediyePlan(siId,ogId);if(!p)return;
  if(!p.uygun){showToast(L3('Çevrilmedi: ders hakkı değişirdi.','Not converted: lessons would change.','Не изменено: число уроков изменилось бы.'),'error');return;}
  const o=S.ogrenciler.find(x=>x.id===ogId);
  confirm_(L3('Hediyeye Çevrilsin mi?','Convert To Gift?','Сделать подарком?'),((o?o.ad+' '+(o.soyad||''):'').trim())+' · '+p.si.ad+'\n'+p.n+' '+L3('manuel ders → hediye ders. Toplam değişmez: ','manual → gift lessons. Total stays: ','ручных → подарочных. Всего без изменений: ')+p.once.hak+' '+t('ders')+' · '+bitisKisa(p.once.bitisTarih),async()=>{
    const q=manuelHediyePlan(siId,ogId);if(!q||!q.uygun)return;setSyncing(true);
    try{
      await db.collection('siniflar').doc(siId).update({kayitlar:q.kayitlar});
      let r;try{r=await db.collection('odemeler').add(q.od);}catch(e){await db.collection('siniflar').doc(siId).update({kayitlar:q.si.kayitlar});throw e;}
      q.si.kayitlar=q.kayitlar;S.odemeler.push({...q.od,id:r.id});
      await ogrenciOlayEkle(ogId,siId,q.si.ad,'hak_degisti',null,null,{ozet:q.n+' manuel ders hediye derse çevrildi',manuel:{tur:'cikar',adet:-q.n,once:q.k.manuelHak||0,sonra:(q.k.manuelHak||0)-q.n}});
      _poll('siniflar');_poll('odemeler');renderAll();showToast(L3('Hediyeye çevrildi ✓','Converted to gift ✓','Сделано подарком ✓'),'success');
    }catch(e){showToast(L3('Çevrilemedi: ','Not converted: ','Не удалось: ')+e.message,'error');}
    setSyncing(false);veriKontrolAc();
  });
}
// Bir öğrencinin bir sınıftaki TÜM paket ödemelerine paketTipi:true işler —
// kayıt sınıftan kaldırılmadan ÖNCE çağrılmalı. Böylece kayıt silindikten
// sonra bile hesaplaOdemeDersTarihleri/sinifGelirDonemProrated bu öğrencinin
// (o ana kadar) GERÇEKTEN KAZANILMIŞ hakedişini eğitmenin raporunda saymaya
// devam eder — "sınıftan çıkarınca eğitmenin hakedişi kaybolmasın" kuralı.
async function paketOdemeleriniIsaretle(ogId,siId){
  const dokunulacaklar=S.odemeler.filter(o=>o.ogrenciId===ogId&&o.sinifId===siId&&!o.paketTipi);
  for(const od of dokunulacaklar){
    try{
      await db.collection('odemeler').doc(od.id).update({paketTipi:true});
      const idx=S.odemeler.findIndex(o=>o.id===od.id);
      if(idx>=0)S.odemeler[idx]={...S.odemeler[idx],paketTipi:true};
    }catch(e){/* işaretleme başarısız olursa ana işlemi engellemez */}
  }
}
// ── VERİ YÖNETİMİ: ÖĞRENCİ / SINIF SİL (şifre onaylı) ───────────────────
// Silme butonları sadece hamburger menü > Veri Yönetimi içinde. Silmeden önce
// giriş şifresi istenir. Ödemesi olan öğrenci veya sınıf SİLİNEMEZ (gelir-gider
// ve hakediş raporları bozulmasın); bunlar pasife alınır.
let _VERI_SIL={tur:null,id:null};
function veriSilAc(tur){
  confirm_('🔒 Şifre gerekecek',(tur==='ogrenci'?'Öğrenci':'Sınıf')+' silme işlemi için giriş şifrenizi girmeniz istenecek. Devam etmek istiyor musunuz?',()=>veriSilAcGercek(tur));
}
function veriSilAcGercek(tur){
  if(typeof drawerKapat==='function')drawerKapat();
  _VERI_SIL={tur,id:null,sube:(typeof subeAktifMi==='function'&&subeAktifMi())?SUBE.aktif:'hepsi',sinif:'hepsi'};
  document.getElementById('veri-sil-baslik').textContent=tur==='ogrenci'?'👤 Öğrenci Sil':'🏫 Sınıf Sil';
  document.getElementById('veri-sil-ara').value='';{const c=document.getElementById('veri-sil-ara-clear');if(c)c.classList.remove('visible');}
  veriSilFiltreCiz();
  veriSilGeri();
  openModal('m-veri-sil');
}
function veriSilVazgec(){closeModal('m-veri-sil');drawerAc();}
function veriSilGeri(){
  _VERI_SIL.id=null;
  document.getElementById('veri-sil-liste-alani').style.display='block';
  document.getElementById('veri-sil-onay-alani').style.display='none';
  document.getElementById('veri-sil-sifre').value='';
  document.getElementById('veri-sil-hata').style.display='none';
  veriSilListele();
}
function veriSilListele(){
  const q=(document.getElementById('veri-sil-ara').value||'').toLocaleLowerCase('tr-TR').trim();
  const kutu=document.getElementById('veri-sil-liste');
  let satirlar=[];
  if(_VERI_SIL.tur==='ogrenci'){
    satirlar=S.ogrenciler.map(og=>{
      const siniflar=S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===og.id)).map(si=>si.ad);
      const odemeSayisi=S.odemeler.filter(o=>o.ogrenciId===og.id).length;
      return{id:og.id,ad:((og.ad||'')+' '+(og.soyad||'')).trim(),kilitli:odemeSayisi>0,alt:[(og.durum||'aktif')==='pasif'?'pasif':'aktif',siniflar.length?siniflar.join(', '):'sınıfsız',odemeSayisi?'🔒 '+odemeSayisi+' ödeme':'ödeme yok'].join(' · ')};
    });
  } else {
    satirlar=veriSilSiniflar().filter(si=>_VERI_SIL.sinif==='hepsi'||si.id===_VERI_SIL.sinif).map(si=>{
      const ogSayisi=(si.kayitlar||[]).length;
      const odemeSayisi=veriSilOdemeleri('sinif',si.id).length;
      return{id:si.id,ad:si.ad,kilitli:odemeSayisi>0,alt:[(si.gun||'')+' '+(si.saat||''),(si.durum||'aktif')==='pasif'?'kapalı':'açık',ogSayisi+' kayıt',odemeSayisi?'🔒 '+odemeSayisi+' ödeme':'ödeme yok'].join(' · ')};
    });
  }
  satirlar=satirlar.filter(x=>!q||(x.ad+' '+x.alt).toLocaleLowerCase('tr-TR').includes(q)).sort((a,b)=>(a.kilitli-b.kilitli)||a.ad.localeCompare(b.ad,'tr'));
  kutu.innerHTML=satirlar.length?satirlar.map(x=>`<div class="veri-sil-satir" onclick="veriSilSec('${x.id}')" style="padding:10px 12px;border-radius:var(--radius-sm);margin-bottom:6px;cursor:pointer;background:var(--surface2);${x.kilitli?'opacity:.6;':''}"><div style="font-size:14px;font-weight:600;">${x.ad}</div><div style="font-size:11.5px;color:var(--text3);margin-top:2px;">${x.alt}</div></div>`).join(''):'<div style="padding:16px;text-align:center;font-size:13px;color:var(--text3);">Sonuç yok</div>';
}
function veriSilSiniflar(){
  const hepsi=(typeof S_RAW!=='undefined'&&S_RAW.siniflar)?S_RAW.siniflar:S.siniflar;
  const sb=_VERI_SIL.sube;
  if(typeof subeAktifMi==='function'&&subeAktifMi()&&sb&&sb!=='hepsi')return hepsi.filter(si=>(si.subeId||subeVarsayilanId())===sb);
  return hepsi;
}
function veriSilFiltreCiz(){
  const kutu=document.getElementById('veri-sil-filtre');if(!kutu)return;
  if(_VERI_SIL.tur!=='sinif'){kutu.style.display='none';return;}
  kutu.style.display='flex';
  const sube=document.getElementById('veri-sil-sube'),sinif=document.getElementById('veri-sil-sinif');
  const cokSube=typeof subeAktifMi==='function'&&subeAktifMi();
  sube.style.display=cokSube?'':'none';
  if(cokSube){sube.innerHTML=SUBE.liste.map(b=>'<option value="'+b.id+'">'+String(b.ad).replace(/</g,'&lt;')+'</option>').join('');sube.value=_VERI_SIL.sube;}
  const l=veriSilSiniflar().slice().sort((a,b)=>(a.ad||'').localeCompare(b.ad||'','tr'));
  if(_VERI_SIL.sinif!=='hepsi'&&!l.some(x=>x.id===_VERI_SIL.sinif))_VERI_SIL.sinif='hepsi';
  sinif.innerHTML='<option value="hepsi">Tüm sınıflar</option>'+l.map(x=>'<option value="'+x.id+'">'+String(x.ad||'').replace(/</g,'&lt;')+'</option>').join('');
  sinif.value=_VERI_SIL.sinif;
}
function veriSilSubeSec(v){_VERI_SIL.sube=v;_VERI_SIL.sinif='hepsi';veriSilFiltreCiz();veriSilListele();}
function veriSilSinifSec(v){_VERI_SIL.sinif=v;veriSilListele();}
function veriSilOdemeleri(tur,id){
  const od=(typeof S_RAW!=='undefined'&&S_RAW.odemeler)?S_RAW.odemeler:S.odemeler;
  return od.filter(o=>tur==='ogrenci'?o.ogrenciId===id:o.sinifId===id);
}
function veriSilSec(id){
  _VERI_SIL.id=id;
  const fmt=n=>Math.round(n).toLocaleString('tr-TR');
  const tur=_VERI_SIL.tur;
  let ad='';
  if(tur==='ogrenci'){const og=S.ogrenciler.find(o=>o.id===id);if(!og)return;ad=((og.ad||'')+' '+(og.soyad||'')).trim();}
  else{const si=veriSilSiniflar().find(x=>x.id===id);if(!si)return;ad=si.ad;}
  const odemeler=veriSilOdemeleri(tur,id);
  const kilitli=odemeler.length>0;
  const toplam=odemeler.reduce((a,o)=>a+(o.tutar||0),0);
  let ozet;
  if(kilitli){
    // Ödemesi olan kayıt silinirse geçmiş gelir/gider ve hakediş raporları bozulur
    ozet=`<b>${ad}</b> silinemez: ${odemeler.length} ödeme kaydı var (toplam ${fmt(toplam)} ₺).<br><br><span style="color:var(--text2);">Gelir-gider raporları bozulmasın diye ödemesi olan ${tur==='ogrenci'?'öğrenciler':'sınıflar'} silinmez. ${tur==='ogrenci'?'Öğrenciyi bırakmak istiyorsan pasife alabilirsin; ödemeleri raporlarda kalır.':'Sınıfı kullanımdan kaldırmak istiyorsan kapatabilirsin; ödemeleri ve geçmişi raporlarda kalır.'}</span>`;
  } else if(tur==='ogrenci'){
    const kayitSayisi=S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===id)).length;
    ozet=`<b>${ad}</b> kalıcı olarak silinecek. ${kayitSayisi} sınıf kaydı da temizlenecek.`;
  } else {
    const si=veriSilSiniflar().find(x=>x.id===id);
    ozet=`<b>${ad}</b> ve ona bağlı ${(si.kayitlar||[]).length} öğrenci kaydı kalıcı olarak silinecek.`;
  }
  document.getElementById('veri-sil-ozet').innerHTML=ozet;
  document.getElementById('veri-sil-sifre-alani').style.display=kilitli?'none':'block';
  document.getElementById('veri-sil-btn').style.display=kilitli?'none':'block';
  document.getElementById('veri-sil-liste-alani').style.display='none';
  document.getElementById('veri-sil-onay-alani').style.display='block';
  document.getElementById('veri-sil-sifre').value='';
  document.getElementById('veri-sil-hata').style.display='none';
  if(!kilitli)setTimeout(()=>{const e=document.getElementById('veri-sil-sifre');if(e)e.focus();},50);
}
async function veriSilOnayla(){
  const {tur,id}=_VERI_SIL;
  if(!id)return;
  const hata=document.getElementById('veri-sil-hata');
  // Savunma: ödemesi olan kayıt hiçbir şekilde silinmez
  if(veriSilOdemeleri(tur,id).length){hata.textContent='Ödemesi olan kayıt silinemez.';hata.style.display='block';return;}
  const girilen=(document.getElementById('veri-sil-sifre').value||'').trim();
  if(!girilen){hata.textContent='Şifreyi gir.';hata.style.display='block';return;}
  const btn=document.getElementById('veri-sil-btn');
  if(btn.disabled)return;
  btn.disabled=true;
  // Giriş şifresi, Firebase hesabıyla yeniden doğrulanır
  let sifreDogru=false;
  {
    let em=AUTH.email;try{if(!em)em=localStorage.getItem('giris_email');}catch(e){}
    if(girisKilitSaniye('giris_kilit_admin')>0){hata.textContent=girisKilitMesaj(girisKilitSaniye('giris_kilit_admin'));hata.style.display='block';btn.disabled=false;return;}
    if(em){try{await authGiris(em,girilen);sifreDogru=true;girisHataSifirla('giris_kilit_admin');}catch(e){girisHataKaydet('giris_kilit_admin');}}
  }
  if(!sifreDogru){
    hata.textContent='Şifre hatalı.';hata.style.display='block';
    document.getElementById('veri-sil-sifre').value='';
    document.getElementById('veri-sil-sifre').focus();
    btn.disabled=false;
    return;
  }
  setSyncing(true);
  try{
    if(tur==='ogrenci'){const _og=S.ogrenciler.find(o=>o.id===id);await ogrenciSilCekirdek(id);await db.collection('onay_talepleri').add({tip:'genel',islem:'kayit_silindi',anahtar:'sil:'+id,hedefAd:'Öğrenci silindi: '+(_og?((_og.ad||'')+' '+(_og.soyad||'')).trim():id),satirlar:[],farklar:[],args:{},talepEden:onayKendiEposta(),talepZaman:Date.now(),durum:'onaylandi',karar:{kisi:onayKendiEposta(),zaman:Date.now()}}).catch(()=>{});}
    else{const _si=S.siniflar.find(x=>x.id===id);await sinifSilCekirdek(id);await db.collection('onay_talepleri').add({tip:'genel',islem:'kayit_silindi',anahtar:'sil:'+id,hedefAd:'Sınıf silindi: '+(_si?_si.ad:id),satirlar:[],farklar:[],args:{},talepEden:onayKendiEposta(),talepZaman:Date.now(),durum:'onaylandi',karar:{kisi:onayKendiEposta(),zaman:Date.now()}}).catch(()=>{});}
    closeModal('m-veri-sil');
    showToast((tur==='ogrenci'?'Öğrenci':'Sınıf')+' silindi','success');
  }catch(e){
    hata.textContent='Silinemedi: '+e.message;hata.style.display='block';
  }
  btn.disabled=false;
  setSyncing(false);
}
async function ogrenciSilCekirdek(id){
  // Sınıf kayıtlarından çıkar (ödemesi olan öğrenci buraya hiç gelmez)
  for(const si of S.siniflar){
    const yeniKayitlar=(si.kayitlar||[]).filter(k=>k.ogrenciId!==id);
    if(yeniKayitlar.length!==(si.kayitlar||[]).length){
      await db.collection('siniflar').doc(si.id).update({kayitlar:yeniKayitlar});
    }
  }
  await db.collection('ogrenciler').doc(id).delete();
  _poll('ogrenciler');_poll('siniflar');
  if(typeof renderAll==='function')renderAll();
}
async function sinifSilCekirdek(id){
  await db.collection('siniflar').doc(id).delete();
  _poll('siniflar');
  if(PAGE==='sinif-detay'&&CUR_SINIF===id)goBack();
  else if(typeof renderAll==='function')renderAll();
}

// ── SINIFA ÖZEL DERS İPTALİ ───────────────────────────────────────────
// Bir sınıfın belirli bir haftadaki dersi iptal olursa tarih sınıf kaydında
// (si.iptalTarihleri) tutulur. Tatil gibi davranır ama sadece o sınıf için:
// ders zinciri o tarihi atlar, böylece kalan ders, bitiş tarihi, iade ve
// eğitmen hakedişi otomatik doğru hesaplanır; elle +1 hak gerekmez.
let _IPTAL_CTX=null;
function dersIptalAc(siId){
  const si=S.siniflar.find(x=>x.id===siId);
  if(!si||si.durum==='pasif')return;
  if(sinifGunNo(si)<0){showToast('Sınıfın ders günü belirlenemedi','error');return;}
  _IPTAL_CTX={siId};
  dersIptalCiz();
  openModal('m-ders-iptal');
}
function dersIptalAdayTarihleri(si){
  // Son ders gününden 4 hafta geriden başlayıp 6 hafta ileriye kadar
  const gunNo=sinifGunNo(si);
  const d=new Date(bugunTarih()+'T00:00:00');
  while(d.getDay()!==gunNo)d.setDate(d.getDate()-1);
  d.setDate(d.getDate()-28);
  const liste=[];
  for(let i=0;i<11;i++){liste.push(otTarihStr(d));d.setDate(d.getDate()+7);}
  return liste;
}
function dersIptalCiz(){
  const c=_IPTAL_CTX;if(!c)return;
  const si=S.siniflar.find(x=>x.id===c.siId);if(!si)return;
  const bugun=bugunTarih();
  const iptalli=new Set(si.iptalTarihleri||[]);
  const tatilli=new Set((S.tatiller||[]).map(t=>t.tarih));
  document.getElementById('iptal-baslik').textContent='🚫 '+L3('Ders İptal Et','Cancel Lesson','Отменить урок');
  document.getElementById('iptal-sinif-ad').textContent=si.ad;
  document.getElementById('iptal-aciklama').textContent=L3('İptal edilen hafta tatil gibi atlanır: öğrencilerin ders zinciri, kalan ders, bitiş tarihi, iade ve eğitmen hakedişi otomatik buna göre hesaplanır.','The cancelled week is skipped like a holiday: students\' lesson chain, remaining lessons, end date, refund and instructor earnings are recalculated automatically.','Отменённая неделя пропускается как праздник: цепочка занятий, остаток, дата окончания, возврат и оплата преподавателя пересчитываются автоматически.');
  const kutu=document.getElementById('iptal-icerik');
  const chip=(ts)=>{
    const gecti=ts<bugun;
    if(iptalli.has(ts))return '';
    if(tatilli.has(ts))return `<div class="ip-hucre ip-tatil"><span class="ip-ad">${formatDate(ts)}</span><span class="ip-etiket">${L3('Tatil','Holiday','Праздник')}</span></div>`;
    return `<label class="ip-hucre${gecti?' ip-gecti':''}"><input type="checkbox" class="iptal-tarih" data-tarih="${ts}" onchange="dersIptalOnizle()"/><span class="ip-ad">${formatDate(ts)}</span>${gecti?'<span class="ip-etiket">'+L3('Geçti','Past','Прошло')+'</span>':''}</label>`;
  };
  const mevcut=[...iptalli].sort().map(ts=>`<div class="ip-satir ip-var"><span>🚫</span><span class="ip-ad">${formatDate(ts)}</span>${iptalKilitliMi(si,ts)?'<span class="ip-etiket">'+L3('Geçti','Past','Прошло')+'</span>':`<button class="btn btn-ghost btn-sm" onclick="dersIptalKaldir('${si.id}','${ts}')">Kaldır</button>`}</div>`).join('');
  // Aynı gün başka sınıflar
  const gunNo=sinifGunNo(si);
  const digerler=S.siniflar.filter(x=>x.id!==si.id&&(x.durum||'aktif')!=='pasif'&&sinifGunNo(x)===gunNo);
  kutu.innerHTML=`<div class="ip-bol">İptal edilecek tarih(ler)</div>
    <div class="ip-izgara">${dersIptalAdayTarihleri(si).map(chip).join('')||`<span style="font-size:12.5px;color:var(--text3);">${L3('Seçilebilir tarih yok','No dates available','Нет доступных дат')}</span>`}</div>
    ${digerler.length?`<div class="ip-bol">Aynı gün diğer sınıflar da iptal olsun mu?</div>
      <div class="ip-liste">${digerler.map(x=>`<label class="ip-satir"><input type="checkbox" class="iptal-sinif" data-sinif="${x.id}" onchange="dersIptalOnizle()"/><span class="ip-ad">${x.ad}${x.saat&&String(x.ad).indexOf(String(x.saat).replace(':','.'))<0&&String(x.ad).indexOf(x.saat)<0?' · '+x.saat:''}</span></label>`).join('')}</div>`:''}
    <div id="iptal-telafi"></div>
    ${mevcut?`<div class="ip-bol">${L3('İptal edilmiş dersler','Cancelled lessons','Отменённые уроки')}</div><div class="ip-liste">${mevcut}</div>`:''}`;
  dersIptalOnizle();
}
// Seçili sınıf(lar) ve tarih(ler) için özet + daha önce verilmiş manuel hak listesi
function dersIptalOnizle(){
  const c=_IPTAL_CTX;if(!c)return;
  const tarihler=[...document.querySelectorAll('.iptal-tarih:checked')].map(x=>x.dataset.tarih);
  const sinifIds=[c.siId,...[...document.querySelectorAll('.iptal-sinif:checked')].map(x=>x.dataset.sinif)];
  const tBox=document.getElementById('iptal-telafi');
  tBox.innerHTML='';
  // Özet
  let etkilenen=0;
  sinifIds.forEach(id=>{const si=S.siniflar.find(x=>x.id===id);if(si)etkilenen+=(si.kayitlar||[]).filter(k=>{const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);return k.tip==='paket'&&og&&(og.durum||'aktif')!=='pasif'&&S.odemeler.some(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===si.id);}).length;});
  const ozet=document.getElementById('iptal-ozet');
  const btn=document.getElementById('iptal-kaydet');
  if(!tarihler.length){ozet.textContent='';btn.disabled=true;btn.style.opacity='.5';return;}
  btn.disabled=false;btn.style.opacity='1';
  ozet.textContent=`${sinifIds.length} sınıf, ${tarihler.length} hafta: ${etkilenen} paketli aktif öğrencinin ders zinciri ${tarihler.length} hafta kayacak, iptal haftasının hakediş geliri sonraki ders gününe geçecek.`;
}
async function dersIptalKaydet(onayli){
  const c=_IPTAL_CTX;if(!c)return;
  const tarihler=[...document.querySelectorAll('.iptal-tarih:checked')].map(x=>x.dataset.tarih).sort();
  if(!tarihler.length)return;
  const sinifIds=[c.siId,...[...document.querySelectorAll('.iptal-sinif:checked')].map(x=>x.dataset.sinif)];
  if(onayli!==true&&sinifIds.some(id=>tarihler.some(ts=>iptalGectiMi(S.siniflar.find(x=>x.id===id),ts))))return gecmiseEkleOnay(()=>dersIptalKaydet(true));
  const dusulecek=new Set([...document.querySelectorAll('.iptal-dus:checked')].map(x=>x.dataset.sinif+'|'+x.dataset.kayit));
  setSyncing(true);
  try{
    let dusenSayi=0;const _dusLog=[];
    for(const id of sinifIds){
      const fresh=await db.collection('siniflar').doc(id).get();
      if(!fresh.exists)continue;
      const v=fresh.data();
      const iptal=[...new Set([...(v.iptalTarihleri||[]),...tarihler])].sort();
      const iptalGiris=iptalGirisEkle(v,tarihler);
      const kayitlar=(v.kayitlar||[]).map(k=>{
        if(!dusulecek.has(id+'|'+k.id))return k;
        const dus=Math.min(k.manuelHak||0,tarihler.length);
        if(dus<=0)return k;
        dusenSayi++;_dusLog.push([k.ogrenciId,id,v.ad||null,dus,k.manuelHak||0]);
        return{...k,manuelHak:(k.manuelHak||0)-dus,manuelGecmis:[...(k.manuelGecmis||[]),{tur:'ders_iptali',adet:-dus,tarih:bugunTarih(),zaman:Date.now(),iptalTarihleri:tarihler.slice()}]};
      });
      await db.collection('siniflar').doc(id).update({iptalTarihleri:iptal,iptalGiris,kayitlar});
      sinifOlayEkle(id,'ders_iptal',null,null,{ozet:tarihler.map(x=>formatDate(x)).join(', ')+' tarihli ders iptal edildi'});
      const i=S.siniflar.findIndex(x=>x.id===id);
      if(i>=0)S.siniflar[i]={...S.siniflar[i],iptalTarihleri:iptal,iptalGiris,kayitlar};
    }
    for(const d of _dusLog)await ogrenciOlayEkle(d[0],d[1],d[2],'hak_degisti',null,null,{ozet:'-'+d[3]+' ders hakkı (manuel)',manuel:{tur:'cikar',adet:-d[3],once:d[4],sonra:d[4]-d[3]}});
    _poll('siniflar');renderAll();
    closeModal('m-ders-iptal');
    showToast(`${tarihler.length} hafta iptal edildi (${sinifIds.length} sınıf)${dusenSayi?', '+dusenSayi+' öğrencinin manuel hakkı düşüldü':''} ✓`,'success');
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
function iptalGectiMi(si,ts){return ts<bugunTarih()||(ts===bugunTarih()&&!!(si&&si.saat)&&saatGeldiMi(si.saat));}
// Saati gelmiş iptal, girildiği gün kaldırılabilir; o gün bitince 'Geçti' yazar, kimse kaldıramaz (Fatih 28 Aralık 23:54)
function iptalKilitliMi(si,ts){return iptalGectiMi(si,ts)&&((si&&si.iptalGiris)||{})[ts]!==bugunTarih();}
// {iptal edilen gün: girildiği gün}. Yalnız bugün girilenler tutulur; öncekiler zaten kilitlidir
function iptalGirisEkle(si,tarihler){const b=bugunTarih(),var_=si.iptalTarihleri||[],o={};Object.entries(si.iptalGiris||{}).forEach(([k,v])=>{if(v===b&&var_.includes(k))o[k]=v;});tarihler.forEach(ts=>{if(!var_.includes(ts))o[ts]=b;});return o;}
// Geçmiş tarihe eklemeden önce uyarı (ortada)
function gecmiseEkleOnay(cb){confirm_(L3('Geçmişe Kaydedilsin mi?','Save to a Past Date?','Сохранить прошедшей датой?'),L3('Bu tarih geçti. Yanlış girdiyseniz yalnızca bugün kaldırabilirsiniz; bugünden sonra geri alınamaz.','This date has passed. If it is a mistake, you can remove it only today; after today it cannot be undone.','Эта дата прошла. Если это ошибка, убрать запись можно только сегодня; после этого отменить нельзя.'),cb,false,L3('Kaydet','Save','Сохранить'));}
function dersIptalKaldir(siId,tarih){
  gecmisOnay(iptalKilitliMi(S.siniflar.find(x=>x.id===siId),tarih),'İptali Kaldır',formatDate(tarih)+' tarihli ders iptali kaldırılacak; ders zinciri o haftayı tekrar sayar. Daha önce düşülen manuel haklar geri eklenmez.',async()=>{/*iptal-kaldir*/
    setSyncing(true);
    try{
      const fresh=await db.collection('siniflar').doc(siId).get();
      const iptal=((fresh.exists&&fresh.data().iptalTarihleri)||[]).filter(x=>x!==tarih);
      await db.collection('siniflar').doc(siId).update({iptalTarihleri:iptal});
      sinifOlayEkle(siId,'ders_iptal',null,null,{ozet:formatDate(tarih)+' ders iptali kaldırıldı'});
      const i=S.siniflar.findIndex(x=>x.id===siId);
      if(i>=0)S.siniflar[i]={...S.siniflar[i],iptalTarihleri:iptal};
      _poll('siniflar');renderAll();
      if(_IPTAL_CTX)dersIptalCiz();
    }catch(e){alert('Hata: '+e.message);}
    setSyncing(false);
  });
}

// ── İADE VE PASİFE ALMA ────────────────────────────────────────────────
// Öğrenci paketi bitmeden ayrılırsa (pasife alınırsa) kalan ders hakkı için
// iade hesaplanır: ödeme tutarı ÷ o ödemenin kapsadığı ders sayısı × kalan ders.
// Her sınıf ve her ödeme ayrı hesaplanır. "Kalan" = bugün ve sonrasındaki
// dersler (hesaplaKayit'teki "kalan ders" ile aynı tanım). Sadece paket kayıtlar.
function ogrenciIadeHesapla(ogId){
  const siniflar=[];
  const digerler=[]; // ödemesi alınmış kalan dersi olmayan ama (manuel) hakkı sürenler: iade yok
  let toplam=0;
  S.siniflar.forEach(si=>{
    const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
    if(!k||k.tip!=='paket')return;
    const bugunStr=dersSiniri(si); // saati gelmiş ders yapılmıştır, iadeye girmez
    const hk=hesaplaKayit(ogId,si.id); // toplam hak manuel hakkı da içerir (diğer ekranlarla aynı)
    const kalemler=[];
    hesaplaOdemeDersTarihleri(ogId,si.id).forEach(({od,tarihler,dusum})=>{
      if(!tarihler.length)return;
      const _top=tarihler.length+(dusum?dusum.length:0);
      const kalan=tarihler.filter(t=>t>=bugunStr).length;
      if(!kalan)return;
      const dersBasi=(od.tutar||0)/_top;
      // Tüm dersler kalmışsa yuvarlama farkı çıkmasın diye ödemenin tamamı iade edilir
      const tutar=kalan===_top?(od.tutar||0):Math.round(dersBasi*kalan);
      kalemler.push({odemeId:od.id,odemeTarih:od.tarih,odemeTutar:od.tutar||0,toplamDers:_top,kalanDers:kalan,dersBasi,tutar});
    });
    if(!kalemler.length){
      if(hk&&hk.hak>0)digerler.push({si,hak:hk.hak,manuel:hk.manuel||0});
      return;
    }
    const sTutar=kalemler.reduce((s,x)=>s+x.tutar,0);
    const sKalan=kalemler.reduce((s,x)=>s+x.kalanDers,0);
    siniflar.push({si,kalemler,kalanDers:sKalan,tutar:sTutar,toplamHak:hk?hk.hak:sKalan,manuel:hk?(hk.manuel||0):(k.manuelHak||0)});
    toplam+=sTutar;
  });
  return{siniflar,digerler,toplam};
}
/* Pasife alma anındaki dersler: açık sınıflardaki paket kayıtları, +N / −N (0 olanlar yok) */
function pasifHakListe(ogId){
  const r=[];S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);if(!k||k.tip!=='paket')return;
    const h=hesaplaKayit(ogId,si.id);if(!h)return;const v=h.hak>0?h.hak:-(h.borc||0);if(v)r.push({sinifId:si.id,ad:si.ad||'',v});});return r;
}
function pasifHakSayi(v){return(v>0?'+':'−')+Math.abs(v);}
function pasifSifirMetni(l){ // onay penceresindeki not
  if(!l.length)return'';
  return L3('Ders hakları sıfırlanacaktır: ','Lessons will be reset to 0: ','Уроки будут обнулены: ')+l.map(x=>x.ad+' '+pasifHakSayi(x.v)+' '+t('ders')).join(' · ')+'.';
}
function pasifOlayMetin(g){ // geçmiş satırı
  const p=g.olay==='pasif'&&g.pasifHak;if(!p)return null;
  const l=p.liste||[],s=l.length===1?pasifHakSayi(l[0].v):'';
  const arti=l.some(x=>x.v>0),iade=p.iade>0?L3('İade yapıldı: ','Refunded: ','Возврат: ')+Number(p.iade).toLocaleString(LC())+' ₺':arti?L3('İade yapılmadı','No refund','Без возврата')+(p.hakedis?' · '+L3(Number(p.hakedis).toLocaleString(LC())+' ₺ hak edişe yazıldı',Number(p.hakedis).toLocaleString(LC())+' ₺ credited to instructor',Number(p.hakedis).toLocaleString(LC())+' ₺ засчитано педагогу'):''):'';
  return{ikon:'✕',renk:'var(--accent)',baslik:s?L3(s+' Dersi Varken Pasife Alındı','Deactivated With '+s+' Lessons','Отключён с уроками: '+s):t('olay_genel_pasif'),
    alt:[l.map(x=>x.ad+(s?'':' '+pasifHakSayi(x.v)+' '+t('ders'))).join(' · '),iade,l.length?L3('Dersler sıfırlandı','Lessons reset','Уроки обнулены'):'',g.ozet||''].filter(Boolean).join(' · ')};
}
let _PASIF_CTX=null;
function ogrenciPasifeAlAkis(id){
  const og=S.ogrenciler.find(o=>o.id===id);
  if(!og)return;
  const plan=ogrenciIadeHesapla(id);
  if(!plan.toplam){
    const _l=pasifHakListe(id),_eksi=_l.length&&_l.every(x=>x.v<0);
    confirm_('Pasife Al',onayMesaji(L3('Öğrenci pasif yapılacak.','The student will be made inactive.','Ученик будет сделан неактивным.')+(_l.length?'\n'+pasifSifirMetni(_l)+'\n'+(_eksi?L3('Dersi eksi olduğu için iade yok.','No refund: the student owes lessons.','Возврата нет: у ученика долг по урокам.'):L3('Ödemesi alınmış ders kalmadığı için iade yok. Dersleri saklamak için dondurun.','No refund: no paid lessons left. Freeze to keep the lessons.','Возврата нет: оплаченных уроков не осталось. Чтобы сохранить уроки, заморозьте.')):'')+(ogOzelPasifNotu(id)?'\n'+ogOzelPasifNotu(id):''),'ogrenci_pasif'),(n)=>pasifOnayaGonder(id,null,n),true);
    return;
  }
  _PASIF_CTX={id,plan};
  document.getElementById('pasif-not').value='';
  const fmt=n=>Math.round(n).toLocaleString('tr-TR');
  document.getElementById('pasif-iade-baslik').textContent='⏸ '+((og.ad||'')+' '+(og.soyad||'')).trim()+' pasife alınıyor';
  document.getElementById('pasif-iade-desc').innerHTML='<div class="pasif-sifir-not" style="border:1px solid color-mix(in srgb,var(--amber) 40%,transparent);border-left:3px solid var(--amber);border-radius:12px;background:color-mix(in srgb,var(--amber) 9%,transparent);padding:9px 12px;color:var(--text);overflow-wrap:anywhere;">'+waHtmlEsc(pasifSifirMetni(pasifHakListe(id)))+'<div style="color:var(--text2);margin-top:3px;">'+L3('İadeli de iadesiz de sıfırlanır. Saklamak için dondurun.','This happens with or without a refund. Freeze to keep them.','И с возвратом, и без. Чтобы сохранить, заморозьте.')+'</div>'+(ogOzelPasifNotu(id)?'<div class="pasif-ozel-not" style="margin-top:3px;">'+waHtmlEsc(ogOzelPasifNotu(id))+'</div>':'')+'</div>';
  document.getElementById('pasif-iade-icerik').innerHTML=plan.siniflar.map(c=>{
    const satirlar=c.kalemler.map(x=>`<div style="font-size:12px;color:var(--text2);padding:3px 0;">${x.odemeTarih?formatDate(x.odemeTarih):'tarihsiz'} ödemesi: ${fmt(x.odemeTutar)} ₺ ÷ ${x.toplamDers} ders = ${fmt(x.dersBasi)} ₺ × ${x.kalanDers} kalan ders = <b>${fmt(x.tutar)} ₺</b></div>`).join('');
    return `<div style="border:1px solid var(--border2);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;"><span style="font-size:14px;font-weight:600;">${c.si.ad}</span><span style="font-size:15px;font-weight:600;color:var(--amber);">${fmt(c.tutar)} ₺</span></div>
      <div style="font-size:12px;color:var(--text3);margin:2px 0 4px;">${c.si.gun||''} ${c.si.saat||''} · ${L3(c.toplamHak+' ders kalan',c.toplamHak+' lessons left','осталось уроков: '+c.toplamHak)}${manuelHakEtiketi({hak:c.toplamHak,manuel:c.manuel})}</div>
      ${c.manuel?`<div style="font-size:11.5px;color:var(--text3);margin:0 0 4px;">İade yalnızca ödemesi alınmış ${c.kalanDers} ders için hesaplandı, manuel haklar iadeye dahil değil.</div>`:''}
      ${satirlar}
    </div>`;
  }).join('')+(plan.digerler||[]).map(c=>`<div style="border:1px dashed var(--border2);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;"><span style="font-size:14px;font-weight:600;">${c.si.ad}</span><span style="font-size:13px;color:var(--text3);">iade yok</span></div>
      <div style="font-size:12px;color:var(--text3);margin-top:2px;">${c.si.gun||''} ${c.si.saat||''} · ${c.hak} ders kalan${manuelHakEtiketi({hak:c.hak,manuel:c.manuel})} · ödemesi alınmış kalan ders yok</div>
    </div>`).join('')+`<div style="display:flex;justify-content:space-between;font-size:15px;font-weight:600;padding:6px 2px;"><span>Toplam iade</span><span style="color:var(--amber);">${fmt(plan.toplam)} ₺</span></div>`;
  openModal('m-pasif-iade');
}
function ogrenciPasifeAlTamam(iadeKaydet){
  const c=_PASIF_CTX;
  const not=(document.getElementById('pasif-not').value||'').trim();
  closeModal('m-pasif-iade');
  if(!c)return;
  _PASIF_CTX=null;
  pasifOnayaGonder(c.id,iadeKaydet?c.plan:null,not);
}
function pasifPlanSade(plan){return{toplam:plan.toplam,siniflar:plan.siniflar.map(c=>({si:{id:c.si.id,ad:c.si.ad},kalemler:c.kalemler.map(x=>({odemeId:x.odemeId,tutar:x.tutar,kalanDers:x.kalanDers}))}))};}
async function pasifOnayaGonder(id,plan,aciklama){
  const og=S.ogrenciler.find(o=>o.id===id);if(!og)return;
  const ad=((og.ad||'')+' '+(og.soyad||'')).trim();
  const sade=plan?pasifPlanSade(plan):null;
  const ok=await onayIste('ogrenci_pasif',id,ad,[sade?'İade kaydedilecek: '+Math.round(sade.toplam).toLocaleString(LC())+' ₺':'İade yok'].concat(pasifHakListe(id).length?[pasifSifirMetni(pasifHakListe(id))]:[]).concat(aciklama?['Açıklama: '+aciklama]:[]),[],{id,plan:sade,aciklama:aciklama||''});
  return ok;
}
ONAY_ISLEM.ogrenci_pasif=async(a,ek)=>{
  const d=await db.collection('ogrenciler').doc(a.id).get();if(!d.exists)throw new OnayGecersiz();
  if((d.data().durum||'aktif')==='pasif')throw new OnayGecersiz();
  await ogrenciPasifeAlYap(a.id,a.plan,ek,a.aciklama);
};
async function ogrenciPasifeAlYap(id,plan,ek,aciklama){
  setSyncing(true);
  try{
    {const _d=await db.collection('ogrenciler').doc(id).get();if(_d.exists&&_d.data().durum==='pasif'){_poll('ogrenciler');_poll('ogrenciGecmisi');throw new Error(L3('Bu öğrenci zaten pasife alınmış.','This student is already inactive.','Этот ученик уже неактивен.'));}} // başka cihazda alınmışsa iade ikinci kez yazılmasın
    const _pasifHak={liste:pasifHakListe(id),iade:plan?Math.round(plan.toplam||0):0,hakedis:plan?0:Math.round(ogrenciIadeHesapla(id).toplam||0)};
    const _olay=[],_iade=[];
    if(plan){
      const bugunStr=bugunTarih();
      for(const c of plan.siniflar){
        for(const x of c.kalemler){
          const od0=await db.collection('odemeler').doc(x.odemeId).get();const o=od0.exists?od0.data():null;
          const onceki=(o&&o.iade)||{tutar:0,ders:0};
          // Aynı ödemeye ikinci kez iade yapılırsa (aktife alınıp tekrar pasife alınırsa) birikir
          const yeni={tarih:bugunStr,tutar:(onceki.tutar||0)+x.tutar,ders:(onceki.ders||0)+x.kalanDers};
          _iade.push({id:x.odemeId,iade:yeni});
          _olay.push(ogrenciOlayKaydi(id,c.si.id,c.si.ad,'odeme_iade',null,null,{...(ek||{}),ozet:'−'+(x.tutar||0).toLocaleString('tr-TR')+' ₺ · '+x.kalanDers+' ders'}));
        }
      }
    }
    _olay.push(ogrenciOlayKaydi(id,null,null,'pasif',null,null,{...(ek||{}),dersYapildi:dersYapilanlar(id),pasifHak:_pasifHak,...(aciklama?{ozet:'Açıklama: '+aciklama}:{})}));
    await durumTekKayit(id,{durum:'pasif',pasifTarih:Date.now()},_olay,_iade);
    _poll('ogrenciler');
    if(plan)_poll('odemeler');
    renderAll();try{renderOgDetay();}catch(e){}
    kayitIslemAcikysaYenile();
    if(plan)showToast('Pasife alındı, iade kaydedildi: '+Math.round(plan.toplam).toLocaleString('tr-TR')+' ₺ ✓','success');
  }catch(e){if(ek){setSyncing(false);throw e;}alert('Hata: '+e.message);}
  setSyncing(false);
}

// ── ÖDEME ONARIMI (tek seferlik) ───────────────────────────────────────
// Sınıftan çıkarılmış ama ödemeleri paketTipi ile işaretlenmemiş öğrenciler:
// bu ödemeler "paket dışı" sayılıp tamamı girildikleri döneme yazılıyor.
// Aday = ödemenin sınıfında artık kaydı olmayan, paketTipi olmayan, tek ders
// olmayan ödeme. Hâlâ kayıtlı öğrencilere dokunulmaz (kayıt tipi belirler).
function odemeOnarimAdaylari(){
  const adaylar=[];
  S.odemeler.forEach(o=>{
    if(o.paketTipi||!o.sinifId||!o.ogrenciId)return;
    if(o.odTip==='tekders')return;
    const si=S.siniflar.find(x=>x.id===o.sinifId);
    if(!si)return;
    if((si.kayitlar||[]).some(k=>k.ogrenciId===o.ogrenciId))return;
    adaylar.push(o);
  });
  return adaylar;
}
// Seçili ödemeler işaretlenirse sınıfın GÜNCEL dönem geliri ne olur? Geçici
// olarak işaretleyip hesaplar, sonra eski haline getirir.
function odemeOnarimEtki(sinifId,seciliIdSet){
  const si=S.siniflar.find(x=>x.id===sinifId);
  if(!si)return null;
  const idx=egGuncelDonemIndex(si);
  const once=sinifGelirDonemProrated(si,idx);
  const hedefler=S.odemeler.filter(o=>o.sinifId===sinifId&&seciliIdSet.has(o.id));
  const eskiler=hedefler.map(o=>o.paketTipi);
  let sonra=once;
  try{
    hedefler.forEach(o=>{o.paketTipi=true;});
    sonra=sinifGelirDonemProrated(si,idx);
  }finally{
    hedefler.forEach((o,i)=>{o.paketTipi=eskiler[i];});
  }
  return{donem:idx+1,once,sonra};
}
function odemeOnarimOnizleme(){
  const secili=new Set([...document.querySelectorAll('.onarim-cb:checked')].map(cb=>cb.dataset.id));
  const siniflar=new Set([...document.querySelectorAll('.onarim-cb')].map(cb=>cb.dataset.sinif));
  siniflar.forEach(siId=>{
    const el=document.getElementById('onarim-etki-'+siId);
    if(!el)return;
    const e=odemeOnarimEtki(siId,secili);
    if(!e)return;
    const fmt=n=>n.toLocaleString('tr-TR');
    el.textContent=e.donem+'. dönem geliri: '+fmt(e.once)+' ₺ → '+fmt(e.sonra)+' ₺';
    el.style.color=e.sonra!==e.once?'var(--green)':'var(--text3)';
  });
  const btn=document.getElementById('onarim-uygula');
  if(btn){btn.disabled=!secili.size;btn.style.opacity=secili.size?'1':'.5';btn.textContent=secili.size?('Seçilenleri İşaretle ('+secili.size+')'):'Seçilenleri İşaretle';}
}
function odemeOnarimListele(){
  const kutu=document.getElementById('onarim-icerik');
  if(!kutu)return;
  const adaylar=odemeOnarimAdaylari();
  const btn=document.getElementById('onarim-uygula');
  if(!adaylar.length){
    kutu.innerHTML='<div style="padding:18px 6px;text-align:center;font-size:14px;color:var(--green);">✓ Onarılacak ödeme yok</div>';
    if(btn){btn.disabled=true;btn.style.opacity='.5';}
    return;
  }
  const grup={};
  adaylar.forEach(o=>{(grup[o.sinifId]=grup[o.sinifId]||[]).push(o);});
  const fmt=n=>(n||0).toLocaleString('tr-TR');
  kutu.innerHTML=Object.keys(grup).map(siId=>{
    const si=S.siniflar.find(x=>x.id===siId);
    const satirlar=grup[siId].sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')).map(o=>{
      const og=S.ogrenciler.find(x=>x.id===o.ogrenciId);
      const ad=og?((og.ad||'')+' '+(og.soyad||'')).trim():'(silinmiş öğrenci)';
      const tip=o.odTip==='aylik'?'aylık':(o.odTip||'eski kayıt');
      return `<label style="display:flex;align-items:center;gap:10px;padding:8px 2px;border-top:1px solid var(--border);font-size:13px;">
        <input type="checkbox" class="onarim-cb" data-id="${o.id}" data-sinif="${siId}" checked onchange="odemeOnarimOnizleme()" style="width:18px;height:18px;flex-shrink:0;"/>
        <span style="flex:1;min-width:0;"><b>${ad}</b><br><span style="color:var(--text3);font-size:12px;">${o.tarih?formatDate(o.tarih):'tarihsiz'} · ${tip}</span></span>
        <span style="font-weight:600;">${fmt(o.tutar)} ₺</span>
      </label>`;
    }).join('');
    return `<div style="margin-bottom:14px;">
      <div style="font-size:14px;font-weight:600;">${si?si.ad:'(silinmiş sınıf)'}</div>
      <div id="onarim-etki-${siId}" style="font-size:12px;margin:2px 0 4px;"></div>
      ${satirlar}
    </div>`;
  }).join('');
  odemeOnarimOnizleme();
}
function odemeOnarimAc(){
  if(typeof drawerKapat==='function')drawerKapat();
  odemeOnarimListele();
  openModal('m-onarim');
}
async function odemeOnarimUygula(){
  const secili=[...document.querySelectorAll('.onarim-cb:checked')].map(cb=>cb.dataset.id);
  if(!secili.length)return;
  confirm_('Ödemeleri İşaretle',secili.length+' ödeme "paket" olarak işaretlenecek ve eğitmen hakedişi ders tarihlerine göre yeniden hesaplanacak. Ödeme tutarları ve tarihleri değişmez.',async()=>{
    setSyncing(true);
    let ok=0,hata=0;
    for(const id of secili){
      try{
        await db.collection('odemeler').doc(id).update({paketTipi:true});
        const i=S.odemeler.findIndex(o=>o.id===id);
        if(i>=0)S.odemeler[i]={...S.odemeler[i],paketTipi:true};
        ok++;
      }catch(e){hata++;}
    }
    _poll('odemeler');renderAll();
    setSyncing(false);
    showToast(hata?`${ok} ödeme işaretlendi, ${hata} tanesi başarısız oldu`:`${ok} ödeme işaretlendi ✓`,hata?'error':'success');
    odemeOnarimListele();
  });
}
// ── SINIFTAN ÇIKAR (sınıf içi ve öğrenci detayı ortak) ─────────────────
// Eğitmen hakedişi etkilenmesin diye paket kayıtlı öğrencinin ödemeleri paketTipi ile
// işaretlenir: kayıt silindikten sonra da ödemeler ders tarihlerine göre aynen sayılır.
// KURAL (Fatih 30 Aralık): ders hakkı 0 ve altındaysa çıkarılır; dersi olan yalnız taşınır ya da dersi bitince çıkarılır.
/** Ders hakkı olan öğrenci çıkarılamaz (yalnız taşınır): kalan ders sayısı, çıkarılabiliyorsa 0 (teknik adı: guard clause)
 * @param {string} ogId @param {string} siId */
function sinifCikarEngel(ogId, siId) {
  const si = S.siniflar.find(s => s.id === siId),
    k = si && (si.kayitlar || []).find(x => x.ogrenciId === ogId);
  if (!k || k.tip !== 'paket') return 0;
  const h = hesaplaKayit(ogId, siId);
  return Math.max(0, (h && h.hak) || 0);
}
/** @param {number} n */
function sinifCikarEngelMetni(n) {
  return L3(
    `${n} dersi var: yalnız taşınabilir`,
    `${n} lesson${n > 1 ? 's' : ''} left: move only`,
    `Осталось уроков: ${n}, только перевод`
  );
}
/** @param {string} ogId @param {string} siId */
function sinifCikarDugme(ogId, siId, eylem) {
  const kapali = sinifCikarEngel(ogId, siId) > 0;
  return `<button type="button" class="btn btn-danger btn-sm tek-satir-sigdir sinif-cikar-btn${kapali ? ' dondur-kapali' : ''}" data-fix="1" aria-disabled="${kapali}" style="width:100%;margin-top:4px;white-space:nowrap;" onclick="${eylem}">${L3('Sınıftan Çıkar', 'Remove From Class', 'Убрать из группы')}</button>`;
}
/** @param {string} ogId @param {string} siId */
function sinifCikarUyariMetni(ogId, siId) {
  const og = S.ogrenciler.find(o => o.id === ogId),
    si = S.siniflar.find(s => s.id === siId);
  const ad = og ? ((og.ad || '') + ' ' + (og.soyad || '')).trim() : '?',
    sn = si ? si.ad : '?',
    h = hesaplaKayit(ogId, siId),
    borc = h && (h.borc) > 0 ? h.borc : 0;
  return (
    L3(
      `${ad}, "${sn}" sınıfından çıkarılacak. Eski ödemeleri ve eğitmen payı aynen kalır.`,
      `${ad} will be removed from "${sn}". Past payments and the instructor share stay as they are.`,
      `${ad}: удаление из группы «${sn}». Прошлые оплаты и доля преподавателя не изменятся.`
    ) +
    (borc
      ? ' ' +
        L3(
          `Ödemesi bekleyen ${borc} dersi var (−${borc}); çıkarınca bu sayı silinir ve bekleyenler listesinden düşer.`,
          `${borc} unpaid lesson${borc > 1 ? 's' : ''} (−${borc}) will be cleared and the student leaves the pending list.`,
          `Неоплаченных уроков: ${borc} (−${borc}); после удаления они исчезнут из списка ожидания оплаты.`
        )
      : '')
  );
}
/** Ödeme işaretleri + sınıf kaydı + geçmiş TEK seferde yazılır; yazılamazsa hiçbir şey değişmez (teknik adı: atomic write)
 * @param {string} siId @param {string} kayitId */
async function ogrenciSinifCikarCekirdek(siId, kayitId, ek) {
  const si = S.siniflar.find(s => s.id === siId);
  if (!si) return false;
  const taze = await db.collection('siniflar').doc(siId).get(); // başka cihazda eklenen öğrenci silinmesin
  const liste = (taze.exists ? taze.data().kayitlar : si.kayitlar) || [];
  const k = liste.find(x => x.id === kayitId);
  if (!k) return false;
  const kayitlar = liste.filter(x => x.id !== kayitId);
  const isaret =
    k.tip === 'paket' ? S.odemeler.filter(o => o.ogrenciId === k.ogrenciId && o.sinifId === siId && !o.paketTipi) : [];
  const olaylar = [ogrenciOlayKaydi(k.ogrenciId, siId, si.ad, 'cikis', null, null, { ...(ek || {}), cikarma: true })];
  if ((k.manuelHak) > 0)
    olaylar.push(
      ogrenciOlayKaydi(k.ogrenciId, siId, si.ad, 'hak_degisti', null, null, {
        ...(ek || {}),
        ozet: k.manuelHak + ' manuel ders kaydıyla sınıftan çıkarıldı',
        manuel: { tur: 'sil', adet: k.manuelHak }
      })
    );
  const ops = [
    { col: 'siniflar', id: siId, update: { kayitlar } },
    ...isaret.map(o => ({ col: 'odemeler', id: o.id, update: { paketTipi: true } })),
    ...olaylar.map(o => ({ col: 'ogrenciGecmisi', add: o }))
  ];
  const ids = await db.atomik(ops),
    bas = ops.length - olaylar.length;
  { const i = S.siniflar.findIndex(x => x.id === siId); if (i >= 0) S.siniflar[i] = { ...S.siniflar[i], kayitlar }; }
  isaret.forEach(o => { const i = S.odemeler.findIndex(x => x.id === o.id); if (i >= 0) S.odemeler[i] = { ...S.odemeler[i], paketTipi: true }; });
  olaylar.forEach((o, i) => {
    if (!S.ogrenciGecmisi.some(g => g.id === ids[bas + i])) S.ogrenciGecmisi.push({ ...o, id: ids[bas + i] });
  });
  _poll('siniflar');
  _poll('odemeler');
  return true;
}
/** @param {string} siId @param {string} kayitId */
function sinifCikarBasla(siId, kayitId, sonra) {
  const si = S.siniflar.find(s => s.id === siId);
  const k = si && (si.kayitlar || []).find(x => x.id === kayitId);
  if (!k) return;
  const n = sinifCikarEngel(k.ogrenciId, siId);
  if (n > 0) {
    showToast(sinifCikarEngelMetni(n), 'error');
    return;
  }
  confirm_(
    L3('Sınıftan Çıkar', 'Remove From Class', 'Убрать из группы'),
    onayMesaji(sinifCikarUyariMetni(k.ogrenciId, siId), 'sinif_cikar'),
    async () => {
      try {
        if (await sinifCikarOnayaGonder(siId, k)) {
          renderAll();
          sonra();
        }
      } catch (e) {
        showToast(
          L3(
            'Çıkarılamadı, hiçbir şey değişmedi: ',
            'Not removed, nothing changed: ',
            'Не удалось, ничего не изменено: '
          ) + (e.message || e),
          'error'
        );
      }
    }
  );
}
// Kayıt İşlemleri penceresinden
function silKayit() {
  sinifCikarBasla((CUR_SINIF), (CUR_KAYIT), () => closeModal('m-kayit-islem'));
}
// Öğrenci Detayı → Sınıflar'dan
/** @param {string} siId @param {string} kayitId */
function ogDetaySinifSil(siId, kayitId) {
  sinifCikarBasla(siId, kayitId, () => renderOgDetay());
}
async function sinifCikarOnayaGonder(siId,k){
  const si=S.siniflar.find(s=>s.id===siId),og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
  return onayIste('sinif_cikar',siId+':'+k.id,og?(og.ad+' '+(og.soyad||'')).trim():'?',[(si?si.ad:'?')+' sınıfından çıkarılacak'],[],{siId,kayitId:k.id});
}
ONAY_ISLEM.sinif_cikar=async(a,ek)=>{
  const si=S.siniflar.find(s=>s.id===a.siId),k=si&&(si.kayitlar||[]).find(x=>x.id===a.kayitId);
  if(!k)throw new OnayGecersiz();
  // Onay beklerken ödeme girildiyse dersi vardır: artık çıkarılamaz
  const n=sinifCikarEngel(k.ogrenciId,a.siId);if(n>0)throw new Error(sinifCikarEngelMetni(n));
  if(!(await ogrenciSinifCikarCekirdek(a.siId,a.kayitId,ek)))throw new OnayGecersiz();
};
// "İşlemler" panelindeki "Öğrenciyi Pasife Al/Aktife Al" butonu — öğrencinin
// GENEL (tüm sınıflardaki) durumunu değiştirir. Kayıt hiçbir sınıftan
// kaldırılmadığından hakediş hesapları zaten etkilenmez.
function kayitOgrenciPasife(){
  const si=S.siniflar.find(s=>s.id===CUR_SINIF);
  const k=si?.kayitlar.find(x=>x.id===CUR_KAYIT);
  if(!k)return;
  // toggleOgrenciDurum kendi onay penceresini açar ve öğrenci kaydedilir
  // kaydedilmez ekranı tazeler (_poll) — burada ekstra bir yenileme
  // tetiklemiyoruz ki henüz onaylanmamış bir durumu erken göstermeyelim.
  toggleOgrenciDurum(k.ogrenciId);
}
// Sınıf içi "Taşı": hedef sınıf seçilir, öğrenci detayındaki taşıma ile aynı
// uyarı metni ve aynı mantık çalışır. Tek fark: "Ek sınıf olarak ekle"
// seçeneği yoktur, sadece taşıma vardır.
function tasiKayit(){
  const hId=document.getElementById('ki-sinif').value;
  if(!hId){showToast('Önce taşınacak sınıfı seçin','error');return;}
  const k=S.siniflar.find(s=>s.id===CUR_SINIF);
  const kayit=k&&(k.kayitlar||[]).find(x=>x.id===CUR_KAYIT);
  if(!k||!kayit)return;
  tasimaOnayAc({kaynak:'sinif',ogId:kayit.ogrenciId,hedefId:hId,eskiSiId:CUR_SINIF,eskiKayitId:CUR_KAYIT},[k],false);
}
async function ogrenciTasiOnayaGonder(ogId,eskiSiId,yeniSiId,eskiKayitId){
  const og=S.ogrenciler.find(o=>o.id===ogId),e=sinifBulTum(eskiSiId),y=sinifBulTum(yeniSiId);
  const ad=og?(og.ad+' '+(og.soyad||'')).trim():'?';
  return onayIste('ogrenci_tasi',ogId+':'+eskiSiId+'>'+yeniSiId,ad,[(e?e.ad:'?')+' → '+(y?y.ad:'?'),'Kalan dersler ve ödemenin kalan kısmı yeni sınıfa geçer'],[],{ogId,eskiSiId,yeniSiId,eskiKayitId:eskiKayitId||null});
}
ONAY_ISLEM.ogrenci_tasi=async(a,ek)=>{
  try{await ogrenciSinifTasiOrtak(a.ogId,a.eskiSiId,a.yeniSiId,a.eskiKayitId,ek);}
  catch(e){if(/bulunamadı/.test(e.message))throw new OnayGecersiz();throw e;}
};
async function tasiKayitYap(c){
  setSyncing(true);
  const ok=await ogrenciTasiOnayaGonder(c.ogId,c.eskiSiId,c.hedefId,c.eskiKayitId);
  setSyncing(false);
  if(ok)closeModal('m-kayit-islem');
}

// ── GRUP ÖDEME ─────────────────────────────────────────
function ogSiOd(ogId,siId){return odemelerOgSinif(ogId,siId);}
const donemKartAd=x=>{const m=/^(\d+)\. Dönem$/.exec(x);return m?L3(x,'Period '+m[1],'Период '+m[1]):x;};
function donemTarihEni(el,liste){ // en uzun tarihin eni, punto başına (em); seçili kutu kalın yazdığından kalın ölçülür
  try{const c=donemTarihEni.c||(donemTarihEni.c=document.createElement('canvas').getContext('2d'));c.font='600 100px '+getComputedStyle(el).fontFamily;return (Math.max(1,...liste.map(x=>c.measureText(x).width))/100*1.02).toFixed(2);}catch(e){return '13';}
}
function buildAyGrid(ogId,siId,editId,koru){ // koru: tarih değişince kartları yenile, seçili dönemleri koru
  if(!koru){OD_AYLAR=[];OD_ONCEKI=new Set();OD_ESKI_AYLAR=[];}
  const si=S.siniflar.find(s=>s.id===siId);
  const grid=document.getElementById('od-ay-grid');
  if(!si){grid.innerHTML='';return;}
  const donemKeyRegex=/^d\d+$/;
  const odenenDonemler=new Set();
  ogSiOd(ogId,siId).forEach(o=>{if(o.id===editId)return;(o.aylar||[]).filter(a=>donemKeyRegex.test(a)).forEach(a=>odenenDonemler.add(a));});
  OD_BASKA=odenenDonemler; // başka ödemede zaten yazılı dönemler: tekrar seçilemez
  let eskiFormatliUyari=false;
  if(editId&&koru)eskiFormatliUyari=OD_ESKI_AYLAR.length>0;
  if(editId&&!koru){
    const ed=S.odemeler.find(o=>o.id===editId);
    // Yeni (dönem, "dN") formatındaki değerler ızgarada seçili gösterilir ve
    // OD_AYLAR'a girer. Eski (dönem sistemi öncesi) takvim-ayı formatındakiler
    // ise AYRI bir listede (OD_ESKI_AYLAR) tutulur — ızgaraya hiç karışmaz.
    // Kaydederken: kullanıcı yeni bir dönem SEÇTİYSE eski liste tamamen
    // bırakılır (yoksa ders sayısı iki katına çıkardı — bu bug'ı düzeltiyoruz);
    // hiç dokunmadıysa eski liste aynen korunur.
    (ed?.aylar||[]).forEach(a=>{
      if(donemKeyRegex.test(a)){OD_AYLAR.push(a);OD_ONCEKI.add(a);}
      else{OD_ESKI_AYLAR.push(a);eskiFormatliUyari=true;}
    });
  }
  // Takvim ayı yerine sınıfın KENDİ dönemleri (Dönem Başlangıç Tarihi'nden itibaren
  // 4'er haftalık bloklar) gösterilir — bkz. sinifDonemAraligi/sinifGuncelDonemIndex.
  const guncelIdx=sinifGuncelDonemIndex(si);
  const donemFmt=dt=>dt.toLocaleDateString(LC(),{day:'numeric',month:'long'});
  // Sınıfın 1. döneminden başlayıp güncel dönemin birkaç ötesine kadar TÜM
  // dönemler listelenir — geçmiş bir dönemi düzenlerken (örn. sınıfın açıldığı
  // ilk dönem) o dönem her zaman görünür kalsın diye "güncele göre son 2 dönem"
  // gibi bir pencereleme yapılmıyor.
  const donemler=[];
  // Dönemler ÖĞRENCİNİN ödeme sırasına göre numaralanır (bkz. ogDonemZinciri); saklanan anahtar sınıf dönemine bağlı kalır.
  // Düzenlenen ödeme eski "ay" formatındaysa (hiç dönem anahtarı yok): onun tarihine denk gelen, başka ödemede KULLANILMAMIŞ sınıf dönemi
  // geçici anahtar sayılır; böylece bu ödeme zincire doğru yerden (örn. 1. dönem) girer, sonraki ödemeler 2., 3. diye kayar ve kart seçilebilir olur.
  let ovrAylar=null;
  if(editId){
    if(OD_AYLAR.length)ovrAylar=OD_AYLAR.slice();
    else if(OD_ESKI_AYLAR.length){
      const ft=(document.getElementById('od-tarih')||{}).value||'';
      if(/^\d{4}-\d{2}-\d{2}$/.test(ft)){let ix=Math.max(0,sinifDonemIndex(si,ft));while(ix>0&&odenenDonemler.has('d'+ix))ix--;
        if(odenenDonemler.has('d'+ix)){ix=Math.max(0,sinifDonemIndex(si,ft));while(odenenDonemler.has('d'+ix))ix++;} // sınıf açılışından önceki tarih (indeks 0'a sıkışır) ya da aşağıda boş dönem yok: ilk boş anahtar
        ovrAylar=['d'+ix];}
    }
  }
  const _ovr=editId?{id:editId,tarih:(document.getElementById('od-tarih')||{}).value,aylar:ovrAylar}:null;
  const z=ogDonemZinciri(ogId,siId,_ovr),gd=ogDonemGercek(ogId,siId,z,_ovr,(document.getElementById('od-tarih')||{}).value);
  if(gd)Object.keys(gd.harita).forEach(a=>{const g=gd.harita[a];if(g.bas)Object.assign(z.harita[a],g,{gercek:true});});
  // Öğrencinin hiç ödemesi yoksa (ilk ödeme): dönemler formdaki ÖDEME TARİHİNDEN başlar, tarih değişince yenilenir
  const formTarih=(document.getElementById('od-tarih')||{}).value||'';
  const ilkOdemeTarihli=z.ilkIdx==null&&/^\d{4}-\d{2}-\d{2}$/.test(formTarih);
  const bas0=ilkOdemeTarihli?Math.max(0,sinifDonemIndex(si,formTarih)):z.ilkIdx!=null?z.ilkIdx:Math.max(0,(()=>{const kk=(si.kayitlar||[]).find(k=>k.ogrenciId===ogId);return kk&&kk.basTarih?sinifDonemIndex(si,kk.basTarih):guncelIdx;})());
  let yeniSay=0;
  for(let idx=bas0;idx<=Math.max(Math.max(guncelIdx,bas0)+7,!editId&&z.sonIdx!=null?z.sonIdx+4:0);idx++){
    const k='d'+idx,zz=z.harita[k];
    let label,b,e,sira;
    if(zz){label=zz.no+'. Dönem';b=zz.bas;e=zz.bitis;sira=zz.no;}
    else if(z.sonIdx!=null&&idx<z.sonIdx){
      if(!editId)continue;const ar=sinifDonemAraligi(si,idx);label='—';b=ar.bas;e=ar.bitis;sira=1000+idx;
      // Düzenlenen ödemenin son dönemini hemen izleyen boş dönemler: o ödemenin devamı olarak (zincir tarihleriyle) arkasına sıralanır; seçilince ödeme çok dönemli olur
      if(editId&&ovrAylar&&ovrAylar.length){
        const eMax=Math.max(...ovrAylar.map(a=>parseInt(a.slice(1),10))),zE=z.harita['d'+eMax];
        if(zE&&idx>eMax){b=new Date(zE.bitis);b.setDate(b.getDate()+1+(idx-eMax-1)*DONEM_GUN);if(zE.gercek)b.setDate(b.getDate()+6);e=new Date(b);e.setDate(e.getDate()+(zE.gercek?21:DONEM_GUN-1));sira=zE.no+0.01*(idx-eMax);}
      }
    } // ödenmemiş boşluk: listenin sonunda
    else{
      yeniSay++;label=(z.adet+yeniSay)+'. Dönem';sira=z.adet+yeniSay;
      if(z.sonBitis){
        b=new Date(z.sonBitis);b.setDate(b.getDate()+1);
        {const _fx=formTarih||(!editId?bugunTarih():'');if(!editId&&/^\d{4}-\d{2}-\d{2}$/.test(_fx)){const ft=new Date(_fx+'T00:00:00');if(ft>b)b=ft;}} // yeni ödeme, önceki dönem bittikten sonra giriliyorsa dönem ödeme gününden başlar (kayıttan sonraki görünümle aynı)
        b.setDate(b.getDate()+(yeniSay-1)*DONEM_GUN);e=new Date(b);e.setDate(e.getDate()+DONEM_GUN-1);}
      else if(ilkOdemeTarihli){b=new Date(formTarih+'T00:00:00');b.setDate(b.getDate()+(yeniSay-1)*DONEM_GUN);e=new Date(b);e.setDate(e.getDate()+DONEM_GUN-1);}
      else{const ar=sinifDonemAraligi(si,idx);b=ar.bas;e=ar.bitis;}
    }
    if(zz&&zz.ek){const an=donemler.find(d=>d.key===zz.ana);if(an){an.ekler.push(k);continue;}} // tam dönemden az ders taşıyan ödeme tek dönem gösterilir: diğer anahtarları aynı kutuda (seçim birlikte değişir)
    if(!zz&&label!=='—'&&gd&&gd.sonraki[yeniSay-1]){b=gd.sonraki[yeniSay-1].bas;e=gd.sonraki[yeniSay-1].bitis;} // sıradaki dönem: gerçekten başlayacağı ders günü
    donemler.push({key:k,ekler:[],label,sira,yeni:!zz,altLabel:donemFmt(b)+'–'+donemFmt(e)});
  }
  donemler.sort((x,y)=>x.sira-y.sira); // kartlar öğrencinin dönem sırasıyla (1., 2., 3. …); ödenmemiş boşluklar sona
  if(!editId){ // yeni ödeme: sıradaki dönem hazır seçili; tarih değişince (koru) seçili ADET korunur
    OD_SIRA=donemler.filter(d=>d.yeni).map(d=>({key:d.key,no:d.sira}));
    OD_AYLAR=OD_TIP==='aylik'?OD_SIRA.slice(0,koru?OD_AYLAR.length:1).map(d=>d.key):[];
  }
  const siraKapali=new Set(editId?[]:OD_SIRA.slice(OD_AYLAR.length+1).map(d=>d.key));
  grid.style.setProperty('--en',donemTarihEni(grid,donemler.map(d=>d.altLabel)));
  grid.innerHTML=donemler.map(d=>{
    const odendi=odenenDonemler.has(d.key);
    const sec=OD_AYLAR.includes(d.key);
    // Odendi olan dönemler seçilebilir ama farklı stil — çift ödeme uyarısı tooltip ile
    let cls='ay-btn';
    if(sec)cls+=' active';
    else if(odendi)cls+=' odendi';
    else if(siraKapali.has(d.key))cls+=' sira-degil';
    return `<div class="${cls}" data-d="${d.key}" onclick="toggleAy(this,'${d.key}'${d.ekler.length?`,'${d.ekler.join()}'`:''})" title="${odendi&&!sec?'Bu dönem zaten ödendi — yine de seçebilirsiniz':''}">${donemKartAd(d.label)}${odendi&&!sec?' ✓':''}<div class="ay-tarih">${d.altLabel}</div></div>`;
  }).join('');
  const uyariEl=document.getElementById('od-ay-eski-uyari');
  if(uyariEl)uyariEl.style.display=eskiFormatliUyari?'block':'none';
}
function toggleAy(el,k,ekler){
  if(OD_BASKA.has(k)&&!OD_AYLAR.includes(k)){showToast(L3('Bu dönem başka bir ödemede zaten ödenmiş — tekrar seçilemez.','This period is already paid in another payment — it cannot be selected again.','Этот период уже оплачен другим платежом — выбрать его снова нельзя.'),'error');return;}
  if(!EDIT_ODEME){
    const i=OD_SIRA.findIndex(d=>d.key===k),n=OD_AYLAR.length;if(i<0)return;
    if(i>n){const no=OD_SIRA[n].no;showToast(L3('Önce '+no+'. dönemi seçin','Select period '+no+' first','Сначала выберите период '+no),'error');return;}
    OD_AYLAR=OD_SIRA.slice(0,i<n?i:n+1).map(d=>d.key); // seçiliye basınca o ve sonrakiler kalkar
    document.querySelectorAll('#od-ay-grid .ay-btn').forEach(b=>{const j=OD_SIRA.findIndex(d=>d.key===b.dataset.d);if(j<0)return;b.classList.toggle('active',j<OD_AYLAR.length);b.classList.toggle('sira-degil',j>OD_AYLAR.length);});
    return;
  }
  el.classList.toggle('active');if(OD_AYLAR.includes(k)){const _k=[k,...(ekler?ekler.split(','):[])];OD_AYLAR=OD_AYLAR.filter(x=>!_k.includes(x));}else OD_AYLAR.push(k,...(ekler?ekler.split(','):[]));
  // Düzenlemede seçime göre sonraki dönemlerin tarihleri/numaraları hemen yenilensin
  try{if(EDIT_ODEME){const ogId=document.getElementById('od-ogrenci').value,siId=document.getElementById('od-sinif').value;if(ogId&&siId)buildAyGrid(ogId,siId,EDIT_ODEME,true);}}catch(_){}}
let OD_BOS=false;
function odThAdetSec(n){const h=document.getElementById('od-th-adet');if(!h)return;if(n)h.value=String(n);const v=h.value||'1';document.querySelectorAll('.od-th-kutu').forEach(b=>b.classList.toggle('sec',b.dataset.n===v));}
function openOdemeModal(preOg,preSi,editId){odSaltOkunur(false);EDIT_ODEME=editId||null;eksikTemizle('m-odeme');{const hc=document.getElementById('od-hediye'),tu=document.getElementById('od-tutar');if(hc)hc.checked=false;if(tu){tu.disabled=false;tu.style.opacity='';}OD_HEDIYE_ONCEKI_TUTAR='';const _hs=document.getElementById('od-hasta');if(_hs)_hs.checked=false;}OD_BOS=!editId&&!preOg;document.getElementById('m-odeme-title').textContent=editId?t('odeme_duzenle'):t('odeme_ekle');document.getElementById('od-edit-sil-row').style.display=editId?'block':'none';const ss=document.getElementById('od-sinif');const _od0=editId?S.odemeler.find(o=>o.id===editId):null;const _korun=new Set([_od0&&_od0.sinifId,preSi].filter(Boolean));ss.innerHTML=S.siniflar.filter(s=>(s.durum||'aktif')!=='pasif'||_korun.has(s.id)).map(s=>`<option value="${s.id}">${s.ad}</option>`).join('');if(editId){const od=S.odemeler.find(o=>o.id===editId);if(od){ss.value=od.sinifId;odSinifChange();document.getElementById('od-ogrenci').value=od.ogrenciId;document.getElementById('od-tutar').value=od.tutar||'';document.getElementById('od-tarih').value=od.tarih||'';document.getElementById('od-yontem').value=od.yontem||'nakit';document.getElementById('od-not').value=od.not||'';setOdTip(od.odTip==='tekders'?'tekders':'aylik');buildAyGrid(od.ogrenciId,od.sinifId,editId);if(od.hediye){document.getElementById('od-hediye').checked=true;{const ad=document.getElementById('od-th-adet');if(ad&&od.dersSayisiOzel)ad.value=String(Math.min(3,Math.max(1,od.dersSayisiOzel)));}document.getElementById('od-hasta').checked=!!od.hastalik;odHediyeDegisti();}}}else{if(OD_BOS&&!preSi){ss.insertAdjacentHTML('afterbegin','<option value="">'+t('secin')+'</option>');ss.value='';}else if(preSi)ss.value=preSi;odSinifChange(true);if(OD_BOS&&!preSi)document.getElementById('od-tutar').value='';if(preOg)document.getElementById('od-ogrenci').value=preOg;odOgrenciChange();document.getElementById('od-tarih').value=bugunTarih();document.getElementById('od-not').value='';const s=S.siniflar.find(x=>x.id===ss.value);if(s)document.getElementById('od-tutar').value=s.paket||'';else document.getElementById('od-tutar').value='';}{const _kilit=!editId&&!!preOg;['od-sinif','od-ogrenci'].forEach(i=>{const e=document.getElementById(i);if(e){e.disabled=_kilit;e.style.opacity=_kilit?'.75':'';}});} // öğrenci kartından/bekleyen ödemeden gelince öğrenci ve sınıf değiştirilemez
odNotCiz();openModal('m-odeme');}
// ── Hastalık (raporlu) hediye ders ── her 4 derslik pakette 1 kez; paket, ödeme tarihinden önceki (ya da o günkü) son derse göre bulunur
function hastaPaketi(ogId,siId,tarih){ // [ilk ders, son ders] ya da null
  const p=[];hesaplaOdemeDersTarihleri(ogId,siId).forEach(x=>{if(x.od.odTip==='tekders')return;for(let i=0;i<x.tarihler.length;i+=4)p.push(x.tarihler.slice(i,i+4));});
  p.sort((a,b)=>a[0].localeCompare(b[0]));
  const g=p.filter(x=>x[0]<=tarih);const q=g.length?g[g.length-1]:null;return q?[q[0],q[q.length-1]]:null;
}
function hastaDurum(ogId,siId,tarih,haric){ // {paket, eski: aynı pakette daha önce verilen}
  const paket=hastaPaketi(ogId,siId,tarih);
  const eski=paket&&S.odemeler.find(o=>o.hastalik&&o.id!==haric&&o.ogrenciId===ogId&&o.sinifId===siId&&(hastaPaketi(ogId,siId,o.tarih)||[])[0]===paket[0]);
  return{paket,eski:eski||null};
}
function hastaEngel(ogId,siId,tarih,haric){
  const d=hastaDurum(ogId,siId,tarih,haric);
  if(!d.paket)return L3('Bu tarihte başlamış bir paketi yok.','No package has started by this date.','К этой дате нет начатого пакета.');
  if(d.eski)return L3('Bu pakette hastalık hakkı kullanıldı: ','Sick allowance already used in this package: ','В этом пакете право по болезни использовано: ')+formatDateUzun(d.eski.tarih);
  return '';
}
function odHastaCiz(){
  const sat=document.getElementById('od-hasta-satir'),h=document.getElementById('od-hasta'),hed=document.getElementById('od-hediye');if(!sat||!h||!hed)return;
  const siId=document.getElementById('od-sinif').value,ogId=document.getElementById('od-ogrenci').value,si=S.siniflar.find(x=>x.id===siId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);
  const goster=hed.checked&&OD_TIP==='tekders'&&(h.checked||(!!k&&k.tip==='paket'));
  sat.style.display=goster?'flex':'none';if(!goster)h.checked=false;
  const ad=document.getElementById('od-th-adet-satir');if(ad)ad.style.display=hed.checked&&OD_TIP==='tekders'&&!h.checked?'flex':'none';
  if(h.checked)odThAdetSec(1);if(!goster)return;
  const e=hastaEngel(ogId,siId,document.getElementById('od-tarih').value||bugunTarih(),EDIT_ODEME);
  sat.querySelector('b').textContent=L3('Hastalık (Raporlu)','Sick (With Report)','Болезнь (со справкой)');
  const n=sat.querySelector('small');n.textContent=e||L3('1 ders. Her 4 derslik pakette bir kez.','1 lesson. Once per 4-lesson package.','1 урок. Один раз за пакет из 4 уроков.');n.classList.toggle('od-hasta-yok',!!e);
}
let OD_HEDIYE_ONCEKI_TUTAR='';
// Hediyede açıklama zorunlu: etiket 'Açıklama *' olur (hediye ders, hediye dönem, hastalık)
function odNotCiz(){
  const l=document.getElementById('od-not-lbl'),n=document.getElementById('od-not');if(!l||!n)return;
  const h=!!(document.getElementById('od-hediye')||{}).checked,e=h?L3('Açıklama','Reason','Причина')+' <span style="color:var(--accent);">*</span>':t('lbl_not');
  if(h)l.removeAttribute('data-i18n');else l.setAttribute('data-i18n','lbl_not');
  if(l.__e!==e){l.__e=e;l.innerHTML=e;}
  const p=h?L3('Hediye nedenini yazın','Write the reason for the gift','Напишите причину подарка'):L3('Ek not...','Extra note...','Доп. заметка...');if(n.placeholder!==p)n.placeholder=p;
  if(!h)n.classList.remove('eksik-alan');
}
function odHediyeNotEksik(){
  if(!document.getElementById('od-hediye').checked||document.getElementById('od-not').value.trim())return false;
  const o=EDIT_ODEME&&S.odemeler.find(x=>x.id===EDIT_ODEME);return !(o&&o.hediye&&!(o.not||'').trim()); // kuraldan önce açıklamasız girilmiş hediye düzenlenebilir
}
function odHediyeDegisti(){
  odNotCiz();
  const hc=document.getElementById('od-hediye'),tu=document.getElementById('od-tutar');if(!hc||!tu)return;
  {const ad=document.getElementById('od-th-adet-satir');if(ad)ad.style.display=(hc.checked&&OD_TIP==='tekders')?'flex':'none';}odThAdetSec();odHastaCiz();
  if(!hc.checked&&tu.disabled===false&&tu.style.opacity===''){return;}
  if(hc.checked){OD_HEDIYE_ONCEKI_TUTAR=tu.value;tu.value='0';tu.disabled=true;tu.style.opacity='.6';}
  else{tu.disabled=false;tu.style.opacity='';const sn=S.siniflar.find(x=>x.id===document.getElementById('od-sinif').value);tu.value=(OD_HEDIYE_ONCEKI_TUTAR&&OD_HEDIYE_ONCEKI_TUTAR!=='0')?OD_HEDIYE_ONCEKI_TUTAR:(sn?sn.paket||'':'');}
}
function odTutarMetni(od){return od&&od.hastalik?'🎁 '+L3('Hastalık (Raporlu)','Sick (With Report)','Болезнь (со справкой)'):od&&od.hediye?'🎁 Hediye':((od&&od.tutar)||0).toLocaleString(LC())+' ₺';}
function odSinifChange(skipOgChange){const siId=document.getElementById('od-sinif').value;const s=S.siniflar.find(x=>x.id===siId);const ids=(s?.kayitlar||[]).map(k=>k.ogrenciId);let list=S.ogrenciler.filter(o=>ids.includes(o.id)&&(o.durum||'aktif')==='aktif');
  // Düzenlenen ödemenin öğrencisi bu sınıfta artık kayıtlı değilse (başka sınıfa taşınmış/çıkarılmış/pasif) yine de listede görünsün; yoksa ad boş görünür
  if(EDIT_ODEME&&s){const _od=S.odemeler.find(o=>o.id===EDIT_ODEME);const _og=_od&&S.ogrenciler.find(o=>o.id===_od.ogrenciId);if(_og&&_od.sinifId===siId&&!list.some(o=>o.id===_og.id))list=[...list,{..._og,ad:_og.ad,soyad:(_og.soyad||'')+' (sınıfta kayıtlı değil)'}];}
  const ogSel=document.getElementById('od-ogrenci');ogSel.innerHTML=list.length?((OD_BOS&&!EDIT_ODEME?'<option value="">'+t('secin')+'</option>':'')+list.map(o=>`<option value="${o.id}">${o.ad} ${o.soyad}</option>`).join('')):(OD_BOS&&!EDIT_ODEME&&!s?'<option value="">'+t('secin')+'</option>':'<option value="">Aktif öğrenci yok</option>');if(OD_BOS&&!EDIT_ODEME)ogSel.value='';if(EDIT_ODEME){const od=S.odemeler.find(o=>o.id===EDIT_ODEME);if(od&&list.some(o=>o.id===od.ogrenciId))ogSel.value=od.ogrenciId;}if(!EDIT_ODEME&&s)document.getElementById('od-tutar').value=s.paket||'';{const _t=document.getElementById('od-tutar');if(_t&&_t.value)_t.classList.remove('eksik-alan');}if(!skipOgChange)odOgrenciChange();}
function odIlkUyariGuncelle(){const e=document.getElementById('od-ilk-uyari');if(!e)return;const siId=(document.getElementById('od-sinif')||{}).value,ogId=(document.getElementById('od-ogrenci')||{}).value;let goster=false;try{if(OD_TIP==='aylik'&&siId&&ogId){if(!EDIT_ODEME)goster=!ogSiOd(ogId,siId).length;else{const o0=S.odemeler.find(x=>x.id===EDIT_ODEME);const t0=(o0&&o0.tarih)||'';goster=!!o0&&o0.odTip!=='tekders'&&!ogSiOd(ogId,siId).some(x=>x.id!==EDIT_ODEME&&x.odTip!=='tekders'&&(x.tarih||'')<=t0);}}}catch(x){}e.style.display=goster?'':'none';}
function odOgrenciChange(){try{odHastaCiz();}catch(e){}const siId=document.getElementById('od-sinif').value,ogId=document.getElementById('od-ogrenci').value;odIlkUyariGuncelle();if(ogId&&siId)buildAyGrid(ogId,siId,EDIT_ODEME);else document.getElementById('od-ay-grid').innerHTML='';}
function toggleClear(btnId,val){const b=document.getElementById(btnId);if(b)b.classList.toggle('visible',val.length>0);}
function clearSearch(inputId,cb){const el=document.getElementById(inputId);if(el){el.value='';const clr=document.getElementById(inputId+'-clear');if(clr)clr.classList.remove('visible');}if(cb)cb();}
let BIRLESTIR_KAYNAK=null;
ONAY_ISLEM.sinif_birlestir=async(a,ek)=>{
  const BIRLESTIR_KAYNAK=a.kaynakId,hedefId=a.hedefId;
  const kaynak=S.siniflar.find(s=>s.id===BIRLESTIR_KAYNAK);
  const hedef=S.siniflar.find(s=>s.id===hedefId);
  if(!kaynak||!hedef)throw new OnayGecersiz();
  // Hedefin güncel kayıtlarını çek
  const freshHedef=await db.collection('siniflar').doc(hedefId).get();
  const hedefKayitlar=freshHedef.exists?(freshHedef.data().kayitlar||[]):(hedef.kayitlar||[]);
  const hedefIds=new Set(hedefKayitlar.map(k=>k.ogrenciId));
  const kaynakKayitlar=(kaynak.kayitlar||[]).filter(k=>{
    const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
    return og&&(og.durum||'aktif')==='aktif'&&!hedefIds.has(k.ogrenciId);
  });
  const yeniKayitlar=[...hedefKayitlar,...kaynakKayitlar];
  await db.collection('siniflar').doc(hedefId).update({kayitlar:yeniKayitlar});
  // Ödemeleri böl/taşı — verilmiş dersler eski sınıfta kalır, kalanlar yeni sınıfa geçer
  const bugunStr=bugunTarih();
  for(const k of kaynakKayitlar)await ogrenciSinifDegistirOdemeleriBol(k.ogrenciId,BIRLESTIR_KAYNAK,hedefId,bugunStr);
  const tasinanIds=new Set(kaynakKayitlar.map(k=>k.ogrenciId));
  const kalanKayitlar=(kaynak.kayitlar||[]).filter(k=>!tasinanIds.has(k.ogrenciId));
  await db.collection('siniflar').doc(BIRLESTIR_KAYNAK).update({durum:'pasif',kapanisTarihi:bugunTarih(),kayitlar:kalanKayitlar});
  const kIdx=S.siniflar.findIndex(s=>s.id===BIRLESTIR_KAYNAK);
  if(kIdx>=0)S.siniflar[kIdx]={...S.siniflar[kIdx],kayitlar:kalanKayitlar,durum:'pasif',kapanisTarihi:bugunTarih()};
  const hIdx=S.siniflar.findIndex(s=>s.id===hedefId);
  if(hIdx>=0)S.siniflar[hIdx]={...S.siniflar[hIdx],kayitlar:yeniKayitlar};
  for(const k of kaynakKayitlar){
    await ogrenciOlayEkle(k.ogrenciId,BIRLESTIR_KAYNAK,kaynak.ad,'cikis',null,null,ek);
    await ogrenciOlayEkle(k.ogrenciId,hedefId,hedef.ad,'giris',null,null,ek);
  }
  const ozet=kaynak.ad+' → '+hedef.ad+' ('+kaynakKayitlar.length+' öğrenci)';
  await sinifOlayEkle(BIRLESTIR_KAYNAK,'sinif_birlesti',null,null,{...ek,ozet});
  await sinifOlayEkle(hedefId,'sinif_birlesti',null,null,{...ek,ozet});
  _poll('siniflar');_poll('odemeler');
};
function showToast(msg,type='success'){const c=document.getElementById('toast-container');const t=document.createElement('div');t.className=`toast toast-${type}`;t.textContent=msg;c.appendChild(t);requestAnimationFrame(()=>{requestAnimationFrame(()=>{t.classList.add('show');});});const dur=type==='success'?2500:4000;setTimeout(()=>{t.classList.remove('show');setTimeout(()=>t.remove(),300);},dur);}
let OD_TIP='aylik';
function setOdTip(tip){
  OD_TIP=tip;
  odIlkUyariGuncelle();
  // Seg butonları
  document.getElementById('od-tip-aylik').className='seg-btn'+(tip==='aylik'?' active':'');
  document.getElementById('od-tip-tekders').className='seg-btn'+(tip==='tekders'?' active':'');
  // Ay grid göster/gizle
  const ayAlan=document.getElementById('od-ay-alan');
  if(ayAlan)ayAlan.style.display=tip==='aylik'?'':'none';
  {const hs=document.getElementById('od-hediye-satir');if(hs)hs.style.display='flex';const hy=document.getElementById('od-hediye-yazi');if(hy)hy.textContent=tip==='aylik'?'Hediye dönem (ücretsiz, tutar 0)':'Hediye ders (1–3 ders, ücretsiz, tutar 0)';const hc=document.getElementById('od-hediye');if(hc&&hc.checked){hc.checked=false;}odHediyeDegisti();}
  // Tek ders seçilince OD_AYLAR'ı temizle
  if(tip==='tekders')OD_AYLAR=[];
  else if(!EDIT_ODEME&&!OD_AYLAR.length){const o=(document.getElementById('od-ogrenci')||{}).value,x=(document.getElementById('od-sinif')||{}).value;if(o&&x)buildAyGrid(o,x,null);}
  // Label güncelle
  const label=document.querySelector('#od-ay-alan label');
  if(label&&tip==='aylik')label.innerHTML='Kapsanan Aylar <span style="color:var(--accent);">*</span>';
}

async function saveOdeme(){
  const siId=document.getElementById('od-sinif').value,ogId=document.getElementById('od-ogrenci').value,tutar=parseFloat(document.getElementById('od-tutar').value);
  {
    const eksik=[];
    if(!siId)eksik.push('od-sinif');
    if(!ogId)eksik.push('od-ogrenci');
    if(!tutar&&!(document.getElementById('od-hediye')||{}).checked)eksik.push('od-tutar');
    if(OD_TIP==='aylik'&&!OD_AYLAR.length&&!OD_ESKI_AYLAR.length&&siId&&ogId)eksik.push('od-ay-grid');
    if(odHediyeNotEksik())eksik.push('od-not');
    if(eksik.length){eksikGoster('m-odeme',eksik,eksik.join()==='od-not'?L3('Hediye için açıklama yazın','Write a reason for the gift','Напишите причину подарка'):undefined);return;}
    eksikTemizle('m-odeme');
    if(document.getElementById('od-hasta').checked&&OD_TIP==='tekders'){const _he=hastaEngel(ogId,siId,document.getElementById('od-tarih').value||bugunTarih(),EDIT_ODEME);if(_he){showToast(_he,'error');return;}}
    // Aynı dönem, aynı öğrencinin başka bir ödemesinde zaten varsa kaydetmeyi engelle (çift ödeme)
    if(OD_TIP==='aylik'&&siId&&ogId){
      const baska=new Set();
      ogSiOd(ogId,siId).forEach(o=>{if(o.id===EDIT_ODEME)return;(o.aylar||[]).filter(a=>/^d\d+$/.test(a)).forEach(a=>baska.add(a));});
      const cakis=OD_AYLAR.filter(a=>baska.has(a));
      if(cakis.length){showToast(cakis.map(a=>ogDonemNo(a,ogId,siId)).join(', ')+' başka bir ödemede zaten yazılı. Önce o ödemeyi düzelt ya da sil.','error');return;}
    }
  }
  // Güvenlik: bir ödeme düzenlenirken öğrenci beklenmedik şekilde değişmişse
  // (örn. sınıf değiştirilirken listenin sessizce başka birine kayması gibi
  // eski bir hata bir daha yaşanırsa) kaydetmeden önce açıkça sorulur.
  if(EDIT_ODEME){
    const orijinal=S.odemeler.find(o=>o.id===EDIT_ODEME);
    if(!orijinal){showToast('Ödeme bulunamadı.','error');return;}
    if(!onayFarklar(orijinal,odemeFormVeri(siId,ogId,tutar)).length){showToast(t('onay_degisiklik_yok'),'error');return;}
    let uyari='';
    if(orijinal.ogrenciId!==ogId){
      const eskiOg=S.ogrenciler.find(o=>o.id===orijinal.ogrenciId);
      const yeniOg=S.ogrenciler.find(o=>o.id===ogId);
      uyari=`Bu ödeme "${eskiOg?eskiOg.ad+' '+(eskiOg.soyad||''):'?'}" için kayıtlıydı, şimdi "${yeniOg?yeniOg.ad+' '+(yeniOg.soyad||''):'?'}" için kaydedilecek.\n\n`;
    }
    // Düzenleme doğrudan uygulanmaz: başka bir yöneticinin onayına gider
    const _etki=odEtkiMetin(odemeEtki(orijinal,odemeFormVeri(siId,ogId,tutar)));
    if(_etki)uyari+=L3('Kalan ders: ','Lessons left: ','Осталось уроков: ')+(_etki.includes('\n')?'\n':'')+_etki+'\n\n';
    confirm_(_etki?L3('Ders Sayısı Değişecek','Lesson Count Will Change','Число уроков изменится'):onayBaslik('odeme_duzenle'),uyari+onayAciklama('odeme_duzenle','onay_duzenle_desc'),()=>saveOdemeDevam(siId,ogId,tutar));
    return;
  }
  saveOdemeDevam(siId,ogId,tutar);
}
function odemeFormVeri(siId,ogId,tutar){
  const kaydedilecekAylar=OD_AYLAR.length?OD_AYLAR:OD_ESKI_AYLAR;
  const _hed=!!(document.getElementById('od-hediye')||{}).checked;
  return {...((_hed&&OD_TIP==='tekders')?{dersSayisiOzel:parseInt((document.getElementById('od-th-adet')||{}).value,10)||1}:{}),...((_hed&&OD_TIP==='tekders'&&document.getElementById('od-hasta').checked)?{hastalik:true,dersSayisiOzel:1}:(EDIT_ODEME&&(S.odemeler.find(o=>o.id===EDIT_ODEME)||{}).hastalik)?{hastalik:false}:{}),ogrenciId:ogId,sinifId:siId,tutar:_hed?0:tutar,hediye:_hed,tarih:document.getElementById('od-tarih').value,yontem:document.getElementById('od-yontem').value,odTip:OD_TIP,aylar:OD_TIP==='aylik'?kaydedilecekAylar:[],not:document.getElementById('od-not').value,olusturma:EDIT_ODEME?(S.odemeler.find(o=>o.id===EDIT_ODEME)?.olusturma||Date.now()):Date.now(),tip:'grup',zincirDevam:true,sinir4:true}; // yeni girilen VE kullanıcının elle düzenleyip kaydettiği ödemeler yeni zincir kuralına geçer (düzenlenmeyen eski ödemeler değişmez)
}
// Çakışmalı (ilk dersi önceki paketin son dersiyle aynı güne düşen) ESKİ bir ödeme elle düzenlenirken: yeni zincir kuralı kayıp dersi
// geri verirdi (hak +1). Kullanıcı "kalan hak değişmesin" dediği için o ödemenin ders sayısı 1 düşürülür (dersSayisiOzel);
// böylece paket aynı günde biter ve kalan hak aynı kalır. Çakışması olmayan ödemelere dokunulmaz.
function cakismaTelafiUygula(orijinal,data){
  try{
    if(!orijinal||orijinal.zincirDevam||data.ogrenciId!==orijinal.ogrenciId||data.sinifId!==orijinal.sinifId)return false;
    const og=orijinal.ogrenciId,si=orijinal.sinifId;
    const dg=hesaplaOdemeDersTarihleri(og,si,false);
    const i=dg.findIndex(x=>x.od&&x.od.id===orijinal.id);
    if(i<1)return false;
    const a=dg[i-1].tarihler,b=dg[i].tarihler;
    if(!(a&&a.length&&b&&b.length&&a[a.length-1]===b[0]))return false;
    const h0=hesaplaKayit(og,si);if(!h0)return false;
    const yedek=S.odemeler;
    const dene=(ozel)=>{S.odemeler=yedek.map(o=>o.id===orijinal.id?{...o,...data,...(ozel!=null?{dersSayisiOzel:ozel}:{})}:o);try{return hesaplaKayit(og,si);}finally{S.odemeler=yedek;}};
    const h1=dene(null);
    if(!h1||h1.hak===h0.hak)return false;
    const h2=dene(b.length-1);
    if(h2&&h2.hak===h0.hak&&h2.bitisTarih===h0.bitisTarih){data.dersSayisiOzel=b.length-1;return true;}
    return false;
  }catch(e){return false;}
}
function manuelKuralEkle(data){
  const si=S.siniflar.find(x=>x.id===data.sinifId),k=si&&(si.kayitlar||[]).find(x=>x.ogrenciId===data.ogrenciId);
  const h=k?hesaplaKayit(data.ogrenciId,data.sinifId):null;
  data.manuelKural=Date.now();data.manuelHavuz=Math.max(0,((k&&k.manuelHak)||0)-((h&&h.manuelKul)||0));
  return data;
}
async function saveOdemeDevam(siId,ogId,tutar){
  const btn=document.getElementById('btn-save-od');btn.disabled=true;setSyncing(true);
  // Yeni dönem seçildiyse eski (takvim-ayı formatındaki) kayıt tamamen bırakılır —
  // ikisi üst üste eklenip ders sayısını yanlışlıkla ikiye katlamasın diye.
  // Kullanıcı ızgaraya hiç dokunmadıysa eski kayıt aynen korunur.
  const data=odemeFormVeri(siId,ogId,tutar);
  try{
    let result;
    if(EDIT_ODEME){
      const orijinal=S.odemeler.find(o=>o.id===EDIT_ODEME);
      if(orijinal&&cakismaTelafiUygula(orijinal,data))showToast('Çakışma düzeltildi, kalan ders hakkı aynı tutuldu','success');
      const gonderildi=orijinal&&await onayTalepGonder('odeme_duzenle',orijinal,data);
      if(gonderildi){closeModal('m-odeme');onayGonderildiPopup();}
      btn.disabled=false;setSyncing(false);return;
    } else {
      manuelKuralEkle(data);
      result=await db.collection('odemeler').add(data);
      S.odemeler.push({...data,id:result.id});
      const _si=S.siniflar.find(x=>x.id===siId);
      ogrenciOlayEkle(ogId,siId,_si?_si.ad:null,'odeme_eklendi',null,null,{ozet:onayOdemeOzet(data),odemeTarih:data.tarih||null,odemeId:result.id});
    }
    closeModal('m-odeme');renderAll();showToast('Ödeme kaydedildi ✓','success');_poll('odemeler');
  }catch(e){showToast('Kayıt başarısız: '+e.message,'error');}
  btn.disabled=false;setSyncing(false);
}
async function silOdeme(){if(!EDIT_ODEME)return;const _od=S.odemeler.find(o=>o.id===EDIT_ODEME);if(!_od)return;confirm_(onayBaslik('odeme_sil'),onayAciklama('odeme_sil','onay_sil_desc'),async()=>{setSyncing(true);const ok=await onayTalepGonder('odeme_sil',_od,null);setSyncing(false);if(ok){closeModal('m-odeme');onayGonderildiPopup();}});}
// Geçmiş/paket ekranı başlık standardı: öğrenci adı (en çok 2 satır) + altında sınıf/konu adı (en çok 2 satır)
function odemeDetayBaslik(ad,alt){
  const tt=document.getElementById('m-odeme-detay-title');if(!tt)return;
  tt.style.whiteSpace='';tt.style.overflow='';tt.style.fontSize='';
  tt.innerHTML='<span class="odt-ad"></span>'+(alt?'<span class="odt-sinif"></span>':'');
  const a=tt.querySelector('.odt-ad');a.textContent=ad;a.title=ad;
  if(alt){const e=tt.querySelector('.odt-sinif');e.textContent=alt;e.title=alt;}
}
function openOdemeDetay(ogId,siId){
  const og=S.ogrenciler.find(o=>o.id===ogId),si=S.siniflar.find(s=>s.id===siId);
  const list=ogSiOd(ogId,siId).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0));
  odemeDetayBaslik(og?(og.ad+' '+(og.soyad||'')).trim():'',si?si.ad:'');
  const el=document.getElementById('m-odeme-detay-content');
  const tl=n=>(Number(n)||0).toLocaleString(LC())+' ₺',yontemAd={nakit:'💵 Nakit',kart:'💳 Kart',havale:'🏦 Havale/EFT'};
  const AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const net=list.reduce((t,o)=>t+(o.tutar||0),0)-odemelerIadeToplami(list);
  const sonTarih=list.map(o=>o.tarih||'').sort().pop();
  const _ilkOdId=([...list].sort((x,y)=>(x.tarih||'').localeCompare(y.tarih||''))[0]||{}).id;
  const ozet='<div class="odg-ozet"><div><div class="odg-et">Toplam ödenen</div><div class="odg-buyuk">'+tl(net)+'</div></div><div style="text-align:right;"><div class="odg-et">'+list.length+' ödeme</div><div class="odg-kucuk">Son: '+(sonTarih?formatDateTamYil(sonTarih):'—')+'</div></div></div>';
  let _zcAy='';
  const _sirali=[...list].sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||'')||(b.olusturma||0)-(a.olusturma||0));
  el.innerHTML=ozet+'<div class="zc odz">'+_sirali.map(od=>{
    const _sonrasiYok=!list.some(x=>x.id!==od.id&&((x.olusturma||0)>(od.olusturma||0)||(x.tarih||'')>(od.tarih||'')));
    const tasima=_sonrasiYok&&(((od.not||'').indexOf('Sınıf değişikliği')>=0&&si&&(od.not||'').indexOf('→ '+si.ad)>=0)||(od.id===_ilkOdId&&ogTasinmisMi(ogId,siId)));
    const dn=(od.aylar&&od.aylar.length)?[...new Set(od.aylar.map(a=>ogDonemNoG(a,ogId,siId)))].map(x=>'<span class="gk-donem">'+x+'</span>').join(''):'';
    const dObj=od.tarih?new Date(od.tarih+'T00:00:00'):null;
    let _ayBas='';const _ayk=String(od.tarih||'').slice(0,7);
    if(dObj&&!isNaN(dObj)&&_ayk!==_zcAy){_zcAy=_ayk;_ayBas='<div class="zc-ay">'+dObj.toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}
    const renk=od.iade?'var(--amber)':'var(--green)',ikon=od.iade?'↩':'💳';
    return _ayBas+'<div class="zc-olay">'
     +'<div style="width:26px;height:26px;border-radius:50%;background:'+renk+'22;color:'+renk+';display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">'+ikon+'</div>'
     +'<div class="gk-orta" style="flex:1;min-width:0;"><div class="gk-tutar" style="color:'+renk+'">'+odTutarMetni(od)+'</div>'
     +'<div class="gk-meta"><span>'+(yontemAd[od.yontem]||od.yontem||'—')+'</span>'+dn+'</div>'
     +(od.iade?'<div class="gk-iade">↩ '+L3('İade','Refund','Возврат')+': −'+tl(od.iade.tutar)+' · '+od.iade.ders+' '+t('ders')+' · '+formatDate(od.iade.tarih)+'</div>':'')
     +(od.not?'<div class="gk-not">'+waHtmlEsc(od.not)+'</div>':'')
     +(tasima?'<button class="btn btn-sm btn-ghost gk-tas" onclick="tasimaBilgiAc(\''+od.id+'\')">ℹ '+L3('Taşıma bilgisi','Transfer info','Информация о переносе')+'</button>':'')
     +'<div style="font-size:11px;color:var(--text3);margin-top:3px;">'+formatDateTamYil(od.tarih)+'</div>'
     +'</div>'
     +'<button class="btn btn-ghost gk-duz" aria-label="Düzenle" title="Düzenle" onclick="closeModal(\'m-odeme-detay\');openOdemeModal(\''+ogId+'\',\''+siId+'\',\''+od.id+'\')">✎</button>'
     +'</div>';
  }).join('')+'</div>';
  openModal('m-odeme-detay');
}

// ── ÖZEL DERSE ÖĞRENCİ EKLE (birleşik model) ────────────
function ozelEkleBaslat(){
  document.getElementById('oe-ara').value='';
  document.getElementById('oe-ara-sonuc').innerHTML='';
  openModal('m-ozel-ekle');
  setTimeout(()=>document.getElementById('oe-ara')?.focus(),300);
}
function oeAraInput(){
  const q=document.getElementById('oe-ara').value.trim().toLocaleLowerCase(LC());
  const sonucEl=document.getElementById('oe-ara-sonuc');
  if(q.length<2){sonucEl.innerHTML='';return;}
  const qDigits=q.replace(/\D/g,'');
  const eslesen=S.ogrenciler.filter(o=>
    ((o.ad||'')+' '+(o.soyad||'')).toLocaleLowerCase(LC()).includes(q)||
    (qDigits.length>=3&&(o.tel||'').replace(/\D/g,'').includes(qDigits))
  ).slice(0,8);
  sonucEl.innerHTML=eslesen.length?eslesen.map(o=>{
    const paketVarMi=ozelDersPaketiVarMi(o.id);
    return `<div class="oog-ara-item" onclick="oeOgrenciSec('${o.id}')">
      <span>${o.ad} ${o.soyad||''}${o.tel?' · '+o.tel:''}</span>
      <span class="oai-not">${paketVarMi?t('zaten_ozel_ders'):t('sec_yonlendir')}</span>
    </div>`;
  }).join(''):'<div style="font-size:12px;color:var(--text3);padding:6px 2px;">'+t('eslesme_yok_yeni_devam')+'</div>';
}
function oeOgrenciSec(ogId){
  closeModal('m-ozel-ekle');
  setTimeout(()=>openOzelPaketModal(ogId),300);
}
let OZEL_PAKET_SONRASI_ACILSIN=false;
function oeYeniOgrenci(){
  closeModal('m-ozel-ekle');
  OZEL_PAKET_SONRASI_ACILSIN=true;
  setTimeout(()=>openOgrenciModal(),300);
}

let EDIT_OZEL_PAKET=null;
// Biten pakette saat düşme/ekleme ve düzenleme yok (ödemeler ve hareketler açık kalır)
function ozelPaketBittiEngel(p){
  if(!p||ozelPaketAktifMi(p))return false;
  showToast(L3('Biten pakette saat ve bilgiler değiştirilemez.','A finished package cannot be changed.','Завершённый пакет изменить нельзя.'),'error');return true;
}
function openOzelPaketModal(ogId,paketId){
  if(paketId&&ozelPaketBittiEngel(S.ozelPaketler.find(x=>x.id===paketId)))return;
  CUR_OZEL_OG=ogId;EDIT_OZEL_PAKET=paketId||null;
  let secili=[];
  if(paketId){
    const p=S.ozelPaketler.find(x=>x.id===paketId);
    if(!p)return;
    document.getElementById('op-toplam').value=p.toplamSaat;
    document.getElementById('op-yapilan-wrap').style.display='block';
    document.getElementById('op-yapilan').value=p.yapilanSaat||0;document.getElementById('op-yapilan').dataset.orig=String(p.yapilanSaat||0);
    document.getElementById('op-tutar').value=p.tutar;
    document.getElementById('op-tarih').value=p.tarih||bugunTarih();
    document.getElementById('op-yontem').value=p.yontem||'nakit';
    // Parçalı ödeme kaydı olan pakette tarih/tutar "Ödemeler" ekranından yönetilir
    const parcali=Array.isArray(p.odemeler);
    document.getElementById('op-odenen-wrap').style.display='none';
    document.getElementById('op-tarih-wrap').style.display=parcali?'none':'';
    document.getElementById('op-yontem-wrap').style.display=parcali?'none':'';
    document.getElementById('op-odeme-notu').style.display=parcali?'block':'none';
    document.getElementById('op-not').value=p.not||'';
    secili=p.egitmenIds||[];
    document.getElementById('m-ozel-paket-title').textContent=t('paketi_duzenle');
  }else{
    ['op-toplam','op-tutar','op-not','op-odenen'].forEach(i=>document.getElementById(i).value='');
    document.getElementById('op-toplam').value='10'; // varsayılan 10 ders; istenirse değiştirilir
    document.getElementById('op-odenen-wrap').style.display='';
    document.getElementById('op-tarih-wrap').style.display='';
    document.getElementById('op-yontem-wrap').style.display='';
    document.getElementById('op-odeme-notu').style.display='none';
    document.getElementById('op-yapilan-wrap').style.display='none';
    document.getElementById('op-tarih').value=bugunTarih();
    document.getElementById('op-yontem').value='nakit';
    document.getElementById('m-ozel-paket-title').textContent=t('yeni_paket');
  }
  const egListEl=document.getElementById('op-egitmen-list');
  egListEl.innerHTML=S.egitmenler.length?egSecilir(secili).map(e=>`<label class="eg-check-row"><input type="checkbox" class="op-egitmen-cb" value="${e.id}" ${secili.includes(e.id)?'checked':''}/> ${e.ad}${e.basEgitmen?' ⭐':''}</label>`).join(''):'<div style="font-size:12px;color:var(--text3);">Henüz eğitmen eklenmedi.</div>';
  egListEl.querySelectorAll('.op-egitmen-cb').forEach(c=>c.addEventListener('change',opKaydetKontrol));
  openModal('m-ozel-paket');
  opKaydetKontrol();
}
// Yeni paket: saat, tutar, ilk alınan ödeme, ödeme tarihi ve en az bir eğitmen girilmeden kaydedilemez.
function opEksikAlan(){
  const yeni=!EDIT_OZEL_PAKET;
  const toplam=parseFloat(document.getElementById('op-toplam').value),tutar=parseFloat(document.getElementById('op-tutar').value);
  if(!(toplam>0)||!(tutar>0))return 'Saat ve tutar giriniz.';
  if(!yeni)return '';
  const od=parseFloat(document.getElementById('op-odenen').value);
  if(!(od>0))return 'Alınan ilk ödeme tutarını giriniz.';
  if(od>tutar)return 'Alınan ödeme paket tutarından büyük olamaz.';
  if(!document.getElementById('op-tarih').value)return 'Ödeme tarihini seçiniz.';
  if(!document.querySelector('.op-egitmen-cb:checked'))return 'En az bir eğitmen seçiniz.';
  return '';
}
function opKaydetKontrol(){
  const b=document.getElementById('btn-save-op');if(!b)return;
  const e=opEksikAlan();b.disabled=!!e;b.style.opacity=e?'.45':'';
}
/* Özel ders paketinde değişen alanlar (eski → yeni); yalnız `yeni`de bulunan alanlara bakar */
function ozelPaketFarklar(eski,yeni){
  const r=[],sa=n=>String(Math.round((Number(n)||0)*10)/10).replace('.',','),ekle=(k,ad,f,esit)=>{if(k in yeni&&!esit(eski[k],yeni[k]))r.push({ad,eski:f(eski[k]),yeni:f(yeni[k])});};
  const sayi=(a,b)=>(Number(a)||0)===(Number(b)||0),yazi=(a,b)=>String(a||'')===String(b||''),eg=v=>(v||[]).map(i=>{const e=S.egitmenler.find(x=>x.id===i);return e?(e.ad+' '+(e.soyad||'')).trim():'?';}).join(', ')||'—';
  ekle('tutar',t('onay_a_tutar'),onayTL,sayi);
  ekle('toplamSaat',L3('Toplam saat','Total hours','Всего часов'),sa,sayi);
  ekle('yapilanSaat',L3('Yapılan saat','Hours used','Проведено часов'),sa,sayi);
  ekle('egitmenIds',L3('Eğitmen','Instructor','Преподаватель'),eg,(a,b)=>JSON.stringify([...(a||[])].sort())===JSON.stringify([...(b||[])].sort()));
  ekle('tarih',t('onay_a_tarih'),v=>v?formatDate(v):'—',yazi);
  ekle('yontem',t('onay_a_yontem'),v=>v||'—',(a,b)=>String(a||'nakit')===String(b||'nakit'));
  ekle('not',t('onay_a_not'),v=>v||'—',yazi);
  return r;
}
async function ozelPaketDuzenIzi(p,farklar){if(p&&p.ogrenciId&&farklar.length)await ogrenciOlayEkle(p.ogrenciId,null,null,'ozel_paket_duzenlendi',null,null,{paketId:p.id,detay:farklar});}
async function saveOzelPaket(){
  const toplam=parseFloat(document.getElementById('op-toplam').value); // 10.5 gibi yarım saatler korunur
  const tutar=parseFloat(document.getElementById('op-tutar').value);
  {const eksik=opEksikAlan();if(eksik){alert(eksik);return;}}
  const egitmenIds=[...document.querySelectorAll('.op-egitmen-cb:checked')].map(cb=>cb.value);
  if(EDIT_OZEL_PAKET&&ozelPaketBittiEngel(S.ozelPaketler.find(x=>x.id===EDIT_OZEL_PAKET)))return;
  const btn=document.getElementById('btn-save-op');btn.disabled=true;setSyncing(true);let _yeniOg='';
  try{
    if(EDIT_OZEL_PAKET){
      const mevcut=S.ozelPaketler.find(x=>x.id===EDIT_OZEL_PAKET);
      let yapilan=mevcut?mevcut.yapilanSaat||0:0;
      const yEl=document.getElementById('op-yapilan');
      if(yEl&&yEl.value!==''&&String(yEl.value)!==String(yEl.dataset.orig)){const v=parseFloat(yEl.value);if(!isNaN(v))yapilan=Math.round(Math.max(0,Math.min(toplam,v))*10)/10;}
      else if(mevcut){await ozelPaketTazele(mevcut);yapilan=mevcut.yapilanSaat||0;} // alan elle değiştirilmediyse güncel değeri koru
      const alanlar={yapilanSaat:yapilan,toplamSaat:toplam,tutar,not:document.getElementById('op-not').value,egitmenIds,aktif:yapilan<toplam};
      {const dsum=S.ozelSeanslar.filter(x=>x.dusuldu&&Array.isArray(x.dusumler)).reduce((t,x)=>t+x.dusumler.filter(d=>d.paketId===EDIT_OZEL_PAKET).reduce((a,d)=>a+(Number(d.saat)||0),0),0);
        alanlar.bazSaat=Math.round((yapilan-dsum)*10)/10;} // elle düzeltme: otomatik onarım bunu ezmesin
      if(mevcut){const iz=ozelSaatIz({saatGecmis:ozelSaatIz(mevcut,'toplam',toplam-(Number(mevcut.toplamSaat)||0))},'yapilan',(Number(mevcut.yapilanSaat)||0)-yapilan);if(iz.length>(mevcut.saatGecmis||[]).length)alanlar.saatGecmis=iz;} // kim, ne zaman, kaç saat
      if(!(mevcut&&Array.isArray(mevcut.odemeler))){
        // Eski (tek ödemeli) paket: tarih/yöntem burada düzenlenir
        alanlar.tarih=document.getElementById('op-tarih').value;
        alanlar.yontem=document.getElementById('op-yontem').value;
        // Paket tutarı değişirse eskiden alınmış tutar "ödendi" olarak sabitlenir; fark eksik ödeme olur
        if(mevcut&&Number(tutar)!==Number(mevcut.tutar||0)){
          alanlar.odemeler=[{id:ooYeniId(),tarih:alanlar.tarih,tutar:Number(mevcut.tutar)||0,yontem:alanlar.yontem}];
        }
      }
      const _pf=mevcut?ozelPaketFarklar(mevcut,alanlar):[];
      await db.collection('ozelPaketler').doc(EDIT_OZEL_PAKET).update(alanlar);
      await ozelPaketDuzenIzi(mevcut,_pf);
    }else{
      const odenenHam=document.getElementById('op-odenen').value.trim();
      const odenen=parseFloat(odenenHam);
      if(!(odenen>0)){alert('Alınan ödeme 0\'dan büyük olmalı. Ödeme alınmadıysa paket oluşturma.');btn.disabled=false;setSyncing(false);return;}
      if(odenen>tutar){alert('Alınan ödeme paket tutarından büyük olamaz.');btn.disabled=false;setSyncing(false);return;}
      const ilkTarih=document.getElementById('op-tarih').value,ilkYontem=document.getElementById('op-yontem').value;
      const _oid=ooYeniId(),_pr=await db.collection('ozelPaketler').add({ogrenciId:CUR_OZEL_OG,toplamSaat:toplam,yapilanSaat:0,tutar,odemeler:[{id:_oid,tarih:ilkTarih,tutar:odenen,yontem:ilkYontem}],tarih:ilkTarih,yontem:ilkYontem,not:document.getElementById('op-not').value,egitmenIds,olusturma:Date.now(),aktif:true});
      try{await ogSadeceOzelIsaretle(CUR_OZEL_OG);}catch(e){} // paket kaydedildi; işaret yazılamazsa düzenleme penceresi yine işaretli açılır
      _yeniOg=CUR_OZEL_OG;
      // Yeni pakette alınan ilk ödeme de bildirim/geçmişte görünsün
      if((Number(odenen)||0)>0)ogrenciOlayEkle(CUR_OZEL_OG,null,null,'ozel_odeme_eklendi',null,null,{ozet:(Number(odenen)||0).toLocaleString('tr-TR')+' ₺ · '+formatDate(ilkTarih)+' · '+ilkYontem,odemeTarih:ilkTarih,odemeId:_oid,...(_pr&&_pr.id?{paketId:_pr.id}:{})});
    }
    closeModal('m-ozel-paket');_poll('ozelPaketler');
  }catch(e){alert('Hata: '+e.message);}
  btn.disabled=false;setSyncing(false);opKaydetKontrol();
  if(_yeniOg)await ogOzelPaketAktifeAl(_yeniOg);
}

function fmtSaat(s){return s%1===0?s.toString():(Math.floor(s)+'.5');}
let CUR_PAKET_EGITMENLER=[];
function openOzelSaatModal(paketId){CUR_OZEL_PAKET=paketId;const p=S.ozelPaketler.find(x=>x.id===paketId);if(!p||ozelPaketBittiEngel(p))return;const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);document.getElementById('m-ozel-saat-title').textContent=og?og.ad+' '+(og.soyad||''):'Ders Güncelle';const kalan=p.toplamSaat-p.yapilanSaat;const pct=Math.min(100,Math.round((p.yapilanSaat/p.toplamSaat)*100));const bitti=kalan<=0;OS_VAL=bitti?1:-1;
CUR_PAKET_EGITMENLER=(p.egitmenIds||[]).map(id=>S.egitmenler.find(e=>e.id===id)).filter(Boolean);
document.getElementById('m-ozel-saat-content').innerHTML=`
  <div class="grad-card gc-cyan" style="margin-bottom:14px;">
    <div style="font-size:13px;color:var(--text2);">${formatDate(p.tarih)} · ${(p.tutar||0).toLocaleString(LC())} ₺</div>
    <div style="font-size:22px;font-family:Inter,sans-serif;font-weight:600;margin:5px 0;"><span style="color:var(--cyan)">${fmtSaat(kalan)}</span><span style="font-size:13px;color:var(--text2);"> saat kaldı</span></div>
    <div style="font-size:12px;color:var(--text3);">${fmtSaat(p.yapilanSaat)}/${fmtSaat(p.toplamSaat)} saat yapıldı · %${pct}</div>
    <div class="saat-bar" style="margin-top:8px;"><div class="saat-bar-fill${kalan===0?' bitti-renk':kalan<=1?' az':''}" style="width:${pct}%"></div></div>
  </div>
  ${bitti?`<div style="font-size:12px;color:var(--accent);background:var(--accentbg);border:1px solid #ff6b6b30;border-radius:var(--radius-sm);padding:8px 10px;margin-bottom:12px;">${t('paket_bitti_uyari')}</div>`:''}
  <div style="display:flex;align-items:center;gap:10px;justify-content:center;margin-bottom:12px;">
    <button class="btn btn-danger" style="width:52px;height:52px;padding:0;font-size:24px;font-weight:700;border-radius:14px;${bitti?'opacity:.35;pointer-events:none;':''}" onclick="osStep(-1)" ${bitti?'disabled':''}>－</button>
    <input id="os-miktar" type="text" inputmode="numeric" value="${bitti?'1':'－1'}" style="width:96px;height:52px;padding:0;text-align:center;font-size:22px;font-weight:600;font-family:Inter,sans-serif;color:var(--text);background:var(--surface2);border:1px solid var(--border2);border-radius:14px;outline:none;box-shadow:inset 0 0 0 1px #ffffff08;" onchange="osInputEdited()"/>
    <button class="btn btn-green" style="width:52px;height:52px;padding:0;font-size:24px;font-weight:700;border-radius:14px;" onclick="osStep(1)">＋</button>
  </div>
  <div id="os-tarih-wrap" class="field" style="${bitti?'opacity:.4;':''}">
    <label>Dersin Yapıldığı Tarih</label>
    <input id="os-tarih" type="date" value="${bugunTarih()}" ${bitti?'disabled':''}/>
  </div>
  <div id="os-egitmen-wrap" class="field" style="display:${!bitti&&CUR_PAKET_EGITMENLER.length>=2?'block':'none'};">
    <label>Dersi Veren Eğitmen</label>
    <select id="os-egitmen">${CUR_PAKET_EGITMENLER.map(e=>`<option value="${e.id}">${e.ad}</option>`).join('')}</select>
  </div>
  <button id="os-action-btn" class="btn ${bitti?'btn-green':'btn-danger'}" style="width:100%;margin-bottom:14px;" onclick="osUygula()">${bitti?'＋ '+t('ekle'):'－ '+t('dus')}</button>`;
openModal('m-ozel-saat');}

let OS_VAL=-1; // işaretli değer: negatifse Düş, pozitifse Ekle. Asla 0 olmaz.
function osFormatDisplay(){
  const inp=document.getElementById('os-miktar');
  if(!inp)return;
  inp.value=(OS_VAL<0?'－':'')+fmtSaat(Math.abs(OS_VAL));
}
function osStep(dir){
  // dir: -1 ("－" tuşu, değeri azaltır) | +1 ("＋" tuşu, değeri artırır)
  let v=Math.round((OS_VAL+dir*0.5)*10)/10;
  if(v===0)v=dir>0?0.5:-0.5; // 0'ı atla
  OS_VAL=v;
  osFormatDisplay();
  osRefreshUI();
}
function osInputEdited(){
  const inp=document.getElementById('os-miktar');
  let raw=(inp.value||'').replace(/[^0-9,.\-]/g,'').replace(',','.');
  let num=parseFloat(raw);
  if(isNaN(num)||num===0)num=-1;
  const isaret=num<0?-1:1;
  OS_VAL=isaret*Math.max(0.5,Math.round(Math.abs(num)*10)/10);
  osFormatDisplay();
  osRefreshUI();
}
function osRefreshUI(){
  const btn=document.getElementById('os-action-btn');
  const tarihWrap=document.getElementById('os-tarih-wrap');
  const tarihInput=document.getElementById('os-tarih');
  const egitmenWrap=document.getElementById('os-egitmen-wrap');
  if(!btn)return;
  if(OS_VAL<0){
    btn.textContent='－ Düş';btn.className='btn btn-danger';btn.style.width='100%';btn.style.marginBottom='14px';
    if(tarihWrap)tarihWrap.style.opacity='';
    if(tarihInput)tarihInput.disabled=false;
    if(egitmenWrap)egitmenWrap.style.display=CUR_PAKET_EGITMENLER.length>=2?'block':'none';
  }else{
    btn.textContent='＋ Ekle';btn.className='btn btn-green';btn.style.width='100%';btn.style.marginBottom='14px';
    if(tarihWrap)tarihWrap.style.opacity='.4';
    if(tarihInput)tarihInput.disabled=true;
    if(egitmenWrap)egitmenWrap.style.display='none';
  }
}
// ── ÖZEL DERS PAKET DÜŞME / İADE ───────────────────────────────────────
// Bir ders, seçili paketin kalan saatinden uzunsa kalan kısım öğrencinin diğer
// paketlerinden (eskiden yeniye) düşülür. Her ders kaydında hangi paketten kaç
// saat düşüldüğü "dusumler" olarak saklanır; ders silinirse tam olarak o kadar
// saat geri verilir (paket toplamını aşan fazladan saat eklenmez).
function ozelPaketSirasi(ogId,oncelikliPaketId){
  const liste=S.ozelPaketler.filter(p=>p.ogrenciId===ogId&&ozelPaketAktifMi(p))
    .sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')||((a.olusturma||0)-(b.olusturma||0)));
  if(oncelikliPaketId){
    const i=liste.findIndex(p=>p.id===oncelikliPaketId);
    if(i>0){const[x]=liste.splice(i,1);liste.unshift(x);}
  }
  return liste;
}
function ozelDusumPlani(ogId,miktar,oncelikliPaketId){
  let kalanIs=miktar;
  const dusumler=[];
  for(const p of ozelPaketSirasi(ogId,oncelikliPaketId)){
    if(kalanIs<=0.0001)break;
    const bos=Math.round(ozelPaketKalan(p)*10)/10;
    const al=Math.min(bos,kalanIs);
    if(al>0){
      dusumler.push({paketId:p.id,saat:Math.round(al*10)/10});
      kalanIs=Math.round((kalanIs-al)*10)/10;
    }
  }
  return{dusumler,fazla:Math.max(0,Math.round(kalanIs*10)/10)};
}
// Yazmadan önce paketi sunucudan taze okur: ekrandaki kopya eskiyse (başka cihaz/ekran saat düştüyse)
// üzerine yazıp düşümü kaybetmeyi önler.
async function ozelPaketTazele(p){
  try{const d=await db.collection('ozelPaketler').doc(p.id).get();if(d.exists){const v=d.data();p.yapilanSaat=v.yapilanSaat;p.toplamSaat=v.toplamSaat;p.aktif=v.aktif;}}catch(e){}
  return p;
}
async function ozelDusumUygula(plan,sonDersTarihi){
  for(const d of plan.dusumler){
    const p=S.ozelPaketler.find(x=>x.id===d.paketId);
    if(!p)continue;
    await ozelPaketTazele(p);
    const toplamS=Number(p.toplamSaat)||0;
    const yeni=Math.round(Math.max(0,Math.min(toplamS,(Number(p.yapilanSaat)||0)+d.saat))*10)/10;
    const alanlar={yapilanSaat:yeni,aktif:yeni<toplamS};
    if(sonDersTarihi)alanlar.sonDersTarihi=sonDersTarihi;
    await db.collection('ozelPaketler').doc(p.id).update(alanlar);
    p.yapilanSaat=yeni;p.aktif=yeni<toplamS; // ekran poll'u beklemeden güncellensin
  }
}
// Silinen dersin hangi paketlere kaç saat geri vereceği
function ozelIadePlani(seans){
  if(Array.isArray(seans.dusumler))return seans.dusumler.filter(d=>d.saat>0);
  // Eski kayıt (dusumler yok): tek paketten düşülmüş. Gerçekten düşülen miktar,
  // paketin yapılan saatinden diğer derslerin düştüğü saatler çıkarılarak bulunur;
  // eski sürümde ders paket sonunda kırpıldığı için ders süresinden az olabilir.
  if(!seans.paketId)return[];
  const p=S.ozelPaketler.find(x=>x.id===seans.paketId);
  if(!p)return[];
  const digerleri=S.ozelSeanslar.filter(x=>x.id!==seans.id&&x.dusuldu).reduce((t,x)=>{
    if(Array.isArray(x.dusumler))return t+x.dusumler.filter(d=>d.paketId===p.id).reduce((a,d)=>a+d.saat,0);
    return x.paketId===p.id?t+(x.sure||1):t;
  },0);
  const katki=Math.max(0,Math.min(seans.sure||1,p.yapilanSaat-digerleri));
  return[{paketId:p.id,saat:Math.round(katki*10)/10}];
}
let _ozelKilitSon=0; // iade+silme sürerken otomatik onarım araya girip saati geri eklemesin
async function ozelIadeUygula(seans){
  _ozelKilitSon=Date.now()+25000;
  const plan=ozelIadePlani(seans);
  for(const d of plan){
    const p=S.ozelPaketler.find(x=>x.id===d.paketId);
    if(!p)continue;
    await ozelPaketTazele(p);
    const yeni=Math.round(Math.max(0,(Number(p.yapilanSaat)||0)-d.saat)*10)/10;
    const toplamS=Number(p.toplamSaat)||0;
    await db.collection('ozelPaketler').doc(p.id).update({yapilanSaat:yeni,aktif:yeni<toplamS});
    p.yapilanSaat=yeni;p.aktif=yeni<toplamS;
  }
  return plan;
}
// Eski kayıtlarda iade miktarı tahmindir; kullanıcıya haber ver
function ozelEskiIadeUyarisi(seans,plan){
  if(Array.isArray(seans.dusumler)||!plan.length)return;
  const toplam=plan.reduce((a,d)=>a+d.saat,0);
  showToast('Eski kayıt: '+fmtSaat(Math.round(toplam*10)/10)+' saat geri verildi. Yanlışsa paketi düzenleyip "Yapılan Saat"i düzelt.','success');
}
// Bir özel paketin AKTİF olup olmadığı kayıtlı "aktif" bayrağına değil saatlere bakılarak
// belirlenir (kalan saat > 0). Böylece bayrak bir şekilde bozulsa da (ör. 7/10 saati yapılmış
// paketin "aktif paket yok" görünmesi) ekran ve hesaplar doğru çalışır. Sayılar metin olarak
// kaydedilmişse de Number() ile sayıya çevrilir.
function ozelPaketKalan(p){return (Number(p.toplamSaat)||0)-(Number(p.yapilanSaat)||0);}
function ozelPaketAktifMi(p){return ozelPaketKalan(p)>0.0001;}
// ── Özel paket: parçalı ödeme ──────────────────────────────
// p.tutar = paketin toplam ücreti; p.odemeler = alınan ödemeler [{id,tarih,tutar,yontem}].
// Eski paketlerde odemeler yoktur: tutarın tamamı p.tarih'te alınmış sayılır.
function ozelPaketOdemeleri(p){
  if(Array.isArray(p.odemeler))return p.odemeler;
  return (Number(p.tutar)||0)>0?[{id:'legacy',tarih:p.tarih,tutar:Number(p.tutar)||0,yontem:p.yontem||'nakit'}]:[];
}
function ozelPaketOdenen(p){return ozelPaketOdemeleri(p).reduce((s,o)=>s+(Number(o.tutar)||0),0);}
function ozelPaketEksikTutar(p){return Math.max(0,(Number(p.tutar)||0)-ozelPaketOdenen(p));}
// Gelir/hakediş hesapları ödeme tarihine göre çalışır: her alınan ödeme kendi ayında bir kalem olur.
function ozelGelirKalemleri(){
  const r=[];
  S.ozelPaketler.forEach(p=>ozelPaketOdemeleri(p).forEach(o=>{
    const tutar=Number(o.tutar)||0;
    if(o.tarih&&tutar)r.push({...p,tarih:o.tarih,tutar,_odemeId:o.id});
  }));
  return r;
}
// ── Özel ders paketinde eğitmen payı (komisyon) ──
// Eğitmen kaydındaki ozelPayPct: eğitmenin özel ders paket tutarından aldığı % (stüdyo kalanı alır).
// Baş eğitmen her zaman %100. Yüzde girilmemiş (boş) eğitmen için pay hesaplanmaz (eski davranış).
function egOzelPayPct(e){
  if(!e)return null;
  if(e.basEgitmen)return 100;
  if(e.ozelPayPct===undefined||e.ozelPayPct===null||e.ozelPayPct==='')return null;
  const v=Number(e.ozelPayPct);
  return isFinite(v)?Math.max(0,Math.min(100,v)):null;
}
// Bir özel ders gelir kaleminin (ödeme) dağılımı: baş eğitmen varsa ona (%100), yoksa yüzdesi tanımlı ilk eğitmene
function ozelKalemKomisyon(p){
  const tutar=Number(p.tutar)||0;
  const egs=(p.egitmenIds||[]).map(id=>S.egitmenler.find(e=>e.id===id)).filter(Boolean);
  if(egs.find(e=>e.basEgitmen))return null; // baş eğitmen: mevcut mantık (kâr ona yazılır)
  const eg=egs.find(e=>egOzelPayPct(e)!==null);
  if(!eg)return null;
  const pct=egOzelPayPct(eg);
  const pay=Math.round(tutar*pct/100);
  return {egitmen:eg,pct,tutar,pay,studyo:tutar-pay};
}
// Bir ay için eğitmen bazlı komisyon toplamları: {egId:{egitmen,pct,tutar,pay,studyo}}
function ozelKomisyonAy(key){
  const m={};
  ozelGelirKalemleri().forEach(p=>{
    if(!p.tarih)return;
    const d=new Date(p.tarih+'T00:00:00');
    if(ayKey(d.getFullYear(),d.getMonth()+1)!==key)return;
    const k=ozelKalemKomisyon(p);if(!k)return;
    const g=m[k.egitmen.id]||(m[k.egitmen.id]={egitmen:k.egitmen,pct:k.pct,tutar:0,pay:0,studyo:0});
    g.tutar+=k.tutar;g.pay+=k.pay;g.studyo+=k.studyo;
  });
  return m;
}
function ozelKomisyonPayToplam(key){return Object.values(ozelKomisyonAy(key)).reduce((s,g)=>s+g.pay,0);}
function ooYeniId(){return 'od'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
let OO_PAKET=null,OO_EDIT=null;
function openOzelOdemeModal(paketId){OO_PAKET=paketId;OO_EDIT=null;ooCiz();openModal('m-ozel-odeme');}
function ooCiz(){
  const p=S.ozelPaketler.find(x=>x.id===OO_PAKET);if(!p)return;
  const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);
  const tl=n=>(Number(n)||0).toLocaleString(LC())+' ₺';
  const toplam=Number(p.tutar)||0,odenen=ozelPaketOdenen(p),eksik=Math.max(0,toplam-odenen);
  const yuzde=toplam>0?Math.min(100,Math.round(odenen/toplam*100)):100;
  document.getElementById('m-ozel-odeme-title').textContent='💰 '+(og?((og.ad||'')+' '+(og.soyad||'')).trim():'')+' · '+fmtSaat(p.toplamSaat)+' saatlik paket';
  baslikSigdir(document.getElementById('m-ozel-odeme-title'));
  document.getElementById('oo-ozet').innerHTML=`<div style="display:flex;gap:8px;">
      <div style="flex:1;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:9px 11px;"><div style="font-size:10px;color:var(--text3);text-transform:uppercase;">Paket</div><div style="font-weight:600;">${tl(toplam)}</div></div>
      <div style="flex:1;background:var(--greenbg);border:1px solid #34d39940;border-radius:var(--radius-sm);padding:9px 11px;"><div style="font-size:10px;color:var(--text3);text-transform:uppercase;">Ödenen</div><div style="font-weight:600;color:var(--green);">${tl(odenen)}</div></div>
      <div style="flex:1;background:${eksik>0?'var(--accentbg)':'var(--surface2)'};border:1px solid ${eksik>0?'#ff6b6b50':'var(--border)'};border-radius:var(--radius-sm);padding:9px 11px;"><div style="font-size:10px;color:var(--text3);text-transform:uppercase;">Kalan</div><div style="font-weight:600;color:${eksik>0?'var(--accent)':'var(--text2)'};">${tl(eksik)}</div></div>
    </div><div style="height:6px;border-radius:3px;margin-top:10px;background:linear-gradient(90deg,var(--green) ${yuzde}%,var(--accent) ${yuzde}%);"></div>`;
  const liste=[...ozelPaketOdemeleri(p)].sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||''));
  const yontemAd={nakit:'Nakit',kart:'Kart',havale:'Havale/EFT'};
  document.getElementById('oo-liste').innerHTML=liste.map(o=>`<div style="display:flex;align-items:center;gap:8px;padding:9px 11px;margin-bottom:6px;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);">
      <div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:600;">${tl(o.tutar)}</div><div style="font-size:11px;color:var(--text3);">${formatDateTamYil(o.tarih)} · ${yontemAd[o.yontem]||o.yontem||''}</div></div>
      <button class="btn btn-sm btn-ghost" style="padding:4px 9px;" onclick="ooDuzenle('${o.id}')">✎</button>
      <button class="btn btn-sm btn-danger" style="padding:4px 9px;" aria-label="İptal Et" onclick="ooSil('${o.id}')">✕</button></div>`).join('')||'<div style="font-size:13px;color:var(--text3);">Henüz ödeme yok.</div>';
  ooFormHazirla();
}
function ooFormHazirla(){
  const p=S.ozelPaketler.find(x=>x.id===OO_PAKET);if(!p)return;
  OO_EDIT=null;
  const eksik=ozelPaketEksikTutar(p);
  document.getElementById('oo-tutar').value=eksik>0?eksik:'';
  document.getElementById('oo-tarih').value=bugunTarih();
  document.getElementById('oo-yontem').value='nakit';
  document.getElementById('oo-form-baslik').textContent='Ödeme ekle';
  document.getElementById('oo-kaydet').textContent='＋ Ödeme ekle';
  document.getElementById('oo-iptal').style.display='none';
}
function ooDuzenle(id){
  const p=S.ozelPaketler.find(x=>x.id===OO_PAKET);if(!p)return;
  const o=ozelPaketOdemeleri(p).find(x=>x.id===id);if(!o)return;
  OO_EDIT=id;
  document.getElementById('oo-tutar').value=o.tutar;
  document.getElementById('oo-tarih').value=o.tarih||bugunTarih();
  document.getElementById('oo-yontem').value=o.yontem||'nakit';
  document.getElementById('oo-form-baslik').textContent='Ödemeyi düzenle';
  document.getElementById('oo-kaydet').textContent='✓ Kaydet';
  document.getElementById('oo-iptal').style.display='';
}
async function ooYazCekirdek(p,liste){
  const sirali=[...liste].sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||''));
  const temiz=liste.map(o=>({...o,id:o.id==='legacy'?ooYeniId():o.id}));
  await db.collection('ozelPaketler').doc(p.id).update({odemeler:temiz,tarih:sirali[0].tarih});
  p.odemeler=temiz;p.tarih=sirali[0].tarih;
  _poll('ozelPaketler');
}
function ooAdi(p){const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);return (og?(og.ad+' '+(og.soyad||'')).trim():'?');}
ONAY_ISLEM.ozel_odeme=async(a,ek)=>{
  const pd=await db.collection('ozelPaketler').doc(a.paketId).get();if(!pd.exists)throw new OnayGecersiz();
  const p={...pd.data(),id:a.paketId};
  const mevcut=ozelPaketOdemeleri(p).map(o=>({...o}));
  const eski=mevcut.find(o=>o.id===a.odemeId);if(!eski)throw new OnayGecersiz();
  const tl=n=>(Number(n)||0).toLocaleString('tr-TR')+' ₺';
  let liste,olay,extra;
  if(a.sil){
    liste=mevcut.filter(o=>o.id!==a.odemeId);
    if(!liste.length)throw new OnayGecersiz();
    olay='ozel_odeme_silindi';extra={ozet:tl(eski.tutar)+' · '+(eski.tarih?formatDate(eski.tarih):'—')+' · '+(eski.yontem||'—')};
  }else{
    liste=mevcut.map(o=>o.id===a.odemeId?{...o,...a.yeni}:o);
    olay='ozel_odeme_duzenlendi';extra={detay:a.farklar||[],paketId:a.paketId,odemeId:a.odemeId};
  }
  await ooYazCekirdek(p,liste);
  if(p.ogrenciId)await ogrenciOlayEkle(p.ogrenciId,null,null,olay,null,null,{...ek,...extra});
  const lp=S.ozelPaketler.find(x=>x.id===p.id);if(lp){lp.odemeler=p.odemeler;lp.tarih=p.tarih;}
};
async function ooYaz(p,liste){
  setSyncing(true);
  try{
    await ooYazCekirdek(p,liste);
    ooCiz();renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
async function ooKaydet(){
  const p=S.ozelPaketler.find(x=>x.id===OO_PAKET);if(!p)return;
  const tutar=parseFloat(document.getElementById('oo-tutar').value);
  const tarih=document.getElementById('oo-tarih').value,yontem=document.getElementById('oo-yontem').value;
  if(!(tutar>0)){alert('Tutar giriniz.');return;}
  if(!tarih){alert('Ödeme tarihini seçin.');return;}
  let liste=ozelPaketOdemeleri(p).map(o=>({...o}));
  const eskiOdeme=OO_EDIT?liste.find(o=>o.id===OO_EDIT):null;
  if(OO_EDIT)liste=liste.map(o=>o.id===OO_EDIT?{...o,tarih,tutar,yontem}:o);
  else liste.push({id:(window._ooSonId=ooYeniId()),tarih,tutar,yontem});
  const toplamOdenen=liste.reduce((s,o)=>s+(Number(o.tutar)||0),0),paketTutar=Number(p.tutar)||0;
  if(toplamOdenen>paketTutar&&!(await onayAsync('Toplam ödeme ('+toplamOdenen.toLocaleString(LC())+' ₺) paket tutarını ('+paketTutar.toLocaleString(LC())+' ₺) aşıyor. Yine de kaydedilsin mi?','Ödeme tutarı aşıyor')))return;
  if(OO_EDIT){
    // Özel ders ödemesi düzenleme: başka bir yöneticinin onayına gider
    const tl=n=>(Number(n)||0).toLocaleString(LC())+' ₺';
    const farklar=[];
    if((Number(eskiOdeme.tutar)||0)!==tutar)farklar.push({ad:t('onay_a_tutar'),eski:tl(eskiOdeme.tutar),yeni:tl(tutar)});
    if((eskiOdeme.tarih||'')!==tarih)farklar.push({ad:t('onay_a_tarih'),eski:eskiOdeme.tarih?formatDate(eskiOdeme.tarih):'—',yeni:formatDate(tarih)});
    if((eskiOdeme.yontem||'')!==yontem)farklar.push({ad:t('onay_a_yontem'),eski:eskiOdeme.yontem||'—',yeni:yontem});
    if(!farklar.length){showToast(t('onay_degisiklik_yok'),'error');return;}
    const eid=OO_EDIT,pid=p.id;
    const ok=await onayIste('ozel_odeme_duzenle',pid+':'+eid,ooAdi(p),[],farklar,{paketId:pid,odemeId:eid,yeni:{tarih,tutar,yontem},farklar});
    if(ok){OO_EDIT=null;ooCiz();}
    return;
  }
  await ooYaz(p,liste);
  if(p.ogrenciId)ogrenciOlayEkle(p.ogrenciId,null,null,'ozel_odeme_eklendi',null,null,{ozet:(Number(tutar)||0).toLocaleString('tr-TR')+' ₺ · '+formatDate(tarih)+' · '+yontem,odemeTarih:tarih,paketId:p.id,odemeId:window._ooSonId});
}
ONAY_ISLEM.ozel_odeme_duzenle=ONAY_ISLEM.ozel_odeme;ONAY_ISLEM.ozel_odeme_sil=ONAY_ISLEM.ozel_odeme;
function ooSil(id){
  const p=S.ozelPaketler.find(x=>x.id===OO_PAKET);if(!p)return;
  const liste=ozelPaketOdemeleri(p).filter(o=>o.id!==id);
  if(!liste.length){alert('Pakette en az bir ödeme olmalı. Ödemeyi düzenleyebilirsin; paketi tamamen kaldırmak için paketi sil.');return;}
  const silinecek=ozelPaketOdemeleri(p).find(o=>o.id===id);
  confirm_('Ödemeyi sil',onayMesaji('Bu ödeme kaydı silinecek ve gelirden düşecek.','ozel_odeme_sil'),async()=>{await onayIste('ozel_odeme_sil',p.id+':'+id,ooAdi(p),[(silinecek?(Number(silinecek.tutar)||0).toLocaleString(LC())+' ₺ · '+(silinecek.tarih?formatDate(silinecek.tarih):'—')+' · '+(silinecek.yontem||'—'):'')],[],{paketId:p.id,odemeId:id,sil:true});});
}
// Paketlerin kayıtlı "yapılan saat"i ile düşülmüş derslerin toplamını karşılaştırır.
// Kayıtlı saat dersler toplamından FAZLAYSA (çift düşme) tek tek sorup düzeltir.
// Özel paket saatleri denetimi: kayıtlı "yapılan saat" ile takvimde düşülmüş derslerin toplamı arasındaki FARKI olan TÜM paketleri
// tek ekranda listeler (yalnızca gösterir; düzeltme/seçim yok).
function ozelSaatFarklari(){
  const dusulen={};
  S.ozelSeanslar.filter(x=>x.dusuldu).forEach(x=>{
    if(Array.isArray(x.dusumler))x.dusumler.forEach(d=>{dusulen[d.paketId]=(dusulen[d.paketId]||0)+(Number(d.saat)||0);});
    else if(x.paketId)dusulen[x.paketId]=(dusulen[x.paketId]||0)+(Number(x.sure)||1);
  });
  return S.ozelPaketler.map(p=>{const b=Math.round((dusulen[p.id]||0)*100)/100,k=Math.round((Number(p.yapilanSaat)||0)*100)/100;return{p,kayitli:k,dusulen:b,fark:Math.round((k-b)*100)/100};})
    .filter(x=>x.dusulen>0&&Math.abs(x.fark)>0.01)
    .sort((a,b)=>Math.abs(b.fark)-Math.abs(a.fark));
}
function ozelSaatDenetimi(){yonetimSayfaAc(()=>openRaporSayfa('ozel-saat','ozel_saat_baslik',renderOzelSaatDenetim));}
function renderOzelSaatDenetim(){
  const el=document.getElementById('ozel-saat-content');if(!el)return;
  const sy=v=>String(Math.round(v*100)/100).replace('.',LANG==='tr'||LANG==='ru'?',':'.');
  const liste=ozelSaatFarklari();
  if(!liste.length){el.innerHTML='<div class="empty" style="padding:28px 0;"><div class="empty-icon">✓</div><div class="empty-text">'+L3('Tüm paketlerde kayıtlı saat, düşülen derslerle uyumlu.','All packages match: recorded hours equal the lessons deducted.','Во всех пакетах записанные часы совпадают со списанными занятиями.')+'</div></div>';return;}
  const fazla=liste.filter(x=>x.fark>0).length,eksik=liste.length-fazla;
  const ozet=L3(liste.length+' pakette fark var · '+fazla+' pakette kayıtlı saat fazla, '+eksik+' pakette eksik. Bu ekran yalnızca gösterir, hiçbir şeyi değiştirmez.',
    liste.length+' packages differ · recorded hours too high in '+fazla+', too low in '+eksik+'. This screen only displays; it changes nothing.',
    'Расхождения в '+liste.length+' пакетах · записано больше: '+fazla+', меньше: '+eksik+'. Экран только показывает, ничего не меняет.');
  const satir=(e,d,renk)=>'<div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;font-size:13px;"><span style="color:var(--text3);">'+e+'</span><span style="font-weight:600;'+(renk?'color:'+renk+';':'')+'">'+d+'</span></div>';
  el.innerHTML='<div style="font-size:12px;color:var(--text3);line-height:1.5;">'+ozet+'</div>'+liste.map(x=>{
    const p=x.p,og=S.ogrenciler.find(o=>o.id===p.ogrenciId);
    const ad=og?((og.ad||'')+' '+(og.soyad||'')).trim():'?';
    const eg=(p.egitmenIds||[]).map(id=>{const e=S.egitmenler.find(z=>z.id===id);return e?e.ad:null;}).filter(Boolean).join(' & ');
    const renk=x.fark>0?'var(--amber)':'var(--accent)';
    const farkM=(x.fark>0?'+':'−')+sy(Math.abs(x.fark))+' '+L3('saat','h','ч');
    return '<div class="card" style="padding:12px 14px;border-left:3px solid '+renk+';"><div style="font-size:15px;font-weight:700;">'+waHtmlEsc(ad)+'</div>'
      +'<div style="font-size:12px;color:var(--text3);margin:2px 0 6px;">'+L3(sy(Number(p.toplamSaat)||0)+' saatlik paket',sy(Number(p.toplamSaat)||0)+'-hour package','пакет на '+sy(Number(p.toplamSaat)||0)+' ч')+' · '+formatDateTamYil(p.tarih)+(eg?' · '+waHtmlEsc(eg):'')+'</div>'
      +satir(L3('Kayıtlı yapılan','Recorded as done','Записано как проведено'),sy(x.kayitli)+' '+L3('saat','h','ч'))
      +satir(L3('Düşülen derslerin toplamı','Sum of lessons deducted','Сумма списанных занятий'),sy(x.dusulen)+' '+L3('saat','h','ч'))
      +satir(L3('Fark (kayıtlı − düşülen)','Difference (recorded − deducted)','Разница (записано − списано)'),farkM,renk)
      +'</div>';
  }).join('');
}
// Kayıtlı bayrak saatlerle uyuşmuyorsa oturum başına bir kez düzeltir ve neyin düzeltildiğini gösterir.
let _ozelAktifOnarildi=false;
async function ozelPaketAktifOnar(){
  if(_ozelAktifOnarildi||PORTAL_OG_ID||!S.ozelPaketler.length||!yazabilir('ozel'))return;
  _ozelAktifOnarildi=true;
  const bozuklar=S.ozelPaketler.filter(p=>!!p.aktif!==ozelPaketAktifMi(p));
  if(!bozuklar.length)return;
  const satirlar=[];
  for(const p of bozuklar){
    const yeni=ozelPaketAktifMi(p);
    try{
      await db.collection('ozelPaketler').doc(p.id).update({aktif:yeni});
      p.aktif=yeni;
      const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);
      satirlar.push((og?((og.ad||'')+' '+(og.soyad||'')).trim():'?')+' · '+(Number(p.toplamSaat)||0)+' saatlik paket ('+(Number(p.yapilanSaat)||0)+' saat yapılmış) → '+(yeni?'aktif':'tamamlandı'));
    }catch(e){}
  }
  if(satirlar.length){_poll('ozelPaketler');alert('Özel ders paketlerinde "aktif" durumu saatlerle uyuşmuyordu, düzeltildi:\n\n'+satirlar.join('\n'));}
}
// Öğrencinin AKTİF paketlerinin kalan saatini eğitmen bazında toplayıp liste metni üretir.
// Aynı eğitmenin (veya aynı eğitmen grubunun) birden fazla aktif paketi varsa saatler toplanır;
// farklı eğitmenlerin paketleri ayrı ayrı yazılır. Aktif paket yoksa null döner.
function ozelKalanSaatMetni(paketler){
  const gruplar=new Map();
  paketler.filter(ozelPaketAktifMi).forEach(p=>{
    const ids=[...(p.egitmenIds||[])].sort();
    const adlar=ids.map(id=>{const e=S.egitmenler.find(x=>x.id===id);return e?e.ad:null;}).filter(Boolean);
    const key=ids.join('|');
    const g=gruplar.get(key)||{ad:adlar.join(' & '),saat:0,top:0};
    g.saat+=ozelPaketKalan(p);g.top+=Number(p.toplamSaat)||0;
    gruplar.set(key,g);
  });
  if(!gruplar.size)return null;
  const liste=[...gruplar.values()].map(g=>({ad:g.ad,saat:Math.round(g.saat*10)/10,top:Math.round(g.top*10)/10}));
  if(liste.length===1&&!liste[0].ad)return fmtSaat(liste[0].saat)+' / '+fmtSaat(liste[0].top)+' '+t('saat_kaldi');
  return liste.map(g=>(g.ad||'—')+': '+fmtSaat(g.saat)+' / '+fmtSaat(g.top)+' '+t('saat_kaldi')).join(' · ');
}
// Bir dersin belirli pakete düşen saati (ders listesinde göstermek için)
function ozelDersPaketSaati(seans,paketId){
  if(Array.isArray(seans.dusumler)){const d=seans.dusumler.find(x=>x.paketId===paketId);return d?d.saat:0;}
  return seans.sure||1;
}
async function osUygula(){
  const p=S.ozelPaketler.find(x=>x.id===CUR_OZEL_PAKET);if(!p||ozelPaketBittiEngel(p))return;
  const miktar=Math.abs(OS_VAL)||0;
  if(miktar<=0)return;
  const btn=document.getElementById('os-action-btn');if(btn)btn.disabled=true;
  if(OS_VAL<0){
    const kalanSimdi=Math.round((p.toplamSaat-p.yapilanSaat)*10)/10;
    if(kalanSimdi<=0){alert(t('paket_bitti_uyari'));if(btn)btn.disabled=false;return;}
    const tarih=document.getElementById('os-tarih').value;
    if(!tarih){alert('Dersin yapıldığı tarihi girin.');if(btn)btn.disabled=false;return;}
    let egitmenId=null;
    if(CUR_PAKET_EGITMENLER.length>=2){
      egitmenId=document.getElementById('os-egitmen').value;
      if(!egitmenId){alert('Dersi veren eğitmeni seçin.');if(btn)btn.disabled=false;return;}
    }else if(CUR_PAKET_EGITMENLER.length===1){
      egitmenId=CUR_PAKET_EGITMENLER[0].id;
    }
    // Ders seçili paketin kalan saatinden uzunsa kalan kısım öğrencinin diğer paketinden düşülür
    const plan=ozelDusumPlani(p.ogrenciId,miktar,p.id);
    setSyncing(true);
    await ozelDusumUygula(plan,tarih);
    try{await db.collection('ozelSeanslar').add({ogrenciId:p.ogrenciId,paketId:p.id,egitmenId:egitmenId||null,tarih,saat:null,sure:miktar,olusturma:Date.now(),kaynak:'paket',dusuldu:true,dusumler:plan.dusumler,...(plan.fazla>0?{fazla:plan.fazla}:{})});}catch(e){}
    _poll('ozelPaketler');_poll('ozelSeanslar');setSyncing(false);
    if(plan.fazla>0)alert('Dikkat: '+fmtSaat(plan.fazla)+' saat için öğrencinin hiçbir paketinde kalan saat yok, bu kısım hiçbir paketten düşülmedi.');
  }else{
    const yeniToplam=Math.round(((Number(p.toplamSaat)||0)+miktar)*10)/10;
    setSyncing(true);
    await db.collection('ozelPaketler').doc(CUR_OZEL_PAKET).update({toplamSaat:yeniToplam,aktif:true,saatGecmis:p.saatGecmis=ozelSaatIz(p,'toplam',miktar)});
    await ozelPaketDuzenIzi(p,ozelPaketFarklar({toplamSaat:yeniToplam-miktar},{toplamSaat:yeniToplam}));
    _poll('ozelPaketler');setSyncing(false);
  }
  setTimeout(()=>{const x=S.ozelPaketler.find(z=>z.id===CUR_OZEL_PAKET);if(x&&!ozelPaketAktifMi(x))closeModal('m-ozel-saat');else openOzelSaatModal(CUR_OZEL_PAKET);},300);
}
// Paket yalnızca hiç başlamamışsa silinebilir: saat düşülmemiş ve düşülmüş ders yok.
function ozelPaketSilinebilir(p){
  if((Number(p.yapilanSaat)||0)>0.0001)return false;
  return !S.ozelSeanslar.some(s=>s.dusuldu&&(s.paketId===p.id||(Array.isArray(s.dusumler)&&s.dusumler.some(d=>d.paketId===p.id&&(Number(d.saat)||0)>0))));
}
async function silOzelPaket(id){
  const p=S.ozelPaketler.find(x=>x.id===id);if(!p)return;
  if(!ozelPaketSilinebilir(p)){showToast('Başlamış veya tamamlanmış paket silinemez','error');return;}
  const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);
  const ad=og?(og.ad+' '+(og.soyad||'')).trim():'?';
  confirm_(t('paketi_sil'),onayMesaji(t('paket_sil_aciklama'),'ozel_paket_sil'),async()=>{
    const ok=await onayIste('ozel_paket_sil',id,ad+' · '+(Number(p.tutar)||0).toLocaleString(LC())+' ₺',[S.ozelSeanslar.filter(s=>s.paketId===id).length+' ders kaydı da silinecek'],[],{id});
    if(ok){closeModal('m-ozel-saat');}
  });
}
ONAY_ISLEM.ozel_paket_sil=async(a,ek)=>{
  const id=a.id;
  const pd=await db.collection('ozelPaketler').doc(id).get();if(!pd.exists)throw new OnayGecersiz();
  const p={...pd.data(),id};
  const ilgiliSeanslar=S.ozelSeanslar.filter(s=>s.paketId===id);
  if(!ozelPaketSilinebilir(p))throw new OnayGecersiz();
  // Silinen derslerin başka pakete taşan kısmı varsa o paketlere geri verilir
  for(const s of ilgiliSeanslar){
    if(s.dusuldu&&Array.isArray(s.dusumler)){
      const digerleri=s.dusumler.filter(d=>d.paketId!==id);
      if(digerleri.length)await ozelIadeUygula({...s,dusumler:digerleri});
    }
  }
  if(ilgiliSeanslar.length){
    const batch=db.batch();
    ilgiliSeanslar.forEach(s=>batch.delete(db.collection('ozelSeanslar').doc(s.id)));
    await batch.commit();
  }
  await db.collection('ozelPaketler').doc(id).delete();
  if(p.ogrenciId)await ogrenciOlayEkle(p.ogrenciId,null,null,'ozel_paket_silindi',null,null,{...ek,ozet:(Number(p.tutar)||0).toLocaleString('tr-TR')+' ₺ · '+ilgiliSeanslar.length+' ders kaydı'});
  _poll('ozelPaketler');_poll('ozelSeanslar');
};

// ── ÖZEL DERS HAFTALIK TAKVİM ──────────────────────────
function otGetMonday(d){const x=new Date(d);const day=x.getDay();const diff=(day===0?-6:1-day);x.setDate(x.getDate()+diff);x.setHours(0,0,0,0);return x;}
let OT_WEEK_START=otGetMonday(simdikiZaman());
function otTarihStr(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function otHaftaDegistir(dir){OT_WEEK_START=new Date(OT_WEEK_START.getTime()+dir*7*86400000);renderOzelTakvim();}
// Özel Dersler sayfası iki sekmeli: Haftalık Takvim (varsayılan, her açılışta) ve Öğrenciler listesi.
// Arama çubuğu ve "Yeni Özel Ders" butonu iki sekmede de yerinde kalır.
let OZEL_SEKME='takvim';
let OT_EGITMEN='hepsi',OT_STUDYO='hepsi';
function otStudyoSec(v){OT_STUDYO=v;renderOzelTakvim();}
function otEgitmenSec(v){OT_EGITMEN=v;renderOzelTakvim();}
function ozelSekme(k,haftaSifirla){
  OZEL_SEKME=k;
  const tk=k==='takvim';
  {const es=document.getElementById('ot-egitmen-sel');if(es)es.style.display=tk?'':'none';}
  {const k=document.getElementById('ozel-og-eg-kutu');if(k&&tk)k.style.display='none';}
  const l=document.getElementById('ozel-list'),b=document.getElementById('ozel-takvim-blok');
  if(l)l.style.display=tk?'none':'';
  if(b)b.style.display=tk?'':'none';
  const bl=document.getElementById('ozsek-liste'),bt=document.getElementById('ozsek-takvim');
  if(bl)bl.classList.toggle('active',!tk);
  if(bt)bt.classList.toggle('active',tk);
  if(tk){
    if(haftaSifirla)OT_WEEK_START=otGetMonday(simdikiZaman());
    renderOzelTakvim();otBugunuGoster();
  }else renderOzel();
}
// Takvim yatay kaydırılabilir: açılınca bugünün sütunu görünür olsun (Pazartesi başta, Pazar sonda kalır)
let OT_BUGUN_BEKLE=false;
function otKaydirIpucu(kap){
  let ip=document.getElementById('ot-kaydir-ipucu');
  if(!ip){ip=document.createElement('div');ip.id='ot-kaydir-ipucu';ip.style.cssText='display:none;font-size:11px;color:var(--text3);text-align:center;margin:4px 0;';
    ip.textContent=(L3('‹ Önceki günler için sağa kaydır','‹ Swipe right to see earlier days','‹ Проведите вправо, чтобы увидеть предыдущие дни'));
    const lb=document.getElementById('ot-hafta-label');const sat=lb&&lb.parentNode;if(sat&&sat.parentNode)sat.parentNode.insertBefore(ip,sat.nextSibling);}
  if(!kap._ipucuDinle){kap._ipucuDinle=true;kap.addEventListener('scroll',()=>otKaydirIpucu(kap),{passive:true});}
  ip.style.display='none'; // ipucu yazısı kaldırıldı (altındaki tablolar yer değiştiriyordu)
}
// 'Bugün' düğmesi: bugünün haftasındaysak takvim yeniden çizilmez, yalnızca bugünün sütununa kaydırılır; başka haftadaysak o haftaya dönülür (yeniden çizim)
function otBugunGit(){
  const bu=otGetMonday(simdikiZaman());
  const kap=document.querySelector('#ozel-takvim-blok .yatay-kaydirma-alani');
  const h=document.querySelectorAll('#ot-grid .ot-gun-header')[(simdikiZaman().getDay()+6)%7];
  if(OZEL_SEKME==='takvim'&&OT_WEEK_START.getTime()===bu.getTime()&&kap&&h){
    const x=Math.max(0,h.offsetLeft-44);
    try{kap.scrollTo({left:x,behavior:'smooth'});}catch(e){kap.scrollLeft=x;}
    return;
  }
  ozelSekme('takvim',true);
}
function otBugunuGoster(){
  const kap=document.querySelector('#ozel-takvim-blok .yatay-kaydirma-alani');
  if(!kap)return;
  OT_BUGUN_BEKLE=true;
  const dene=()=>{
    const basliklar=document.querySelectorAll('#ot-grid .ot-gun-header');
    if(!basliklar.length)return;
    const idx=(simdikiZaman().getDay()+6)%7; // Pzt=0 ... Paz=6
    const h=basliklar[idx];if(!h)return;
    kap.scrollLeft=Math.max(0,h.offsetLeft-44);otKaydirIpucu(kap);
  };
  dene();requestAnimationFrame(dene);
  [250,600,1200].forEach(t=>setTimeout(dene,t)); // sayfa geçişi / veri yüklemesi sonrası da bugün solda kalsın
  setTimeout(()=>{OT_BUGUN_BEKLE=false;},1300);
}
// Özel ders takvimi blok rengi: kadın pembe, erkek mavi, asistan turuncu (eğitmen rengi sol şeritte gösterilir)
function otCinsiyetRenk(og){
  if(!og)return '#5c5a78';
  if(og._egitmen)return '#a78bfa';
  if(og.asistan)return '#fb923c';
  if(og.cinsiyet==='e')return '#60a5fa';
  if(og.cinsiyet==='k')return '#f472b6';
  return '#9a98b8';
}
function egitmenRenk(id){
  if(!id)return '#5c5a78';
  const idx=S.egitmenler.findIndex(e=>e.id===id);
  if(idx>=0&&/^can(\s|$)/i.test((S.egitmenler[idx].ad||'').trim()))return '#ffffff'; // Can: parlak beyaz
  return OT_EGITMEN_PALET[(idx<0?0:idx)%OT_EGITMEN_PALET.length];
}
// Eğitmen renkleri: cinsiyet renklerinden (pembe/mavi/turuncu) uzak tonlar
const OT_EGITMEN_PALET=['#22c55e','#a855f7','#0d9488','#64748b','#84cc16','#dc2626']; // sarı/turuncu/kırmızıya yakın tonlar yok (asistan turuncu)
const OT_GUN_ADLARI_MAP={
  tr:['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'],
  en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
  ru:['Вс','Пн','Вт','Ср','Чт','Пт','Сб'],
};
function OT_GUN_ADLARI_F(){return OT_GUN_ADLARI_MAP[LANG]||OT_GUN_ADLARI_MAP.tr;}
const OT_BASLANGIC=9, OT_BITIS=22; // 09:00 - 22:00
const OT_TOPLAM_SLOT=(OT_BITIS-OT_BASLANGIC)*2; // yarım saatlik slot sayısı

function otSlotIndex(saatStr){
  const parts=(saatStr||'').split(':');
  const h=parseInt(parts[0]),m=parseInt(parts[1]||'0');
  if(isNaN(h))return null;
  return Math.round(((h*60+m)-(OT_BASLANGIC*60))/30);
}
// Uzun isim dar blokta stüdyo rozetinin altına taşmasın: puntoyu küçült, rozetin altından başlat
function otAdStil(ad,kolon){
  const k=Math.max(1,kolon||1),enUzunKelime=Math.max(0,...(ad||'').split(/\s+/).map(x=>x.length));
  const u=Math.max((ad||'').length*k,enUzunKelime*k*1.6);
  if(u<=9)return '';
  const f=u>30?6.5:u>22?7.5:8.5;
  return ` style="font-size:${f}px;padding-top:12px;line-height:1.1;"`;
}
// Zorunlu alan eksikse pop-up yok: eksik alan kızarıp parlar, altta yazı çıkar
function eksikTemizle(modalId){
  const m=document.getElementById(modalId);if(!m)return;
  m.querySelectorAll('.eksik-alan').forEach(e=>e.classList.remove('eksik-alan'));
  const h=m.querySelector('.eksik-mesaj');if(h)h.style.display='none';
}
function eksikGoster(modalId,idler,mesaj){
  const m=document.getElementById(modalId);if(!m)return;
  eksikTemizle(modalId);
  idler.forEach(id=>{const e=document.getElementById(id);if(e)e.classList.add('eksik-alan');});
  let h=m.querySelector('.eksik-mesaj');
  if(!h){h=document.createElement('div');h.className='eksik-mesaj';const fa=m.querySelector('.form-actions');if(fa)fa.parentNode.insertBefore(h,fa);else m.querySelector('.sheet').appendChild(h);}
  h.textContent=mesaj||'Zorunlu alanları doldurun';h.style.display='block';
  const ilk=document.getElementById(idler[0]);if(ilk&&ilk.scrollIntoView)ilk.scrollIntoView({block:'center',behavior:'smooth'});
}
function dpEksikTemizle(){eksikTemizle('m-ders-planla');}
function dpEksikGoster(idler,mesaj){eksikGoster('m-ders-planla',idler,mesaj||'Zorunlu alanları seçiniz');}
function eksikAlanDegisti(e){
  const t=e.target;if(!t||!t.closest)return;
  const m=t.closest('.overlay');if(!m||!m.querySelector('.eksik-alan'))return;
  if(e.type==='click'){
    if(t.closest('.seg-btn')){m.querySelectorAll('#seg-k,#seg-e').forEach(x=>x.classList.remove('eksik-alan'));}
    if(t.closest('.ay-btn')){const g=m.querySelector('#od-ay-grid');if(g)g.classList.remove('eksik-alan');}
  }else if(t.classList&&(t.tagName==='INPUT'||t.tagName==='SELECT'||t.tagName==='TEXTAREA')){
    if(t.id==='dp-ogrenci'||t.id==='dp-ogrenci-eg'){if(t.value)m.querySelectorAll('#dp-ogrenci,#dp-ogrenci-eg').forEach(x=>x.classList.remove('eksik-alan'));}
    else if(t.id==='og-tel-ulke'||t.id==='og-tel-numara'){if(t.value)m.querySelectorAll('#og-tel-ulke,#og-tel-numara').forEach(x=>x.classList.remove('eksik-alan'));}
    else if(t.value!=='')t.classList.remove('eksik-alan');
  }
  if(!m.querySelector('.eksik-alan')){const h=m.querySelector('.eksik-mesaj');if(h)h.style.display='none';}
}
['input','change','click'].forEach(ev=>document.addEventListener(ev,eksikAlanDegisti,true));
function otSureSlot(sure){return Math.max(1,Math.round((sure||1)/0.5));}
function saatFromSlot(slotIdx){
  const dk=OT_BASLANGIC*60+slotIdx*30;
  return String(Math.floor(dk/60)).padStart(2,'0')+':'+String(dk%60).padStart(2,'0');
}
let OT_LP_TIMER=null,OT_LP_TETIKLENDI=false;
function otLpBaslat(tarih,saat){
  OT_LP_TETIKLENDI=false;
  clearTimeout(OT_LP_TIMER);
  OT_LP_TIMER=setTimeout(()=>{
    OT_LP_TETIKLENDI=true;
    if(navigator.vibrate)try{navigator.vibrate(15);}catch(e){}
    otHucreTikla(tarih,saat);
  },480);
}
function otLpBitir(){clearTimeout(OT_LP_TIMER);}

function renderOzelTakvim(){
  const gridEl=document.getElementById('ot-grid');
  if(!gridEl)return;
  if(!PORTAL_OG_ID)otOtoDusKontrol();
  const labelEl=document.getElementById('ot-hafta-label');
  const legendEl=document.getElementById('ot-legend');
  const gunler=Array.from({length:7},(_,i)=>new Date(OT_WEEK_START.getTime()+i*86400000));
  const ilkGun=gunler[0],sonGun=gunler[6];
  const gunAy=(d)=>d.toLocaleDateString(LC(),{day:'numeric',month:'long'}); // uzun ay adı, dile uygun çekim (ноября)
  labelEl.textContent=`${gunAy(ilkGun)} – ${gunAy(sonGun)}`;

  // Eğitmen seçim kutusu (Tüm eğitmenler / tek eğitmen)
  if(OT_EGITMEN!=='hepsi'&&!S.egitmenler.some(e=>e.id===OT_EGITMEN))OT_EGITMEN='hepsi';
  {const es=document.getElementById('ot-egitmen-sel');
   if(es){es.innerHTML='<option value="hepsi">'+(L3('Tüm eğitmenler','All instructors','Все преподаватели'))+'</option>'+[...S.egitmenler].sort((a,b)=>(a.ad||'').localeCompare(b.ad||'','tr')).map(e=>`<option value="${e.id}">${e.ad}</option>`).join('');es.value=OT_EGITMEN;}}
  {const ss=document.getElementById('ot-studyo-sel');
   if(ss){if(OT_STUDYO!=='hepsi'&&!studyoTumListe().some(x=>String(x.id)===String(OT_STUDYO)))OT_STUDYO='hepsi';ss.innerHTML=studyoSecenekleri('<option value="hepsi">'+(LANG==='en'?(innerWidth<420?'Studios':'All studios'):LANG==='ru'?(innerWidth<420?'Студии':'Все студии'):(innerWidth<420?'Stüdyolar':'Tüm stüdyolar'))+'</option>');ss.value=String(OT_STUDYO);}}
  // Renk boncukları: blok rengi cinsiyeti/asistanı gösterir
  legendEl.innerHTML=[['#f472b6',t('ot_kadin')],['#60a5fa',t('ot_erkek')],['#fb923c',t('ot_asistan')],['#a78bfa',t('egitmen')+' ★']].map(x=>'<span class="ot-legend-item"><span class="ot-legend-dot" style="background:'+x[0]+';color:'+x[0]+';"></span>'+x[1]+'</span>').join('');

  // Başlık satırı
  let html=`<div class="ot-kose">${t('x_saat')}</div>`;
  gunler.forEach((d,i)=>{
    const bugun=otTarihStr(d)===otTarihStr(simdikiZaman());
    html+=`<div class="ot-gun-header${bugun?' ot-bugun':''}" style="grid-column:${i+2};grid-row:1;">${OT_GUN_ADLARI_F()[d.getDay()]}<div class="ot-gun-num" style="${bugun?'color:var(--accent);':''}">${d.getDate()}</div></div>`;
  });

  // Saat etiketleri (her tam saatte, 2 slot yüksekliğinde)
  for(let saat=OT_BASLANGIC;saat<OT_BITIS;saat++){
    const slotIdx=(saat-OT_BASLANGIC)*2;
    html+=`<div class="ot-saat-label" style="grid-column:1;grid-row:${slotIdx+2} / span 2;">${String(saat).padStart(2,'0')}:00</div>`;
  }

  // Arka plan hücreleri (tıklanabilir, yarım saatlik)
  for(let slot=0;slot<OT_TOPLAM_SLOT;slot++){
    const saatDk=OT_BASLANGIC*60+slot*30;
    const saatStr=String(Math.floor(saatDk/60)).padStart(2,'0')+':'+String(saatDk%60).padStart(2,'0');
    gunler.forEach((d,i)=>{
      const tarih=otTarihStr(d);
      html+=`<div class="ot-hucre${slot%2===0?' ot-saat-cizgi':''}${tarih===otTarihStr(simdikiZaman())?' ot-bugun':''}" style="grid-column:${i+2};grid-row:${slot+2};" onclick="otHucreTikla('${tarih}','${saatStr}')"></div>`;
    });
  }

  // Ders blokları — süreye göre dolu, çakışanlar yan yana
  gunler.forEach((d,dayIdx)=>{
    const tarih=otTarihStr(d);
    let seanslar=S.ozelSeanslar.filter(s=>s.tarih===tarih&&s.saat!=null&&otSlotIndex(s.saat)!==null&&(OT_EGITMEN==='hepsi'||s.egitmenId===OT_EGITMEN)&&(OT_STUDYO==='hepsi'||String(s.studyo||1)===String(OT_STUDYO)))
      .map(s=>({...s,_start:otSlotIndex(s.saat),_span:otSureSlot(s.sure)}))
      .filter(s=>s._start>=0&&s._start<OT_TOPLAM_SLOT)
      .sort((a,b)=>a._start-b._start);
    // Çakışan dersleri kolonlara ayır (yan yana göstermek için)
    const kolonBitis=[];
    seanslar.forEach(s=>{
      let atandi=false;
      for(let k=0;k<kolonBitis.length;k++){
        if(kolonBitis[k]<=s._start){s._kol=k;kolonBitis[k]=s._start+s._span;atandi=true;break;}
      }
      if(!atandi){s._kol=kolonBitis.length;kolonBitis.push(s._start+s._span);}
    });
    const toplamKolon=Math.max(1,kolonBitis.length);
    const REZERV_YUZDE=28; // hücrenin bir kısmı her zaman boş/tıklanabilir kalsın — yeni ders eklenebilsin diye
    seanslar.forEach(s=>{
      const og=seansKisi(s.ogrenciId);
      const genislikYuzde=(100-REZERV_YUZDE)/toplamKolon;
      const solYuzde=genislikYuzde*s._kol;
      const span=Math.min(s._span,OT_TOPLAM_SLOT-s._start);
      const etiket=(og?og.ad+' '+(og.soyad||''):'')+' · '+s.saat+' · '+fmtSaat(s.sure||1)+' saat · '+studyoAd(s.studyo||1)+(s.dusuldu?' · düşüldü':'');
      const adSoyad=og?(og.ad+' '+(og.soyad||'')).trim():'';
      html+=`<div class="ot-block" style="grid-column:${dayIdx+2};grid-row:${s._start+2} / span ${span};left:${solYuzde}%;width:${genislikYuzde}%;background:${otCinsiyetRenk(og)};box-shadow:inset 5px 0 0 ${egitmenRenk(s.egitmenId)};${s.dusuldu?'opacity:.55;':''}"
        onmousedown="otLpBaslat('${tarih}','${s.saat}')" onmouseup="otLpBitir()" onmouseleave="otLpBitir()"
        ontouchstart="otLpBaslat('${tarih}','${s.saat}')" ontouchend="otLpBitir()" ontouchmove="otLpBitir()"
        onclick="event.stopPropagation();if(!OT_LP_TETIKLENDI)otSeansDetay('${s.id}')"
        title="${etiket} — uzun basarak bu saate yeni ders ekleyebilirsiniz">
        <span class="ot-block-studyo" style="background:${studyoRenk(s.studyo||1)};color:#0d0d14;box-shadow:0 0 0 1px #0d0d14;">${studyoKisa(s.studyo||1)}</span><span class="ot-block-adsoyad"${otAdStil(adSoyad,toplamKolon)}>${adSoyad}</span>
      </div>`;
    });
    // Dolu saatlere de yeni ders ekleyebilmek için, boş bırakılan kenar şeride
    // küçük bir "+" ipucu — her benzersiz başlangıç saatinde bir kez
    // "+" butonu dersin süresi boyunca uzar (sonraki başlangıç saatine kadar; üst üste binmesin)
    const baslangiclar=[...new Set(seanslar.map(x=>x._start))].sort((a,b)=>a-b);
    baslangiclar.forEach((bas,i)=>{
      const ayni=seanslar.filter(x=>x._start===bas);
      let span=Math.max(...ayni.map(x=>x._span));
      const sonraki=baslangiclar[i+1];
      if(sonraki!=null)span=Math.min(span,sonraki-bas);
      span=Math.max(1,Math.min(span,OT_TOPLAM_SLOT-bas));
      html+=`<div class="ot-ekle-ipucu" style="grid-column:${dayIdx+2};grid-row:${bas+2} / span ${span};margin-left:auto;width:${REZERV_YUZDE}%;" onclick="event.stopPropagation();otHucreTikla('${tarih}','${saatFromSlot(bas)}')" title="Bu saate başka bir ders ekle">+</div>`;
    });
  });

  const _kap0=document.querySelector('#ozel-takvim-blok .yatay-kaydirma-alani');const _sl0=_kap0?_kap0.scrollLeft:0;
  gridEl.innerHTML=`<div class="ot-grid" style="grid-template-rows:auto repeat(${OT_TOPLAM_SLOT},20px);">${html}</div>`;
  if(_kap0&&_sl0>0&&!OT_BUGUN_BEKLE)_kap0.scrollLeft=_sl0; // veri yenilenince kaydırma konumu sıfırlanmasın
}

let DP_TARIH=null,EDIT_DERS_PLAN=null;
function otHucreTikla(tarih,saat){
  DP_TARIH=tarih;EDIT_DERS_PLAN=null;dpEksikTemizle();
  document.getElementById('dp-egitmen-select').innerHTML=''; // eğitmen boş başlar, dpOgrenciChange seçenekleri kurar
  dpOgrenciListele('');dpEgitmenCombo('');
  dpOgrenciChange();
  document.getElementById('dp-paket-uyari').style.display='none';
  document.getElementById('dp-saat').value=saat;
  document.getElementById('dp-sure').value='1';
  document.getElementById('dp-studyo').innerHTML='<option value="">'+t('secin')+'</option>'+studyoSecenekleri();document.getElementById('dp-studyo').value=''; // boş gelir, dersi giren seçer
  const dObj=new Date(tarih+'T00:00:00');
  document.getElementById('m-ders-planla-title').textContent=`Ders Planla — ${dObj.toLocaleDateString(LC(),{weekday:'long'})} ${dObj.getDate()} ${dObj.toLocaleDateString(LC(),{month:'long'})}`;baslikSigdir(document.getElementById('m-ders-planla-title'));
  openModal('m-ders-planla');
}
function dpAktifPaket(ogId){
  // Saati kalan paketlerden en eskisi (düşme sırasıyla aynı)
  return S.ozelPaketler.filter(p=>p.ogrenciId===ogId&&ozelPaketAktifMi(p))
    .sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')||((a.olusturma||0)-(b.olusturma||0)))[0];
}
// Eğitmen seçiliyse öğrenci listesi o eğitmenin öğrencileriyle sınırlanır (aktif paketi o eğitmeni içerenler + asistanlar)
function dpOgrenciListele(secili){
  const el=document.getElementById('dp-ogrenci');if(!el)return;
  const egId=(document.getElementById('dp-egitmen-select')||{}).value||'';
  let liste=[...dpOgrenciSecenekleri()];
  if(egId)liste=liste.filter(o=>{
    if(o.asistan)return true; // asistan her eğitmenden ders alabilir
    const ap=dpAktifPaket(o.id);
    if(ap)return (ap.egitmenIds||[]).includes(egId);
    return S.ozelPaketler.some(p=>p.ogrenciId===o.id&&(p.egitmenIds||[]).includes(egId));
  });
  liste.sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'));
  const bosYazi=(egId&&!liste.length)?L3('Bu eğitmenin öğrencisi yok','No students for this instructor','У этого преподавателя нет учеников'):t('secin');
  el.innerHTML='<option value="">'+bosYazi+'</option>'+liste.map(o=>`<option value="${o.id}">${o.ad} ${o.soyad||''}${o.asistan?' 🤝':''}</option>`).join('');
  el.value=liste.some(o=>o.id===secili)?secili:'';
}
function dpEgitmenSecildi(){
  const egId=document.getElementById('dp-egitmen-select').value;
  dpOgrenciListele(document.getElementById('dp-ogrenci').value); // listede kalmayan öğrenci seçimden düşer
  const ge=document.getElementById('dp-ogrenci-eg');
  if(egId&&ge&&ge.value==='eg:'+egId)ge.value=''; // eğitmen kendi kendine ders veremez
  dpEgitmenCombo(ge?ge.value:'');
  dpOgrenciChange();
}
function dpOgrenciChange(){
  const ogId=dpKisiId();
  const og=seansKisi(ogId);
  const uyari=document.getElementById('dp-paket-uyari');
  const paket=og?dpAktifPaket(ogId):null;
  const asistanMi=ogAsistanMi(og);
  // Asistanın paketi yoktur: eğitmen tüm eğitmenlerden seçilir
  const paketEgitmenler=(asistanMi?egSecilir():(paket&&paket.egitmenIds||[]).map(id=>S.egitmenler.find(e=>e.id===id)).filter(Boolean)).filter(e=>'eg:'+e.id!==ogId); // eğitmen kendi kendine ders veremez
  // Eğitmen seçici: öğrenci seçilince eğitmeni otomatik atanır (tek eğitmen), birden çoksa mevcut seçim korunur
  const sel=document.getElementById('dp-egitmen-select');
  const onceki=sel.value;
  const atanmamis=!!og&&!asistanMi&&paketEgitmenler.length===0;
  sel.innerHTML='<option value="">'+(atanmamis?L3('— Eğitmen atanmamış —','— No instructor assigned —','— Преподаватель не назначен —'):t('secin'))+'</option>'+egSecilir((paket&&paket.egitmenIds)||[]).filter(e=>'eg:'+e.id!==ogId).map(e=>`<option value="${e.id}">${e.ad}</option>`).join('');
  let yeni=onceki;
  if(og&&!asistanMi){
    if(paketEgitmenler.length===1)yeni=paketEgitmenler[0].id;
    else if(paketEgitmenler.length>=2){if(!paketEgitmenler.some(e=>e.id===onceki))yeni='';}
    else yeni='';
  }else if(og&&asistanMi&&S.egitmenler.length===1)yeni=S.egitmenler.filter(e=>'eg:'+e.id!==ogId)[0]?.id||'';
  sel.value=[...sel.options].some(o=>o.value===yeni)?yeni:'';
  dpEgitmenCombo(document.getElementById('dp-ogrenci-eg').value); // seçilen eğitmen ders alan listesinden düşer
  const paketVarMi=!!paket||asistanMi;
  uyari.style.display=(og&&!paket&&!asistanMi)?'block':'none';
  const saveBtn=document.getElementById('btn-save-dp');
  if(saveBtn)saveBtn.disabled=!!(og&&!paketVarMi);
}
async function saveDersPlan(){
  const ogId=dpKisiId();
  const og=seansKisi(ogId);
  const saat=document.getElementById('dp-saat').value;
  const sure=parseFloat(document.getElementById('dp-sure').value);
  const studyo=dpStudyoDeger();
  const eksik=[];
  if(!ogId)eksik.push('dp-ogrenci','dp-ogrenci-eg');
  if(!saat)eksik.push('dp-saat');
  if(!studyo)eksik.push('dp-studyo');
  const asistanMi=ogAsistanMi(og);
  const paket=asistanMi?null:dpAktifPaket(ogId);
  if(ogId&&!paket&&!asistanMi){dpEksikGoster(['dp-ogrenci'],t('aktif_paket_olmadan_ders_engel'));return;}
  const paketEgitmenler=(asistanMi?egSecilir():(paket&&paket.egitmenIds||[]).map(id=>S.egitmenler.find(e=>e.id===id)).filter(Boolean)).filter(e=>'eg:'+e.id!==ogId); // eğitmen kendi kendine ders veremez
  let egitmenId=null;
  if(paketEgitmenler.length>=2){
    egitmenId=document.getElementById('dp-egitmen-select').value;
    if(!egitmenId||!paketEgitmenler.some(e=>e.id===egitmenId))eksik.push('dp-egitmen-select');
  }else if(paketEgitmenler.length===1){
    egitmenId=paketEgitmenler[0].id;
  }else{
    egitmenId=null;
  }
  if(eksik.length){dpEksikGoster(eksik);return;}
  dpEksikTemizle();
  // Aynı gün, aynı stüdyoda saat aralığı çakışan başka ders varsa (hangi eğitmen olursa olsun) kayıt engellenir
  {
    const dk=x=>{const m=/^(\d{1,2}):(\d{2})/.exec(x||'');return m?(+m[1])*60+(+m[2]):null;};
    const bas=dk(saat),bit=bas+Math.round((sure||1)*60);
    const cakisan=S.ozelSeanslar.filter(x=>x.id!==EDIT_DERS_PLAN&&x.tarih===DP_TARIH&&x.saat!=null&&String(x.studyo||1)===String(studyo)&&(()=>{const b0=dk(x.saat);if(b0==null)return false;const b1=b0+Math.round((x.sure||1)*60);return bas<b1&&b0<bit;})());
    if(cakisan.length){
      const fmtDk=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
      const satirlar=cakisan.map(x=>{const eg=S.egitmenler.find(e=>e.id===x.egitmenId);const b0=dk(x.saat),b1=b0+Math.round((x.sure||1)*60);return (eg?eg.ad:'Eğitmen atanmamış')+' ('+fmtDk(b0)+'–'+fmtDk(b1)+')';});
      dpEksikGoster(['dp-saat','dp-studyo'],'Çakışan özel ders var: '+satirlar.join(', ')+' · '+studyoAd(studyo));
      return;
    }
  }
  const btn=document.getElementById('btn-save-dp');btn.disabled=true;setSyncing(true);
  try{
    if(EDIT_DERS_PLAN){
      await db.collection('ozelSeanslar').doc(EDIT_DERS_PLAN).update({
        ogrenciId:ogId,egitmenId,paketId:paket?paket.id:null,tarih:DP_TARIH,saat,sure,studyo
      });
      EDIT_DERS_PLAN=null;
    }else{
      await db.collection('ozelSeanslar').add({
        ogrenciId:ogId,egitmenId,paketId:paket?paket.id:null,tarih:DP_TARIH,saat,sure,studyo,
        dusuldu:false,olusturma:Date.now(),kaynak:'takvim'
      });
    }
    closeModal('m-ders-planla');_poll('ozelSeanslar');
  }catch(e){alert('Hata: '+e.message);}
  btn.disabled=false;setSyncing(false);
}
function otSeansDuzenle(id){
  const s=S.ozelSeanslar.find(x=>x.id===id);if(!s)return;
  if(s.dusuldu){alert('Bu ders zaten paketten düşüldü, düzenlenemez. Gerekirse silip yeniden planla.');return;}
  EDIT_DERS_PLAN=id;DP_TARIH=s.tarih;dpEksikTemizle();
  const ogSel=document.getElementById('dp-ogrenci');
  ogSel.innerHTML='<option value="">'+t('secin')+'</option>'+
    [...S.ogrenciler].sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'))
      .map(o=>`<option value="${o.id}" ${o.id===s.ogrenciId?'selected':''}>${o.ad} ${o.soyad||''}</option>`).join('');dpEgitmenCombo(s.ogrenciId);
  document.getElementById('dp-saat').value=s.saat;
  document.getElementById('dp-sure').value=String(s.sure||1);
  document.getElementById('dp-studyo').innerHTML=studyoSecenekleri();document.getElementById('dp-studyo').value=String(s.studyo||1); // eski dersler Stüdyo 1 sayılır
  document.getElementById('dp-egitmen-select').innerHTML='';
  dpOgrenciChange();
  const multiSel=document.getElementById('dp-egitmen-select');
  if(multiSel&&s.egitmenId&&[...multiSel.options].some(o=>o.value===s.egitmenId))multiSel.value=s.egitmenId;
  const dObj=new Date(s.tarih+'T00:00:00');
  document.getElementById('m-ders-planla-title').textContent=`Dersi Düzenle — ${dObj.toLocaleDateString(LC(),{weekday:'long'})} ${dObj.getDate()} ${dObj.toLocaleDateString(LC(),{month:'long'})}`;baslikSigdir(document.getElementById('m-ders-planla-title'));
  closeModal('m-seans-detay');
  openModal('m-ders-planla');
}
function otSeansDetay(id){
  const s=S.ozelSeanslar.find(x=>x.id===id);if(!s)return;
  const og=seansKisi(s.ogrenciId);
  const eg=S.egitmenler.find(e=>e.id===s.egitmenId);
  const durum=s.paketId?(s.dusuldu?'Paketten düşüldü ✓':'Ders saati henüz geçmedi, düşülmedi'):'Aktif pakete bağlı değil';
  document.getElementById('m-seans-detay-title').textContent=og?og.ad+' '+(og.soyad||''):'Ders';
  document.getElementById('m-seans-detay-content').innerHTML=`
    <div class="grad-card gc-cyan" style="margin-bottom:16px;">
      <div style="font-size:14px;color:var(--text2);margin-bottom:4px;">${formatDate(s.tarih)} · ${s.saat}</div>
      <div style="font-size:18px;font-weight:600;font-family:Inter,sans-serif;">${fmtSaat(s.sure||1)} saat${eg?' · '+eg.ad:''} · ${studyoAd(s.studyo||1)}</div>
      <div style="font-size:12px;color:var(--text3);margin-top:6px;">${durum}</div>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-ghost" style="flex:1;${s.dusuldu?'opacity:.5;':''}" ${s.dusuldu?'disabled':''} onclick="otSeansDuzenle('${id}')">✎ Düzenle</button>
      <button class="btn btn-danger" style="flex:1;${ozelDersBekliyorMu(id)?'opacity:.45;':''}" onclick="otSeansSil('${id}')">${ozelDersBekliyorMu(id)?L3('Onay Bekliyor','Awaiting Approval','Ждёт подтверждения'):ozelDersKilitliMi(s)?L3('✕ İptal Et','✕ Cancel','✕ Отменить'):'🗑 '+t('btn_sil')}</button>
    </div>
    ${ozelDersKilitliMi(s)?'<div style="font-size:11px;color:var(--text3);margin-top:10px;">'+L3('Ders yapılmadıysa iptal edin; başka bir yönetici onaylar.','If the lesson did not happen, cancel it; another manager approves.','Если урока не было, отмените; подтвердит другой руководитель.')+'</div>':''}
    ${s.dusuldu?'<div style="font-size:11px;color:var(--text3);margin-top:10px;">Paketten düşülmüş dersler düzenlenemez.</div>':''}
  `;
  openModal('m-seans-detay');
}
function otSeansGecmisMi(s){
  if(!s||!s.tarih)return false;
  const dt=new Date(s.tarih+'T'+ozelSaatDuzelt(s.saat||'00:00')+':00');
  return !isNaN(dt.getTime())&&dt.getTime()<=simdikiZaman().getTime();
}
function otSeansSil(id){
  const s=S.ozelSeanslar.find(x=>x.id===id);
  if(otSeansGecmisMi(s)){showToast('Geçmiş dersler silinemez','error');return;}
  const mesaj=s&&s.dusuldu?t('ders_sil_saat_geri'):t('ders_sil_aciklama');
  confirm_(t('dersi_sil'),mesaj,async()=>{
    setSyncing(true);
    try{
      const _yedek=s?seansYedegi(s):[];
      if(s&&s.dusuldu){
        const iade=await ozelIadeUygula(s); // her pakete tam olarak düşülen saat kadar geri verilir
        _poll('ozelPaketler');
        ozelEskiIadeUyarisi(s,iade);
      }
      await db.collection('ozelSeanslar').doc(id).delete();
      if(s&&s.ogrenciId)ogrenciOlayEkle(s.ogrenciId,null,null,'ozel_ders_silindi',null,null,{ozet:(s.tarih?formatDate(s.tarih):'—')+' · '+(s.sure||1)+' saat'+(s.dusuldu?' (düşülen saat paketlere iade edildi)':'')});
      _poll('ozelSeanslar');
      if(_yedek.length)geriAlBildirimi('Ders silindi',()=>yedegiGeriYukle(_yedek));
    }catch(e){alert('Hata: '+e.message);}
    setSyncing(false);closeModal('m-seans-detay');
  });
}

// Ders saati geçen takvim seanslarını otomatik olarak paketten düşer
let OT_ISLENEN=new Set();
// '9:00' gibi tek haneli saatleri '09:00' yapar (ISO tarih ayrıştırması tek haneli saati geçersiz sayabiliyor)
function ozelSaatDuzelt(sa){const m=/^(\d{1,2}):(\d{2})/.exec(String(sa||''));return m?m[1].padStart(2,'0')+':'+m[2]:String(sa||'');}
function otOtoDusKontrol(){
  if(!yazabilir('ozel'))return; // salt okunur kullanıcıda otomatik düşme yapılmaz (yetkili bir kullanıcının ekranı yapar)
  ozelPaketAktifOnar(); // bayrağı bozuk paket varsa oturum başına bir kez düzelt
  ozelPaketTutarlilikOnar(); // düşülen dersler pakete eksik işlendiyse otomatik tamamla
  if(SAAT_ESIT!==true)return; // sunucu saati henüz sorulmadı: düşme geri alınmadığı için telefon saatiyle acele edilmez
  const simdi=simdikiZaman().getTime(); // telefonun saati değil, Türkiye saati (grup dersleriyle aynı)
  S.ozelSeanslar.forEach(s=>{
    if(s.dusuldu||!s.tarih||!s.saat)return;
    if(OT_ISLENEN.has(s.id))return;
    const dt=new Date(s.tarih+'T'+ozelSaatDuzelt(s.saat)+':00');
    if(isNaN(dt.getTime())||dt.getTime()>simdi)return;
    // paketId kayıtlı değilse (o an aktif paket yoktu ya da değişti), o öğrencinin şu anki aktif paketini bul
    let paketId=s.paketId;
    if(!paketId&&ogAsistanMi(seansKisi(s.ogrenciId))){
      // Asistan: paket/ödeme yok; ders saati geçince sadece "yapıldı" işaretlenir
      OT_ISLENEN.add(s.id);
      db.collection('ozelSeanslar').doc(s.id).update({dusuldu:true}).then(()=>{s.dusuldu=true;OT_ISLENEN.delete(s.id);if(PAGE==='ozel'&&OZEL_SEKME==='takvim')renderOzelTakvim();}).catch(()=>OT_ISLENEN.delete(s.id));
      return;
    }
    if(!paketId){
      const aktifPaket=dpAktifPaket(s.ogrenciId);
      if(!aktifPaket)return; // hâlâ aktif paket yoksa bekletmeye devam et, sonraki kontrolde tekrar denenir
      paketId=aktifPaket.id;
    }
    OT_ISLENEN.add(s.id);
    (async()=>{
      try{
        // Başka cihaz/sekme bu dersi zaten düşmüş mü? (çift düşmeyi önler)
        const taze=await db.collection('ozelSeanslar').doc(s.id).get();
        if(taze.exists&&taze.data().dusuldu){Object.assign(s,taze.data());return;}
        let p=S.ozelPaketler.find(x=>x.id===paketId);
        if(!p){ // kayıtlı paket bulunamadı (silinmiş/değişmiş): öğrencinin aktif paketine düş, yoksa işaretleme ve bekle
          const ap=dpAktifPaket(s.ogrenciId);
          if(!ap){OT_ISLENEN.delete(s.id);return;}
          p=ap;paketId=ap.id;
        }
        if(p){
          for(const x of S.ozelPaketler.filter(x=>x.ogrenciId===s.ogrenciId))await ozelPaketTazele(x);
          const plan=ozelDusumPlani(s.ogrenciId,Number(s.sure)||1,paketId);
          const guncel={dusuldu:true,paketId,dusumler:plan.dusumler,...(plan.fazla>0?{fazla:plan.fazla}:{})};
          // Önce dersi "düşüldü" olarak işaretle, sonra pakete yansıt; paket güncellenemezse işareti geri al
          await db.collection('ozelSeanslar').doc(s.id).update(guncel);
          try{await ozelDusumUygula(plan,null);}
          catch(e){await db.collection('ozelSeanslar').doc(s.id).update({dusuldu:false});throw e;}
          Object.assign(s,guncel); // ekran poll'unu beklemeden güncellensin
        }
        _poll('ozelPaketler');_poll('ozelSeanslar');
        if(PAGE==='ozel'&&OZEL_SEKME==='takvim')renderOzelTakvim();
        if(PAGE==='ozel')renderOzel();
      }catch(e){}
      OT_ISLENEN.delete(s.id);
    })();
  });
}

// Kendini onaran tutarlılık: "düşüldü" işaretli derslerin (dusumler kaydı olan) paketlere işlediği saat,
// paketteki yapilanSaat'ten fazlaysa eksik kalan saat otomatik tamamlanır (yalnızca artırır, asla azaltmaz).
// Elle yapılan düzeltmeler p.bazSaat ile tutulur, böylece ders toplamıyla çakışmaz.
// Ekrandaki ders listesi eski olabilir (başka telefonda iptal edilmiş ders hâlâ görünür); bu yüzden dersler veritabanından tek tek yeniden okunur.
async function ozelTazeDusulen(paketId){
  let n=0;
  for(const s of S.ozelSeanslar.filter(x=>x.dusuldu&&Array.isArray(x.dusumler)&&x.dusumler.some(d=>d.paketId===paketId))){
    const d=await db.collection('ozelSeanslar').doc(s.id).get();
    if(!d.exists){S.ozelSeanslar=S.ozelSeanslar.filter(x=>x.id!==s.id);continue;}
    const v=d.data();
    if(v.dusuldu&&Array.isArray(v.dusumler))v.dusumler.forEach(x=>{if(x.paketId===paketId)n+=Number(x.saat)||0;});
  }
  return n;
}
let _ozelOnarimSuruyor=false;
async function ozelPaketTutarlilikOnar(){
  if(_ozelOnarimSuruyor||Date.now()<_ozelKilitSon||!yazabilir('ozel')||!S.ozelPaketler.length)return;
  const top={};
  S.ozelSeanslar.filter(x=>x.dusuldu&&Array.isArray(x.dusumler)).forEach(x=>x.dusumler.forEach(d=>{top[d.paketId]=(top[d.paketId]||0)+(Number(d.saat)||0);}));
  const adaylar=S.ozelPaketler.filter(p=>top[p.id]&&Math.round(Math.min(Number(p.toplamSaat)||0,top[p.id]+(Number(p.bazSaat)||0))*10)/10-(Number(p.yapilanSaat)||0)>0.01);
  if(!adaylar.length)return;
  _ozelOnarimSuruyor=true;
  try{
    for(const p of adaylar){
      await ozelPaketTazele(p);
      const dusulen=await ozelTazeDusulen(p.id); // paketten SONRA okunur: arada iptal edilen ders sayılmaz
      if(!dusulen)continue;
      const hedef=Math.round(Math.min(Number(p.toplamSaat)||0,dusulen+(Number(p.bazSaat)||0))*10)/10;
      if(hedef-(Number(p.yapilanSaat)||0)<=0.01)continue;
      const toplamS=Number(p.toplamSaat)||0,eskiYapilan=Number(p.yapilanSaat)||0;
      await db.collection('ozelPaketler').doc(p.id).update({yapilanSaat:hedef,aktif:hedef<toplamS});
      p.yapilanSaat=hedef;p.aktif=hedef<toplamS;
      const og=S.ogrenciler.find(o=>o.id===p.ogrenciId);
      if(p.ogrenciId)await ogrenciOlayEkle(p.ogrenciId,null,null,'ozel_paket_esitlendi',fmtSaat(eskiYapilan)+'/'+fmtSaat(toplamS),fmtSaat(hedef)+'/'+fmtSaat(toplamS),{ozet:fmtSaat(eskiYapilan)+' → '+fmtSaat(hedef)+' / '+fmtSaat(toplamS)+' (otomatik)'}); // öğrenci geçmişine de yazılır
      showToast((og?og.ad:'Paket')+': paket saati derslerle eşitlendi ('+fmtSaat(hedef)+'/'+fmtSaat(toplamS)+')','success');
    }
    _poll('ozelPaketler');
    if(PAGE==='ozel')renderOzel();
  }catch(e){}
  _ozelOnarimSuruyor=false;
}

// ── RENDER ─────────────────────────────────────────────
// Paket yenileme: iki durum — paketi bitti (ders hakkı ≤0) ve son ders kaldı (ders hakkı 1). Ana Sayfa ve Ödemeler aynı kuralı kullanır
function yenHak(x){return x.hesap?x.hesap.hak:x.kayit.hak;}
function yenSay(items){const r={bitti:0,son:0};(items||[]).forEach(x=>{const gh=yenHak(x);if(gh<=0)r.bitti++;else if(gh===1)r.son++;});return r;}
function getYaklasanlar(){const res=[];S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return; /* kapalı sınıflar paket yenileme listesinde görünmez */ const gorulen=new Set();(si.kayitlar||[]).forEach(k=>{if(k.tip!=='paket')return;if(k.donduruldu)return;if(gorulen.has(k.ogrenciId))return;gorulen.add(k.ogrenciId);const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og||(og.durum||'aktif')==='pasif')return;if(!S.odemeler.some(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===si.id))return;const h=hesaplaKayit(k.ogrenciId,si.id);const b=h?h.bitisTarih:k.bitisTarih;const dl=daysLeft(b);const _gh=h?h.hak:k.hak;if(_gh<=0||_gh===1){res.push({og,kayit:k,sinif:si,dl,hesap:h});}});});return res.sort((a,b)=>a.dl-b.dl);}

// Aktif öğrenci kartındaki "i" düğmesi: kişi sayısı, dağılım ve sınıf kayıtlarını ayrı ayrı gösterir
const OG_BILGI_METIN={
  tr:{tek:'Tek ders öğrencileri',tekKisi:'kişinin tek ders kaydı var',tekNot:'Paketsiz, geldikçe ödeyenler. Yukarıdaki dağılımda da sayılırlar.',tekYok:'Tek ders kaydı yok.',baslik:'Aktif kişi sayısı',alt:'Her kişi yalnızca bir kez sayılır',dag:'Bu kişiler nasıl dağılıyor?',sadeceSinif:'sadece grup sınıfına kayıtlı',sadeceOzel:'sadece özel ders alıyor',ikisi:'hem grup hem özel ders',diger:'diğer (sınıfı ve aktif özel paketi yok)',grup:'Grup sınıfları',sinifKisi:'kişi bir sınıfa kayıtlı',coklu:'kişi birden fazla sınıfta',coklu_ac:'Kimler? (dokun)',kayit:'toplam sınıf kaydı',kayitNot:'Aynı kişi her sınıf için ayrı sayılır: {k} kişi, {f} fazladan kayıt yapıyor.',kisi:'KİŞİ',kayitEt:'KAYIT',yok:'Birden fazla sınıfa kayıtlı kimse yok.',dondur:'Dondurulmuş öğrenciler',dondurKisi:'kişinin kaydı dondurulmuş',dondurNot:'Dondurulmuş öğrenciler aktif sayısına dahildir.',dondurYok:'Dondurulmuş kayıt yok.'},
  en:{tek:'Drop-in students',tekKisi:'people have a drop-in enrollment',tekNot:'No package, pay as they come. They are also counted in the split above.',tekYok:'No drop-in enrollments.',baslik:'Active people',alt:'Each person is counted once',dag:'How are they split?',sadeceSinif:'in group classes only',sadeceOzel:'private lessons only',ikisi:'both group and private',diger:'other (no class, no active private package)',grup:'Group classes',sinifKisi:'people enrolled in a class',coklu:'people in more than one class',coklu_ac:'Who? (tap)',kayit:'total class enrollments',kayitNot:'The same person is counted once per class: {k} people make {f} extra enrollments.',kisi:'PEOPLE',kayitEt:'ENROLLMENTS',yok:'Nobody is enrolled in more than one class.',dondur:'Frozen students',dondurKisi:'people have a frozen enrollment',dondurNot:'Frozen students are included in the active count.',dondurYok:'No frozen enrollments.'},
  ru:{tek:'Разовые занятия',tekKisi:'чел. с разовой записью',tekNot:'Без пакета, платят по факту. Они также входят в распределение выше.',tekYok:'Разовых записей нет.',baslik:'Активных людей',alt:'Каждый человек считается один раз',dag:'Как они распределены?',sadeceSinif:'только групповые занятия',sadeceOzel:'только индивидуальные',ikisi:'и группа, и индивидуальные',diger:'другие (нет группы и активного пакета)',grup:'Групповые занятия',sinifKisi:'человек записаны в группу',coklu:'человек в нескольких группах',coklu_ac:'Кто? (нажмите)',kayit:'всего записей в группы',kayitNot:'Один человек считается за каждую группу: {k} чел. дают {f} лишних записей.',kisi:'ЛЮДИ',kayitEt:'ЗАПИСИ',yok:'Нет записанных в несколько групп.',dondur:'Замороженные ученики',dondurKisi:'чел. с замороженной записью',dondurNot:'Замороженные входят в число активных.',dondurYok:'Замороженных записей нет.'}
};
function ogDagilimHesapla(){
  const aktifler=S.ogrenciler.filter(ogSayilanAktifMi);
  const sinifIds={};  // ogrenciId -> [sınıf adları] (yalnız kapalı olmayan sınıflar)
  S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;(si.kayitlar||[]).forEach(k=>{(sinifIds[k.ogrenciId]=sinifIds[k.ogrenciId]||[]);if(!sinifIds[k.ogrenciId].includes(si.ad))sinifIds[k.ogrenciId].push(si.ad);});});
  const ozelde=new Set(S.ozelPaketler.filter(ozelPaketAktifMi).map(p=>p.ogrenciId));
  let kSinif=0,kOzel=0,kIkisi=0,kDiger=0,sinifKisi=0,kayitToplam=0;const coklu=[];
  aktifler.forEach(o=>{
    const sl=sinifIds[o.id]||[];const g=sl.length>0,oz=ozelde.has(o.id);
    if(g&&oz)kIkisi++;else if(g)kSinif++;else if(oz)kOzel++;else kDiger++;
    if(g){sinifKisi++;kayitToplam+=sl.length;if(sl.length>1)coklu.push({ad:(o.ad+' '+(o.soyad||'')).trim(),siniflar:sl});}
  });
  coklu.sort((a,b)=>a.ad.localeCompare(b.ad,'tr'));
  // Dondurulmuş kayıtlar (kapalı olmayan sınıflarda): kişi ve hangi sınıflarda donduğu
  const tekDers=[];
  aktifler.forEach(o=>{
    const sl=[];
    S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;if((si.kayitlar||[]).some(k=>k.ogrenciId===o.id&&k.tip!=='paket'))sl.push(si.ad);});
    if(sl.length)tekDers.push({ad:(o.ad+' '+(o.soyad||'')).trim(),siniflar:sl});
  });
  tekDers.sort((a,b)=>a.ad.localeCompare(b.ad,'tr'));
  const dondurulmus=[];
  aktifler.forEach(o=>{
    const sl=[];
    S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;if((si.kayitlar||[]).some(k=>k.ogrenciId===o.id&&k.donduruldu))sl.push(si.ad);});
    if(sl.length)dondurulmus.push({ad:(o.ad+' '+(o.soyad||'')).trim(),siniflar:sl});
  });
  dondurulmus.sort((a,b)=>a.ad.localeCompare(b.ad,'tr'));
  return {toplam:aktifler.length,kSinif,kOzel,kIkisi,kDiger,sinifKisi,kayitToplam,coklu,tekDers,dondurulmus};
}
function ogbSigdir(ov){
  const p=ov.querySelector('.ogb'),ic=ov.querySelector('.ogb-ic');if(!p||!ic)return;
  let z=1;ic.style.zoom=1;
  while(z>0.5&&ic.getBoundingClientRect().height>p.clientHeight-28){z=Math.round((z-0.03)*100)/100;ic.style.zoom=z;}
}

// Günü geçtiği halde yeni ödemeyle geri gelen manuel dersler (yalnızca RAPOR; hak hesabını değiştirmez).
// İki ücretli paket arasında kalan geçmiş ders günleri manuel derslerin kullanıldığı günlerdir; hesap ise manuelleri hep son paketin arkasına koyar.
function manuelGeriGelen(ogId,si,k){
  if(k.tip!=='paket'||!(k.manuelHak>0||(k.manuelGecmis||[]).length))return null;
  const dg=hesaplaOdemeDersTarihleri(ogId,si.id).filter(x=>x.tarihler&&x.tarihler.length);
  if(dg.length<2)return null;
  const bugun=dersSiniri(si),pasifAr=ogrenciPasifAraliklari(ogId,si.id)||[],donuk=ogrenciDonukAraliklariniHesapla(ogId,si.id);
  const tatil=new Set([...(S.tatiller||[]).map(t=>t.tarih),...(si.iptalTarihleri||[])]);
  let kes='';pasifAr.forEach(a=>{if(pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]>kes)kes=a[1];});
  // Pasif olduğu günlerde manuel kullanılmış sayılmaz. ogrenciPasifAraliklari yalnız 10 Aralık ve sonrasını verir; burada ESKİ pasif aralıkları da gerekir (Akın, 24 Aralık)
  const tumPasif=pasifAr.map(a=>[a[0],a[1]]);{let bas=null;(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===ogId&&(e.olay==='pasif'||e.olay==='aktif')&&e.tarih).sort((x,y)=>x.tarih.localeCompare(y.tarih)||(x.olusturma||0)-(y.olusturma||0)).forEach(e=>{if(e.olay==='pasif'){if(bas==null)bas=e.tarih;}else if(bas!=null){tumPasif.push([bas,e.tarih]);bas=null;}});}
  const kalanM=Math.max(0,kes?pasifArtiManuel(k,kes):(k.manuelHak||0));
  // Giriş kayıtları: öğrenci geçmişi ya da kayıttaki manuelGecmis (hangisi daha doluysa)
  const gun=z=>z?bugunTarihDe(new Date(z)):'';
  const a1=(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===ogId&&e.sinifId===si.id&&e.olay==='hak_degisti'&&/ders hakkı \(manuel\)/.test(e.ozet||'')).map(e=>({adet:parseInt(e.ozet,10)||0,tarih:e.tarih||gun(e.olusturma),zaman:e.olusturma||0,kim:e.kullanici||''}));
  const a2=(k.manuelGecmis||[]).map(e=>({adet:e.adet||0,tarih:e.tarih||gun(e.zaman),zaman:e.zaman||0,kim:e.ekleyen||''}));
  const giris=(a1.length>=a2.length?a1:a2).sort((x,y)=>(x.zaman||0)-(y.zaman||0));
  // Boşluğu kapatan ödemeden SONRA elle düşülenler düzeltme sayılır: fazla dersten mahsup edilir
  let kapanis='';for(let i=1;i<dg.length;i++){const a=dg[i-1].tarihler,b=dg[i].tarihler[0],od=dg[i].od;if(!od.manuelKural&&bugunTarihDe(sinifSonrakiDers(si,new Date(a[a.length-1]+'T00:00:00')))<b){kapanis=od.tarih||'';break;}}
  let duzeltme=0,yeniDuzeltme=0,birim=[];
  // 23 Aralık ve sonrasındaki +/− girişleri TOPLAMIYLA sayılır: önce +3 sonra −8 ile önce −8 sonra +3 aynıdır (Adem Bey, 24 Aralık)
  const yB=kapanis>'2026-12-23'?kapanis:'2026-12-23',yeniG=kapanis?giris.filter(e=>e.tarih>=yB):[],yNet=yeniG.reduce((t,e)=>t+e.adet,0);
  // ödemeden sonra, 23 Aralık'tan önce: aynı GÜN eklenip geri alınan ders de toplamıyla sayılır
  const gunluk={},once=[];giris.filter(e=>!yeniG.includes(e)).forEach(e=>{if(!kapanis||e.tarih<kapanis){once.push(e);return;}if(!gunluk[e.tarih])once.push(gunluk[e.tarih]={adet:0,tarih:e.tarih});gunluk[e.tarih].adet+=e.adet;});
  once.concat(yNet?[{adet:yNet,tarih:yeniG[yeniG.length-1].tarih}]:[]).forEach(e=>{if(e.adet<0&&kapanis&&e.tarih>=kapanis){duzeltme-=e.adet;if(e.tarih>='2026-12-23')yeniDuzeltme-=e.adet;return;}for(let i=0;i<e.adet;i++)birim.push(e.tarih||'');for(let i=0;i>e.adet;i--)birim.pop();});
  const eff=kalanM+duzeltme;if(!(eff>0))return null;
  const kayitsiz=Math.max(0,eff-birim.length);
  if(kes)birim=birim.filter(d=>d>=kes);
  while(birim.length>eff)birim.shift();
  while(birim.length<eff)birim.unshift('');
  const gunler=[];let belirsiz=0; // belirsiz: veriliş tarihi kayıtlı olmayan manuelle eşleşen gün
  for(let i=1;i<dg.length&&birim.length;i++){
    const o=dg[i-1].od;if((o.odTip==='tekders'&&!o.hediye)||dg[i].od.manuelKural)continue; // geldikçe ödeyen: aradaki günler kullanım sayılmaz
    const son=dg[i-1].tarihler[dg[i-1].tarihler.length-1],ilk=dg[i].tarihler[0];
    let t=sinifSonrakiDers(si,new Date(son+'T00:00:00')),g=0;
    while(g++<400&&birim.length){const d=bugunTarihDe(t);if(d>=ilk||d>=bugun)break;
      if(d>=kes&&!tatil.has(d)&&!tarihDondurulmusMu(donuk,d)&&!tarihDondurulmusMu(tumPasif,d)){const j=birim.findIndex(b=>b<=d);if(j>-1){if(!birim[j])belirsiz++;birim.splice(j,1);gunler.push(d);}}
      t=sinifSonrakiDers(si,t);}
  }
  if(!gunler.length&&!yeniDuzeltme)return null;
  const h=hesaplaKayit(ogId,si.id),asil=k.manuelHak;let y;
  let fazla=gunler.length-duzeltme;
  // Haksız düşülen, sonradan 1–3 hediye ders olarak geri verildiyse eksik sayılmaz (Akın, 24 Aralık)
  if(fazla<0)fazla=Math.min(0,fazla+dg.filter(x=>x.od.hediye&&(x.od.dersSayisiOzel||4)<4&&((x.od.tarih||'')>='2026-12-23'||gun(x.od.olusturma)>='2026-12-23')).reduce((t,x)=>t+x.tarihler.length,0));
  if(!fazla||(fazla<0&&!yeniDuzeltme))return null;
  try{k.manuelHak=Math.max(0,kalanM-fazla);y=hesaplaKayit(ogId,si.id);}finally{k.manuelHak=asil;}
  const net=x=>x.hak>0?x.hak:-(x.borc||0);
  if(net(h)<=0&&net(y)<=-4)return null; // kullanılabilir dersi yok ve −4 gerçek öğrencide olmaz (Fatih'in kuralı): listelenmez (Volkan, 24 Aralık)
  return{h,y,simdi:net(h),olmasi:net(y),gunler,giris,kayitsiz,duzeltme,belirsiz};
}
function manuelGeriMetin(x){
  const yaz=(h,n)=>{const m=h.manuel>0?h.manuel:0,p=Math.max(0,(h.hak||0)-m);const d=(p&&m)||m?' ('+p+' '+L3('paket','package','пакет')+' + '+m+' '+L3('manuel','manual','вручную')+')':'';return String(n).replace('-','−')+d;};
  const g={};x.giris.forEach(e=>{const a=(e.tarih||'')+'|'+e.kim;g[a]=(g[a]||0)+e.adet;});
  const gl=Object.keys(g).filter(a=>g[a]).map(a=>{const i=a.indexOf('|'),t=a.slice(0,i),kim=a.slice(i+1);return (g[a]>0?'+':'−')+Math.abs(g[a])+' · '+(t?formatDateTamYil(t):L3('tarih yok','no date','без даты'))+' · '+(kisiAdi(kim)||L3('giren kayıtlı değil','user not recorded','автор не записан'));});
  if(x.kayitsiz)gl.push(x.kayitsiz+' '+L3('manuel dersin giriş kaydı yok','manual lessons have no entry record','ручных уроков без записи о вводе'));
  return L3('Şu an: ','Now: ','Сейчас: ')+yaz(x.h,x.simdi)+'\n'+L3('Olması gereken: ','Should be: ','Должно быть: ')+yaz(x.y,x.olmasi)+'\n'
    +(x.simdi<x.olmasi?L3('ELLE FAZLA DÜŞÜLMÜŞ, eksik: ','REMOVED TOO MANY by hand, missing: ','СНЯТО ЛИШНЕЕ вручную, не хватает: ')+(x.olmasi-x.simdi):L3('Fazla görünen: ','Shown in excess: ','Лишние: ')+(x.simdi-x.olmasi))+'\n'
    +(x.duzeltme?L3('Elle düşülen: ','Removed by hand: ','Снято вручную: ')+x.duzeltme+'\n':'')
    +(x.belirsiz?L3('KESİN DEĞİL: '+x.belirsiz+' manuel dersin veriliş tarihi kayıtlı değil, düşmeden önce öğrencinin geçmişine bakın','NOT CERTAIN: '+x.belirsiz+' manual lessons have no entry date, check the student history before removing','НЕ ТОЧНО: у '+x.belirsiz+' ручных уроков нет даты ввода, проверьте историю ученика перед снятием')+'\n':'')
    +L3('Günü geçen manuel dersler: ','Manual lessons already passed: ','Прошедшие ручные уроки: ')+(x.gunler.length?x.gunler.map(formatDateTamYil).join(', '):L3('yok','none','нет'))+'\n'
    +L3('Manuel girişler: ','Manual entries: ','Ввод вручную: ')+gl.join(' ; ');
}
// 4 haftadan uzun pasif kalıp dönen öğrencide 2. ve sonraki ödeme/hediye öncekinin üstüne binmişse kaybolan dersler (yalnızca RAPOR)
function donenEksikDersler(ogId,siId){ // {simdi,olmasi} ya da null: binen ödemeler geçici olarak öncekine eklenip hak yeniden hesaplanır
  const uz=(ogrenciPasifAraliklari(ogId)||[]).filter(a=>pasifUzunMu(a)&&a[1]>=PASIF_ARTI_KURAL_TARIHI&&a[1]<=bugunTarih());if(!uz.length)return null;
  const don=uz.map(a=>a[1]).sort().pop(),grup=[];let bindi=false,son='';
  hesaplaOdemeDersTarihleri(ogId,siId).filter(x=>x.tarihler.length&&(x.od.tarih||'')>=don).forEach(x=>{const n=x.tarihler.length,g=grup[grup.length-1];
    if(g&&x.tarihler[0]<=son){g.n+=n;g.sil.push(x.od.id);bindi=true;}else grup.push({id:x.od.id,n,sil:[]});
    if(x.tarihler[n-1]>son)son=x.tarihler[n-1];});
  if(!bindi)return null;
  const eski=S.odemeler,net=h=>h?(h.hak>0?h.hak:-(h.borc||0)):0,simdi=net(hesaplaKayit(ogId,siId));let olmasi;
  try{const sil=new Set(grup.flatMap(g=>g.sil));S.odemeler=eski.filter(o=>!sil.has(o.id)).map(o=>{const g=grup.find(x=>x.id===o.id&&x.sil.length);return g?{...o,dersSayisiOzel:g.n,iade:null}:o;});olmasi=net(hesaplaKayit(ogId,siId));}finally{S.odemeler=eski;}
  return olmasi>simdi?{simdi,olmasi}:null;
}
// ── VERİ KONTROLÜ: şüpheli/tekrarlı kayıtları listeler (hiçbir şeyi değiştirmez) ──
function veriKontrolHesapla(){
  const ogAd=id=>{const o=S.ogrenciler.find(x=>x.id===id);return o?((o.ad||'')+' '+(o.soyad||'')).trim():'(silinmiş öğrenci)';};
  const r={hareketFark:[],donenEksik:[],manuelListe:[],manuelGeri:[],manuelHak:[],ozelDusmeyen:[],ozelDusumEksik:[],tekrarKayit:[],tekrarDonem:[],hakSifir:[],cakisma:[],zincirFark:[],kayitsizOdeme:[],odemesizKayit:[],pasifHak:[],pasifArti:[],ilkOdemeGun:[],tasinmisDonuk:[],ayniAd:[],yetim:[],egTutar:[]};
  r.ozelPasif=S.ogrenciler.filter(o=>(o.durum||'aktif')==='pasif'&&!ogAsistanMi(o)&&ogOzelKalanSaat(o.id)>0).map(o=>{const x=fmtSaat(ogOzelKalanSaat(o.id)),s=ogAcikKayitlar(o.id).map(z=>z.si.ad).join(', ');return{ad:ogAd(o.id),sinif:s,not:L3(x+' saat kaldı',x+' h left','осталось '+x+' ч')};});
  const simdiMs=Date.now();
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o)return;
      if(k.tip==='paket'&&!ogAsistanMi(o)){
        const pas=(o.durum||'aktif')!=='aktif'?' · '+L3('Pasif','Inactive','Неактивен'):k.donduruldu?' · '+L3('Donduruldu','Frozen','Заморожен'):'';
        const h=hesaplaKayit(k.ogrenciId,si.id),su=h&&h.hak>0?L3('Şu an: ','Now: ','Сейчас: ')+h.hak+' '+t('ders')+(manuelKisa(h,true)?' '+manuelKisa(h,true):'')+' · '+bitisKisa(h.bitisTarih):L3('Şu an: ','Now: ','Сейчас: ')+(h?hakGoster(h,h.hak||0):0);
        if(h&&h.manuel>0)r.manuelListe.push({ad:ogAd(k.ogrenciId),sinif:si.ad+pas,not:su,...(pas?{}:{islem:"manuelHediyeyeCevir('"+si.id+"','"+k.ogrenciId+"')",islemEtiket:L3('Hediyeye Çevir','Convert To Gift','Сделать подарком')})});
        const c=donenEksikDersler(k.ogrenciId,si.id);
        if(c)r.donenEksik.push({ad:ogAd(k.ogrenciId),sinif:si.ad+pas,not:su+'\n'+L3('Olması gereken: ','Should be: ','Должно быть: ')+c.olmasi+' '+t('ders')+' · '+L3('Eksik: ','Missing: ','Не хватает: ')+(c.olmasi-c.simdi)});
      }
      try{const dh=dersHareketleri(k.ogrenciId,si.id);if(dh&&dh.fark)r.hareketFark.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:L3('Ekrandaki hak: ','Shown balance: ','На экране: ')+dh.bakiye+' · '+L3('Hareketlerin toplamı: ','Sum of activity: ','Сумма операций: ')+(dh.bakiye-dh.fark)});}catch(_){}
      let x=null;try{x=manuelGeriGelen(k.ogrenciId,si,k);}catch(_){}
      if(!x||x.simdi===x.olmasi)return;
      r.manuelGeri.push({fark:x.simdi-x.olmasi,ad:ogAd(k.ogrenciId),sinif:si.ad+((o.durum||'aktif')!=='aktif'?' · '+L3('Pasif','Inactive','Неактивен'):''),not:manuelGeriMetin(x)});
    });
  });
  r.manuelGeri.sort((a,b)=>(a.fark<0)-(b.fark<0)?(b.fark<0)-(a.fark<0):b.fark-a.fark||a.ad.localeCompare(b.ad,'tr'));
  // Grup dersi manuel (+) haklar: her kayıt için manuel hakkın durumu
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      if(!(k.manuelHak>0))return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o||(o.durum||'aktif')!=='aktif')return;
      const h=hesaplaKayit(k.ogrenciId,si.id)||{hak:0,manuel:0};
      const odSay=S.odemeler.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id).length;
      const kalanManuel=h.manuel>0?h.manuel:0,odenenKalan=Math.max(0,(h.hak||0)-kalanManuel);
      let durum;
      if(k.tip!=='paket')durum='⚠ paket tipi değil: manuel hak hesaba katılmıyor';
      else if(!odSay)durum='⚠ hiç ödeme yok: manuel hak hesaba katılmıyor (0 ders görünür)';
      else if(k.donduruldu)durum='kayıt dondurulmuş, haklar işlemiyor';
      else if(kalanManuel===0)durum='manuel haklar tükenmiş (ders günleri geçti)';
      else if(kalanManuel===k.manuelHak&&odenenKalan>0)durum='manuel haklar ödenmiş paketin SONUNA ekleniyor; önce ödenmiş '+odenenKalan+' ders bitecek, sonra manuel haklar tükenmeye başlar';
      else durum='normal: tarih geçtikçe tükeniyor';
      if(durum.charAt(0)!=='⚠')return; // yalnızca sorunlu olanlar: manuel hak hesaba katılmıyor
      r.manuelHak.push({ad:((o.ad||'')+' '+(o.soyad||'')).trim(),sinif:si.ad,not:'manuel '+k.manuelHak+' → kalan manuel '+kalanManuel+' · toplam kalan '+(h.hak||0)+' · ödeme '+odSay+' adet · '+durum});
    });
  });
  S.ozelSeanslar.forEach(x=>{
    const kisi=seansKisi(x.ogrenciId);const ad=kisi?((kisi.ad||'')+' '+(kisi.soyad||'')).trim():'(silinmiş öğrenci)';
    if(kisi&&ogAsistanMi(kisi))return;
    const tarihTxt=x.tarih?formatDate(x.tarih)+(x.saat?' '+x.saat:''):'tarihsiz';
    if(!x.dusuldu){
      if(!x.tarih){r.ozelDusmeyen.push({ad,sinif:tarihTxt,not:'tarihi yok, hiç düşülemez'});return;}
      if(!x.saat){if(x.tarih<bugunTarih())r.ozelDusmeyen.push({ad,sinif:tarihTxt,not:'saati girilmemiş, geçmiş ders otomatik düşmez'});return;}
      const dt=new Date(x.tarih+'T'+ozelSaatDuzelt(x.saat)+':00');
      if(isNaN(dt.getTime())){r.ozelDusmeyen.push({ad,sinif:tarihTxt,not:'tarih/saat okunamıyor ('+x.saat+')'});return;}
      if(dt.getTime()>simdiMs)return;
      let neden='saati geçmiş, otomatik düşme çalışmamış';
      if(x.paketId&&!S.ozelPaketler.some(pk=>pk.id===x.paketId))neden='bağlı paket bulunamıyor (silinmiş olabilir)';
      else if(!x.paketId&&!dpAktifPaket(x.ogrenciId))neden='öğrencinin kalan saati olan özel paketi yok';
      else if(x.paketId&&!dpAktifPaket(x.ogrenciId))neden='öğrencinin hiçbir paketinde kalan saat yok';
      r.ozelDusmeyen.push({ad,sinif:tarihTxt,not:neden+' · '+(x.sure||1)+' saat'});
    }else{
      const dus=Array.isArray(x.dusumler)?x.dusumler.reduce((t,d)=>t+(Number(d.saat)||0),0):null;
      if(x.fazla>0)r.ozelDusumEksik.push({ad,sinif:tarihTxt,not:'düşüldü işaretli ama '+x.fazla+' saat hiçbir paketten düşülmemiş'});
      else if(dus!==null&&dus<(Number(x.sure)||1)-0.01)r.ozelDusumEksik.push({ad,sinif:tarihTxt,not:'ders '+(x.sure||1)+' saat, pakete yalnızca '+dus+' saat işlenmiş'});
    }
  });
  // Başka sınıftan taşınmış mı? (geçmişte başka sınıftan 'çıkış' var ve bu sınıfa 'giriş' aynı günde / giriş kaydı yok)
  const _tasinmisMi=(ogId,siId)=>{
    const g=(S.ogrenciGecmisi||[]).filter(e=>e.ogrenciId===ogId);
    const cik=g.filter(e=>e.olay==='cikis'&&e.sinifId&&e.sinifId!==siId);
    if(!cik.length)return false;
    const gir=g.filter(e=>e.olay==='giris'&&e.sinifId===siId);
    return !gir.length||gir.some(e=>cik.some(c=>c.tarih===e.tarih));
  };
  S.siniflar.forEach(si=>{
    const kay=si.kayitlar||[];
    const sayim={};kay.forEach(k=>{sayim[k.ogrenciId]=(sayim[k.ogrenciId]||0)+1;});
    Object.keys(sayim).filter(id=>sayim[id]>1).forEach(id=>{const kl=kay.filter(k=>k.ogrenciId===id);r.tekrarKayit.push({ad:ogAd(id),sinif:si.ad,not:sayim[id]+' kez kayıtlı · '+kl.map(k=>(k.tip==='paket'?'paket':'tek')+(k.manuelHak?' manuel '+k.manuelHak:'')+(k.donduruldu?' dondurulmuş':'')).join(' | '),islem:"tekrarKayitBirlestir('"+si.id+"','"+id+"')"});});
    
    if((si.durum||'aktif')==='pasif')return;
    kay.filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);
      if(!o||(o.durum||'aktif')!=='aktif'||ogAsistanMi(o))return;
      if(k.tip==='paket'&&!S.odemeler.some(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id)&&!_tasinmisMi(k.ogrenciId,si.id))r.odemesizKayit.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:'paket kaydı var, hiç ödeme yok'});
    });
  });
  // Pasif öğrenciler: pasife alındığı andaki ders hakkı (+) ya da gecikme (−). Aktife alınınca bu değerden devam eder. Yalnızca gösterir.
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);
      if(!o||(o.durum||'aktif')!=='pasif'||ogAsistanMi(o)||k.tip!=='paket')return;
      const ev=[...(S.ogrenciGecmisi||[])].reverse().find(e=>e.ogrenciId===o.id&&e.olay==='pasif'&&e.tarih);
      const pt=(ev&&ev.tarih)||(o.pasifTarih?bugunTarihDe(new Date(o.pasifTarih)):'');
      // Geçici: öğrenci "yarın aktife alınmış" gibi hesaplanır (pasif aralığı donar, borç sayılır); hesap bitince geçici olaylar ve durum geri alınır
      let h=null;const eski=o.durum;const _gec=[];
      try{
        const y=simdikiZaman();y.setHours(0,0,0,0);y.setDate(y.getDate()+1);const ys=bugunTarihDe(y);
        if(!ev&&pt)_gec.push({id:'_gec1',ogrenciId:o.id,olay:'pasif',tarih:pt});
        if(!ev&&!pt){const _t=pasifBaslangicTahmin(o);if(_t)_gec.push({id:'_gec1',ogrenciId:o.id,olay:'pasif',tarih:_t});}
        _gec.push({id:'_gec2',ogrenciId:o.id,olay:'aktif',tarih:ys,olusturma:Date.now()});
        S.ogrenciGecmisi=(S.ogrenciGecmisi||[]).concat(_gec);o.durum='aktif';
        h=hesaplaKayit(k.ogrenciId,si.id);
      }catch(e){}finally{o.durum=eski;S.ogrenciGecmisi=(S.ogrenciGecmisi||[]).filter(g=>!_gec.includes(g));}
      if(!h)return;
      const hak=h.hak||0,borc=h.borc||0;
      if(!(hak>0)&&!(borc>0))return;
      if(hak>0)r.pasifArti.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:L3('+'+hak+' ders hakkı var','+'+hak+' lessons left','+'+hak+' занятий осталось')+(pt?' · '+L3('pasife alındı: ','deactivated: ','отключён: ')+String(pt).slice(0,10):'')}); // tarih sınırı yok: pasifken ödenmiş dersi kalan herkes
      // Yalnızca 3 aydan fazla süre önce pasife alınanlar listelenir (pasife alınma tarihi bilinmiyorsa da listelenir)
      if(pt){const _s=simdikiZaman();_s.setHours(0,0,0,0);_s.setMonth(_s.getMonth()-3);if(String(pt).slice(0,10)>=bugunTarihDe(_s))return;}
      r.pasifHak.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:(hak>0?L3('+'+hak+' ders hakkı var','+'+hak+' lessons left','+'+hak+' занятий осталось'):L3('−'+borc+' (ödeme bekliyordu)','−'+borc+' (payment was due)','−'+borc+' (оплата была просрочена)'))+(pt?' · '+L3('pasife alındı: ','deactivated: ','отключён: ')+String(pt).slice(0,10):'')});
    });
  });
  // Eski kural (3 Aralık 2026 öncesi girilip düzenlenmemiş ödemeler, zincirDevam bayrağı yok) ile geç ödemede paket önceki paketin bitişinden
  // başlayan YENİ kuralın hak sonucu farklıysa gösterir. Yalnızca gösterir; hiçbir kayda dokunmaz.
  const _zincirMap={};
  {const _orijOd=S.odemeler;
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      if(k.tip!=='paket')return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o||(o.durum||'aktif')!=='aktif'||ogAsistanMi(o))return;
      const eski=_orijOd.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id&&x.tarih&&!x.zincirDevam&&!(x.odTip==='tekders'&&!x.hediye));
      if(!eski.length||_orijOd.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id&&x.tarih).length<2)return;
      let a=null,b=null;
      try{a=hesaplaKayit(k.ogrenciId,si.id);
        S.odemeler=_orijOd.map(x=>(x.ogrenciId===k.ogrenciId&&x.sinifId===si.id&&!x.zincirDevam)?{...x,zincirDevam:true}:x);
        b=hesaplaKayit(k.ogrenciId,si.id);}catch(_){}finally{S.odemeler=_orijOd;}
      if(!a||!b)return;
      const gA=(a.hak>0?a.hak:-(a.borc||0)),gB=(b.hak>0?b.hak:-(b.borc||0)); // hak yoksa gecikme (−N) olarak kıyasla
      if(gA===gB)return;
      const fark=gB-gA,goster=v=>v>=0?String(v):'−'+Math.abs(v);
      _zincirMap[k.ogrenciId+'|'+si.id]={gA,gB};
      r.zincirFark.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:'şu an '+goster(gA)+' ders görünüyor, yeni kurala göre '+goster(gB)+' olmalı → hak '+(fark>0?'EKSİK görünüyor (+'+fark+')':'FAZLA görünüyor ('+fark+')')+' · eski kuralla hesaplanan ödeme: '+eski.length+(k.donduruldu?' · dondurulmuş':'')});
    });
  });}
  // İlk (en eski) paket ödemesinin haftanın günü sınıf gününden farklı olanlar
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    const gn=sinifGunNo(si);if(gn<0)return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);
      if(!o||(o.durum||'aktif')!=='aktif'||ogAsistanMi(o))return;
      const ods=S.odemeler.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id&&x.odTip!=='tekders'&&x.tarih).sort((x,y)=>x.tarih.localeCompare(y.tarih));
      if(!ods.length)return;
      const d=new Date(ods[0].tarih+'T00:00:00');if(isNaN(d.getTime())||d.getDay()===gn)return;
      const gunAd=dt=>dt.toLocaleDateString('tr-TR',{weekday:'long'});
      // Haftayı Pazartesi'den başlatıp ödeme gününü sınıf gününe göre "önce/sonra" ayır
      const _odG=(d.getDay()+6)%7,_snG=(gn+6)%7;
      let _hak=null;try{const _h=hesaplaKayit(k.ogrenciId,si.id);_hak=_h?_h.hak:null;}catch(e){}
      const _devam=_hak==null||_hak>0; // paketi henüz bitmemiş mi
      let _ek='';
      // Bu liste İLK ödemeleri kapsar (öncesinde paket yok). Ödemeden önceki son ders günü paketten düşülmez; öğrenci o derse girdiyse hak FAZLA görünür.
      const _pg=new Date(d);do{_pg.setDate(_pg.getDate()-1);}while(_pg.getDay()!==gn);
      const _pgS=_pg.getFullYear()+'-'+String(_pg.getMonth()+1).padStart(2,'0')+'-'+String(_pg.getDate()).padStart(2,'0');
      const _yon=_odG<_snG?L3('Ödeme ders gününden ÖNCE','Payment is BEFORE the lesson day','Платёж ДО дня занятий'):L3('Ödeme ders gününden SONRA','Payment is AFTER the lesson day','Платёж ПОСЛЕ дня занятий');
      const _tatil=(S.tatiller||[]).some(x=>x.tarih===_pgS)||(si.iptalTarihleri||[]).includes(_pgS);
      if(!_devam)_ek=' · '+_yon+L3('; paketi bitmiş, etkisi kalmamış.','; the package has ended and no effect remains.','; пакет завершён, влияния не осталось.');
      else if(si.acilisTarihi&&_pgS<si.acilisTarihi)_ek=' · '+_yon+L3('; önceki ders günü ('+formatDate(_pgS)+') sınıf açılmadan önce, fark yok.','; the previous lesson day ('+formatDate(_pgS)+') is before the class opened, no difference.','; предыдущий день занятий ('+formatDate(_pgS)+') был до открытия класса, разницы нет.');
      else if(_tatil)_ek=' · '+_yon+L3('; önceki ders günü ('+formatDate(_pgS)+') tatil/iptal, fark yok.','; the previous lesson day ('+formatDate(_pgS)+') is a holiday/cancelled, no difference.','; предыдущий день занятий ('+formatDate(_pgS)+') — праздник/отмена, разницы нет.');
      else if((S.yoklamalar||[]).some(y=>y.sinifId===si.id&&y.ogrenciId===k.ogrenciId&&y.tarih===_pgS&&y.durum!=='yok'))_ek=' · '+_yon+L3('. ⚠ Önceki ders günü ('+formatDate(_pgS)+') yoklamada GELDİ görünüyor ama paketten düşülmedi → ders hakkı 1 FAZLA görünüyor.','. ⚠ The previous lesson day ('+formatDate(_pgS)+') shows ATTENDED in the roll call but was not deducted from the package → the lesson balance shows 1 too MANY.','. ⚠ Предыдущий день занятий ('+formatDate(_pgS)+') отмечен в журнале как ПРИШЁЛ, но не списан из пакета → остаток занятий показан на 1 БОЛЬШЕ.');
      else _ek=' · '+_yon+L3('. ℹ Önceki ders günü ('+formatDate(_pgS)+') için geldi kaydı yok; o derse ödemeden girdiyse ders hakkı 1 FAZLA görünür.','. ℹ There is no attendance record for the previous lesson day ('+formatDate(_pgS)+'); if the student attended it before paying, the lesson balance shows 1 too MANY.','. ℹ Для предыдущего дня занятий ('+formatDate(_pgS)+') нет отметки о посещении; если ученик был на нём до оплаты, остаток занятий показан на 1 БОЛЬШЕ.');
      const _zf=_zincirMap[k.ogrenciId+'|'+si.id];
      _ek+=_zf?' · '+L3('⚠ Sonraki ödemelerde de fark var (bkz. aşağıdaki "Eski kuralla hesaplanan ödeme" maddesi).','⚠ There is also a difference in later payments (see the "Payment calculated with the old rule" item below).','⚠ В последующих платежах тоже есть разница (см. пункт «Платёж, рассчитанный по старому правилу» ниже).'):' · '+L3('Sonraki ödemelerde fark yok.','No difference in later payments.','В последующих платежах различий нет.');
      r.ilkOdemeGun.push({ad:((o.ad||'')+' '+(o.soyad||'')).trim(),sinif:si.ad,not:'ilk ödeme '+formatDateTamYil(ods[0].tarih)+' '+txCevir(gunAd(d))+' · sınıf günü '+txCevir(si.gun||'?')+_ek});
    });
  });
  // Dondurulmuş görünen ama bu sınıfta 'dondur' olayı olmayan kayıtlar (dondurulmuşken taşınanlar):
  // dondurma işlemediği için ders hakkı yanıyor olabilir. Bilgi amaçlı, veriye dokunulmaz.
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).forEach(k=>{
      if(!k.donduruldu)return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o||(o.durum||'aktif')!=='aktif')return;
      const olaylar=S.ogrenciGecmisi.filter(g=>g.ogrenciId===k.ogrenciId&&g.sinifId===si.id);
      if(olaylar.some(g=>g.olay==='dondur'))return;
      const gir=olaylar.filter(g=>g.olay==='giris'&&g.tarih).sort((x,y)=>y.tarih.localeCompare(x.tarih))[0];
      let simdi=null,tasimada=null;
      try{const h=hesaplaKayit(k.ogrenciId,si.id);simdi=h?h.hak:null;}catch(e){}
      if(gir){const asil=window.simdikiZaman;try{window.simdikiZaman=()=>new Date(gir.tarih+'T00:00:00');const h=hesaplaKayit(k.ogrenciId,si.id);tasimada=h?h.hak:null;}catch(e){}finally{window.simdikiZaman=asil;}}
      r.tasinmisDonuk.push({ad:((o.ad||'')+' '+(o.soyad||'')).trim(),sinif:si.ad,islem:gir?"tasinmisDonukDuzelt('"+k.ogrenciId+"','"+si.id+"','"+gir.tarih+"')":'',islemEtiket:'Dondurmayı taşıma gününe işle',not:(gir?'taşındı '+formatDateTamYil(gir.tarih)+' · taşındığında yaklaşık '+(tasimada==null?'?':tasimada)+' ders':'sınıfa giriş kaydı yok')+' · şimdi '+(simdi==null?'?':simdi)+' ders'});
    });
  });
  // aynı öğrenci+sınıf için aynı dönem anahtarı birden fazla ödemede (ya da aynı ödemede iki kez)
  const grup={};
  S.odemeler.forEach(od=>{if(od.ogrenciId&&od.sinifId)(grup[od.ogrenciId+'|'+od.sinifId]=grup[od.ogrenciId+'|'+od.sinifId]||[]).push(od);});
  // Geçmiş kaydı olmayan eski taşımalar: öğrenci şu an başka bir sınıfta kayıtlı ve orada, bu sınıftaki son ödemesinden SONRA/AYNI günde ödemesi var
  const _baskaSinifaGecmis=(ogId,siId,ods)=>{
    const son=ods.map(x=>x.tarih).filter(Boolean).sort().pop()||'';
    return S.siniflar.some(s2=>s2.id!==siId&&(s2.kayitlar||[]).some(k=>k.ogrenciId===ogId)&&(S.odemeler.some(x=>x.ogrenciId===ogId&&x.sinifId===s2.id&&(x.tarih||'')>=son)||(S.ogrenciGecmisi||[]).some(e=>e.ogrenciId===ogId&&e.olay==='giris'&&e.sinifId===s2.id&&(e.tarih||'')>=son)));
  };
  Object.keys(grup).forEach(g=>{
    const [ogId,siId]=g.split('|');const si=S.siniflar.find(x=>x.id===siId);
    const harita={};
    grup[g].forEach(od=>(od.aylar||[]).forEach(a=>{(harita[a]=harita[a]||[]).push(od.tarih||'?');}));
    const cift=Object.keys(harita).filter(a=>harita[a].length>1);
    if(cift.length)r.tekrarDonem.push({ad:ogAd(ogId),sinif:si?si.ad:'(silinmiş sınıf)',not:cift.map(a=>ogDonemNo(a,ogId,siId)+' ('+harita[a].map(t=>formatDate(t)).join(' + ')+')').join(', ')});
    if(si&&!(si.kayitlar||[]).some(k=>k.ogrenciId===ogId)&&!(S.ogrenciGecmisi||[]).some(e=>e.ogrenciId===ogId&&e.olay==='cikis'&&(e.sinifId===siId||(!e.sinifId&&e.sinifAdi&&e.sinifAdi===si.ad)))&&!_baskaSinifaGecmis(ogId,siId,grup[g])&&S.ogrenciler.some(o=>o.id===ogId&&(o.durum||'aktif')==='aktif'))r.kayitsizOdeme.push({ad:ogAd(ogId),sinif:si.ad,not:grup[g].length+' ödeme var, sınıfta kaydı yok'});
  });
  // Ödemesi olduğu halde hakkı 0 görünen paketli grup öğrencileri (neden: tarih/dönem eksik mi, paket mi bitmiş)
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      if(k.tip!=='paket'||k.donduruldu)return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o||(o.durum||'aktif')!=='aktif')return;
      const ods=S.odemeler.filter(x=>x.ogrenciId===k.ogrenciId&&x.sinifId===si.id);
      if(!ods.length)return;
      const h=hesaplaKayit(k.ogrenciId,si.id);if(!h||h.hak>0)return;
      const tarihsiz=ods.filter(x=>!x.tarih).length,donemsiz=ods.filter(x=>x.odTip!=='tekders'&&!(x.aylar&&x.aylar.length)).length;
      const son=ods.map(x=>x.tarih).filter(Boolean).sort().pop();
      let neden;
      if(tarihsiz)neden=tarihsiz+' ödemede tarih yok';
      else if(donemsiz)neden=donemsiz+' ödemede dönem seçilmemiş (ders sayılmaz)';
      else return; // paket normal şekilde bitmiş: hata değil, bekleyen ödemelerde zaten görünür
      /* eski: */ if(0)neden='ödenen dersler bitmiş'+(son?' (son ödeme '+formatDate(son)+(h.bitisTarih?', bitiş '+formatDate(h.bitisTarih):'')+')':'')+' — yeni ödeme bekleniyor olabilir';
      r.hakSifir.push({ad:ogAd(k.ogrenciId),sinif:si.ad,not:ods.length+' ödeme var, hak 0: '+neden});
    });
  });
  // Bir ödemenin ilk dersi, önceki ödemenin son dersiyle AYNI güne düşüyorsa o gün iki kez sayılır (1 ders eksik). Yalnızca gösterir.
  S.siniflar.forEach(si=>{
    (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
      if(k.tip!=='paket')return;
      const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);if(!o)return;
      let dg;try{dg=hesaplaOdemeDersTarihleri(k.ogrenciId,si.id,false);}catch(_){return;}
      if(!dg||dg.length<2)return;
      const cak=[];
      for(let i=1;i<dg.length;i++){
        const a=dg[i-1].tarihler,b=dg[i].tarihler;
        if(a&&a.length&&b&&b.length&&a[a.length-1]===b[0])cak.push(formatDate(b[0])+(dg[i].od&&dg[i].od.tarih?' (ödeme '+formatDate(dg[i].od.tarih)+')':''));
      }
      if(cak.length)r.cakisma.push({ad:ogAd(k.ogrenciId),sinif:si.ad+((si.durum||'aktif')==='pasif'?' (kapalı sınıf)':''),not:'çakışan gün: '+cak.join(', ')+((o.durum||'aktif')!=='aktif'?' · pasif öğrenci':'')});
    });
  });
  // aynı ad-soyadlı birden fazla öğrenci kaydı
  const adlar={};S.ogrenciler.forEach(o=>{const a=((o.ad||'')+' '+(o.soyad||'')).trim().toLocaleLowerCase('tr');if(a)(adlar[a]=adlar[a]||[]).push(o);});
  Object.keys(adlar).filter(a=>adlar[a].length>1).forEach(a=>r.ayniAd.push({ad:((adlar[a][0].ad||'')+' '+(adlar[a][0].soyad||'')).trim(),sinif:'',not:adlar[a].length+' ayrı kayıt'+adlar[a].map(o=>(o.durum==='pasif'?' · pasif':'')+(ogAsistanMi(o)?' · asistan':'')).join('')}));
  try{egTutarFarklari().forEach(f=>r.egTutar.push({ad:f.ad,sinif:f.siAd+' · '+(f.idx+1)+'. dönem',not:egFarkMetin(f)}));}catch(e){}
  return r;
}
// Aynı öğrencinin aynı sınıftaki tekrarlı kayıtlarını TEK kayıtta birleştirir:
// ilk kayıt kalır, manuel haklar toplanır, kayıt yalnızca hepsi dondurulmuşsa dondurulmuş kalır.
// Dondurulmuşken taşınmış öğrencide yeni sınıfa, taşıma gününden geçerli 'dondur' olayı yazar.
// Yalnız o öğrencinin o sınıftaki geçmişine bir satır ekler; ödeme ve sınıf kaydı değişmez.
function tasinmisDonukDuzelt(ogId,siId,tarih){
  if(!yazabilir('sinif')){showToast(YAZMA_RED_MESAJ,'error');return;}
  const si=S.siniflar.find(x=>x.id===siId);const o=S.ogrenciler.find(x=>x.id===ogId);
  if(!si||!o||!tarih)return;
  const ad=((o.ad||'')+' '+(o.soyad||'')).trim();
  confirm_('Dondurmayı taşıma gününe işle',ad+' · '+si.ad+'\n'+formatDateTamYil(tarih)+' tarihinden itibaren dondurulmuş sayılacak. Bu tarihten beri geçen dersler hakkından düşmeyecek, bitiş tarihi ileri kayacak. Ödemelere ve sınıf kaydına dokunulmaz; öğrenci geçmişine tek satır eklenir.',async()=>{
    setSyncing(true);
    try{
      if(S.ogrenciGecmisi.some(g=>g.ogrenciId===ogId&&g.sinifId===siId&&g.olay==='dondur')){showToast('Zaten işlenmiş','success');}
      else{
        await ogrenciOlayEkle(ogId,siId,si.ad,'dondur',null,null,{tarih,ozet:'Dondurulmuşken taşındı; dondurma yeni sınıfa taşıma gününden işlendi'});
        _poll('ogrenciGecmisi');renderAll();
        showToast('Dondurma işlendi ✓','success');
      }
    }catch(e){showToast('İşlenemedi: '+e.message,'error');}
    setSyncing(false);
    veriKontrolAc();
  },false,'İşle');
}
function tekrarKayitBirlestir(siId,ogId){
  if(!yazabilir('sinif')){showToast(YAZMA_RED_MESAJ,'error');return;}
  const si=S.siniflar.find(x=>x.id===siId);if(!si)return;
  const kl=(si.kayitlar||[]).filter(k=>k.ogrenciId===ogId);if(kl.length<2)return;
  const o=S.ogrenciler.find(x=>x.id===ogId);
  const birlesik={...kl[0],manuelHak:kl.reduce((t,k)=>t+(k.manuelHak||0),0),manuelGecmis:kl.flatMap(k=>k.manuelGecmis||[]).sort((a,b)=>(a.zaman||0)-(b.zaman||0))};
  if(!birlesik.manuelGecmis.length)delete birlesik.manuelGecmis;
  if(!birlesik.manuelHak)delete birlesik.manuelHak;
  birlesik.donduruldu=kl.every(k=>k.donduruldu)?true:false;
  if(!birlesik.donduruldu)delete birlesik.donduruldu;
  const ozet=kl.map((k,i)=>(i+1)+'. kayıt: '+(k.tip==='paket'?'paket':'tek ders')+(k.manuelHak?', manuel hak '+k.manuelHak:'')+(k.donduruldu?', dondurulmuş':'')).join('\n');
  confirm_('Tekrarlı kaydı birleştir',((o?((o.ad||'')+' '+(o.soyad||'')).trim():'Öğrenci')+' · '+si.ad+'\n'+ozet+'\n→ Tek kayıt kalacak: '+(birlesik.manuelHak?'manuel hak '+birlesik.manuelHak:'manuel hak yok')+(birlesik.donduruldu?', dondurulmuş':'')+'. Ödemelere dokunulmaz.'),async()=>{
    let yeni=(si.kayitlar||[]).filter(k=>k.ogrenciId!==ogId||k.id===kl[0].id).map(k=>k.id===kl[0].id?birlesik:k);
    setSyncing(true);
    try{
      const fresh=await db.collection('siniflar').doc(siId).get();
      const guncel=fresh.exists?(fresh.data().kayitlar||[]):si.kayitlar;
      const g=guncel.filter(k=>k.ogrenciId===ogId);
      if(g.length<2){showToast('Zaten tek kayıt','success');setSyncing(false);return;}
      const b2={...g[0],manuelHak:g.reduce((t,k)=>t+(k.manuelHak||0),0),manuelGecmis:g.flatMap(k=>k.manuelGecmis||[]).sort((a,b)=>(a.zaman||0)-(b.zaman||0))};
      if(!b2.manuelGecmis.length)delete b2.manuelGecmis;
      if(!b2.manuelHak)delete b2.manuelHak;
      b2.donduruldu=g.every(k=>k.donduruldu);if(!b2.donduruldu)delete b2.donduruldu;
      yeni=guncel.filter(k=>k.ogrenciId!==ogId||k.id===g[0].id).map(k=>k.id===g[0].id?b2:k);
      await db.collection('siniflar').doc(siId).update({kayitlar:yeni});
      si.kayitlar=yeni;_poll('siniflar');
      ogrenciOlayEkle(ogId,siId,si.ad,'hak_degisti',null,null,{ozet:'Tekrarlı sınıf kaydı birleştirildi'});
      showToast('Kayıtlar birleştirildi ✓','success');
    }catch(e){showToast('Birleştirilemedi: '+e.message,'error');}
    setSyncing(false);
    veriKontrolAc();
  });
}
function veriKontrolAc(){
  const mevcut=document.getElementById('veri-kontrol');if(mevcut)mevcut.remove();
  const r=veriKontrolHesapla();
  const bolumler=[
    ['donenEksik',L3('Pasiften dönen: dersi eksik sayılan','Returned from inactive: missing lessons','Вернулись из неактивных: не хватает уроков'),L3('4 haftadan uzun pasif kalıp dönen öğrencide ikinci ödeme ya da hediye, öncekinin arkasına eklenmek yerine üstüne binmiş. Haklar değiştirilmedi, yalnızca rapor.','For students back after 4+ weeks inactive, the second payment or gift overlapped the previous one instead of following it. Nothing was changed, report only.','У вернувшихся после 4+ недель вторая оплата или подарок наложились на предыдущий пакет, а не добавились после него. Ничего не изменено, только отчёт.'),'var(--accent)'],
    ['manuelListe',L3('Manuel dersi olan öğrenciler','Students with manual lessons','Ученики с ручными уроками'),L3('Şu an kullanılmamış manuel dersi olan herkes.','Everyone who still has unused manual lessons.','Все, у кого остались неиспользованные ручные уроки.'),'var(--purple)'],
    ['hareketFark',L3('Ders hareketi tutmayan öğrenciler','Students whose lesson activity does not add up','Ученики, у которых движение уроков не сходится'),L3('Hareketlerin toplamı, ekranda görünen ders hakkından farklı. Fark, öğrencinin hareketlerinde Devreden Bakiye olarak yazar. Haklar değiştirilmedi, yalnızca rapor.','The activity total differs from the shown lesson balance. The difference appears as Opening Balance. Nothing was changed; report only.','Сумма операций отличается от показанного остатка. Разница записана как входящий остаток. Ничего не изменено, только отчёт.'),'var(--accent)'],
    ['manuelGeri',L3('Yeni ödemeyle geri gelen manuel dersler','Manual lessons restored by a new payment','Ручные уроки, вернувшиеся с новой оплатой'),L3('Paketi bittikten sonra günü geçen manuel dersler, yeni ödeme girilince yeniden kullanılabilir görünüyor. Haklar değiştirilmedi, yalnızca rapor. Elle düştükleriniz hesaba katılır; fazla düşülen varsa ayrıca yazar.','Manual lessons whose dates passed after the package ended show as available again once a new payment is entered. Nothing was changed, report only. Manual corrections are taken into account; over-removals are shown too.','Ручные уроки, прошедшие после окончания пакета, снова доступны после новой оплаты. Ничего не изменено, только отчёт. Ручные исправления учтены; лишние снятия тоже показаны.'),'var(--accent)'],
    ['manuelHak','Grup dersi: manuel (+) haklar','Manuel hakkı olup hesaba katılmayan öğrenciler (paket tipi değil ya da hiç ödemesi yok).','var(--purple)'],
    ['ozelDusmeyen','Özel ders: saati geçmiş ama düşülmemiş','Ders saati geçti, paketten saat düşülmedi (ödeme bu yüzden istenmiyor olabilir).','var(--accent)'],
    ['ozelDusumEksik','Özel ders: düşüldü ama paket eksik işlenmiş','Ders "düşüldü" görünüyor ama paketten eksik/hiç saat düşülmemiş.','var(--amber)'],
    ['tekrarKayit','Sınıfta tekrarlı öğrenci kaydı','Aynı öğrenci aynı sınıfta birden fazla kez kayıtlı (liste ve sayılarda tek sayılıyor).','var(--accent)'],
    ['tekrarDonem','Aynı dönem birden fazla ödemede','Aynı dönem iki ödemede yazılı (hesapta tekrar ders yazılmıyor; kaydı Ödemeler\'den düzeltebilirsin).','var(--amber)'],
    ['hakSifir','Ödemesi var ama hakkı 0 görünen paket','Ödeme kaydı var ama tarih ya da dönem eksik olduğu için ders sayılmıyor. Paketi normal biten öğrenciler burada gösterilmez.','var(--accent)'],
    ['cakisma','Ödeme, önceki paketin son ders gününe denk geliyor','Yeni paketin ilk dersi öncekinin son dersiyle aynı güne düşüyor, o gün iki kez sayılıyor (1 ders eksik görünür). Henüz düzeltilmedi; pasif öğrenciler ve kapalı sınıflar da dahil, düzeltmeden etkilenecek tüm kayıtları gösterir.','var(--amber)'],
    ['zincirFark','Eski kuralla hesaplanan ödeme: hak yeni kuraldan farklı','3 Aralık 2026 öncesi girilip sonradan düzenlenmemiş ödemeler eski kuralla hesaplanır (geç ödemede paket önceki paketin bitişinden başlamaz, ders günü çakışırsa o gün bir kez sayılır). Yeni kurala göre hesaplansaydı ders hakkı farklı çıkan öğrenciler burada. Karar sende: fark kadar manuel hak ekleyip çıkarabilir ya da ödeme tarihini düzenleyebilirsin. Henüz hiçbir kayıt değiştirilmedi.','var(--amber)'],
    ['ilkOdemeGun','İlk ödemesi sınıf gününden farklı güne girilmiş','İlk paket ödemesinin haftanın günü sınıfın ders gününden farklı. Öğrenci ilk derse ödemeden önce girdiyse o ders pakete sayılmamış olabilir (bilgi amaçlı, kayıtlara dokunulmaz).','var(--amber)'],
    ['tasinmisDonuk','Dondurulmuş görünen ama dondurma işlemeyen kayıt','Kayıt "donduruldu" işaretli ama bu sınıfta dondurma olayı yok (dondurulmuşken başka sınıfa taşınmış). Dondurma işlemediği için dersler sayılmaya devam ediyor olabilir. Bilgi amaçlı, kayıtlara dokunulmaz.','var(--cyan)'],
    ['egTutar','Eğitmen ödemesi: ödendikten sonra tutarı değişen dönem','Tik atıldığı andaki tutar ile şimdiki hesap farklı (iade, geç gelen ödeme, öğrenci taşıması ya da aktif sınıf sayısı değişimi). Fark bir sonraki dönem ödemesinde düşülür ya da eklenir; Gider Raporu\'ndaki dönem satırından "Not edildi" ile kapatılır.','var(--amber)'],
    ['ayniAd','Aynı ad-soyadda birden fazla öğrenci','Aynı kişi iki kez açılmış olabilir.','var(--purple)'],
    ['kayitsizOdeme','Sınıfta kaydı olmayan ödeme','Öğrenci o sınıftan çıkarılmış ama ödemesi duruyor.','var(--cyan)'],
    ['odemesizKayit','Ödemesi olmayan paket kaydı','Paketli kayıt var ama hiç ödeme girilmemiş.','var(--cyan)'],
    ['ozelPasif','Pasif ama özel ders paketi süren','Öğrenci pasif durumda ama özel ders paketinde saat var. Derslere devam ediyorsa aktife alın.','var(--amber)'],
    ['pasifArti','Pasif öğrenci: artı dersi olan','Pasife alındığı anda ödenmiş dersi (+) kalan pasif öğrenciler. 4 hafta ve daha uzun pasif kalanın hakkı sıfırlanır, listede görünmez. Dersleri pasif süresince donar; aktife alınınca kalan hakla devam eder (bilgi amaçlı).','var(--green)'],
    ['pasifHak','Pasif öğrenci: kalan hak ya da gecikmeli','3 aydan fazla süre önce pasife alınmış ve pasife alındığı anda dersi (+) ya da ödemesi gecikmiş (−) olan pasif öğrenciler. Aktife alınınca bu değerden devam eder (bilgi amaçlı).','var(--amber)']
  ];
  const toplam=bolumler.reduce((n,b)=>n+r[b[0]].length,0);
  const html=bolumler.map(b=>{
    const l=r[b[0]];
    return '<div style="margin-bottom:10px;border:1.5px solid color-mix(in srgb,'+b[3]+' 55%,transparent);border-left:4px solid '+b[3]+';border-radius:var(--radius-sm);background:var(--surface2);padding:8px 10px;">'
      +'<div style="display:flex;align-items:center;gap:8px;"><span style="font-family:Inter,sans-serif;font-size:18px;font-weight:600;color:var(--text);">'+l.length+'</span><b style="font-size:13px;color:var(--text);font-weight:600;">'+b[1]+'</b></div>'
      +'<div style="font-size:11.5px;color:var(--text3);margin:2px 0 '+(l.length?'6':'0')+'px;">'+b[2]+'</div>'
      +l.slice(0,b[0]==='manuelGeri'?1000:40).map(x=>'<div style="padding:4px 0;border-top:1px solid var(--border2);font-size:12.5px;"><b style="font-weight:600;color:var(--text);">'+waHtmlEsc(x.ad)+'</b>'+(x.sinif?' <span style="color:var(--text2);">· '+waHtmlEsc(x.sinif)+'</span>':'')+'<div style="color:var(--text3);font-size:11.5px;white-space:pre-line;overflow-wrap:anywhere;">'+waHtmlEsc(x.not)+'</div>'+(x.islem?'<button class="btn" style="margin-top:4px;padding:4px 12px;font-size:12px;" onclick="'+x.islem+'">'+(x.islemEtiket||'Birleştir')+'</button>':'')+'</div>').join('')
      +(l.length>40&&b[0]!=='manuelGeri'?'<div style="font-size:11.5px;color:var(--text3);padding-top:4px;">… ve '+(l.length-40)+' kayıt daha</div>':'')
      +'</div>';
  }).join('');
  const ov=document.createElement('div');ov.id='veri-kontrol';
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(8,8,14,.72);display:flex;align-items:flex-start;justify-content:center;padding:max(16px,calc(env(safe-area-inset-top,0px) + 8px)) 14px max(16px,env(safe-area-inset-bottom,0px));';
  ov.onclick=e=>{if(e.target===ov)ov.remove();};
  ov.innerHTML='<div style="background-color:var(--surface);border:2px solid #d9ac52b0;border-radius:var(--radius);width:100%;max-width:420px;max-height:100%;display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,0,0,.6);">'
    +'<div style="padding:14px 16px 8px;border-bottom:1px solid #d9ac52a6;"><div style="font-family:Inter,sans-serif;font-size:19px;font-weight:600;color:#d9ac52;">Veri Kontrolü</div>'
    +'<div style="font-size:12px;color:var(--text2);margin-top:2px;">'+(toplam?toplam+' şüpheli kayıt bulundu. Bu ekran yalnızca gösterir, hiçbir veriyi değiştirmez.':'Şüpheli kayıt bulunamadı.')+'</div></div>'
    +'<div style="overflow-y:auto;padding:12px 14px;flex:1;">'+html+'</div>'
    +'<div style="padding:8px 14px 12px;"><button class="btn" style="width:100%;" onclick="document.getElementById(\'veri-kontrol\').remove()">Kapat</button></div></div>';
  document.body.appendChild(ov);
}
function ogKartBilgiAc(ev){
  if(ev){ev.stopPropagation();ev.preventDefault();}
  const mevcut=document.getElementById('og-kart-bilgi');if(mevcut){mevcut.remove();return;}
  const T=OG_BILGI_METIN[LANG]||OG_BILGI_METIN.tr;
  const d=ogDagilimHesapla();
  const ov=document.createElement('div');ov.id='og-kart-bilgi';
  ov.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(8,8,14,.72);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:max(20px,calc(env(safe-area-inset-top,0px) + 8px)) 20px max(20px,env(safe-area-inset-bottom,0px));';
  ov.onclick=()=>ov.remove();
  const satir=(sayi,etiket,renk)=>'<div style="display:flex;align-items:center;gap:10px;padding:5px 10px;margin-bottom:4px;background:var(--surface2);border:1.5px solid color-mix(in srgb,'+renk+' 60%,transparent);border-left:4px solid '+renk+';border-radius:var(--radius-sm);">'
    +'<span style="font-family:Inter,sans-serif;font-size:18px;font-weight:600;color:var(--text);min-width:30px;">'+sayi+'</span>'
    +'<span style="font-size:13.5px;color:var(--text2);line-height:1.3;">'+etiket+'</span></div>';
  const etiket=(txt,renk)=>'<span style="font-size:9px;font-weight:700;letter-spacing:.08em;padding:2px 6px;border-radius:6px;background:'+renk+'22;color:'+renk+';margin-left:6px;vertical-align:middle;">'+txt+'</span>';
  let dagilim=satir(d.kSinif,T.sadeceSinif,'var(--purple)')+satir(d.kOzel,T.sadeceOzel,'var(--cyan)')+satir(d.kIkisi,T.ikisi,'var(--amber)');
  if(d.kDiger)dagilim+=satir(d.kDiger,T.diger,'var(--text3)');
  const cokluListe=d.coklu.length?d.coklu.map(c=>'<div style="padding:5px 0;border-top:1px solid var(--border);font-size:12.5px;"><b style="font-weight:600;">'+waHtmlEsc(c.ad)+'</b><div style="color:var(--text3);font-size:11.5px;">'+c.siniflar.map(waHtmlEsc).join(' · ')+'</div></div>').join(''):'<div style="font-size:12px;color:var(--text3);">'+T.yok+'</div>';
  const tekListe=d.tekDers.length?d.tekDers.map(c=>'<div style="padding:5px 0;border-top:1px solid var(--border);font-size:12.5px;"><b style="font-weight:600;">'+waHtmlEsc(c.ad)+'</b><div style="color:var(--text3);font-size:11.5px;">'+c.siniflar.map(waHtmlEsc).join(' · ')+'</div></div>').join(''):'<div style="font-size:12px;color:var(--text3);padding:4px 0;">'+T.tekYok+'</div>';
  const dondurListe=d.dondurulmus.length?d.dondurulmus.map(c=>'<div style="padding:5px 0;border-top:1px solid var(--border);font-size:12.5px;"><b style="font-weight:600;">'+waHtmlEsc(c.ad)+'</b><div style="color:var(--text3);font-size:11.5px;">'+c.siniflar.map(waHtmlEsc).join(' · ')+'</div></div>').join(''):'<div style="font-size:12px;color:var(--text3);">'+T.dondurYok+'</div>';
  ov.innerHTML='<div class="ogb" onclick="event.stopPropagation()" style="background:linear-gradient(160deg,#ff6b6b14,transparent 55%);background-color:var(--surface);border:2px solid #ff6b6bb0;border-radius:var(--radius);padding:14px;width:100%;max-height:100%;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 30px #ff6b6b30;"><div class="ogb-ic">'
    +'<div class="ogb-grid"><div class="ogb-sol">'+'<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);">'+T.baslik+etiket(T.kisi,'#ff6b6b')+'</div>'
    +'<div style="font-family:Inter,sans-serif;font-size:42px;font-weight:600;color:var(--text);line-height:1.1;margin:2px 0;">'+d.toplam+'</div>'
    +'<div style="font-size:11.5px;color:var(--text3);margin-bottom:12px;">'+T.alt+'</div>'
    +'<div style="font-size:11px;font-weight:600;color:var(--text3);margin-bottom:6px;">'+T.dag+'</div>'
    +dagilim
    +'</div><div class="ogb-sag"><div class="ogb-hr" style="height:1px;background:var(--border2);margin:14px 0 12px;"></div>'
    +'<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);margin-bottom:8px;">'+T.grup+'</div>'
    +satir(d.sinifKisi,T.sinifKisi+etiket(T.kisi,'#ff6b6b'),'var(--purple)')
    +satir(d.coklu.length,T.coklu+etiket(T.kisi,'#ff6b6b'),'var(--green)')
    +'<details style="margin:0 0 6px 4px;"><summary style="font-size:12px;color:var(--accent);cursor:pointer;padding:2px 0;">'+T.coklu_ac+'</summary><div style="margin-top:4px;">'+cokluListe+'</div></details>'
    +satir(d.kayitToplam,T.kayit+etiket(T.kayitEt,'#a78bfa'),'var(--accent)')
    +'<div style="font-size:11.5px;color:var(--text3);line-height:1.5;">'+T.kayitNot.replace('{k}',d.coklu.length).replace('{f}',d.kayitToplam-d.sinifKisi)+'</div>'
    +'<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);margin:14px 0 8px;">'+T.tek+'</div>'
    +satir(d.tekDers.length,T.tekKisi+etiket(T.kisi,'#ff6b6b'),'var(--amber)')
    +'<details style="margin:0 0 6px 4px;"><summary style="font-size:12px;color:var(--accent);cursor:pointer;padding:2px 0;">'+T.coklu_ac+'</summary><div style="margin-top:4px;">'+tekListe+'</div></details>'
    +'<div style="font-size:11.5px;color:var(--text3);line-height:1.5;">'+T.tekNot+'</div>'
    +'<div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);margin:14px 0 8px;">'+T.dondur+'</div>'
    +satir(d.dondurulmus.length,T.dondurKisi+etiket(T.kisi,'#ff6b6b'),'var(--cyan)')
    +'<details style="margin:0 0 6px 4px;"><summary style="font-size:12px;color:var(--accent);cursor:pointer;padding:2px 0;">'+T.coklu_ac+'</summary><div style="margin-top:4px;">'+dondurListe+'</div></details>'
    +'<div style="font-size:11.5px;color:var(--text3);line-height:1.5;">'+T.dondurNot+'</div></div></div>'
    +'<button class="btn btn-accent" style="width:100%;margin-top:14px;" onclick="document.getElementById(\'og-kart-bilgi\').remove()">'+({tr:'Tamam',en:'OK',ru:'ОК'}[LANG]||'Tamam')+'</button></div></div>';
  document.body.appendChild(ov);
  ogbSigdir(ov);ov.querySelectorAll('details').forEach(x=>x.addEventListener('toggle',()=>{if(!x.open)return;const p=ov.querySelector('.ogb');if(!p)return;setTimeout(()=>{const a=x.getBoundingClientRect(),b=p.getBoundingClientRect();if(a.bottom>b.bottom-8)p.scrollBy({top:a.bottom-b.bottom+12,behavior:'smooth'});},30);}));
}
function renderAnasayfa(){
  const aktifOgSayisi=S.ogrenciler.filter(ogSayilanAktifMi).length;
  const toplamEl=document.getElementById('st-ogrenci-toplam');if(toplamEl)toplamEl.textContent=aktifOgSayisi; // kırılım penceresinde gösterilen genel toplam
  // Aktif öğrencilerin kırılımı: yalnız sınıf / yalnız özel ders / ikisi de / diğer.
  // Sınıfta = kapalı olmayan bir sınıfa kayıtlı; özel derste = aktif (saati kalan) özel ders paketi var.
  const kirilimSinifta=new Set();
  S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;(si.kayitlar||[]).forEach(k=>kirilimSinifta.add(k.ogrenciId));});
  const kirilimOzelde=new Set(S.ozelPaketler.filter(ozelPaketAktifMi).map(p=>p.ogrenciId));
  let kSinif=0,kOzel=0,kIkisi=0,kDiger=0;
  S.ogrenciler.filter(ogSayilanAktifMi).forEach(o=>{
    const g=kirilimSinifta.has(o.id),oz=kirilimOzelde.has(o.id);
    if(g&&oz)kIkisi++;else if(g)kSinif++;else if(oz)kOzel++;else kDiger++;
  });
  const kirilimEl=document.getElementById('st-ogrenci-kirilim');
  if(kirilimEl)kirilimEl.textContent=[kSinif+' '+t('kirilim_sinif'),kOzel+' '+t('kirilim_ozel'),kIkisi+' '+t('kirilim_ikisi')].concat(kDiger?[kDiger+' '+t('kirilim_diger')]:[]).join(' · ');
  // Kayıt = kapalı olmayan sınıflardaki aktif öğrenci kayıtları; birden fazla sınıfa giren öğrenciler ayrıca belirtilir
  const kayitSayac={};
  S.siniflar.forEach(si=>{
    if((si.durum||'aktif')==='pasif')return;
    (si.kayitlar||[]).forEach(k=>{
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
      if(og&&ogSayilanAktifMi(og))kayitSayac[k.ogrenciId]=(kayitSayac[k.ogrenciId]||0)+1;
    });
  });
  const aktifKayitSayisi=Object.values(kayitSayac).reduce((a,b)=>a+b,0);
  const coklu=Object.values(kayitSayac).filter(n=>n>1).length;
  const kayitEl=document.getElementById('st-kayit');
  if(kayitEl)kayitEl.textContent=Object.keys(kayitSayac).length; // tekil öğrenci sayısı
  document.getElementById('st-ogrenci').textContent=Object.keys(kayitSayac).length; // kart: sınıfa kayıtlı tekil kişi sayısı
  const kayitColuEl=document.getElementById('st-kayit-coklu');
  if(kayitColuEl)kayitColuEl.textContent=coklu?' ('+t('kayit_coklu').replace('{n}',coklu).replace('{k}',aktifKayitSayisi)+')':'';
  document.getElementById('st-sinif').textContent=S.siniflar.filter(s=>s.durum!=='pasif').length;
  {
    const sAktif=S.siniflar.filter(s=>s.durum!=='pasif'),sKapali=S.siniflar.length-sAktif.length;
    const gunAd=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'][simdikiZaman().getDay()];
    const bugunDers=sAktif.filter(s=>s.gun===gunAd).length;
    const sd=document.getElementById('st-sinif-detay');
    const bugunOzel=(S.ozelSeanslar||[]).filter(x=>x.tarih===bugunTarih()&&x.saat!=null).length;
    const _bh=(cls,metin)=>'<div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><span class="bil-hap '+cls+'" style="white-space:nowrap;max-width:100%;">'+metin+'</span></div>';
    if(sd)sd.innerHTML='<div style="text-align:right;margin-bottom:4px;font-size:10.5px;font-weight:600;color:var(--text2);">📅 '+t('bugun')+'</div>'
      +_bh('bil-manuel','<b style="font-weight:600;">'+bugunDers+' '+t('sinif_kucuk_ders')+'</b>')
      +_bh('bil-donem','🎓 <b style="font-weight:600;">'+bugunOzel+' '+L3('özel ders','private','частных')+'</b>');
  }
  const yaklasanlar=getYaklasanlar();document.getElementById('st-yaklasan').textContent=yaklasanlar.length;
  const bk=ayKey(simdikiZaman().getFullYear(),simdikiZaman().getMonth()+1);
  const _ah=ayHesapla(bk,ayBilgiHazirla());
  const total=_ah.toplamGelir;
  const netTotal=_ah.net;
  const fmt=v=>v>=1000?Math.round(v/1000)+'K':(Math.round(v)||'0');
  document.getElementById('st-odeme').textContent=fmt(total);
  document.getElementById('st-net').textContent=fmt(netTotal);
  const ggGelirEl=document.getElementById('gg-st-gelir');if(ggGelirEl)ggGelirEl.textContent=Math.round(total).toLocaleString(LC())+' ₺';
  const ggNetEl=document.getElementById('gg-st-net');if(ggNetEl){ggNetEl.textContent=Math.round(netTotal).toLocaleString(LC())+' ₺';ggNetEl.dataset.isaret=Math.abs(netTotal)<0.5?'0':(netTotal<0?'-':'+');}
  const el=document.getElementById('anasayfa-alerts');

  // ── Paket Yenileme Zamanı ──────────────────────────────
  let html='';

  // Gün sırası (Süreye Göre): Pazartesi→Pazar
  const YEN_GUNLER=['pazartesi','salı','çarşamba','perşembe','cuma','cumartesi','pazar'];
  function yenGunIdx(si){const i=YEN_GUNLER.indexOf(String((si&&si.gun)||'').toLocaleLowerCase('tr').trim());return i<0?99:i;}
  function yenGunSirala(items){
    return items.slice().sort((a,b)=>yenGunIdx(a.sinif)-yenGunIdx(b.sinif)
      ||String(a.sinif.saat||'').localeCompare(String(b.sinif.saat||''))
      ||String(a.sinif.ad||'').localeCompare(String(b.sinif.ad||''),'tr')
      ||(a.og.ad+' '+(a.og.soyad||'')).localeCompare(b.og.ad+' '+(b.og.soyad||''),'tr'));
  }
  function yenGunBaslikHtml(si,ilk){
    const g=yenGunIdx(si)<99?si.gun:L3('Gün belirtilmemiş','No day set','День не указан');
    return '<div class="yen-gun-baslik" style="display:flex;align-items:center;gap:8px;padding:'+(ilk?'0':'6px')+' 2px 4px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);"><span>'+g+'</span><span style="flex:1;height:1px;background:color-mix(in srgb,var(--text) 18%,transparent);"></span></div>';
  }

  // Yenileme accordion helper
  function yenAccordion(grupId,baslik,items,badgeHtml,renkBar){
    const acik=YEN_ACIK.has(grupId);
    const _gunlu=(grupId==='yen_bitti'||grupId==='yen_son');if(_gunlu)items=yenGunSirala(items);let _sonGun=null;
    const kartlar=items.map(({og,kayit,sinif,dl,hesap})=>{
      let _gb='';if(_gunlu){const _gi=yenGunIdx(sinif);if(_gi!==_sonGun){_gb=yenGunBaslikHtml(sinif,_sonGun===null);_sonGun=_gi;}}
      const gh=hesap?hesap.hak:kayit.hak,gb=hesap?hesap.bitisTarih:kayit.bitisTarih;
      const bitti=gh<=0;
      const cls=bitti?'urgent':'soon';
      const dc=bitti?'gd-red':'gd-amber';
      const bc=bitti?'badge-red':'badge-amber';
      const dt=bitti?t('paket_bitti'):t('son_ders_kaldi');
      return _gb+`<div class="pay-alert ${cls}" style="margin-bottom:6px;padding:8px 10px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
            <div class="glow-dot ${dc}" style="flex-shrink:0;"></div>
            <div style="min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div>
          </div>
          <span class="badge ${bc}" style="flex-shrink:0;white-space:nowrap;font-size:10px;">${dt}</span>
        </div>
        <div class="yen-kart-bilgi">${(()=>{const _m=manuelHakEtiketi(hesap)?manuelHakEtiketi(hesap).trim().replace(/^\(|\)$/g,''):'';const _d='<span class="bil-hap '+(bitti?'bil-yen-bitti':'bil-yen-son')+'">'+kalanDersMetni(hesap,gh)+'</span>';const _t='<span class="bil-hap">'+bitisKisa(gb)+'</span>';return '<div class="bil-satir" style="font-size:11px;"><span class="bil-hap">'+sinif.ad+'</span></div>'+'<div class="bil-satir bil-sar" style="font-size:11px;">'+_d+_t+'</div>';})()}</div>
        <div class="yen-btn-satir">${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''),sinif.ad,dl,dl<=0?'doldu':dl<=3?'yakin':'hatirla')}<button class="btn btn-green btn-sm" onclick="openOdemeModal('${og.id}','${sinif.id}')">＋ ${L3('Ödeme','Payment','Оплата')}</button><button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al','Deactivate','В пассив')}</button><button class="btn btn-cyan btn-sm" onclick="anaKayitDondur('${sinif.id}','${kayit.id}')">${kayit.donduruldu?'▶ '+(L3('Devam','Resume','Возобн.')):'🥶 '+(L3('Dondur','Freeze','Заморозить'))}</button></div>
      </div>`;
    }).join('');
    return `<div class="odeme-sinif-grup" style="margin-bottom:8px;overflow:hidden;${renkBar?`--grup-renk:${renkBar};`:''}">
      <div class="odeme-sinif-baslik" onclick="toggleYenGrup('${grupId}')" style="padding:12px 14px;">
        <div style="min-width:0;">
          <div style="font-size:14px;font-weight:600;color:var(--text);">${baslik}</div>
          ${badgeHtml}
        </div>
        <span class="odeme-sinif-chevron${acik?' open':''}" id="yen-chev-${grupId}">›</span>
      </div>
      <div id="yen-body-${grupId}" style="padding:8px 10px 4px;${acik?'display:block':'display:none'}">
        ${kartlar}
      </div>
    </div>`;
  }

  if(yaklasanlar.length){
    const _yAc=!!window.YEN_ACIK;
    const _yT=yenSay(yaklasanlar);
    const _yMap={};
    yaklasanlar.forEach(it=>{const m=(_yMap[it.sinif.id]=_yMap[it.sinif.id]||{si:it.sinif,b:0,s:0});if(yenHak(it)<=0)m.b++;else m.s++;});
    const _yHap=(n,renk)=>`<span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:34px;height:30px;border-radius:99px;font-size:12px;font-weight:700;font-family:Inter,sans-serif;${n?`color:${renk};background:color-mix(in srgb,${renk} 14%,transparent);border:1px solid color-mix(in srgb,${renk} 50%,transparent);`:'color:var(--text3);background:color-mix(in srgb,var(--text3) 8%,transparent);border:1px solid color-mix(in srgb,var(--text3) 32%,transparent);'}">${n||'–'}</span>`;
    const _yHap2=(n,renk,et,w)=>`<span class="tek-satir-sigdir" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:${w}px;height:26px;padding:0 6px;border-radius:99px;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;font-family:Inter,sans-serif;${n?`color:${renk};background:color-mix(in srgb,${renk} 14%,transparent);border:1px solid color-mix(in srgb,${renk} 50%,transparent);`:'color:var(--text3);background:color-mix(in srgb,var(--text3) 8%,transparent);border:1px solid color-mix(in srgb,var(--text3) 32%,transparent);'}">${n?n+' '+et:'–'}</span>`;
    const _yEtB=L3('Paket Bitti','Finished','Закончен'),_yEtS=L3('Son Ders','Last Lesson','Посл. урок');
    const _yTop=`<div class="yen-top" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;"><span style="flex:1;"></span><span style="display:flex;gap:6px;flex-shrink:0;">${_yHap2(_yT.bitti,'var(--accent)',_yEtB,84)}${_yHap2(_yT.son,'var(--amber)',_yEtS,74)}</span></div>`;
    const _ySatir=Object.values(_yMap).sort((a,b)=>yenGunIdx(a.si)-yenGunIdx(b.si)||String(a.si.saat||'').localeCompare(String(b.si.saat||''))||a.si.ad.localeCompare(b.si.ad,'tr'))
      .map(m=>{const _bg=yenGunIdx(m.si)===((simdikiZaman().getDay()+6)%7);return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:var(--bosluk,4px);">
        <span class="tek-satir-sigdir${_bg?' yen-bugun':''}" style="display:flex;align-items:center;box-sizing:border-box;min-width:0;flex:1;height:26px;padding:0 12px;border-radius:99px;font-size:12px;white-space:nowrap;color:var(--text);border:1px solid color-mix(in srgb,var(--text) 24%,transparent);background:color-mix(in srgb,var(--text) 5%,transparent);">${waHtmlEsc(m.si.ad)}</span>
        <span style="display:flex;gap:6px;flex-shrink:0;">${_yHap2(m.b,'var(--accent)',_yEtB,84)}${_yHap2(m.s,'var(--amber)',_yEtS,74)}</span></div>`;}).join('');
    const _yBlok=(n,etiket,renk)=>`<div style="flex:1 1 0;min-width:0;box-sizing:border-box;padding:8px 12px;border-radius:12px;border:1px solid color-mix(in srgb,${renk} 45%,transparent);border-left:3px solid ${renk};background:color-mix(in srgb,${renk} 9%,transparent);">
        <div style="font-family:Inter,sans-serif;font-size:28px;font-weight:600;line-height:1.1;color:${renk};">${n}</div>
        <div class="tek-satir-sigdir" style="font-size:11px;letter-spacing:.03em;color:var(--text2);margin-top:2px;white-space:nowrap;">${etiket}</div></div>`;
    html+=`<div class="yen-bolum" id="yen-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleYenBolum(event)">
      <span class="sec-title">${t('lbl_paket_yenileme')}</span>
      <span class="odeme-sinif-chevron${_yAc?' open':''}" id="yen-chev">›</span>
      <div class="grp-seg" id="yen-sekmeler" style="display:${_yAc?'flex':'none'};cursor:default;" onclick="event.stopPropagation()">
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sinif'?' active':''}" onclick="setYenGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sure'?' active':''}" onclick="setYenGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>
    <div id="yen-ozet" style="display:${_yAc?'none':'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleYenBolum(event)">
      <div hidden style="display:none!important;"></div>
      ${_ySatir}${_yTop}
    </div>
    <div id="yen-icerik" style="display:${_yAc?'block':'none'};">`;

    if(YEN_GRUPLAMA==='sinif'){
      // Sınıf bazlı
      const sinifMap={};
      yaklasanlar.forEach(item=>{
        const siAd=item.sinif.ad;
        if(!sinifMap[siAd])sinifMap[siAd]={si:item.sinif,items:[]};
        sinifMap[siAd].items.push(item);
      });
      Object.entries(sinifMap).sort((a,b)=>yenGunIdx(a[1].si)-yenGunIdx(b[1].si)||String(a[1].si.saat||'').localeCompare(String(b[1].si.saat||''))||a[0].localeCompare(b[0],'tr')).forEach(([siAd,{si,items}])=>{
        const acilIdx=S.siniflar.findIndex(s=>s.id===si.id);
        const renk=RENK_BAR[acilIdx%RENK_BAR.length]||'var(--cyan)';
        const _ys=yenSay(items);
        let badge=`<div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">`;
        if(_ys.bitti)badge+=`<span class="badge badge-red" style="font-size:10px;">${_ys.bitti} ${t('paket_bitti_kucuk')}</span>`;
        if(_ys.son)badge+=`<span class="badge badge-amber" style="font-size:10px;">${_ys.son} ${t('son_ders_kucuk')}</span>`;
        badge+='</div>';
        html+=yenAccordion('yen_sinif_'+si.id,siAd,items,badge,renk);
      });
    } else {
      // Süre bazlı
      const gruplar=[
        {id:'yen_bitti',baslik:t('paket_bitti_baslik'),items:[],renk:'var(--accent)'},
        {id:'yen_son',baslik:t('son_ders_baslik'),items:[],renk:'var(--amber)'},
      ];
      yaklasanlar.forEach(item=>{gruplar[yenHak(item)<=0?0:1].items.push(item);});
      gruplar.forEach(g=>{
        if(!g.items.length)return;
        const badge=`<div style="margin-top:3px;"><span class="badge badge-${g.id==='yen_bitti'?'red':'amber'}" style="font-size:10px;">${ogrenciAdet(g.items.length)}</span></div>`;
        html+=yenAccordion(g.id,g.baslik,g.items,badge,g.renk);
      });
    }
    html+='</div></div>';
  } else {
    html+='<div class="yen-bolum"><div class="sec-header" style="margin-top:0;"><span class="sec-title">'+t('lbl_paket_yenileme')+'</span></div><div class="empty" style="padding:14px 0 10px;"><div class="empty-icon" style="font-size:26px;">✓</div><div class="empty-text">'+t('yaklasan_yok')+'</div></div></div>';
  }

  // Bekleyen Ödeme — sınıfa eklenmiş ama bu ay hiç ödemesi olmayan aktif paket öğrencileri
  const bekGruplar={};
  const bekYeniKayit=[];
  const aktifOgrenciler=S.ogrenciler.filter(ogSayilanAktifMi);
  aktifOgrenciler.forEach(og=>{
    const kayitliSiniflar=S.siniflar.filter(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===og.id));
    if(!kayitliSiniflar.length){
      // Sadece özel ders öğrencisiyse (işaretli ya da en az bir özel paketi varsa) bekleyen ödeme listesine düşmesin
      const ozelDersOgrencisiMi=og.sadeceOzelDers||S.ozelPaketler.some(p=>p.ogrenciId===og.id);
      if(!ozelDersOgrencisiMi)bekYeniKayit.push(og);
      return;
    }
    kayitliSiniflar.forEach(si=>{
      if((si.durum||'aktif')==='pasif')return; // kapalı sınıf için ödeme beklenmez
      const kayit=(si.kayitlar||[]).find(k=>k.ogrenciId===og.id);
      if(kayit&&kayit.donduruldu)return;
      if(kayit&&kayit.tip==='tekders')return;
      const buAyOdendi=S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id&&odemeAyiKapsiyorMu(o,bk));
      if(!buAyOdendi){
        // Daha önce ödeme alınmış ve ders hakkı (manuel dahil) hâlâ sürüyorsa ödeme beklenmez
        const _hicOd=!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id);
        const _h=hesaplaKayit(og.id,si.id);
        if(!_hicOd&&_h&&(_h.hak||0)>0)return;
        if(!bekGruplar[si.ad])bekGruplar[si.ad]={si,ogList:[]};
        bekGruplar[si.ad].ogList.push(og);
      }
    });
  });
  const yaklasanOgSiSet=new Set(yaklasanlar.map(y=>y.og.id+'_'+y.sinif.id));
  Object.values(bekGruplar).forEach(g=>{g.ogList=g.ogList.filter(og=>!yaklasanOgSiSet.has(og.id+'_'+g.si.id));});
  const bekGrupSirali=Object.keys(bekGruplar).sort((a,b)=>a.localeCompare(b,'tr'));
  const herhangiVar=bekYeniKayit.length>0||bekGrupSirali.some(k=>bekGruplar[k].ogList.length>0);

  // Tüm bekleyenler düz liste
  const tumBekleyenler=[];
  bekYeniKayit.forEach(og=>tumBekleyenler.push({og,si:null,hicOdeme:true,yeniKayit:true}));
  bekGrupSirali.forEach(siAd=>{
    const {si,ogList}=bekGruplar[siAd];
    ogList.forEach(og=>{
      const hicOdemeYok=!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id);
      tumBekleyenler.push({og,si,siAd,hicOdeme:hicOdemeYok,yeniKayit:false});
    });
  });

  function ogKarti(item){
    const {og,si,siAd,hicOdeme,yeniKayit}=item;
    if(yeniKayit){
      return `<div class="pay-alert soon" style="margin-bottom:8px;">
        <div class="cs-ust" style="align-items:flex-start;"><div style="min-width:0;flex:1;font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div><span class="cs-sag"><span class="badge badge-amber" style="white-space:nowrap;">${t('yeni_kayit')}</span></span></div>
        <div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;"><span class="bil-hap">${t('henuz_sinifa_eklenmedi')}</span></div>
        <div class="yen-btn-satir" style="margin-top:6px;">${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''))}<button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al','Deactivate','В пассив')}</button></div>
      </div>`;
    }
    const kayitX=(si.kayitlar||[]).find(k=>k.ogrenciId===og.id);
    const alertCls=hicOdeme?'soon':'ok';
    const dotCls=hicOdeme?'gd-amber':'gd-orange';
    const badgeCls=hicOdeme?'badge-amber':'badge-orange';
    const badgeTxt=hicOdeme?t('ilk_odeme'):t('bekliyor');
    const altTxt=hicOdeme?t('ilk_odeme_bekleniyor'):t('bu_ay_odeme_girilmedi');
    return `<div class="pay-alert ${alertCls}" style="margin-bottom:8px;">
      <div class="cs-ust" style="align-items:flex-start;"><div style="min-width:0;flex:1;font-size:14px;font-weight:600;"><span class="og-ad-r og-ad-${og.cinsiyet||''}">${og.ad} ${og.soyad||''}</span></div><span class="cs-sag"><span class="badge ${badgeCls}" style="white-space:nowrap;">${badgeTxt}</span></span></div>
      <div class="bil-satir bil-sar" style="font-size:11px;margin-top:4px;"><span class="bil-hap">${siAd}</span>${(()=>{if(hicOdeme)return '';let _h=null;try{_h=hesaplaKayit(og.id,si.id);}catch(e){}if(!_h)return '';return '<span class="bil-hap">'+kalanDersMetni(_h,_h.hak)+'</span>'+(_h.bitisTarih?'<span class="bil-hap">'+bitisKisa(_h.bitisTarih)+'</span>':'');})()}</div>
      <div class="yen-btn-satir" style="margin-top:6px;">
        ${waBtnPopup(og.tel,og.ad+' '+(og.soyad||''),siAd)}
        <button class="btn btn-accent btn-sm" onclick="openOdemeModal('${og.id}','${si.id}')">＋ ${L3('Ödeme','Payment','Оплата')}</button>
        <button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al','Deactivate','В пассив')}</button>
        ${kayitX?`<button class="btn btn-cyan btn-sm" onclick="anaKayitDondur('${si.id}','${kayitX.id}')">${kayitX.donduruldu?'▶ '+(L3('Devam','Resume','Возобн.')):'🥶 '+(L3('Dondur','Freeze','Заморозить'))}</button>`:''}
      </div>
    </div>`;
  }

  function accordionGrup(grupId,baslik,items,badgeHtml='',renkBar=''){
    const acik=BEK_ACIK.has(grupId);
    return `<div class="odeme-sinif-grup" style="margin-bottom:8px;overflow:hidden;${renkBar?`--grup-renk:${renkBar};`:''}">
      <div class="odeme-sinif-baslik" onclick="toggleBekGrup('${grupId}')" style="padding:12px 14px;">
        <div style="min-width:0;">
          <div style="font-size:14px;font-weight:600;color:var(--text);">${baslik}</div>
          ${badgeHtml}
        </div>
        <span class="odeme-sinif-chevron${acik?' open':''}" id="bek-chev-${grupId}">›</span>
      </div>
      <div id="bek-body-${grupId}" style="padding:8px 10px 4px;${acik?'display:block':'display:none'}">
        ${items.map(ogKarti).join('')}
      </div>
    </div>`;
  }

  if(herhangiVar){
    html+=`<div class="yen-bolum yen-bekleyen"><div class="sec-header" style="margin-top:0;">
      <span class="sec-title">${t('bekleyen_odeme')} <span style="color:var(--accent);font-family:Inter,sans-serif;">(${tumBekleyenler.length})</span></span>
      <div class="grp-seg">
        <button class="grp-seg-btn${BEK_GRUPLAMA==='sinif'?' active':''}" onclick="setBekGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${BEK_GRUPLAMA==='sure'?' active':''}" onclick="setBekGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>`;

    if(BEK_GRUPLAMA==='sinif'){
      // Yeni kayıt grubu
      if(bekYeniKayit.length){
        const items=bekYeniKayit.map(og=>({og,si:null,yeniKayit:true,hicOdeme:true}));
        const badge=`<div style="margin-top:3px;"><span class="badge badge-amber" style="font-size:10px;">${ogrenciAdet(bekYeniKayit.length)}</span></div>`;
        html+=accordionGrup('__yeni__',t('yeni_kayit'),items,badge,'var(--amber)');
      }
      // Sınıf grupları — sınıf renk çubuğuyla
      bekGrupSirali.forEach((siAd,i)=>{
        const {si,ogList}=bekGruplar[siAd];
        if(!ogList.length)return;
        const ilkOdemeBek=ogList.filter(og=>!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id)).length;
        const buAyBek=ogList.length-ilkOdemeBek;
        let badgeHtml=`<div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">`;
        if(ilkOdemeBek)badgeHtml+=`<span class="badge badge-amber" style="font-size:10px;">${ilkOdemeBek} ${t('ilk_odeme_kucuk')}</span>`;
        if(buAyBek)badgeHtml+=`<span class="badge badge-cyan" style="font-size:10px;">${buAyBek} ${t('bu_ay_bekliyor')}</span>`;
        badgeHtml+='</div>';
        const items=ogList.map(og=>{
          const hicOdemeYok=!S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===si.id);
          return{og,si,siAd,hicOdeme:hicOdemeYok,yeniKayit:false};
        });
        const renk=RENK_BAR[(S.siniflar.findIndex(s=>s.id===si.id))%RENK_BAR.length]||'var(--cyan)';
        html+=accordionGrup('sinif_'+si.id,siAd,items,badgeHtml,renk);
      });
    } else {
      // Süre bazlı gruplama
      const gruplama=[
        {id:'sure_gecmis',baslik:t('son_ders_geldi_baslik'),items:[],badge:'badge-red',renk:'var(--accent)'},
        {id:'sure_doldu',baslik:t('sure_doldu'),items:[],badge:'badge-amber',renk:'var(--amber)'},
        {id:'sure_1_3',baslik:t('gun_1_3_kaldi'),items:[],badge:'badge-amber',renk:'var(--amber)'},
        {id:'sure_4_7',baslik:t('gun_4_7_kaldi'),items:[],badge:'badge-cyan',renk:'var(--cyan)'},
        {id:'sure_ilk',baslik:t('ilk_odeme_bekleniyor_baslik'),items:[],badge:'badge-amber',renk:'var(--amber)'},
        {id:'sure_ay',baslik:t('bu_ay_odeme_bekleniyor'),items:[],badge:'badge-gray',renk:'var(--text3)'},
      ];
      tumBekleyenler.forEach(item=>{
        if(item.yeniKayit){gruplama[4].items.push(item);return;}
        if(item.hicOdeme){gruplama[4].items.push(item);return;}
        const kayit=(item.si.kayitlar||[]).find(k=>k.ogrenciId===item.og.id&&k.tip==='paket');
        if(!kayit){gruplama[5].items.push(item);return;}
        const h=hesaplaKayit(item.og.id,item.si.id);
        const gh=h?h.hak:kayit.hak;
        const dl=daysLeft(h?h.bitisTarih:kayit.bitisTarih);
        if(dl<=0&&gh===0)gruplama[0].items.push(item);
        else if(dl<=0&&gh>0)gruplama[1].items.push(item);
        else if(dl<=3)gruplama[2].items.push(item);
        else if(dl<=7)gruplama[3].items.push(item);
        else gruplama[5].items.push(item);
      });
      gruplama.forEach(g=>{
        if(!g.items.length)return;
        const badge=`<div style="margin-top:3px;"><span class="badge ${g.badge}" style="font-size:10px;">${ogrenciAdet(g.items.length)}</span></div>`;
        html+=accordionGrup(g.id,g.baslik,g.items,badge,g.renk);
      });
    }
    html+='</div>';
  }

  // Pasife alma önerisi: gecikmesi 2+ ders olan aktif öğrenciler (yalnızca öneri, otomatik işlem yok)
  try{
    const _po=[];
    S.siniflar.forEach(si=>{
      if((si.durum||'aktif')==='pasif')return;
      (si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i).forEach(k=>{
        if(k.tip!=='paket'||k.donduruldu)return;
        const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);
        if(!og||(og.durum||'aktif')!=='aktif'||ogAsistanMi(og))return;
        const h=hesaplaKayit(k.ogrenciId,si.id);
        if(h&&(h.hak||0)<=0&&(h.borc||0)>=1)_po.push({og,si,borc:h.borc});
      });
    });
    _po.sort((a,b)=>b.borc-a.borc||((a.og.ad||'')+' '+(a.og.soyad||'')).localeCompare((b.og.ad||'')+' '+(b.og.soyad||''),'tr'));
    if(_po.length){
      const _ac=!!window.PASIF_ONERI_ACIK;
      html+=`<div class="odeme-sinif-grup" style="margin:10px 0 8px;overflow:hidden;--grup-renk:var(--accent);">
        <div class="odeme-sinif-baslik" onclick="togglePasifOneri()" style="padding:12px 14px;">
          <div style="min-width:0;">
            <div style="font-size:14px;font-weight:600;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${L3('Pasife Alma Önerisi','Suggested to Deactivate','Предложено отключить')} <span style="color:var(--accent);font-family:Inter,sans-serif;">(${_po.length})</span></div>
            <div class="tek-satir-sigdir" style="font-size:11.5px;color:var(--text3);margin-top:2px;">${L3('Dersi eksiye düşenler','Lessons overdue','Есть долг по занятиям')}</div>
          </div>
          <span class="odeme-sinif-chevron${_ac?' open':''}" id="pasif-oneri-chev">›</span>
        </div>
        <div id="pasif-oneri-body" style="padding:8px 10px 4px;display:${_ac?'block':'none'};">`
        +_po.map(({og,si,borc})=>`<div class="pay-alert soon" style="margin-bottom:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;">
              <div class="glow-dot gd-red"></div>
              <div style="min-width:0;flex:1 1 auto;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc((og.ad||'')+' '+(og.soyad||''))}</div>
              <div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${waHtmlEsc(si.ad)}</div></div>
            </div>
            <span class="badge badge-red" style="flex-shrink:0;white-space:nowrap;">−${borc} ${t('ders')}</span>
          </div>
          <div class="yen-btn-satir" style="margin-top:6px;">${waBtnPopup(og.tel,(og.ad||'')+' '+(og.soyad||''),si.ad)}<button class="btn btn-amber btn-sm" onclick="toggleOgrenciDurum('${og.id}')">⏸ ${L3('Pasife Al','Deactivate','В пассив')}</button></div>
        </div>`).join('')
        +`</div></div>`;
    }
  }catch(e){console.error('Pasife alma önerisi',e);}

  // Özel ders: ödemesi eksik paketler — ayrı çerçevede (toplam ücretin alınmayan kısmı)
  try{
    const ozelEksik=(S.ozelPaketler||[]).filter(p=>ozelPaketEksikTutar(p)>0.0001).map(p=>({p,og:S.ogrenciler.find(o=>o.id===p.ogrenciId)})).filter(x=>x.og)
      .sort((a,b)=>((a.og.ad||'')+' '+(a.og.soyad||'')).localeCompare((b.og.ad||'')+' '+(b.og.soyad||''),'tr'));
    if(ozelEksik.length){
      const toplamEksik=ozelEksik.reduce((t0,x)=>t0+ozelPaketEksikTutar(x.p),0);
      const _acik=!!window.OZEL_EKSIK_ACIK;
      const _paketToplam=ozelEksik.reduce((t0,x)=>t0+(Number(x.p.tutar)||0),0);
      const _alinan=Math.max(0,_paketToplam-toplamEksik);
      const _pct=_paketToplam>0?Math.max(0,Math.min(100,Math.round(_alinan/_paketToplam*100))):0;
      const _ogSay=new Set(ozelEksik.map(x=>x.og.id)).size;
      const _ruN=(n,a,b,c)=>(n%10===1&&n%100!==11)?a:((n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?b:c);
      const _para=v=>Math.round(v).toLocaleString(LC())+' ₺';
      const _ogMap={};ozelEksik.forEach(x=>{const k=x.og.id;if(!_ogMap[k])_ogMap[k]={ad:((x.og.ad||'')+' '+(x.og.soyad||'')).trim(),ek:0};_ogMap[k].ek+=ozelPaketEksikTutar(x.p);});
      const _sirali=Object.values(_ogMap).sort((a,b)=>b.ek-a.ek||a.ad.localeCompare(b.ad,'tr'));
      const _tum=_sirali.map(x=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;min-height:26px;margin-bottom:var(--bosluk);">
          <span style="display:flex;align-items:center;box-sizing:border-box;min-width:0;flex:1;height:26px;padding:0 12px;border-radius:99px;font-size:12px;color:var(--text);border:1px solid color-mix(in srgb,var(--text) 24%,transparent);background:color-mix(in srgb,var(--text) 5%,transparent);"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${waHtmlEsc(x.ad)}</span></span>
          <span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:74px;height:26px;padding:0 10px;border-radius:99px;font-size:12px;font-weight:700;font-family:Inter,sans-serif;white-space:nowrap;flex-shrink:0;color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);border:1px solid color-mix(in srgb,var(--accent) 50%,transparent);">${_para(x.ek)}</span></div>`).join('');
      html+=`<div class="yen-bolum yen-bekleyen" id="ozel-eksik-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleOzelEksik()">
        <span class="sec-title">${L3('Özel Ders · Eksik Ödemeler','Private Lessons · Unpaid','Частные · Долги')} <span style="color:var(--accent);font-family:Inter,sans-serif;">(${ozelEksik.length})</span></span>
        <span style="display:flex;align-items:center;gap:10px;"><span id="ozel-eksik-hdr-top" style="font-size:12px;font-weight:700;color:var(--accent);display:${_acik?'inline':'none'};">${_para(toplamEksik)}</span><span class="odeme-sinif-chevron${_acik?' open':''}" id="ozel-eksik-chev">›</span></span>
      </div>
      <div id="ozel-eksik-ozet" style="display:${_acik?'none':'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleOzelEksik()">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;">
          <span class="tek-satir-sigdir" style="font-family:Inter,sans-serif;font-size:26px;font-weight:600;line-height:1.2;color:var(--accent);min-width:0;">${_para(toplamEksik)}</span>
          <span class="tek-satir-sigdir" style="flex:none;font-size:12px;color:var(--text3);">${L3('%'+_pct+' tahsil edildi','%'+_pct+' collected','получено %'+_pct)}</span>
        </div>
        <div style="box-sizing:border-box;height:16px;padding:3px;border-radius:999px;margin:8px 0 10px;border:1px solid color-mix(in srgb,var(--accent) 45%,transparent);background:color-mix(in srgb,var(--accent) 14%,transparent);overflow:hidden;"><div style="height:100%;width:${_pct}%;min-width:${_pct>0?6:0}px;border-radius:999px;background:var(--green);"></div></div>
        ${_tum}
      </div>
      <div id="ozel-eksik-liste" style="display:${_acik?'block':'none'};">`+ozelEksik.map(({p,og})=>{
        const ek=ozelPaketEksikTutar(p),tp=Number(p.tutar)||0,ad=((og.ad||'')+' '+(og.soyad||'')).trim();
        return `<div class="pay-alert soon" style="margin-bottom:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;">
              <div class="glow-dot gd-red"></div>
              <div style="min-width:0;flex:1 1 auto;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc(ad)}</div>
              <div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${fmtSaat(p.toplamSaat)} ${t('saatlik_paket')||''} · ${tp.toLocaleString(LC())} ₺ ${L3('toplam','total','всего')}</div></div>
            </div>
            <span class="badge badge-red" style="flex-shrink:0;white-space:nowrap;">${ek.toLocaleString(LC())} ₺ ${t('odeme_eksik_kisa')}</span>
          </div>
          <div class="yen-btn-satir" style="margin-top:6px;">
            ${waBtnPopup(og.tel,ad)}
            <button class="btn btn-accent btn-sm" onclick="openOzelOdemeModal('${p.id}')">＋ ${L3('Ödeme','Payment','Оплата')}</button>
          </div>
        </div>`;
      }).join('')+'</div></div>';
    }
  }catch(e){console.error('Özel eksik ödeme bölümü',e);}

  el.innerHTML=html||'<div class="empty"><div class="empty-icon">✓</div><div class="empty-text">'+t('her_sey_yolunda')+'</div></div>';
  try{odemeSatirSigdir();}catch(e){} // Özel ders eksik ödeme alt satırı tek satıra sığar
}

// Aktif öğrenci, açık bir sınıfta dondurulmuş kaydı varsa true (🥶 filtresi ve liste simgesi)
function ogAcikKayitlar(ogId){const r=[];S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);if(k)r.push({si,k});});return r;}
function ogDonukMu(og){return (og.durum||'aktif')==='aktif'&&S.siniflar.some(si=>(si.durum||'aktif')!=='pasif'&&(si.kayitlar||[]).some(k=>k.ogrenciId===og.id&&k.donduruldu));}
function ogFiltreKutulari(){
  const es=document.getElementById('og-egitmen-sel'),ss=document.getElementById('og-sinif-sel');if(!es||!ss)return;
  if(OG_EGITMEN!=='hepsi'&&!S.egitmenler.some(e=>e.id===OG_EGITMEN))OG_EGITMEN='hepsi';
  es.innerHTML='<option value="hepsi">'+(LANG==='en'?(innerWidth<350?'Instructors':'All instructors'):LANG==='ru'?(innerWidth<350?'Преподав.':'Все преподаватели'):(innerWidth<350?'Eğitmenler':'Tüm eğitmenler'))+'</option>'+[...S.egitmenler].sort((a,b)=>(a.ad||'').localeCompare(b.ad||'','tr')).map(e=>`<option value="${e.id}">${e.ad}</option>`).join('');
  es.value=OG_EGITMEN;
  const adlar=[...new Set(S.siniflar.filter(x=>OG_EGITMEN==='hepsi'||x.egitmenId===OG_EGITMEN||x.egitmen2Id===OG_EGITMEN).map(x=>x.ad))].sort((a,b)=>a.localeCompare(b,'tr'));
  if(OG_SINIF!=='hepsi'&&!adlar.includes(OG_SINIF))OG_SINIF='hepsi';
  ss.innerHTML='<option value="hepsi">'+(LANG==='en'?(innerWidth<350?'Classes':'All classes'):LANG==='ru'?(innerWidth<350?'Классы':'Все классы'):(innerWidth<350?'Sınıflar':'Tüm sınıflar'))+'</option>'+(()=>{const acikAd=new Set(S.siniflar.filter(x=>(x.durum||'aktif')!=='pasif').map(x=>x.ad));
    const opt=a=>`<option value="${a.replace(/"/g,'&quot;')}">${a}</option>`;
    const ac=adlar.filter(a=>acikAd.has(a)),kp=adlar.filter(a=>!acikAd.has(a));
    if(!kp.length||!ac.length)return adlar.map(opt).join('');
    return '<optgroup label="'+(L3('Açık sınıflar','Active classes','Активные группы'))+'">'+ac.map(opt).join('')+'</optgroup><optgroup label="'+(L3('Kapalı sınıflar','Closed classes','Закрытые группы'))+'">'+kp.map(opt).join('')+'</optgroup>';})();
  ss.value=OG_SINIF;
  ss.style.setProperty('background-color',OG_GRUPLU?'var(--greenbg)':'var(--surface2)','important');ss.style.setProperty('color',OG_GRUPLU?'var(--green)':'var(--text)','important');
  if(typeof ogDansKutu==='function')ogDansKutu();
}
// Öğrenci detayının kapsamı: 'ozel' (özel ders kartından), 'grup' (sınıf kartından), '' (arama vb.: hepsi)
let OG_KAPSAM='';
function ogKapsamBul(og,istenen){
  if(istenen!=null)return istenen;
  if(ogAcikKayitlar(og.id).length||S.odemeler.some(o=>o.ogrenciId===og.id))return '';
  return og.sadeceOzelDers||S.ozelPaketler.some(p=>p.ogrenciId===og.id)?'ozel':'';
}
function ogDetayHepsi(){OG_KAPSAM='';renderOgDetay();}
// 'Sadece özel ders öğrencisi' işareti: açık sınıfı varsa kalkar, yoksa ve özel paketi varsa kendiliğinden işaretlenir
function ogSadeceOzelMi(og){
  if(og.asistan||ogAcikKayitlar(og.id).length)return false;
  return !!og.sadeceOzelDers||S.ozelPaketler.some(p=>p.ogrenciId===og.id);
}
// Aktif özel ders öğrencisi sayısı: Öğrenciler'deki 'Özel Ders Öğrencileri' kartıyla aynı kural (pasif öğrenci ve asistan sayılmaz)
function ozelAktifOgrenciSayisi(egitmenId='hepsi'){
  return S.ogrenciler.filter(o=>{
    if(o.asistan||(o.durum||'aktif')!=='aktif')return false;
    const pk=S.ozelPaketler.filter(p=>p.ogrenciId===o.id);
    if(!pk.length)return !!o.sadeceOzelDers&&egitmenId==='hepsi'&&!S.siniflar.some(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===o.id)); // işaretli, paketi henüz girilmemiş
    return pk.some(p=>ozelPaketAktifMi(p)&&(egitmenId==='hepsi'||(p.egitmenIds||[]).includes(egitmenId)));
  }).length;
}
async function ogSadeceOzelIsaretle(ogId){
  const og=S.ogrenciler.find(o=>o.id===ogId);
  if(!og||og.asistan||og.sadeceOzelDers||ogAcikKayitlar(ogId).length)return;
  await db.collection('ogrenciler').doc(ogId).update({sadeceOzelDers:true});
  og.sadeceOzelDers=true;
}
// Süren (bitmemiş) özel ders paketlerinde kalan toplam saat
function ogOzelKalanSaat(ogId){
  return Math.round(S.ozelPaketler.filter(p=>p.ogrenciId===ogId&&ozelPaketAktifMi(p)).reduce((n,p)=>n+ozelPaketKalan(p),0)*10)/10;
}
// Pasife alma penceresindeki not (paketi sürmüyorsa boş)
function ogOzelPasifNotu(ogId){
  const n=ogOzelKalanSaat(ogId),x=fmtSaat(n);
  return n>0?L3(x+' saat özel dersi kaldı. Paketi silinmez ama Özel Ders Öğrencileri\'nde pasif görünür.',x+' h of private lessons left. The package is kept, but the student is listed as inactive.','Осталось частных уроков: '+x+' ч. Пакет сохранится, но ученик будет в списке неактивных.'):'';
}
// Pasif öğrenciye yeni özel ders paketi girildi: açık sınıfı yoksa aktife alınır; varsa grup dersleri de saymaya başlayacağı için sorulur
async function ogOzelPaketAktifeAl(ogId){
  const og=S.ogrenciler.find(o=>o.id===ogId);
  if(!og||og.yildizli||(og.durum||'aktif')!=='pasif')return;
  const ad=((og.ad||'')+' '+(og.soyad||'')).trim(),acik=ogAcikKayitlar(ogId);
  if(acik.length){
    const s=acik.map(x=>x.si.ad).join(', ');
    confirm_(L3('Aktife Alınsın mı?','Activate the Student?','Активировать ученика?'),L3(ad+' pasif durumda ama yeni özel ders paketi aldı. Kayıtlı sınıfı da var ('+s+'): aktife alınınca grup dersleri de yeniden sayılmaya başlar.',ad+' is inactive but has a new private lesson package. The student is also enrolled in a class ('+s+'): once activated, group lessons start counting again.',ad+' неактивен, но куплен новый пакет частных уроков. Есть и запись в группу ('+s+'): после активации групповые уроки снова начнут учитываться.'),()=>ogrenciAktifeAlYap(ogId,'Yeni özel ders paketi'));
    return;
  }
  if(await ogrenciAktifeAlYap(ogId,'Yeni özel ders paketi, otomatik'))showToast(L3(ad+' aktife alındı ✓',ad+' is now active ✓',ad+': снова активен ✓'),'success');
}
// Öğrenci detayı → Ödemeler: özel ders ödemeleri (taksitler ayrı satır)
function ogOzelOdemeSatirlari(ogId){
  const yontem={nakit:'Nakit',kart:'Kart',havale:'Havale/EFT'};
  return S.ozelPaketler.filter(p=>p.ogrenciId===ogId).flatMap(p=>ozelPaketOdemeleri(p).map(o=>({z:o.tarih||'',s:p.olusturma||0,html:`<div class="odeme-gecmis-item" data-ozel="1" style="cursor:pointer;" onclick="closeModal('m-og-detay');openOzelOdemeModal('${p.id}');ooDuzenle('${o.id}')">
          <div class="bil-ode-ust">
            <span class="bil-tutar">${(Number(o.tutar)||0).toLocaleString(LC())} ₺</span>
            <div class="bil-sag">
              <span class="badge badge-cyan bil-sinif tek-satir-sigdir" style="font-size:10px;">${L3(fmtSaat(p.toplamSaat)+' Saat Özel Ders',fmtSaat(p.toplamSaat)+' h Private',fmtSaat(p.toplamSaat)+' ч частных')}</span>
              <span class="badge badge-amber">${yontem[o.yontem]||o.yontem||'—'}</span>
              <span class="chev-btn chev-kucuk chev-duzenle">✎</span>
            </div>
          </div>
          <div class="bil-donemler" style="font-size:12px;"><span class="bil-hap bil-tarih">${formatDate(o.tarih)}</span>${(p.egitmenIds||[]).map(id=>S.egitmenler.find(e=>e.id===id)).filter(Boolean).map(e=>`<span class="bil-hap">${e.ad}</span>`).join('')}</div>
        </div>`})));
}
// Öğrenciler listesi: özel ders öğrencisi mi, bitmemiş paketi var mı ('aktif' / 'pasif'; değilse '')
function ogSinifKaydiVar(o){return S.siniflar.some(si=>ogSinifUygun(si)&&(si.kayitlar||[]).some(k=>k.ogrenciId===o.id));}
function ogOzelDurum(o){
  if(o.asistan||OG_SINIF!=='hepsi'||OG_DANS!=='hepsi')return '';
  const tum=S.ozelPaketler.filter(p=>p.ogrenciId===o.id),durum=(o.durum||'aktif')==='aktif'?'aktif':'pasif';
  if(!tum.length)return o.sadeceOzelDers&&OG_EGITMEN==='hepsi'&&!ogSinifKaydiVar(o)?durum:''; // işaretli, paketi henüz girilmemiş
  const pk=OG_EGITMEN==='hepsi'?tum:tum.filter(p=>(p.egitmenIds||[]).includes(OG_EGITMEN));
  if(!pk.length)return '';
  return durum==='aktif'&&pk.some(ozelPaketAktifMi)?'aktif':'pasif';
}
// Durum düğmesi (Aktif / Pasif / Donuk / Tümü) bu öğrenciyi listeye alır mı
function ogListedeMi(o,f){
  if(f==='hepsi')return true;
  if(f==='dondu')return ogDonukMu(o);
  // Eğitmen seçiliyken onunla süren paketi de sınıfı da kalmamış aktif öğrenci listelenmez
  return ((o.durum||'aktif')==='pasif'?'pasif':'aktif')===f; // öğrencinin gerçek durumu; özel ders paketinin bitmesi pasif yapmaz
}
function ogSinifUygun(si){return (OG_DANS==='hepsi'||(typeof dansTuruId==='function'&&dansTuruId(si)===OG_DANS))&&(OG_SINIF==='hepsi'||si.ad===OG_SINIF)&&(OG_EGITMEN==='hepsi'||si.egitmenId===OG_EGITMEN||si.egitmen2Id===OG_EGITMEN);}
// '1 ученик, 2 ученика, 5 учеников' / '1 student, 2 students' (teknik adı: pluralization)
function ogrenciAdet(n){
  const o=n%10,y=n%100;
  return n+' '+t(LANG==='ru'?(o===1&&y!==11?'lbl_ogrenci_bir':o>=2&&o<=4&&(y<12||y>14)?'lbl_ogrenci_az':'lbl_ogrenci_kucuk'):n===1?'lbl_ogrenci_bir':'lbl_ogrenci_kucuk');
}
function renderOgrenciler(){
  const el=document.getElementById('ogrenci-list');
  ogFiltreKutulari();
  // Filtre düğmelerindeki adetler (asistanlar listede görünmediği için sayılmaz)
  {const _ar=((document.getElementById('og-arama')||{}).value||'').toLowerCase().trim();
   const _secim=(OG_EGITMEN!=='hepsi'||OG_SINIF!=='hepsi'||OG_DANS!=='hepsi');
   const _uygun=o=>{ // listeyle aynı süzgeçler (durum düğmesi hariç)
     if(OG_CINSIYET!=='hepsi'&&o.cinsiyet!==OG_CINSIYET)return false;
     if(_ar&&!(o.ad+' '+(o.soyad||'')+' '+(o.tel||'')).toLowerCase().includes(_ar))return false;
     if(_secim&&!(S.siniflar.some(si=>ogSinifUygun(si)&&(si.kayitlar||[]).some(k=>k.ogrenciId===o.id))||(OG_SINIF==='hepsi'&&OG_DANS==='hepsi'&&OG_EGITMEN!=='hepsi'&&S.ozelPaketler.some(p=>p.ogrenciId===o.id&&(p.egitmenIds||[]).includes(OG_EGITMEN)))))return false;
     return true;};
   const sayilan=S.ogrenciler.filter(o=>!o.asistan&&_uygun(o));
   const adet={aktif:sayilan.filter(o=>ogListedeMi(o,'aktif')).length,pasif:sayilan.filter(o=>ogListedeMi(o,'pasif')).length,dondu:sayilan.filter(ogDonukMu).length,hepsi:sayilan.length};
   const ad={aktif:t('og_seg_aktif'),pasif:t('og_seg_pasif'),dondu:t('og_seg_dondu'),hepsi:t('tumu')||'Tümü'};
   document.querySelectorAll('#og-seg-durum button').forEach(b=>{const k=b.dataset.k;b.innerHTML=ad[k]+' <span class="n">'+adet[k]+'</span>';b.classList.toggle('act',OG_FILTER===k);b.setAttribute('aria-pressed',OG_FILTER===k?'true':'false');});
   const cad={hepsi:t('filter_hepsi'),k:t('ot_kadin'),e:t('ot_erkek')};
   document.querySelectorAll('#og-cins-row button[data-c]').forEach(b=>{const c=b.dataset.c;b.textContent=cad[c];b.classList.toggle('act',OG_CINSIYET===c);b.setAttribute('aria-pressed',OG_CINSIYET===c?'true':'false');});
   const gl=document.getElementById('lbl-tumunugoster');if(gl)gl.textContent=OG_GRUPLU?t('siniftagore'):t('duzliste');
   const tl=document.getElementById('og-ozet-temizle');if(tl)tl.textContent=t('temizle_btn');}
  const aramaEl=document.getElementById('og-arama');
  const arama=(aramaEl?aramaEl.value:'').toLowerCase().trim();
  let liste=S.ogrenciler;
  liste=liste.filter(o=>ogListedeMi(o,OG_FILTER));
  if(OG_CINSIYET!=='hepsi')liste=liste.filter(o=>o.cinsiyet===OG_CINSIYET);
  if(!arama)liste=liste.filter(o=>!o.asistan); // asistanlar yalnız aramada görünür (aktif/pasif/tümü listelerinde yok)
  if(arama)liste=liste.filter(o=>(o.ad+' '+(o.soyad||'')+' '+(o.tel||'')).toLowerCase().includes(arama));
  if(OG_EGITMEN!=='hepsi'||OG_SINIF!=='hepsi'||OG_DANS!=='hepsi'){ // eğitmen / sınıf / dans türü seçimi: yalnız o sınıflardaki (eğitmen seçiliyse özel dersi de olan) öğrenciler
    liste=liste.filter(o=>S.siniflar.some(si=>ogSinifUygun(si)&&(si.kayitlar||[]).some(k=>k.ogrenciId===o.id))||(OG_SINIF==='hepsi'&&OG_DANS==='hepsi'&&OG_EGITMEN!=='hepsi'&&S.ozelPaketler.some(p=>p.ogrenciId===o.id&&(p.egitmenIds||[]).includes(OG_EGITMEN))));
  }
  ogOzetYaz(liste.length);
  if(!liste.length){el.innerHTML='<div class="empty"><div class="empty-icon">♟</div><div class="empty-text">'+(arama?t('no_result'):OG_FILTER==='pasif'?t('empty_ogrenci_pasif'):OG_FILTER==='dondu'?'Dondurulmuş öğrenci yok':t('empty_ogrenci'))+'</div>'+((!arama&&OG_FILTER!=='pasif'&&!S.ogrenciler.length)?bosCta('İlk öğrenciyi ekle','openOgrenciModal()'):'')+'</div>';return;}
  function siniflari(id){return S.siniflar.filter(s=>ogSinifUygun(s)&&(s.kayitlar||[]).some(k=>k.ogrenciId===id)).map(s=>s.ad);}
  const gruplar={};const sinifsizlar=[];const ozelOgr=[];const asistanlar=[];
  // Özel ders kartına girer mi; sınıf gruplarına yalnız öğrencinin kendi durumu süzgece uyuyorsa girer
  const ozelde=og=>OG_FILTER!=='dondu'&&!!ogOzelDurum(og); // paketi biten aktif öğrenci de, 'Paketi Bitti' etiketiyle
  const ozelSay=arr=>(OG_FILTER==='aktif'?arr.filter(o=>ogOzelDurum(o)==='aktif'):arr).length; // Aktif'te yalnız süren paketler: Özel Dersler → 'Öğrenciler N' ile aynı
  const grupta=og=>OG_FILTER==='hepsi'||OG_FILTER==='dondu'||((og.durum||'aktif')==='pasif'?'pasif':'aktif')===OG_FILTER;
  liste.forEach(og=>{
    if(og.asistan){if(arama)asistanlar.push(og);return;} // asistanlar listeyi kalabalıklaştırmaz; yalnız aramada görünür
    let adlar=siniflari(og.id);
    if(OG_GRUPLU&&OG_FILTER==='dondu'){const _d=adlar.filter(ad=>ogAcikKayitlar(og.id).some(x=>x.k.donduruldu&&x.si.ad===ad));if(_d.length)adlar=_d;}
    if(ozelde(og))ozelOgr.push(og);
    if(!adlar.length){if(!ozelde(og))sinifsizlar.push(og);}
    else if(grupta(og))adlar.forEach(ad=>{if(!gruplar[ad])gruplar[ad]=[];if(!gruplar[ad].find(x=>x.id===og.id))gruplar[ad].push(og);});
  });
  Object.values(gruplar).forEach(g=>g.sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr')));
  sinifsizlar.sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'));
  const bitti=o=>(o.durum||'aktif')==='aktif'&&ogOzelDurum(o)==='pasif'?1:0; // paketi bitenler altta
  ozelOgr.sort((a,b)=>bitti(a)-bitti(b)||(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'));
  asistanlar.sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'));
  function row(og,sn,goster,num,renk,kapsam){
    const ozelSatir=kapsam==='ozel';
    const p=og.durum==='pasif';
    const snKisa=sn?sn.split(',')[0].trim():'';
    const snSpan=goster&&snKisa?'<div style="font-size:10px;color:var(--text3);font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;">'+snKisa+(sinifKapaliMi(snKisa)?' 🔒 '+t('kapali_sinif_etiket'):'')+'</div>':'';
    const pasifBadge=p?'<span class="badge badge-gray" style="font-size:9px;padding:1px 5px;">'+t('filter_pasif')+'</span>':'';
    const _ak=p||ozelSatir?[]:ogAcikKayitlar(og.id);
    // Özel ders paketi bitmiş, hiçbir sınıfta da kaydı yok: 'Sınıfsız'da neden durduğu görünsün
    const paketiBitti=!p&&ogOzelDurum(og)==='pasif'&&(ozelSatir||!S.siniflar.some(si=>(si.kayitlar||[]).some(k=>k.ogrenciId===og.id)));
    const ozelRozet=(ozelSatir&&ogAcikKayitlar(og.id).length?'<span class="badge badge-green og-grup-roz" style="font-size:9px;padding:1px 5px;flex:none;white-space:nowrap;">'+L3('Grup Dersi','Group Class','В группе')+'</span>':'')+(paketiBitti?'<span class="badge badge-gray" style="font-size:9px;padding:1px 5px;flex:none;white-space:nowrap;">'+L3('Paketi Bitti','No Package','Нет пакета')+'</span>':'');
    const ikiRozet=paketiBitti&&ozelRozet.includes('og-grup-roz'); // iki etiket yan yana adı kısaltıyordu: adın altında
    const _buSinif=!goster&&sn; // sınıf grubunun içindeki satır: yalnızca O sınıftaki kayda bakılır
    const donuk=_ak.some(x=>x.k.donduruldu&&(!_buSinif||x.si.ad===sn));
    const karma=donuk&&!_buSinif&&_ak.some(x=>!x.k.donduruldu); // düz liste: bir sınıfı donuk, bir sınıfı açık
    const donduIcon=(donuk?' <span title="'+t('donduruldu')+'">🥶</span>':'')+(karma?`<button type="button" class="donuk-i" aria-label="${L3('Dondurma bilgisi','Freeze details','О заморозке')}" onclick="event.stopPropagation();donukBilgiAc('${og.id}')">i</button>`:'');
    const notIcon=(og.not?' 📝':'')+donduIcon;
    // Dondur / Çöz: yalnızca aktif öğrencide ve açık sınıf kaydı varsa; birden çok sınıfta sınıf seçici (ogDetayDondur)
    let dondurDugme='';
    if(!p&&!ozelSatir){
      const _kk=S.siniflar.filter(x=>(x.durum||'aktif')!=='pasif').map(x=>(x.kayitlar||[]).find(k=>k.ogrenciId===og.id)).filter(Boolean);
      if(_kk.length){const _hd=_kk.every(k=>k.donduruldu);const _tt=_hd?L3('Çöz','Unfreeze','Разморозить'):L3('Dondur','Freeze','Заморозить');
        dondurDugme=`<button class="btn ${_hd?'btn-green':'btn-cyan'} btn-sm" style="padding:4px 8px;font-size:11px;min-width:46px;height:25px;box-sizing:border-box;" title="${_tt}" aria-label="${_tt}" onclick="ogDetayDondur('${og.id}')">${_hd?'▶':'🥶'}</button>`;}
    }
    return `<div class="student-item${p?' pasif':''}${renk?' og-satir':''}"${renk?` style="--sr:${renk};"`:''}>
      <div class="student-info" onclick="openOgDetay('${og.id}',null${kapsam?",'"+kapsam+"'":''})">
        <div class="student-name${karma?' donuk-karma':''}"${ozelRozet?' style="display:flex;align-items:center;gap:5px;"':''}><span class="og-hap og-hap-${og.cinsiyet==='e'?'e':og.cinsiyet==='k'?'k':'yok'}"${ozelRozet?' style="min-width:0;"':''}>${og.ad} ${og.soyad||''}</span>${pasifBadge}${ikiRozet?'':ozelRozet}${notIcon}</div>${ikiRozet?`<div class="og-iki-roz" style="display:flex;align-items:center;gap:5px;margin-top:3px;">${ozelRozet}</div>`:''}${snSpan}
      </div>
      <div class="student-actions">
        ${dondurDugme}
        <button class="btn ${p?'btn-amber':'btn-green'} btn-sm" style="padding:4px 8px;font-size:11px;min-width:46px;height:25px;box-sizing:border-box;" onclick="toggleOgrenciDurum('${og.id}')">${p?t('filter_pasif'):t('filter_aktif')}</button>
      </div>
    </div>`;
  }
  // Kapalı (pasif) sınıfların grupları ayrılır: farklı görünür ve listenin en altına gider
  const sinifKapaliMi=(ad)=>{const ss=S.siniflar.filter(x=>x.ad===ad);return ss.length>0&&ss.every(x=>x.durum==='pasif');};
  const gunSaatAnahtar=(ad)=>{ // aynı adlı sınıflar varsa en erken gün/saat; günü olmayanlar sona
    let best=[99,0];S.siniflar.filter(x=>x.ad===ad).forEach(x=>{const g=SINIF_GUNLER.indexOf(x.gun),k=[g<0?99:g,saatSiraDegeri(x.saat)];if(k[0]<best[0]||(k[0]===best[0]&&k[1]<best[1])||best[0]===99&&k[0]===99)best=k;});return best;};
  const siraTum=Object.keys(gruplar).sort((a,b)=>{const x=gunSaatAnahtar(a),y=gunSaatAnahtar(b);return x[0]-y[0]||x[1]-y[1]||a.localeCompare(b,'tr');});
  const sira=siraTum.filter(ad=>!sinifKapaliMi(ad));
  const siraKapali=siraTum.filter(ad=>sinifKapaliMi(ad));
  let html='';
  if(!OG_GRUPLU){
    const pasifZ=(og)=>{ // pasife alınma zamanı: kayıtlı alan, yoksa geçmiş günlüğündeki son 'pasif' olayı
      if(og.pasifTarih)return og.pasifTarih;
      let m=0;(S.ogrenciGecmisi||[]).forEach(e=>{if(e.ogrenciId===og.id&&e.olay==='pasif'&&(e.olusturma||0)>m)m=e.olusturma;});
      return m;
    };
    const tumListe=[...liste].sort((a,b)=>{
      if(OG_SIRALAMA==='pasif'){
        const pa=a.durum==='pasif'?1:0,pb=b.durum==='pasif'?1:0;
        if(pa!==pb)return pb-pa;
        const d=pasifZ(b)-pasifZ(a);
        if(d)return d;
      }
      if(OG_SIRALAMA==='son')return (b._ct||0)-(a._ct||0); // en son eklenen en üstte (Firestore oluşturma zamanı)
      if(OG_SIRALAMA==='ilk')return (a._ct||0)-(b._ct||0); // ilk eklenen en üstte
      const c=(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr');
      return OG_AD_TERS?-c:c;
    });
    const rowTum=(og,i,kapsam)=>{
      // Satır rengi: öğrencinin ilk (aktif öncelikli) sınıfının rengi; sınıfsızsa mor/gri
      const ss=S.siniflar.filter(x=>(x.kayitlar||[]).some(k=>k.ogrenciId===og.id));
      const si0=ss.find(x=>x.durum!=='pasif')||ss[0];
      const renk=si0?RENK_BAR[S.siniflar.indexOf(si0)%RENK_BAR.length]:'var(--text3)';
      return row(og,kapsam==='ozel'?'':siniflari(og.id).join(', '),true,i+1,renk,kapsam);
    };
    // Bölümler: üstte grup sınıfı öğrencileri, altta özel ders öğrencileri, en altta sınıfsız/diğer (sıralama her bölümde aynen uygulanır)
    const bGrup=[],bOzel=[],bDiger=[];
    tumListe.forEach(og=>{
      if(ozelde(og))bOzel.push(og);
      if(siniflari(og.id).length){if(grupta(og))bGrup.push(og);}
      else if(!ozelde(og))bDiger.push(og);
    });
    const bolum=(baslik,renk,arr,kapsam)=>arr.length?'<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;margin:10px 0 6px;font-size:13px;font-weight:600;border-radius:var(--radius-sm);background:color-mix(in srgb,'+renk+' 14%,var(--surface2));border-left:3px solid '+renk+';"><span>'+baslik+'</span><span style="font-size:12px;color:var(--text2);font-weight:400;">'+ogrenciAdet(kapsam==='ozel'?ozelSay(arr):arr.length)+'</span></div><div class="card" style="padding:8px 6px;">'+arr.map((og,i)=>rowTum(og,i,kapsam)).join('')+'</div>':'';
    html=bolum(t('x_grup_ogr'),'var(--cyan)',bGrup,'grup')+bolum(L3('Özel Ders Öğrencileri','Private Lesson Students','Ученики частных уроков'),'var(--purple)',bOzel,'ozel')+bolum(t('sinifsiz'),'var(--text3)',bDiger);
  } else {
    window._ogSiraArr=[...sira,...(ozelOgr.length?['__sadeceozel__']:[]),...(sinifsizlar.length?['__sinifsiz__']:[]),...(asistanlar.length?['__asistan__']:[]),...siraKapali];
    if(!window._ogGrupAcik)window._ogGrupAcik=new Set();
    sira.forEach((ad,gi)=>{
      const acik=window._ogGrupAcik.has(ad);
      const sayi=gruplar[ad].length;
      const grupSi=S.siniflar.find(s=>s.ad===ad);
      const grupRenk=grupSi?RENK_BAR[S.siniflar.indexOf(grupSi)%RENK_BAR.length]:'var(--border2)';
      html+='<div style="margin-bottom:6px;">'
        +'<div class="og-grup-bas" onclick="toggleOgGrupByIdx('+gi+')" style="--sr:'+grupRenk+';display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:linear-gradient(90deg,color-mix(in srgb,'+grupRenk+' 17%,var(--surface2)),color-mix(in srgb,'+grupRenk+' 5%,var(--surface2)) 85%);border-radius:var(--radius-sm);cursor:pointer;border:1px solid color-mix(in srgb,'+grupRenk+' 22%,var(--border2));border-left:3px solid '+grupRenk+';">'
        +'<div style="font-size:13px;font-weight:600;">'+ad+'</div>'
        +'<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text2);font-weight:400;">'+ogrenciAdet(sayi)+'</span><span class="chev-btn" style="--kart-renk:'+grupRenk+';transform:'+(acik?'rotate(90deg)':'rotate(0deg)')+';">›</span></div>'
        +'</div>'
        +(acik?'<div class="card og-grup-liste" style="--sr:'+grupRenk+';padding:0 16px;margin-top:4px;border-radius:var(--radius-sm);">'+gruplar[ad].map((og,i)=>row(og,ad,false,i+1,'','grup')).join('')+'</div>':'')
        +'</div>';
    });
    if(ozelOgr.length){
      const soIdx=sira.length;
      const soAcik=window._ogGrupAcik.has('__sadeceozel__');
      html+='<div style="margin-bottom:6px;">'
        +'<div class="og-grup-bas" onclick="toggleOgGrupByIdx('+soIdx+')" style="--sr:var(--purple);display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--purplebg);border-radius:var(--radius-sm);cursor:pointer;border:1px solid #a78bfa30;border-left:3px solid var(--purple);">'
        +'<div style="font-size:13px;font-weight:600;color:var(--purple);">✦ '+L3('Özel Ders Öğrencileri','Private Lesson Students','Ученики частных уроков')+'</div>'
        +'<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text2);font-weight:400;">'+ogrenciAdet(ozelSay(ozelOgr))+'</span><span class="chev-btn" style="--kart-renk:var(--purple);transform:'+(soAcik?'rotate(90deg)':'rotate(0deg)')+';">›</span></div>'
        +'</div>'
        +(soAcik?'<div class="card" style="padding:0 16px;margin-top:4px;">'+ozelOgr.map((og,i)=>row(og,'',false,i+1,'var(--purple)','ozel')).join('')+'</div>':'')
        +'</div>';
    }
    if(sinifsizlar.length){
      const sfIdx=sira.length+(ozelOgr.length?1:0);
      const sfAcik=window._ogGrupAcik.has('__sinifsiz__');
      html+='<div style="margin-bottom:6px;">'
        +'<div onclick="toggleOgGrupByIdx('+sfIdx+')" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--surface2);border-radius:var(--radius-sm);cursor:pointer;border:1px solid var(--border2);border-left:3px solid var(--text3);">'
        +'<div style="font-size:13px;font-weight:600;">'+t('sinifsiz')+'</div>'
        +'<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text2);font-weight:400;">'+ogrenciAdet(sinifsizlar.length)+'</span><span class="chev-btn" style="--kart-renk:var(--text3);transform:'+(sfAcik?'rotate(90deg)':'rotate(0deg)')+';">›</span></div>'
        +'</div>'
        +(sfAcik?'<div class="card" style="padding:0 16px;margin-top:4px;">'+sinifsizlar.map((og,i)=>row(og,'',false,i+1)).join('')+'</div>':'')
        +'</div>';
    }
    if(asistanlar.length){
      const asIdx=sira.length+(ozelOgr.length?1:0)+(sinifsizlar.length?1:0);
      const asAcik=window._ogGrupAcik.has('__asistan__');
      html+='<div style="margin-bottom:6px;">'
        +'<div onclick="toggleOgGrupByIdx('+asIdx+')" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--bg3,#ffffff0a);border-radius:var(--radius-sm);cursor:pointer;border:1px solid var(--border);border-left:3px solid var(--text3);">'
        +'<div style="font-size:13px;font-weight:600;">🤝 '+t('asistanlar')+'</div>'
        +'<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text2);font-weight:400;">'+asistanlar.length+'</span><span class="chev-btn" style="--kart-renk:var(--text3);transform:'+(asAcik?'rotate(90deg)':'rotate(0deg)')+';">›</span></div>'
        +'</div>'
        +(asAcik?'<div class="card" style="padding:0 16px;margin-top:4px;">'+asistanlar.map((og,i)=>row(og,'',false,i+1)).join('')+'</div>':'')
        +'</div>';
    }
    if(siraKapali.length){
      html+='<div style="margin:18px 2px 8px;font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;">🔒 '+t('pasif_siniflar')+'</div>';
      const kapBaz=sira.length+(ozelOgr.length?1:0)+(sinifsizlar.length?1:0)+(asistanlar.length?1:0);
      siraKapali.forEach((ad,ki)=>{
        const acik=window._ogGrupAcik.has(ad);
        html+='<div style="margin-bottom:6px;opacity:.7;">'
          +'<div onclick="toggleOgGrupByIdx('+(kapBaz+ki)+')" style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:transparent;border:1px dashed var(--border2);border-radius:var(--radius-sm);cursor:pointer;">'
          +'<div style="font-size:13px;font-weight:600;color:var(--text3);">🔒 '+ad+' <span class="badge badge-gray" style="font-size:9px;padding:1px 6px;margin-left:4px;">'+(t('kapali_sinif_etiket'))+'</span></div>'
          +'<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:12px;color:var(--text3);font-weight:400;">'+ogrenciAdet(gruplar[ad].length)+'</span><span class="chev-btn" style="--kart-renk:var(--text3);'+(acik?'transform:rotate(90deg);':'')+'">›</span></div>'
          +'</div>'
          +(acik?'<div class="card" style="padding:0 16px;margin-top:4px;border-radius:var(--radius-sm);">'+gruplar[ad].map((og,i)=>row(og,ad,false,i+1,'','grup')).join('')+'</div>':'')
          +'</div>';
      });
    }
  }
  if(OG_GRUPLU&&html)html='<div class="og-gruplar-kutu">'+html+'</div>'; // sınıf grupları tek altın çerçevede
  el.innerHTML=html;
}

// Sınıflar sekmesi gün filtresi (varsayılan: Hepsi — en sonda)
let SINIF_GUN_FILTRE='hepsi';
const SINIF_GUNLER=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];
function sinifGorunenGunler(){const hs=['Cumartesi','Pazar'].filter(g=>S.siniflar.some(x=>x.gun===g&&(x.durum||'aktif')!=='pasif'));return SINIF_GUNLER.slice(0,5).concat(hs);}
const SINIF_GUN_KISA={tr:['Pzt','Sal','Çar','Per','Cum'],en:['Mon','Tue','Wed','Thu','Fri'],ru:['Пн','Вт','Ср','Чт','Пт']};
let SINIF_EGITMEN_FILTRE='hepsi';var SINIF_DANS_FILTRE='hepsi';
function setSinifGunFiltre(g){SINIF_GUN_FILTRE=g;renderSiniflar();}
function setSinifEgitmenFiltre(g){SINIF_EGITMEN_FILTRE=g;renderSiniflar();}
function saatSiraDegeri(s){const m=String(s||'').match(/(\d{1,2})[:.](\d{2})/);return m?(+m[1])*60+(+m[2]):9999;}
let SINIF_KAPALI_ACIK=false;
function toggleSinifKapali(){SINIF_KAPALI_ACIK=!SINIF_KAPALI_ACIK;renderSiniflar();}
function renderSiniflar(){
  const el=document.getElementById('sinif-list');
  const aramaEl=document.getElementById('si-arama');
  const arama=(aramaEl?aramaEl.value:'').toLowerCase().trim();
  let liste=[...S.siniflar].sort((a,b)=>{const gi=x=>{const k=SINIF_GUNLER.indexOf(x.gun);return k<0?99:k;};return gi(a)-gi(b)||saatSiraDegeri(a.saat)-saatSiraDegeri(b.saat)||a.ad.localeCompare(b.ad,'tr');});
  if(arama)liste=liste.filter(s=>s.ad.toLowerCase().includes(arama)||(s.kayitlar||[]).some(k=>{const o=S.ogrenciler.find(x=>x.id===k.ogrenciId);return o&&((o.ad||'')+' '+(o.soyad||'')).toLowerCase().includes(arama);}));
  // Eğitmen ve gün seçim kutuları (gün sayıları: aktif sınıf adedi, arama + eğitmen filtresi uygulanmış)
  if(SINIF_EGITMEN_FILTRE!=='hepsi'&&!S.egitmenler.some(e=>e.id===SINIF_EGITMEN_FILTRE))SINIF_EGITMEN_FILTRE='hepsi';
  if(SINIF_EGITMEN_FILTRE!=='hepsi')liste=liste.filter(s=>s.egitmenId===SINIF_EGITMEN_FILTRE||s.egitmen2Id===SINIF_EGITMEN_FILTRE);
  if(!(typeof dansFiltreGoster==='function'&&dansFiltreGoster()))SINIF_DANS_FILTRE='hepsi';if(SINIF_DANS_FILTRE!=='hepsi')liste=liste.filter(s=>dansTuruId(s)===SINIF_DANS_FILTRE);
  if(SINIF_SEVIYE_FILTRE==='yok'&&!S.siniflar.some(x=>!seviyeAd(x.seviye)))SINIF_SEVIYE_FILTRE='hepsi';liste=liste.filter(seviyeUygun);
  const chipEl=document.getElementById('sinif-gun-chips');
  if(chipEl){
    const aktifL=liste.filter(s=>(s.durum||'aktif')!=='pasif');
    const stil='flex:1 1 0;min-width:0;background:var(--surface2);color:var(--text);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);padding:10px 10px;font-size:13px;font-family:inherit;';
    const egOps='<option value="hepsi"'+(SINIF_EGITMEN_FILTRE==='hepsi'?' selected':'')+'>'+(L3('Tüm eğitmenler','All instructors','Все преподаватели'))+'</option>'+
      [...S.egitmenler].sort((a,b)=>(a.ad||'').localeCompare(b.ad||'','tr')).map(e=>`<option value="${e.id}"${SINIF_EGITMEN_FILTRE===e.id?' selected':''}>${e.ad}</option>`).join('');
    const gunOps='<option value="hepsi"'+(SINIF_GUN_FILTRE==='hepsi'?' selected':'')+'>'+(L3('Tüm günler','All days','Все дни'))+'</option>'+
      sinifGorunenGunler().map(g=>`<option value="${g}"${SINIF_GUN_FILTRE===g?' selected':''}>${g} (${aktifL.filter(s=>s.gun===g).length})</option>`).join('');
    chipEl.innerHTML=`<select class="tema-sel" style="${stil}" onchange="setSinifEgitmenFiltre(this.value)" aria-label="Eğitmen">${egOps}</select><select class="tema-sel" style="${stil}" onchange="setSinifGunFiltre(this.value)" aria-label="Gün">${gunOps}</select>`;
  }
  if(SINIF_GUN_FILTRE!=='hepsi'){
    liste=liste.filter(s=>s.gun===SINIF_GUN_FILTRE).sort((a,b)=>saatSiraDegeri(a.saat)-saatSiraDegeri(b.saat)||a.ad.localeCompare(b.ad,'tr'));
  }

  const aktifler=liste.filter(s=>(s.durum||'aktif')!=='pasif');
  const pasifler=liste.filter(s=>s.durum==='pasif');

  if(!liste.length){
    el.innerHTML='<div class="empty"><div class="empty-icon">◈</div><div class="empty-text">'+(arama?t('no_result'):(SINIF_GUN_FILTRE!=='hepsi'?t('bu_gun_ders_yok'):(SINIF_EGITMEN_FILTRE!=='hepsi'||SINIF_DANS_FILTRE!=='hepsi'||SINIF_SEVIYE_FILTRE!=='hepsi')?t('no_result'):t('empty_sinif')))+'</div>'+((!arama&&SINIF_GUN_FILTRE==='hepsi'&&SINIF_EGITMEN_FILTRE==='hepsi'&&!S.siniflar.length)?bosCta('İlk sınıfı oluştur','openSinifModal()'):'')+'</div>';
    try{sinifUstDuzenle();}catch(e){}   /* o günde sınıf yoksa da gün/eğitmen satırı sabit kalır (açılır liste kalmasın) */
    return;
  }

  const sinifKart=(si)=>{
    const origIdx=S.siniflar.indexOf(si);
    const pasif=si.durum==='pasif';
    // Aynı öğrenci iki kez kayıtlıysa (tekrarlı kayıt) listede tek sayılır
    const kayitlar=(si.kayitlar||[]).filter((k,i,a)=>a.findIndex(x=>x.ogrenciId===k.ogrenciId)===i);
    const aktifOgList=kayitlar
      .map(k=>S.ogrenciler.find(o=>o.id===k.ogrenciId))
      .filter(o=>o&&(o.durum||'aktif')==='aktif')
      .sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'));
    const pasifOgList=kayitlar
      .map(k=>S.ogrenciler.find(o=>o.id===k.ogrenciId))
      .filter(o=>o&&o.durum==='pasif');
    const aktifSayi=aktifOgList.length;
    const toplamSayi=aktifSayi+pasifOgList.length;
    const kadinSayi=aktifOgList.filter(o=>(o.cinsiyet||'k')==='k').length;
    const erkekSayi=aktifOgList.filter(o=>o.cinsiyet==='e').length;
    const cinsBilgi=aktifSayi>0?` · ♀${kadinSayi} ♂${erkekSayi}`:'';
    const cinsBadge=aktifSayi>0?'<span class="cins-k">'+kadinSayi+' '+t('ot_kadin').toLocaleLowerCase(LC())+'</span><span class="cins-tire">-</span><span class="cins-e">'+erkekSayi+' '+t('ot_erkek').toLocaleLowerCase(LC())+'</span>':'';
    const kayitBadge=toplamSayi>aktifSayi?' ('+toplamSayi+' '+t('kayitli')+')':'';
    const kartRenk=pasif?'var(--border2)':RENK_BAR[origIdx%RENK_BAR.length];
    return `<div class="sinif-karti" onclick="openSinifDetay('${si.id}')" style="${pasif?'opacity:.55;':''}--card-color:${kartRenk};">
      <div class="sinif-karti-renk-bar" style="background:${kartRenk};${pasif?'':`box-shadow:0 0 8px ${kartRenk};`}"></div>
      ${seviyeHap(si)}<div class="sinif-karti-ust" style="padding:5px 12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:baseline;gap:6px;min-width:0;margin-right:-44px;"><div style="min-width:0;font-family:Inter,sans-serif;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${si.ad}${pasif?' <span style="font-size:11px;font-family:Inter,sans-serif;color:var(--text3);font-weight:400;">('+t('kapali_kisa')+')</span>':''}</div>${(h=>h?'<span class="sinif-hafta" style="flex:none;margin-left:auto;font-size:12px;color:var(--text2);white-space:nowrap;">'+h+'</span>':'')(sinifHaftaMetni(si))}</div>
            <div style="font-size:11px;color:var(--text3);margin-top:1px;">${si.gun} · ${si.saat}</div>
          </div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
          <span class="badge ${pasif?'badge-gray':aktifSayi>0?'badge-green':'badge-gray'}" style="font-size:10px;">${aktifSayi} ${t('badge_aktif')}${cinsBadge}</span>
        </div>
      </div>
    </div>`;
  };

  let html='';
  if(aktifler.length) html+=aktifler.map(sinifKart).join('');

  if(pasifler.length){
    // Kapalı sınıflar varsayılan olarak kapalı (katlanmış) gelir; başlığa dokununca açılır. Arama yapılıyorsa otomatik açık.
    const kapaliAcik=SINIF_KAPALI_ACIK||!!arama;
    html+=`<div onclick="toggleSinifKapali()" style="margin-top:${aktifler.length?'20':'0'}px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;user-select:none;">
      <div style="font-size:11px;font-weight:600;color:var(--text3);text-transform:uppercase;letter-spacing:.08em;padding:0 2px;">${t('pasif_siniflar')} (${pasifler.length})</div>
      <span class="chev-btn" style="transition:transform .2s;transform:rotate(${kapaliAcik?'90':'0'}deg);">›</span>
    </div>`;
    if(kapaliAcik)html+=pasifler.map(sinifKart).join('');
  }

  if(!html) html='<div class="empty"><div class="empty-icon">◈</div><div class="empty-text">Sonuç bulunamadı</div></div>';
  else html='<div class="og-gruplar-kutu">'+html+'</div>'; // sınıf listesi tek altın çerçevede (Öğrenciler ile aynı)
  el.innerHTML=html;
  try{sinifUstDuzenle();}catch(e){}
}