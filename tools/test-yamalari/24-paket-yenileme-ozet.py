"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Ana Sayfa → Paket Yenileme kartı aç/kapa.
Varsayılan KAPALI, minimal özet: büyük toplam öğrenci sayısı + "N paketi bitti" / "N son ders kaldı" hapları, altında kırmızı/sarı tek ince dağılım çizgisi,
sonra sınıf satırları (güne göre sıralı; adı + kırmızı/sarı sayı). Başlıktaki standart yuvarlak ok ya da özete dokunmak açar (`toggleYenBolum`, durum `YEN_ACIK`);
açılınca eski içerik aynen (Sınıfa Göre / Süreye Göre sekmeleri ve akordeonlar). Yalnızca gösterim, hesap değişmedi. Çeviri: mevcut `t()` anahtarları + `L3`."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)

BASLIK_ESKI = """    html+=`<div class="yen-bolum"><div class="sec-header" style="margin-top:0;">
      <span class="sec-title">${t('lbl_paket_yenileme')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${yaklasanlar.length})</span></span>
      <div class="grp-seg">
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sinif'?' active':''}" onclick="setYenGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sure'?' active':''}" onclick="setYenGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>`;
"""
BASLIK_YENI = r"""    const _yAc=!!window.YEN_ACIK;
    const _yT=yenSay(yaklasanlar);
    const _yMap={};
    yaklasanlar.forEach(it=>{const m=(_yMap[it.sinif.id]=_yMap[it.sinif.id]||{si:it.sinif,b:0,s:0});if(yenHak(it)<=0)m.b++;else m.s++;});
    const _yHap=(n,renk)=>`<span style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:34px;height:30px;border-radius:99px;font-size:12px;font-weight:700;font-family:'Fraunces',serif;${n?`color:${renk};background:color-mix(in srgb,${renk} 14%,transparent);border:1px solid color-mix(in srgb,${renk} 50%,transparent);`:'color:var(--text3);opacity:.45;border:1px solid transparent;'}">${n||'–'}</span>`;
    const _ySatir=Object.values(_yMap).sort((a,b)=>yenGunIdx(a.si)-yenGunIdx(b.si)||String(a.si.saat||'').localeCompare(String(b.si.saat||''))||a.si.ad.localeCompare(b.si.ad,'tr'))
      .map(m=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:var(--bosluk,4px);">
        <span class="tek-satir-sigdir" style="display:flex;align-items:center;box-sizing:border-box;min-width:0;flex:1;height:30px;padding:0 14px;border-radius:99px;font-size:13px;white-space:nowrap;color:var(--text);border:1px solid color-mix(in srgb,var(--text) 24%,transparent);background:color-mix(in srgb,var(--text) 5%,transparent);">${waHtmlEsc(m.si.ad)}</span>
        <span style="display:flex;gap:6px;flex-shrink:0;">${_yHap(m.b,'var(--accent)')}${_yHap(m.s,'var(--amber)')}</span></div>`).join('');
    const _yBlok=(n,etiket,renk)=>`<div style="flex:1 1 0;min-width:0;box-sizing:border-box;padding:8px 12px;border-radius:12px;border:1px solid color-mix(in srgb,${renk} 45%,transparent);border-left:3px solid ${renk};background:color-mix(in srgb,${renk} 9%,transparent);">
        <div style="font-family:'Fraunces',serif;font-size:28px;font-weight:600;line-height:1.1;color:${renk};">${n}</div>
        <div class="tek-satir-sigdir" style="font-size:11px;letter-spacing:.03em;color:var(--text2);margin-top:2px;white-space:nowrap;">${etiket}</div></div>`;
    html+=`<div class="yen-bolum" id="yen-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleYenBolum(event)">
      <span class="sec-title">${t('lbl_paket_yenileme')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${yaklasanlar.length})</span></span>
      <span class="odeme-sinif-chevron${_yAc?' open':''}" id="yen-chev">›</span>
      <div class="grp-seg" id="yen-sekmeler" style="display:${_yAc?'flex':'none'};cursor:default;" onclick="event.stopPropagation()">
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sinif'?' active':''}" onclick="setYenGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sure'?' active':''}" onclick="setYenGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>
    <div id="yen-ozet" style="display:${_yAc?'none':'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleYenBolum(event)">
      <div style="display:flex;gap:8px;margin-bottom:8px;">${_yBlok(_yT.bitti,t('paket_bitti_baslik'),'var(--accent)')}${_yBlok(_yT.son,t('son_ders_baslik'),'var(--amber)')}</div>
      ${_ySatir}
    </div>
    <div id="yen-icerik" style="display:${_yAc?'block':'none'};">`;
"""
JS = r"""
<script>
/* Ana Sayfa Paket Yenileme kartı aç/kapa (24-paket-yenileme-ozet): varsayılan kapalı, özet görünür */
window.YEN_ACIK=false;
function toggleYenBolum(ev){
  window.YEN_ACIK=!window.YEN_ACIK;var a=window.YEN_ACIK;
  var o=document.getElementById('yen-ozet'),i=document.getElementById('yen-icerik'),c=document.getElementById('yen-chev'),s=document.getElementById('yen-sekmeler');
  if(o)o.style.display=a?'none':'block';if(i)i.style.display=a?'block':'none';if(s)s.style.display=a?'flex':'none';if(c)c.classList.toggle('open',a);
  try{odemeSatirSigdir();}catch(e){}
}
</script>
"""
def uygula(s):
    s = rep(s, BASLIK_ESKI, BASLIK_YENI)
    s = rep(s, "    html+='</div>';\n  } else {\n    html+='<div class=\"yen-bolum\"><div class=\"sec-header\"", "    html+='</div></div>';\n  } else {\n    html+='<div class=\"yen-bolum\"><div class=\"sec-header\"")
    j = s.rindex('</body>')
    return s[:j] + JS + s[j:]
