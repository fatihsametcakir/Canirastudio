# Ders Videoları: kare kartlar yerine alt alta dikdörtgen satır kartları (sade kart standardı); açılınca videolar altında listelenir.
CSS = r'''
/* ===== Ders Videoları: dikdörtgen satır kartları ===== */
:root:root:root #videolar-list.video-grid{display:flex!important;flex-direction:column;gap:var(--bosluk)!important}
:root:root:root .video-kart{--k:color-mix(in srgb,var(--vk-c,#999) 56%,var(--sade-g));aspect-ratio:auto!important;grid-column:auto;display:block!important;padding:0!important;margin:0!important;min-height:0;overflow:visible!important;position:relative;cursor:pointer;
 background:color-mix(in srgb,var(--k) 9%,var(--surface))!important;border:1px solid color-mix(in srgb,var(--k) 30%,var(--border2))!important;border-left:4px solid var(--k)!important;border-radius:var(--kart-r,12px)!important;box-shadow:none!important}
:root:root:root .video-kart .vk-satir{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 12px;min-height:60px;box-sizing:border-box}
:root:root:root .video-kart .vk-ikon{flex:none;margin:0!important;font-size:20px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:10px;background:color-mix(in srgb,var(--k) 16%,transparent);opacity:1}
:root:root:root .video-kart .vk-metin{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;align-items:flex-start}
:root:root:root .video-kart .vk-ad{margin:0!important;font-size:15px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
:root:root:root .video-kart .vk-badge{background:transparent;border:none;padding:0;font-size:12px;color:var(--text2)}
:root:root:root .video-kart .vk-dots{position:static!important;flex:none;width:32px;height:32px;border-radius:50%;background:var(--b-nt,var(--surface2));border:1px solid var(--b-nt-k,var(--border2));color:var(--text);font-size:16px}
:root:root:root .video-kart .vk-chevron{position:static!important;top:auto!important;right:auto!important;margin:0!important;transform:none!important;flex:none;--oc:var(--k)}
:root:root:root .video-kart.expanded .vk-chevron{transform:rotate(180deg)!important}
:root:root:root .video-kart .vk-menu{top:48px;left:auto;right:48px}
:root:root:root .video-kart>div[id^=vs-videos-]{margin:0!important;padding:0 10px 10px 10px}
:root:root:root .video-kart>div[id^=vs-videos-]>div{gap:var(--bosluk)!important}
:root:root:root .video-kart>div[id^=vs-videos-] a{background:var(--surface2)!important;border:1px solid var(--border2)!important;border-radius:var(--radius-sm,10px)!important}
'''
ESKI_BASLA = '''      <div class="vk-renk-bar" style="background:${renk};"></div>
      <span class="vk-chevron">⌄</span>
      <span class="vk-dots" onclick="event.stopPropagation();toggleVideoMenu('${vs.id}')">⋯</span>
'''
YENI_BASLA = '''      <div class="vk-satir">
      <div class="vk-ikon">🎬</div>
      <div class="vk-metin"><div class="vk-ad">${vs.ad}</div><span class="vk-badge" id="vs-badge-${vs.id}">${badgeMetin}</span></div>
      <span class="vk-dots" onclick="event.stopPropagation();toggleVideoMenu('${vs.id}')">⋯</span>
      <span class="vk-chevron">⌄</span>
      </div>
'''
ESKI_SON = '''      <div class="vk-ikon">🎬</div>
      <div class="vk-ad">${vs.ad}</div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <span class="vk-badge" id="vs-badge-${vs.id}">${badgeMetin}</span>
      </div>
      ${acik?`<div id="vs-videos-${vs.id}" style="margin-top:12px;"></div>`:''}'''
YENI_SON = '''      ${acik?`<div id="vs-videos-${vs.id}"></div>`:''}'''
def uygula(s):
    a = "</style>\n<script>"
    assert s.count(a) == 1
    s = s.replace(a, CSS + a)
    for e, y in ((ESKI_BASLA, YENI_BASLA), (ESKI_SON, YENI_SON)):
        assert s.count(e) == 1, e[:40]
        s = s.replace(e, y)
    return s
