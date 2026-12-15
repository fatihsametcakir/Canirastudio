"""Gün/sekme seçicisini parmakla sürüklerken SAYFA da kayıyordu (Fatih 15 Aralık). Sebep: sekmeler arası parmağı izleyen geçiş (`sw-surukle-js`) yatay hareketi
başlatırken dışarıda bıraktığı alanlar listesinde Sınıflar gün butonları (`.sg-r2`), Yoklama üst sekmesi (`#yk-ust-tab`) ve Takvim Haftalık/Aylık satırı
(`.takvim-mod-row`) yoktu ([class*="seg"] yalnız adında 'seg' geçenleri yakalıyordu). Üçü de listeye eklendi: bu alanlarda sürükleme yalnızca seçimi taşır, sayfa kaymaz.
Yalnızca gezinme/görünüm; veri/hesap değişmez."""
ESKI = 'canvas,.hafta-gunler,.gelir-chart-wrap,.yatay-kaydirma-alani,.grp-seg,.sg-seg,[class*="seg"]'
YENI = 'canvas,.hafta-gunler,.sg-r2,#yk-ust-tab,.takvim-mod-row,.gelir-chart-wrap,.yatay-kaydirma-alani,.grp-seg,.sg-seg,[class*="seg"]'
def uygula(s):
    assert s.count(ESKI) == 1, '99v: dışlama listesi bulunamadı/çoklu: %d' % s.count(ESKI)
    return s.replace(ESKI, YENI, 1)
