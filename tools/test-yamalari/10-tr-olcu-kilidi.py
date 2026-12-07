"""TEST (Fatih onaylayınca canlıya alınır): Türkçe tasarım ölçüsü kilidi.
EN/RU'da her metin öğesi (buton, hap, sekme, satır) için sayfa önce görünmez biçimde Türkçe metinle ölçülür (metin düğümleri anlık
Türkçe'ye çevrilip geri alınır; ekran çizilmez), sonra öğenin genişliği/yüksekliği Türkçe ölçüsüne kilitlenir, yazı o kutuya sığana
kadar küçülür. Türkçe metni bilinmeyen düğümler (sayı içeren dinamik cümleler, adlar) olduğu gibi kalır; onları genel sığdırıcı korur."""
FN = r"""
  var TRK_BEL={},TRK_IMZA='',TRK_REV=null,TRK_REVL=null;
  function trkRev(){
    if(TRK_REVL===LANG&&TRK_REV)return;TRK_REV={};TRK_BEL={};TRK_REVL=LANG;
    try{var a=TRANSLATIONS[LANG],b=TRANSLATIONS.tr;for(var k in a){if(typeof a[k]==='string'&&typeof b[k]==='string'&&a[k].trim()&&a[k]!==b[k]){var kk=a[k].trim();if(kk in TRK_REV&&TRK_REV[kk]!==b[k].trim())TRK_BEL[kk]=1;else TRK_REV[kk]=b[k].trim();}}}catch(e){}
    try{if(!TX.built)txKur();TX[LANG].forEach(function(v,k){if(typeof v==='string'&&v.trim()&&!(v.trim() in TRK_REV))TRK_REV[v.trim()]=k;});}catch(e){}
  }
  function trkMetin(n){
    var v=n.nodeValue,o=TX_ORJ.get(n);
    if(o&&o.out===v)return o.tr;
    var tv=v.trim();if(!tv)return null;
    if(TRK_REV[tv]!==undefined&&!TRK_BEL[tv])return v.replace(tv,TRK_REV[tv]);
    var m=/^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u.exec(tv);
    if(m&&m[2]&&TRK_REV[m[2]]!==undefined&&!TRK_BEL[m[2]])return v.replace(tv,m[1]+TRK_REV[m[2]]+m[3]);
    var q=/^([\d\s.,:\/%+\-−₺]*)([\s\S]*?)([\d\s.,:\/%+\-−₺]*)$/.exec(tv);
    if(q&&q[2]&&(q[1]||q[3])&&TRK_REV[q[2]]!==undefined&&!TRK_BEL[q[2]])return v.replace(tv,q[1]+TRK_REV[q[2]]+q[3]);
    return null;
  }
  function trkGorunen(){var n=0,a=document.body.getElementsByTagName('*');for(var i=0;i<a.length;i++)if(a[i].offsetParent!==null)n++;return n+'|'+document.body.textContent.length+'|'+document.body.scrollHeight;}
  function trKilit(){
    var imza=LANG+'|'+innerWidth+'|'+trkGorunen();
    if(imza===TRK_IMZA)return;
    kayit.forEach(sifirla);
    trkRev();
    var tum=document.body.querySelectorAll('*'),C=[];
    for(var i=0;i<tum.length;i++){
      var el=tum[i];
      if(YOK.test(el.tagName)||el.closest('svg,#toast-container,.toast'))continue;
      if(!oz(el)||!(el.offsetWidth||el.offsetHeight))continue;
      var m=(el.textContent||'').replace(/\s+/g,' ').trim();
      if(!m||m.length>100)continue;
      var cs=getComputedStyle(el);
      if(cs.display==='inline'||cs.display==='none'||/auto|scroll/.test(cs.overflowX))continue;
      C.push(el);
    }
    var sw=[],gor=new Set();
    C.forEach(function(el){
      var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),n;
      while((n=w.nextNode())){if(gor.has(n))continue;gor.add(n);var tr=trkMetin(n);if(tr!==null&&tr!==n.nodeValue)sw.push([n,n.nodeValue,tr]);}
    });
    sw.forEach(function(x){x[0].nodeValue=x[2];});
    var ol=C.map(function(el){var r=el.getBoundingClientRect();return {w:r.width,h:r.height,l:satirSay(el)};});
    sw.forEach(function(x){x[0].nodeValue=x[1];});
    C.forEach(function(el,i){
      var T=ol[i];if(!T.w||!T.h)return;
      var r=el.getBoundingClientRect(),ln=satirSay(el);
      if(Math.abs(r.width-T.w)<1.5&&Math.abs(r.height-T.h)<2&&ln<=T.l)return;
      var cs=getComputedStyle(el);
      var d={l:[],nw:cs.whiteSpace!=='nowrap'&&T.l===1,mw:false,k:['width','min-width','max-width','height','box-sizing']};
      el.style.setProperty('box-sizing','border-box','important');
      ['width','min-width','max-width'].forEach(function(p){el.style.setProperty(p,T.w+'px','important');});
      if(d.nw)el.style.setProperty('white-space','nowrap');
      d.l.push({e:el,f:parseFloat(cs.fontSize)});
      el.querySelectorAll('*').forEach(function(c){if(c.closest('svg'))return;var f=parseFloat(getComputedStyle(c).fontSize);if(f&&!c.children.length)d.l.push({e:c,f:f});});
      el.__ds=d;el.__trk=true;el.setAttribute('data-trk','1');kayit.add(el);
      for(var k=0;k<=16;k++){
        if(k){var oran=1-k*.03;d.l.forEach(function(x){x.e.style.setProperty('font-size',(Math.round(x.f*oran*2)/2)+'px','important');});}
        if(satirSay(el)<=T.l&&el.scrollWidth<=el.clientWidth+1)break;
      }
      el.style.setProperty('height',T.h+'px','important');
    });
    try{__mo.takeRecords();}catch(e){}
    TRK_IMZA=LANG+'|'+innerWidth+'|'+trkGorunen();
  }
"""
def uygula(s):
    a = s.index('/* Dil değişince kutuya sığdırma')
    b = s.index('</script>', a)
    f = s[a:b]
    def r(old, new):
        nonlocal f
        assert f.count(old) == 1, old
        f = f.replace(old, new)
    r("  function hepsi(){\n    bekle=false;\n    if(LANG==='tr'){kayit.forEach(sifirla);return;}",
      FN + "  function hepsi(){\n    bekle=false;\n    if(LANG==='tr'){kayit.forEach(sifirla);TRK_IMZA='';return;}\n    try{trKilit();}catch(e){window.__trkHata=e.message+' '+String(e.stack||'').split('\\n')[1];}")
    r("    d.l.forEach(function(x){x.e.style.removeProperty('font-size');});\n    if(d.nw)el.style.removeProperty('white-space');\n    if(d.mw)el.style.removeProperty('min-width');\n    el.__ds=null;",
      "    d.l.forEach(function(x){x.e.style.removeProperty('font-size');});\n    if(d.nw)el.style.removeProperty('white-space');\n    if(d.mw)el.style.removeProperty('min-width');\n    if(d.k)d.k.forEach(function(p){el.style.removeProperty(p);});\n    if(el.__trk){el.__trk=false;el.removeAttribute('data-trk');}\n    el.__ds=null;")
    r("      if(YOK.test(el.tagName)||el.closest('svg'))continue;\n      if(el.__ds&&el.__dk",
      "      if(YOK.test(el.tagName)||el.closest('svg'))continue;\n      if(el.__trk||el.closest('[data-trk]'))continue;\n      if(el.__ds&&el.__dk")
    r("  new MutationObserver(planla).observe(document.body,", "  var __mo=new MutationObserver(planla);__mo.observe(document.body,")
    return s[:a] + f + s[b:]
