"""Bugünün akışı (Fatih 14 Aralık; teknik adı: today timeline / agenda view): Ana Sayfa'da Aktif Öğrenci/Sınıf kartlarının altında
bugünün grup dersleri (aktif sınıflar, günü bugün) ve özel dersleri (takvimde bugüne saatli `ozelSeanslar`) saat sırasıyla tek kartta.
Her satır: saat hapı · ad · alt bilgi (eğitmen / sınıf) · tür hapı (Grup cyan, Özel yeşil); şu an süren derste 'Şimdi', sıradakinde
'Sıradaki'; biten dersler soluk. Grup dersi 60 dk, özel ders kendi süresi kadar sayılır. Tatil gününde tatil notu, dersi yoksa
'Bugün ders yok'. Grup satırına basınca sınıf detayı. Dakikada bir yenilenir. TR/EN/RU `L3`. Yalnızca gösterim."""
KOD = """<style id="bugun-akis-css">
#bugun-akis .ba-satir{display:flex;align-items:center;gap:8px;min-height:30px;padding:3px 0;border-top:1px solid color-mix(in srgb,var(--text) 10%,transparent)}
#bugun-akis .ba-satir:first-of-type{border-top:0}
#bugun-akis .ba-saat{flex:none;min-width:48px;height:22px;display:inline-flex;align-items:center;justify-content:center;border-radius:11px;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;border:1px solid var(--border2);color:var(--text)}
#bugun-akis .ba-metin{flex:1;min-width:0}
#bugun-akis .ba-ad{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bugun-akis .ba-alt{font-size:11px;color:var(--text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bugun-akis .ba-hap{flex:none;height:20px;padding:0 8px;border-radius:10px;font-size:10.5px;font-weight:600;display:inline-flex;align-items:center;white-space:nowrap}
#bugun-akis .ba-grup,#bugun-akis .ba-ozel{min-width:64px;justify-content:center}
#bugun-akis .ba-simdi,#bugun-akis .ba-sira{min-width:68px;justify-content:center}
#bugun-akis .ba-grup{color:var(--cyan,#22d3ee);background:color-mix(in srgb,var(--cyan,#22d3ee) 12%,transparent);border:1px solid color-mix(in srgb,var(--cyan,#22d3ee) 45%,transparent)}
#bugun-akis .ba-ozel{color:var(--green);background:color-mix(in srgb,var(--green) 12%,transparent);border:1px solid color-mix(in srgb,var(--green) 45%,transparent)}
#bugun-akis .ba-simdi{color:var(--bg);background:var(--green);border:1px solid var(--green)}
#bugun-akis .ba-sira{color:var(--amber);background:color-mix(in srgb,var(--amber) 12%,transparent);border:1px solid color-mix(in srgb,var(--amber) 45%,transparent)}
#bugun-akis .ba-bitti{opacity:.45}
#bugun-akis .ba-bos{font-size:12.5px;color:var(--text3);padding:2px 0 4px}
#bugun-akis .ba-tik{cursor:pointer}
</style>
<script id="bugun-akis-js">
(function(){try{
  function dk(s){var p=String(s||'').split(/[:.]/);var h=parseInt(p[0],10),m=parseInt(p[1]||'0',10);return isNaN(h)?null:h*60+(isNaN(m)?0:m);}
  function esc(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function egAd(id){var e=(S.egitmenler||[]).find(function(x){return x.id===id;});return e?(e.ad||''):'';}
  function kisiAd(id){var o=(S.ogrenciler||[]).find(function(x){return x.id===id;})||(S.ozelOgrenciler||[]).find(function(x){return x.id===id;});return o?((o.ad||'')+' '+(o.soyad||'')).trim():'';}
  function ciz(){
    var pg=document.getElementById('pg-anasayfa'),st=document.getElementById('anasayfa-stats-row');if(!pg||!st)return;
    var el=document.getElementById('bugun-akis');
    if(!el){el=document.createElement('div');el.id='bugun-akis';el.className='yen-bolum';el.style.margin='0 0 var(--bosluk,4px)';st.insertAdjacentElement('afterend',el);}
    var now=simdikiZaman(),tarih=bugunTarih(),simdi=now.getHours()*60+now.getMinutes();
    var gunAd=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'][now.getDay()];
    var tatil=(S.tatiller||[]).find(function(t){return t.tarih===tarih;});
    var ogeler=[];
    if(!tatil)(S.siniflar||[]).filter(function(s){return s.durum!=='pasif'&&s.gun===gunAd;}).forEach(function(s){
      var b=dk(s.saat);ogeler.push({b:b,e:b==null?null:b+60,saat:s.saat||'–',ad:s.ad,alt:[egAd(s.egitmenId),egAd(s.egitmen2Id)].filter(Boolean).join(' · '),tip:'grup',id:s.id});
    });
    (S.ozelSeanslar||[]).filter(function(x){return x.tarih===tarih&&x.saat!=null;}).forEach(function(x){
      var b=dk(x.saat);ogeler.push({b:b,e:b==null?null:b+Math.round((Number(x.sure)||1)*60),saat:x.saat,ad:kisiAd(x.ogrenciId)||L3('Özel ders','Private lesson','Частное занятие'),alt:egAd(x.egitmenId),tip:'ozel'});
    });
    ogeler.sort(function(a,b){return (a.b==null?9999:a.b)-(b.b==null?9999:b.b);});
    var sira=ogeler.find(function(o){return o.b!=null&&o.b>simdi;});
    var h='<div class="sec-header" style="margin:0 0 4px;"><span class="sec-title">'+L3('Bugünün akışı',"Today's schedule",'Расписание на сегодня')+'</span><span style="font-size:11px;color:var(--text3);">'+esc(now.toLocaleDateString(LC(),{day:'numeric',month:'long',weekday:'long'}))+'</span></div>';
    if(tatil)h+='<div class="ba-bos">🎌 '+esc(t('bu_gun_tatil'))+(tatil.ad?': '+esc(tatil.ad):'')+'</div>';
    if(!ogeler.length&&!tatil)h+='<div class="ba-bos">'+L3('Bugün ders yok','No lessons today','Сегодня занятий нет')+'</div>';
    ogeler.forEach(function(o){
      var su=o.b!=null&&o.e!=null&&simdi>=o.b&&simdi<o.e,bit=o.e!=null&&simdi>=o.e;
      var dur=su?'<span class="ba-hap ba-simdi">'+L3('Şimdi','Now','Сейчас')+'</span>':(o===sira?'<span class="ba-hap ba-sira">'+L3('Sıradaki','Next','Далее')+'</span>':'');
      var tur='<span class="ba-hap '+(o.tip==='grup'?'ba-grup">'+L3('Grup','Group','Группа'):'ba-ozel">'+L3('Özel','Private','Частное'))+'</span>';
      h+='<div class="ba-satir'+(bit?' ba-bitti':'')+(o.tip==='grup'?' ba-tik" onclick="openSinifDetay(\\''+o.id+'\\')"':'"')+'><span class="ba-saat">'+esc(o.saat)+'</span><div class="ba-metin"><div class="ba-ad">'+esc(o.ad)+'</div>'+(o.alt?'<div class="ba-alt">'+esc(o.alt)+'</div>':'')+'</div>'+dur+tur+'</div>';
    });
    if(el.__h!==h){el.innerHTML=h;el.__h=h;}
  }
  var r=window.renderAnasayfa;
  if(typeof r==='function')window.renderAnasayfa=function(){var x=r.apply(this,arguments);try{ciz();}catch(e){}return x;};
  setInterval(function(){try{if(typeof PAGE!=='undefined'&&PAGE==='anasayfa')ciz();}catch(e){}},60000);
}catch(e){}})();
</script>
"""
def uygula(s):
    i = s.rindex('</body>')
    return s[:i] + KOD + s[i:]
