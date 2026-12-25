"""Ders Hareketleri sınıf detayında da (Fatih 26 Aralık 00:07): Sınıflar → sınıf → öğrenciye basınca açılan Kayıt İşlemleri penceresinde
özet kutusunun hemen altında 'Ders Hareketleri' kapalı kartı. Satırlar Öğrenci Detayı → Hareketler ile aynı koddan (dersHareketHtml), yalnız o sınıf.
Yalnızca gösterim; hak/hesap değişmez. Teknik adı: component reuse / accordion."""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (eski[:80], s.count(eski))
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, "    </div>\n    ${tasHTML}\n", """    </div>
    <div class="ki-kart" id="ki-har-kart"><div class="ki-kart-bas" onclick="kiHareketAc(this,'${k.ogrenciId}','${siId}')"><div class="ki-baslik">${L3('Ders Hareketleri','Lesson Activity','Движение уроков')}</div><span class="odeme-sinif-chevron">›</span></div><div class="ki-kart-govde" id="ki-hareket"></div></div>
    ${tasHTML}
""")
    s = _de(s, "window.dersHareketHtml=function(ogId,portal){\n    var L=siniflar(ogId,portal);",
               "window.dersHareketHtml=function(ogId,portal,tekSi){ // tekSi: yalnız bu sınıf (Kayıt İşlemleri; sınıf ve bakiye zaten üstte yazar)\n    var L=siniflar(ogId,portal);if(tekSi)L=L.filter(function(x){return x.id===tekSi;});")
    s = _de(s, "    html+='<div class=\"dhk-ozet\">", "    if(!tekSi)html+='<div class=\"dhk-ozet\">")
    s = _de(s, "  function ciz(){if(", "  var ki=null; // Kayıt İşlemleri penceresinde açık olan kart\n  function kiCiz(){document.getElementById('ki-hareket').innerHTML=dersHareketHtml(ki[0],false,ki[1]);}\n"
               "  window.kiHareketAc=function(b,ogId,siId){if(!b.closest('.ki-kart').classList.contains('acik')){ki=[ogId,siId];DHK={og:ogId,si:siId,lim:15};kiCiz();}kiKartAc(b);};\n"
               "  function ciz(){var g=document.querySelector('#m-kayit-islem.open .ki-kart.acik #ki-hareket');if(g&&ki&&!document.querySelector('#m-og-detay.open'))kiCiz();else if(")
    return s
