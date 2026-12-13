"""İkon sistemi + renk anlamı (Fatih 14 Aralık; teknik adı: icon system / line icons + semantic color system):
(1) Uygulamadaki renkli emojiler (🏠 🎓 🧾 🥶 📅 🔒 💳 ⚠️ 🔔 …, ~90 tür) telefondan bağımsız tek tip ince çizgisel SVG ikona çevrilir
(stroke 1.7, 1.08em); renk varsayılan altın (koyu #d9ac52 / açık #9a6f1c), düğme/hap/rozet/renkli yazı içinde yazının rengi.
Çevirme: innerHTML ile yazılan metinde (etiket dışı metin; option/textarea/script/style hariç) ve DOM'a sonradan eklenen/baştan
duran metin düğümlerinde. Kapsam dışı: açılış ekranı, alt menü, form alanları, Kaydet kutlaması (canvas). Tipografik işaretler
(✓ ✕ ✎ ★ ✦ ➕ ♀ ♂) olduğu gibi. (2) Renk anlamı: Aktif Sınıf kartında grup dersi hapı yeşil, özel ders hapı cyan (Bugünün akışı ile
aynı). Yalnızca görünüm."""
IC = {
 '🔒':'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 '🔐':'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 '🥶':'<path d="M12 12L12.0 3.0M12.0 6.4l2.1 -2.1M12.0 6.4l-2.1 -2.1M12 12L4.2 7.5M7.2 9.2l-0.8 -2.9M7.2 9.2l-2.9 0.8M12 12L4.2 16.5M7.2 14.8l-2.9 -0.8M7.2 14.8l-0.8 2.9M12 12L12.0 21.0M12.0 17.6l-2.1 2.1M12.0 17.6l2.1 2.1M12 12L19.8 16.5M16.8 14.8l0.8 2.9M16.8 14.8l2.9 -0.8M12 12L19.8 7.5M16.8 9.2l2.9 0.8M16.8 9.2l0.8 -2.9"/>',
 '❄':'<path d="M12 12L12.0 3.0M12.0 6.4l2.1 -2.1M12.0 6.4l-2.1 -2.1M12 12L4.2 7.5M7.2 9.2l-0.8 -2.9M7.2 9.2l-2.9 0.8M12 12L4.2 16.5M7.2 14.8l-2.9 -0.8M7.2 14.8l-0.8 2.9M12 12L12.0 21.0M12.0 17.6l-2.1 2.1M12.0 17.6l2.1 2.1M12 12L19.8 16.5M16.8 14.8l0.8 2.9M16.8 14.8l2.9 -0.8M12 12L19.8 7.5M16.8 9.2l2.9 0.8M16.8 9.2l0.8 -2.9"/>',
 '💰':'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
 '👤':'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>',
 '🗑':'<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 '🚫':'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
 '⛔':'<circle cx="12" cy="12" r="9"/><path d="M7 12h10"/>',
 '📅':'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 '🔍':'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
 '🔎':'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
 '🔑':'<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
 '⏸':'<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
 '👁':'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 '🙈':'<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.5 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',
 '📥':'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
 '📤':'<path d="M12 15V3M7 8l5-5 5 5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
 '📝':'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
 '✏':'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
 '📋':'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4"/>',
 '🔗':'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 '⭐':'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
 '🎬':'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M3 11h18M7 7l2-4M13 7l2-4"/>',
 '📜':'<path d="M7 3h11a2 2 0 0 1 2 2v2h-4"/><path d="M16 7v12a2 2 0 0 1-4 0v-1H4v1a2 2 0 0 0 2 2h8"/><path d="M7 3a2 2 0 0 0-2 2v13"/><path d="M9 8h4M9 12h4"/>',
 '💳':'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
 '🎉':'<path d="M4 20 9 7l8 8z"/><path d="M14 3v2M19 5l-1.5 1.5M21 10h-2M15 9l1-1"/>',
 '🥳':'<path d="M4 20 9 7l8 8z"/><path d="M14 3v2M19 5l-1.5 1.5M21 10h-2M15 9l1-1"/>',
 '⏳':'<path d="M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9M17 3c0 5-5 5-5 9s5 4 5 9"/>',
 '⌛':'<path d="M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9M17 3c0 5-5 5-5 9s5 4 5 9"/>',
 '🎌':'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 '🚩':'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 '🛠':'<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 1.3-1.3a4 4 0 0 0-5-5L3 10.3 6.3 7l2.4 2.4"/>',
 '⚙':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
 '🎛':'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
 '💬':'<path d="M4 5h16v11H9l-5 4z"/>',
 '⚠':'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h0"/>',
 '❗':'<path d="M12 4v11M12 19h0"/>',
 '🎓':'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v5"/>',
 '📷':'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 '🎶':'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
 '🎵':'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
 '💵':'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h0M18 12h0"/>',
 '💸':'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h0M18 12h0"/>',
 '📊':'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 '📈':'<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
 '📉':'<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>',
 '📱':'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
 '📲':'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
 '📞':'<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
 '📵':'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M3 3l18 18"/>',
 '🏆':'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
 '🐞':'<rect x="7" y="8" width="10" height="13" rx="5"/><path d="M12 8v13M9 5l1.5 3M15 5l-1.5 3M3 13h4M17 13h4M4 19l3-2M20 19l-3-2"/>',
 '🏫':'<path d="M3 21h18M5 21V10l7-5 7 5v11M10 21v-5h4v5"/>',
 '🏢':'<path d="M3 21h18M6 21V4h12v17M10 8h0M14 8h0M10 12h0M14 12h0M10 16h4v5h-4z"/>',
 '🏦':'<path d="M3 21h18M3 10h18L12 4zM6 10v8M10 10v8M14 10v8M18 10v8"/>',
 '🏠':'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
 '🏋':'<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>',
 '🎯':'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 '👨‍🏫':'<circle cx="9" cy="7" r="3"/><path d="M3 21v-1a6 6 0 0 1 12 0v1"/><path d="M16 4h5v6h-5"/>',
 '🧑‍🏫':'<circle cx="9" cy="7" r="3"/><path d="M3 21v-1a6 6 0 0 1 12 0v1"/><path d="M16 4h5v6h-5"/>',
 '👥':'<circle cx="9" cy="8" r="3.5"/><path d="M2 21v-1a7 7 0 0 1 14 0v1"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 21v-1a7 7 0 0 0-4-6.3"/>',
 '👪':'<circle cx="9" cy="8" r="3.5"/><path d="M2 21v-1a7 7 0 0 1 14 0v1"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 21v-1a7 7 0 0 0-4-6.3"/>',
 '☁':'<path d="M7 18a5 5 0 1 1 .8-9.9A6 6 0 0 1 19 10a4 4 0 0 1-1 8z"/>',
 '⏱':'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>',
 '🕐':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 '⚖':'<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>',
 '🌍':'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
 '💾':'<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
 '🤝':'<path d="M2 11l4-4 4 2 3-2 4 1 5 3M2 11l6 6a2 2 0 0 0 3 0l1-1 1 1a2 2 0 0 0 3 0l5-5"/>',
 '💃':'<circle cx="13" cy="4" r="2"/><path d="M13 7l-3 5 4 2-2 8M10 12l-4-2M14 9l4-1"/>',
 '🎨':'<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 4 1 5-1a9 9 0 0 0-7-12z"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16" cy="10" r="1"/>',
 '🎁':'<rect x="3" y="8" width="18" height="5"/><path d="M5 13v8h14v-8M12 8v13M12 8S10 3 7.5 4.5 9 8 12 8zM12 8s2-5 4.5-3.5S15 8 12 8z"/>',
 '📄':'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
 '🧾':'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
 '✅':'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 '❌':'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
 '🔔':'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 '💤':'<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
 '🌙':'<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
 '🙋':'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7 6 6 0 0 1-5-3l-2-4a1.5 1.5 0 0 1 2.5-1.5L8 13"/>',
 '👋':'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7 6 6 0 0 1-5-3l-2-4a1.5 1.5 0 0 1 2.5-1.5L8 13"/>',
 '🛡':'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
 '🎂':'<path d="M4 21h16v-8H4zM4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 2.5 1 4 0M12 13V9M12 6a1 1 0 0 0 0-3"/>',
 '✉':'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
 '🚑':'<path d="M3 12h4l2-4 3 8 2-4h7"/>',
 '🖨':'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
 '📦':'<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
 '🎭':'<path d="M4 4h10v6a5 5 0 0 1-10 0zM10 10h10v6a5 5 0 0 1-10 0"/>',
}
CSS = """<style id="ikon-sistemi-css">
.ik{width:1.08em;height:1.08em;vertical-align:-.17em;flex:none;display:inline-block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;color:#d9ac52}
:root[data-acik="1"] .ik{color:#9a6f1c}
:is(button,.btn,.badge,.bil-hap,.ba-hap,.sd-hap,[class*="badge"],[class*="hap"],[class*="pill"],[class*="chip"],[style*="color:"],.pay-alert,.toast,.empty-icon,a) > .ik,
:is(button,.btn,.badge,[class*="badge"],[class*="hap"],[class*="chip"],.toast) .ik{color:currentColor!important}
.empty-icon .ik{width:28px;height:28px;stroke-width:1.5}
</style>
"""
import json
def js():
    return """<script id="ikon-sistemi-js">
(function(){try{
  var IC="""+json.dumps(IC,ensure_ascii=False)+""";
  var anahtar=Object.keys(IC).sort(function(a,b){return b.length-a.length;});
  var RX=new RegExp('('+anahtar.map(function(k){return k.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&');}).join('|')+')\\uFE0F?','g');
  function svg(k){return '<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">'+IC[k]+'</svg>';}
  var YASAK={OPTION:1,TEXTAREA:1,TITLE:1,SCRIPT:1,STYLE:1,INPUT:1,SELECT:1,svg:1,SVG:1,CANVAS:1};
  /* innerHTML metnindeki emoji'ler (yalnızca etiket dışındaki metin; option/textarea/script/style içi hariç) */
  function donustur(h){
    if(typeof h!=='string'||!RX.test(h)){RX.lastIndex=0;return h;}RX.lastIndex=0;
    var parca=h.split(/(<[^>]*>)/),ic=null;
    for(var i=0;i<parca.length;i++){var p=parca[i];
      if(p.charAt(0)==='<'){var m=/^<\\s*(\\/)?\\s*([a-zA-Z0-9]+)/.exec(p);if(m){var ad=m[2].toLowerCase();if(!m[1]&&/^(option|textarea|title|script|style)$/.test(ad))ic=ad;else if(m[1]&&ad===ic)ic=null;}continue;}
      if(!ic&&p)parca[i]=p.replace(RX,function(_,k){return svg(k);});}
    return parca.join('');
  }
  function kapsam(el){return el&&el.closest&&!el.closest('#splash')&&!el.closest('.bottom-nav');}
  var D=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
  if(D&&D.set&&D.configurable){
    Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,enumerable:D.enumerable,get:D.get,set:function(v){
      if(typeof v==='string'&&kapsam(this)&&!YASAK[this.tagName])v=donustur(v);
      D.set.call(this,v);
    }});
  }
  /* textContent ile yazılan ve sayfada baştan duran metinler */
  function metinTara(kok){
    if(!kok)return;
    var w=document.createTreeWalker(kok,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode;if(!p||YASAK[p.tagName]||!kapsam(p)||(p.closest&&p.closest('svg,option,textarea,select')))return NodeFilter.FILTER_REJECT;RX.lastIndex=0;return RX.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP;}});
    var ns=[];while(w.nextNode())ns.push(w.currentNode);
    ns.forEach(function(n){RX.lastIndex=0;var t=n.nodeValue,frag=document.createElement('template');
      frag.innerHTML=t.replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c];}).replace(RX,function(_,k){return svg(k);});
      n.parentNode.replaceChild(frag.content,n);});
  }
  function hepsi(){metinTara(document.body);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hepsi);else hepsi();
  new MutationObserver(function(ml){for(var i=0;i<ml.length;i++){var m=ml[i];
    if(m.type==='characterData'){if(m.target.parentNode)metinTara(m.target.parentNode);}
    else for(var j=0;j<m.addedNodes.length;j++){var a=m.addedNodes[j];if(a.nodeType===3){if(a.parentNode)metinTara(a.parentNode);}else if(a.nodeType===1)metinTara(a);}
  }}).observe(document.body||document.documentElement,{childList:true,subtree:true,characterData:true});
}catch(e){}})();
</script>
"""

A = "      +_bh('bil-donem','<b style=\"font-weight:600;\">'+bugunDers+' '+t('sinif_kucuk_ders')+'</b>')\n      +_bh('bil-manuel','🎓 <b style=\"font-weight:600;\">'"
B = "      +_bh('bil-manuel','<b style=\"font-weight:600;\">'+bugunDers+' '+t('sinif_kucuk_ders')+'</b>')\n      +_bh('bil-donem','🎓 <b style=\"font-weight:600;\">'"
def uygula(s):
    assert s.count(A)==1
    s = s.replace(A,B)
    s = s.replace('</head>', CSS+'</head>', 1)
    i = s.rindex('</body>')
    return s[:i] + js() + s[i:]
