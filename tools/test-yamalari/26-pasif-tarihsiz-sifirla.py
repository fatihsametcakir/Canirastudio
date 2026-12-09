"""YALNIZCA TEST (ÖDEME/HAK KURALI, Fatih onaylayınca index.html'e taşınır): pasife alınma tarihi KAYITLI OLMAYAN (eski) pasif öğrenci aktife alınınca gecikmesi sıfırlanır.
Tarih yoksa başlangıç tahmini = son ödeme tarihi + 28 gün (en geç bugün−28; tahmin bugün−28'den yeniyse ya da ödeme yoksa kural UYGULANMAZ).
Tahmin edilen aralık 'uzun pasif' sayılır: aktife alınca eksi dersler 0, sonraki ödeme kendi tarihinden başlar (zincirDonemBasi). Tarihi bilinen pasifler ve aktif öğrenciler değişmez."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)

def uygula(s):
    s = rep(s, "function ogrenciPasifAraliklari(ogId){",
"""function pasifBaslangicTahmin(og){ // pasife alınma tarihi kayıtlı olmayan eski pasif: son ödeme + 28 gün (en geç bugün−28), yoksa null
  const ds=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
  const ts=(S.odemeler||[]).filter(o=>o.ogrenciId===og.id&&o.tarih).map(o=>String(o.tarih).slice(0,10)).sort();
  if(!ts.length)return null;
  const d=new Date(ts[ts.length-1]+'T00:00:00');d.setDate(d.getDate()+28);
  const lim=simdikiZaman();lim.setHours(0,0,0,0);lim.setDate(lim.getDate()-28);
  const e=ds(d);return e<=ds(lim)?e:null;
}
function ogrenciPasifAraliklari(ogId){""")
    s = rep(s, "    if(acik!=null){const y=simdikiZaman();y.setHours(0,0,0,0);y.setDate(y.getDate()+1);ar.push([acik,ds(y)]);}",
"""    let bil=false;if(acik==null&&!ev.some(g=>g.olay==='pasif')){const t=pasifBaslangicTahmin(og);if(t){acik=t;bil=true;}}
    if(acik!=null){const y=simdikiZaman();y.setHours(0,0,0,0);y.setDate(y.getDate()+1);ar.push(bil?[acik,ds(y),true]:[acik,ds(y)]);}""")
    s = rep(s, "pasifAr.some(a=>pasifUzunMu(a)&&a[0]>_zb&&_od>=a[1])", "pasifAr.some(a=>pasifUzunMu(a)&&(a[0]>_zb||a[2])&&_od>=a[1])")
    s = rep(s, "        if(!ev&&pt)_gec.push({id:'_gec1',ogrenciId:o.id,olay:'pasif',tarih:pt});",
"        if(!ev&&pt)_gec.push({id:'_gec1',ogrenciId:o.id,olay:'pasif',tarih:pt});\n        if(!ev&&!pt){const _t=pasifBaslangicTahmin(o);if(_t)_gec.push({id:'_gec1',ogrenciId:o.id,olay:'pasif',tarih:_t});}")
    s = rep(s, "ev.forEach(g=>{if(g.olay==='pasif'){if(acik==null)acik=g.tarih;}else if(acik!=null){ar.push([acik,g.tarih]);acik=null;}});",
"let _bilK=false;const _pasifOlay=ev.some(g=>g.olay==='pasif');\n  ev.forEach(g=>{if(g.olay==='pasif'){if(acik==null)acik=g.tarih;}else if(acik!=null){ar.push([acik,g.tarih]);acik=null;}\n    else if(!_pasifOlay&&!_bilK){_bilK=true;const t=pasifBaslangicTahmin(og);if(t&&t<g.tarih)ar.push([t,g.tarih,true]);}}); // tarihsiz eski pasif aktife alındı: pasif olayı yok, tahmini başlangıç")
    return s
