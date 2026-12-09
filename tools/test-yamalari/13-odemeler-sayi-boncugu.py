"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Ödemeler sekmesi, sınıf başlığı altındaki yeşil "N öğrenci"
boncuğu kaldırıldı; yalnızca durum boncukları (N paketi bitti / N son ders kaldı, kapalı, hepsi ödedi) kalır. Yalnızca gösterim."""
def uygula(s):
    a = '<div class="odeme-sinif-adi">${si.ad}</div><div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;"><span class="badge badge-green" style="font-size:10px;">${kayitlar.length} ${t(\'lbl_ogrenci_kucuk\')}</span>'
    b = '<div class="odeme-sinif-adi">${si.ad}</div><div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">'
    assert s.count(a) == 1, s.count(a)
    return s.replace(a, b)
