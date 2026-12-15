"""Sınıflar sekmesi gün butonları/gün seçicisi yalnızca Pazartesi–Cuma'yı biliyordu (`SINIF_GUNLER`); Cumartesi/Pazar sınıfı eklenince butonu çıkmıyordu
(sınıf yalnızca 'Tümü'nde görünüyordu). Fatih 15 Aralık. Artık `SINIF_GUNLER` 7 gün (sıralama için); butonlar/seçici hafta içi 5 gün + yalnızca AKTİF sınıfı olan
Cumartesi/Pazar günleri (`sinifGorunenGunler`; hafta sonu sınıfı yoksa görünüm aynen, 8 düğmeye kadar 390px'e sığar). Yalnızca görünüm/süzme; hesap/veri değişmez."""
G_ESKI = "const SINIF_GUNLER=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma'];"
G_YENI = (G_ESKI.replace("'Cuma'];", "'Cuma','Cumartesi','Pazar'];") +
          "\nfunction sinifGorunenGunler(){const hs=['Cumartesi','Pazar'].filter(g=>S.siniflar.some(x=>x.gun===g&&(x.durum||'aktif')!=='pasif'));return SINIF_GUNLER.slice(0,5).concat(hs);}")
O_ESKI = "SINIF_GUNLER.map(g=>`<option value=\"${g}\""
O_YENI = "sinifGorunenGunler().map(g=>`<option value=\"${g}\""
K_ESKI = "const KIS={Pazartesi:'Pzt',Salı:'Sal',Çarşamba:'Çar',Perşembe:'Per',Cuma:'Cum'};"
K_YENI = "const KIS={Pazartesi:'Pzt',Salı:'Sal',Çarşamba:'Çar',Perşembe:'Per',Cuma:'Cum',Cumartesi:'Cmt',Pazar:'Paz'};"
C_ESKI = "SINIF_GUNLER.map(g=>chip(g,KIS[g],say(g))).join('')"
C_YENI = "sinifGorunenGunler().map(g=>chip(g,KIS[g],say(g))).join('')"
def uygula(s):
    for k, v in (('G', G_ESKI), ('O', O_ESKI), ('K', K_ESKI), ('C', C_ESKI)):
        assert s.count(v) == 1, '99u: %s bulunamadı/çoklu: %d' % (k, s.count(v))
    for a, b in ((G_ESKI, G_YENI), (O_ESKI, O_YENI), (K_ESKI, K_YENI), (C_ESKI, C_YENI)):
        s = s.replace(a, b, 1)
    return s
