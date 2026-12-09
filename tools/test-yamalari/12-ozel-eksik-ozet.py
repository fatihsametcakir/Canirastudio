"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Ana Sayfa "Özel Ders · Eksik Ödemeler" kartı kapatılıp açılabilir.
Kapalıyken (varsayılan) özet: büyük toplam eksik tutar, öğrenci sayısı, alınan/paket toplamı, tahsilat halkası (tek grafik: alınan %),
en çok eksiği olan 3 öğrenci ve "+N kişi daha". Açılınca eski kartlar (Ödeme / WhatsApp düğmeleri) aynen. Yalnızca gösterim, hesap değişmedi."""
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
      const _sirali=ozelEksik.map(x=>({ad:((x.og.ad||'')+' '+(x.og.soyad||'')).trim(),ek:ozelPaketEksikTutar(x.p)})).sort((a,b)=>b.ek-a.ek);
      const _R=27,_C=2*Math.PI*_R,_dash=(_pct/100*_C).toFixed(1);
      const _halka=`<svg viewBox="0 0 68 68" width="68" height="68" aria-hidden="true" style="display:block;">
        <circle cx="34" cy="34" r="${_R}" fill="none" stroke="color-mix(in srgb,var(--accent) 30%,transparent)" stroke-width="7"/>
        <circle cx="34" cy="34" r="${_R}" fill="none" stroke="var(--green)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${_dash} ${_C.toFixed(1)}" transform="rotate(-90 34 34)"/>
        <text x="34" y="38.5" text-anchor="middle" font-size="15" font-weight="600" fill="var(--text)" style="font-family:'Fraunces',serif;">%${_pct}</text></svg>`;
      const _ust3=_sirali.slice(0,3).map(x=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0;">
          <span style="display:flex;align-items:center;gap:8px;min-width:0;"><span class="glow-dot gd-red" style="flex-shrink:0;width:7px;height:7px;"></span><span style="font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${waHtmlEsc(x.ad)}</span></span>
          <span style="font-size:13px;font-weight:700;color:var(--accent);white-space:nowrap;flex-shrink:0;">${_para(x.ek)}</span></div>`).join('');
      const _fazla=_sirali.length-3;
      html+=`<div class="yen-bolum yen-bekleyen" id="ozel-eksik-bolum"><div class="sec-header" style="margin-top:0;cursor:pointer;" onclick="toggleOzelEksik()">
        <span class="sec-title">${L3('Özel Ders · Eksik Ödemeler','Private Lessons · Unpaid','Частные · Долги')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${ozelEksik.length})</span></span>
        <span style="display:flex;align-items:center;gap:10px;"><span id="ozel-eksik-hdr-top" style="font-size:12px;font-weight:700;color:var(--accent);display:${_acik?'inline':'none'};">${_para(toplamEksik)}</span><span class="odeme-sinif-chevron${_acik?' open':''}" id="ozel-eksik-chev">›</span></span>
      </div>
      <div id="ozel-eksik-ozet" style="display:${_acik?'none':'block'};padding:0 2px 8px;cursor:pointer;" onclick="toggleOzelEksik()">
        <div style="display:flex;align-items:center;gap:14px;">
          <div style="flex:1 1 0;min-width:0;">
            <div class="tek-satir-sigdir" style="font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--text3);">${L3('Toplam eksik','Total unpaid','Всего долг')}</div>
            <div class="tek-satir-sigdir" style="font-family:'Fraunces',serif;font-size:28px;font-weight:600;line-height:1.15;color:var(--accent);">${_para(toplamEksik)}</div>
            <div class="tek-satir-sigdir" style="font-size:12px;color:var(--text2);margin-top:2px;">${L3(_ogSay+' öğrenci · '+ozelEksik.length+' paket',_ogSay+(_ogSay===1?' student':' students')+' · '+ozelEksik.length+(ozelEksik.length===1?' package':' packages'),_ogSay+' '+_ruN(_ogSay,'ученик','ученика','учеников')+' · '+ozelEksik.length+' '+_ruN(ozelEksik.length,'пакет','пакета','пакетов'))}</div>
            <div class="tek-satir-sigdir" style="font-size:12px;color:var(--text3);">${L3('Alınan '+_para(_alinan)+' / '+_para(_paketToplam),'Collected '+_para(_alinan)+' / '+_para(_paketToplam),'Получено '+_para(_alinan)+' / '+_para(_paketToplam))}</div>
          </div>
          <div style="flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;">${_halka}<span style="font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--text3);white-space:nowrap;">${L3('tahsilat','collected','получено')}</span></div>
        </div>
        <div style="height:1px;background:color-mix(in srgb,var(--text) 16%,transparent);margin:10px 0 6px;"></div>
        ${_ust3}
        ${_fazla>0?`<div style="font-size:11.5px;color:var(--text3);padding:2px 0 0 15px;">${L3('+'+_fazla+' kişi daha','+'+_fazla+' more','ещё '+_fazla)}</div>`:''}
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
