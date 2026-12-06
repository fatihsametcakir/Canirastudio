"""TEST-only: sınıf günü değişince geçmiş tutulur (si.gunGecmisi=[{gun:eskiGun,bitis:'YYYY-MM-DD'}]).
Kural: bitis tarihine kadarki dersler eski günde; sonraki dersler yeni günde. Yeni günün ilk dersi, bitis'ten sonraki ilk yeni gündür;
son eski ders ile AYNI HAFTAYA (Pazartesi başlangıçlı) düşerse bir sonraki haftaya kayar (aynı hafta iki ders yapılmaz).
Gün geçmişi olmayan sınıflarda hesap birebir eskisi gibidir. Canlıya alınınca bu dosya silinir, değişiklik index.html'e girer."""
import re
def uygula(s):
    def r(a,b,n=1):
        assert s.count(a)==n,(s.count(a),a[:80])
        return s.replace(a,b)
    YARD='''// ── SINIF GÜNÜ GEÇMİŞİ ─────────────────────────────────────────────────────
function _gunStr(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function sinifGunSegmentleri(si){
  const gec=(si.gunGecmisi||[]).filter(x=>x&&x.gun&&x.bitis).slice().sort((a,b)=>a.bitis.localeCompare(b.bitis));
  if(!gec.length)return null;
  const gn=g=>{const n=sinifGunNo({gun:g});return n>=0?n:1;};
  const segs=gec.map(x=>({gunNo:gn(x.gun),bitis:x.bitis,bas:null}));
  const gsn=sinifGunNo(si);segs.push({gunNo:gsn>=0?gsn:1,bitis:null,bas:null});
  const pzt=d=>{const x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return _gunStr(x);};
  for(let k=1;k<segs.length;k++){
    const pv=segs[k-1];
    const son=new Date(pv.bitis+'T00:00:00');while(son.getDay()!==pv.gunNo)son.setDate(son.getDate()-1);
    const c=new Date(pv.bitis+'T00:00:00');c.setDate(c.getDate()+1);while(c.getDay()!==segs[k].gunNo)c.setDate(c.getDate()+1);
    if(pzt(c)===pzt(son))c.setDate(c.getDate()+7); // aynı hafta ikinci ders yapılmaz
    segs[k].bas=c;
  }
  return segs;
}
// tarihStr'den itibaren (dahil) ilk ders günü
function sinifIlkDers(si,tarihStr,dersGunu){
  const p=tarihStr.split('-');const d=new Date(+p[0],+p[1]-1,+p[2]);
  const segs=sinifGunSegmentleri(si);
  if(!segs){const fark=(dersGunu-d.getDay()+7)%7;d.setDate(d.getDate()+fark);return d;}
  for(const sg of segs){
    if(sg.bitis&&tarihStr>sg.bitis)continue;
    let c=new Date(d);if(sg.bas&&c<sg.bas)c=new Date(sg.bas);
    while(c.getDay()!==sg.gunNo)c.setDate(c.getDate()+1);
    if(!sg.bitis||_gunStr(c)<=sg.bitis)return c;
  }
  return d;
}
// bir ders gününden sonraki ders günü (tatil/iptal bu fonksiyonda yok sayılır)
function sinifSonrakiDers(si,t){
  const n=new Date(t.getFullYear(),t.getMonth(),t.getDate());n.setDate(n.getDate()+7);
  const segs=sinifGunSegmentleri(si);if(!segs)return n;
  const ts=_gunStr(t);
  const k=segs.findIndex(sg=>(!sg.bitis||ts<=sg.bitis)&&(!sg.bas||t>=sg.bas));
  if(k<0)return n;
  const sg=segs[k];if(!sg.bitis||_gunStr(n)<=sg.bitis)return n;
  return segs[k+1]?new Date(segs[k+1].bas):n;
}
// O tarihte sınıfın ders günü (haftanın günü no); ders olmayan boşluk günleri için -1
function sinifGunTarihte(si,tarihStr){
  const segs=sinifGunSegmentleri(si);if(!segs)return sinifGunNo(si);
  const d=new Date(tarihStr+'T00:00:00');
  for(const sg of segs){
    if(sg.bitis&&tarihStr>sg.bitis)continue;
    if(sg.bas&&d<sg.bas)return -1;
    return sg.gunNo;
  }
  return sinifGunNo(si);
}
'''
    s=r("function sinifGunNo(si){",YARD+"function sinifGunNo(si){")
    def fonk_degistir(bas_isaret,fn):
        nonlocal s
        i=s.index(bas_isaret);j=len(s)
        for m in re.finditer(r"\n(async )?function ",s[i+10:]):
            j=i+10+m.start();break
        parca=s[i:j];yeni=fn(parca);assert yeni!=parca,bas_isaret
        s=s[:i]+yeni+s[j:]
    def adim(parca):
        # ilkDersGunu tanımları
        parca=re.sub(r"function ilkDersGunu\(tarihStr\)\{.*?\n  \}\n","function ilkDersGunu(tarihStr){return sinifIlkDers(si,tarihStr,dersGunu);}\n",parca,flags=re.S) if "function ilkDersGunu(tarihStr){\n" in parca else parca
        parca=re.sub(r"function ilkDersGunu\(tarihStr\)\{const parts.*?return t;\}","function ilkDersGunu(tarihStr){return sinifIlkDers(si,tarihStr,dersGunu);}",parca,flags=re.S)
        for v in ['t','genisBitis','tLoop','tb']:
            parca=re.sub(r"\b%s\.setDate\(%s\.getDate\(\)\+7\)"%(v,v),"%s=sinifSonrakiDers(si,%s)"%(v,v),parca)
        parca=parca.replace("const t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());","let t=new Date(bas.getFullYear(),bas.getMonth(),bas.getDate());")
        parca=parca.replace("const tLoop=new Date","let tLoop=new Date").replace("const tb=new Date","let tb=new Date")
        return parca
    for f in ["function guncelDonemOdemesiBul(","function hesaplaKayit(","function _hodAsil("]:
        fonk_degistir(f,adim)
    def zincir(parca):
        parca=parca.replace("const sonraki=()=>{const d=new Date(zincirBitis.getFullYear(),zincirBitis.getMonth(),zincirBitis.getDate());d.setDate(d.getDate()+7);while(gecersizFn(dateStrFn(d)))d.setDate(d.getDate()+7);return d;};",
          "const _si=S.siniflar.find(x=>x.id===siId);\n  const sonraki=()=>{let d=sinifSonrakiDers(_si,zincirBitis);while(gecersizFn(dateStrFn(d)))d=sinifSonrakiDers(_si,d);return d;};")
        return parca
    fonk_degistir("function zincirDonemBasi(",zincir)
    # takvim/yoklama: o tarihte ders olan sınıflar
    s=r("sinifGunNo(si)===gunNo&&sinifAcikMi(si,tarih)","sinifGunTarihte(si,tarih)===gunNo&&sinifAcikMi(si,tarih)",2)
    s=r("sinifGunNo(si)===gunNo&&sinifAcikMi(si,tarihStr)","sinifGunTarihte(si,tarihStr)===gunNo&&sinifAcikMi(si,tarihStr)")
    # kayıt: gün değişince geçmiş
    s=r("      const farklar=eski?sinifFarklar(eski,data):[];","      if(eski&&eski.gun&&data.gun&&eski.gun!==data.gun)data.gunGecmisi=[...(eski.gunGecmisi||[]),{gun:eski.gun,bitis:bugunTarih()}]; // ders günü geçmişi: bu tarihe kadar eski günde\n      const farklar=eski?sinifFarklar(eski,data):[];")
    return s
