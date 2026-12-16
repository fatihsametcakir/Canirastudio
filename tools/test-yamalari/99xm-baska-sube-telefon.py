"""Başka şubedeki öğrenci uyarısı (Fatih 16 Aralık 21:13; teknik adı: duplicate detection / contextual error message):
Aynı telefon ya da ad soyad başka şubedeki bir öğrencide varsa uyarı artık hangi şubede olduğunu söyler: 'Bu numara "Ali Veli" adına kayıtlı (başka şubede: Ataşehir).'
(önceden telefon uyarısında şube bilgisi hiç yoktu, ad soyad uyarısında yalnızca '(başka şubede)' yazıyordu). Kayıt formundan gelen başvuruyu öğrenci yaparken de
(`kayitBasvuruEkle`) kontrol artık TÜM şubelerin öğrencilerine bakar (önceden yalnızca etkin şubenin öğrencileri, yani başka şubedeki aynı kişi sessizce ikinci kez eklenebilirdi). Kural değişmedi: ikinci öğrenci yine engellenir."""
H = """function ogBaskaSubeNot(o){
  try{
    if(!subeAktifMi()||!o||S.ogrenciler.some(x=>x.id===o.id))return '';
    const ids=Array.isArray(o.subeIds)&&o.subeIds.length?o.subeIds:[subeVarsayilanId()];
    if(ids.includes(SUBE.aktif))return '';
    const ad=ids.map(id=>(SUBE.liste.find(b=>b.id===id)||{}).ad).filter(Boolean).join(', ');
    return ' ('+L3('başka şubede','at another branch','в другом филиале')+(ad?': '+ad:'')+')';
  }catch(e){return '';}
}
"""
R = [
 ("""if(t)return engel('Bu numara "'+t.ad+' '+(t.soyad||'')+'" adına kayıtlı. Aynı numarayla ikinci öğrenci olamaz.');""",
  """if(t)return engel('Bu numara "'+t.ad+' '+(t.soyad||'')+'" adına kayıtlı'+ogBaskaSubeNot(t)+'. Aynı numarayla ikinci öğrenci olamaz.');"""),
 ("""((a.subeIds&&SUBE.aktif&&!a.subeIds.includes(SUBE.aktif))?' (başka şubede)':'')""","""ogBaskaSubeNot(a)"""),
 ("""const adSoyad=S.ogrenciler.find(x=>(x.ad||'').toLowerCase()===(o.ad||'').toLowerCase()""","""const adSoyad=(S_RAW.ogrenciler||S.ogrenciler).find(x=>(x.ad||'').toLowerCase()===(o.ad||'').toLowerCase()"""),
 ("""showToast('"'+o.ad+' '+o.soyad+'" adında öğrenci zaten var.','error');return;}""","""showToast('"'+o.ad+' '+o.soyad+'" adında öğrenci zaten var'+ogBaskaSubeNot(adSoyad)+'.','error');return;}"""),
 ("""const telEsles=tel&&S.ogrenciler.find(x=>x.tel&&telNormalizeEt(x.tel)===tel);""","""const telEsles=tel&&(S_RAW.ogrenciler||S.ogrenciler).find(x=>x.tel&&telNormalizeEt(x.tel)===tel);"""),
 ("""showToast('Bu numara "'+telEsles.ad+' '+(telEsles.soyad||'')+'" adına kayıtlı.','error');return;}""","""showToast('Bu numara "'+telEsles.ad+' '+(telEsles.soyad||'')+'" adına kayıtlı'+ogBaskaSubeNot(telEsles)+'.','error');return;}"""),
]
ANCHOR = "function kayitLinkKopyala(kod){"
def uygula(s):
    for a,b in R:
        assert s.count(a)==1,a[:70]
        s=s.replace(a,b)
    assert s.count(ANCHOR)==1 and 'function ogBaskaSubeNot' not in s
    return s.replace(ANCHOR,H+ANCHOR)
