"""Paket Yenileme öğrenci kartı düzeni (Fatih 14 Aralık; yalnızca görünüm; teknik adı: card header layout / pill/chip):
durum rozeti (Paketi bitti / Son ders kaldı) sağ üstte isimle aynı satırda; hap satırları kartın tam genişliğini kullanır.
Manuel hakkı varsa: 'N ders kaldı' + '0 paket + 1 manuel = toplam 1' haplı yan yana, bitiş tarihi altta.
Manuel hakkı yoksa: 'N ders kaldı' + bitiş tarihi yan yana (kart kısalır)."""
A = """          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
            <div class="glow-dot ${dc}" style="flex-shrink:0;"></div>
            <div style="min-width:0;"><div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${og.ad} ${og.soyad||''}</div>
            <div class="bil-satir" style="font-size:11px;"><span class="bil-hap">${sinif.ad}</span></div><div class="bil-satir" style="font-size:11px;"><span class="bil-hap ${bitti?'bil-yen-bitti':'bil-yen-son'}">${hakGoster(hesap,gh)} ${t('ders_kaldi')}</span><span class="bil-hap">${bitisCumle(gb,true)}</span></div>${manuelHakEtiketi(hesap)?'<div style="font-size:10.5px;color:var(--text3);">'+manuelHakEtiketi(hesap).trim().replace(/^\\(|\\)$/g,'')+'</div>':''}</div>
          </div>
          <span class="badge ${bc}" style="flex-shrink:0;white-space:nowrap;font-size:10px;">${dt}</span>
        </div>"""
B = """          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
            <div class="glow-dot ${dc}" style="flex-shrink:0;"></div>
            <div style="min-width:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${og.ad} ${og.soyad||''}</div>
          </div>
          <span class="badge ${bc}" style="flex-shrink:0;white-space:nowrap;font-size:10px;">${dt}</span>
        </div>
        <div class="yen-kart-bilgi">${(()=>{const _m=manuelHakEtiketi(hesap)?manuelHakEtiketi(hesap).trim().replace(/^\\(|\\)$/g,''):'';const _d='<span class="bil-hap '+(bitti?'bil-yen-bitti':'bil-yen-son')+'">'+hakGoster(hesap,gh)+' '+t('ders_kaldi')+'</span>';const _t='<span class="bil-hap">'+bitisCumle(gb,true)+'</span>';return '<div class="bil-satir" style="font-size:11px;"><span class="bil-hap">'+sinif.ad+'</span></div>'+(_m?'<div class="bil-satir" style="font-size:11px;">'+_d+'<span class="bil-hap bil-yen-manuel">'+_m+'</span></div><div class="bil-satir" style="font-size:11px;">'+_t+'</div>':'<div class="bil-satir" style="font-size:11px;">'+_d+_t+'</div>');})()}</div>"""
CSS = """<style id="yen-kart-duzen-css">
.pay-alert .yen-kart-bilgi{padding-left:14px;margin:-2px 0 6px}
.pay-alert .yen-kart-bilgi .bil-satir{flex-wrap:nowrap!important}
:root .bil-hap.bil-yen-manuel{color:var(--green);background:color-mix(in srgb,var(--green) 12%,transparent);border-color:color-mix(in srgb,var(--green) 45%,transparent)}
</style>
"""
def uygula(s):
    assert s.count(A)==1, s.count(A)
    s=s.replace(A,B)
    return s.replace('</head>',CSS+'</head>',1)
