"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır): Ana Sayfa hapları tıklanabilir.
- Paket Yenileme sınıf satırı (ad + sayı hapları) → Ödemeler'de o sınıfın kartı açılır ve ekrana kaydırılır.
- Özel Ders · Eksik Ödemeler öğrenci satırı → Özel Dersler → Öğrenciler'de o öğrencinin kartı açılır ve ekrana kaydırılır.
Yalnızca gezinme; hiçbir veri/hesap değişmez."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)

JS = """
<script id="test-ana-hap-tikla">
function anaKartaKaydir(elId){var n=0;(function dene(){var e=document.getElementById(elId);if(e){var k=e.closest('.odeme-sinif-grup,.ozel-og-kart')||e;try{k.scrollIntoView({block:'start',behavior:'smooth'});}catch(x){k.scrollIntoView();}return;}if(++n<15)setTimeout(dene,80);})();}
function anaSinifaGit(id){
  try{ODEME_ACIK.add(id);}catch(e){}
  goTo('odemeler',document.querySelectorAll('.nav-item')[4]);
  setTimeout(function(){try{var b=document.getElementById('odeme-body-'+id),c=document.getElementById('odeme-chev-'+id);if(b)b.classList.add('open');if(c)c.classList.add('open');}catch(e){}anaKartaKaydir('odeme-body-'+id);},60);
}
function anaOzelOgGit(id){
  try{OZEL_OG_ACIK.add(id);OZEL_ARA='';var a=document.getElementById('ozel-arama');if(a)a.value='';}catch(e){}
  goTo('ozel',document.querySelectorAll('.nav-item')[3]);
  setTimeout(function(){try{ozelSekme('liste');renderOzel();}catch(e){}anaKartaKaydir('ozel-og-'+id);},80);
}
</script>
"""
def uygula(s):
    # Paket Yenileme sınıf satırı
    s = rep(s, ".map(m=>`<div style=\"display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:var(--bosluk,4px);\">",
               ".map(m=>`<div onclick=\"event.stopPropagation();anaSinifaGit('${m.si.id}')\" role=\"button\" style=\"display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:var(--bosluk,4px);cursor:pointer;\">")
    # Özel eksik öğrenci satırı
    s = rep(s, "if(!_ogMap[k])_ogMap[k]={ad:", "if(!_ogMap[k])_ogMap[k]={id:k,ad:")
    s = rep(s, "const _tum=_sirali.map(x=>`<div style=\"display:flex;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box;",
               "const _tum=_sirali.map(x=>`<div onclick=\"event.stopPropagation();anaOzelOgGit('${x.id}')\" role=\"button\" style=\"cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;box-sizing:border-box;")
    # Özel Dersler öğrenci kartına kimlik
    s = rep(s, "return `<div class=\"ozel-og-kart\" style=\"--og-renk:", "return `<div class=\"ozel-og-kart\" id=\"ozel-og-${og.id}\" style=\"--og-renk:")
    j = s.rindex('</body>')
    return s[:j] + JS + s[j:]
