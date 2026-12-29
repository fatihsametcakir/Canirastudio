// Bölünmüş sayfanın dosyası (stil/betik) inmezse yarım sayfa görünmesin: bol.js (canlı, test) ve derle.js (Test 2) aynı korumayı koyar
module.exports = (klasorAd, CANLI) => {
const METIN = CANLI ? { tr: ['Sayfa tam inmedi. İnternetinizi kontrol edin.', 'Yeniden Dene'], en: ['The page did not load fully. Check your internet connection.', 'Try Again'], ru: ['Страница загрузилась не полностью. Проверьте интернет.', 'Повторить'] } : { tr: ['Test sayfası tam inmedi. İnternetinizi kontrol edin.', 'Yeniden Dene'] };
// Canlıda 2 yenileme de yetmezse tek dosyalık yedek sayfa (kaynak.html) açılır; o da açılamazsa uyarı (graceful fallback)
const YEDEK = CANLI ? `if(n===2){window.name='parca:3';window.stop();location.replace('kaynak.html'+location.search+location.hash);return;}` : '';
const KORUMA = `<script id="parca-koruma">(function(){var bitti=false,n=+(/^parca:(\\d)$/.exec(window.name)||[])[1]||0;
addEventListener('error',function(e){if(bitti&&e.target===window){e.stopImmediatePropagation();e.preventDefault();return;}var x=e.target,u=x&&(x.src||x.href)||'';if(bitti||u.indexOf('${klasorAd}/')<0)return;bitti=true;
if(n<2){window.name='parca:'+(n+1);window.stop();setTimeout(function(){location.reload();},600);return;}
${YEDEK}var M=${JSON.stringify(METIN)},d='tr';try{d=localStorage.getItem('appLang')||d;}catch(_){}M=M[d]||M.tr;
window.name='';window.stop();document.documentElement.innerHTML='<body style="background:#000;color:#eee;font:16px sans-serif;text-align:center;padding:40vh 24px 0"><p>'+M[0]+'</p><button style="padding:12px 24px;font-size:16px" onclick="location.reload()">'+M[1]+'</button></body>';},true);
addEventListener('load',function(){if(!bitti&&n)window.name='';});})();</script>`;
return KORUMA;
};
