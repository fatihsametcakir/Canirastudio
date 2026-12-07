# TEST: Sınıf Detayları ekranına eğitmen seçici (Sınıflar sekmesindeki seçiciyle aynı görünüm).
# Seçilen eğitmenin (ana ya da ikinci eğitmen) sınıfları listelenir; "Ödeme bekliyor" grubuna da uygulanır.
# Filtreyle gizlenen sınıflarda eksik ödeme varsa altta not çıkar. Ekrandan çıkınca seçim sıfırlanır. Hesap değişmez.
# Geri almak için bu dosyayı sil ve `python3 tools/test-uret.py` çalıştır.
CSS = r'''
/* ===== TEST: Sınıf Detayları eğitmen seçici ===== */
.sd-egfiltre{margin:0 0 10px}
.sd-egfiltre select{width:100%;background:var(--surface2);color:var(--text);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);padding:10px 10px;font-size:13px;font-family:inherit}
.sd-gizli-not{margin:4px 0 10px;padding:9px 12px;border-radius:var(--radius-sm);border:1px solid var(--border2);background:var(--surface2);color:var(--text2);font-size:12.5px;line-height:1.4;display:flex;align-items:center;gap:8px;cursor:pointer}
.sd-gizli-not .sd-unlem{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:16px;height:16px;border-radius:50%;background:#c0392b;color:#fff;font-size:11px;font-weight:900}
'''
JS = r'''
<script>
/* TEST: Sınıf Detayları — eğitmen seçici */
(function(){
var SD_EG='hepsi';
var _r=window.renderGiderRapor;
if(typeof _r!=='function')return;
var _o=window.openSinifDetaylari;
if(typeof _o==='function')window.openSinifDetaylari=function(){SD_EG='hepsi';return _o.apply(this,arguments);};
window.sdEgitmenSec=function(v){SD_EG=v;renderGiderRapor();};
window.renderGiderRapor=async function(){
  var sonuc=await _r.apply(this,arguments);
  try{sdEgitmenUygula();}catch(e){}
  return sonuc;
};
function siId(k){
  var b=k.querySelector('[onclick^="toggleGiderKart("]');
  if(b){var m=/toggleGiderKart\('([^']+)'\)/.exec(b.getAttribute('onclick'));if(m)return m[1];}
  var ad=((k.firstElementChild&&k.firstElementChild.textContent)||'').trim();
  var si=(S.siniflar||[]).filter(function(x){return x.ad===ad;})[0];return si?si.id:null;
}
function sdEgitmenUygula(){
  var kap=document.getElementById('sinif-detaylari-content');if(!kap)return;
  var eskiS=kap.querySelector('.sd-egfiltre');if(eskiS)eskiS.remove();
  var eskiN=kap.querySelector('.sd-gizli-not');if(eskiN)eskiN.remove();
  var egs=(S.egitmenler||[]).slice().sort(function(a,b){return (a.ad||'').localeCompare(b.ad||'','tr');});
  if(egs.length<2)return;
  if(SD_EG!=='hepsi'&&!egs.some(function(e){return e.id===SD_EG;}))SD_EG='hepsi';
  var dil=(typeof LANG!=='undefined')?LANG:'tr';
  var tum=dil==='en'?'All instructors':dil==='ru'?'Все преподаватели':'Tüm eğitmenler';
  var w=document.createElement('div');w.className='sd-egfiltre';
  w.innerHTML='<select class="tema-sel" aria-label="Eğitmen" onchange="sdEgitmenSec(this.value)"><option value="hepsi">'+tum+'</option>'+egs.map(function(e){return '<option value="'+e.id+'"'+(SD_EG===e.id?' selected':'')+'>'+e.ad+'</option>';}).join('')+'</select>';
  var nav=kap.querySelector('.gider-ay-nav');
  if(nav&&nav.nextSibling)kap.insertBefore(w,nav.nextSibling);else kap.insertBefore(w,kap.firstChild);
  if(SD_EG==='hepsi')return;
  var gizliBek=0;
  [].slice.call(kap.querySelectorAll('.egitmen-pay-kart')).forEach(function(k){
    var id=siId(k);var si=(S.siniflar||[]).filter(function(x){return x.id===id;})[0];
    var uygun=!!si&&(si.egitmenId===SD_EG||si.egitmen2Id===SD_EG);
    if(!uygun){k.style.display='none';if(k.classList.contains('eg-kart-uyari'))gizliBek++;}
  });
  var g=kap.querySelector('.eg-bek-grup');
  if(g){var gorunen=[].slice.call(g.querySelectorAll('.egitmen-pay-kart')).filter(function(k){return k.style.display!=='none';}).length;
    if(!gorunen)g.style.display='none';else{var bs=g.querySelector('.eg-bek-baslik');if(bs)bs.lastChild.textContent='Ödeme bekliyor ('+gorunen+')';}}
  if(gizliBek>0){
    var n=document.createElement('div');n.className='sd-gizli-not';
    n.innerHTML='<span class="sd-unlem">!</span><span>Başka eğitmenlerde '+gizliBek+' sınıf ödeme bekliyor ›</span>';
    n.onclick=function(){sdEgitmenSec('hepsi');};
    w.parentNode.insertBefore(n,w.nextSibling);
  }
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
