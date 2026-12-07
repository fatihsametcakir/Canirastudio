# TEST: Üst çubuk + alt menü, "cam" (liquid glass) tarzı yeni tasarım önerisi.
# Çubuklar yüzen ve yarı saydam kalır (arkadaki içerik kaydırırken bulanık görünür); altın halkalar yerine ince ışık çizgisi,
# seçili sekme yükselen daire yerine kendi renginde cam kapsül. Tüm öğeler korunur.
# Geri almak için bu dosyayı sil ve `python3 tools/test-uret.py` çalıştır.
CSS = r'''
/* ===== TEST: cam tarzı üst + alt çubuk ===== */
:root{--cam-bg:color-mix(in srgb,var(--surface) 46%,transparent);--cam-kenar:rgba(255,255,255,.14);--cam-ic:rgba(255,255,255,.10);--cam-dugme:rgba(255,255,255,.08);--cam-golge:0 18px 40px -14px rgba(0,0,0,.8),0 2px 8px -2px rgba(0,0,0,.45)}
:root[data-acik="1"]{--cam-bg:color-mix(in srgb,var(--surface) 58%,transparent);--cam-kenar:rgba(60,45,20,.16);--cam-ic:rgba(255,255,255,.55);--cam-dugme:rgba(60,45,20,.07);--cam-golge:0 16px 34px -14px rgba(60,45,20,.38),0 2px 8px -2px rgba(60,45,20,.18)}

/* ---- ÜST ÇUBUK ---- */
:root:root .topbar{border:1px solid var(--cam-kenar)!important;border-radius:30px!important;background:var(--cam-bg)!important;backdrop-filter:blur(26px) saturate(180%)!important;-webkit-backdrop-filter:blur(26px) saturate(180%)!important;box-shadow:var(--cam-golge),inset 0 1px 0 var(--cam-ic)!important;min-height:58px;padding:0 10px 0 9px!important}
:root:root html.ios-notch .topbar{border-radius:30px!important}
/* hamburger, zil, geri: aynı cam daire */
:root:root .hamburger,:root:root .notif-btn,:root:root .back-btn{width:40px!important;min-width:40px!important;height:40px!important;border-radius:50%!important;padding:0!important;border:1px solid var(--cam-kenar)!important;background:var(--cam-dugme)!important;box-shadow:inset 0 1px 0 var(--cam-ic)!important;transition:transform .15s}
:root:root .back-btn{color:#e8c36a!important}
:root[data-acik="1"]:root .back-btn{color:#7a5410!important}
/* dil: cam hap */
:root:root #langBtn{height:32px;padding:0 11px!important;border-radius:16px!important;border:1px solid var(--cam-kenar)!important;background:var(--cam-dugme)!important;box-shadow:inset 0 1px 0 var(--cam-ic)!important;color:var(--text)!important;letter-spacing:.06em}
:root:root #topbar-sag{gap:9px!important}
/* kullanıcı adı satırı marka altında okunur kalır */
:root:root .topbar-sub{color:var(--text2);font-size:10.5px;letter-spacing:.06em;opacity:.9}

/* ---- ALT MENÜ ---- */
:root:root .bottom-nav{border:1px solid var(--cam-kenar)!important;border-radius:32px!important;background:var(--cam-bg)!important;backdrop-filter:blur(26px) saturate(180%)!important;-webkit-backdrop-filter:blur(26px) saturate(180%)!important;box-shadow:var(--cam-golge),inset 0 1px 0 var(--cam-ic)!important;padding:5px 3px!important;min-height:62px;gap:0}
:root:root .bottom-nav::before{display:none!important}
:root:root .bottom-nav .nav-item{padding:6px 0 5px;gap:2px;flex:1 1 auto;padding-left:2px;padding-right:2px;border-radius:24px;color:var(--text3);min-width:0;transition:background .25s,box-shadow .25s,color .25s}
:root:root .bottom-nav .nav-item .nav-icon-wrap,:root:root .bottom-nav .nav-item:not(.active) .nav-icon-wrap,:root:root .bottom-nav .nav-item.active .nav-icon-wrap{width:28px;height:26px;margin-top:0;border:0;border-radius:0;background:transparent;box-shadow:none;animation:none;color:var(--text2)}
:root:root .bottom-nav .nav-item .nav-icon-wrap svg{width:22px;height:22px}
:root:root .bottom-nav .nav-item:not(.active) .nav-label{display:block;font-size:9.5px;letter-spacing:-.01em;font-weight:600;color:var(--text3);opacity:1;margin-top:0;white-space:nowrap;overflow:visible;text-overflow:clip;max-width:none}
:root:root .bottom-nav .nav-item.active{background:color-mix(in srgb,var(--item-color,var(--accent)) 26%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--item-color,var(--accent)) 45%,transparent),inset 0 1px 0 var(--cam-ic)}
:root:root .bottom-nav .nav-item.active .nav-icon-wrap{color:var(--item-color,var(--accent))}
:root:root .bottom-nav .nav-item.active .nav-label{font-size:9.5px;letter-spacing:-.01em;white-space:nowrap;overflow:visible;text-overflow:clip;max-width:none;font-weight:800;color:var(--item-color,var(--accent));margin-top:0}
:root[data-acik="1"]:root .bottom-nav .nav-item.active .nav-label,:root[data-acik="1"]:root .bottom-nav .nav-item.active .nav-icon-wrap{color:color-mix(in srgb,var(--item-color,var(--accent)) 78%,#000)}
:root:root .bottom-nav .eg-rozet-nav,:root:root .bottom-nav .nav-item.active.eg-uyari .eg-rozet-nav{top:-3px;right:-5px}
'''
def uygula(s):
    a = '</style>\n<script>'
    assert s.count(a) == 1, 'CSS çapası bulunamadı'
    return s.replace(a, CSS + a)
