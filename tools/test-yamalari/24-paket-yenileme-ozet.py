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
    const _yToplam=_yT.bitti+_yT.son;
    const _yPb=_yToplam>0?Math.round(_yT.bitti/_yToplam*100):0;
    const _yMap={};
    yaklasanlar.forEach(it=>{const m=(_yMap[it.sinif.id]=_yMap[it.sinif.id]||{si:it.sinif,b:0,s:0});if(yenHak(it)<=0)m.b++;else m.s++;});
    const _ySatir=Object.values(_yMap).sort((a,b)=>yenGunIdx(a.si)-yenGunIdx(b.si)||String(a.si.saat||'').localeCompare(String(b.si.saat||''))||a.si.ad.localeCompare(b.si.ad,'tr'))
      .map(m=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:3px 0;">
        <span class="tek-satir-sigdir" style="font-size:13px;min-width:0;flex:1;white-space:nowrap;">${waHtmlEsc(m.si.ad)}</span>
        <span style="display:flex;gap:8px;flex-shrink:0;font-size:13px;font-weight:600;">${m.b?`<span style="color:var(--accent);min-width:14px;text-align:right;">${m.b}</span>`:''}${m.s?`<span style="color:var(--amber);min-width:14px;text-align:right;">${m.s}</span>`:''}</span></div>`).join('');
    html+=`<div class="yen-bolum" id="yen-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleYenBolum(event)">
      <span class="sec-title">${t('lbl_paket_yenileme')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${yaklasanlar.length})</span></span>
      <span class="odeme-sinif-chevron${_yAc?' open':''}" id="yen-chev">›</span>
      <div class="grp-seg" id="yen-sekmeler" style="display:${_yAc?'flex':'none'};cursor:default;" onclick="event.stopPropagation()">
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sinif'?' active':''}" onclick="setYenGruplama('sinif')">${t('siniftagore')}</button>
        <button class="grp-seg-btn${YEN_GRUPLAMA==='sure'?' active':''}" onclick="setYenGruplama('sure')">${t('sureyegore')}</button>
      </div>
    </div>
    <div id="yen-ozet" style="display:${_yAc?'none':'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleYenBolum(event)">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
        <span style="font-family:'Fraunces',serif;font-size:26px;font-weight:600;line-height:1.2;color:var(--text);">${_yToplam}</span>
        <span style="display:flex;gap:6px;flex-shrink:0;">
          ${_yT.bitti?`<span class="badge badge-red tek-satir-sigdir" style="font-size:10px;white-space:nowrap;">${_yT.bitti} ${t('paket_bitti_kucuk')}</span>`:''}
          ${_yT.son?`<span class="badge badge-amber tek-satir-sigdir" style="font-size:10px;white-space:nowrap;">${_yT.son} ${t('son_ders_kucuk')}</span>`:''}
        </span>
      </div>
      <div style="height:3px;border-radius:2px;margin:6px 0 10px;background:var(--amber);overflow:hidden;"><div style="height:100%;width:${_yPb}%;background:var(--accent);"></div></div>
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
