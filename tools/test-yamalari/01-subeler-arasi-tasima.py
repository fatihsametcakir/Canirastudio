"""TEST-only: öğrencinin bir şubedeki sınıftan başka bir şubedeki sınıfa taşınması (altyapı, arayüz yok).
Mantık aynı sınıf-içi taşıma gibi: verilmiş dersler eski sınıfta kalır, kalan kısım yeni sınıfa geçer.
Fark: hedef sınıf şubeden bağımsız tam listeden (S_RAW) bulunur; yeni/taşınan ödemeye HEDEF şubenin subeId'si yazılır;
öğrenci kartı tek ve ortaktır (subeIds'e hedef şube eklenir). Canlıya alınınca bu dosya silinir ve değişiklik index.html'e girer."""
def uygula(s):
    def r(a,b):
        assert s.count(a)==1,(s.count(a),a[:80])
        return s.replace(a,b)
    # yardımcı
    s=r("async function ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,degisimTarihStr){",
"""// Sınıfı şubeden bağımsız bulur (aktif şube filtresi dışındaki sınıflar için S_RAW'a bakar)
function sinifBulTum(id){return S.siniflar.find(x=>x.id===id)||((S_RAW&&S_RAW.siniflar)||[]).find(x=>x.id===id)||null;}
function sinifSubeIdsi(si){return (si&&si.subeId)||subeVarsayilanId();}
async function ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,degisimTarihStr){""")
    s=r("  const eskiSi=S.siniflar.find(s=>s.id===eskiSiId);\n  const yeniSi=S.siniflar.find(s=>s.id===yeniSiId);\n  const kayit=(eskiSi?.kayitlar||[]).find(k=>k.ogrenciId===ogId);",
"""  const eskiSi=S.siniflar.find(s=>s.id===eskiSiId);
  const yeniSi=sinifBulTum(yeniSiId);
  const subeArasi=SUBE.liste.length>=2&&!!yeniSi&&sinifSubeIdsi(eskiSi)!==sinifSubeIdsi(yeniSi);
  const hedefSube=sinifSubeIdsi(yeniSi);
  const kayit=(eskiSi?.kayitlar||[]).find(k=>k.ogrenciId===ogId);""")
    # tamamı taşınan ödeme
    s=r("await db.collection('odemeler').doc(od.id).update({sinifId:yeniSiId,aylar:yeniAylarTam,paketTipi:true,dersSayisiOzel:tarihler.length,not:notT});\n      const idx=S.odemeler.findIndex(o=>o.id===od.id);\n      if(idx>=0)S.odemeler[idx]={...S.odemeler[idx],sinifId:yeniSiId,aylar:yeniAylarTam,paketTipi:true,dersSayisiOzel:tarihler.length,not:notT};",
"""const _tamEk=subeArasi?{subeId:hedefSube}:{};
      await db.collection('odemeler').doc(od.id).update({sinifId:yeniSiId,aylar:yeniAylarTam,paketTipi:true,dersSayisiOzel:tarihler.length,not:notT,..._tamEk});
      const idx=S.odemeler.findIndex(o=>o.id===od.id);
      if(idx>=0){if(subeArasi)S.odemeler.splice(idx,1); // başka şubeye geçti: bu şubenin görünümünden çıkar
        else S.odemeler[idx]={...S.odemeler[idx],sinifId:yeniSiId,aylar:yeniAylarTam,paketTipi:true,dersSayisiOzel:tarihler.length,not:notT};}""")
    # bölünen ödemenin yeni parçası
    s=r("tip:'grup',paketTipi:true,dersSayisiOzel:kalan.length};\n    const yeniSonuc=await db.collection('odemeler').add(yeniData);\n    S.odemeler.push({...yeniData,id:yeniSonuc.id});",
"""tip:'grup',paketTipi:true,dersSayisiOzel:kalan.length};
    if(subeArasi)yeniData.subeId=hedefSube; // aksi halde o an seçili şubenin etiketi vurulurdu
    const yeniSonuc=await db.collection('odemeler').add(yeniData);
    if(!subeArasi)S.odemeler.push({...yeniData,id:yeniSonuc.id}); // şubeler arası: hedef şube görünümünde yoklama/poll ile gelir""")
    # ana taşıma
    s=r("  const eski=S.siniflar.find(s=>s.id===eskiSiId);\n  const yeni=S.siniflar.find(s=>s.id===yeniSiId);\n  const eskiKayit=",
"""  const eski=S.siniflar.find(s=>s.id===eskiSiId);
  const yeni=sinifBulTum(yeniSiId);
  const _subeArasi=SUBE.liste.length>=2&&!!eski&&!!yeni&&sinifSubeIdsi(eski)!==sinifSubeIdsi(yeni);
  const eskiKayit=""")
    s=r("  const bolSonuc=await ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,bugunTarih());",
"""  const bolSonuc=await ogrenciSinifDegistirOdemeleriBol(ogId,eskiSiId,yeniSiId,bugunTarih());
  if(_subeArasi){ // öğrenci kartı ortak kalır; hedef şube de kartın şubeleri arasına eklenir
    try{const og0=S.ogrenciler.find(o=>o.id===ogId);const hs=sinifSubeIdsi(yeni);
      if(og0&&Array.isArray(og0.subeIds)&&!og0.subeIds.includes(hs)){const ni=[...og0.subeIds,hs];await db.collection('ogrenciler').doc(ogId).update({subeIds:ni});og0.subeIds=ni;
        const ro=((S_RAW&&S_RAW.ogrenciler)||[]).find(o=>o.id===ogId);if(ro)ro.subeIds=ni;}
    }catch(e){console.warn('subeIds güncellenemedi',e);}
  }""")
    s=r("  const ad=og?(og.ad+' '+(og.soyad||'')).trim():'?';\n  return onayIste('ogrenci_tasi'","  const ad=og?(og.ad+' '+(og.soyad||'')).trim():'?';\n  return onayIste('ogrenci_tasi'")
    s=r("const og=S.ogrenciler.find(o=>o.id===ogId),e=S.siniflar.find(s=>s.id===eskiSiId),y=S.siniflar.find(s=>s.id===yeniSiId);","const og=S.ogrenciler.find(o=>o.id===ogId),e=sinifBulTum(eskiSiId),y=sinifBulTum(yeniSiId);")
    return s
