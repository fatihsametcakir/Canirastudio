"""Eğitmen paneli: tatil, sınıfa özel ders iptali ve telafi dersleri görünür (Fatih 19 Aralık 16:40;
yalnızca gösterim, hesap/hak/hak ediş DEĞİŞMEZ; teknik adı: agenda / upcoming events list).
Sunucu (functions/index.js egitmenVeri) tatiller + sınıf başına iptalTarihleri/telafiler döndürür.
Panelde Sınıflar sekmesinin tepesinde 'Tatil ve Telafi' kartı: önümüzdeki 60 günün kayıtları tarih sırasıyla,
satır = tarih + tür hapı (Tatil / Ders İptali / Telafi Dersi) + sınıf adı. TR/EN/RU."""
CSS = r"""
<style id="eg-tatil-telafi-stil">
.egtt{--grup-renk:var(--amber)}
.egtt-liste{padding:2px 12px 12px;display:flex;flex-direction:column;gap:var(--bosluk,4px)}
.egtt-satir{display:flex;align-items:stretch;gap:10px;border:1px solid color-mix(in srgb,var(--rc) 34%,var(--border2));background:color-mix(in srgb,var(--rc) 7%,var(--surface));border-radius:10px;padding:8px 10px;min-width:0}
.egtt-bar{flex:none;width:3px;border-radius:3px;background:var(--rc)}
.egtt-ic{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.egtt-ust{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.egtt-tarih{font-size:13px;font-weight:600;color:var(--text);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.egtt-ust .badge{flex:none;min-width:88px;text-align:center;justify-content:center}
.egtt-alt{font-size:12px;color:var(--text2);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.egtt-bos{font-size:12px;color:var(--text3)}
</style>
"""
JS = r"""
<script id="eg-tatil-telafi">
(function(){
  var ACIK=true,UFUK=60;
  function esc(x){return (typeof egEsc==='function')?egEsc(x):String(x==null?'':x);}
  function yaz(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function ekle(t,n){var d=new Date(t+'T00:00:00');d.setDate(d.getDate()+n);return yaz(d);}
  function ogeler(){
    var bug=egBugun(),son=ekle(bug,UFUK),bas=ekle(bug,-7),out=[];
    var aktif=(EG.siniflar||[]).filter(function(si){return (si.durum||'aktif')!=='pasif';});
    var genel={};
    (EG.tatiller||[]).forEach(function(t){
      if(!t.tarih||t.tarih<bas||t.tarih>son)return;
      var dow=new Date(t.tarih+'T00:00:00').getDay();
      var etk=aktif.filter(function(si){try{return sinifGunTarihte(si,t.tarih)===dow;}catch(e){return false;}});
      genel[t.tarih]=etk.map(function(s){return s.id;});
      var sinif=!etk.length?L3('Ders Günü Değil','Not a Class Day','Не день занятий'):(aktif.length>1&&etk.length===aktif.length)?L3('Tüm Sınıflar','All Classes','Все классы'):etk.map(function(s){return s.ad;}).join(', ');
      out.push({tarih:t.tarih,tip:'tatil',ad:t.ad||'',sinif:sinif,saat:''});
    });
    aktif.forEach(function(si){
      (si.iptalTarihleri||[]).forEach(function(d){
        if(d<bas||d>son)return;
        if((genel[d]||[]).indexOf(si.id)>=0)return; // genel tatille aynı gün: tekrar yazma
        out.push({tarih:d,tip:'iptal',ad:'',sinif:si.ad,saat:''}); // sınıf adında saat zaten yazılı
      });
      (si.telafiler||[]).forEach(function(x){
        if(!x.tarih||x.tarih<bas||x.tarih>son)return;
        out.push({tarih:x.tarih,tip:'telafi',ad:'',sinif:si.ad,saat:x.saat||'',tur:x.tur||'ayri'});
      });
    });
    var sira={tatil:0,iptal:1,telafi:2};
    out.sort(function(a,b){return a.tarih.localeCompare(b.tarih)||(sira[a.tip]-sira[b.tip])||String(a.saat).localeCompare(String(b.saat));});
    return out;
  }
  function tarihYaz(t,bug){
    var s=new Date(t+'T00:00:00').toLocaleDateString(LC(),{day:'numeric',month:'long',weekday:'long'});
    return t===bug?s+' · '+L3('Bugün','Today','Сегодня'):s;
  }
  function satir(o,bug){
    var renk=o.tip==='telafi'?'var(--green)':'var(--amber)';
    var hap=o.tip==='tatil'?L3('Tatil','Holiday','Выходной'):o.tip==='iptal'?L3('Ders İptali','Cancelled','Отмена'):L3('Telafi Dersi','Make-up','Отработка');
    var sinif=esc(o.sinif);
    var alt=[];
    if(o.ad)alt.push(esc(o.ad));
    alt.push(sinif);
    if(o.saat)alt.push(esc(o.saat));
    if(o.tip==='telafi'&&o.tur==='blok')alt.push(L3('2. Saat','2nd Hour','2-й час'));
    return '<div class="egtt-satir" style="--rc:'+renk+(o.tarih<bug?';opacity:.55':'')+'"><i class="egtt-bar"></i><div class="egtt-ic">'
      +'<div class="egtt-ust"><span class="egtt-tarih tek-satir-sigdir">'+esc(tarihYaz(o.tarih,bug))+'</span><span class="badge '+(o.tip==='telafi'?'badge-green':'badge-amber')+'">'+esc(hap)+'</span></div>'
      +'<div class="egtt-alt tek-satir-sigdir">'+alt.join(' · ')+'</div></div></div>';
  }
  window.egTtToggle=function(){ACIK=!ACIK;egRender();};
  window.egTatilTelafiHtml=function(){
    var l=ogeler();if(!l.length)return '';
    var bug=egBugun();
    var say=L3(l.length+' kayıt · son 7 gün ve önümüzdeki '+UFUK+' gün',l.length+' entries · last 7 days and next '+UFUK+' days','Записей: '+l.length+' · 7 дней назад и ближайшие '+UFUK+' дней');
    return '<div class="odeme-sinif-grup egtt" style="--grup-renk:var(--amber);">'
      +'<div class="odeme-sinif-baslik" onclick="egTtToggle()"><div style="flex:1;min-width:0;"><div class="odeme-sinif-adi">'+esc(L3('Tatil ve Telafi','Holidays & Make-ups','Выходные и отработки'))+'</div>'
      +'<div style="font-size:12px;color:var(--text2);margin-top:2px;">'+esc(say)+'</div></div><span class="eg-chev '+(ACIK?'acik':'')+'">⌄</span></div>'
      +(ACIK?'<div class="egtt-liste">'+l.map(function(o){return satir(o,bug);}).join('')+'</div>':'')
      +'</div>';
  };
  // Sunucudan gelen tatil listesini panel verisine al
  var yer=window.egVeriYerlestir;
  if(typeof yer==='function')window.egVeriYerlestir=function(d){var r=yer.apply(this,arguments);try{EG.tatiller=(d&&d.tatiller||[]).map(function(x){return guvenliDeger(x);});}catch(e){}return r;};
  // Sınıflar sekmesinin tepesine kart
  var rs=window.egRenderSiniflar;
  if(typeof rs==='function')window.egRenderSiniflar=function(el){rs.apply(this,arguments);try{var h=egTatilTelafiHtml();if(h)el.insertAdjacentHTML('afterbegin',h);}catch(e){console.error(e);}};
})();
</script>
"""
def uygula(s):
    assert 'id="eg-tatil-telafi"' not in s
    assert 'function egVeriYerlestir(' in s and 'function egRenderSiniflar(' in s and 'function sinifGunTarihte(' in s
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
