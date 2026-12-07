# TEST: Ödenmemiş eğitmen tutarı uyarısı yalnızca ödemesi gerçekten eksik olan ayda görünür (ödeme günü = dönem bitişinin ertesi günü).
# Diğer aylarda (Eylül, Ekim, bugünkü Aralık...) uyarı yazmaz. Eksik ayın olduğu yöne giden ay okunda (‹ ya da ›) küçük "!" rozeti durur;
# okuna basınca doğrudan o aya gider (havalimanı zemin çizgisi gibi). Hesap/ödeme mantığı değişmez, yalnızca gösterim.
CSS = r'''
/* ===== TEST: eksik eğitmen ödemesi ay yolu ===== */
:root:root .gider-ay-nav .btn.eg-yol{position:relative;overflow:visible!important;border-color:#c0392b!important;color:#e5766a!important}
:root:root .gider-ay-nav .btn.eg-yol::after{content:"!";position:absolute;top:-7px;right:-7px;left:auto;bottom:auto;width:16px;min-width:16px;height:16px;padding:0;margin:0;border:0;border-radius:50%;background:#c0392b;color:#fff;font-size:11px;font-weight:900;line-height:16px;text-align:center;box-sizing:border-box;transform:none;opacity:1}
:root[data-acik="1"]:root .gider-ay-nav .btn.eg-yol{border-color:#a8281c!important;color:#a8281c!important}
'''
JS_YARDIMCI = r'''function egBekleyenAyKey(b){const d=new Date(b.bitis);d.setHours(0,0,0,0);d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function egYolDugme(yon,adimAy){
  const anahtarlar=[...new Set(EG_BEKLEYEN.filter(b=>b.kisiler.some(k=>!k.odendi)).map(egBekleyenAyKey))].sort();
  const hedef=yon==='geri'?anahtarlar.filter(k=>k<GIDER_AY).pop():anahtarlar.find(k=>k>GIDER_AY);
  const sembol=yon==='geri'?'‹':'›';
  if(!hedef)return `<button class="btn btn-ghost btn-sm" onclick="giderAyDegis('${adimAy}')">${sembol}</button>`;
  const [y,m]=hedef.split('-').map(Number);
  const ad=new Date(y,m-1,1).toLocaleDateString(LC(),{month:'long',year:'numeric'});
  return `<button class="btn btn-ghost btn-sm eg-yol" title="${ad}: ödenmemiş eğitmen tutarı var" aria-label="${ad}: ödenmemiş eğitmen tutarı var" onclick="giderAyDegis('${hedef}')">${sembol}</button>`;
}
'''
def uygula(s):
    a = '</style>\n<script>'
    assert s.count(a) == 1
    s = s.replace(a, CSS + a)
    eski = "function egOdenmemisToplam(siId){\n  return EG_BEKLEYEN.filter(b=>b.siId===siId)"
    assert s.count(eski) == 1, 'egOdenmemisToplam bulunamadı'
    s = s.replace(eski, JS_YARDIMCI + "function egOdenmemisToplam(siId){\n  return EG_BEKLEYEN.filter(b=>b.siId===siId&&egBekleyenAyKey(b)===GIDER_AY)")
    e2 = "[...new Set(EG_BEKLEYEN.map(b=>b.siId))]"
    assert s.count(e2) == 1
    s = s.replace(e2, "[...new Set(EG_BEKLEYEN.filter(b=>egBekleyenAyKey(b)===GIDER_AY).map(b=>b.siId))]")
    e3 = "const egBek=EG_BEKLEYEN.some(b=>b.siId===d.si.id);"
    assert s.count(e3) == 1
    s = s.replace(e3, "const egBek=EG_BEKLEYEN.some(b=>b.siId===d.si.id&&egBekleyenAyKey(b)===GIDER_AY);")
    g = """<button class="btn btn-ghost btn-sm" onclick="giderAyDegis('${oncekiAy}')">‹</button>"""
    i = """<button class="btn btn-ghost btn-sm" onclick="giderAyDegis('${sonrakiAy}')">›</button>"""
    assert s.count(g) == 2 and s.count(i) == 2, 'ay okları bulunamadı'
    s = s.replace(g, "${egYolDugme('geri','${oncekiAy}')}".replace("'${oncekiAy}'", "oncekiAy"))
    s = s.replace(i, "${egYolDugme('ileri',sonrakiAy)}")
    return s
