"""TEST (Fatih 15 Aralık; yalnızca görünüm/gezinme): Ana Sayfa 'Bugünün akışı' kartında gün gezinmesi.
Başlıkta ‹ › okları (28px yuvarlak çerçeveli, standart): yarın, ertesi gün... o haftanın Pazar gününe kadar ilerler, geri gelir.
Başlık: Bugünün akışı / Yarının akışı / '<Gün> akışı'; sağda o günün tarihi. Bugün dışında 'biten ders' solması yok.
Sınıfa özel tatil (iptalTarihleri) olan sınıf o gün 'Tatil' hapıyla soluk görünür; genel tatilde eski not.
Sınıf günü artık sinifGunTarihte/sinifAcikMi ile bulunur (Yoklama ekranıyla aynı kural).
Pazar günü ileri ok yoktur (hafta biter). Gün değişince (gece yarısı) kart bugüne döner.
Teknik adı: date stepper / day pager."""
import re
CSS = r"""
#bugun-akis .ba-bas{display:flex;align-items:center;gap:6px;margin:0 0 4px}
#bugun-akis .ba-bas .sec-title{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bugun-akis .ba-tarih{font-size:11px;color:var(--text3);white-space:nowrap}
#bugun-akis .ba-ok{display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:var(--ok-boy,28px);height:var(--ok-boy,28px);border-radius:50%;border:1.5px solid color-mix(in srgb,var(--text) 50%,transparent);background:color-mix(in srgb,var(--text) 8%,transparent);color:color-mix(in srgb,var(--text) 70%,transparent);font-size:20px;font-weight:700;line-height:1;padding:0 0 2px;cursor:pointer}
#bugun-akis .ba-ok[disabled]{opacity:.3;pointer-events:none}
#bugun-akis .ba-tatil{color:var(--text2);background:color-mix(in srgb,var(--text) 8%,transparent);border:1px solid color-mix(in srgb,var(--text) 25%,transparent)}
"""
JS = r"""
  var OFF=0,BT='';
  function gunSon(){var d=simdikiZaman().getDay();return d===0?0:7-d;}
  function ds(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  window.baGun=function(n){var s=gunSon();OFF=Math.max(0,Math.min(s,OFF+n));ciz();};
  function ciz(){
    var pg=document.getElementById('pg-anasayfa'),st=document.getElementById('anasayfa-stats-row');if(!pg||!st)return;
    var el=document.getElementById('bugun-akis');
    if(!el){el=document.createElement('div');el.id='bugun-akis';el.className='yen-bolum';el.style.margin='0 0 var(--bosluk,4px)';st.insertAdjacentElement('afterend',el);}
    var now=simdikiZaman(),bug=ds(now);
    if(BT!==bug){BT=bug;OFF=0;}
    var son=gunSon();if(OFF>son)OFF=son;
    var gd=new Date(now.getFullYear(),now.getMonth(),now.getDate()+OFF);
    var tarih=ds(gd),gunNo=gd.getDay(),bugunMu=OFF===0;
    var simdi=now.getHours()*60+now.getMinutes();
    var tatil=(S.tatiller||[]).find(function(t){return t.tarih===tarih;});
    var ogeler=[];
    if(!tatil)(S.siniflar||[]).filter(function(s){return s.durum!=='pasif'&&sinifGunTarihte(s,tarih)===gunNo&&sinifAcikMi(s,tarih);}).forEach(function(s){
      var b=dk(s.saat);ogeler.push({b:b,e:b==null?null:b+60,saat:s.saat||'–',ad:s.ad,alt:[egAd(s.egitmenId),egAd(s.egitmen2Id)].filter(Boolean).join(' · '),tip:'grup',id:s.id,ipt:(s.iptalTarihleri||[]).indexOf(tarih)>=0});
    });
    (S.ozelSeanslar||[]).filter(function(x){return x.tarih===tarih&&x.saat!=null;}).forEach(function(x){
      var b=dk(x.saat);ogeler.push({b:b,e:b==null?null:b+Math.round((Number(x.sure)||1)*60),saat:x.saat,ad:kisiAd(x.ogrenciId)||L3('Özel ders','Private lesson','Частное занятие'),alt:[egAd(x.egitmenId),(typeof studyoAd==='function'?studyoAd(x.studyo||1):'')].filter(Boolean).join(' · '),tip:'ozel',cin:(function(k){return !k?'':k._egitmen?'eg':k.asistan?'as':(k.cinsiyet||'');})(kisi(x.ogrenciId))});
    });
    ogeler.sort(function(a,b){return (a.b==null?9999:a.b)-(b.b==null?9999:b.b);});
    var gunAdi=gd.toLocaleDateString(LC(),{weekday:'long'});gunAdi=gunAdi.charAt(0).toLocaleUpperCase(LC())+gunAdi.slice(1);
    var baslik=OFF===0?L3('Bugünün akışı',"Today's schedule",'Расписание на сегодня'):OFF===1?L3('Yarının akışı',"Tomorrow's schedule",'Расписание на завтра'):L3(gunAdi+' akışı',gunAdi+"'s schedule",'Расписание: '+gunAdi.toLowerCase());
    var tar=esc(gd.toLocaleDateString(LC(),{day:'numeric',month:'long'}))+(OFF===0?'':'');
    var ok=function(n,y,dis){return '<button type="button" class="ba-ok" aria-label="'+(n<0?L3('Önceki gün','Previous day','Предыдущий день'):L3('Sonraki gün','Next day','Следующий день'))+'"'+(dis?' disabled':'')+' onclick="baGun('+n+')">'+y+'</button>';};
    var h='<div class="ba-bas"><span class="sec-title">'+esc(baslik)+'</span><span class="ba-tarih">'+tar+'</span>'+(son>0?ok(-1,'‹',OFF<=0)+ok(1,'›',OFF>=son):'')+'</div>';
    if(tatil)h+='<div class="ba-bos">🎌 '+esc(bugunMu?t('bu_gun_tatil'):L3('Tatil','Holiday','Выходной'))+(tatil.ad?': '+esc(tatil.ad):'')+'</div>';
    if(!ogeler.length&&!tatil)h+='<div class="ba-bos">'+(bugunMu?L3('Bugün ders yok','No lessons today','Сегодня занятий нет'):L3('Bu günde ders yok','No lessons this day','В этот день занятий нет'))+'</div>';
    ogeler.forEach(function(o){
      var bit=bugunMu&&o.e!=null&&simdi>=o.e;
      var tur=o.ipt?'<span class="ba-hap ba-tatil">'+L3('Tatil','Holiday','Отмена')+'</span>':'<span class="ba-hap '+(o.tip==='grup'?'ba-grup">'+L3('Grup','Group','Группа'):'ba-ozel">'+L3('Özel','Private','Частное'))+'</span>';
      h+='<div class="ba-satir'+(bit||o.ipt?' ba-bitti':'')+'"'+'><span class="ba-saat">'+esc(o.saat)+'</span><div class="ba-metin"><div class="ba-ad'+(o.tip==='grup'?' ba-ad-grup':o.cin==='eg'?' ba-ad-eg':o.cin==='as'?' ba-ad-as':o.cin==='e'?' ba-ad-e':o.cin==='k'?' ba-ad-k':'')+'">'+esc(o.ad)+'</div>'+(o.alt?'<div class="ba-alt">'+esc(o.alt)+'</div>':'')+'</div>'+tur+'</div>';
    });
    if(el.__h!==h){el.innerHTML=h;el.__h=h;}
  }
"""
def uygula(s):
    a = s.index('<script id="bugun-akis-js">')
    b = s.index('</script>', a)
    blok = s[a:b]
    i = blok.index('  function ciz(){')
    j = blok.index('  var r=window.renderAnasayfa;')
    blok = blok[:i] + JS.lstrip('\n') + blok[j:]
    s = s[:a] + blok + s[b:]
    k = s.index('</style>', s.index('#bugun-akis .ba-tik'))
    return s[:k] + CSS + s[k:]
