
/* Dil değişince kutuya sığdırma: Türkçe tasarım referanstır (her satır, etiket, düğme, hap Türkçe'de tek satıra ve kutusuna sığar; kart yükseklikleri buna göre).
   EN/RU'da çevrilmiş metin ikinci satıra düşüyor ya da kutudan taşıyorsa, yazının puntosu (içindeki alt yazılarla orantılı) tek satıra sığana kadar küçülür (en çok %62'ye kadar).
   Bu hâlde bile sığmazsa normal (çok satırlı) görünüme döner. Türkçe'de hiçbir şeye dokunmaz; Türkçe'ye dönünce eski punto geri gelir.
   Hedef: içinde blok öğe olmayan, en çok 100 karakterlik metin öğeleri (satır, etiket, düğme, hap, sekme, başlık). Uzun paragraflara dokunulmaz. */
(function(){
  var FG=0,kayit=new Set(),bekle=false,YOK=/^(SCRIPT|STYLE|SVG|PATH|OPTION|SELECT|TEXTAREA|INPUT|CANVAS|HEAD|META|LINK|BR)$/i;
  var BLOK=/^(DIV|P|UL|OL|LI|TABLE|SECTION|HEADER|FOOTER|NAV|FORM|H1|H2|H3|H4|H5|H6)$/i;
  function oz(el){ // kendi metni var mı, blok çocuğu yok mu
    var kendi=false;
    for(var n=el.firstChild;n;n=n.nextSibling){
      if(n.nodeType===3){if(n.nodeValue.trim())kendi=true;}
      else if(n.nodeType===1){if(BLOK.test(n.tagName)||n.tagName==='BUTTON')return false;}
    }
    if(!kendi&&el.children.length>=2&&el.children.length<=4){ // "Brüt ₺" gibi iki parçalı hap: kendi metni yok, parçaları yan yana, tek satır
      var cs=getComputedStyle(el);
      if(/flex/.test(cs.display)&&cs.whiteSpace==='nowrap'&&[].every.call(el.children,function(c){return /^(SPAN|B|I|EM|STRONG)$/i.test(c.tagName)&&!c.children.length;}))return true;
    }
    return kendi;
  }
  function satirSay(el){
    var r=document.createRange();r.selectNodeContents(el);
    var t={};[].forEach.call(r.getClientRects(),function(q){if(q.width>1)t[Math.round(q.top/3)]=1;});
    return Object.keys(t).length;
  }
  // Uygulamanın kendi satır içi stilleri (örn. font-size:11.5px) silinmesin: ilk değer saklanır, sıfırlamada aynen geri yazılır
  function sp(el,p,v,imp){var o=el.__orj;if(!o){o=el.__orj={};el.__sO=el.getAttribute('style');}if(!(p in o))o[p]=[el.style.getPropertyValue(p),el.style.getPropertyPriority(p)];el.style.setProperty(p,v,imp?'important':'');el.__sA=el.getAttribute('style');}
  // Geri yazarken stil metni birebir eski haliyle döner (uygulamadaki [style*="font-size:11px"] gibi CSS kuralları eşleşmeye devam etsin); araya başka değişiklik girdiyse yalnızca bizim özellikler geri alınır
  function geri(el){var o=el.__orj;if(!o)return;
    if(el.getAttribute('style')===el.__sA){if(el.__sO===null)el.removeAttribute('style');else el.setAttribute('style',el.__sO);}
    else for(var p in o){if(o[p][0])el.style.setProperty(p,o[p][0],o[p][1]);else el.style.removeProperty(p);}
    el.__orj=null;el.__sO=el.__sA=undefined;}
  function sifirla(el){
    var d=el.__ds;if(!d)return;
    d.l.forEach(function(x){geri(x.e);});
    geri(el);
    if(el.__trk){el.__trk=false;el.removeAttribute('data-trk');}
    el.__ds=null;el.__dk=null;kayit.delete(el);
  }
  // Yazı, iç boşluğa (padding) taşmadan kutunun içeriğine sığmalı (rozet/hap kenarına değmesin)
  function icTasar(el){
    var cs=getComputedStyle(el),cw=el.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0);
    if(cw<=0)return false;
    if(/flex/.test(cs.display)&&el.children.length>=2&&!el.firstChild.nodeValue){ // iki parçalı hap: justify-content:space-between aralığı uzattığından parçaların doğal genişliği toplanır
      var g=parseFloat(cs.columnGap)||0,tw=g*(el.children.length-1);
      [].forEach.call(el.children,function(c){tw+=c.getBoundingClientRect().width;});
      return tw>cw-1;
    }
    var r=document.createRange();r.selectNodeContents(el);var b=r.getBoundingClientRect();
    return b.width>cw-1;
  }
  function uzunMu(el){return (el.textContent||'').replace(/\s+/g,' ').trim().length>40;}
  function disTasar(el){ // yazı, onu kırpan/saran üst kutunun (kart, açılır grup, pencere) sağ kenarından taşıyor mu
    var r=document.createRange();r.selectNodeContents(el);var b=r.getBoundingClientRect();if(!b.width)return false;
    for(var a=el.parentElement;a&&a!==document.body;a=a.parentElement){
      var c=getComputedStyle(a);
      if(/hidden|auto|scroll|clip/.test(c.overflowX)||/(sheet|kart|card|govde|odeme-kutu|ki-)/.test(String(a.className&&a.className.baseVal!==undefined?a.className.baseVal:a.className||''))){var ar=a.getBoundingClientRect();return b.right>ar.right-(parseFloat(c.paddingRight)||0)+.5;}
    }
    return b.right>innerWidth;
  }
  function sorunlu(el){return (uzunMu(el)?false:satirSay(el)>1)||el.scrollWidth>el.clientWidth+1||icTasar(el)||disTasar(el);}
  function uygula(el,key){
    var cs=getComputedStyle(el),d={l:[],nw:cs.whiteSpace!=='nowrap',mw:!parseFloat(cs.minWidth)};
    if(d.nw&&uzunMu(el))d.nw=false; // uzun açıklamalar birden çok satırda kalır, yalnızca puntosu küçülür
    if(d.nw)sp(el,'white-space','nowrap');
    if(d.mw&&/flex/.test(getComputedStyle(el.parentElement||el).display))sp(el,'min-width','0');else d.mw=false;
    function lhOlc(e,c){var v=c.lineHeight;if(/px$/.test(v))return parseFloat(v);if(c.display==='inline'||e.children.length)return 0;if(satirSay(e)!==1)return 0;var h=e.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom);return h>0?h:0;}
    d.l.push({e:el,f:parseFloat(cs.fontSize),h:lhOlc(el,cs)});
    el.querySelectorAll('*').forEach(function(c){if(c.closest('svg'))return;var cc=getComputedStyle(c),f=parseFloat(cc.fontSize);if(f&&!c.children.length)d.l.push({e:c,f:f,h:lhOlc(c,cc)});});
    el.__ds=d;kayit.add(el);
    var h0=0;if(cs.display!=='inline'){h0=el.getBoundingClientRect().height;if(cs.boxSizing!=='border-box')h0-=(parseFloat(cs.paddingTop)||0)+(parseFloat(cs.paddingBottom)||0)+(parseFloat(cs.borderTopWidth)||0)+(parseFloat(cs.borderBottomWidth)||0);}
    var ok=false;
    for(var k=0;k<=11;k++){
      var oran=1-k*.035;
      if(k)d.l.forEach(function(x){sp(x.e,'font-size',(Math.round(x.f*oran*2)/2)+'px',1);if(x.h)sp(x.e,'line-height',x.h+'px',1);});
      if(!sorunlu(el)){ok=true;break;}
    }
    if(!ok){ // en küçük puntoda da sığmadı: normal görünüme dön
      d.l.forEach(function(x){geri(x.e);});geri(el);
      d.l=[];d.nw=false;d.mw=false;
    }
    if(ok&&h0>0&&d.l.length)sp(el,'min-height',h0+'px',1); // yazı küçülse de kutu yüksekliği Türkçe'deki gibi kalır
    el.__dk=key;el.__fg=FG;
  }

  var TRK_BEL={},TRK_IMZA='',TRK_REV=null,TRK_REVL=null;
  function trkEk(){try{for(var k in TRK_EK){var v=String(k).trim();if(v){TRK_REV[v]=TRK_EK[k];delete TRK_BEL[v];}}}catch(e){}}
  function trkRev(){
    if(TRK_REVL===LANG&&TRK_REV){trkEk();return;}TRK_REV={};TRK_BEL={};TRK_REVL=LANG;
    try{var a=TRANSLATIONS[LANG],b=TRANSLATIONS.tr;for(var k in a){if(typeof a[k]==='string'&&typeof b[k]==='string'&&a[k].trim()&&a[k]!==b[k]){var kk=a[k].trim();if(kk in TRK_REV&&TRK_REV[kk]!==b[k].trim()){if(b[k].trim().length<TRK_REV[kk].length)TRK_REV[kk]=b[k].trim();}else TRK_REV[kk]=b[k].trim(); /* aynı EN metin iki Türkçe metne denk geliyorsa (Hepsi/Tümü) kısa olanın genişliği esas alınır */}}}catch(e){}
    try{if(!TX.built)txKur();TX[LANG].forEach(function(v,k){if(typeof v==='string'&&v.trim()&&!(v.trim() in TRK_REV))TRK_REV[v.trim()]=k;});}catch(e){}
    trkEk();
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
  // Yalnızca GÖRÜNEN öğeler ve yazıları: gizli ekrandaki 'Yükleniyor…' ya da sayan özet rakamı görünen ekranı yeniden sığdırmasın (pırpır yasağı)
  function trkGorunen(){var n=0,u=0,a=document.body.getElementsByTagName('*');for(var i=0;i<a.length;i++){var e=a[i];if(!e.offsetParent||e.classList.contains('stat-val')||e.classList.contains('para-b'))continue;n++;for(var c=e.firstChild;c;c=c.nextSibling)if(c.nodeType===3)u+=c.nodeValue.trim().length;}return n+'|'+u+'|'+document.body.scrollHeight;}
  window.__trkSifirla=function(){TRK_IMZA='';};
  function trKilit(){
    var imza=LANG+'|'+innerWidth+'|'+trkGorunen(),kopuk=false;
    kayit.forEach(function(e){if(!e.isConnected)kopuk=true;}); // içerik aynı kalsa da yeniden çizildiyse (eski kutular DOM'dan düştü) kilit yeniden uygulanır
    if(imza===TRK_IMZA&&!kopuk)return;
    kayit.forEach(function(e){if(!e.isConnected)kayit.delete(e);});
    kayit.forEach(sifirla);
    trkRev();
    var tum=document.body.querySelectorAll('*'),C=[];
    for(var i=0;i<tum.length;i++){
      var el=tum[i];
      if(YOK.test(el.tagName)||el.closest('svg,#toast-container,.toast,.drawer-hizli,.stat-val,#portal-hos-geldin'))continue;
      if(!oz(el)||!(el.offsetWidth||el.offsetHeight))continue;
      var m=(el.textContent||'').replace(/\s+/g,' ').trim();
      if(!m||m.length>600)continue;
      var cs=getComputedStyle(el);
      if(cs.display==='inline'||cs.display==='none'||/auto|scroll/.test(cs.overflowX))continue;
      C.push(el);
    }
    var sw=[],gor=new Set();
    C.forEach(function(el){
      var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),n;
      while((n=w.nextNode())){if(gor.has(n))continue;gor.add(n);var tr=trkMetin(n);if(tr!==null&&tr!==n.nodeValue)sw.push([n,n.nodeValue,tr]);}
    });
    var ol;
    try{
      sw.forEach(function(x){x[0].nodeValue=x[2];});
      ol=C.map(function(el){var r=el.getBoundingClientRect();return {w:r.width,h:r.height,l:satirSay(el)};});
    }finally{
      sw.forEach(function(x){x[0].nodeValue=x[1];}); // hata olsa bile metinler eski haline döner
    }
    C.forEach(function(el,i){
      var T=ol[i];if(!T.w||!T.h)return;
      var cs0=getComputedStyle(el);
      var kutu=el.tagName==='BUTTON'||/(^|[\s-])(btn|badge|pill|chip|tab|seg|hap|rozet)/.test(String(el.className&&el.className.baseVal!==undefined?el.className.baseVal:el.className||''))||(/rgba?\(/.test(cs0.backgroundColor)&&!/rgba?\([^)]*,\s*0\)$/.test(cs0.backgroundColor)&&cs0.backgroundColor!=='rgba(0, 0, 0, 0)')||(parseFloat(cs0.borderTopWidth)>0&&cs0.borderTopStyle!=='none');
      if(!kutu)return; // çerçevesiz/arka plansız düz yazı kutusu: Türkçe genişliğine kilitlenmez, genel sığdırıcı kapsayıcısına sığdırır
      var r=el.getBoundingClientRect(),ln=satirSay(el);
      if(Math.abs(r.width-T.w)<1.5&&Math.abs(r.height-T.h)<.9&&ln<=T.l)return;
      var cs=getComputedStyle(el);
      var d={l:[],nw:cs.whiteSpace!=='nowrap'&&T.l===1,mw:false,k:['width','min-width','max-width','height','box-sizing']};
      sp(el,'box-sizing','border-box',1);
      ['width','min-width','max-width'].forEach(function(p){sp(el,p,T.w+'px',1);});
      if(d.nw)sp(el,'white-space','nowrap');
      d.l.push({e:el,f:parseFloat(cs.fontSize)});
      el.querySelectorAll('*').forEach(function(c){if(c.closest('svg'))return;var f=parseFloat(getComputedStyle(c).fontSize);if(f&&!c.children.length)d.l.push({e:c,f:f});});
      el.__ds=d;el.__trk=true;el.setAttribute('data-trk','1');kayit.add(el);
      for(var k=0;k<=16;k++){
        if(k){var oran=1-k*.03;d.l.forEach(function(x){sp(x.e,'font-size',(Math.round(x.f*oran*2)/2)+'px',1);});}
        if(satirSay(el)<=T.l&&el.scrollWidth<=el.clientWidth+1&&!icTasar(el))break;
      }
      sp(el,'height',T.h+'px',1);
    });
    try{__mo.takeRecords();}catch(e){}
    TRK_IMZA=LANG+'|'+innerWidth+'|'+trkGorunen();
  }
  function hepsi(){
    bekle=false;
    if(LANG==='tr'){kayit.forEach(sifirla);TRK_IMZA='';return;}
    try{trKilit();}catch(e){window.__trkHata=e.message+' '+String(e.stack||'').split('\n')[1];}
    var adaylar=[],tum=document.body.querySelectorAll('*');
    for(var i=0;i<tum.length;i++){
      var el=tum[i];
      if(YOK.test(el.tagName)||el.closest('svg,.drawer-hizli,.stat-val,#portal-hos-geldin'))continue;
      if(el.__trk||el.closest('[data-trk]'))continue;
      if(el.__ds&&el.__dk&&el.__dk.split('|')[0]===(el.textContent||'').replace(/\s+/g,' ').trim()&&el.__dk.indexOf('|'+innerWidth+'|'+LANG+'|')>0&&el.__fg===FG)continue; // zaten sığdırıldı
      if(!oz(el))continue;
      var m=(el.textContent||'').replace(/\s+/g,' ').trim();
      if(!m||m.length>100)continue;
      adaylar.push([el,m]);
    }
    var isle=[];
    adaylar.forEach(function(a){
      var el=a[0];if(!el.offsetWidth&&!el.offsetHeight)return;
      var cs=getComputedStyle(el);if(cs.display==='inline'&&!el.closest('button,.btn,.badge')&&satirSay(el)<2)return;
      var key=a[1]+'|'+innerWidth+'|'+LANG+'|'+el.clientWidth;
      if(el.__dk===key&&el.__fg===FG)return;
      if(el.__ds)sifirla(el);
      if(sorunlu(el))isle.push([el,key]);else{el.__dk=key;el.__fg=FG;}
    });
    isle.forEach(function(x){uygula(x[0],x[1]);});
    // Yan yana eşit sekme/hap gruplarında hepsi aynı puntoda olsun (biri küçüldüyse kardeşleri de aynı puntoya iner)
    document.querySelectorAll('.og-seg,.tab-row,.seg-row').forEach(function(g){
      var k=[].slice.call(g.children);if(k.length<2)return;
      var en=1e9;k.forEach(function(c){var f=parseFloat(getComputedStyle(c).fontSize);if(f<en)en=f;});
      k.forEach(function(c){
        var f=parseFloat(getComputedStyle(c).fontSize);if(Math.abs(f-en)<.1)return;
        if(!c.__ds){c.__ds={l:[{e:c,f:f}],nw:false,mw:false};kayit.add(c);}
        sp(c,'font-size',en+'px',1);
      });
      k.forEach(function(c){ // sayı gibi iç öğeler düğmenin puntosuna oranlı kalsın (ayrı ayrı küçülmesin)
        c.querySelectorAll('*').forEach(function(ch){if(ch.__orj&&ch.style.fontSize)geri(ch);});
      });
      k.forEach(function(c){ // yazı küçülünce satır yüksekliği (dolayısıyla kutu boyu) Türkçe'dekiyle aynı kalsın
        var h=c.__lh;if(!h){var cc=getComputedStyle(c);h=/px$/.test(cc.lineHeight)?parseFloat(cc.lineHeight):0;}
        if(h)sp(c,'line-height',h+'px',1);
      });
    });
    // İmza, sığdırma BİTTİKTEN sonra alınır: kendi yaptığımız boy değişikliği 'ekran değişti' sayılıp her şey ikinci kez sığdırılmasın (pırpır yasağı)
    if(TRK_IMZA)TRK_IMZA=LANG+'|'+innerWidth+'|'+trkGorunen();
  }
  function planla(){if(!bekle){bekle=true;requestAnimationFrame(hepsi);}}
  window.__dilSigdir=hepsi;
  var __mo=new MutationObserver(planla);__mo.observe(document.body,{subtree:true,childList:true,characterData:true});
  window.addEventListener('resize',planla);window.addEventListener('load',planla);
  if(document.fonts){if(document.fonts.ready)document.fonts.ready.then(function(){FG++;planla();});if(document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',function(){FG++;window.__trkSifirla&&window.__trkSifirla();planla();});}
  setInterval(function(){if(LANG!=='tr'||kayit.size)planla();},1500);
})();
