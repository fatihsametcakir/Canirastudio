CSS = r'''
/* ── Bağlantı durumu çubuğu ── */
#bag-bar{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 70px);z-index:2147481000;display:none;align-items:center;gap:10px;padding:10px 12px 10px 16px;border-radius:var(--kart-r);background:var(--surface);border:1px solid color-mix(in srgb,var(--b-dk-k) 55%,var(--border2));border-left:4px solid var(--b-dk-k);box-shadow:0 8px 20px -8px #000a;color:var(--text);font-size:14px;line-height:1.35}
#bag-bar.goster{display:flex}
#bag-bar span{flex:1}
#bag-bar button{flex:0 0 auto;height:40px;padding:0 14px;border-radius:var(--radius-sm);background:var(--b-nt);border:1px solid var(--b-nt-k);color:var(--text);font-weight:700;font-size:14px;cursor:pointer}
'''
JS = r'''
<script>
(function(){
var L=function(tr,en,ru){return (typeof LANG!=='undefined'&&LANG==='en')?en:(LANG==='ru'?ru:tr);};
var bar=null;
function kur(){if(bar)return bar;bar=document.createElement('div');bar.id='bag-bar';bar.setAttribute('role','status');
  bar.innerHTML='<span></span><button type="button"></button>';document.body.appendChild(bar);
  bar.querySelector('button').onclick=function(){if(navigator.onLine){bar.classList.remove('goster');try{if(typeof renderAll==='function')renderAll();}catch(e){}}else{bar.querySelector('button').textContent='…';setTimeout(function(){bar.querySelector('button').textContent=L('Tekrar dene','Retry','Повторить');},700);}};
  return bar;}
function goster(){var b=kur();b.querySelector('span').textContent=L('Bağlantı yok. Yaptığın değişiklikler kaydedilmeyebilir.','No connection. Your changes may not be saved.','Нет соединения. Изменения могут не сохраниться.');
  b.querySelector('button').textContent=L('Tekrar dene','Retry','Повторить');b.classList.add('goster');}
function gizle(){if(bar)bar.classList.remove('goster');if(typeof showToast==='function')showToast(L('Bağlantı geri geldi ✓','Back online ✓','Соединение восстановлено ✓'));}
window.addEventListener('offline',goster);
window.addEventListener('online',gizle);
if(typeof navigator!=='undefined'&&navigator.onLine===false)setTimeout(goster,800);
})();
</script>
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    i=s.rindex('</body>')
    return s[:i]+JS+s[i:]
