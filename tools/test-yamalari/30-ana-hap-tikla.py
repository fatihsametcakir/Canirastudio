"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır): Ana Sayfa hapları tıklanabilir.
- Paket Yenileme sınıf satırı (ad + sayı hapları) → Ana Sayfa'da kalır; Paket Yenileme kartı ve o sınıfın akordeonu yerinde açılır.
- Özel Ders · Eksik Ödemeler öğrenci satırı → Ana Sayfa'da kalır; Eksik Ödemeler kartı açılır ve o öğrencinin kartına kaydırılır.
Yalnızca gezinme; hiçbir veri/hesap değişmez."""
def rep(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:70]); return s.replace(a, b)

JS = """
<script id="test-ana-hap-tikla">
function anaKartaKaydir(elId){var n=0;(function dene(){var e=document.getElementById(elId);if(e){try{e.scrollIntoView({block:'center',behavior:'smooth'});}catch(x){e.scrollIntoView();}return;}if(++n<15)setTimeout(dene,80);})();}
/* Ana Sayfa'da kalır: Paket Yenileme kartını ve o sınıfın akordeonunu yerinde açar */
function anaSinifaGit(id){
  if(!window.YEN_ACIK){try{toggleYenBolum();}catch(e){}}
  if(YEN_GRUPLAMA!=='sinif'){try{setYenGruplama('sinif');}catch(e){}}
  var g='yen_sinif_'+id;
  if(!YEN_ACIK.has(g)){try{toggleYenGrup(g);}catch(e){}}
  anaKartaKaydir('yen-body-'+g);
}
/* Ana Sayfa'da kalır: Eksik Ödemeler kartını açar, o öğrencinin kartına kaydırır */
function anaOzelOgGit(id){
  if(!window.OZEL_EKSIK_ACIK){try{toggleOzelEksik();}catch(e){}}
  anaKartaKaydir('ozel-eksik-og-'+id);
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
    s = rep(s, "return `<div class=\"pay-alert soon\" style=\"margin-bottom:8px;\">\n          <div style=\"display:flex;align-items:center;justify-content:space-between;gap:8px;\">\n            <div style=\"display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;\">\n              <div class=\"glow-dot gd-red\">", "return `<div class=\"pay-alert soon\" id=\"ozel-eksik-og-${og.id}\" style=\"margin-bottom:8px;\">\n          <div style=\"display:flex;align-items:center;justify-content:space-between;gap:8px;\">\n            <div style=\"display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto;\">\n              <div class=\"glow-dot gd-red\">")
    j = s.rindex('</body>')
    return s[:j] + JS + s[j:]
