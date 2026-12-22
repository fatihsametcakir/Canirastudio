"""Sınıf ve öğrenci formu sıkıştırıldı (Fatih 22 Aralık 13:15/13:16: 'en az scroll'la görelim'). Yalnızca yerleşim: kısa alanlar yan yana iki
sütun, kutular 40px, pay oranı açıklaması etiketin yanındaki 'i' düğmesinde;
dönem başlangıcı ve açılış tarihi tam genişlikte alt alta, notları hep açık (Fatih 13:38). 99y'den (seviye alanı) SONRA uygulanır."""
def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)
K = ":root:root:root :is(#m-sinif,#m-ogrenci)>.sheet"
CSS = """<style id="form-sikistir">
@media(max-width:899px){
KK{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:8px;align-content:start}
KK>*{grid-column:1/-1;min-width:0}
KK>:is(.sheet-close,.sheet-handle){grid-column:auto/auto;grid-row:auto/auto}
KK>.fs-y{grid-column:auto}
KK>.fs-y.fs-bas{grid-column-start:1}
KK>.sheet-title{margin-bottom:6px!important;padding-bottom:8px!important}
KK .field{margin-bottom:5px!important}
KK .field>label{display:flex;align-items:center;gap:5px;height:18px;font-size:12px;letter-spacing:0;text-transform:none;white-space:nowrap;margin-bottom:1px!important}
KK .field>label>.fs-ad{min-width:0;overflow:hidden}
KK .field :is(input:not([type=checkbox]):not([type=radio]),select){height:40px;min-height:0;padding-top:4px!important;padding-bottom:4px!important;font-size:15px}
KK .field select{padding-left:10px;padding-right:4px;text-overflow:ellipsis}
KK .seg-btn{min-height:40px;height:40px;padding-top:0!important;padding-bottom:0!important}
KK .field textarea{min-height:0;height:48px!important}
KK .form-actions{margin-top:8px!important}
KK .form-actions .btn{min-height:44px}
KK .dy-grup{margin-top:4px}
}
:root[data-acik="1"]:root:root :is(#m-sinif,#m-ogrenci)>.sheet .field input{color-scheme:light}
.fs-i{flex:none;width:17px;height:17px;box-sizing:border-box;border-radius:50%;border:1px solid var(--border2);background:transparent;color:var(--text2);font:600 11px/15px Fraunces,serif;padding:0;text-align:center;cursor:pointer}
.fs-i[aria-expanded="true"]{color:var(--gold,#d9ac52);border-color:var(--gold,#d9ac52)}
.fs-acik-gizli{display:none!important}
</style>
""".replace("KK", K)
JS = """<script id="form-sikistir-js">
/* Sınıf / öğrenci formu: iki sütun + açıklamalar 'i' düğmesinde */
(function(){
  function alan(id){var e=document.getElementById(id);return e?e.closest('.sheet>.field'):null;}
  [['si-dans',1],['si-seviye'],['si-egitmen',1],['si-asistan-pct'],['si-egitmen2'],['si-asistan2-pct'],['si-gun',1],['si-saat'],['si-paket',1],['si-tekders'],['og-ad',1],['og-soyad']].forEach(function(a){
    var f=alan(a[0]);if(!f)return;f.classList.add('fs-y');if(a[1])f.classList.add('fs-bas');
    var l=f.querySelector('label'),ac=f.querySelector('div[style*="font-size:11px"]');
    if(!l||!ac)return;
    var anahtar=l.getAttribute('data-i18n'),ad=document.createElement('span');ad.className='fs-ad';
    if(anahtar){ad.setAttribute('data-i18n',anahtar);l.removeAttribute('data-i18n');}
    ad.textContent=l.textContent;l.textContent='';l.appendChild(ad);
    var b=document.createElement('button');b.type='button';b.className='fs-i';b.textContent='i';b.setAttribute('aria-expanded','false');b.setAttribute('aria-label',L3('Açıklama','Info','Пояснение'));
    b.onclick=function(e){e.preventDefault();e.stopPropagation();var g=ac.classList.toggle('fs-acik-gizli');b.setAttribute('aria-expanded',String(!g));};
    l.appendChild(b);ac.classList.add('fs-acik-gizli');
  });
  /* Etiketler tek satır: sığmayan etiketin yazısı küçülür (hesapla, bir kez yaz) */
  function sigdir(m){
    var L=[].map.call(m.querySelectorAll('.sheet>.field>label'),function(l){
      if(!l.offsetParent)return null;var ad=l.querySelector('.fs-ad')||l,r=document.createRange();r.selectNodeContents(ad);
      var su=parseFloat(getComputedStyle(ad).fontSize)||12,yer=l.clientWidth-(ad===l?0:24);
      return {ad:ad,su:su,fs:Math.max(8.5,Math.min(12,Math.floor(12*yer/(r.getBoundingClientRect().width*12/su)*4)/4))};});
    L.forEach(function(x){if(x&&Math.abs(x.fs-x.su)>.1)x.ad.style.setProperty('font-size',x.fs+'px','important');});
  }
  ['openSinifModal','openOgrenciModal'].forEach(function(n,i){
    var o=window[n];if(typeof o!=='function')return;
    window[n]=function(){var r=o.apply(this,arguments);try{var m=document.getElementById(i?'m-ogrenci':'m-sinif');sigdir(m);requestAnimationFrame(function(){sigdir(m);});}catch(e){}return r;};
  });
})();
</script>
"""
def uygula(s):
    i = s.index('</head>'); s = s[:i] + CSS + s[i:]
    # ikinci eğitmen payı, ikinci eğitmenin yanında kalır; sıra DOM'da zaten uygun
    j = s.rindex('</body>'); return s[:j] + JS + s[j:]
