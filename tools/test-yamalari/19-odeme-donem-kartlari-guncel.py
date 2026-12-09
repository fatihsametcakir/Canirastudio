"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): Ödeme Ekle → "Kapsanan Aylar" dönem kartları. Ödeme ekranı açılırken kartlar, ödeme tarihi alanı henüz
dolmadan çizildiği için önceki dönemin bitişinden hemen sonraki (eski) tarihlerle gösteriliyordu; pasiften dönen/geç ödeme yapan öğrencide eski tarihler kalıyordu.
Artık yeni ödemede tarih alanı boşsa bugünün tarihi esas alınır: önceki dönem bittikten sonra girilen ödemede yeni dönem kartları güncel tarihle başlar
(ödeme tarihi sonradan değişince zaten yenileniyordu). Yalnızca gösterim; hak/borç hesabı değişmez."""
def uygula(s):
    a = "        if(!editId&&/^\\d{4}-\\d{2}-\\d{2}$/.test(formTarih)){const ft=new Date(formTarih+'T00:00:00');if(ft>b)b=ft;}"
    assert s.count(a) == 1, s.count(a)
    n = "        {const _fx=formTarih||(!editId?bugunTarih():'');if(!editId&&/^\\d{4}-\\d{2}-\\d{2}$/.test(_fx)){const ft=new Date(_fx+'T00:00:00');if(ft>b)b=ft;}}"
    return s.replace(a, n)
