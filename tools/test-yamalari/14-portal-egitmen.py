CSS = r'''
/* Öğrenci portalı + eğitmen paneli: sade kart standardı (taslak) */
#portal-screen,#egitmen-screen{--sade-g:var(--text)}
#portal-screen .portal-body{padding:12px 16px 40px}
#portal-hos-geldin{margin-bottom:12px!important}
#portal-ad{font-size:21px!important}
#portal-screen .portal-tab-row{display:grid!important;grid-template-columns:repeat(5,1fr);gap:4px!important;margin-bottom:12px;padding:3px;background:var(--surface);border:1px solid var(--border2);border-radius:12px}
#portal-screen .portal-tab{min-width:0!important;min-height:42px;display:flex;align-items:center;justify-content:center;padding:0 2px;font-size:12px;border:0;background:transparent;border-radius:9px;box-shadow:none;color:var(--text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#portal-screen .portal-tab.active{background:color-mix(in srgb,var(--green) 18%,var(--surface2));color:var(--text);font-weight:700;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--green) 40%,transparent)}
:is(#portal-screen,#egitmen-screen) .portal-card{background:var(--surface);border:1px solid var(--border2);border-radius:12px;padding:14px;margin-bottom:var(--bosluk,4px)}
:is(#portal-screen,#egitmen-screen) .odeme-sinif-grup{border:1px solid var(--border2);border-radius:12px;margin-bottom:var(--bosluk,4px)}
#egitmen-screen .eg-in{min-height:46px;font-size:15px}
#egitmen-screen .eg-chip{min-height:38px;padding:0 16px}
#egitmen-screen .eg-chip.active{background:color-mix(in srgb,var(--green) 18%,var(--surface2));color:var(--text);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--green) 40%,transparent);border-color:transparent}
#egitmen-screen .eg-ogsatir{margin-bottom:var(--bosluk,4px);min-height:52px}
#egitmen-screen .odeme-sinif-baslik{min-height:56px}
'''
def uygula(s):
    assert s.count('</style>\n<script>')==1
    return s.replace('</style>\n<script>',CSS+'</style>\n<script>')
