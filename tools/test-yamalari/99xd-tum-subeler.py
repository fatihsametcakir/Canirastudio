"""Raporlar → 'Tüm Şubeler' kartı (Fatih 16 Aralık: 'tüm şubelerin toplam geliri ve şube karşılaştırması; tek şubede de görünsün, o zaman tek şubenin konsolidasyonu olur';
yalnızca gösterim, hesap/veri değişmez; teknik adı: consolidated report / cross-branch comparison (roll-up)).
Raporlar sayfasında Pasif Öğrenciler kartının üstünde, YALNIZCA sahip hesabında görünen kart; basınca tam ekran sayfa: ay gezgini (‹ ›), tüm şubelerin toplamı
(Gelir / Gider / Net) ve şube başına satır (gelir, gider, net, toplam gelirdeki payı çubuğu; en yüksek gelir üstte). Şube seçicisinden bağımsızdır:
her şube için S geçici olarak o şubeye süzülür, o şubenin kendi gider ayarlarıyla `ayHesapla(ay)` çalışır, sonra eski durum geri yüklenir (veriye dokunulmaz).
Tek şubede (ya da şube yoksa) tek satır = konsolidasyon."""
KART = '''      <button class="gg-card" id="gg-tum-subeler" style="--gg-c:var(--green);display:none;" onclick="openTumSubeler()">
        <div class="gg-card-baslik" id="gg-tum-subeler-b">Tüm Şubeler</div>
        <div class="gg-card-ikon">🏢</div>
      </button>
'''
KART_ONCE = '''      <button class="gg-card" style="--gg-c:var(--amber);" onclick="openPasifOgrRapor()">'''
SAYFA = '''<div class="page" id="pg-tum-subeler">
  <div id="tum-subeler-content"></div>
</div>

'''
SAYFA_ONCE = '<div class="page" id="pg-gelir-trend">'
LISTE_ESKI = "const RAPOR_SAYFA_ID_LISTESI=['studyolar',"
LISTE_YENI = "const RAPOR_SAYFA_ID_LISTESI=['tum-subeler','studyolar',"
CSS = """
/* Tüm Şubeler raporu (99xd) */
.ts-nav{display:flex;align-items:center;justify-content:center;gap:10px;margin:4px 0 10px;}
.ts-nav button{width:38px;height:38px;border-radius:50%;border:1.5px solid #d9ac52a6;background:var(--surface2);color:var(--text);font-size:20px;line-height:1;cursor:pointer;}
.ts-nav .ts-ay{min-width:170px;text-align:center;font-size:15px;font-weight:600;padding:8px 12px;border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);background:var(--surface2);}
.ts-toplam{border:1px solid var(--border2);border-radius:var(--radius);background:var(--surface);padding:14px;margin-bottom:var(--bosluk,4px);}
.ts-baslik{font-size:12px;font-weight:600;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px;}
.ts-satir{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:4px 0;font-size:14px;}
.ts-satir span:first-child{color:var(--text2);white-space:nowrap;}
.ts-satir b{white-space:nowrap;}
.ts-sube{border:1px solid var(--border2);border-radius:var(--radius);background:var(--surface);padding:12px 14px;margin-bottom:var(--bosluk,4px);}
.ts-sube-ad{font-size:15px;font-weight:600;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ts-cubuk{height:6px;border-radius:3px;background:color-mix(in srgb,var(--text) 10%,transparent);margin:8px 0 2px;overflow:hidden;}
.ts-cubuk i{display:block;height:100%;background:var(--green);border-radius:3px;}
.ts-pay{font-size:11px;color:var(--text2);}
.ts-pozitif{color:var(--green);} .ts-negatif{color:var(--accent);}
"""
JS = r'''<script>
/* Tüm Şubeler raporu (99xd) */
let TS_AY=null;
function tsPara(n){const v=Math.round(n||0);return (v<0?'−':'')+Math.abs(v).toLocaleString(LC())+' ₺';}
function tsKartGoster(){
  const k=document.getElementById('gg-tum-subeler');if(!k)return;
  k.style.display=YETKI_SAHIP_MI?'':'none';
  const b=document.getElementById('gg-tum-subeler-b');if(b)b.textContent=L3('Tüm Şubeler','All Branches','Все филиалы');
}
(function(){const sp=window.showPage;window.showPage=function(p){const r=sp.apply(this,arguments);if(p==='gelirgider')try{tsKartGoster();}catch(e){}return r;};})();
function openTumSubeler(){
  if(!YETKI_SAHIP_MI)return;
  if(!TS_AY){const d=simdikiZaman();TS_AY=ayKey(d.getFullYear(),d.getMonth()+1);}
  openRaporSayfa('tum-subeler','aylik_gelir_trendi',renderTumSubeler);
  const e=document.getElementById('topbarPageTitle');if(e){e.textContent=L3('Tüm Şubeler','All Branches','Все филиалы');try{topbarBaslikSigdir();}catch(x){}}
}
function tsAyGit(d){const [y,m]=TS_AY.split('-').map(Number);const n=new Date(y,m-1+d,1);TS_AY=ayKey(n.getFullYear(),n.getMonth()+1);renderTumSubeler();}
function tsGiderAyari(subeId){
  const ilk=subeVarsayilanId();
  const id=(!subeId||subeId===ilk)?'giderAyarlari':'giderAyarlari_'+subeId;
  if(subeAktifMi()&&subeId===SUBE.aktif)return Promise.resolve(GIDER_AYARLARI); // aktif şubenin ayarları zaten yüklü
  return db.collection('ayarlar').doc(id).get().then(s=>s.exists?s.data():{kira:0,basEgitmenPayPct:30,grupKiraGecmisi:[],pratikKiraGecmisi:[],pratikIptalTarihleri:[],ozelKiraGecmisi:[]});
}
// Bir şubenin ayını hesaplar: S'yi geçici olarak o şubeye süzer, o şubenin gider ayarlarını kullanır, sonra eski durumu geri yükler
function tsSubeAyi(subeId,ga,ay){
  if(!subeAktifMi())return ayHesapla(ay);
  const KOL=[...SUBE_KOLEKSIYON,'ogrenciler'],S0={},a0=SUBE.aktif,g0=GIDER_AYARLARI;
  KOL.forEach(k=>S0[k]=S[k]);
  const temizle=()=>{try{_SDB_MAP=null;}catch(e){}try{_ODX=null;_ODX_ARR=null;}catch(e){}};
  try{SUBE.aktif=subeId;subeYenidenUygula();GIDER_AYARLARI=ga;temizle();return ayHesapla(ay);}
  finally{SUBE.aktif=a0;GIDER_AYARLARI=g0;KOL.forEach(k=>{S[k]=S0[k];});temizle();}
}
async function renderTumSubeler(){
  const el=document.getElementById('tum-subeler-content');if(!el)return;
  const ay=TS_AY,[y,m]=ay.split('-').map(Number);
  const etiket=new Date(y,m-1,1).toLocaleDateString(LC(),{month:'long',year:'numeric'});
  const nav=`<div class="ts-nav"><button onclick="tsAyGit(-1)" aria-label="‹">‹</button><div class="ts-ay">${etiket}</div><button onclick="tsAyGit(1)" aria-label="›">›</button></div>`;
  el.innerHTML=nav+'<div class="ts-pay" style="text-align:center;padding:14px;">…</div>';
  const liste=subeAktifMi()?SUBE.liste.map(b=>({id:b.id,ad:b.ad})):[{id:null,ad:(SUBE.liste[0]&&SUBE.liste[0].ad)||L3('Stüdyo','Studio','Студия')}];
  let satirlar;
  try{
    const ga=await Promise.all(liste.map(b=>tsGiderAyari(b.id)));
    satirlar=liste.map((b,i)=>{const h=tsSubeAyi(b.id,ga[i],ay);return {ad:b.ad,gelir:h.toplamGelir||0,gider:h.toplamGider||0,net:h.net||0};});
  }catch(e){el.innerHTML=nav+'<div class="ts-pay" style="text-align:center;padding:14px;">'+L3('Hesaplanamadı.','Could not be calculated.','Не удалось рассчитать.')+'</div>';return;}
  if(TS_AY!==ay)return; // bu arada ay değişti
  satirlar.sort((a,b)=>b.gelir-a.gelir);
  const T={gelir:0,gider:0,net:0};satirlar.forEach(s=>{T.gelir+=s.gelir;T.gider+=s.gider;T.net+=s.net;});
  const sn=n=>n<0?'ts-negatif':'ts-pozitif';
  const toplam=`<div class="ts-toplam"><div class="ts-baslik">${L3('Toplam','Total','Итого')}${satirlar.length>1?' · '+satirlar.length+' '+L3('şube','branches','филиала'):''}</div>
    <div class="ts-satir"><span>${L3('Gelir','Income','Доход')}</span><b>${tsPara(T.gelir)}</b></div>
    <div class="ts-satir"><span>${L3('Gider','Expenses','Расходы')}</span><b>${tsPara(T.gider)}</b></div>
    <div class="ts-satir"><span>${L3('Net','Net','Чистая')}</span><b class="${sn(T.net)}">${tsPara(T.net)}</b></div></div>`;
  const sube=s=>{const pay=T.gelir>0?Math.max(0,Math.round(s.gelir/T.gelir*100)):0;return `<div class="ts-sube"><div class="ts-sube-ad">${String(s.ad).replace(/</g,'&lt;')}</div>
    <div class="ts-satir"><span>${L3('Gelir','Income','Доход')}</span><b>${tsPara(s.gelir)}</b></div>
    <div class="ts-satir"><span>${L3('Gider','Expenses','Расходы')}</span><b>${tsPara(s.gider)}</b></div>
    <div class="ts-satir"><span>${L3('Net','Net','Чистая')}</span><b class="${sn(s.net)}">${tsPara(s.net)}</b></div>
    ${satirlar.length>1?`<div class="ts-cubuk"><i style="width:${pay}%"></i></div><div class="ts-pay">${L3('Toplam gelirin','Share of total income','Доля общего дохода')}: %${pay}</div>`:''}</div>`;};
  el.innerHTML=nav+toplam+satirlar.map(sube).join('');
}
</script>
'''
def uygula(s):
    assert s.count(KART_ONCE) == 1, '99xd: Pasif Öğrenciler kartı bulunamadı'
    s = s.replace(KART_ONCE, KART + KART_ONCE)
    assert s.count(SAYFA_ONCE) == 1, '99xd: pg-gelir-trend bulunamadı'
    s = s.replace(SAYFA_ONCE, SAYFA + SAYFA_ONCE)
    assert s.count(LISTE_ESKI) == 1, '99xd: RAPOR_SAYFA_ID_LISTESI bulunamadı'
    s = s.replace(LISTE_ESKI, LISTE_YENI)
    k = s.index('</style>')
    s = s[:k] + CSS + s[k:]
    i = s.rfind('</body>')
    assert i > 0
    return s[:i] + JS + s[i:]
