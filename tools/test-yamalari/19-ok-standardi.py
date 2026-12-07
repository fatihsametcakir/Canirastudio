CSS = r'''
/* ── Genişletme okları: her yerde aynı yuvarlak çerçeve (28px, kartın sol rengiyle) ── */
:root:root{--ok-boy:28px}
:root:root :is(.acc-arrow,.odeme-sinif-chevron,.eg-chev,.chev-btn:not(.chev-kucuk),.video-kart .vk-chevron),
:root:root :is(.gg-card,.kart-acc-baslik)::after{
  --oc:color-mix(in srgb,var(--grup-renk,var(--kart-renk,var(--gg-c,var(--ic,var(--accent))))) 60%,var(--sade-g,var(--text)));
  display:inline-flex!important;align-items:center;justify-content:center;flex:none;box-sizing:border-box;
  width:var(--ok-boy)!important;height:var(--ok-boy)!important;border-radius:50%!important;
  border:1.5px solid var(--oc)!important;background:color-mix(in srgb,var(--oc) 14%,transparent)!important;
  color:var(--oc)!important;box-shadow:none!important;font-size:20px!important;font-weight:700;line-height:1;padding:0 0 2px!important;
}
:root:root .acc-arrow.open{color:var(--oc)!important}
:root:root :is(#pg-egitmenler,#pg-egitmen-panel,#pg-kayit-taslak) .kart-acc-baslik::after{--oc:color-mix(in srgb,var(--text) 50%,transparent);display:inline-flex!important;align-items:center;justify-content:center;flex:none;box-sizing:border-box;width:var(--ok-boy)!important;height:var(--ok-boy)!important;border-radius:50%!important;border:1.5px solid var(--oc)!important;background:color-mix(in srgb,var(--oc) 14%,transparent)!important;color:var(--text2)!important;box-shadow:none!important;font-size:20px!important;font-weight:700;line-height:1;padding:0 0 2px!important}
:root:root :is(.gelir-row,.reten-kart) .chev-btn:not(.chev-kucuk){width:var(--ok-boy)!important;height:var(--ok-boy)!important;border:1.5px solid var(--oc)!important;background:color-mix(in srgb,var(--oc) 14%,transparent)!important;color:var(--oc)!important}
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    a="""<span style="font-size:18px;color:var(--text3);line-height:1;transition:transform .2s;transform:rotate(${kapaliAcik?'90':'0'}deg);">›</span>"""
    assert s.count(a)==1
    s=s.replace(a,"""<span class="chev-btn" style="transition:transform .2s;transform:rotate(${kapaliAcik?'90':'0'}deg);">›</span>""")
    b="""<span style="font-size:14px;color:var(--text3);transition:transform .15s;display:inline-block;transform:rotate(${acik?90:0}deg);">›</span>"""
    assert s.count(b)==1
    s=s.replace(b,"""<span class="chev-btn" style="transition:transform .15s;transform:rotate(${acik?90:0}deg);">›</span>""")
    c="""<span style="font-size:18px;color:var(--text3);">›</span>"""
    assert s.count(c)==2
    s=s.replace(c,"""<span class="chev-btn">›</span>""")
    return s
