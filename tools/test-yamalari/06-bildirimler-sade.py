CSS = r'''
/* ── Çan / Bildirimler: sade kart standardı ── */
#bildirimler-sayfa-content>div:first-child{display:flex;flex-direction:column;gap:var(--bosluk);margin-bottom:10px!important}
#bildirimler-sayfa-content>div:first-child>div{gap:var(--bosluk)!important;flex:none!important}
#bildirimler-sayfa-content>div:first-child .btn{height:46px;border-radius:var(--kart-r)!important;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px;background:color-mix(in srgb,var(--sade-g) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--sade-g) 26%,var(--border2))!important;color:var(--text2)!important;box-shadow:none!important;padding:0 10px}
#bildirimler-sayfa-content>div:first-child .btn[style*="background:var(--accent)"]{background:color-mix(in srgb,var(--b-dk) 30%,var(--surface))!important;border-color:var(--b-dk-k)!important;color:var(--text)!important}
#bildirimler-sayfa-content .bld-n{min-width:22px;height:22px;padding:0 6px;border-radius:99px;background:var(--b-no);color:#fff;font-size:12px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;line-height:1}
#bildirimler-sayfa-content .portal-not-item{--km:color-mix(in srgb,var(--k,var(--sade-g)) 56%,var(--sade-g));background:color-mix(in srgb,var(--km) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--km) 26%,var(--border2))!important;border-left:4px solid var(--km)!important;border-radius:var(--kart-r)!important;padding:12px 14px!important;margin-bottom:var(--bosluk)!important;box-shadow:none!important}
#bildirimler-sayfa-content .portal-not-item.bld-yeni{border-color:color-mix(in srgb,var(--km) 55%,var(--border2))!important;border-left-color:var(--km)!important}
#bildirimler-sayfa-content .portal-not-item [style*="font-size:13px"]{font-size:15px!important}
#bildirimler-sayfa-content .portal-not-item [style*="font-size:13.5px"]{font-size:15.5px!important}
#bildirimler-sayfa-content .portal-not-item [style*="font-size:12.5px"]{font-size:14px!important;line-height:1.45}
#bildirimler-sayfa-content .portal-not-item [style*="font-size:12px"]{font-size:13.5px!important}
#bildirimler-sayfa-content .portal-not-item [style*="font-size:11.5px"],#bildirimler-sayfa-content .portal-not-item [style*="font-size:11px"]{font-size:13px!important}
#bildirimler-sayfa-content .portal-not-item .badge{font-size:11.5px!important;padding:3px 9px;border-radius:99px;background:color-mix(in srgb,var(--b-no) 22%,var(--surface))!important;color:var(--text)!important;border:1px solid var(--b-no-k)!important}
#bildirimler-sayfa-content .portal-not-item .btn{height:44px;border-radius:var(--radius-sm)!important;font-size:14.5px;font-weight:600}
#bildirimler-sayfa-content .portal-not-item [style*="display:flex;gap:8px;margin-top:10px"]{gap:var(--bosluk)!important;margin-top:10px!important}
#bildirimler-sayfa-content #bildirim-okundu-btn{height:46px;border-radius:var(--kart-r)!important;font-size:14.5px}
#bildirimler-sayfa-content>div:not(:first-child)[style*="margin:14px 0 6px"]{font-size:12.5px!important;letter-spacing:.06em;text-transform:uppercase;margin:16px 4px 6px!important}
#bildirimler-sayfa-content .empty{padding:36px 0!important}
#bildirimler-sayfa-content .empty-text{font-size:15px;color:var(--text3)}
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    s=s.replace('</style>\n<script>',CSS+'</style>\n<script>')
    def r(a,b,n=1):
        nonlocal s
        assert s.count(a)==n,(s.count(a),a[:70])
        s=s.replace(a,b)
    r("${ad}${n>0?' ('+n+')':''}</button>`;","${ad}${n>0?'<span class=\"bld-n\">'+n+'</span>':''}</button>`;")
    r("""<div class="portal-not-item" style="border-left:3px solid ${renk};cursor:default;">""","""<div class="portal-not-item" style="--k:${renk};cursor:default;">""")
    r("""style="border:1.5px solid #d9ac52a6;cursor:pointer;" onclick="closeModal('m-bildirimler')""","""style="--k:var(--amber);cursor:pointer;" onclick="closeModal('m-bildirimler')""")
    r("""<div class="portal-not-item" style="${!n.okundu?'border-color:var(--purple);':''}" onclick""","""<div class="portal-not-item${!n.okundu?' bld-yeni':''}" style="${!n.okundu?'--k:var(--purple);':''}" onclick""")
    r("el.style.borderColor='var(--border)';const yeni","el.style.setProperty('--k','var(--sade-g)');el.classList.remove('bld-yeni');const yeni")
    r("""<div class="portal-not-item" style="cursor:pointer;${yeni?'border-color:'+b[2]+';':''}" onclick""","""<div class="portal-not-item${yeni?' bld-yeni':''}" style="cursor:pointer;--k:${b[2]};" onclick""")
    r("""<button class="btn btn-sm" style="flex:1;background:#34d3991f;color:var(--green);border:1px solid #34d39950;" onclick="onayKarar('${x.id}','onayla')">""","""<button class="btn btn-sm b-ok" style="flex:1;" onclick="onayKarar('${x.id}','onayla')">""")
    r("""<button class="btn btn-sm btn-danger" style="flex:1;" onclick="onayKarar('${x.id}','reddet')">""","""<button class="btn btn-sm b-no" style="flex:1;" onclick="onayKarar('${x.id}','reddet')">""")
    r("""<button class="btn btn-sm btn-ghost" style="width:100%;margin-top:6px;" onclick="onayKarar('${x.id}','geri')">""","""<button class="btn btn-sm b-nt" style="width:100%;margin-top:6px;" onclick="onayKarar('${x.id}','geri')">""")
    r("""<button class="btn btn-accent" style="width:100%;margin-bottom:12px;" id="bildirim-okundu-btn\"""","""<button class="btn b-dk" style="width:100%;margin-bottom:var(--bosluk);" id="bildirim-okundu-btn\"""")
    return s
