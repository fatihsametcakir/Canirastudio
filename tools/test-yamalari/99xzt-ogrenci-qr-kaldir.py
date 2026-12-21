"""Öğrenci Detayı: öğrenciye özel QR kaldırıldı, sekme yalnızca 'Şifre' (Fatih 21 Aralık 14:48:
'Sınıflarda QR var zaten, öğrenci normal kamerasını açıp okutsa yeterli').
Yalnızca görünüm; veri/hesap DEĞİŞMEZ. Sınıf QR'ı (?yoklama=) ve eski ?ogQR= bağlantıları çalışmaya devam eder.
Teknik adı: feature removal / redundant UI element."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:80])
    return s.replace(eski, yeni)

def uygula(s):
    # 1) sekme etiketi
    s = _de(s, "${t('qr_sifre').replace(/\\s*&\\s*/,'/')}</div>",
               "${L3('Şifre','Password','Пароль')}</div>")
    # 2) QR bloğu + ayırıcı çizgi
    a = s.index("    const qrUrl=location.href.split('?')[0]+'?ogQR='+og.id;\n    html+=`<div style=\"text-align:center;padding:16px 0 10px;\">")
    b = s.index("    <div style=\"margin-bottom:6px;\">\n      <div style=\"font-size:13px;font-weight:600;margin-bottom:4px;\">${t('portal_sifresi')}")
    s = s[:a] + "    html+=`" + s[b:]
    # 3) canvas üretimi
    a = s.index("  // QR sekmesi açıksa canvas oluştur")
    b = s.index("async function tatilSil(id)")
    # bloğun sonundaki '}\n\n\n' fonksiyon kapanışını koru
    s = s[:a].rstrip(" \n") + "\n}\n\n\n" + s[b:]
    return s
