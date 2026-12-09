"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Ana Sayfa "Özel Ders · Eksik Ödemeler" kartı kapatılıp açılabilir.
Kapalıyken (varsayılan) özet: büyük toplam eksik tutar, öğrenci sayısı, alınan/paket toplamı, tek ince tahsilat çizgisi (alınan %), eksiği olan TÜM öğrencilerin adı ve tutarı sade satırlarda (öğrenci bazlı toplam, büyükten küçüğe). Açılınca eski kartlar (Ödeme / WhatsApp düğmeleri) aynen. Yalnızca gösterim, hesap değişmedi."""
def uygula(s):
    a = s.index("      html+=`<div class=\"yen-bolum yen-bekleyen\">")
    bm = "      }).join('')+'</div>';\n"
    b = s.index(bm, a) + len(bm)
    yeni = r'''      const _acik=!!window.OZEL_EKSIK_ACIK;
      const _paketToplam=ozelEksik.reduce((t0,x)=>t0+(Number(x.p.tutar)||0),0);
      const _alinan=Math.max(0,_paketToplam-toplamEksik);
      const _pct=_paketToplam>0?Math.max(0,Math.min(100,Math.round(_alinan/_paketToplam*100))):0;
      const _ogSay=new Set(ozelEksik.map(x=>x.og.id)).size;
      const _ruN=(n,a,b,c)=>(n%10===1&&n%100!==11)?a:((n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?b:c);
      const _para=v=>Math.round(v).toLocaleString(LC())+' ₺';
      const _ogMap={};ozelEksik.forEach(x=>{const k=x.og.id;if(!_ogMap[k])_ogMap[k]={ad:((x.og.ad||'')+' '+(x.og.soyad||'')).trim(),ek:0};_ogMap[k].ek+=ozelPaketEksikTutar(x.p);});
      const _sirali=Object.values(_ogMap).sort((a,b)=>b.ek-a.ek||a.ad.localeCompare(b.ad,'tr'));
      const _tum=_sirali.map(x=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:3px 0;">
          <span style="font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${waHtmlEsc(x.ad)}</span>
          <span style="font-size:13px;color:var(--text2);white-space:nowrap;flex-shrink:0;">${_para(x.ek)}</span></div>`).join('');
      html+=`<div class="yen-bolum yen-bekleyen" id="ozel-eksik-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleOzelEksik()">
        <span class="sec-title">${L3('Özel Ders · Eksik Ödemeler','Private Lessons · Unpaid','Частные · Долги')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${ozelEksik.length})</span></span>
        <span style="display:flex;align-items:center;gap:10px;"><span id="ozel-eksik-hdr-top" style="font-size:12px;font-weight:700;color:var(--accent);display:${_acik?'inline':'none'};">${_para(toplamEksik)}</span><span class="odeme-sinif-chevron${_acik?' open':''}" id="ozel-eksik-chev">›</span></span>
      </div>
      <div id="ozel-eksik-ozet" style="display:${_acik?'none':'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleOzelEksik()">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;">
          <span class="tek-satir-sigdir" style="font-family:'Fraunces',serif;font-size:26px;font-weight:600;line-height:1.2;color:var(--accent);min-width:0;">${_para(toplamEksik)}</span>
          <span class="tek-satir-sigdir" style="flex:none;font-size:12px;color:var(--text3);">${L3('%'+_pct+' tahsil edildi','%'+_pct+' collected','получено %'+_pct)}</span>
        </div>
        <div style="height:3px;border-radius:2px;margin:6px 0 10px;background:color-mix(in srgb,var(--accent) 22%,transparent);overflow:hidden;"><div style="height:100%;width:${_pct}%;background:var(--green);"></div></div>
        ${_tum}
      </div>
      <div id="ozel-eksik-liste" style="display:${_acik?'block':'none'};">`+ozelEksik.map(({p,og})=>{
        const ek=ozelPaketEksikTutar(p),tp=Number(p.tutar)||0,ad=((og.ad||'')+' '+(og.soyad||'')).trim();
        return `<div class="pay-alert soon" style="margin-bottom:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;">
              <div class="glow-dot gd-red"></div>
              <div style="min-width:0;flex:1 1 auto;"><div style="font-size:14px;font-weight:600;">${waHtmlEsc(ad)}</div>
              <div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${fmtSaat(p.toplamSaat)} ${t('saatlik_paket')||''} · ${tp.toLocaleString(LC())} ₺ ${L3('toplam','total','всего')}</div></div>
            </div>
            <span class="badge badge-red" style="flex-shrink:0;white-space:nowrap;">${ek.toLocaleString(LC())} ₺ ${t('odeme_eksik_kisa')}</span>
          </div>
          <div class="yen-btn-satir" style="margin-top:6px;">
            ${waBtnPopup(og.tel,ad)}
            <button class="btn btn-accent btn-sm" onclick="openOzelOdemeModal('${p.id}')">＋ ${L3('Ödeme','Payment','Оплата')}</button>
          </div>
        </div>`;
      }).join('')+'</div></div>';
'''
    s = s[:a] + yeni + s[b:]
    JS = r"""
<script>
/* TEST: Özel Ders · Eksik Ödemeler kartı aç/kapa (varsayılan kapalı, özet görünür) */
window.OZEL_EKSIK_ACIK=false;
function toggleOzelEksik(){
  window.OZEL_EKSIK_ACIK=!window.OZEL_EKSIK_ACIK;var a=window.OZEL_EKSIK_ACIK;
  var o=document.getElementById('ozel-eksik-ozet'),l=document.getElementById('ozel-eksik-liste'),c=document.getElementById('ozel-eksik-chev'),h=document.getElementById('ozel-eksik-hdr-top');
  if(o)o.style.display=a?'none':'block';if(l)l.style.display=a?'block':'none';if(h)h.style.display=a?'inline':'none';if(c)c.classList.toggle('open',a);
  try{odemeSatirSigdir();}catch(e){}
}
</script>
"""
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
