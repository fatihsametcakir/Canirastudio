"""ÖDEME SIRASI (30 Aralık, tür denetimi buldu): giriş zamanı (`olusturma`) kayıtlı olmayan eski ödeme/paket varken liste karışık sıralanabiliyordu
(sayı yerine NaN ile karşılaştırma). Artık zamanı olmayan en sonda durur. Yalnızca gösterim sırası; hak, tutar ve hesap DEĞİŞMEZ.
Teknik adı: comparator bug / NaN comparison."""
import re

SIRA = re.compile(r"((?:ogSiOd\(ogId,siId\)|S\.(?:ozelPaketler|odemeler)\.filter\([po]=>[po]\.ogrenciId===og\.id\))\.sort\(\(a,b\)=>)b\.olusturma-a\.olusturma\)")


def uygula(s):
    s, n = SIRA.subn(r"\1(b.olusturma||0)-(a.olusturma||0))", s)
    assert n == 5, f"ödeme sırası: {n} yer bulundu (beklenen 5)"
    return s
