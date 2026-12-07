# Açılır liste (combo box) açıkken listenin dışındaki alan hafif bulanıklaşır (blur 3px + hafif kararma).
# - select listesi (#cb-ov), tarih/saat seçici (.tema-pk-ov), Jack & Jill dışında ana uygulamadaki .tema-dd listesi
# - Ders Videoları filtreleri artık gerçek <select> (ortak uygulama içi listeyi kullanır → aynı blur, aynı geri tuşu)
import re
CSS = r'''
/* ===== Açılır liste açıkken arka planı hafif bulanıklaştır ===== */
#cb-ov,.tema-pk-ov{background:rgba(0,0,0,.36)!important;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
body:has(.tema-dd)::before{content:'';position:fixed;inset:0;z-index:199999;background:rgba(0,0,0,.28);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);pointer-events:none}
.vs-filtre-kap select{width:100%;min-height:44px;border-radius:var(--radius-sm,10px);border:1px solid var(--border2);background:var(--surface2);color:var(--text);font-size:15px;padding:0 12px}
'''
def uygula(s):
    a = "</style>\n<script>"
    assert s.count(a) == 1
    s = s.replace(a, CSS + a)
    m = re.search(r"  function sel\(l,sec,fn,ad,key\)\{.*?\n  \}\n(?=  var h='';)", s, flags=re.S)
    assert m, 'sel() bulunamadı'
    yeni = r"""  function sel(l,sec,fn,ad,key){
    return '<div class="vs-filtre-kap"><select aria-label="'+ad+'" onchange="'+fn+'(this.value)"><option value="">'+ad+' ('+l.length+')</option>'+
      l.map(function(v){return '<option value="'+v.id+'"'+(v.id===sec?' selected':'')+'>'+vsEsc(v.ad)+'</option>';}).join('')+'</select></div>';
  }
"""
    s = s[:m.start()] + yeni + s[m.end():]
    return s
