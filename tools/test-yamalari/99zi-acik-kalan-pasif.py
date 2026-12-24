"""Geçmişinde 'aktife alındı' kaydı eksik (açık kalmış) eski pasif olan öğrenci 25 Aralık ve sonrasında yeniden pasife alınırsa sıfırlama YENİ pasif gününe bakar.
Eskiden ilk (eski) pasif günü sayılıyor, 25 Aralık öncesi kural işliyor, artı dersler sıfırlanmıyordu. Açık kalan eski kayıt zaten hesaba katılmıyordu; mevcut haklar DEĞİŞMEZ.
(Fatih 24 Aralık 22:05; teknik adı: dangling event / interval reconstruction from event log)"""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:80])
    return s.replace(eski, yeni)

def uygula(s):
    return _de(s, "ev.forEach(g=>{if(g.olay==='pasif'){if(acik==null)acik=g.tarih;}", "ev.forEach(g=>{if(g.olay==='pasif'){if(acik==null||g.tarih>=PASIF_SIFIR_TARIHI)acik=g.tarih;}")
