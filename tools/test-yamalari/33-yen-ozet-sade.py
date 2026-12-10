"""YALNIZCA TEST (Fatih beğenirse index.html'e taşınır, beğenmezse geri alınır): Ana Sayfa → Paket Yenileme kapalı özeti sadeleşir.
- Başlıktaki "(N)" sayısı kalkar; "Paketi Bitti" / "Son Ders Kaldı" sayaç blokları kalkar.
- Sınıf adı hapı küçülür (punto 13→12, yükseklik 30→26); sayı hapları metinli: kırmızı "3 paket bitti", sarı "1 son ders" (boş "–"); TR/EN/RU L3.
- Listenin en altında yalnız toplam sayılar (aynı sütunlarda, aynı hap biçimi).
Yalnızca gösterim; hesap/veri değişmez."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)

CSS = """
<style id="test-yen-ozet-sade">
:root:root:root:root #yen-ozet>div:nth-child(n+2) span{height:26px!important;}
:root:root:root:root #yen-ozet>div:nth-child(n+2){margin-top:3px!important;}
:root:root:root:root #yen-ozet>div.yen-top{margin-top:4px!important;}
</style>
"""
def uygula(s):
    # başlık sayısı
    s = rep(s, """${t('lbl_paket_yenileme')} <span style="color:var(--accent);font-family:'Fraunces',serif;">(${yaklasanlar.length})</span>""", "${t('lbl_paket_yenileme')}")
    # sayaç blokları -> gizli dolgu (ilk çocuk kuralları buna uygulanır)
    s = rep(s, """<div style="display:flex;gap:8px;margin-bottom:8px;">${_yBlok(_yT.bitti,t('paket_bitti_baslik'),'var(--accent)')}${_yBlok(_yT.son,t('son_ders_baslik'),'var(--amber)')}</div>
      ${_ySatir}""", """<div hidden style="display:none!important;"></div>
      ${_ySatir}${_yTop}""")
    # metinli hap + toplam satırı
    s = rep(s, "const _ySatir=Object.values(_yMap)", """const _yHap2=(n,renk,et,w)=>`<span class="tek-satir-sigdir" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:${w}px;height:26px;padding:0 6px;border-radius:99px;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;font-family:'Fraunces',serif;${n?`color:${renk};background:color-mix(in srgb,${renk} 14%,transparent);border:1px solid color-mix(in srgb,${renk} 50%,transparent);`:'color:var(--text3);background:color-mix(in srgb,var(--text3) 8%,transparent);border:1px solid color-mix(in srgb,var(--text3) 32%,transparent);'}">${n?n+' '+et:'–'}</span>`;
    const _yEtB=L3('paket bitti','finished','закончили пакет'),_yEtS=L3('son ders','last lesson','последний урок');
    const _yTop=`<div class="yen-top" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;"><span style="flex:1;"></span><span style="display:flex;gap:6px;flex-shrink:0;">${_yHap2(_yT.bitti,'var(--accent)',_yEtB,84)}${_yHap2(_yT.son,'var(--amber)',_yEtS,74)}</span></div>`;
    const _ySatir=Object.values(_yMap)""")
    s = rep(s, "${_yHap(m.b,'var(--accent)')}${_yHap(m.s,'var(--amber)')}", "${_yHap2(m.b,'var(--accent)',_yEtB,84)}${_yHap2(m.s,'var(--amber)',_yEtS,74)}")
    # sınıf adı hapı
    s = rep(s, "flex:1;height:30px;padding:0 14px;border-radius:99px;font-size:13px;white-space:nowrap;", "flex:1;height:26px;padding:0 12px;border-radius:99px;font-size:12px;white-space:nowrap;")
    j = s.rindex('</body>')
    return s[:j] + CSS + s[j:]
