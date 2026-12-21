"""Açılış ekranında taçlar DÖNMEZ (Fatih 21 Aralık 14:35: 'taçların animasyonunu durduralım, açılış ekranı hızlanır sanırım; döndürmeyi ilerde tekrar aktif edebiliriz'; yalnızca görünüm/performans, hesap/veri DEĞİŞMEZ; teknik adı: animation toggle (feature flag) / static render): 3B taçlar tek kare çizilir, sürekli çizim döngüsü (requestAnimationFrame) çalışmaz; çizim bağlamı açılış bitince serbest bırakılır. 3B yüklenmezse görünen CSS taçlar da dönmez. Tekrar açmak: `const TAC_DONSUN=false` → `true` (3B) ve CSS'teki `animation:none` satırını kaldırmak."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s,
        "  let t0=performance.now();\n  (function dongu(t){\n    if(!document.body.contains(host)){r.dispose();return;}\n    const dt=Math.min(.05,(t-t0)/1000);t0=t;\n    dK.rotation.y-=dt*.9;dQ.rotation.y+=dt*.9;\n    r.render(scene,cam);requestAnimationFrame(dongu);\n  })(t0);",
        "  const TAC_DONSUN=false; /* true yapılırsa taçlar yeniden döner */\n  let t0=performance.now();\n  if(!TAC_DONSUN){r.render(scene,cam);setTimeout(()=>{try{r.dispose();}catch(x){}},4000);}\n  else (function dongu(t){\n    if(!document.body.contains(host)){r.dispose();return;}\n    const dt=Math.min(.05,(t-t0)/1000);t0=t;\n    dK.rotation.y-=dt*.9;dQ.rotation.y+=dt*.9;\n    r.render(scene,cam);requestAnimationFrame(dongu);\n  })(t0);")
    # CSS yedek taçlar (3B yüklenmezse) da dönmesin
    return _de(s, "@keyframes spTacDon{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}",
        "@keyframes spTacDon{from{transform:rotateY(0deg)}to{transform:rotateY(360deg)}}\n#splash .sp-don{animation:none!important}")
