"""YALNIZCA TEST (kayitTarihi alanı canlıya geçince gereksiz kalır): canlıdan kopyalanan öğrencilerin GERÇEK kayıt tarihi (Firestore oluşturma zamanı kopyada değişir).
tools/test-kopya.py her öğrenci belgesine `_ctKopya` (canlıdaki oluşturma zamanı) yazar; burada `_ct` bu alandan okunur.
Böylece 'Kayıt tarihi' ve Son/İlk Eklenen sıralaması canlıyla birebir aynı olur. Canlıya ALINMAZ."""
ESKI = "if(kol==='ogrenciler'&&doc.createTime){const _t=Date.parse(doc.createTime);if(_t)o._ct=_t;}"
YENI = ESKI + " if(kol==='ogrenciler'&&o._ctKopya){const _k=Date.parse(o._ctKopya);if(_k)o._ct=_k;}"
def uygula(s):
    assert ESKI in s, '99q: docToObj satırı bulunamadı'
    return s.replace(ESKI, YENI, 1)
