"""Pasife/aktife alma TEK SEFERDE kaydedilir: öğrencinin durumu, geçmiş olayı ve (varsa) iade aynı istekte yazılır; ya hepsi ya hiçbiri.
Eskiden ayrı adımlardı: arada internet koparsa durum değişip geçmiş yazılmıyor (ders sıfırlama o kayda bakar) ya da iade yazılıp pasife alınmıyordu.
Hesap kuralı DEĞİŞMEZ. (Fatih 24 Aralık 20:28; teknik adı: atomic write / transaction + idempotent retry)"""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:80])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "  batch:()=>{\n    const ops=[];", """  // Hepsi birden ya da hiçbiri. ops=[{col,id,update}|{col,add}]; yeni belgenin numarası burada üretilir, tekrar denemede ikinci kayıt açılmaz
  atomik:async(ops)=>{
    const kok='projects/'+FS_PROJECT+'/databases/(default)/documents/',H='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for(const o of ops){const red=yazmaReddi(o.col,o.add?'add':'update',o.add||o.update);if(red)await red;}
    const ids=ops.map(o=>o.add?Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>H[b%62]).join(''):o.id);
    await fsTopluCommit(ops.map((o,i)=>o.add?{update:{name:kok+o.col+'/'+ids[i],fields:objToFields(o.add)}}
      :{update:{name:kok+o.col+'/'+o.id,fields:objToFields(o.update)},updateMask:{fieldPaths:Object.keys(o.update)},currentDocument:{exists:true}}));
    return ids;
  },
  batch:()=>{
    const ops=[];""")
    # geçmiş kaydının içeriği tek yerde
    s = _de(s, "async function ogrenciOlayEkle(ogrenciId,sinifId,sinifAdi,olay,eskiDeger,yeniDeger,ek){\n  try{\n    const yeniKayit={ogrenciId,sinifId:sinifId||null,sinifAdi:sinifAdi||null,olay,eskiDeger:eskiDeger??null,yeniDeger:yeniDeger??null,tarih:bugunTarih(),olusturma:Date.now(),kullanici:(typeof AUTH!=='undefined'&&AUTH&&AUTH.email)||null,...(ek||{})};",
"""function ogrenciOlayKaydi(ogrenciId,sinifId,sinifAdi,olay,eskiDeger,yeniDeger,ek){
  return {ogrenciId,sinifId:sinifId||null,sinifAdi:sinifAdi||null,olay,eskiDeger:eskiDeger??null,yeniDeger:yeniDeger??null,tarih:bugunTarih(),olusturma:Date.now(),kullanici:(typeof AUTH!=='undefined'&&AUTH&&AUTH.email)||null,...(ek||{})};
}
// Öğrenci durumu + geçmiş olayları (+ iade) tek seferde; yazılamazsa ekrandaki veri de değişmez
async function durumTekKayit(id,alan,olaylar,odemeler){
  const ops=[{col:'ogrenciler',id,update:alan},...(odemeler||[]).map(x=>({col:'odemeler',id:x.id,update:{iade:x.iade}})),...olaylar.map(o=>({col:'ogrenciGecmisi',add:o}))];
  let ids;try{ids=await db.atomik(ops);}catch(e){throw new Error(L3('Kaydedilemedi, hiçbir şey değişmedi. İnternetinizi kontrol edip tekrar deneyin.','Could not be saved, nothing was changed. Check your connection and try again.','Не удалось сохранить, ничего не изменено. Проверьте интернет и попробуйте снова.')+' ('+(e.message||e)+')');}
  const bas=ops.length-olaylar.length;
  olaylar.forEach((o,i)=>{if(!S.ogrenciGecmisi.some(g=>g.id===ids[bas+i]))S.ogrenciGecmisi.push({...o,id:ids[bas+i]});});
  (odemeler||[]).forEach(x=>{const i=S.odemeler.findIndex(z=>z.id===x.id);if(i>=0)S.odemeler[i]={...S.odemeler[i],iade:x.iade};});
  const o=S.ogrenciler.find(z=>z.id===id);if(o)Object.assign(o,alan);
}
async function ogrenciOlayEkle(ogrenciId,sinifId,sinifAdi,olay,eskiDeger,yeniDeger,ek){
  try{
    const yeniKayit=ogrenciOlayKaydi(ogrenciId,sinifId,sinifAdi,olay,eskiDeger,yeniDeger,ek);""")
    # aktife alma
    s = _de(s, "async()=>{setSyncing(true);await db.collection('ogrenciler').doc(id).update({durum:y});await ogrenciOlayEkle(id,null,null,y);_poll('ogrenciler');setSyncing(false);{const o=S.ogrenciler.find(z=>z.id===id);if(o)o.durum=y;}kayitIslemAcikysaYenile();",
      "async()=>{setSyncing(true);try{await durumTekKayit(id,{durum:y},[ogrenciOlayKaydi(id,null,null,y)]);}catch(e){setSyncing(false);alert(e.message);return;}_poll('ogrenciler');setSyncing(false);kayitIslemAcikysaYenile();")
    # pasife alma
    s = _de(s, "    const _pasifHak={liste:pasifHakListe(id)", """    {const _d=await db.collection('ogrenciler').doc(id).get();if(_d.exists&&_d.data().durum==='pasif'){_poll('ogrenciler');_poll('ogrenciGecmisi');throw new Error(L3('Bu öğrenci zaten pasife alınmış.','This student is already inactive.','Этот ученик уже неактивен.'));}} // başka cihazda alınmışsa iade ikinci kez yazılmasın
    const _pasifHak={liste:pasifHakListe(id)""")
    s = _de(s, "    if(plan){\n      const bugunStr=bugunTarih();\n      for(const c of plan.siniflar){", "    const _olay=[],_iade=[];\n    if(plan){\n      const bugunStr=bugunTarih();\n      for(const c of plan.siniflar){")
    s = _de(s, """          await db.collection('odemeler').doc(x.odemeId).update({iade:yeni});
          ogrenciOlayEkle(id,c.si.id,c.si.ad,'odeme_iade',null,null,{...(ek||{}),ozet:'−'+(x.tutar||0).toLocaleString('tr-TR')+' ₺ · '+x.kalanDers+' ders'});
          const i=S.odemeler.findIndex(z=>z.id===x.odemeId);
          if(i>=0)S.odemeler[i]={...S.odemeler[i],iade:yeni};
""", """          _iade.push({id:x.odemeId,iade:yeni});
          _olay.push(ogrenciOlayKaydi(id,c.si.id,c.si.ad,'odeme_iade',null,null,{...(ek||{}),ozet:'−'+(x.tutar||0).toLocaleString('tr-TR')+' ₺ · '+x.kalanDers+' ders'}));
""")
    s = _de(s, """    await db.collection('ogrenciler').doc(id).update({durum:'pasif',pasifTarih:Date.now()});
    await ogrenciOlayEkle(id,null,null,'pasif',null,null,{...(ek||{}),pasifHak:_pasifHak,...(aciklama?{ozet:'Açıklama: '+aciklama}:{})});
    {const o=S.ogrenciler.find(z=>z.id===id);if(o)o.durum='pasif';}
""", """    _olay.push(ogrenciOlayKaydi(id,null,null,'pasif',null,null,{...(ek||{}),pasifHak:_pasifHak,...(aciklama?{ozet:'Açıklama: '+aciklama}:{})}));
    await durumTekKayit(id,{durum:'pasif',pasifTarih:Date.now()},_olay,_iade);
""")
    return s
