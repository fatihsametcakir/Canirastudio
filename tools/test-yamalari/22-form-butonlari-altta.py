# TEST: Formlarda (Öğrenci Ekle, Ödeme Ekle, Yeni Sınıf, özel ders formları) Kaydet/İptal ekranda sabit kalmaz;
# formun en altında durur. Kullanıcı aşağı kaydırıp tüm alanları (ve eksik/kırmızı olanları) görür.
# Geri almak için bu dosyayı sil ve `python3 tools/test-uret.py` çalıştır.
CSS = r'''
/* ===== TEST: form butonları formun sonunda (sabit değil) ===== */
:root:root :is(#m-odeme,#m-ogrenci,#m-sinif,#m-ozel-ekle,#m-ozel-paket,#m-ozel-odeme,#m-ders-planla)>.sheet .form-actions{position:static!important;margin:18px 0 0!important;padding:0!important;background:none!important;border:0!important}
'''
def uygula(s):
    a = '</style>\n<script>'
    assert s.count(a) == 1, 'CSS çapası bulunamadı'
    return s.replace(a, CSS + a)
