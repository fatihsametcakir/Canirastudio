"""TEST-only: Ödemeler > sınıf detayı > öğrenci kartları yeni görünüm (kart standardı, duruma göre sol çubuk,
yalnız bekleyen öğrencide dolu 'Ödeme Al'; bekleyenler üstte, iki grup etiketi). Bilgiler ve işlevler aynı.
GERİ ALMAK: bu dosyayı sil, python3 tools/test-uret.py çalıştır."""
CSS = r'''
/* Ödemeler sınıf içi öğrenci kartları (Aralık 2026) */
.odeme-sinif-body .odeme-card.oc-odendi{--k:color-mix(in srgb,var(--green) 56%,var(--sade-g))}
.odeme-sinif-body .odeme-card.oc-bekliyor{--k:color-mix(in srgb,var(--accent) 56%,var(--sade-g))}
.odeme-sinif-body .odeme-card.oc-dondu{--k:color-mix(in srgb,var(--amber) 56%,var(--sade-g))}
.odeme-sinif-body .odeme-card.oc-kapali,.odeme-sinif-body .odeme-card.oc-eski{--k:var(--sade-g)}
:root:root:root .page .odeme-sinif-body .odeme-card[class*="oc-"]{padding:10px 12px!important;margin-bottom:var(--bosluk)!important;border-radius:var(--kart-r)!important;background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 26%,var(--border2))!important;border-left:4px solid var(--k)!important;box-shadow:none!important}
.odeme-card .oc-ad{font-size:14.5px!important;font-weight:600!important;color:var(--text)}
.odeme-card .oc-alt{font-size:11.5px!important;color:var(--text2)!important;margin-top:1px}
.odeme-card .oc-top{font-family:Fraunces,serif;font-size:14px!important;font-weight:600!important;color:var(--text)!important;margin-top:3px!important}
.odeme-sinif-body .odeme-card .badge{font-size:10.5px!important;font-weight:600;padding:2px 9px;border-radius:99px;background:transparent!important;border:1px solid color-mix(in srgb,var(--k) 75%,transparent)!important;color:color-mix(in srgb,var(--k) 100%,var(--text) 35%)!important}
.odeme-card .oc-aksiyon{gap:4px!important;margin-top:8px!important;flex-wrap:nowrap!important}
.odeme-card .oc-aksiyon .btn:not(.wa-btn){padding:7px 10px!important;font-size:12.5px!important}
.odeme-card .oc-aksiyon .btn{min-height:34px;border-radius:var(--radius-sm)!important}
:root:root:root .odeme-card.oc-odendi .oc-aksiyon .btn.b-ok,:root:root:root .odeme-card.oc-dondu .oc-aksiyon .btn.b-ok,:root:root:root .odeme-card.oc-eski .oc-aksiyon .btn.b-ok{background:color-mix(in srgb,var(--b-ok) 14%,transparent)!important;border-color:color-mix(in srgb,var(--b-ok-k) 70%,transparent)!important;color:color-mix(in srgb,var(--b-ok-k) 100%,var(--text) 30%)!important}
.odeme-card .oc-aksiyon .wa-btn{flex:0 0 auto}
/* Bekleyen / diğer grup etiketleri */
.oy-etiket{display:flex;align-items:center;gap:8px;margin:8px 2px 4px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--text3)}
.oy-etiket:first-child{margin-top:2px}
.oy-etiket::after{content:'';flex:1;height:1px;background:var(--border2)}
.oy-etiket b{color:var(--text)}
'''
GRUPLA = r'''
// Sınıf içinde ödemesi bekleyenler üstte, diğerleri altta (yalnız iki grup da varsa etiketlenir); grup içi sıra korunur
function odemeGrupla(){
  document.querySelectorAll('.odeme-sinif-body').forEach(function(b){
    var k=[].slice.call(b.children).filter(function(e){return e.classList&&e.classList.contains('odeme-card')&&/(^|\s)oc-/.test(e.className);});
    var bek=k.filter(function(e){return e.classList.contains('oc-bekliyor');}),dig=k.filter(function(e){return !e.classList.contains('oc-bekliyor');});
    if(!bek.length||!dig.length)return;
    function et(t,n){var d=document.createElement('div');d.className='oy-etiket';d.innerHTML=t+' <b>'+n+'</b>';return d;}
    var tb=LANG==='en'?'Awaiting payment':LANG==='ru'?'Ожидают оплаты':'Ödeme bekleyen',td=LANG==='en'?'Paid & other':LANG==='ru'?'Оплатили и прочие':'Ödeyen / diğer';
    [et(tb,bek.length)].concat(bek,[et(td,dig.length)],dig).forEach(function(e){b.appendChild(e);});
  });
}
'''
def uygula(s):
    BAS="""html+=`<div class="odeme-card" style="${donduruldu?'opacity:.7;':''}">"""
    assert s.count(BAS)==1
    i=s.index(BAS);j=s.index("    });\n    html+=`</div></div>`;",i)
    seg=s[i:j]
    def r(a,b):
        nonlocal seg
        assert seg.count(a)==1,(seg.count(a),a[:70])
        seg=seg.replace(a,b)
    r(BAS,"""html+=`<div class="odeme-card oc-${k._eski?'eski':donduruldu?'dondu':(kapali&&!odendi)?'kapali':odendi?'odendi':'bekliyor'}" style="${donduruldu?'opacity:.7;':''}">""")
    r("""<div style="font-size:13px;font-weight:500;">${og.ad} ${og.soyad||''}</div>""","""<div class="oc-ad" style="font-size:13px;font-weight:500;">${og.ad} ${og.soyad||''}</div>""")
    r("""<div class="tek-satir-sigdir" style="font-size:11px;color:var(--text2);">${k._eski?""","""<div class="tek-satir-sigdir oc-alt" style="font-size:11px;color:var(--text2);">${k._eski?""")
    r("""<div style="font-size:11px;color:var(--text2);margin-top:2px;font-weight:600;">${top.toLocaleString(LC())} ₺</div>""","""<div class="oc-top" style="font-size:11px;color:var(--text2);margin-top:2px;font-weight:600;">${top.toLocaleString(LC())} ₺</div>""")
    r("""<div style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap;">""","""<div class="oc-aksiyon" style="display:flex;gap:5px;margin-top:9px;flex-wrap:wrap;">""")
    s=s[:i]+seg+s[j:]
    A="  el.innerHTML=html;\n}\n\nfunction renderGelir(){"
    assert s.count(A)==1,s.count(A)
    s=s.replace(A,"  el.innerHTML=html;\n  try{odemeGrupla();}catch(e){}\n}\n"+GRUPLA+"\nfunction renderGelir(){")
    assert s.count('</style>\n<script>')==1
    return s.replace('</style>\n<script>',CSS+'</style>\n<script>')
