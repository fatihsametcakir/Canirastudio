# TEST: Üst çubuk (header) + alt menü yeni tasarım önerisi.
# Yüzen kapsül yerine ekrana yaslı, sade çubuklar. Tüm öğeler korunur (menü, marka, şube, zil, dil, canlı nokta, geri, 6 sekme, rozetler).
# Geri almak için bu dosyayı sil ve `python3 tools/test-uret.py` çalıştır.
CSS = r'''
/* ===== TEST: üst + alt çubuk yeniden tasarımı ===== */
:root{--cubuk-cizgi:color-mix(in srgb,#d9ac52 38%,transparent);--cubuk-bg:color-mix(in srgb,var(--surface) 90%,var(--bg));--sade-kenar:color-mix(in srgb,var(--text) 13%,transparent);}
:root[data-acik="1"]{--cubuk-cizgi:color-mix(in srgb,#9a6f1c 45%,transparent);}

/* ---- ÜST ÇUBUK: ekrana yaslı, altta tek ince altın çizgi ---- */
:root:root .topbar{top:0!important;left:0!important;transform:none!important;width:100%!important;max-width:none!important;border-radius:0!important;border:0!important;border-bottom:1px solid var(--cubuk-cizgi)!important;background:var(--cubuk-bg)!important;box-shadow:0 8px 18px -14px rgba(0,0,0,.7)!important;min-height:calc(56px + env(safe-area-inset-top))!important;padding:env(safe-area-inset-top) max(12px,calc((100% - 456px)/2)) 0!important;box-sizing:border-box}
:root:root html.ios-notch .topbar,html.ios-notch :root:root .topbar{border-radius:0!important}
/* hamburger: altın halka yerine sade, yumuşak köşeli düğme */
:root:root .hamburger{width:40px!important;height:40px!important;border-radius:12px!important;border:1px solid var(--sade-kenar)!important;background:color-mix(in srgb,var(--text) 6%,transparent)!important;box-shadow:none!important}
:root:root .hamburger:active{background:color-mix(in srgb,var(--text) 12%,transparent)!important}
/* zil ve geri: aynı ölçü, aynı sade kutu */
:root:root .notif-btn{width:40px!important;height:40px!important;border-radius:12px!important;box-shadow:none!important;border:1px solid var(--sade-kenar)!important;background:color-mix(in srgb,var(--text) 6%,transparent)!important}
:root:root .back-btn{width:40px!important;min-width:40px!important;height:40px!important;border-radius:12px!important;padding:0!important;border:1px solid var(--sade-kenar)!important;background:color-mix(in srgb,var(--text) 6%,transparent)!important;box-shadow:none!important;color:#e0b457!important}
:root[data-acik="1"]:root .back-btn{color:#7a5410!important}
/* dil düğmesi: turkuaz hap yerine sade metin kutusu */
:root:root #langBtn{height:32px;min-width:40px;padding:0 10px!important;border-radius:10px!important;border:1px solid var(--sade-kenar)!important;background:transparent!important;box-shadow:none!important;outline:0!important;color:var(--text2)!important;letter-spacing:.06em}
:root:root #topbar-sag{gap:10px!important}
/* içerik çubuğun altından başlar */
:root:root .app{padding-top:calc(56px + env(safe-area-inset-top) + 12px)}

/* ---- ALT MENÜ: ekrana yaslı; seçili sekme, yükselen daire yerine renkli hap ---- */
:root:root .bottom-nav{bottom:0!important;left:0!important;transform:none!important;width:100%!important;max-width:none!important;border-radius:0!important;border:0!important;border-top:1px solid var(--cubuk-cizgi)!important;background:var(--cubuk-bg)!important;box-shadow:0 -8px 18px -14px rgba(0,0,0,.7)!important;padding:6px max(6px,calc((100% - 480px)/2)) max(8px,calc(env(safe-area-inset-bottom) - 2px))!important;min-height:0!important;box-sizing:border-box}
:root:root .bottom-nav::before{display:none!important}
:root:root .bottom-nav .nav-item{padding:2px 0 0;gap:3px;color:var(--text3);min-width:0}
:root:root .bottom-nav .nav-item:not(.active) .nav-icon-wrap{width:52px;height:30px;border-radius:15px;border:0;background:transparent;color:var(--text2);box-shadow:none;margin-top:0}
:root:root .bottom-nav .nav-item.active .nav-icon-wrap{width:52px;height:30px;border-radius:15px;margin-top:0;border:0;background:color-mix(in srgb,var(--item-color,var(--accent)) 24%,transparent);color:var(--item-color,var(--accent));box-shadow:none;animation:none}
:root:root .bottom-nav .nav-item .nav-icon-wrap svg{width:21px;height:21px}
:root:root .bottom-nav .nav-item:not(.active) .nav-label{display:block;font-size:10px;font-weight:600;color:var(--text3);opacity:1;margin-top:0}
:root:root .bottom-nav .nav-item.active .nav-label{font-size:10px;font-weight:800;color:var(--item-color,var(--accent));margin-top:0}
/* uyarı rozeti (!) simgeye göre yeniden konumlanır */
:root:root .bottom-nav .eg-rozet-nav{top:-2px;right:6px}
:root:root .bottom-nav .nav-item.active.eg-uyari .eg-rozet-nav{top:-2px;right:6px}
/* artı düğmesi ve bildirimler alt menünün üstünde kalır */
:root:root .fab{bottom:calc(max(8px,env(safe-area-inset-bottom)) + 78px)}
:root:root #toast-container{bottom:calc(env(safe-area-inset-bottom,0px) + 84px)!important}
:root:root .app:not(:has(#mainFab)){padding-bottom:calc(max(8px,env(safe-area-inset-bottom)) + 74px + 24px)!important}
'''
def uygula(s):
    a = '</style>\n<script>'
    assert s.count(a) == 1, 'CSS çapası bulunamadı'
    return s.replace(a, CSS + a)
