"""TEST: Öğrenci portalı ve eğitmen panelinde yönetici panelindeki cam üst çubuk + alt menü tasarımı.
Üst çubuk: cam kapsül, cam daire düğmeler (şifre, çıkış), cam dil hapı.
Öğrenci portalı: üstteki sekme satırı yerine yönetici paneliyle aynı alt menü (simge + etiket, eşit kapsül)."""
CSS = r"""
/* ===== TEST: portal + eğitmen paneli cam üst çubuk / alt menü ===== */
:root:root .portal-header{border:1px solid var(--cam-kenar)!important;border-radius:30px!important;background:var(--cam-bg)!important;backdrop-filter:blur(26px) saturate(180%)!important;-webkit-backdrop-filter:blur(26px) saturate(180%)!important;box-shadow:var(--cam-golge),inset 0 1px 0 var(--cam-ic)!important;min-height:58px;padding:0 9px 0 13px!important}
.portal-header .portal-marka{min-width:0;flex:1 1 auto;overflow:hidden}
.portal-header .portal-marka .topbar-title{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.portal-header .ph-sag{display:flex;align-items:center;gap:9px;flex:none}
:root:root .portal-header .ph-daire{width:40px;min-width:40px;height:40px;border-radius:50%!important;padding:0!important;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--cam-kenar)!important;background:var(--cam-dugme)!important;box-shadow:inset 0 1px 0 var(--cam-ic)!important;color:var(--text2);cursor:pointer;transition:transform .15s}
:root:root .portal-header .ph-daire:active{transform:scale(.92)}
.portal-header .ph-daire svg{width:19px;height:19px}
:root:root .portal-header .ph-cikis{color:#e5766a}
:root[data-acik="1"]:root .portal-header .ph-cikis{color:#a8281c}
:root:root .portal-header .ph-dil{height:32px;padding:0 11px!important;border-radius:16px!important;border:1px solid var(--cam-kenar)!important;background:var(--cam-dugme)!important;box-shadow:inset 0 1px 0 var(--cam-ic)!important;color:var(--text)!important;letter-spacing:.06em;font-size:11px;font-weight:700;cursor:pointer;flex:none}
@media(max-width:380px){:root:root #egitmen-screen .portal-header .portal-marka .topbar-title{flex-direction:column;align-items:flex-start;gap:0;line-height:1.05;overflow:visible}:root:root #egitmen-screen .portal-header .portal-marka .topbar-title span{font-size:13px}}
:root:root :is(#portal-screen,#egitmen-screen) .portal-body{padding-bottom:calc(max(12px,calc(env(safe-area-inset-bottom) - 6px)) + 66px + 28px)!important}
"""
SVG = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'
CIKIS_SVG = f'<svg {SVG}><path d="M14.5 4.5h-8a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8"/><path d="M10.5 12h10"/><path d="M17 8.5l3.5 3.5-3.5 3.5"/></svg>'
ANAHTAR_SVG = f'<svg {SVG}><circle cx="8" cy="15" r="4"/><path d="M10.9 12.1L20 3"/><path d="M16.5 6.5l2.5 2.5"/><path d="M14 9l2 2"/></svg>'

def nav(id_, renk, etiket_i18n, etiket, ikon):
    return (f'<button class="nav-item" id="ptab-{id_}" onclick="portalTab(\'{id_}\')" style="--item-color:{renk};">'
            f'<div class="nav-icon-wrap"><svg {SVG}>{ikon}</svg></div>'
            f'<span class="nav-label" data-i18n="{etiket_i18n}">{etiket}</span></button>')

PORTAL_NAV = ('<nav class="bottom-nav" id="portal-nav">'
  + nav('bilgiler','var(--cyan,#22d3ee)','bilgilerim','Bilgilerim','<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c.5-4 3.6-6.3 7.5-6.3s7 2.3 7.5 6.3"/>').replace('class="nav-item"','class="nav-item active"',1)
  + nav('takvim','var(--accent)','nav_takvim','Takvim','<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/>')
  + nav('odemeler','var(--green,#34d399)','nav_odemeler','Ödemeler','<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 14.5h4"/>')
  + nav('yoklama','var(--purple,#a78bfa)','katilim','Katılım','<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.3l2.6 2.6 5-5.2"/>')
  + nav('not','var(--amber,#fbbf24)','lbl_not','Not','<path d="M20 15.5a2.5 2.5 0 0 1-2.5 2.5H9l-4.5 3.5V6.5A2.5 2.5 0 0 1 7 4h10.5A2.5 2.5 0 0 1 20 6.5z"/>')
  + '</nav>')

