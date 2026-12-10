"""Raporlar -> Pasif Öğrenciler: sınıf grupları 'Açık sınıflar' (üstte) ve 'Kapalı sınıflar' (altta, ayrı başlıkla) olarak ayrılır.
Pasif öğrenci geçmişte kayıtlı olduğu BÜTÜN sınıflarda (kapalı olanlar dahil) göründüğü için liste çok uzuyordu.
Yalnızca gösterim sırası/başlık; seçim, WhatsApp kuyruğu, grup seçimi aynen."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 45: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

def uygula(s):
    s = rep(s, """const sirali=Object.keys(gruplar).sort((a,b)=>a.localeCompare(b,'tr')).map(ad=>({ad,ogrenciler:gruplar[ad].sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'))}));""",
"""const kapaliMi=ad=>{const ss=S.siniflar.filter(x=>x.ad===ad);return ss.length>0&&ss.every(x=>x.durum==='pasif');};
  const sirali=Object.keys(gruplar).map(ad=>({ad,kapali:kapaliMi(ad),ogrenciler:gruplar[ad].sort((a,b)=>(a.ad+(a.soyad||'')).localeCompare(b.ad+(b.soyad||''),'tr'))}))
    .sort((a,b)=>(a.kapali-b.kapali)||a.ad.localeCompare(b.ad,'tr'));""")
    s = rep(s, """:'var(--border2)';
    return `<div class="odeme-sinif-grup">
      <div class="odeme-sinif-baslik" onclick="toggleDevamsizGrup('${key}')\"""",
""":'var(--border2)';
    const ikili=gruplar.some(x=>x.kapali)&&gruplar.some(x=>!x.kapali);
    const baslikHtml=ikili&&(idx===0||gruplar[idx-1].kapali!==g.kapali)
      ?`<div class="pasif-bolum-baslik">${g.kapali?L3('Kapalı sınıflar','Closed classes','Закрытые группы'):L3('Açık sınıflar','Active classes','Активные группы')} · ${gruplar.filter(x=>x.kapali===g.kapali).length}</div>`:'';
    return baslikHtml+`<div class="odeme-sinif-grup">
      <div class="odeme-sinif-baslik" onclick="toggleDevamsizGrup('${key}')\"""")
    css = """<style id="pasif-bolum-css">
.pasif-bolum-baslik{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);margin:10px 2px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#pasif-rapor-content>.pasif-bolum-baslik:first-of-type{margin-top:4px}
</style>
"""
    i = s.index('</head>')
    return s[:i] + css + s[i:]
