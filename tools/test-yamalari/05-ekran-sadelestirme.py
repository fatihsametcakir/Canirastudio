"""TEST-only: Ana Sayfa, Gelir/Gider, Aylık Gelir, Gider Raporu, Gelir Trendi, Tutma Oranı sade kart standardı;
menüden açılan sayfa başlıklarında yapışık simge kaldırıldı; Ödeme Ekle ve Yeni Öğrenci formlarında seçenekler
"Diğer ayarlar" altında toplandı (alanlar, kimlikler ve işlevler aynı; yalnız yer ve görünüm).
GERİ ALMAK: bu dosyayı sil, python3 tools/test-uret.py çalıştır."""
CSS = r'''
/* Ekran sadeleştirme (Aralık 2026) */
:root:root .stat-card{background:color-mix(in srgb,var(--sade-g) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-left:4px solid var(--sade-g)!important;border-radius:var(--kart-r)!important;box-shadow:none!important}
:root:root .gg-card{--k:color-mix(in srgb,var(--gg-c) 56%,var(--sade-g));background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;border-radius:var(--kart-r)!important;box-shadow:none!important;padding:12px 14px;margin-bottom:var(--bosluk)}
:root:root .gg-card .gg-card-ikon{filter:saturate(.7)}
:root:root .odeme-sinif-grup{--k:color-mix(in srgb,var(--grup-renk,var(--sade-g)) 56%,var(--sade-g));background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;border-radius:var(--kart-r)!important;box-shadow:none!important;margin-bottom:var(--bosluk)!important}
:root:root .odeme-sinif-chevron{width:24px!important;height:24px!important;border:none!important;background:transparent!important;color:var(--text3)!important;box-shadow:none!important}
:root:root .yen-bolum{border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-radius:var(--kart-r)!important;box-shadow:none!important;background:transparent!important}
:root:root .grp-seg{border:1px solid var(--border2)!important;box-shadow:none!important}
:root:root .pay-alert{border-radius:var(--radius-sm)!important;box-shadow:none!important}
:root:root .gider-ozet-kart{background:color-mix(in srgb,var(--sade-g) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-left:4px solid var(--sade-g)!important;border-radius:var(--kart-r)!important;box-shadow:none!important;margin-bottom:var(--bosluk)!important}
:root:root .reten-kart{--k:color-mix(in srgb,var(--kart-renk,var(--sade-g)) 56%,var(--sade-g));background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;border-radius:var(--kart-r)!important;box-shadow:none!important;margin-bottom:var(--bosluk)!important}
:root:root .reten-kart .chev-btn:not(.chev-kucuk){width:24px;height:24px;border:none!important;background:transparent!important;color:var(--text3)!important;box-shadow:none!important}
:root:root .gg-card::after{width:24px!important;height:24px!important;border:none!important;background:transparent!important;color:var(--text3)!important;box-shadow:none!important}
:root:root .gelir-row .chev-btn{width:24px!important;height:24px!important;border:none!important;background:transparent!important;color:var(--text3)!important;box-shadow:none!important}
:root:root #pg-gider-rapor .gider-ozet-kart,:root:root #pg-gider-rapor .egitmen-pay-kart{background:color-mix(in srgb,var(--sade-g) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-left:4px solid var(--sade-g)!important;border-radius:var(--kart-r)!important;box-shadow:none!important}
:root:root #pg-gider-rapor .gider-satir{border-bottom:1px solid var(--border2)!important}
:root:root #pg-gider-rapor .gider-satir:last-child{border-bottom:none!important}
:root:root #pg-gider-rapor .gider-satir[style*="border-top"]{border-top:1px solid var(--border2)!important}

/* Gider Raporu: büyük yazı, Net Kâr üstte (bilgiler aynı) */
:root:root #pg-gider-rapor>div{zoom:1!important}
:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav{zoom:1!important;background:none!important;border:1px solid var(--border2)!important;box-shadow:none!important;border-radius:var(--kart-r)!important;padding:6px;margin:4px 0 8px}
:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav .btn{width:56px;height:40px;background:color-mix(in srgb,var(--sade-g) 12%,transparent)!important;border:1px solid var(--border2)!important;color:var(--text)!important;box-shadow:none!important;border-radius:var(--radius-sm)!important}
:root:root :is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-ad{font-size:19px;font-weight:700;color:var(--text)}
#gider-rapor-content{display:flex;flex-direction:column}
#gider-rapor-content>*{order:5}
#gider-rapor-content>.gider-ay-nav{order:0}
#gider-rapor-content>.gr-net{order:1}
:root:root #pg-gider-rapor .gr-net{--k:var(--b-ok-k);background:color-mix(in srgb,var(--k) 10%,var(--surface))!important;border-color:color-mix(in srgb,var(--k) 30%,var(--border2))!important;border-left:4px solid var(--k)!important;padding:14px 16px}
:root:root #pg-gider-rapor .gr-net.neg{--k:var(--b-no-k)}
:root:root #pg-gider-rapor .gr-gelir{border-left-color:var(--b-ok-k)!important}
:root:root #pg-gider-rapor .gr-gider{border-left-color:var(--b-no-k)!important}
#pg-gider-rapor .gider-satir{padding:9px 0}
#gider-rapor-content [style*="font-size:10.5px"]{font-size:12.5px!important}
#gider-rapor-content [style*="font-size:11px"]{font-size:12.5px!important}
#gider-rapor-content [style*="font-size:12px"]{font-size:14px!important}
#gider-rapor-content [style*="font-size:13px"]{font-size:15.5px!important}
#gider-rapor-content [style*="font-size:14px"]{font-size:16.5px!important}
#gider-rapor-content [style*="font-size:15px"]{font-size:17.5px!important}
#gider-rapor-content [style*="font-size:16px"]{font-size:19px!important}
#gider-rapor-content [style*="height:44px"]{height:auto!important}
#gider-rapor-content .gider-satir>span:first-child{color:var(--text)!important}
#gider-rapor-content .gider-satir>span:last-child:not([style*="font-size"]){font-size:17px}
/* Tutma Oranı ve Gelir Trendi: okunur yazı boyutu */
#pg-tutma-orani [style*="font-size:11px"],#pg-gelir-trend [style*="font-size:11px"]{font-size:12.5px!important}
#pg-tutma-orani [style*="font-size:10.5px"],#pg-gelir-trend [style*="font-size:10.5px"]{font-size:12px!important}
#pg-tutma-orani [style*="font-size:12px"],#pg-gelir-trend [style*="font-size:12px"]{font-size:13.5px!important}
#pg-tutma-orani [style*="font-size:13px"],#pg-gelir-trend [style*="font-size:13px"]{font-size:15px!important}
#pg-tutma-orani [style*="font-size:14px"]{font-size:16px!important}
/* Gelir Trendi: yalnız sayaç kutuları, grafik ve iade kutusu kart; satırlar çıplak; çubuk ile yazı arasında boşluk */
:root:root #pg-gelir-trend>div:first-child>div:not(.gelir-chart-wrap):not(.gider-ay-nav):not(.gt-sb){background:none!important;border:none!important;box-shadow:none!important;border-radius:0!important;padding:2px 4px!important}
:root:root #pg-gelir-trend [style*="min-width:90px"]{background:color-mix(in srgb,var(--sade-g) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-left:4px solid var(--sade-g)!important;border-radius:var(--kart-r)!important;box-shadow:none!important;padding:10px 14px!important}
:root:root #pg-gelir-trend .gelir-chart-wrap{background:#2b2b36!important;border:1px solid #ffffff2e!important;border-radius:var(--radius-sm)!important;box-shadow:none!important;padding:10px 8px!important}
:root:root[data-acik="1"] #pg-gelir-trend .gelir-chart-wrap{background:#d4d4db!important;border:1px solid #3d3a4f40!important}
#pg-gelir-trend .gelir-chart-wrap{scrollbar-width:none}
#pg-gelir-trend .gelir-chart-wrap::-webkit-scrollbar{display:none}
.gt-sb{position:relative;height:12px;margin:6px 2px 0;border-radius:6px;background:#ffffff26;touch-action:none}
.gt-sb i{position:absolute;top:0;bottom:0;left:0;width:40%;border-radius:6px;background:#8d8d99}
:root[data-acik="1"] .gt-sb{background:#3d3a4f2e}
:root[data-acik="1"] .gt-sb i{background:#6a6a75}
:root:root #pg-gelir-trend div[style*="border:1px solid var(--border2)"]{background:color-mix(in srgb,var(--sade-g) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;border-left:4px solid var(--sade-g)!important;border-radius:var(--kart-r)!important;box-shadow:none!important;padding:10px 14px!important}
#pg-gelir-trend>div:first-child>div>span[style*="display:flex"]{padding:2px 0}
:is(#pg-gider-rapor,#pg-sinif-detaylari,#pg-gelir-trend) .gider-ay-nav{display:flex;align-items:center;justify-content:space-between;gap:10px}
.gider-ay-nav .btn[disabled]{opacity:1!important;pointer-events:none}
.gider-ay-ad{flex:1;text-align:center}
#pg-gelir-trend .gider-ay-ad{font-size:16px!important}
/* Gider Raporu: etiket ve rakam ayrı sütun, aralarında dikey çizgi (tüm satırlarda aynı hizada) */
#gider-rapor-content .gider-satir{gap:12px}
#gider-rapor-content .gider-satir>span:first-child{flex:1;min-width:0}
#gider-rapor-content .gider-satir>span:last-child{flex:0 0 42%;text-align:right;display:flex;align-items:center;justify-content:flex-end;align-self:stretch;border-left:1px solid var(--border2);padding-left:12px;white-space:nowrap}
#gider-rapor-content .gider-ozet-kart>div[style*="justify-content:space-between"]{gap:12px}
#gider-rapor-content .gider-ozet-kart>div[style*="justify-content:space-between"]>div:first-child{flex:1;min-width:0}
#gider-rapor-content .gider-ozet-kart>div[style*="justify-content:space-between"]>div:last-child{flex:0 0 42%;text-align:right;align-self:stretch;display:flex;align-items:center;justify-content:flex-end;border-left:1px solid var(--border2);padding-left:12px;white-space:nowrap}
#gider-rapor-content [style*="font-size:22px"]{font-size:24px!important}
#gider-rapor-content [style*="font-size:18px"]{font-size:19px!important}
/* Formlarda "Diğer ayarlar" */
.dy-grup{margin:8px 0 12px;border:1px solid var(--border2);border-radius:var(--kart-r);overflow:hidden;background:color-mix(in srgb,var(--sade-g) 6%,var(--surface))}
.dy-bas{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:44px;padding:8px 12px;background:none;border:none;color:var(--text);font-family:inherit;font-size:13px;font-weight:600;letter-spacing:.04em;cursor:pointer;text-align:left}
.dy-bas small{font-weight:400;font-size:11px;color:var(--text3);margin-left:8px;letter-spacing:0}
.dy-bas .dy-ok{color:var(--text3);font-size:18px;transition:transform .2s}
.dy-grup.acik .dy-ok{transform:rotate(90deg)}
.dy-govde{display:none;padding:2px 12px 10px;border-top:1px solid var(--border2)}
.dy-grup.acik .dy-govde{display:block}
.dy-govde>label{background:color-mix(in srgb,var(--sade-g) 8%,transparent)!important;border:1px solid var(--border2)!important;border-radius:var(--radius-sm)!important;margin:var(--bosluk) 0!important}
.dy-govde>label span,.dy-govde>label span span{color:var(--text)!important}
'''
JS = r'''
<script>
/* Sadeleştirme (test): sayfa başlığında simge yok, formlarda "Diğer ayarlar" */
(function(){
function mt(a,b,c){return LANG==='en'?b:LANG==='ru'?c:a;}
var _dsa=window.drawerSayfaAc;
if(_dsa)window.drawerSayfaAc=function(){var r=_dsa.apply(this,arguments);
  try{var e=document.getElementById('topbarPageTitle');if(e){e.textContent=e.textContent.replace(/^[^\p{L}\p{N}]+(?=[\p{L}\p{N}])/u,'').trim();if(window.topbarBaslikSigdir)topbarBaslikSigdir();}}catch(x){}
  return r;};
function grup(modalId,oge,sonraki,ozet){
  var m=document.getElementById(modalId);if(!m||m.querySelector('.dy-grup'))return null;
  var g=document.createElement('div');g.className='dy-grup';
  g.innerHTML='<button type="button" class="dy-bas"><span><span class="dy-ad"></span><small class="dy-oz"></small></span><span class="dy-ok">›</span></button><div class="dy-govde"></div>';
  g.querySelector('.dy-ad').textContent=mt('Diğer ayarlar','More options','Дополнительно');
  g.querySelector('.dy-oz').textContent=ozet();
  var gv=g.querySelector('.dy-govde');
  oge.forEach(function(id){var e=document.getElementById(id);if(e)gv.appendChild(e);});
  sonraki.parentNode.insertBefore(g,sonraki);
  g.querySelector('.dy-bas').onclick=function(){g.classList.toggle('acik');};
  return g;
}
function odemeKur(){
  var s=document.getElementById('od-tarih');s=s&&s.closest('.field');
  return grup('m-odeme',['od-hediye-satir','od-th-adet-satir'],s,function(){return mt('Hediye ders / dönem','Gift lesson / period','Подарочный урок / период');});
}
function ogrenciKur(){
  var m=document.getElementById('m-ogrenci');var fa=m&&m.querySelector('.form-actions');
  return grup('m-ogrenci',['og-sadece-ozel','og-asistan'].map(function(i){var e=document.getElementById(i);return e&&e.closest('label')?e.closest('label').id||(e.closest('label').id='dy-'+i):'';}),fa,function(){return mt('Sadece özel ders, asistan','Private-lesson only, assistant','Только индивидуальные, ассистент');});
}
function odemeDurum(){var g=document.querySelector('#m-odeme .dy-grup');if(!g)return;var h=document.getElementById('od-hediye');g.classList.toggle('acik',!!(h&&h.checked));}
function ogrenciDurum(){var g=document.querySelector('#m-ogrenci .dy-grup');if(!g)return;g.classList.add('acik');}
var _oo=window.openOdemeModal;
if(_oo)window.openOdemeModal=function(){var r=_oo.apply(this,arguments);try{odemeKur();odemeDurum();}catch(x){}return r;};
var _og=window.openOgrenciModal;
if(_og)window.openOgrenciModal=function(){var r=_og.apply(this,arguments);try{ogrenciKur();ogrenciDurum();}catch(x){}return r;};
var _hd=window.odHediyeDegisti;
if(_hd)window.odHediyeDegisti=function(){var r=_hd.apply(this,arguments);try{odemeDurum();}catch(x){}return r;};
window.GT_OFS=0;
window.gtGit=function(d){window.GT_OFS=Math.max(0,(window.GT_OFS||0)+d);renderGelirTrend();};
var _ag=window.openAylikGelirTrend;
if(_ag)window.openAylikGelirTrend=function(){window.GT_OFS=0;return _ag.apply(this,arguments);};
var _gt=window.renderGelirTrend;
if(_gt)window.renderGelirTrend=function(){var r=_gt.apply(this,arguments);
  try{var el=document.getElementById('gelir-trend-content2');if(!el)return r;var o=window.GT_OFS||0;
    var n=simdikiZaman(),y=n.getFullYear(),m=n.getMonth();
    var f=function(d){return d.toLocaleDateString(LC(),{month:'long',year:'numeric'});};
    var bas=new Date(y,m-11-12*o,1),son=new Date(y,m-12*o,1);var ar=f(bas)+' – '+f(son);
    var enEski=null;try{(S.odemeler||[]).concat(ozelGelirKalemleri()).forEach(function(x){if(x.tarih&&(!enEski||x.tarih<enEski))enEski=x.tarih;});}catch(e){}
    var eskiVar=enEski&&enEski<(bas.getFullYear()+'-'+('0'+(bas.getMonth()+1)).slice(-2)+'-01');
    var nv=document.createElement('div');nv.className='gider-ay-nav';
    nv.innerHTML='<button type="button" class="btn btn-ghost btn-sm" onclick="gtGit(1)"'+(eskiVar?'':' disabled')+'>‹</button><span class="gider-ay-ad">'+ar+'</span><button type="button" class="btn btn-ghost btn-sm" onclick="gtGit(-1)"'+(o>0?'':' disabled')+'>›</button>';
    el.insertBefore(nv,el.firstChild);
    if(o>0){
      var kt=el.querySelectorAll('[style*="min-width:90px"]');if(kt[0])kt[0].style.display='none';if(kt[1])kt[1].style.display='none';
      var cp=t('son_12_ay_grup_ozel'),ib=t('x_iade_baslik');
      el.querySelectorAll('div').forEach(function(d){if(d.children.length)return;var x=(d.textContent||'').trim();
        if(x===cp)d.textContent=ar+' · '+cp.split('·').slice(1).join('·').trim();
        else if(x===ib)d.textContent=ib.replace(/\(.*\)/,'('+ar+')');});
    }
  }catch(x){}
  return r;};
var _gt2=window.renderGelirTrend;
if(_gt2)window.renderGelirTrend=function(){var r=_gt2.apply(this,arguments);
  try{var k=document.querySelector('#gelir-trend-content2 .gelir-chart-wrap');if(k){
    var sb=document.createElement('div');sb.className='gt-sb';sb.innerHTML='<i></i>';var th=sb.firstChild;
    k.parentNode.insertBefore(sb,k.nextSibling);
    var g=function(){var sw=k.scrollWidth,cw=k.clientWidth,tw=sb.clientWidth;if(!sw||!tw)return;
      var oran=Math.min(1,cw/sw);var w=Math.max(36,tw*oran);if(oran>=1)w=tw;
      var maks=sw-cw;var x=maks>0?(k.scrollLeft/maks)*(tw-w):0;th.style.width=w+'px';th.style.left=x+'px';};
    k.addEventListener('scroll',g,{passive:true});
    var git=function(cx){var rc=sb.getBoundingClientRect(),tw=rc.width,w=th.offsetWidth,maks=k.scrollWidth-k.clientWidth;
      var o=Math.max(0,Math.min(1,(cx-rc.left-w/2)/Math.max(1,tw-w)));k.scrollLeft=o*maks;};
    var s=false;
    sb.addEventListener('pointerdown',function(e){s=true;try{sb.setPointerCapture(e.pointerId);}catch(x){}git(e.clientX);e.preventDefault();});
    sb.addEventListener('pointermove',function(e){if(s)git(e.clientX);});
    ['pointerup','pointercancel'].forEach(function(n){sb.addEventListener(n,function(){s=false;});});
    ['touchstart','touchmove','touchend'].forEach(function(n){sb.addEventListener(n,function(e){e.stopPropagation();},{passive:true});});
    [0,60,200,500,1200].forEach(function(m){setTimeout(g,m);});window.addEventListener('resize',g);}
  }catch(x){}
  return r;};
var _gr=window.renderGiderRapor;
if(_gr)window.renderGiderRapor=async function(){var r=await _gr.apply(this,arguments);
  try{var c=document.getElementById('gider-rapor-content');var k=[].slice.call(c.children).filter(function(e){return e.classList.contains('gider-ozet-kart');});
    if(k[0])k[0].classList.add('gr-gelir');if(k[1])k[1].classList.add('gr-gider');
    var nk=t('net_kar');var net=k.filter(function(e){return (e.textContent||'').trim().indexOf(nk)===0;}).pop();
    if(net){net.classList.add('gr-net');if(/^\s*[^+\d]*−|-\d/.test((net.querySelector('div[style*="font-size:22px"]')||{}).textContent||''))net.classList.add('neg');}
  }catch(x){}
  return r;};
})();
</script>
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    a="const d=new Date(simdi.getFullYear(),simdi.getMonth()-i,1);\n    const key=ayKey(d.getFullYear(),d.getMonth()+1);\n    const label=d.toLocaleDateString(LC(),{month:'long',year:'2-digit'});\n    const ayBasStr"
    assert s.count(a)==1
    s=s.replace(a,a.replace('getMonth()-i,1','getMonth()-i-12*(window.GT_OFS||0),1'))
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
