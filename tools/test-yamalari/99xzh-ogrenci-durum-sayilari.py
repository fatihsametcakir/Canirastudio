"""Öğrenciler durum düğmelerinin sayıları seçili süzgeçlere göre (Fatih 20 Aralık 22:52: 'eğitmen/sınıf/dans türü seçince üstteki aktif, pasif,
dondurulmuş rakamları da o seçime göre göster'; YALNIZCA TEST; yalnızca gösterim, hesap/hak DEĞİŞMEZ, veri yazılmaz; teknik adı: faceted counts /
dependent counters). Aktif / Pasif / Donuk / Tümü sayıları artık listeyle AYNI süzgeçleri uygular (eğitmen, sınıf, dans türü, cinsiyet, arama);
yalnızca durum düğmesinin kendisi sayıma girmez (her düğme 'basarsam kaç kişi çıkar' sayısını gösterir). Süzgeç yokken sayılar eskisiyle aynı.
Yeni metin yok. 99xzg'den sonra uygulanır."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "{const sayilan=S.ogrenciler.filter(o=>!o.asistan);",
"""{const _ar=((document.getElementById('og-arama')||{}).value||'').toLowerCase().trim();
   const _secim=(OG_EGITMEN!=='hepsi'||OG_SINIF!=='hepsi'||OG_DANS!=='hepsi');
   const _uygun=o=>{ // listeyle aynı süzgeçler (durum düğmesi hariç)
     if(OG_CINSIYET!=='hepsi'&&o.cinsiyet!==OG_CINSIYET)return false;
     if(_ar&&!(o.ad+' '+(o.soyad||'')+' '+(o.tel||'')).toLowerCase().includes(_ar))return false;
     if(_secim&&!(S.siniflar.some(si=>ogSinifUygun(si)&&(si.kayitlar||[]).some(k=>k.ogrenciId===o.id))||(OG_SINIF==='hepsi'&&OG_DANS==='hepsi'&&OG_EGITMEN!=='hepsi'&&S.ozelPaketler.some(p=>p.ogrenciId===o.id&&(p.egitmenIds||[]).includes(OG_EGITMEN)))))return false;
     return true;};
   const sayilan=S.ogrenciler.filter(o=>!o.asistan&&_uygun(o));""")
    # liste ile sayı aynı kuralı kullansın: dans türü seçiliyken yalnız sınıf kaydı sayılır (özel ders paketi türe bağlı değil)
    s = _de(s, "||(OG_SINIF==='hepsi'&&OG_EGITMEN!=='hepsi'&&S.ozelPaketler.some(p=>p.ogrenciId===o.id&&(p.egitmenIds||[]).includes(OG_EGITMEN))));\n  }\n  ogOzetYaz",
               "||(OG_SINIF==='hepsi'&&OG_DANS==='hepsi'&&OG_EGITMEN!=='hepsi'&&S.ozelPaketler.some(p=>p.ogrenciId===o.id&&(p.egitmenIds||[]).includes(OG_EGITMEN))));\n  }\n  ogOzetYaz")
    return s
