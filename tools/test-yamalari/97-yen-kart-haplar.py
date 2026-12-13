"""Paket Yenileme öğrenci kartı (Ana Sayfa; Sınıfa Göre / Süreye Göre): sınıf adı hap içinde, altında 'N ders kaldı' ve
bitiş tarihi ayrı haplarda (Fatih 14 Aralık; yalnızca görünüm; teknik adı: pill/chip). Ders hapı duruma göre kırmızı (bitti) /
amber (son ders), tarih hapı nötr. Sığmazsa puntosu küçülür (.bil-satir)."""
A = """<div class="tek-satir-sigdir" style="font-size:11px;color:var(--text3);">${sinif.ad}</div><div class="tek-satir-sigdir" style="font-size:11px;color:var(--text3);">${hakGoster(hesap,gh)} ${t('ders_kaldi')} · ${bitisCumle(gb,true)}</div>"""
B = """<div class="bil-satir" style="font-size:11px;"><span class="bil-hap">${sinif.ad}</span></div><div class="bil-satir" style="font-size:11px;"><span class="bil-hap ${bitti?'bil-yen-bitti':'bil-yen-son'}">${hakGoster(hesap,gh)} ${t('ders_kaldi')}</span><span class="bil-hap">${bitisCumle(gb,true)}</span></div>"""
CSS = """<style id="yen-kart-hap-css">
:root .bil-hap.bil-yen-bitti{color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);border-color:color-mix(in srgb,var(--accent) 48%,transparent)}
:root .bil-hap.bil-yen-son{color:var(--amber);background:color-mix(in srgb,var(--amber) 14%,transparent);border-color:color-mix(in srgb,var(--amber) 50%,transparent)}
.pay-alert .bil-satir{margin-top:4px;flex-wrap:wrap;row-gap:4px}
</style>
"""
def uygula(s):
    assert s.count(A)==1
    s=s.replace(A,B)
    return s.replace('</head>',CSS+'</head>',1)