def uygula(s):
    def r(a, b, n=1):
        assert s.count(a) == n, (s.count(a), a[:90])
        return s.replace(a, b)
    s = r('</style>\n<script>\n/* iPhone çentik', CSS + '</style>\n<script>\n/* iPhone çentik')
    # Portal üst çubuk sağ grubu
    s = r('''    <div style="display:flex;align-items:center;gap:8px;">
      <button id="langBtnPortal" onclick="cycleLang()" title="Dil / Language / Язык" style="background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);border-radius:99px;padding:5px 10px;font-size:11px;font-weight:600;color:#fff;cursor:pointer;flex-shrink:0;transition:transform .2s cubic-bezier(.34,1.56,.64,1);">TR</button>
      <button class="btn cikis-btn" style="font-size:12px;padding:7px 13px;" onclick="portalCikis()" data-i18n="cikis">→ Çıkış</button>
    </div>''', f'''    <div class="ph-sag">
      <button id="langBtnPortal" class="ph-dil" onclick="cycleLang()" title="Dil / Language / Язык">TR</button>
      <button class="ph-daire ph-cikis" onclick="portalCikis()" data-i18n-title="eg_cikis" title="Çıkış" aria-label="Çıkış">{CIKIS_SVG}</button>
    </div>''')
    # Eğitmen üst çubuk sağ grubu
    s = r('''    <div style="display:flex;align-items:center;gap:8px;">
      <button id="langBtnEg" onclick="cycleLang()" title="Dil / Language / Язык" style="background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);border-radius:99px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;color:var(--text);">TR</button>
      <button class="btn" style="background:var(--surface2);color:var(--text2);border:1px solid var(--border2);font-size:12px;padding:7px 11px;border-radius:8px;" onclick="egSifreModal(false)">🔑</button>
      <button class="btn cikis-btn" style="font-size:12px;padding:7px 13px;" onclick="egitmenCikis()" data-i18n="eg_cikis">Çıkış</button>
    </div>''', f'''    <div class="ph-sag">
      <button id="langBtnEg" class="ph-dil" onclick="cycleLang()" title="Dil / Language / Язык">TR</button>
      <button class="ph-daire" onclick="egSifreModal(false)" data-i18n-title="sifre_degistir" title="Şifre Değiştir" aria-label="Şifre Değiştir">{ANAHTAR_SVG}</button>
      <button class="ph-daire ph-cikis" onclick="egitmenCikis()" data-i18n-title="eg_cikis" title="Çıkış" aria-label="Çıkış">{CIKIS_SVG}</button>
    </div>''')
    # Portal sekme satırı -> alt menü
    i = s.index('    <div class="portal-tab-row" style="flex-wrap:wrap;gap:5px;">')
    j = s.index('    <div id="portal-icerik"></div>', i)
    s = s[:i] + s[j:]
    s = r('''    <div id="portal-icerik"></div>
  </div>
</div>''', '''    <div id="portal-icerik"></div>
  </div>
  ''' + PORTAL_NAV + '''
</div>''')
    s = r('''  <div class="portal-body" style="padding-bottom:96px;">''', '''  <div class="portal-body">''')
    s = r("document.querySelectorAll('.portal-tab-row')", "document.querySelectorAll('.portal-tab-row,#portal-nav')", 2)
    s = r("  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{el.placeholder=t(el.getAttribute('data-i18n-ph'));});",
          "  document.querySelectorAll('[data-i18n-ph]').forEach(el=>{el.placeholder=t(el.getAttribute('data-i18n-ph'));});\n  document.querySelectorAll('[data-i18n-title]').forEach(el=>{const v=t(el.getAttribute('data-i18n-title'));el.title=v;el.setAttribute('aria-label',v);});")
    return s
