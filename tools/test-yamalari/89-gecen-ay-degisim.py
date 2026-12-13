"""Geçen aya göre değişim (Fatih 14 Aralık; teknik adı: delta indicator / period-over-period comparison): Gider Raporu'nda
YALNIZCA BİTMİŞ aylarda (devam eden ve gelecek ay yok) Toplam Gelir'in altında '↑ %12 Kasım ayına göre' (yüzde), Net Kâr'ın altında
'↑ 12.400 ₺ Kasım ayına göre' (tutar farkı; net eksi olabildiği için yüzde değil). Artış yeşil, düşüş mat kırmızı, değişim yoksa gri '='.
Önceki ayın geliri 0 ise gelir satırı çıkmaz. Hesap aynı `ayHesapla`; yalnızca gösterim. TR/EN/RU `L3`."""
A1 = "  const toplamGelir=_ah.toplamGelir;\n"
B1 = """  const toplamGelir=_ah.toplamGelir;
  const _bitti=(()=>{const s=simdikiZaman();return buAyKey<ayKey(s.getFullYear(),s.getMonth()+1);})();
  const _onc=_bitti?ayHesapla(oncekiAy,_ayB):null;
  const _oncAd=new Date(ay===1?yil-1:yil,(ay===1?12:ay-1)-1,1).toLocaleDateString(LC(),{month:'long'});
  const _gore=L3(_oncAd+' ayına göre','vs '+_oncAd,'к прошлому месяцу');
  const _dSatir=(fark,metin)=>{const r=fark>0?'var(--green)':fark<0?'var(--accent)':'var(--text3)',o=fark>0?'↑':fark<0?'↓':'=';return '<div class="gecen-ay-degisim" style="font-size:11px;font-weight:600;color:'+r+';margin-top:2px;white-space:nowrap;text-align:right;">'+o+' '+metin+' <span style="font-weight:500;color:var(--text3);">'+_gore+'</span></div>';};
  const _gelirDelta=(_onc&&_onc.toplamGelir>0)?_dSatir(toplamGelir-_onc.toplamGelir,(()=>{const y=Math.abs(Math.round((toplamGelir-_onc.toplamGelir)/_onc.toplamGelir*100));return LANG==='tr'?'%'+y:y+'%';})()):'';
"""
A2 = "        <span style=\"font-size:16px;font-weight:700;color:${srRenk(toplamGelir)};\">${toplamGelir.toLocaleString(LC())} ₺</span>\n      </div>\n    </div>\n"
B2 = "        <span style=\"display:flex;flex-direction:column;align-items:flex-end;\"><span style=\"font-size:16px;font-weight:700;color:${srRenk(toplamGelir)};\">${toplamGelir.toLocaleString(LC())} ₺</span>${_gelirDelta}</span>\n      </div>\n    </div>\n"
A3 = "        <div style=\"font-size:22px;font-weight:700;color:${srRenk(netKar)};\">${netKar>0?'+':''}${netKar.toLocaleString(LC())} ₺</div>\n"
B3 = "        <div style=\"display:flex;flex-direction:column;align-items:flex-end;\"><div style=\"font-size:22px;font-weight:700;color:${srRenk(netKar)};\">${netKar>0?'+':''}${netKar.toLocaleString(LC())} ₺</div>${_onc?_dSatir(netKar-_onc.net,Math.abs(netKar-_onc.net).toLocaleString(LC())+' ₺'):''}</div>\n"
def uygula(s):
    for a,b in ((A1,B1),(A2,B2),(A3,B3)):
        assert s.count(a)==1, a[:60]
        s=s.replace(a,b)
    return s
