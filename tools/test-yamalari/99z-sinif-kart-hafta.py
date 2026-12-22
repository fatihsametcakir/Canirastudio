"""Sınıflar: kartta sınıf adının yanında kaç haftadır ders verildiği, '(32 Hafta)' (Fatih 22 Aralık 16:56), kartın sağına yaslı (19:36). Yalnızca gösterim;
sayı sınıf detayındaki hapla aynı kaynaktan (`sinifAcilisBilgisi`). Açılış tarihi olmayan ya da henüz açılmamış sınıfta yazılmaz."""
def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)
def uygula(s):
    s = _de(s, "function seviyeHap(si){", """function sinifHaftaMetni(si){try{const b=sinifAcilisBilgisi(si);if(!b||b.durum==='yok'||b.durum==='gelecek'||!(parseInt(b.hafta,10)>0))return '';
  const n=parseInt(b.hafta,10);return '('+L3(n+' Hafta',n+(n===1?' Week':' Weeks'),n+' нед.')+')';}catch(e){return '';}}
function seviyeHap(si){""")
    a = """<div style="font-family:Fraunces,serif;font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${si.ad}${pasif?' <span style="font-size:11px;font-family:DM Sans,sans-serif;color:var(--text3);font-weight:400;">('+t('kapali_kisa')+')</span>':''}</div>"""
    return _de(s, a, '<div style="display:flex;align-items:baseline;gap:6px;min-width:0;margin-right:-44px;">' + a.replace('style="', 'style="min-width:0;', 1)
      + """${(h=>h?'<span class="sinif-hafta" style="flex:none;margin-left:auto;font-size:12px;color:var(--text2);white-space:nowrap;">'+h+'</span>':'')(sinifHaftaMetni(si))}</div>""")
