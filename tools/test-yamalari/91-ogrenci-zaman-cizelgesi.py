"""Öğrenci zaman çizelgesi (Fatih 14 Aralık; teknik adı: vertical timeline / activity feed): Öğrenci geçmişi penceresi düz liste yerine
dikey çizgi üzerinde renkli noktalar (olay rengi; içi pencere zemini, çerçevesi olay rengi), ay başlıklarıyla ('Aralık 2026') gruplu.
Olaylar, metinler ve sıra aynı. Yalnızca görünüm; koyu+açık."""
CSS = """<style id="zc-css">
.zc{position:relative}
.zc::before{content:"";position:absolute;left:17px;top:6px;bottom:10px;width:2px;border-radius:2px;background:color-mix(in srgb,var(--text) 16%,transparent)}
.zc-olay{position:relative;display:flex;align-items:flex-start;gap:12px;padding:8px 4px}
.zc-olay>div:first-child{position:relative;z-index:1;background:var(--surface)!important;border:1.5px solid currentColor;box-shadow:0 0 0 3px var(--surface)}
.zc-ay{position:relative;z-index:1;display:inline-block;margin:10px 0 2px;padding:2px 10px;border-radius:10px;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text2);background:var(--surface2);border:1px solid var(--border2)}
.zc-ay:first-child{margin-top:0}
</style>
"""
A1 = "  el.innerHTML=olaylar.map(g=>{\n    const bilgi=olayBilgi[g.olay]||{ikon:'•',renk:'var(--text3)',metin:g.olay};\n    const dObj=new Date(g.tarih+'T00:00:00');\n"
B1 = "  let _zcAy='';\n  el.innerHTML='<div class=\"zc\">'+olaylar.map(g=>{\n    const bilgi=olayBilgi[g.olay]||{ikon:'•',renk:'var(--text3)',metin:g.olay};\n    const dObj=new Date(g.tarih+'T00:00:00');\n    let _ayBas='';const _ayk=String(g.tarih||'').slice(0,7);if(_ayk!==_zcAy){_zcAy=_ayk;_ayBas='<div class=\"zc-ay\">'+dObj.toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}\n"
A2 = "    return `<div style=\"display:flex;align-items:flex-start;gap:10px;padding:10px 4px;border-bottom:1px solid var(--border);\">\n      <div style=\"width:26px;height:26px;border-radius:50%;background:${bilgi.renk}22;color:${bilgi.renk};"
B2 = "    return `${_ayBas}<div class=\"zc-olay\">\n      <div style=\"width:26px;height:26px;border-radius:50%;background:${bilgi.renk}22;color:${bilgi.renk};"
A3 = "    </div>`;\n  }).join('');\n  openModal('m-ogrenci-gecmisi');\n}"
B3 = "    </div>`;\n  }).join('')+'</div>';\n  openModal('m-ogrenci-gecmisi');\n}"
def uygula(s):
    i = s.index("function openOgrenciGecmisi(ogId){")
    j = s.index("\nfunction ", i+10)
    g = s[i:j]
    for a,b in ((A1,B1),(A2,B2),(A3,B3)):
        assert g.count(a)==1, a[:70]
        g=g.replace(a,b)
    s = s[:i]+g+s[j:]
    return s.replace('</head>', CSS + '</head>', 1)
