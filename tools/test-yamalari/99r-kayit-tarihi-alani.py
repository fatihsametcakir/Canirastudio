"""Öğrenci KAYIT TARİHİ artık öğrencinin kendi alanı (`kayitTarihi`, ISO metin). Önceden yalnızca Firestore'un otomatik oluşturma zamanına
güveniliyordu; yedekten geri yükleme/kopyalama/taşımada bu tarih değişiyordu. Yeni eklenen her öğrenci (elle + kayıt formundan) alanı yazar;
okurken `kayitTarihi` varsa o, yoksa eski davranış (oluşturma zamanı) kullanılır. Mevcut öğrenciler için tek seferlik doldurma: tools/kayit-tarihi-doldur.py
(Actions → 'Öğrenci Kayıt Tarihlerini Doldur'). Hesap/hak değişmez."""
OKU_ESKI = "if(kol==='ogrenciler'&&doc.createTime){const _t=Date.parse(doc.createTime);if(_t)o._ct=_t;}"
OKU_YENI = OKU_ESKI + " if(kol==='ogrenciler'&&o.kayitTarihi){const _k=Date.parse(o.kayitTarihi);if(_k)o._ct=_k;}"
EKLE = "db.collection('ogrenciler').add({...data,durum:'aktif'})"
EKLE_YENI = "db.collection('ogrenciler').add({...data,durum:'aktif',kayitTarihi:new Date().toISOString()})"
def uygula(s):
    assert OKU_ESKI in s, '99r: docToObj bulunamadı'
    assert s.count(EKLE) == 2, '99r: öğrenci ekleme yeri sayısı beklenenden farklı: %d' % s.count(EKLE)
    s = s.replace(OKU_ESKI, OKU_YENI, 1)
    return s.replace(EKLE, EKLE_YENI)
