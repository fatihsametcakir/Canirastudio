"""Tek dersten PAKETE geçişte paket ödeme gününden/sonraki ilk dersten başlar (Fatih 16 Aralık; ÖDEME/HAK KURALI → önce test).
Eski: önceki ödeme tek dersse paket, tek dersin bitişinden devam ediyordu (geçen haftalar 'geç ödeme' sayılıp dersleri yakıyordu: 15 Aralık ödemesi → 11 Aralık'tan başlar, 3 ders kalır).
Yeni: hemen önceki ödeme normal TEK DERS ise paket 'ödeme günü ya da sonraki ilk ders'ten başlar (ödeme ders gününden önce → o ders dahil 4 ders; ders günü girilirse o gün de sayılır, 3 kalır).
KIRMIZI ÇİZGİ: yalnızca ödeme tarihi KURAL_TARIHI ve sonrası olan, zincirDevam'lı yeni ödemeler; eski ödemeler/haklar aynen."""
A = "  const sn=sonraki();\n  if(odemeIlkDers<=sn)return sn;\n"
Y = ("  const sn=sonraki();\n  if(odemeIlkDers<=sn)return sn;\n"
     "  if((od.tarih||'')>='2026-12-16'){const _on=(S.odemeler||[]).filter(x=>x.id!==od.id&&x.ogrenciId===ogId&&x.sinifId===siId&&x.tarih&&x.tarih<(od.tarih||'')).sort((a,b)=>a.tarih.localeCompare(b.tarih)).pop();if(_on&&_on.odTip==='tekders'&&!_on.hediye)return odemeIlkDers;} // tek dersten pakete geçiş: ödeme gününden başlar\n")
def uygula(s):
    assert s.count(A) == 1, '99y: bulunamadı/çoklu (%d)' % s.count(A)
    return s.replace(A, Y, 1)
