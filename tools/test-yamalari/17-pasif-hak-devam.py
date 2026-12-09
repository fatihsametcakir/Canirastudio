"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): ÖDEME/HAK KURALI — pasife alınan öğrencinin ders hakkı pasif süresince DONAR.
Pasife alma günü ile aktife alma günü arasındaki ders günleri ne hak düşer ne gecikme (−N) sayılır: öğrenci −1 ile pasife alındıysa aktife alınca −1'den devam eder;
sonra ödeme alınırsa paket, geçen dersi kapsayacak şekilde önceki paketin bitişinden sürer (4 ders paketi, 1 geçen → 3 kalır). Pasifken geçen günler 28 gün boşluk kuralına da sayılmaz.
Aralık = öğrenci geçmişindeki 'pasif' → 'aktif' olayları (ek veri tutulmaz). KIRMIZI ÇİZGİ: yalnızca pasif aralığı PASIF_KURAL_TARIHI (2026-12-10) ve sonrasında kapanan ya da hâlâ açık (şu an pasif) olanlara uygulanır;
daha önce aktife alınmış öğrencilerin şu anki hakları DEĞİŞMEZ. Hesaplar: hesaplaKayit (hak/borç/bitiş) ve ders tarihleri (hakediş dönemleri) aynı kuralı kullanır."""
def rep(s, a, b, n=1):
    assert s.count(a) == n, (s.count(a), a[:80]); return s.replace(a, b)

HELP = r'''// Pasif süresince hak donar (bkz. 17-pasif-hak-devam): öğrenci geçmişindeki pasif→aktif aralıkları. Yalnızca KURAL_TARIHI ve sonrasında kapanan ya da hâlâ açık aralıklar.
const PASIF_KURAL_TARIHI='2026-12-10';
function ogrenciPasifAraliklari(ogId){
  const og=(S.ogrenciler||[]).find(x=>x.id===ogId);if(!og)return[];
  const ds=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
  const ev=(S.ogrenciGecmisi||[]).filter(g=>g.ogrenciId===ogId&&(g.olay==='pasif'||g.olay==='aktif')&&g.tarih)
    .sort((a,b)=>a.tarih.localeCompare(b.tarih)||(a.olusturma||0)-(b.olusturma||0));
  const ar=[];let acik=null;
  ev.forEach(g=>{if(g.olay==='pasif'){if(acik==null)acik=g.tarih;}else if(acik!=null){ar.push([acik,g.tarih]);acik=null;}});
  if((og.durum||'aktif')==='pasif'){
    if(acik==null&&og.pasifTarih)acik=ds(new Date(og.pasifTarih));
    if(acik!=null){const y=simdikiZaman();y.setHours(0,0,0,0);y.setDate(y.getDate()+1);ar.push([acik,ds(y)]);}
  }
  return ar.filter(a=>a[1]>=PASIF_KURAL_TARIHI);
}
'''

def uygula(s):
    s = rep(s, "function ogrenciDonukAraliklariniHesapla(ogId,siId){", HELP + "function ogrenciDonukAraliklariniHesapla(ogId,siId){")
    # zincirDonemBasi: pasif aralıkları 'ara' ve 28 gün kuralında dikkate al
    s = rep(s, "function zincirDonemBasi(od,zincirBitis,odemeIlkDers,ogId,siId,gecersizFn,dateStrFn){",
               "function zincirDonemBasi(od,zincirBitis,odemeIlkDers,ogId,siId,gecersizFn,dateStrFn,pasifAr){")
    s = rep(s, "  if(Math.round((odemeIlkDers-sn)/86400000)>28)return odemeIlkDers;\n",
               "  let _pg=0;if(pasifAr&&pasifAr.length){for(let d=new Date(sn.getFullYear(),sn.getMonth(),sn.getDate());d<odemeIlkDers;d.setDate(d.getDate()+1)){if(tarihDondurulmusMu(pasifAr,dateStrFn(d)))_pg++;}} // pasifken geçen günler boşluğa sayılmaz\n"
               "  if(Math.round((odemeIlkDers-sn)/86400000)-_pg>28)return odemeIlkDers;\n")
    s = rep(s, "e.tarih&&e.tarih>bas&&e.tarih<=son&&(e.olay==='pasif'||((e.olay==='cikis'||e.olay==='giris')&&e.sinifId===siId)));",
               "e.tarih&&e.tarih>bas&&e.tarih<=son&&((e.olay==='pasif'&&!(pasifAr&&pasifAr.some(a=>a[0]===e.tarih)))||((e.olay==='cikis'||e.olay==='giris')&&e.sinifId===siId)));")
    # hesaplaKayit + ders tarihleri: pasif aralıkları geçersiz gün
    s = rep(s, "  const donukAraliklari=ogrenciDonukAraliklariniHesapla(ogId,siId);\n",
               "  const donukAraliklari=ogrenciDonukAraliklariniHesapla(ogId,siId);\n  const pasifAr=ogrenciPasifAraliklari(ogId);\n", 2)
    s = rep(s, "function gecersiz(tarihStr){return tatilSet.has(tarihStr)||tarihDondurulmusMu(donukAraliklari,tarihStr);}",
               "function gecersiz(tarihStr){return tatilSet.has(tarihStr)||tarihDondurulmusMu(donukAraliklari,tarihStr)||tarihDondurulmusMu(pasifAr,tarihStr);}", 2)
    s = rep(s, "ogId,siId,gecersiz,dateStr);", "ogId,siId,gecersiz,dateStr,pasifAr);", 2)
    return s
