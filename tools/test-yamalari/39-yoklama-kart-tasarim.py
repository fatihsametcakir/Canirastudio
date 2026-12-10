"""Yoklama ekranı (yönetim): (1) gün kartları yeniden tasarlandı: sınıf adı üstte TEK satır (sığmazsa punto küçülür),
altında saat hapı + öğrenci sayısı + durum, en altta Düzenle/Geçmiş düğmeleri; (2) Günlük ve diğer yoklama tarihlerinde gün adı
tam yazılır (Cuma, Cum değil); (3) "Yoklama Al" pencere başlığı "…" ile kesilmez, sığana kadar puntosu küçülür.
Yalnızca görünüm; hesap/veri değişmez."""

def rep(s, a, b, adet=1):
    assert s.count(a) == adet, (s.count(a), a[:90])
    return s.replace(a, b)

CSS = r"""
<style id="yoklama-kart-tasarim">
.yk-kart{--k:color-mix(in srgb,var(--kc) 56%,var(--sade-g,#8d8d99));display:block;margin-bottom:var(--bosluk);padding:10px 12px 10px 14px;border-radius:var(--radius);overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent;
  background:linear-gradient(135deg,color-mix(in srgb,var(--k) 16%,var(--surface)),color-mix(in srgb,var(--k) 4%,var(--surface)) 80%);
  border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2));border-left:4px solid var(--k);}
:root:root:root .yk-kart{border-left-color:var(--k);}
.yk-ust{display:flex;align-items:center;gap:10px;}
.yk-ad{flex:1 1 0;min-width:0;font-family:Fraunces,serif;font-size:16px;font-weight:600;line-height:1.25;}
.yk-orta{display:flex;align-items:center;gap:8px;margin-top:8px;min-width:0;}
.yk-saat{flex:none;box-sizing:border-box;height:24px;line-height:22px;padding:0 10px;border-radius:99px;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--k);border:1px solid color-mix(in srgb,var(--k) 50%,transparent);background:color-mix(in srgb,var(--k) 14%,transparent);}
.yk-say{flex:1 1 0;min-width:0;font-size:12px;color:var(--text3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.yk-orta .badge{flex:none;height:24px;box-sizing:border-box;padding:0 10px;white-space:nowrap;}
.yk-alt{display:flex;gap:6px;margin-top:8px;}
.yk-alt .btn{flex:1 1 0;min-width:0;min-height:0;height:32px;padding:0 8px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.yk-kart .chev-btn{--ok-c:var(--k);}
.yk-iptal{opacity:.72;}
#m-kayit-islem-title.tek-satir-sigdir{text-overflow:clip;}
</style>
"""

JS = r"""
<script id="yoklama-kart-sigdir">
/* Yoklama: kart/günlük/pencere başlığı tek satır; sığmazsa puntosu küçülür */
(function(){
  var b=document.getElementById('m-kayit-islem-title');if(b)b.classList.add('tek-satir-sigdir');
  ['yoklama-content','ylog-content'].forEach(function(id){var el=document.getElementById(id);if(el)new MutationObserver(function(){try{odemeSatirSigdir();}catch(e){}}).observe(el,{childList:true,subtree:true});});
  if(b)new MutationObserver(function(){try{odemeSatirSigdir();}catch(e){}}).observe(b,{childList:true,characterData:true,subtree:true});
  var o=window.openModal;
  window.openModal=function(){var r=o.apply(this,arguments);try{odemeSatirSigdir();setTimeout(odemeSatirSigdir,60);}catch(e){}return r;};
})();
</script>
"""

YENI_KART = r"""html+=`<div class="yk-kart" style="--kc:${renk};" onclick="yoklamaAlBaslat('${si.id}','${tarih}')">
      <div class="yk-ust"><div class="yk-ad tek-satir-sigdir">${si.ad}</div><span class="chev-btn" style="--kart-renk:var(--k)">›</span></div>
      <div class="yk-orta"><span class="yk-saat">${si.saat}</span><span class="yk-say">${aktifOgList.length} ${t('lbl_ogrenci_kucuk')}</span>
        <span class="badge ${alindiMi?(gelenSayisi===aktifOgList.length&&aktifOgList.length>0?'badge-green':'badge-amber'):'badge-gray'}">${alindiMi?gelenSayisi+'/'+aktifOgList.length:t('yoklama_henuz_alinmadi')}</span></div>
      <div class="yk-alt">${alindiMi?`<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaAlBaslat('${si.id}','${tarih}',true)">✎ ${t('duzenle')}</button>`:''}<button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();yoklamaGecmis('${si.id}')">${t('gecmis')}</button></div>
    </div>`;"""

