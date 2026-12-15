"""Aktif Kişi Sayısı penceresinde 'Kimler? (dokun)' açılınca pencere küçülüyordu (Fatih 16 Aralık).
Sebep: ogbSigdir, her açılışta içeriği (zoom) pencereye sığana kadar küçültüyordu. Artık sığdırma yalnızca pencere
ilk açılırken (liste kapalıyken) yapılır; 'Kimler?' açılınca pencere aşağı uzar, sığmazsa pencerenin İÇİNDE kayar
ve açılan liste görünür olana kadar yumuşakça kaydırılır. Yalnızca görünüm; veri/hesap değişmez."""
ESKI_OVERFLOW = "max-height:calc(100dvh - 24px);overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 30px #ff6b6b30;"
YENI_OVERFLOW = "max-height:calc(100dvh - 24px);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;box-shadow:0 18px 50px rgba(0,0,0,.6),0 0 30px #ff6b6b30;"
ESKI_TOGGLE = "ov.querySelectorAll('details').forEach(x=>x.addEventListener('toggle',()=>ogbSigdir(ov)));"
YENI_TOGGLE = ("ov.querySelectorAll('details').forEach(x=>x.addEventListener('toggle',()=>{"
               "if(!x.open)return;const p=ov.querySelector('.ogb');if(!p)return;"
               "setTimeout(()=>{const a=x.getBoundingClientRect(),b=p.getBoundingClientRect();"
               "if(a.bottom>b.bottom-8)p.scrollBy({top:a.bottom-b.bottom+12,behavior:'smooth'});},30);}));")
def uygula(s):
    assert s.count(ESKI_OVERFLOW) == 1, '99xa: pencere overflow satırı bulunamadı'
    assert s.count(ESKI_TOGGLE) == 1, '99xa: toggle satırı bulunamadı'
    s = s.replace(ESKI_OVERFLOW, YENI_OVERFLOW).replace(ESKI_TOGGLE, YENI_TOGGLE)
    return s
