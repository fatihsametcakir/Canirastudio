"""Alt menü geçiş animasyonu yavaşlatıldı (animasyon görünsün diye): kapsül kayması + simge dağılıp birleşmesi.
Bir sekme ≈ 640 ms (eskiden ≈ 330), uzak sekmede ≈ 1240 ms'e kadar; yumuşak (sinüs) ivme. Sayfa değişimi yine hemen (bırakınca/dokununca).
Yalnızca görünüm."""

def rep(s, eski, yeni, adet=1):
    if s.count(eski) != adet:
        raise SystemExit(f'HATA 48: beklenen {adet}, bulunan {s.count(eski)}: {eski[:70]}')
    return s.replace(eski, yeni)

def uygula(s):
    s = rep(s, "animateTo(a,320);", "animateTo(a);")
    s = rep(s, "D=dur||(240+Math.min(3,Math.abs(t-from))*90);", "D=dur||(340+Math.min(3,Math.abs(t-from))*300);")
    s = rep(s, "function ease(q){var c1=1.1,c3=c1+1;return 1+c3*Math.pow(q-1,3)+c1*Math.pow(q-1,2);}", "function ease(q){return .5-.5*Math.cos(Math.PI*q);}")
    return s
