"""Sınıfın ders günü sonradan değiştiyse eğitmen ödeme dönemi yeni güne kayar (Fatih 24 Aralık 00:27-00:32; hak ediş kuralı, önce test).

Sınıf belgesinde `donemGunKayma:['YYYY-MM-DD', …]` = yeni gündeki İLK ders tarihi (birden çok değişiklik olabilir). O tarihten sonra
başlayan ilk dönemden itibaren her dönem, aynı takvim haftasındaki yeni ders gününde başlar (eg* işlevleri). Alan yoksa hesap birebir eski.
KIRMIZI ÇİZGİ: öğrenci tarafı (hesaplaKayit, dönem kartları, dN ayları) sinifDonemIndex/sinifDonemAraligi'nı aynen kullanır, bu alanı okumaz.
`gunGecmisi`ne yazılmaz: onu öğrenci ders zinciri okuyor, geriye dönük yazmak hakları değiştirirdi.
Canlıya alırken: tools/hesap-uret.js'te sinifGuncelDonemIndex/sinifDonemAraligi -> egGuncelDonemIndex/egDonemAraligi (kok + gelirHesapla), hesap.js yeniden üretilir.
"""
import re


def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)


def _icinde(s, bas, degisim):
    """bas ile başlayan işlevin gövdesinde (bir sonraki satır başı '}' e kadar) ad değiştirir."""
    assert s.count(bas) == 1, (s.count(bas), bas)
    i = s.index(bas); j = s.index('\n}\n', i); g = s[i:j]
    for a, b in degisim:
        assert a in g, (bas, a)
        g = g.replace(a, b)
    return s[:i] + g + s[j:]


