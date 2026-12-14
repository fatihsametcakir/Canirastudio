"""Tek ders kaydında eski 'kalan ders' sayısı görünmesin (Fatih'in şikayeti 14 Aralık; yalnızca gösterim, hesap değişmez):
kayıt tek derse çevrilince `hesaplaKayit` tek derste paketin eski `k.hak` değerini döndürüyor (ör. 4); Ödemeler'de
'Kalan ders: 4' + 'Ödendi', Sınıf detayında '4 ders' görünüyordu (canlıda da 'tek · 4 ders kaldı'). Artık tek ders kaydında
kalan ders hapı çıkmaz; Ödendi yalnızca bu ay ödeme varsa; sınıf detayında sağdaki hap 'Tek ders' (nötr/cyan)."""
A1 = "const odendi=bAy||(gh>0);"
B1 = "const odendi=bAy||(k.tip==='paket'&&gh>0);"
A2 = "'</span><span class=\"bil-hap\">'+kalanDersMetni(h,gh)+'</span>'+"
B2 = "'</span>'+(k.tip==='paket'||donduruldu?'<span class=\"bil-hap\">'+kalanDersMetni(h,gh)+'</span>':'')+"
A3 = "    const odendi=buAyOdendi||(gh>0)||sinifKapali;\n"
B3 = "    const odendi=buAyOdendi||(k.tip==='paket'&&gh>0)||sinifKapali;\n"
A4 = "    const badgeText=donduruldu?hakGoster(h,gh)+' '+t('ders'):hicOdemeYok?t('odeme_bekleniyor'):hakGoster(h,gh)+' '+t('ders');\n"
B4 = """    const badgeText=donduruldu?hakGoster(h,gh)+' '+t('ders'):hicOdemeYok?t('odeme_bekleniyor'):k.tip!=='paket'?L3('Tek ders','Drop-in','Разовое'):hakGoster(h,gh)+' '+t('ders');
    const _tekD=k.tip!=='paket'&&!donduruldu&&!hicOdemeYok&&!sinifKapali;
"""
A5 = "const dc=sinifKapali?'gd-cyan':donduruldu"
B5 = "const dc=(k.tip!=='paket'&&!donduruldu&&!sinifKapali&&S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===siId))?'gd-cyan':sinifKapali?'gd-cyan':donduruldu"
A6 = "const bc=sinifKapali?'badge-gray':donduruldu"
B6 = "const bc=(k.tip!=='paket'&&!donduruldu&&!sinifKapali&&S.odemeler.some(o=>o.ogrenciId===og.id&&o.sinifId===siId))?'badge-cyan':sinifKapali?'badge-gray':donduruldu"
def uygula(s):
    for a,b in ((A1,B1),(A2,B2),(A3,B3),(A4,B4),(A5,B5),(A6,B6)):
        assert s.count(a)==1,(s.count(a),a[:60])
        s=s.replace(a,b)
    return s
