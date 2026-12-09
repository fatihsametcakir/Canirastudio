"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Yeni sınıf formunda eksik alan uyarısı genel "Zorunlu alanları doldurun" olur
(önceden yalnızca "Açılış tarihi ve dönem başlangıcı zorunlu" yazıyordu, gün/saat de boşken yanıltıyordu). Mesaj zaten TR/EN/RU çevrili."""
def uygula(s):
    a = "     if(eksik.some(i=>i==='si-acilis'||i==='si-donem-baslangic'))_msj='Açılış tarihi ve dönem başlangıcı zorunlu';\n"
    assert s.count(a) == 1
    return s.replace(a, "")
