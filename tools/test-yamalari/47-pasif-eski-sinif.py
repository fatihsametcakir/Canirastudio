"""Pasif Öğrenciler: 'Açık sınıflar' yalnızca ŞU AN var olan ve kapalı olmayan sınıflardır. Öğrencinin geçmişteki 'çıkış' kayıtlarından
gelen eski/yeniden adlandırılmış/silinmiş sınıf adları (örn. 'Fatih perşembe 20.00', 'Can Ira Perşembe 21:00') artık açık sayılmaz;
'Kapalı ve eski sınıflar' bölümüne düşer. 'Sınıfsız' en sonda ayrı bölüm. Yalnızca gösterim."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 47: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

def uygula(s):
    s = rep(s, "const kapaliMi=ad=>{const ss=S.siniflar.filter(x=>x.ad===ad);return ss.length>0&&ss.every(x=>x.durum==='pasif');};",
      "const turDe=ad=>ad===t('sinifsiz')?2:(S.siniflar.some(x=>x.ad===ad&&x.durum!=='pasif')?0:1);")
    s = rep(s, "const sirali=Object.keys(gruplar).map(ad=>({ad,kapali:kapaliMi(ad),ogrenciler:",
      "const sirali=Object.keys(gruplar).map(ad=>({ad,tur:turDe(ad),kapali:turDe(ad)===1,ogrenciler:")
    s = rep(s, ".sort((a,b)=>(a.kapali-b.kapali)||a.ad.localeCompare(b.ad,'tr'));", ".sort((a,b)=>(a.tur-b.tur)||a.ad.localeCompare(b.ad,'tr'));")
    s = rep(s, """    const ikili=gruplar.some(x=>x.kapali)&&gruplar.some(x=>!x.kapali);
    const baslikHtml=ikili&&g.tur<2&&(idx===0||gruplar[idx-1].kapali!==g.kapali)
      ?`<div class="pasif-bolum-baslik">${g.kapali?L3('Kapalı sınıflar','Closed classes','Закрытые группы'):L3('Açık sınıflar','Active classes','Активные группы')} · ${gruplar.filter(x=>x.kapali===g.kapali).length}</div>`:'';""",
"""    const ikili=new Set(gruplar.map(x=>x.tur)).size>1;
    const turAd=[L3('Açık sınıflar','Active classes','Активные группы'),L3('Kapalı ve eski sınıflar','Closed and former classes','Закрытые и прежние группы'),L3('Sınıfsız','No class','Без группы')];
    const baslikHtml=ikili&&g.tur<2&&(idx===0||gruplar[idx-1].tur!==g.tur)
      ?`<div class="pasif-bolum-baslik">${turAd[g.tur]} · ${gruplar.filter(x=>x.tur===g.tur).length}</div>`:'';""")
    return s
