# Jack & Jill: stüdyo uygulamasındaki yeni tasarım standartlarına uyum (cam üst çubuk, sade düğme/kart/form, yazı tipi,
# genişletme okları, tek toast standardı, yanıp sönme yok, mat renkler, 4px dikey boşluk).
CSS = r'''
/* ===== Yeni tasarım standardı (stüdyo uygulamasıyla aynı) ===== */
:root{--bosluk:4px;--sade-g:#8d8d99;--kart-r:12px;--ok-boy:28px;
 --b-ok:#2c7a5b;--b-ok-k:#3f9873;--b-no:#a23a41;--b-no-k:#bd5057;--b-dk:#a8761f;--b-dk-k:#c58d2f;--b-in:#3f6b82;--b-in-k:#5f8fa6;--b-nt:rgba(238,232,218,.10);--b-nt-k:rgba(238,232,218,.30);
 --altin:#d9ac52;
 --cam-bg:color-mix(in srgb,var(--surface) 46%,transparent);--cam-kenar:rgba(255,255,255,.14);--cam-ic:rgba(255,255,255,.10);--cam-dugme:rgba(255,255,255,.08);--cam-golge:0 18px 40px -14px rgba(0,0,0,.8),0 2px 8px -2px rgba(0,0,0,.45)}
:root[data-acik="1"]{--sade-g:#6a6a75;--b-ok:#26694e;--b-ok-k:#1f5640;--b-no:#933038;--b-no-k:#7b252c;--b-dk:#8c620f;--b-dk-k:#71500b;--b-in:#2f5a70;--b-in-k:#274b5e;--b-nt:rgba(30,30,40,.06);--b-nt-k:rgba(30,30,40,.30);--altin:#8c620f;
 --cam-bg:color-mix(in srgb,var(--surface) 58%,transparent);--cam-kenar:rgba(60,45,20,.16);--cam-ic:rgba(255,255,255,.55);--cam-dugme:rgba(60,45,20,.07);--cam-golge:0 16px 34px -14px rgba(60,45,20,.38),0 2px 8px -2px rgba(60,45,20,.18)}

/* yazı tipi: stüdyo uygulamasıyla aynı (marka başlığı hariç) */
body,body *:not(.topbar-title):not(.topbar-title *){font-family:'Fraunces',Georgia,serif!important}

/* üst çubuk: yarı saydam cam */
:root:root .topbar{border:1px solid var(--cam-kenar)!important;border-radius:30px!important;background:var(--cam-bg)!important;backdrop-filter:blur(26px) saturate(180%)!important;-webkit-backdrop-filter:blur(26px) saturate(180%)!important;box-shadow:var(--cam-golge),inset 0 1px 0 var(--cam-ic)!important;min-height:58px;padding:0 10px 0 12px!important;gap:8px}
:root:root .topbar-tag{margin-left:auto;font-size:10.5px;font-weight:700;letter-spacing:.05em;color:var(--text2);background:var(--cam-dugme);border:1px solid var(--cam-kenar);box-shadow:inset 0 1px 0 var(--cam-ic);border-radius:16px;padding:6px 10px}
:root:root #langBtn{height:32px;min-width:40px;padding:0 11px!important;border-radius:16px!important;border:1px solid var(--cam-kenar)!important;background:var(--cam-dugme)!important;box-shadow:inset 0 1px 0 var(--cam-ic)!important;color:var(--text)!important;letter-spacing:.06em}

/* kartlar: sade, 4px dikey boşluk */
:root:root .card{border-radius:var(--kart-r);padding:16px;margin-bottom:var(--bosluk);border:1px solid var(--border2);border-left:4px solid var(--b-dk-k);animation:none}
:root:root .card.dark{background:var(--surface2)}
:root:root .eyebrow{color:var(--altin)}
:root:root .stack{gap:var(--bosluk)}
:root:root .btn-row{gap:var(--bosluk)}
:root:root .choice-grid{gap:var(--bosluk)}
:root:root .choice{border-radius:var(--kart-r);border:1px solid var(--border2)}
:root:root .choice:hover{transform:none;border-color:var(--b-dk-k);background:color-mix(in srgb,var(--b-dk) 14%,transparent)}
:root:root .choice:hover .ic{transform:none}

/* düğmeler: tek standart */
:root:root .btn{min-height:50px;border-radius:var(--radius-sm);font-size:15px;font-weight:700;box-shadow:none}
:root:root .btn-gold,:root:root .btn-danger-solid{border:1px solid transparent}
:root:root .btn-gold{background:var(--b-ok);border-color:var(--b-ok-k);color:#fff}
:root:root .btn-danger-solid{background:var(--b-no);border-color:var(--b-no-k);color:#fff}
:root:root .btn-outline{background:color-mix(in srgb,var(--b-dk) 16%,transparent);border:1px solid var(--b-dk-k);color:var(--text);box-shadow:none}
:root:root .btn-ghost,:root:root .card.dark .btn-ghost{background:var(--b-nt);border:1px solid var(--b-nt-k);color:var(--text)}
:root:root .btn-danger{background:color-mix(in srgb,var(--b-no) 16%,transparent);border:1px solid var(--b-no-k);color:var(--text)}
:root:root .iconbtn{width:44px;height:44px;flex:0 0 44px;border-radius:var(--radius-sm);border:1px solid var(--b-nt-k);background:var(--b-nt);color:var(--text)}
:root:root .iconbtn:hover{background:color-mix(in srgb,var(--b-dk) 16%,transparent);color:var(--text)}
:root:root .back-btn{background:var(--cam-dugme);border:1px solid var(--cam-kenar);color:var(--text);box-shadow:inset 0 1px 0 var(--cam-ic);min-height:40px;border-radius:20px}

/* form alanları */
:root:root label{font-size:12.5px;color:var(--text2);letter-spacing:.05em}
:root:root input[type=text],:root:root input[type=date],:root:root textarea,:root:root select{min-height:48px;border:1px solid var(--border2);border-radius:var(--radius-sm);background:color-mix(in srgb,var(--sade-g) 7%,var(--surface2));font-size:16px;box-shadow:none}
:root:root textarea{min-height:90px}
:root:root input:focus,:root:root textarea:focus,:root:root select:focus{border-color:var(--b-dk-k);box-shadow:0 0 0 3px color-mix(in srgb,var(--b-dk) 28%,transparent)}

/* seçili/vurgu renkleri: kırmızı yerine mat altın */
:root:root .num-btn.sel,:root:root .gender-btn.sel,:root:root .assign-chip.sel,:root:root .chip-nav.active{background:color-mix(in srgb,var(--b-dk) 24%,transparent);border-color:var(--b-dk-k);color:var(--text);box-shadow:none;animation:none}
:root:root .chip-nav.active{transform:none}
:root:root .crit-dot.active{background:var(--altin);transform:scale(1.4)}
:root:root .bib,:root:root .p-bib{background:color-mix(in srgb,var(--b-dk) 18%,transparent);border-color:var(--b-dk-k);color:var(--text)}
:root:root .p-bar{background:linear-gradient(180deg,var(--b-dk-k),var(--b-dk))}
:root:root .p-col.first .p-bib{box-shadow:0 0 0 5px color-mix(in srgb,var(--b-dk) 18%,transparent)}
:root:root .student-row-wrap:hover{border-color:var(--b-dk-k)}
:root:root .cfg-warn{background:color-mix(in srgb,var(--b-no) 14%,transparent);border-color:var(--b-no-k);color:var(--text)}
:root:root .stu-pick-toggle{background:var(--b-nt);color:var(--text);border:1px solid var(--b-nt-k);min-height:48px}
:root:root .stu-pick-panel{border-radius:var(--kart-r)}
:root:root .chip.on{background:color-mix(in srgb,var(--b-ok) 16%,transparent);border-color:var(--b-ok-k);color:var(--text)}
:root:root .chip.wait{background:color-mix(in srgb,var(--b-dk) 16%,transparent);border-color:var(--b-dk-k);color:var(--text);animation:none}
:root:root .progress-fill{animation:none;background:linear-gradient(90deg,var(--b-dk-k),var(--b-dk))}
:root:root .p-bar::after{animation:none;display:none}

/* genişletme okları: 28px yuvarlak çerçeveli */
.jj-ok{display:inline-flex;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:var(--ok-boy);height:var(--ok-boy);border-radius:50%;border:1.5px solid var(--b-dk-k);background:color-mix(in srgb,var(--b-dk-k) 14%,transparent);color:var(--b-dk-k);font-size:20px;font-weight:700;line-height:1;padding:0 0 2px;transition:transform .2s ease}
.jj-ok.open{transform:rotate(90deg)}
:root[data-acik="1"] .jj-ok{color:var(--b-dk);border-color:var(--b-dk);background:color-mix(in srgb,var(--b-dk) 12%,transparent)}

/* bildirim: tek standart, alt orta */
:root:root .toast{left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 24px);background:var(--surface2);color:var(--text);border:1px solid var(--border2);border-left:4px solid var(--b-ok-k);box-shadow:0 8px 20px -8px #000a;border-radius:12px;padding:11px 16px;max-width:calc(100vw - 32px);white-space:normal;text-align:center;font-size:13.5px}

/* onay penceresi: ortada, sade */
:root:root .modal-card{border-radius:var(--kart-r);border:1px solid var(--border2)}
'''
def uygula(s):
    a = '</style>'
    assert s.count(a) >= 1, 'style çapası'
    s = s.replace(a, CSS + a, 1)  # ilk </style> = uygulamanın kendi stil bloğu
    # akordeon okları (▲/▼) -> yuvarlak çerçeveli ok
    eski = '<div >${rs.openIndex===i ? "▲" : "▼"}</div>'
    assert s.count(eski) == 2, 'akordeon oku'
    s = s.replace(eski, '<span class="jj-ok${rs.openIndex===i?\' open\':\'\'}">›</span>')
    e2 = '<span id="stu-pick-toggle-arrow">▾</span>'
    assert s.count(e2) == 1
    s = s.replace(e2, '<span id="stu-pick-toggle-arrow" class="jj-ok">›</span>')
    e3 = 'if(arrow) arrow.textContent = acik ? "▴" : "▾";'
    assert s.count(e3) == 1
    s = s.replace(e3, 'if(arrow) arrow.classList.toggle("open", !!acik);')
    return s
