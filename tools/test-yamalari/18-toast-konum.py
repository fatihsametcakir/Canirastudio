CSS = r'''
/* ── Bildirim (toast) konumu ve görünümü: alt orta, tek satır, tüm temalarda aynı ── */
#toast-container{position:fixed!important;left:0!important;right:0!important;bottom:calc(env(safe-area-inset-bottom,0px) + 112px)!important;transform:none!important;width:auto!important;padding:0 16px;box-sizing:border-box;display:flex!important;flex-direction:column;align-items:center!important;gap:6px!important;pointer-events:none;z-index:2147482500!important}
:root:root .toast{position:static!important;left:auto!important;bottom:auto!important;animation:none!important;display:flex!important;align-items:center;justify-content:center;gap:12px;width:max-content;max-width:min(440px,100%)!important;box-sizing:border-box;padding:11px 18px!important;white-space:normal!important;text-align:center;line-height:1.35;font-size:14px!important;font-weight:600!important;opacity:0;transform:translateY(10px)!important;transition:opacity .22s,transform .22s}
:root:root .toast.show{opacity:1;transform:none!important}
:root:root .toast button{flex:0 0 auto;white-space:nowrap!important;min-height:34px;padding:0 14px!important;border-radius:99px!important;border:1.5px solid color-mix(in srgb,var(--text) 45%,transparent)!important;background:transparent!important;color:var(--text)!important;font-size:13px!important;font-weight:700}
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    return s.replace('</style>\n<script>',CSS+'</style>\n<script>')
