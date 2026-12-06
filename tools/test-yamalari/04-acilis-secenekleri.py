"""TEST-only: açılış tasarımı seçenekleri A ve B (değerlendirme için). Her açılışta sırayla m->a->b gösterir.
GERİ ALMAK: bu dosyayı sil, python3 tools/test-uret.py çalıştır."""
CSS = r'''
/* Açılış tasarım seçenekleri (test) */

#splash[data-v="a"]{padding-top:max(12.5vh,68px)}
#splash[data-v="a"] .sp-mark{width:min(40vw,160px);margin-bottom:20px}
#splash[data-v="a"] .sp-gold{font-size:min(9.6vw,38px)!important;font-weight:500!important;letter-spacing:.16em!important;margin-right:-.24em}
#splash[data-v="a"] .sp-logo>span{font-size:min(14.5vw,58px)!important;font-style:italic;font-weight:600!important;margin-top:2px!important;letter-spacing:.02em!important}
#splash[data-v="a"] .sp-logo em{display:flex!important;align-items:center;justify-content:center;gap:14px;color:#cdb67a!important;opacity:1!important;margin:18px 0 0!important;font-size:12.5px!important;letter-spacing:.42em!important}
#splash[data-v="a"] .sp-logo em::before,#splash[data-v="a"] .sp-logo em::after{content:'';flex:1 1 0;max-width:46px;height:1px;background:linear-gradient(90deg,transparent,#c8963a)}
#splash[data-v="a"] .sp-logo em::after{background:linear-gradient(270deg,transparent,#c8963a)}
:root[data-acik="1"] #splash[data-v="a"] .sp-logo em{color:#6e4c0c!important}
#splash[data-v="a"] .sp-line{margin-top:26px!important}
#splash[data-v="a"] .sp-imza small{opacity:1!important;color:#cdb67a}
:root[data-acik="1"] #splash[data-v="a"] .sp-imza small{color:#6e4c0c}
#splash[data-v="a"] .sp-taclar{transform:translateY(26px) scale(1.12)}


#splash[data-v="b"]{padding-top:max(14.5vh,78px)}
#splash[data-v="b"] .sp-logo{position:relative}
#splash[data-v="b"] .sp-logo::before{content:'';position:absolute;left:50%;top:-26px;width:min(66vw,258px);height:min(66vw,258px);margin-left:calc(min(66vw,258px)/-2);border-radius:50%;border:1px solid color-mix(in srgb,#d9ac52 55%,transparent);background:radial-gradient(circle,color-mix(in srgb,#d9ac52 14%,transparent),transparent 68%);box-shadow:0 0 0 7px color-mix(in srgb,#d9ac52 7%,transparent);pointer-events:none}
#splash[data-v="b"] .sp-mark{width:min(40vw,156px);margin-top:20px;margin-bottom:44px}
#splash[data-v="b"] .sp-gold{font-size:min(12.5vw,50px)!important;letter-spacing:.05em!important}
#splash[data-v="b"] .sp-logo>span{font-size:min(8.2vw,32px)!important;font-style:italic;font-weight:500!important;letter-spacing:.2em!important;margin-top:8px!important}
#splash[data-v="b"] .sp-logo em{color:#cdb67a!important;opacity:1!important;font-size:11.5px!important;letter-spacing:.5em!important;margin-top:16px!important}
:root[data-acik="1"] #splash[data-v="b"] .sp-logo em{color:#6e4c0c!important}
#splash[data-v="b"] .sp-line{margin-top:24px!important;width:150px!important}
#splash[data-v="b"] .sp-glow{top:auto!important;bottom:6%;margin:0 0 0 -230px!important;height:300px!important;border-radius:50%;opacity:.8}
#splash[data-v="b"] .sp-imza small{opacity:1!important;color:#cdb67a}
:root[data-acik="1"] #splash[data-v="b"] .sp-imza small{color:#6e4c0c}
#splash[data-v="b"] .sp-taclar{transform:translateY(28px) scale(1.1)}

#splash .sp-vet{position:absolute;left:50%;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 4px);transform:translateX(-50%);z-index:5;padding:3px 12px;border-radius:99px;font:600 11px 'DM Sans',sans-serif;letter-spacing:.06em;color:#fff;background:#b3303acc;border:1px solid #ffffff40}
'''
JS = r'''
<script>
/* TEST: açılış tasarım seçeneği. Her açılışta sırayla: m (şimdiki) → a → b. ?acilis=a|b|m sabitler, ?acilis=hepsi döngüye döner. */
(function(){try{
  var sp=document.getElementById('splash');if(!sp)return;
  var q=(new URLSearchParams(location.search)).get('acilis'),v;
  if(q==='a'||q==='b'||q==='m'){v=q;localStorage.setItem('acilisSabit',q);}
  else{if(q==='hepsi')localStorage.removeItem('acilisSabit');v=localStorage.getItem('acilisSabit');
    if(!v){var n=+localStorage.getItem('acilisN')||0;v=['m','a','b'][n%3];localStorage.setItem('acilisN',String(n+1));}}
  sp.setAttribute('data-v',v);
  var e=document.createElement('div');e.className='sp-vet';e.textContent='Açılış: '+({m:'Şimdiki',a:'A Hiyerarşi',b:'B Altın Sahne'}[v]);sp.appendChild(e);
}catch(x){}})();
</script>
'''
ANC = '<script>\n/* Açılış logosu: harfler soldan ve sağdan gelir */'
def uygula(s):
    assert s.count(ANC)==1,s.count(ANC)
    s=s.replace(ANC,JS+ANC)
    a='</style>\n<script>'
    assert s.count(a)==1
    return s.replace(a,CSS+a)
