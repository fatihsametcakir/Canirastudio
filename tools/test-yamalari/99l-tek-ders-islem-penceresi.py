"""Tek ders kaydında eski paket bilgisi görünmesin (Fatih 14 Aralık; yalnızca gösterim, veri değişmez; teknik adı: stale data):
kayıt işlemleri penceresinde (⋯) tek ders kaydı '4 ders kaldı' + eski bitiş tarihi yerine 'Tek Ders' + 'Son Ödeme: 4 Aralık';
Excel dışa aktarımında tek ders satırında kalan ders/bitiş boş. Kayıttaki eski hak/bitiş alanları silinmez; pakete geri çevrilince
hesap eskisi gibi ödemelerden yapılır."""
A1 = """        <span style="color:${donduruldu?'var(--amber)':'var(--cyan)'}">${hakGoster(h,gh)}</span>
        <span style="font-size:13px;color:var(--text2);"> ders kaldı${manuelHakEtiketi(h,true)}</span>
      </div>
      ${donduruldu?'':`<div style="font-size:12px;color:var(--text3);">${bitisEtiket(gb)}: ${formatDateUzun(gb)}</div>`}"""
B1 = """        ${k.tip==='paket'?`<span style="color:${donduruldu?'var(--amber)':'var(--cyan)'}">${hakGoster(h,gh)}</span>
        <span style="font-size:13px;color:var(--text2);"> ders kaldı${manuelHakEtiketi(h,true)}</span>`:`<span style="color:${donduruldu?'var(--amber)':'var(--cyan)'}">${L3('Tek Ders','Drop-in','Разовое занятие')}</span>`}
      </div>
      ${donduruldu?'':k.tip==='paket'?`<div style="font-size:12px;color:var(--text3);">${bitisEtiket(gb)}: ${formatDateUzun(gb)}</div>`:(()=>{const _so=S.odemeler.filter(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===siId&&o.tarih).map(o=>o.tarih).sort().pop();return _so?`<div style="font-size:12px;color:var(--text3);">${L3('Son Ödeme','Last Payment','Последняя оплата')}: ${formatDateUzun(_so)}</div>`:'';})()}"""
A2 = """            'Kalan Ders (toplam)':h?h.hak:k.hak,
            'Paket Dersi':h?Math.max(0,h.hak-(h.manuel>0?h.manuel:0)):k.hak,
            'Manuel Hak':h&&h.manuel>0?h.manuel:0,
            'Bitiş Tarihi':h?h.bitisTarih:k.bitisTarih"""
B2 = """            'Kalan Ders (toplam)':k.tip!=='paket'?'':(h?h.hak:k.hak),
            'Paket Dersi':k.tip!=='paket'?'':(h?Math.max(0,h.hak-(h.manuel>0?h.manuel:0)):k.hak),
            'Manuel Hak':k.tip!=='paket'?'':(h&&h.manuel>0?h.manuel:0),
            'Bitiş Tarihi':k.tip!=='paket'?'':(h?h.bitisTarih:k.bitisTarih)"""
def uygula(s):
    for a,b in ((A1,B1),(A2,B2)):
        assert s.count(a)==1,a[:60]
        s=s.replace(a,b)
    return s