def uygula(s):
    # 1) Gün kartları
    bas = s.index("""    html+=`<div class="card" style="padding:0;margin-bottom:10px;overflow:hidden;cursor:pointer;" onclick="yoklamaAlBaslat('${si.id}','${tarih}')">""")
    son = s.index("\n  });\n\n  iptalSiniflar.forEach", bas)
    s = s[:bas] + "    " + YENI_KART + s[son:]
    # iptal edilen ders kartı da aynı dilde
    s = rep(s, """html+=`<div class="card" style="padding:12px 15px;margin-bottom:10px;opacity:.7;"><div style="font-size:14px;font-weight:600;">🚫 ${si.ad}</div><div style="font-size:11px;color:var(--text3);margin-top:1px;">${si.saat} · Ders iptal edildi</div></div>`;""",
            """html+=`<div class="yk-kart yk-iptal" style="--kc:var(--sade-g,#8d8d99);cursor:default;"><div class="yk-ust"><div class="yk-ad tek-satir-sigdir">🚫 ${si.ad}</div></div><div class="yk-orta"><span class="yk-saat">${si.saat}</span><span class="yk-say">${L3('Ders iptal edildi','Class cancelled','Занятие отменено')}</span></div></div>`;""")
    # 2) Günlük: gün adı tam + sınıf adı tek satır, tarih ayrı satır
    s = rep(s, "let tarih='';try{tarih=new Date(l.tarih+'T00:00:00').toLocaleDateString(LC(),{weekday:'short',day:'numeric',month:'long'});}catch(e){tarih=l.tarih||'';}",
            "let tarih='';try{tarih=new Date(l.tarih+'T00:00:00').toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});}catch(e){tarih=l.tarih||'';}")
    i = s.index("""<div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;min-width:0;font-weight:600;font-size:14px;">${esc(l.sinifAdi||'Sınıf')} <span style="font-weight:400;font-size:12px;color:var(--text2);">· ${esc(tarih)}</span></div>""")
    s = rep(s, """<div style="display:flex;align-items:center;gap:8px;"><div style="flex:1;min-width:0;font-weight:600;font-size:14px;">${esc(l.sinifAdi||'Sınıf')} <span style="font-weight:400;font-size:12px;color:var(--text2);">· ${esc(tarih)}</span></div>""",
            """<div style="display:flex;align-items:center;gap:8px;"><div class="tek-satir-sigdir" style="flex:1;min-width:0;font-weight:600;font-size:14px;">${esc(l.sinifAdi||'Sınıf')}</div>""")
    s = rep(s, """      <div style="font-size:12px;color:var(--text2);margin-top:4px;">${esc(l.kaydedenAd||'—')} · ${esc(zaman)}</div>""",
            """      <div class="tek-satir-sigdir" style="font-size:12.5px;color:var(--text);margin-top:4px;font-weight:600;">📅 ${esc(tarih)}</div>
      <div style="font-size:12px;color:var(--text2);margin-top:2px;">${esc(l.kaydedenAd||'—')} · ${esc(zaman)}</div>""")
    # 3) Diğer yoklama / tatil tarihleri: gün adı tam
    s = rep(s, "const egYokTarihFmt=ts=>{try{return new Date(ts+'T00:00:00').toLocaleDateString(LC(),{weekday:'short',day:'numeric',month:'long'});}catch(e){return ts;}};",
            "const egYokTarihFmt=ts=>{try{return new Date(ts+'T00:00:00').toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'});}catch(e){return ts;}};")
    s = rep(s, "const fmt=d.toLocaleDateString(LC(),{weekday:'short',day:'numeric',month:'long',year:'numeric'});",
            "const fmt=d.toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});")
    # CSS + JS
    i = s.index('</head>')
    s = s[:i] + CSS + s[i:]
    i = s.rindex('</body>')
    s = s[:i] + JS + s[i:]
    return s
