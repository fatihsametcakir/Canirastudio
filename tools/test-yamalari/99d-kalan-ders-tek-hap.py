"""Kalan ders + manuel dökümü TEK hapta (Fatih 14 Aralık; yalnızca görünüm; teknik adı: information consolidation / single chip):
'Kalan ders: 1 (0 paket + 1 manuel)' — 'toplam N' yazılmaz, ayrı manuel hapı kalkar.
Paket Yenileme (Ana Sayfa) ve Ödemeler kartında: 'Kalan ders: N (…)' hapı + bitiş tarihi hapı (sığmazsa tarih alt satıra geçer).
Sınıf detayında kalan ders sağdaki hapta yazdığı için manuel hapı yalnızca '4 paket + 1 manuel' (toplam yok)."""
JS = """<script id="kalan-ders-tek-hap">
function manuelKisa(h,parantez){
  const m=h&&h.manuel;if(!(m>0)||h.hak==null)return'';
  const w=({en:['package','manual'],ru:['пакет','вручную']})[LANG]||['paket','manuel'];
  const s=Math.max(0,h.hak-m)+' '+w[0]+' + '+m+' '+w[1];
  return parantez?'('+s+')':s;
}
function kalanDersMetni(h,gh){
  const mk=manuelKisa(h,true);
  return L3('Kalan ders','Lessons left','Осталось уроков')+': '+hakGoster(h,gh)+(mk?' '+mk:'');
}
</script>
"""
# Paket Yenileme (yama 98 çıktısı)
A1 = """const _d='<span class="bil-hap '+(bitti?'bil-yen-bitti':'bil-yen-son')+'">'+hakGoster(hesap,gh)+' '+t('ders_kaldi')+'</span>';"""
B1 = """const _d='<span class="bil-hap '+(bitti?'bil-yen-bitti':'bil-yen-son')+'">'+kalanDersMetni(hesap,gh)+'</span>';"""
A2 = """(_m?'<div class="bil-satir" style="font-size:11px;">'+_d+'<span class="bil-hap">'+_m+'</span></div><div class="bil-satir" style="font-size:11px;">'+_t+'</div>':'<div class="bil-satir" style="font-size:11px;">'+_d+_t+'</div>')"""
B2 = """'<div class="bil-satir bil-sar" style="font-size:11px;">'+_d+_t+'</div>'"""
# Ödemeler
A3 = """<span class="bil-hap">'+hakGoster(h,gh)+' '+t('ders_kaldi')+(!donduruldu&&k.tip==='paket'&&h?.bitisTarih?' · '+bitisCumle(h.bitisTarih):'')+'</span>'}</div>${manuelHakEtiketi(h)?'<div class="bil-satir" style="font-size:10.5px;"><span class="bil-hap">'+manuelHakEtiketi(h).trim().replace(/^\\(|\\)$/g,'')+'</span></div>':''}"""
B3 = """<span class="bil-hap">'+kalanDersMetni(h,gh)+'</span>'+(!donduruldu&&k.tip==='paket'&&h?.bitisTarih?'<span class="bil-hap">'+bitisCumle(h.bitisTarih)+'</span>':'')}</div>"""
A3b = """<div class="bil-satir oc-alt" style="font-size:11px;">"""
B3b = """<div class="bil-satir bil-sar oc-alt" style="font-size:11px;">"""
# Sınıf detayı
A4 = """const dokum=(!donduruldu&&!hicOdemeYok)?manuelHakDokum(h):'';"""
B4 = """const dokum=(!donduruldu&&!hicOdemeYok)?manuelKisa(h):'';"""
CSS = """<style id="kalan-ders-tek-hap-css">
.bil-satir.bil-sar,.pay-alert .yen-kart-bilgi .bil-satir.bil-sar{flex-wrap:wrap!important;row-gap:4px}
.bil-satir.bil-sar>.bil-hap{flex:0 0 auto!important;max-width:100%}
</style>
"""
def uygula(s):
    for a,b in ((A1,B1),(A2,B2),(A3,B3),(A3b,B3b),(A4,B4)):
        assert s.count(a)==1,(s.count(a),a[:70])
        s=s.replace(a,b)
    s=s.replace('</head>',CSS+'</head>',1)
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
