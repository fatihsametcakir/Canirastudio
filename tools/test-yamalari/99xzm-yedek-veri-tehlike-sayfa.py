"""Hamburger → Yedekleme, Veri Yönetimi ve Tehlikeli İşlemler artık akordeon değil TAM EKRAN sayfa (Fatih 21 Aralık 00:06: 'yedekleme, veri yönetimi ve onun altındaki buton (Tehlikeli İşlemler)... ekran olarak aç, hamburger menüde açma'; yalnızca gezinme/görünüm, işlev/veri/hesap DEĞİŞMEZ; 99xzl'den sonra; teknik adı: screen vs accordion navigation / reparenting (DOM node relocation)).
Bölümün gövdesi (`#acc-yedek`, `#acc-veri`, `#acc-tehlike`) sayfa açılırken `pg-yedek/pg-veri/pg-tehlike` içine taşınır (kimlik, düğme ve işlevler aynı kalır), sayfa kapanınca özgün yerine geri konur (MutationObserver). Geri tuşu hamburger menüye döner. Düğme stili menüdeki gibi (`.drawer .acc-body>` kuralları `.acc-sayfa` için de yazıldı)."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

JS = """
/* Hamburger bölümleri tam ekran sayfa (Yedekleme / Veri Yönetimi / Tehlikeli İşlemler) */
var ACC_SAYFA={yedek:['acc-yedek','acc_yedek',null],veri:['acc-veri','acc_veri',null],tehlike:['acc-tehlike',null,['Tehlikeli İşlemler','Danger Zone','Опасные действия']]};
function accSayfaYerlestir(k){
  var c=ACC_SAYFA[k],b=document.getElementById(c[0]),pg=document.getElementById('pg-'+k);
  if(!b||!pg)return;
  if(b.parentElement!==pg){b.__yer=b.parentElement;b.__sonra=b.nextSibling;pg.appendChild(b);}
  b.classList.add('open');
  if(k==='yedek'&&typeof yedekDurumYukle==='function')yedekDurumYukle();
}
function accSayfaAc(k){
  var c=ACC_SAYFA[k];
  openRaporSayfa(k,c[1]||'acc_veri',function(){accSayfaYerlestir(k);});
  if(c[2])setTopbar(true,L3(c[2][0],c[2][1],c[2][2]));
}
function yedekSayfaAc(){accSayfaAc('yedek');}
function veriSayfaAc(){accSayfaAc('veri');}
function tehlikeSayfaAc(){accSayfaAc('tehlike');}
(function(){
  Object.keys(ACC_SAYFA).forEach(function(k){
    var pg=document.getElementById('pg-'+k);if(!pg)return;
    new MutationObserver(function(){
      if(pg.classList.contains('active'))return;
      var b=document.getElementById(ACC_SAYFA[k][0]);
      if(b&&b.parentElement===pg&&b.__yer){b.classList.remove('open');b.__yer.insertBefore(b,b.__sonra&&b.__sonra.parentNode===b.__yer?b.__sonra:null);}
    }).observe(pg,{attributes:true,attributeFilter:['class']});
  });
})();
"""

def uygula(s):
    for k, fn in (('yedek', 'yedekSayfaAc'), ('veri', 'veriSayfaAc')):
        s = _de(s, """<div class="acc-head" onclick="accToggle('acc-%s')">""" % k, """<div class="acc-head" onclick="yonetimSayfaAc(%s)">""" % fn)
    s = _de(s, """onclick="accToggle(\\'acc-tehlike\\')\"""", """onclick="yonetimSayfaAc(tehlikeSayfaAc)\"""")
    sayfalar = ''.join('<div class="page acc-sayfa" id="pg-%s"></div>\n' % k for k in ('yedek', 'veri', 'tehlike'))
    css = '<style>:root:root:root .acc-sayfa .acc-body{border-top:0;padding:0}</style>\n'
    s = _de(s, '<div class="page" id="pg-subeler">', css + sayfalar + '\n<div class="page" id="pg-subeler">')
    # menüdeki düğme stili sayfada da aynı
    for sel in (':root:root:root .drawer .acc-body>.btn:not(.btn-accent):not(.btn-purple):not(.b-ok):not(.btn-danger),:root:root:root .drawer .acc-body>.drawer-btn',
                ':root:root:root .drawer .acc-body>.btn.btn-danger,:root:root:root .drawer .acc-body>.btn.b-no'):
        s = _de(s, sel + '{', sel + ',' + sel.replace('.drawer ', '.acc-sayfa ') + '{')
    s = _de(s, "const RAPOR_SAYFA_ID_LISTESI=['guvenlik',", "const RAPOR_SAYFA_ID_LISTESI=['yedek','veri','tehlike','guvenlik',")
    s = _de(s, "function guvenlikSayfaAc(){", JS + "function guvenlikSayfaAc(){")
    return s
