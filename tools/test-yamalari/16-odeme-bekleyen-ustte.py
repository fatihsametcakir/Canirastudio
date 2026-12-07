# Ödemeler: sınıf kartı açılınca "Ödeme bekliyor" öğrencileri listenin en üstünde (kalan sıra aynı kalır). Yalnızca gösterim sırası; hesap değişmez.
ESKI = """    kayitlar.forEach(k=>{
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og)return;
      const donduruldu=!!k.donduruldu;"""
YENI = """    if(!kapali){const _bek=k=>{if(k._eski||k.donduruldu)return 1;const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og)return 1;const ods=ogSiOd(og.id,si.id);const bAy=ods.some(o=>odemeAyiKapsiyorMu(o,bk));const h=hesaplaKayit(og.id,si.id);const gh=h?h.hak:k.hak;return (bAy||gh>0)?1:0;};const _r=new Map(kayitlar.map(k=>[k,_bek(k)]));kayitlar.sort((a,b)=>_r.get(a)-_r.get(b));} // Ödeme bekleyenler en üstte (kararlı sıralama)
    kayitlar.forEach(k=>{
      const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og)return;
      const donduruldu=!!k.donduruldu;"""
def uygula(s):
    assert s.count(ESKI) == 1
    return s.replace(ESKI, YENI)
