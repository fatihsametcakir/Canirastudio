# Ödemeler: sınıf başlığındaki "N Bekliyor" ile listedeki öğrenci durumu aynı kurala göre belirlenir.
# Başlık: ders hakkı bitmiş (≤0) VE bu ay (tarihi bu aya düşen) ödemesi yok. Liste eskiden "paketin kapsadığı aylar bu ayı içeriyorsa" Ödendi diyordu;
# böylece rozet "4 Bekliyor" derken listede hiçbiri Bekliyor görünmüyordu. Artık ikisi de aynı (bu aya tarihli ödeme ya da kalan ders = Ödendi). Yalnızca gösterim; hesap değişmez.
ESKI = "ods.some(o=>odemeAyiKapsiyorMu(o,bk))"
YENI = "ods.some(o=>{const tr=o.tarih;if(!tr)return false;const d=new Date(tr+'T00:00:00');return ayKey(d.getFullYear(),d.getMonth()+1)===bk;})"
def uygula(s):
    assert s.count(ESKI) == 2
    return s.replace(ESKI, YENI)
