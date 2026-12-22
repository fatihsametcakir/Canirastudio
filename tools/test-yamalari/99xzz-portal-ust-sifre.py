"""Öğrenci portalı: 'Şifre Değiştir' düğmesi sayfadan çıkıp 'Merhaba, Ad'ın sağındaki boşluğa küçük düğme olarak geldi (Fatih 22 Aralık 09:14).
Ad uzunsa tek satırda kalacak kadar küçülür (en az 14px); o da yetmezse 17px iki satır. İlk girişte (şifre belirlenmeden) gizli. Teknik adı: inline action button."""

def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, """    <div id="portal-hos-geldin" style="margin-bottom:16px;">
      <div style="font-family:Fraunces,serif;font-size:22px;font-weight:600;" id="portal-ad"></div>
      <div style="font-size:13px;color:var(--text3);margin-top:2px;" id="portal-siniflar"></div>
    </div>""", """    <div id="portal-hos-geldin" style="margin-bottom:16px;">
      <div style="flex:1;min-width:0;">
        <div style="font-family:Fraunces,serif;font-size:22px;font-weight:600;" id="portal-ad"></div>
        <div style="font-size:13px;color:var(--text3);margin-top:2px;" id="portal-siniflar"></div>
      </div>
      <button class="btn btn-sm" id="portal-sifre-btn" onclick="portalSifreDegistirModal()" data-i18n-title="sifre_degistir" title="Şifre Değiştir" aria-label="Şifre Değiştir"><span aria-hidden="true">🔑</span><span id="portal-sifre-yazi">Şifre Değiştir</span></button>
    </div>""")
    s = _de(s, """  html+=`<button class="btn" style="width:100%;padding:12px;background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="portalSifreDegistirModal()">🔑 ${t('sifre_degistir')}</button>`;
""", "")
    s = _de(s, ".portal-tab-row,#portal-nav')", ".portal-tab-row,#portal-nav,#portal-sifre-btn')", 2)
    s = _de(s, ",.drawer-hizli,.stat-val'", ",.drawer-hizli,.stat-val,#portal-hos-geldin'", 2)  # tek sahibi aşağıdaki betik
    i = s.rindex('</body>')
    return s[:i] + """<style id="portal-ust-sifre">
#portal-hos-geldin{display:flex;align-items:center;gap:10px}
#portal-ad{line-height:1.3}
#portal-sifre-btn{flex-shrink:0;min-height:32px!important;height:32px;padding:0 10px!important;font-size:11.5px!important;gap:5px;display:inline-flex;align-items:center;white-space:nowrap;color:var(--cyan)!important}
</style>
<script id="portal-ust-sifre-js">
/* Selamlama tek satırda kalsın: punto denemeden hesaplanır, yalnız sonuç değişirse yazılır (pırpır yasağı) */
(function(){
  var ad=document.getElementById('portal-ad'),yz=document.getElementById('portal-sifre-yazi');if(!ad||!yz)return;
  var TAM=21,AZ=14;
  function sig(){
    var m=t('sifre_degistir');if(yz.textContent!==m)yz.textContent=m;
    if(!ad.offsetWidth)return;
    var c=ad.cloneNode(true);c.removeAttribute('id');c.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;font-family:Fraunces,serif;font-weight:600;font-size:'+TAM+'px';
    ad.parentNode.appendChild(c);var w=c.getBoundingClientRect().width;c.remove();
    var f=w>ad.clientWidth?Math.floor(TAM*(ad.clientWidth-1)/w*2)/2:TAM;if(f<AZ)f=17; // çok uzun ad: iki satır
    var v=f+'px';
    if(ad.style.fontSize!==v)ad.style.setProperty('font-size',v,'important');
  }
  new MutationObserver(sig).observe(ad,{childList:true,characterData:true,subtree:true});
  window.addEventListener('resize',sig);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(sig);
  var o=window.applyLang;window.applyLang=function(){var r=o.apply(this,arguments);sig();return r;};
})();
</script>
""" + s[i:]
