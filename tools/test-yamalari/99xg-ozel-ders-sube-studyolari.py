"""Özel ders stüdyo seçimine şubenin kendi stüdyoları da gelir (Fatih 16 Aralık: 'özel ders oluştururken stüdyo seçimine sadece özel ders stüdyoları değil,
o şubenin sınıfları/stüdyoları da gelsin, ayrı ayrı gruplayarak; yeni doluluk takviminde işimize yarar').
Teknik adı: grouped dropdown (optgroup) / namespaced identifier.
Yorum: 'şubenin stüdyoları' = Hamburger → Yönetim → Stüdyolar'daki şube stüdyoları (`SUBE.liste[].studyolar`).
Seçici iki gruba ayrılır: 'Özel Ders Stüdyoları' (ortak liste, eski değerler) ve '<Şube> Stüdyoları' (etkin şube). Şube stüdyosu seansa 'b<id>' (örn. 'b2') olarak yazılır;
özel ders stüdyosu eskisi gibi sayı (1, 2…) kalır, böylece MEVCUT seanslar ve numaralar çakışmaz/değişmez. Çakışma denetimi, takvim süzgeci, ad/renk/kısa ad aynı mantıkla çalışır.
Şube stüdyosunu silme: o stüdyoda özel ders kaydı varsa engellenir. Veri/hesap değişmez. TR/EN/RU L3."""
E1 = """function studyoSecenekleri(ilkHepsi){
  return (ilkHepsi||'')+studyoListe().map(x=>'<option value="'+x.id+'">'+String(x.ad).replace(/</g,'&lt;')+'</option>').join('');
}"""
Y1 = """/* Şube stüdyoları (Yönetim → Stüdyolar): seansa 'b<id>' olarak yazılır, özel ders stüdyosu sayı kalır */
function subeStudyolari(){const b=studyoSube();return (b&&Array.isArray(b.studyolar)&&b.studyolar.length)?b.studyolar:[{id:1,ad:'Stüdyo 1'}];}
function subeStudyolariAktif(){return subeStudyolari().filter(x=>!x.pasif);}
function subeStudyoMu(id){return /^b\\d+$/.test(String(id));}
function subeStudyoBul(id){const n=String(id).slice(1);return subeStudyolari().find(y=>String(y.id)===n)||null;}
function studyoTumListe(){return studyoListe().concat(subeStudyolari().map(x=>({id:'b'+x.id,ad:x.ad})));}
function studyoSecenekleri(ilkHepsi){
  const esc=s=>String(s).replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const b=studyoSube();
  return (ilkHepsi||'')
    +'<optgroup label="'+esc(L3('Özel Ders Stüdyoları','Private Lesson Studios','Студии частных уроков'))+'">'+studyoListe().map(x=>'<option value="'+x.id+'">'+esc(x.ad)+'</option>').join('')+'</optgroup>'
    +'<optgroup label="'+esc((b&&b.ad?b.ad+' ':'')+L3('Stüdyoları','Studios','Студии'))+'">'+subeStudyolariAktif().map(x=>'<option value="b'+x.id+'">'+esc(x.ad)+'</option>').join('')+'</optgroup>';
}
function dpStudyoDeger(){const v=document.getElementById('dp-studyo').value;return subeStudyoMu(v)?v:parseInt(v);}"""
E2 = "function studyoAd(id){const x=studyoListe().find(y=>String(y.id)===String(id));return x?x.ad:'Stüdyo '+id;}"
Y2 = "function studyoAd(id){if(subeStudyoMu(id)){const y=subeStudyoBul(id);return y?y.ad:'Stüdyo '+String(id).slice(1);}const x=studyoListe().find(y=>String(y.id)===String(id));return x?x.ad:'Stüdyo '+id;}"
E3 = "function studyoRenk(id){const i=studyoListe().findIndex(y=>String(y.id)===String(id));return STUDYO_RENKLER[(i<0?0:i)%STUDYO_RENKLER.length];}"
Y3 = "function studyoRenk(id){let i;if(subeStudyoMu(id)){i=studyoListe().length+subeStudyolari().findIndex(y=>String(y.id)===String(id).slice(1));}else i=studyoListe().findIndex(y=>String(y.id)===String(id));return STUDYO_RENKLER[(i<0?0:i)%STUDYO_RENKLER.length];}"
E4 = "function studyoKisa(id){const ad=studyoAd(id);const m=/^Stüdyo\\s*(\\d+)$/i.exec(ad);return m?'S'+m[1]:ad.replace(/\\s+/g,'').slice(0,3);}"
Y4 = "function studyoKisa(id){const ad=studyoAd(id);const m=/^Stüdyo\\s*(\\d+)$/i.exec(ad);if(subeStudyoMu(id))return m?'B'+m[1]:ad.replace(/\\s+/g,'').slice(0,3);return m?'S'+m[1]:ad.replace(/\\s+/g,'').slice(0,3);}"
E5 = "!studyoListe().some(x=>String(x.id)===String(OT_STUDYO))"
Y5 = "!studyoTumListe().some(x=>String(x.id)===String(OT_STUDYO))"
E6 = "parseInt(document.getElementById('dp-studyo').value)"
Y6 = "dpStudyoDeger()"
E7 = """  if(STD_TASLAK.length<=1){showToast('En az bir stüdyo olmalı.','error');return;}
  STD_TASLAK.splice(i,1);studyoSayfaCiz();"""
Y7 = """  if(STD_TASLAK.length<=1){showToast('En az bir stüdyo olmalı.','error');return;}
  const hamS=(typeof S_RAW!=='undefined'&&S_RAW.ozelSeanslar)?S_RAW.ozelSeanslar:S.ozelSeanslar;
  const kullanan=hamS.filter(se=>String(se.studyo)==='b'+x.id&&(!se.subeId||se.subeId===STD_SUBE||(!STD_SUBE||STD_SUBE===subeVarsayilanId())&&!se.subeId)).length;
  if(kullanan){showToast(L3('Bu stüdyoda '+kullanan+' özel ders kaydı var, silinemez. Ad değiştirebilirsin.','This studio has '+kullanan+' private lesson records and cannot be deleted. You can rename it.','В этой студии '+kullanan+' записей частных уроков, удалить нельзя. Можно переименовать.'),'error');return;}
  STD_TASLAK.splice(i,1);studyoSayfaCiz();"""
def uygula(s):
    for e, y, n in [(E1,Y1,1),(E2,Y2,1),(E3,Y3,1),(E4,Y4,1),(E5,Y5,1),(E6,Y6,2),(E7,Y7,1)]:
        assert s.count(e) == n, (s.count(e), e[:60])
        s = s.replace(e, y)
    return s
