# TEST: Sınıf Detayları ekranında, seçili ayda eğitmen ödemesi eksik olan sınıflar "Ödeme bekliyor (n)" başlığı altında en üstte toplanır
# (en çok geciken en üstte). Eksik yoksa grup görünmez; ödeme işaretlenince sınıf normal yerine döner. Hesap değişmez, yalnızca gösterim sırası.
# Geri almak için bu dosyayı sil ve `python3 tools/test-uret.py` çalıştır.
CSS = r'''
/* ===== TEST: ödeme bekleyen sınıflar üstte ===== */
.eg-bek-grup{margin:0 0 14px}
.eg-bek-baslik{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text2);margin:2px 0 8px}
.eg-bek-baslik .eg-bek-unlem{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:#c0392b;color:#fff;font-size:11px;font-weight:900;letter-spacing:0;line-height:1}
.eg-bek-grup>.egitmen-pay-kart{margin-bottom:var(--bosluk)!important}.eg-bek-grup>.egitmen-pay-kart:last-child{margin-bottom:0!important}
'''
JS = r'''
<script>
/* TEST: Sınıf Detayları — ödemesi eksik sınıflar üstte, ayrı grupta */
(function(){
var _r=window.renderGiderRapor;
if(typeof _r!=='function')return;
window.renderGiderRapor=async function(){
  var sonuc=await _r.apply(this,arguments);
  try{egBekleyenGrupla();}catch(e){}
  return sonuc;
};
function egBekleyenGrupla(){
  var kap=document.getElementById('sinif-detaylari-content');if(!kap)return;
  var eski=kap.querySelector('.eg-bek-grup');if(eski){while(eski.firstChild)kap.insertBefore(eski.firstChild,eski);eski.remove();}
  var kartlar=[].slice.call(kap.children).filter(function(k){return k.classList&&k.classList.contains('egitmen-pay-kart')&&k.classList.contains('eg-kart-uyari');});
  if(!kartlar.length)return;
  function siId(k){
    var b=k.querySelector('[onclick^="toggleGiderKart("]');
    if(b){var m=/toggleGiderKart\('([^']+)'\)/.exec(b.getAttribute('onclick'));if(m)return m[1];}
    var ad=((k.firstElementChild&&k.firstElementChild.textContent)||'').trim();
    var si=(S.siniflar||[]).filter(function(x){return x.ad===ad;})[0];return si?si.id:null;
  }
  function enEski(id){
    var t=Infinity;(EG_BEKLEYEN||[]).forEach(function(b){if(b.siId===id&&egBekleyenAyKey(b)===GIDER_AY){var x=new Date(b.bitis).getTime();if(x<t)t=x;}});return t;
  }
  kartlar.sort(function(a,b){return enEski(siId(a))-enEski(siId(b));});
  var g=document.createElement('div');g.className='eg-bek-grup';
  g.innerHTML='<div class="eg-bek-baslik"><span class="eg-bek-unlem">!</span>Ödeme bekliyor ('+kartlar.length+')</div>';
  var nav=kap.querySelector('.gider-ay-nav');
  if(nav&&nav.nextSibling)kap.insertBefore(g,nav.nextSibling);else kap.insertBefore(g,kap.firstChild);
  kartlar.forEach(function(k){g.appendChild(k);});
}
})();
</script>
'''
def uygula(s):
    a = '</style>\n<script>'
    assert s.count(a) == 1
    s = s.replace(a, CSS + a)
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
