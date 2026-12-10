"""TEST (Fatih onaylayınca canlıya; yalnızca görünüm): segment sekmelerinde (Öğrenciler Aktif/Pasif/Donuk/Tümü, Yoklama, Paket Yenileme/Bekleyen Ödeme, Sınıflar günleri, Takvim günleri)
parmağın DOKUNDUĞU sekme anında aktif olur (alt menüdeki gibi): kapsül hemen dokunulan sekmeye kayar (sayfa/liste açılmaz), parmak kaydıkça onu izler,
bırakınca en yakın sekmeye oturur ve seçim o zaman değişir. Kaydırmadan bırakılırsa (dokunuş) eskisi gibi seçim hemen değişir."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 52: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

def uygula(s):
    s = rep(s, """    if(e.button>0)return;var ab=aktifD(c);if(!ab)return;d={x0:e.clientX,moved:false,ab:ab,bt:dugmeler(c)};
  });""", """    if(e.button>0)return;var ab=aktifD(c);if(!ab)return;d={x0:e.clientX,moved:false,ab:ab,bt:dugmeler(c)};
    /* dokunulan sekmeye kapsül hemen kayar (seçim bırakınca değişir) */
    var tb=e.target&&e.target.closest?e.target.closest('button'):null;
    if(tb&&tb!==ab&&tb.parentNode===c&&d.bt.indexOf(tb)>=0){
      if(c.__sgd)c.__sgd.iptal();
      var g=yap(c,ab);ab.classList.add('sg-bekle');
      var st={x:ab.offsetLeft,w:ab.offsetWidth,dead:false};
      st.iptal=function(){st.dead=true;if(g.parentNode)g.parentNode.removeChild(g);ab.classList.remove('sg-bekle');if(c.__sgd===st)c.__sgd=null;};
      c.__sgd=st;d.g=g;d.st=st;d.pre=true;d.tb=tb;
      var fx=st.x,fw=st.w,tx=tb.offsetLeft,tw=tb.offsetWidth,el=0,son=0;
      (function kare(now){
        if(st.dead||st.stop)return;
        if(son)el+=Math.min(34,now-son);son=now;
        var q=Math.min(1,el/170),e2=ease(q);st.x=fx+(tx-fx)*e2;st.w=fw+(tw-fw)*e2;
        g.style.width=st.w+'px';g.style.transform='translateX('+st.x+'px)';
        if(q<1)requestAnimationFrame(kare);
      })(performance.now());
    }
  });""")
    s = rep(s, """      if(Math.abs(dx)<8)return;d.moved=true;if(c.__sgd)c.__sgd.iptal();
      d.g=yap(c,d.ab);d.ab.classList.add('sg-bekle');d.x=d.ab.offsetLeft;d.w=d.ab.offsetWidth;
      var st={x:d.x,w:d.w};st.iptal=function(){if(d&&d.g&&d.g.parentNode)d.g.parentNode.removeChild(d.g);d&&d.ab.classList.remove('sg-bekle');if(c.__sgd===st)c.__sgd=null;};
      var g0=d.g,ab0=d.ab;st.iptal=function(){if(g0.parentNode)g0.parentNode.removeChild(g0);ab0.classList.remove('sg-bekle');if(c.__sgd===st)c.__sgd=null;};
      c.__sgd=st;d.st=st;try{c.setPointerCapture(e.pointerId);}catch(x){}
    }""", """      if(Math.abs(dx)<8)return;d.moved=true;
      if(d.pre){d.st.stop=true;d.x=d.st.x-dx;d.w=d.st.w;try{c.setPointerCapture(e.pointerId);}catch(x){}}
      else{
      if(c.__sgd)c.__sgd.iptal();
      d.g=yap(c,d.ab);d.ab.classList.add('sg-bekle');d.x=d.ab.offsetLeft;d.w=d.ab.offsetWidth;
      var st={x:d.x,w:d.w};st.iptal=function(){if(d&&d.g&&d.g.parentNode)d.g.parentNode.removeChild(d.g);d&&d.ab.classList.remove('sg-bekle');if(c.__sgd===st)c.__sgd=null;};
      var g0=d.g,ab0=d.ab;st.iptal=function(){if(g0.parentNode)g0.parentNode.removeChild(g0);ab0.classList.remove('sg-bekle');if(c.__sgd===st)c.__sgd=null;};
      c.__sgd=st;d.st=st;try{c.setPointerCapture(e.pointerId);}catch(x){}
      }
    }""")
    s = rep(s, """    var dd=d;d=null;if(!dd||!dd.moved)return;
    try{c.releasePointerCapture(e.pointerId);}catch(x){}""", """    var dd=d;d=null;
    if(dd&&dd.pre&&!dd.moved){
      /* kaydırmadan bırakıldı: tıklama seçimi değiştirir (kapsül oradan devam eder); değiştirmediyse eski yerine döner */
      setTimeout(function(){if(c.__sgd===dd.st&&!dd.st.dead){dd.st.stop=true;kos(c,dd.g,dd.ab,dd.st.x,dd.st.w);}},450);
      return;
    }
    if(!dd||!dd.moved)return;
    try{c.releasePointerCapture(e.pointerId);}catch(x){}""")
    return s
