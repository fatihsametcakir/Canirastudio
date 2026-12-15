"""Ana Sayfa çizimi veri büyüdükçe katlanarak yavaşlıyordu (Fatih 16 Aralık: çok şube/stüdyo/eğitmen ölçeği; yük testi:
bugünkü veride ≈0,3–0,8 sn, 5 katında 2,4–9,5 sn). Asıl yük: dönem hesabı (sinifDonemIndex / sinifDonemBaslangic) her çağrıda
tarih metnini yeniden çözüp (new Date) ve eski sınıflarda tüm ödemeleri tarıyordu; gelir/hak ediş döngüleri bunu yüz binlerce kez çağırıyor.
Çözüm (memoization / render-scoped cache): (1) 'öğrenci+sınıf ödemeleri' ve 'sınıfın en eski ödeme tarihi' dizinleri YALNIZCA bir çizim (render*)
sürerken önbelleğe alınır; çizim bitince silinir (çizim salt okunur olduğundan bayat veri olamaz; kayıt/işlem akışları eski yoldan çalışır).
(2) Tarih metni → milisaniye çevirisi saf işlev olduğundan kalıcı saklanır (en çok 6000 kayıt). Hesabın SONUCU aynı; yalnızca hız.
Hak/ödeme/gelir hesabı değişmez (kırmızı çizgi korunur)."""
ESKI_BAS = """function sinifDonemBaslangic(si){
  if(si.donemBaslangic)return si.donemBaslangic;
  // Alan boşsa (eski sınıflar), sabit bir tarihe ihtiyaç var — her seferinde
  // "bugün" kullanırsak dönemler her gün kayar. Onun yerine o sınıfın en eski
  // ödeme tarihini kullanıyoruz; hiç ödeme yoksa bugünün tarihine düşüyoruz.
  const ods=S.odemeler.filter(o=>o.sinifId===si.id&&o.tarih);
  if(ods.length){
    return ods.reduce((min,o)=>o.tarih<min?o.tarih:min,ods[0].tarih);
  }
  return bugunTarih();
}
function sinifDonemIndex(si,tarihStr){
  const bas=new Date(sinifDonemBaslangic(si)+'T00:00:00');
  const t=new Date(tarihStr+'T00:00:00');
  const gunFarki=Math.floor((t-bas)/864e5);
  return Math.floor(gunFarki/DONEM_GUN);
}"""
YENI_BAS = """var _RD=0,_ODX=null,_ODX_ARR=null,_ODX_LEN=-1,_SDB_MAP=null;
function _rdAc(){_RD++;}
function _rdKapat(){if(--_RD<=0){_RD=0;_ODX=null;_ODX_ARR=null;_SDB_MAP=null;}}
// Bir öğrencinin bir sınıftaki ödemeleri (S.odemeler sırasıyla). Çizim sürerken dizinden, aksi halde eski yoldan.
function odemelerOgSinif(ogId,siId){
  if(_RD>0){
    const A=S.odemeler||[];
    if(_ODX===null||_ODX_ARR!==A||_ODX_LEN!==A.length){
      const m=new Map();
      for(let i=0;i<A.length;i++){const o=A[i],k=o.ogrenciId+'\\u0001'+o.sinifId,g=m.get(k);if(g)g.push(o);else m.set(k,[o]);}
      _ODX=m;_ODX_ARR=A;_ODX_LEN=A.length;
    }
    const g=_ODX.get(ogId+'\\u0001'+siId);return g?g.slice():[];
  }
  return S.odemeler.filter(o=>o.ogrenciId===ogId&&o.sinifId===siId);
}
function sinifDonemBaslangic(si){
  if(si.donemBaslangic)return si.donemBaslangic;
  // Alan boşsa (eski sınıflar), sabit bir tarihe ihtiyaç var — her seferinde
  // "bugün" kullanırsak dönemler her gün kayar. Onun yerine o sınıfın en eski
  // ödeme tarihini kullanıyoruz; hiç ödeme yoksa bugünün tarihine düşüyoruz.
  if(_RD>0){
    if(!_SDB_MAP){
      const m=new Map();
      (S.odemeler||[]).forEach(o=>{if(o.sinifId&&o.tarih){const c=m.get(o.sinifId);if(c===undefined||o.tarih<c)m.set(o.sinifId,o.tarih);}});
      _SDB_MAP=m;
    }
    const en=_SDB_MAP.get(si.id);
    if(en!==undefined)return en;
    return bugunTarih();
  }
  const ods=S.odemeler.filter(o=>o.sinifId===si.id&&o.tarih);
  if(ods.length){
    return ods.reduce((min,o)=>o.tarih<min?o.tarih:min,ods[0].tarih);
  }
  return bugunTarih();
}
const _TMS=new Map();
function _tarihMs(str){ // 'YYYY-AA-GG' → yerel gece yarısı (ms); saf işlev, kalıcı önbellek
  let v=_TMS.get(str);
  if(v===undefined){v=new Date(str+'T00:00:00').getTime();if(_TMS.size>6000)_TMS.clear();_TMS.set(str,v);}
  return v;
}
function sinifDonemIndex(si,tarihStr){
  const bas=_tarihMs(sinifDonemBaslangic(si));
  const t=_tarihMs(tarihStr);
  const gunFarki=Math.floor((t-bas)/864e5);
  return Math.floor(gunFarki/DONEM_GUN);
}"""
DEGIS = [  # (eski, yeni) — salt okunur hesap döngülerindeki 'öğrenci+sınıf ödemeleri' süzmeleri
    ("S.odemeler.filter(o=>o.ogrenciId===ogId&&o.sinifId===siId)", "odemelerOgSinif(ogId,siId)"),
    ("S.odemeler.filter(o=>o.ogrenciId===ogId&&o.sinifId===si.id)", "odemelerOgSinif(ogId,si.id)"),
]
WRAP = r"""<script>
/* Çizim sırasında dönem/ödeme dizinleri önbelleğe alınır (99xb): tüm render* işlevleri sarılır, derinlik sayacı bitince önbellek silinir */
(function(){
  Object.getOwnPropertyNames(window).forEach(function(n){
    if(!/^render[A-Z]/.test(n))return;
    var f=window[n];if(typeof f!=='function'||f.__rd)return;
    var w=function(){_rdAc();try{return f.apply(this,arguments);}finally{_rdKapat();}};
    w.__rd=1;try{Object.defineProperty(w,'name',{value:n});}catch(e){}
    window[n]=w;
  });
})();
</script>
"""
def uygula(s):
    assert s.count(ESKI_BAS) == 1, '99xb: sinifDonemBaslangic/sinifDonemIndex bulunamadı'
    # ÖNCE süzmeler değiştirilir, SONRA yeni işlevler eklenir (yeni işlevin kendi geri dönüş satırı özyinelemeye dönmesin)
    for e, y in DEGIS:
        assert s.count(e) >= 1, '99xb: bulunamadı: ' + e
        s = s.replace(e, y)
    s = s.replace(ESKI_BAS, YENI_BAS)
    # ogSiOd yardımcısı da aynı dizini kullanır (tanım satırı yukarıdaki değiştirmeyle zaten dönüştü)
    i = s.rfind('</body>')
    assert i > 0, '99xb: </body> bulunamadı'
    return s[:i] + WRAP + s[i:]
