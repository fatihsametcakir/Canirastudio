"""PRATİK KİRASI CUMARTESİ CUMARTESİ BÖLÜNÜR (Fatih 26 Aralık 13:02/13:06; HAK EDİŞ KURALI, öğrenci haklarına dokunmaz):
her Cumartesinin kirası yalnız o gün açık olan sınıflara eşit bölünür; hem ay kasasında hem 4 haftalık dönemde.
Ödendi işaretli dönemler (PRATIK_CMT_ZAMAN'dan önce işaretlenmiş) ve asistanı olmayan sınıfların bitmiş dönemleri eski hesapla kalır.
CANLIYA ALIRKEN: PRATIK_CMT_ZAMAN = canlıya alma anı yapılır (arada canlıda eski tutarla ödenen dönemler fark vermesin).
Teknik adı: activity-based cost allocation, grandfathering."""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (eski[:90], s.count(eski))
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, """// Tutarı açık kalınan gün oranında sınıflara paylaştırır""", """// ── Cumartesi pratik kirası: her Cumartesinin kirası yalnız o gün AÇIK olan sınıflara eşit bölünür (Fatih 26 Aralık 2026) ──
const PRATIK_CMT_ZAMAN=new Date('2026-12-26T13:06:00+03:00').getTime();
// [{n: o gün açık sınıf sayısı, ben: bu sınıf o gün açık mı}] — pratik yapılmayan Cumartesiler hariç
function pratikCumartesileri(si,bas,bit){
  const L=[],d=new Date(bas);
  for(;d<=bit;d.setDate(d.getDate()+1)){
    if(d.getDay()!==6||!pratikCumartesiSayisi(d,d))continue;
    const g=new Date(d.getFullYear(),d.getMonth(),d.getDate()),acik=S.siniflar.filter(c=>sinifAcikGun(c,g,g)>0);
    L.push({n:acik.length,ben:acik.some(c=>c.id===si.id)});
  }
  return L;
}
// Bu sınıfın [bas,bit] aralığındaki payı. Kuruş yuvarlaması toplamı bozmaz: artan liralar küsuratı büyük sınıflara yazılır
function pratikCmtPay(si,bas,bit,cmtTutar){
  const say=S.siniflar.map(c=>({id:c.id,p:0}));let top=0;
  for(const d=new Date(bas);d<=bit;d.setDate(d.getDate()+1)){
    if(d.getDay()!==6||!pratikCumartesiSayisi(d,d))continue;
    const g=new Date(d.getFullYear(),d.getMonth(),d.getDate()),ac=say.filter((x,i)=>sinifAcikGun(S.siniflar[i],g,g)>0);
    if(!ac.length)continue;top+=cmtTutar;ac.forEach(x=>{x.p+=cmtTutar/ac.length;});
  }
  let kal=Math.round(top);say.forEach(x=>{x.t=Math.floor(x.p+1e-6);x.f=x.p-x.t;kal-=x.t;});
  say.slice().sort((a,b)=>b.f-a.f).slice(0,Math.max(0,kal)).forEach(x=>x.t++);
  const m=say.find(x=>x.id===si.id);return m?m.t:0;
}
// Dönem eski hesapla mı kalır: kural gelmeden ödenmiş, ya da asistanı olmayan sınıfın kuraldan önce bitmiş dönemi
function pratikEskiKural(si,idx,bit){
  const o=(GIDER_AYARLARI&&GIDER_AYARLARI.egOdemeler)||{},on=si.id+'|'+idx+'|';
  if(Object.keys(o).some(k=>k.startsWith(on)&&o[k]&&Number(o[k])<PRATIK_CMT_ZAMAN))return true;
  const e1=S.egitmenler.find(e=>e.id===si.egitmenId),e2=S.egitmenler.find(e=>e.id===si.egitmen2Id);
  return !((e1&&!e1.basEgitmen)||(e2&&!e2.basEgitmen&&(si.asistan2Pct||0)>0))&&bit.getTime()+86400000<=PRATIK_CMT_ZAMAN;
}
// Tutarı açık kalınan gün oranında sınıflara paylaştırır""")
    s = _de(s, "if(pratikBol)pp=bolunmusPay(si_,aBas,aBit,pratikToplam)||0;", "if(pratikBol)pp=pratikCmtPay(si_,aBas,aBit,pratikToplam/pratikCumartesiSayisi(aBas,aBit));")
    s = _de(s, "  if(donemBasStr>=BOL_YENI_BASLANGIC)pratikPay=", "  if(!pratikEskiKural(si,donemIdx,donemAralik.bitis))pratikPay=pratikBolunurMu(donemBasStr)?pratikCmtPay(si,donemAralik.bas,donemAralik.bitis,(pratikBilgi.saat||0)*(pratikBilgi.saatlikUcret||0)):0;\n  else if(donemBasStr>=BOL_YENI_BASLANGIC)pratikPay=")
    s = _de(s, "  // öncesi eski mantık: aktif sınıf sayısına eşit bölünür.", "  // öncesi eski mantık: aktif sınıf sayısına eşit bölünür. Bu ikisi artık yalnız eski kuralla kapanmış dönemler içindir (pratikEskiKural).")
    s = _de(s, "  if(!(toplam>0)||!(pay>0))return '';\n", """  if(!(toplam>0)||!(pay>0))return '';
  { // '(3 Cumartesi × 8.400 ÷ 6 sınıf + 1 Cumartesi × 8.400 ÷ 7 sınıf)'
    const L=pratikCumartesileri(si,bas,bit),c=toplam/(L.length||1),g=[];
    L.filter(x=>x.ben).forEach(x=>{const q=g.find(y=>y.n===x.n);if(q)q.k++;else g.push({n:x.n,k:1});});
    if(g.length&&tut(g.reduce((a,x)=>a+x.k*c/x.n,0)))return ' <small style="white-space:normal;">('+g.map((x,i)=>'<span style="white-space:nowrap;">'+(i?'+ ':'')+x.k+' '+L3('Cumartesi',x.k===1?'Saturday':'Saturdays','суб.')+' × '+f(Math.round(c))+' ÷ '+x.n+' '+L3('sınıf',x.n===1?'class':'classes','гр.')+(i===g.length-1?')':'')+'</span>').join(' ')+'</small>';
  }
""")
    s = _de(s, "tutar aktif tüm grup sınıfları arasında eşit bölünüp, kira gibi", "her Cumartesinin tutarı o gün açık olan grup sınıflarına eşit bölünüp, kira gibi")
    s = _de(s, "the amount is split equally among all active group classes and deducted", "each Saturday\\'s amount is split equally among the group classes open that day and deducted")
    s = _de(s, "сумма делится поровну между всеми активными группами и вычитается", "сумма каждой субботы делится поровну между группами, открытыми в этот день, и вычитается")
    # 'Sınıflara bölünsün' açıklaması: pratikte gün oranı değil Cumartesi
    eski = "İşaretliyse aktif sınıflara, açık kaldıkları gün oranında paylaştırılır; sınıfın kârından ve asistan payından düşer. İşaretli değilse yalnızca toplam gelirden düşer. Aralık 2026 ve sonrası için geçerlidir."
    yeni = "İşaretliyse her Cumartesinin kirası o gün açık olan sınıflara eşit bölünür; sınıfın kârından ve asistan payından düşer. İşaretli değilse yalnızca toplam gelirden düşer."
    i = s.index('id="pk-bol"'); j = s.index(eski, i); assert j - i < 200
    s = s[:j] + yeni + s[j + len(eski):]
    k = s.index("[`" + eski + "`,")
    s = s[:k] + "[`" + yeni + "`,`If checked, each Saturday's rent is split equally among the classes open that day and deducted from the class profit and the assistant share. If unchecked, it is deducted only from total income.`,`Если отмечено, аренда каждой субботы делится поровну между группами, открытыми в этот день, и вычитается из прибыли группы и доли ассистента. Если нет, вычитается только из общего дохода.`],\n" + s[k:]
    return s
