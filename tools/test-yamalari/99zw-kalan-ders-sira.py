"""Sınıflar → sınıf → öğrenci listesi kalan derse göre azdan çoğa sıralanır (Fatih 28 Aralık 11:00: '-1 en üstte, altında 0, sonra 1, 2, 3, 4').
Ödemeler → sınıf → öğrenci kartları da aynı sırada (Fatih 11:05); 'Ödeme bekleyen' / 'Ödeyen / diğer' ara başlıkları kalkar (sırayı bölüyordu).
Yalnız gösterim sırası. Eskisi: sınıfa eklenme sırası. Teknik adı: sort order (ascending) + tie-breaker."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

def _odeme(s):
    import re
    s, n = re.subn(r"    if\(!kapali\)\{const _bek=k=>\{if\(k\._eski\|\|k\.donduruldu\)return 1;.*\n", "    {const _s=sinifKalanSira(kayitlar,si.id);kayitlar.splice(0,kayitlar.length,..._s);}\n", s); assert n == 1, n
    s = _de(s, "  try{odemeGrupla();}catch(e){}\n", "")
    s, n = re.subn(r"// Sınıf içinde ödemesi bekleyenler üstte[^\n]*\nfunction odemeGrupla\(\)\{\n[\s\S]*?\n\}\n", "", s); assert n == 1, n
    return s

def uygula(s):
    s = _de(s, "function renderSinifDetay(siId){\n", """// Sınıf detayı + Ödemeler sınıf listesi sırası: kalan ders azdan çoğa (−2, −1, 0, 1…), eşitse ada göre; hiç ödemesi olmayan 0'ların başında; ders sayısı olmayan Tek Ders en altta (Ödemeler aramasındaki eski kayıtlar onun da altında)
function sinifKalanSira(kayitlar,siId){
  return kayitlar.map(k=>{
    if(k._eski)return{k,ad:'',n:Infinity,hic:false,eski:1};
    const og=S.ogrenciler.find(o=>o.id===k.ogrenciId)||{},h=hesaplaKayit(k.ogrenciId,siId),hak=Number(h?h.hak:k.hak)||0;
    const hic=!S.odemeler.some(o=>o.ogrenciId===k.ogrenciId&&o.sinifId===siId);
    return{k,ad:(og.ad||'')+' '+(og.soyad||''),n:k.tip!=='paket'&&!hic&&!k.donduruldu?Infinity:hak>0?(hic?0:hak):-(Number(h&&h.borc)||0),hic};
  }).sort((a,b)=>(a.n===b.n?0:a.n-b.n)||((a.eski||0)-(b.eski||0))||(b.hic-a.hic)||a.ad.localeCompare(b.ad,'tr')).map(x=>x.k);
}
function renderSinifDetay(siId){
""")
    s = _odeme(s)
    return _de(s, "const kHTML=kayitlar.length?kayitlar.map(k=>{\n    const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og||(og.durum||'aktif')==='pasif')return'';\n    const donduruldu",
        "const kHTML=kayitlar.length?sinifKalanSira(kayitlar,siId).map(k=>{\n    const og=S.ogrenciler.find(o=>o.id===k.ogrenciId);if(!og||(og.durum||'aktif')==='pasif')return'';\n    const donduruldu")
