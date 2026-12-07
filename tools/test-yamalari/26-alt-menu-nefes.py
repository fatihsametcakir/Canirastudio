# TEST: Alt menüde seçili sekmenin işareti her sekmede aynı boyutta olsun. Kapsül yalnızca simgenin arkasında (52x32, hepsinde eşit);
# etiket kapsülün dışında, altta durur (yazı uzunluğu kapsülü değiştirmez). Sekmeler eşit genişlikte. Hesap/işlev değişmez.
CSS = r'''
/* ===== TEST: alt menü eşit kapsül ===== */
:root:root .bottom-nav{padding:6px 4px!important;min-height:66px}
:root:root .bottom-nav .nav-item{flex:1 1 0!important;min-width:0;padding:4px 0 4px!important;gap:3px;background:none!important;box-shadow:none!important;border-radius:0}
:root:root .bottom-nav .nav-item.active{background:none!important;box-shadow:none!important}
:root:root .bottom-nav .nav-item .nav-icon-wrap,:root:root .bottom-nav .nav-item:not(.active) .nav-icon-wrap,:root:root .bottom-nav .nav-item.active .nav-icon-wrap{width:52px;height:32px;margin:0;border:0;border-radius:16px;background:transparent;box-shadow:none;animation:none;color:var(--text2)}
:root:root .bottom-nav .nav-item.active .nav-icon-wrap{background:color-mix(in srgb,var(--item-color,var(--accent)) 26%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--item-color,var(--accent)) 45%,transparent);color:var(--item-color,var(--accent))}
:root[data-acik="1"]:root .bottom-nav .nav-item.active .nav-icon-wrap{color:color-mix(in srgb,var(--item-color,var(--accent)) 78%,#000)}
:root:root .bottom-nav .nav-item .nav-label{font-size:9.5px;line-height:1.15;letter-spacing:-.02em;white-space:nowrap;overflow:visible;text-overflow:clip;max-width:none;margin:0;text-align:center}
:root:root .bottom-nav .nav-item.active .nav-label{font-weight:800;color:var(--item-color,var(--accent))}
:root[data-acik="1"]:root .bottom-nav .nav-item.active .nav-label{color:color-mix(in srgb,var(--item-color,var(--accent)) 78%,#000)}
@media(max-width:380px){:root:root .bottom-nav .nav-item .nav-icon-wrap{width:46px}:root:root .bottom-nav .nav-item .nav-label{font-size:9px;letter-spacing:-.03em}}
:root:root .bottom-nav .eg-rozet-nav,:root:root .bottom-nav .nav-item.active.eg-uyari .eg-rozet-nav{top:-2px;right:4px}
:root:root .fab{bottom:calc(max(12px,calc(env(safe-area-inset-bottom) - 6px)) + 66px + 16px)}
:root:root .app:not(:has(#mainFab:not([style*="none"]))){padding-bottom:calc(max(12px,calc(env(safe-area-inset-bottom) - 6px)) + 90px + 16px)!important}
'''
def uygula(s):
    a = '</style>\n<script>'
    assert s.count(a) == 1
    return s.replace(a, CSS + a)
