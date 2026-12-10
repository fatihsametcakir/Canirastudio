"""Alt menü: dokunarak geçişte yalnızca ÇIKILAN ve VARILAN sekmenin simgesi dağılıp birleşir; komşu (özel dersler, ana sayfa vb.)
simgeler dağılmaz. Sebep: kapsül hareketi hedefi aşıyordu (overshoot) ve yan sekmeye d<1 yaklaşınca o da dağılıyordu.
Artık animasyon sırasında dağılma yalnızca kapsülün gittiği aralıkta (başlangıç..hedef) ve hedefi aşmadan hesaplanır.
Sürüklerken parmağın altından geçen simgeler eskisi gibi dağılır."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 46: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

def uygula(s):
    s = rep(s, "var from=S.x,id=++S.id;S.tgt=t;", "var from=S.x,id=++S.id;S.tgt=t;S.rng={lo:Math.min(from,t),hi:Math.max(from,t)};")
    s = rep(s, "var d=Math.abs(x-i),a=d>=1?0:Math.sin(Math.PI*d);",
      "var xe=x,okIdx=true;if(S.rng){xe=Math.max(S.rng.lo,Math.min(S.rng.hi,x));okIdx=i>=Math.floor(S.rng.lo)&&i<=Math.ceil(S.rng.hi);}\n    var d=Math.abs(xe-i),a=(!okIdx||d>=1)?0:Math.sin(Math.PI*d);")
    s = rep(s, "d.moved=true;S.id++;S.anim=false;nav.classList.add('nv-drag');", "d.moved=true;S.rng=null;S.id++;S.anim=false;nav.classList.add('nv-drag');")
    return s