def uygula(s):
    s = _de(s, "function sinifDonemAraligi(si,idx){", """// ── Ders günü değişen sınıfta EĞİTMEN dönemi ──: yeni gündeki ilk ders (donemGunKayma) sonrasındaki dönemler, aynı takvim haftasında yeni günde başlar.
// Öğrenci hesapları bunu kullanmaz (sinifDonemIndex / sinifDonemAraligi aynen).
function egDonemBas(si,idx){
  const b=sinifDonemAraligi(si,idx).bas,L=(si.donemGunKayma||[]).filter(Boolean).slice().sort();
  if(idx<1)return b;
  for(let i=L.length-1;i>=0;i--){
    const g=new Date(L[i]+'T00:00:00'),y=new Date(b);
    y.setDate(y.getDate()-(y.getDay()+6)%7+(g.getDay()+6)%7);
    if(y>=g)return y;
  }
  return b;
}
function egDonemAraligi(si,idx){
  if(!(si.donemGunKayma||[]).length)return sinifDonemAraligi(si,idx);
  const bitis=egDonemBas(si,idx+1);bitis.setDate(bitis.getDate()-1);
  return{bas:egDonemBas(si,idx),bitis};
}
function egDonemIndex(si,tarihStr){
  const i=sinifDonemIndex(si,tarihStr);
  if(i<0||!(si.donemGunKayma||[]).length)return i;
  const t=_tarihMs(tarihStr);
  if(t<egDonemBas(si,i).getTime())return i-1;
  return t>=egDonemBas(si,i+1).getTime()?i+1:i;
}
function egGuncelDonemIndex(si){return egDonemIndex(si,bugunTarih());}
function sinifDonemAraligi(si,idx){""")
    I, A, G = ('sinifDonemIndex(', 'egDonemIndex('), ('sinifDonemAraligi(', 'egDonemAraligi('), ('sinifGuncelDonemIndex(', 'egGuncelDonemIndex(')
    for bas, d in [
        ('function sinifIadeEtkisiDonem(si,donemIdx){', [I]),
        ('function sinifGelirDonemProrated(si,donemIdx){', [I]),
        ('function sinifAsistanOdemeleriAyda(si,ay,aktifSay){', [I, A]),
        ('function egDonemBlokHtml(si,ay){', [I]),
        ('function asistanBirikenHtml(){', [G]),
        ('function odemeOnarimEtki(sinifId,seciliIdSet){', [G]),
        ('function giderSinifDonemIdx(si){', [G, I, A]),
        ('function sinifDonemPayHesapla(si,donemIdx,aktifSinifSayisi){', [A]),
        ('function egOdemeBekleyenler(){', [G]),
    ]:
        s = _icinde(s, bas, d)
    # ── form ──
    s = _de(s, """  <div class="field"><label data-i18n="x_acilis">Açılış Tarihi</label>""", """  <div class="field" id="si-kayma-alan" style="display:none;"><label>Yeni Gündeki İlk Ders</label><input id="si-kayma" type="date"/>
    <div style="font-size:11px;color:var(--text3);margin-top:4px;">Sınıfın ders günü sonradan değiştiyse yeni günde yapılan ilk dersin tarihi. Eğitmen ödeme dönemi bundan sonra yeni güne göre başlar. Öğrencilerin ders hakları değişmez.</div>
  </div>
  <div class="field"><label data-i18n="x_acilis">Açılış Tarihi</label>""")
    s = _de(s, "  guncelleSinifAlani();\n  guncelleSinif2Alani();\n  openModal('m-sinif');", """  kaymaFormKur(id?S.siniflar.find(s=>s.id===id):null);
  guncelleSinifAlani();
  guncelleSinif2Alani();
  openModal('m-sinif');""")
    s = _de(s, "async function saveSinif(){", """// 'Yeni Gündeki İlk Ders' alanı: yalnızca düzenlemede; formda gün değiştirilince yeni gündeki ilk ders kendiliğinden yazılır
function kaymaFormKur(si){
  const al=document.getElementById('si-kayma-alan'),el=document.getElementById('si-kayma'),g=document.getElementById('si-gun');
  const son=si?((si.donemGunKayma||[]).slice(-1)[0]||''):'';
  el.value=son;al.style.display=si?'':'none';
  g.onchange=!si?null:()=>{
    if(!g.value||g.value===si.gun){el.value=son;return;}
    const sg=sinifGunSegmentleri({gun:g.value,gunGecmisi:[...(si.gunGecmisi||[]),{gun:si.gun,bitis:bugunTarih()}]});
    el.value=_gunStr(sg[sg.length-1].bas);
  };
}
// Formdaki tarihe göre yeni liste; hatalıysa {hata}
function kaymaFormOku(si,gun){
  const v=document.getElementById('si-kayma').value,L=(si.donemGunKayma||[]).slice(),son=L[L.length-1]||'';
  if(gun!==si.gun){if(!v||v===son)return{liste:L};}
  else{if(v===son)return{liste:L};L.pop();if(!v)return{liste:L};}
  if(new Date(v+'T00:00:00').getDay()!==sinifGunNo({gun}))return{hata:L3('Bu tarih sınıfın ders gününe denk gelmiyor','This date is not the class day','Эта дата не совпадает с днём занятий')};
  if(v<=sinifDonemBaslangic(si)||(L.length&&v<=L[L.length-1]))return{hata:L3('Tarih dönem başlangıcından sonra olmalı','The date must be after the period start','Дата должна быть позже начала периода')};
  L.push(v);return{liste:L};
}
async function saveSinif(){""")
    s = _de(s, "      const farklar=eski?sinifFarklar(", """      if(eski){
        const _k=kaymaFormOku(eski,data.gun);
        if(_k.hata){btn.disabled=false;setSyncing(false);eksikGoster('m-sinif',['si-kayma'],_k.hata);return;}
        if(String(_k.liste)!==String(eski.donemGunKayma||[]))data.donemGunKayma=_k.liste;
      }
      const farklar=eski?sinifFarklar(""")
    s = _de(s, "['acilisTarihi','Açılış tarihi',v=>v?formatDate(v):'—']];", "['acilisTarihi','Açılış tarihi',v=>v?formatDate(v):'—'],['donemGunKayma','Yeni gündeki ilk ders',v=>v&&v.length?formatDate(v[v.length-1]):'—']];")
    s = _de(s, "  for(const [k,ad,f] of SINIF_ALAN){", "  for(const [k,ad,f] of SINIF_ALAN){if(k==='donemGunKayma'&&!(k in yeni))continue;")
    s = _de(s, "    {key:'gun',olay:'gun_degisti',fmt:v=>v},", "    {key:'gun',olay:'gun_degisti',fmt:v=>v},\n    {key:'donemGunKayma',olay:'donem_kayma',fmt:v=>v&&v.length?formatDate(v[v.length-1]):'—'},")
    s = _de(s, "    if(String(eskiDeger)===String(yeniDeger))continue;\n    await sinifOlayEkle(", "    if(String(eskiDeger)===String(yeniDeger)||(a.key==='donemGunKayma'&&!('donemGunKayma' in yeni)))continue;\n    await sinifOlayEkle(")
    s = _de(s, "    saat_degisti:{ikon:'🕐',", "    donem_kayma:{ikon:'📅',renk:'var(--purple)',metin:L3('Yeni gündeki ilk ders (eğitmen dönemi)','First lesson on the new day (instructor period)','Первый урок в новый день (период педагога)')},\n    saat_degisti:{ikon:'🕐',")
    s = _de(s, "const TX_EKSTRA=[\n", """const TX_EKSTRA=[
[`Yeni Gündeki İlk Ders`,`First Lesson On New Day`,`Первый урок в новый день`],
[`Yeni gündeki ilk ders`,`First lesson on new day`,`Первый урок в новый день`],
[`Sınıfın ders günü sonradan değiştiyse yeni günde yapılan ilk dersin tarihi. Eğitmen ödeme dönemi bundan sonra yeni güne göre başlar. Öğrencilerin ders hakları değişmez.`,`If the class day changed later, the date of the first lesson on the new day. Instructor payment periods then start on the new day. Students' lesson credits do not change.`,`Если день занятий изменился, дата первого урока в новый день. Далее периоды оплаты педагога начинаются с нового дня. Остаток уроков учеников не меняется.`],
""")
    return s
