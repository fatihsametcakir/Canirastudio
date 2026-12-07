# TEST: Alt menüde seçili sekmenin adı kapsülün kenarlarına çok yakındı. Kapsüle iç boşluk eklenir (alt/üst/yan),
# dar ekranda yazı biraz küçülür; + düğmesi ve sayfa sonu boşluğu yeni yüksekliğe göre yukarı alınır.
CSS = r'''
/* ===== TEST: alt menü iç boşluk ===== */
:root:root .bottom-nav{padding:6px 4px!important;min-height:68px}
:root:root .bottom-nav .nav-item{padding:8px 4px 10px;gap:3px}
:root:root .bottom-nav .nav-item .nav-label{line-height:1.15}
@media(max-width:380px){:root:root .bottom-nav .nav-item .nav-label{font-size:9px!important;letter-spacing:-.02em}:root:root .bottom-nav .nav-item{padding-left:2px;padding-right:2px}}
:root:root .fab{bottom:calc(max(12px,calc(env(safe-area-inset-bottom) - 6px)) + 68px + 16px)}
:root:root .app:not(:has(#mainFab:not([style*="none"]))){padding-bottom:calc(max(12px,calc(env(safe-area-inset-bottom) - 6px)) + 92px + 16px)!important}
'''
def uygula(s):
    a = '</style>\n<script>'
    assert s.count(a) == 1
    return s.replace(a, CSS + a)
