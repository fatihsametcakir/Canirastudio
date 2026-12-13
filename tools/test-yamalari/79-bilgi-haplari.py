"""Bilgi hapları (Fatih'in isteği 13 Aralık; yalnızca görünüm, hesap/veri değişmez; teknik adı: pill / chip / tag).
(1) Öğrenci Detayı üst kart: telefon ('Telefon yok' dahil), kayıt tarihi, 'Pasife alındı / Donduruldu' satırları ayrı haplarda.
(2) Öğrenci Detayı → Ödemeler satırı: tutar ve ₺ ASLA bölünmez (nowrap), sınıf adı hapı tek satır (sığmazsa punto küçülür, iki satıra düşmez); ödeme TARİHİ amber hapta, ödenen DÖNEMLER her biri ayrı cyan hapta.
(3) Sınıf detayı öğrenci satırı: 'Paket' / 'Tek' (nötr hap) + 'N Aralık'ta bitiyor' (amber hap); manuel hak dökümü (yeşil hap).
(4) Ödemeler sekmesi sınıf kartları altındaki öğrenci satırı: 'Paket' (nötr hap) + 'N ders kaldı · tarihte bitti/bitecek' (amber hap); manuel hak dökümü yeşil hap.
Hap yazı boyutu çevresinden miras alır (`tek-satir-sigdir` sığdırıcısı TR/EN/RU'da punto küçültür)."""

CSS = r"""
<style id="bilgi-haplari">
.bil-satir{display:flex;align-items:center;gap:4px;min-width:0;margin-top:3px;flex-wrap:nowrap}
.bil-sutun{display:flex;flex-direction:column;align-items:flex-start;gap:4px;margin-top:4px;min-width:0;max-width:100%}
.bil-hap{display:inline-flex;align-items:center;height:1.95em;padding:0 .7em;border-radius:1em;font-size:inherit;font-weight:500;line-height:1;white-space:nowrap;min-width:0;max-width:100%;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;border:1px solid var(--border2);background:color-mix(in srgb,var(--text) 6%,transparent);color:var(--text2)}
.bil-tarih,.bil-bitis{color:var(--amber);background:color-mix(in srgb,var(--amber) 14%,transparent);border-color:color-mix(in srgb,var(--amber) 50%,transparent)}
.bil-donem{color:var(--cyan);background:color-mix(in srgb,var(--cyan) 13%,transparent);border-color:color-mix(in srgb,var(--cyan) 48%,transparent)}
.bil-manuel{color:var(--green);background:color-mix(in srgb,var(--green) 13%,transparent);border-color:color-mix(in srgb,var(--green) 48%,transparent)}
.bil-donemler{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.bil-ode-ust{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;min-width:0}
.bil-ode-ust>.bil-tutar{flex:none;white-space:nowrap;color:var(--green);font-size:15px;font-weight:600;font-variant-numeric:tabular-nums}
.bil-ode-ust>.bil-sag{display:flex;gap:5px;align-items:center;min-width:0;flex:1 1 auto;justify-content:flex-end}
.bil-ode-ust .bil-sinif{min-width:0;flex:0 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bil-ode-ust .badge-amber,.bil-ode-ust .chev-btn{flex:none}
</style>
"""

JS = r"""
<script>
/* bilgi haplari: yazı sığmazsa satırın puntosu birlikte küçülür (en çok %72'ye kadar), hap içinde "…" kalmaz */
(function(){
  var obs,zt=0;
  function kesik(row){var h=row.querySelectorAll('.bil-hap');for(var i=0;i<h.length;i++){if(h[i].scrollWidth>h[i].clientWidth+1)return true;}return false;}
  function sigdir(row){
    if(!row.offsetParent)return;
    if(row.__fs===undefined)row.__fs=parseFloat(getComputedStyle(row).fontSize)||11;
    var fs=row.__fs,alt=Math.max(8,fs*.72);
    row.style.setProperty('font-size',fs+'px','important');
    while(fs>alt&&kesik(row)){fs-=.5;row.style.setProperty('font-size',fs+'px','important');}
  }
  function hepsi(){
    try{document.querySelectorAll('.bil-satir,.bil-sutun').forEach(sigdir);}catch(e){}
    try{document.querySelectorAll('.sinif-detay-adi').forEach(function(el){
      if(!el.offsetParent)return;
      if(el.__fs===undefined)el.__fs=parseFloat(getComputedStyle(el).fontSize)||27;
      var fs=el.__fs,alt=fs*.6;el.style.fontSize=fs+'px';
      while(fs>alt&&el.scrollWidth>el.clientWidth+1){fs-=.5;el.style.fontSize=fs+'px';}
    });}catch(e){}
    if(obs)obs.takeRecords();
  }
  function zamanla(){if(zt)return;zt=setTimeout(function(){zt=0;hepsi();},150);}
  obs=new MutationObserver(zamanla);
  obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style','class']});
  window.addEventListener('resize',zamanla);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(zamanla);
  window.addEventListener('load',function(){setTimeout(zamanla,500);});
})();
</script>
"""

def _r(s, eski, yeni, adet=1):
    assert s.count(eski) == adet, (s.count(eski), eski[:80])
    return s.replace(eski, yeni, 1)  # çoklu eşleşmede yalnızca İLK (Öğrenci Detayı) değişir

HAP = "<span class=\"bil-hap{c}\">{x}</span>"

