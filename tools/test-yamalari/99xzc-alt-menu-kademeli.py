"""YALNIZCA TEST (Fatih onaylayınca canlıya alınır, sonra bu dosya silinir): Alt menü kaydırınca kademeli iner/çıkar.
Fatih 20 Aralık 14:04: 'Header gibi navigation bar da yavaşça gizlensin, yavaşça gösterilsin. Şu an birden geliyor, birden gidiyor.'
Eski: 8px eşikte tek hamlede iner/çıkar (300 ms geçiş). Yeni: inme miktarı kaydırma miktarına bağlı (parmağı izler): aşağı kaydırdıkça (≈100px'te tam) iner, yukarı kaydırdıkça (≈100px'te tam) çıkar; sayfa başına (40px) gelince/sekme değişince tam çıkar (yumuşak geçişle).
Yalnızca görünüm; hesap/veri DEĞİŞMEZ. Teknik adı: scroll-linked (gesture-driven) hide/reveal, progressive translate + opacity fade (üst çubuktaki headroom ile aynı desen; Fatih 14:09: header gibi soluklaşarak yok olsun, solukluktan netliğe gelsin)."""
def uygula(s):
    a = s.index('<script id="nav-iner-js">')
    css0 = '.bottom-nav{translate:0 var(--nv-ty,0px);transition:translate .3s cubic-bezier(.2,.7,.2,1)}'
    assert css0 in s
    s = s.replace(css0, '.bottom-nav{translate:0 var(--nv-ty,0px);transition:none}.bottom-nav.nv-anim{transition:translate .35s cubic-bezier(.2,.7,.2,1)}')
    a = s.index('<script id="nav-iner-js">')
    i = s.index('function ayarla(g){', a)
    j = s.index('function sayfaKaydirici', i)
    yeni = r"""var P=0,MES=100;
  function uygulaP(p,anim){
    P=Math.max(0,Math.min(1,p));
    navlar().forEach(function(n){
      var r=n.getBoundingClientRect(),bos=parseFloat(getComputedStyle(n).getPropertyValue('--nv-ty'))||0;
      var tam=Math.max(0,Math.round((innerHeight-PEEK)-(r.top-bos)));
      n.classList.toggle('nv-anim',!!anim);
      n.style.setProperty('--nv-ty',(P<=0.001?0:Math.round(tam*P))+'px');
      n.style.opacity=P<=0.001?'':String(Math.max(0,1-P*1.15).toFixed(3));
      n.classList.toggle('nv-gizli',P>0.8);
    });
  }
  function ayarla(g){if(g)uygulaP(1,true);else if(P!==0)uygulaP(0,true);gizli=g;}
  """
    s = s[:i] + yeni + s[j:]
    k0 = 'if(d>ESIK)ayarla(true);else if(d<-ESIK)ayarla(false);'
    assert k0 in s
    s = s.replace(k0, 'if(d!==0)uygulaP(P+d/MES,false);')
    return s
