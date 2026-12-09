"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Öğrenci Detayı üst kartında telefonun altına "Kayıt tarihi: 3 Aralık 2026"
(Firestore oluşturma zamanı `_ct`; yoksa satır çıkmaz). TR/EN/RU `L3`, ay adı tam. Yalnızca gösterim."""
def uygula(s):
    a = "          <div style=\"font-size:12px;color:var(--text3);\">${og.tel||t('telefon_yok')}</div>\n"
    assert s.count(a) == 1, s.count(a)
    b = a + "          ${og._ct?`<div class=\"tek-satir-sigdir\" style=\"font-size:12px;color:var(--text3);\">${L3('Kayıt tarihi','Registered','Дата регистрации')}: ${new Date(og._ct).toLocaleDateString(LC(),{day:'numeric',month:'long',year:'numeric'})}</div>`:''}\n"
    s = s.replace(a, b)
    assert s.count('/*TX_END*/') == 1
    return s.replace('/*TX_END*/', "[`Kayıt tarihi`,`Registered`,`Дата регистрации`],\n/*TX_END*/")