def uygula(s):
    # (1) Öğrenci Detayı üst kart
    s = _r(s, """<div style="font-size:12px;color:var(--text3);">${og.tel||t('telefon_yok')}</div>
          ${og._ct?`<div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${L3('Kayıt tarihi','Registered','Дата регистрации')}: ${new Date(og._ct).toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'})}</div>`:''}
          ${_durumSatirlari}""",
"""<div class="bil-sutun" style="font-size:12px;"><span class="bil-hap">${og.tel||t('telefon_yok')}</span>
          ${og._ct?`<span class="bil-hap">${L3('Kayıt tarihi','Registered','Дата регистрации')}: ${new Date(og._ct).toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'})}</span>`:''}
          ${_durumSatirlari}</div>""")
    s = _r(s, """const _satir=(et,ms)=>ms?`<div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${et}: ${_tarihUzun(ms)}</div>`:'';""",
              """const _satir=(et,ms)=>ms?`<span class="bil-hap">${et}: ${_tarihUzun(ms)}</span>`:'';""")
    # (2) Ödeme satırı
    s = _r(s, """<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
            <span style="color:var(--green);font-size:15px;font-weight:600;">${(od.tutar||0).toLocaleString(LC())} ₺</span>
            <div style="display:flex;gap:5px;align-items:center;">
              ${si?`<span class="badge badge-purple" style="font-size:10px;">${si.ad}</span>`:''}""",
"""<div class="bil-ode-ust">
            <span class="bil-tutar">${(od.tutar||0).toLocaleString(LC())} ₺</span>
            <div class="bil-sag">
              ${si?`<span class="badge badge-purple bil-sinif tek-satir-sigdir" style="font-size:10px;">${si.ad}</span>`:''}""")
    s = _r(s, """<div style="font-size:12px;color:var(--text3);">${formatDate(od.tarih)}${od.aylar&&od.aylar.length?' · '+[...new Set(od.aylar.map(a=>ogDonemNoG(a,od.ogrenciId,od.sinifId)))].join(', '):''}</div>""",
"""<div class="bil-donemler" style="font-size:12px;"><span class="bil-hap bil-tarih">${formatDate(od.tarih)}</span>${od.aylar&&od.aylar.length?[...new Set(od.aylar.map(a=>ogDonemNoG(a,od.ogrenciId,od.sinifId)))].map(d=>`<span class="bil-hap bil-donem">${d}</span>`).join(''):''}</div>""", 2)
    # (3) Sınıf detayı öğrenci satırı
    s = _r(s, """<div class="tek-satir-sigdir" style="font-size:11px;color:var(--text3);">${donduruldu?t('donduruldu')+' · '+hakGoster(h,gh)+' '+t('ders_kaldi'):k.tip==='paket'?t('paket'):t('tek')}${donduruldu?'':' · '+(hicOdemeYok?t('henuz_odeme_yok'):k.tip==='paket'?bitisCumle(gb):formatDate(gb))}</div>
        ${dokum?'<div style="font-size:10.5px;color:var(--text2);margin-top:1px;">'+dokum+'</div>':''}""",
"""<div class="bil-satir" style="font-size:11px;">${donduruldu?'<span class="bil-hap">'+t('donduruldu')+'</span><span class="bil-hap bil-bitis">'+hakGoster(h,gh)+' '+t('ders_kaldi')+'</span>':'<span class="bil-hap">'+(k.tip==='paket'?t('paket'):t('tek'))+'</span><span class="bil-hap bil-bitis">'+(hicOdemeYok?t('henuz_odeme_yok'):k.tip==='paket'?bitisCumle(gb):formatDate(gb))+'</span>'}</div>
        ${dokum?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap bil-manuel">'+dokum+'</span></div>':''}""")
    # (4) Ödemeler sekmesi satırı
    s = _r(s, """<div class="tek-satir-sigdir oc-alt" style="font-size:11px;color:var(--text2);">${k._eski?'Bu sınıftan ayrılmış · ödeme geçmişi':donduruldu?'🥶 '+t('donduruldu'):k.tip==='paket'?t('paket'):t('tek')} ${k._eski?'':'· '+hakGoster(h,gh)+' '+t('ders_kaldi')}${!k._eski&&!donduruldu&&k.tip==='paket'&&h?.bitisTarih?' · '+bitisCumle(h.bitisTarih):''}</div>${manuelHakEtiketi(h)?'<div class="tek-satir-sigdir" style="font-size:10.5px;color:var(--text3);">'+manuelHakEtiketi(h).trim().replace(/^\\(|\\)$/g,'')+'</div>':''}""",
"""<div class="bil-satir oc-alt" style="font-size:11px;">${k._eski?'<span class="bil-hap">Bu sınıftan ayrılmış · ödeme geçmişi</span>':'<span class="bil-hap">'+(donduruldu?'🥶 '+t('donduruldu'):k.tip==='paket'?t('paket'):t('tek'))+'</span><span class="bil-hap bil-bitis">'+hakGoster(h,gh)+' '+t('ders_kaldi')+(!donduruldu&&k.tip==='paket'&&h?.bitisTarih?' · '+bitisCumle(h.bitisTarih):'')+'</span>'}</div>${manuelHakEtiketi(h)?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap bil-manuel">'+manuelHakEtiketi(h).trim().replace(/^\\(|\\)$/g,'')+'</span></div>':''}""")
    i = s.rindex('</body>')
    return s[:i] + CSS + JS + s[i:]
