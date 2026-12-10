"""TEST (Fatih onaylayınca canlıya; yalnızca görünüm, sayfa değiştirme mantığı aynı): alt menüde (yönetici, öğrenci portalı, eğitmen paneli) parmağın DOKUNDUĞU sekme anında aktif olur.
Eskiden kapsül yalnızca seçili sekmenin üstünden sürüklenebiliyordu; başka sekmeye dokunup sola/sağa kaydırınca kapsül eski yerinden hareket ediyordu.
Şimdi: dokunduğun sekmenin simgesi/kapsülü hemen renklenir (sayfa AÇILMAZ), parmağı kaydırdıkça kapsül parmağı izler, bırakınca en yakın sekmeye oturur ve sayfa o zaman değişir.
Kaydırmadan bırakılırsa (dokunuş) davranış eskisi gibi: sayfa hemen o sekmeye geçer."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 51: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

def uygula(s):
    s = rep(s, """  if(!S.anim)setX(Math.max(0,aktifIdx()));
  S.drag={x0:e.clientX,xs:S.x,moved:false,lx:e.clientX,lt:performance.now(),v:0};
});""", """  if(!S.anim)setX(Math.max(0,aktifIdx()));
  S.drag={x0:e.clientX,xs:S.x,moved:false,lx:e.clientX,lt:performance.now(),v:0};
  /* dokunulan sekme hemen aktif görünür (sayfa bırakınca değişir) */
  var hb=e.target&&e.target.closest?e.target.closest('.nav-item'):null,hi=hb?S.items.indexOf(hb):-1;
  if(hi>=0){S.drag.xs=hi;S.drag.dokun=hi;nav.classList.add('nv-drag');animateTo(hi,170);}
});""")
    s = rep(s, """  if(!d.moved){if(Math.abs(dx)<7)return;d.moved=true;S.rng=null;S.id++;S.anim=false;nav.classList.add('nv-drag');try{nav.setPointerCapture(e.pointerId);}catch(x){}}""",
"""  if(!d.moved){if(Math.abs(dx)<7)return;d.moved=true;S.rng=null;S.id++;S.anim=false;nav.classList.add('nv-drag');try{nav.setPointerCapture(e.pointerId);}catch(x){}
    if(d.dokun!==undefined)d.xs=S.x-dx/S.tabW; /* dokunuşta başlayan kayma sürerken kapsül zıplamasın */}""")
    s = rep(s, """  var d=S.drag;S.drag=null;if(!d||!d.moved)return;
  try{nav.releasePointerCapture(e.pointerId);}catch(x){}""", """  var d=S.drag;S.drag=null;
  if(d&&!d.moved&&d.dokun!==undefined){
    /* kaydırmadan bırakıldı: tıklama sayfayı değiştirir; değiştirmediyse kapsül seçili sekmeye döner */
    setTimeout(function(){if(S.drag)return;var a=aktifIdx();if(a>=0&&(Math.round(S.x)!==a||S.anim&&S.tgt!==a))animateTo(a);if(!(S.anim))nav.classList.remove('nv-drag');},450);
    setTimeout(function(){if(!S.drag&&!S.anim)nav.classList.remove('nv-drag');},900);
    return;
  }
  if(!d||!d.moved)return;
  try{nav.releasePointerCapture(e.pointerId);}catch(x){}""")
    return s
