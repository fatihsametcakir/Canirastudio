"""Raporlar → 'Haftalık Doluluk' (Fatih 16 Aralık: 'yeni sınıf açarken hangi saatler dolu/boş ilk bakışta görünsün; günler sütun, saatler satır;
09:00–23:00; özel dersler de görünsün; sınıfa stüdyo seçimi GEREKMEZ, dersler sınıf değiştirebiliyor'; yalnızca gösterim, veri/hesap değişmez).
Teknik adı: weekly occupancy / availability heatmap (capacity grid).
Etkin şubenin (S zaten şubeye süzülü) aktif grup dersleri haftalık tekrarla, özel dersler seçili haftanın kendi tarihiyle gösterilir.
Hücre = o saat satırıyla çakışan grup dersi sayısı (60 dk; 19:30 dersi 19 ve 20 satırlarına yazılır) + sağ üstte özel ders sayısı; boş hücre sönük kesikli çerçeve.
Hücreye basınca altta ayrıntı (ders adı, saat, eğitmen; özel dersin öğrencisi/eğitmeni/stüdyosu). Tatil günü ve sınıfa özel iptal ders sayılmaz.
Hafta gezgini ‹ ›; bugünün sütunu vurgulu. Aralık 09:00–23:00, dışına taşan ders varsa aralık genişler. TR/EN/RU L3."""
CSS = r"""
<style id="doluluk-css">
#pg-doluluk .dl-nav{display:flex;align-items:center;gap:8px;margin:0 0 var(--bosluk,4px)}
#pg-doluluk .dl-nav button{flex:none;width:var(--ok-boy,28px);height:var(--ok-boy,28px);border-radius:50%;border:1.5px solid color-mix(in srgb,var(--text) 50%,transparent);background:color-mix(in srgb,var(--text) 8%,transparent);color:color-mix(in srgb,var(--text) 70%,transparent);font-size:20px;font-weight:700;line-height:1;padding:0 0 2px;cursor:pointer}
#pg-doluluk .dl-ay{flex:1;min-width:0;text-align:center;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#pg-doluluk .dl-sube{font-size:11.5px;color:var(--text3);text-align:center;margin:-2px 0 var(--bosluk,4px)}
#pg-doluluk .dl-kutu{padding:8px 6px 8px}
#pg-doluluk .dl-grid{display:grid;grid-template-columns:34px repeat(7,minmax(0,1fr));gap:3px 3px}
#pg-doluluk .dl-gun{text-align:center;font-size:10.5px;line-height:1.15;color:var(--text2);padding:0 0 3px;white-space:nowrap;overflow:hidden}
#pg-doluluk .dl-gun b{display:block;font-size:13px;font-weight:600;color:var(--text)}
#pg-doluluk .dl-gun.dl-bugun b{color:var(--green)}
#pg-doluluk .dl-gun.dl-tatil{opacity:.5}
#pg-doluluk .dl-saat{font-size:10.5px;color:var(--text3);display:flex;align-items:center;justify-content:flex-end;padding-right:3px;white-space:nowrap}
#pg-doluluk .dl-h{position:relative;box-sizing:border-box;height:34px;border-radius:8px;border:1px dashed color-mix(in srgb,var(--text) 14%,transparent);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:var(--text);cursor:pointer;padding:0;background:transparent;font-family:inherit}
#pg-doluluk .dl-h.dl-d1{background:color-mix(in srgb,var(--green) 16%,transparent);border:1px solid color-mix(in srgb,var(--green) 40%,transparent);color:var(--green)}
#pg-doluluk .dl-h.dl-d2{background:color-mix(in srgb,var(--green) 28%,transparent);border:1px solid color-mix(in srgb,var(--green) 55%,transparent);color:var(--green)}
#pg-doluluk .dl-h.dl-d3{background:color-mix(in srgb,var(--green) 42%,transparent);border:1px solid color-mix(in srgb,var(--green) 70%,transparent);color:var(--text)}
#pg-doluluk .dl-h.dl-o{border-style:solid;border-color:color-mix(in srgb,var(--cyan,#22d3ee) 45%,transparent)}
#pg-doluluk .dl-h .dl-oz{position:absolute;top:1px;right:2px;min-width:12px;height:12px;border-radius:6px;padding:0 3px;box-sizing:border-box;font-size:9px;line-height:12px;font-weight:700;text-align:center;color:var(--bg);background:var(--cyan,#22d3ee)}
#pg-doluluk .dl-h.dl-sec{outline:2px solid var(--text);outline-offset:1px}
#pg-doluluk .dl-h.dl-kapali{opacity:.35;pointer-events:none}
#pg-doluluk .dl-not{font-size:11.5px;color:var(--text3);margin:6px 2px 0;display:flex;gap:10px;flex-wrap:wrap}
#pg-doluluk .dl-not i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
#pg-doluluk .dl-det{margin-top:var(--bosluk,4px)}
#pg-doluluk .dl-det-b{font-size:13.5px;font-weight:600;margin:0 0 6px}
#pg-doluluk .dl-sat{display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid color-mix(in srgb,var(--text) 12%,transparent);font-size:13px}
#pg-doluluk .dl-sat:first-of-type{border-top:0}
#pg-doluluk .dl-sat .dl-ad{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#pg-doluluk .dl-sat .dl-alt{display:block;font-size:11px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#pg-doluluk .dl-tip{flex:none;font-size:10.5px;font-weight:600;padding:2px 7px;border-radius:9px;white-space:nowrap}
#pg-doluluk .dl-tip.g{color:var(--green);background:color-mix(in srgb,var(--green) 14%,transparent);border:1px solid color-mix(in srgb,var(--green) 45%,transparent)}
#pg-doluluk .dl-tip.o{color:var(--cyan,#22d3ee);background:color-mix(in srgb,var(--cyan,#22d3ee) 12%,transparent);border:1px solid color-mix(in srgb,var(--cyan,#22d3ee) 45%,transparent)}
#pg-doluluk .dl-bos{font-size:12.5px;color:var(--text3);padding:2px 0}
</style>
"""
PAGE = """<div class="page" id="pg-doluluk">
  <div id="doluluk-content"></div>
</div>

"""
KART = """      <button class="gg-card" id="gg-doluluk" style="--gg-c:var(--cyan,#22d3ee);" onclick="openDoluluk()">
        <div class="gg-card-baslik" id="gg-doluluk-b">Haftalık Doluluk</div>
        <div class="gg-card-ikon">📅</div>
      </button>
"""
JS = r"""
<script id="doluluk-js">
(function(){try{
  var DL={off:0,sec:null};
  function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function ds(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function dk(s){var p=String(s||'').split(/[:.]/);var h=parseInt(p[0],10),m=parseInt(p[1]||'0',10);return isNaN(h)?null:h*60+(isNaN(m)?0:m);}
  function hh(m){return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
  function egAd(id){var e=(S.egitmenler||[]).find(function(x){return x.id===id;});return e?(e.ad||''):'';}
  function kisiAd(id){var o=(typeof seansKisi==='function'&&seansKisi(id))||(S.ogrenciler||[]).find(function(x){return x.id===id;});return o?((o.ad||'')+' '+(o.soyad||'')).trim():'';}
  var GUN=[['Pzt','Mon','Пн'],['Sal','Tue','Вт'],['Çar','Wed','Ср'],['Per','Thu','Чт'],['Cum','Fri','Пт'],['Cmt','Sat','Сб'],['Paz','Sun','Вс']];
  var GUNTAM=[['Pazartesi','Monday','Понедельник'],['Salı','Tuesday','Вторник'],['Çarşamba','Wednesday','Среда'],['Perşembe','Thursday','Четверг'],['Cuma','Friday','Пятница'],['Cumartesi','Saturday','Суббота'],['Pazar','Sunday','Воскресенье']];
  function gk(a,i){return L3(a[i][0],a[i][1],a[i][2]);}
  function pazartesi(off){var n=simdikiZaman();var d=new Date(n.getFullYear(),n.getMonth(),n.getDate());var g=(d.getDay()+6)%7;d.setDate(d.getDate()-g+off*7);return d;}
  // Haftanın verisi: hücre[gun][saat] = {g:[...], o:[...]}
  function veri(pz){
    var gunler=[],tarihler=[];
    for(var i=0;i<7;i++){var d=new Date(pz.getFullYear(),pz.getMonth(),pz.getDate()+i);gunler.push(d);tarihler.push(ds(d));}
    var tatil=tarihler.map(function(t){return !!(S.tatiller||[]).find(function(x){return x.tarih===t;});});
    var ogeler=[];
    for(var i=0;i<7;i++){
      var gunNo=gunler[i].getDay(),t=tarihler[i];
      if(!tatil[i])(S.siniflar||[]).forEach(function(s){
        if((s.durum||'aktif')==='pasif')return;
        if(sinifGunTarihte(s,t)!==gunNo||!sinifAcikMi(s,t))return;
        if((s.iptalTarihleri||[]).indexOf(t)>=0)return;
        var b=dk(s.saat);if(b==null)return;
        ogeler.push({gun:i,b:b,e:b+60,tip:'g',ad:s.ad||'',alt:[egAd(s.egitmenId),egAd(s.egitmen2Id)].filter(Boolean).join(' · ')});
      });
      (S.ozelSeanslar||[]).forEach(function(x){
        if(x.tarih!==t||x.saat==null)return;
        var b=dk(x.saat);if(b==null)return;
        var sure=Math.round((Number(x.sure)||1)*60);
        ogeler.push({gun:i,b:b,e:b+sure,tip:'o',ad:kisiAd(x.ogrenciId)||L3('Özel ders','Private lesson','Частное занятие'),alt:[egAd(x.egitmenId),(typeof studyoAd==='function'?studyoAd(x.studyo||1):'')].filter(Boolean).join(' · ')});
      });
    }
    return {gunler:gunler,tarihler:tarihler,tatil:tatil,ogeler:ogeler};
  }
  function cakisir(o,h){return o.b<(h+1)*60&&o.e>h*60;}
  window.dlHafta=function(d){DL.off+=d;DL.sec=null;ciz();};
  window.dlSec=function(g,h){DL.sec=(DL.sec&&DL.sec.g===g&&DL.sec.h===h)?null:{g:g,h:h};ciz();};
  function ciz(){
    var el=document.getElementById('doluluk-content');if(!el)return;
    var pz=pazartesi(DL.off),V=veri(pz),bug=ds(simdikiZaman());
    var lo=9,hi=22;
    V.ogeler.forEach(function(o){lo=Math.min(lo,Math.floor(o.b/60));hi=Math.max(hi,Math.ceil(o.e/60)-1);});
    hi=Math.min(hi,23);
    var son=V.gunler[6],ay=function(d){return d.toLocaleDateString(LC(),{day:'numeric',month:'long'});};
    var aralik=pz.getMonth()===son.getMonth()?(pz.getDate()+'–'+ay(son)):(ay(pz)+' – '+ay(son));
    var h='<div class="dl-nav"><button onclick="dlHafta(-1)" aria-label="‹">‹</button><div class="dl-ay">'+esc(aralik)+(DL.off===0?' · '+L3('Bu Hafta','This Week','Эта неделя'):'')+'</div><button onclick="dlHafta(1)" aria-label="›">›</button></div>';
    if(typeof subeAktifMi==='function'&&subeAktifMi()){var b=(SUBE.liste||[]).find(function(x){return x.id===SUBE.aktif;});if(b)h+='<div class="dl-sube">'+esc(b.ad)+'</div>';}
    h+='<div class="card dl-kutu"><div class="dl-grid"><div></div>';
    for(var i=0;i<7;i++)h+='<div class="dl-gun'+(V.tarihler[i]===bug?' dl-bugun':'')+(V.tatil[i]?' dl-tatil':'')+'">'+esc(gk(GUN,i))+'<b>'+V.gunler[i].getDate()+'</b></div>';
    for(var s=lo;s<=hi;s++){
      h+='<div class="dl-saat">'+hh(s*60)+'</div>';
      for(var g=0;g<7;g++){
        var gr=0,oz=0;
        V.ogeler.forEach(function(o){if(o.gun===g&&cakisir(o,s)){if(o.tip==='g')gr++;else oz++;}});
        var sec=DL.sec&&DL.sec.g===g&&DL.sec.h===s;
        var cls='dl-h'+(gr?' dl-d'+Math.min(3,gr):'')+(oz?' dl-o':'')+(sec?' dl-sec':'')+(V.tatil[g]?' dl-kapali':'');
        h+='<button class="'+cls+'" onclick="dlSec('+g+','+s+')" aria-label="'+esc(gk(GUNTAM,g)+' '+hh(s*60))+'">'+(gr||'')+(oz?'<span class="dl-oz">'+oz+'</span>':'')+'</button>';
      }
    }
    h+='</div><div class="dl-not"><span><i style="background:color-mix(in srgb,var(--green) 40%,transparent)"></i>'+L3('Grup dersi sayısı','Group classes','Групповых')+'</span><span><i style="background:var(--cyan,#22d3ee)"></i>'+L3('Özel ders','Private','Частных')+'</span><span><i style="border:1px dashed color-mix(in srgb,var(--text) 30%,transparent)"></i>'+L3('Boş','Free','Свободно')+'</span></div></div>';
    if(DL.sec){
      var list=V.ogeler.filter(function(o){return o.gun===DL.sec.g&&cakisir(o,DL.sec.h);}).sort(function(a,b){return a.b-b.b||(a.tip<b.tip?-1:1);});
      h+='<div class="card dl-det"><div class="dl-det-b">'+esc(gk(GUNTAM,DL.sec.g))+' · '+hh(DL.sec.h*60)+'–'+hh(DL.sec.h*60+60)+'</div>';
      if(V.tatil[DL.sec.g])h+='<div class="dl-bos">'+L3('Tatil günü','Holiday','Выходной')+'</div>';
      else if(!list.length)h+='<div class="dl-bos">'+L3('Bu saat boş','This slot is free','Это время свободно')+'</div>';
      list.forEach(function(o){h+='<div class="dl-sat"><span class="dl-tip '+o.tip+'">'+(o.tip==='g'?L3('Grup','Group','Группа'):L3('Özel','Private','Частное'))+'</span><span class="dl-ad">'+esc(o.ad)+(o.alt?'<span class="dl-alt">'+esc(o.alt)+'</span>':'')+'</span><span style="flex:none;font-size:11.5px;color:var(--text3)">'+hh(o.b)+'–'+hh(o.e)+'</span></div>';});
      h+='</div>';
    }else h+='<div class="dl-not" style="justify-content:center;margin-top:8px">'+L3('Ayrıntı için bir saate dokun','Tap a slot for details','Нажмите на слот для подробностей')+'</div>';
    el.innerHTML=h;
  }
  window.openDoluluk=function(){
    DL={off:0,sec:null};
    openRaporSayfa('doluluk','aylik_gelir_trendi',ciz);
    var e=document.getElementById('topbarPageTitle');if(e){e.textContent=L3('Haftalık Doluluk','Weekly Occupancy','Недельная загрузка');try{topbarBaslikSigdir();}catch(x){}}
  };
  function kartEtiket(){var b=document.getElementById('gg-doluluk-b');if(b)b.textContent=L3('Haftalık Doluluk','Weekly Occupancy','Недельная загрузка');}
  var sp=window.showPage;window.showPage=function(p){var r=sp.apply(this,arguments);if(p==='gelirgider')try{kartEtiket();}catch(e){}return r;};
  window.renderDoluluk=ciz;
}catch(e){console.error('doluluk',e);}})();
</script>
"""
def uygula(s):
    k = '      <button class="gg-card" id="gg-tum-subeler"'
    assert s.count(k) == 1, 'tum-subeler karti'
    s = s.replace(k, KART + k)
    p = '<div class="page" id="pg-tum-subeler">'
    assert s.count(p) == 1
    s = s.replace(p, PAGE + p)
    a = "const RAPOR_SAYFA_ID_LISTESI=['tum-subeler',"
    assert s.count(a) == 1
    s = s.replace(a, "const RAPOR_SAYFA_ID_LISTESI=['doluluk','tum-subeler',")
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
