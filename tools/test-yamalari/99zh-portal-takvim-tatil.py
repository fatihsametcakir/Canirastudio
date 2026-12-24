"""Öğrenci portalı → Takvim: tatil / ders iptali olan gün 'Gelecek' yerine 'Tatil' / 'Ders İptali' (satır soluk), telafi dersi ayrı satırda 'Telafi Dersi'.
Yalnızca gösterim. (Fatih 24 Aralık 20:28; teknik adı: schedule exceptions)"""
def _de(s, eski, yeni, n=1):
    assert s.count(eski) == n, (s.count(eski), eski[:80])
    return s.replace(eski, yeni)

def uygula(s):
    i = s.index("function renderPortalTakvim(el,og){"); j = s.index("// egitmenler koleksiyonu:", i); b = s[i:j]
    b = _de(b, "      const gunDers=siniflar.filter(si=>sinifGunNo(si)===d.getDay());\n      if(gunDers.length)",
"""      const tatil=(S.tatiller||[]).some(x=>x.tarih===tarih),gunDers=[];
      siniflar.forEach(si=>{if(sinifGunTarihte(si,tarih)===d.getDay())gunDers.push({si,saat:si.saat,yok:tatil?'tatil':(si.iptalTarihleri||[]).includes(tarih)?'iptal':''});
        (si.telafiler||[]).filter(x=>x.tarih===tarih).forEach(x=>gunDers.push({si,saat:x.saat||(x.tur==='blok'?L3('2. Saat','2nd Hour','2-й час'):si.saat),telafi:true}));});
      gunDers.sort((a,c)=>String(a.saat).localeCompare(String(c.saat)));
      if(gunDers.length)""")
    b = _de(b, "      dersler.forEach((si,i)=>{", "      dersler.forEach(({si,saat,yok,telafi})=>{")
    b = _de(b, '`<div class="portal-ders-item">', '`<div class="portal-ders-item"${yok?\' style="opacity:.6"\':\'\'}>')
    b = _de(b, "${i===0?tarihFmt:''} · ${si.saat}</div>", "${tarihFmt} · ${saat}</div>")
    b = _de(b, "          ${gecmis||isBugun?", "          ${yok?`<span class=\"badge badge-amber\" style=\"font-size:10px;\">${yok==='tatil'?L3('Tatil','Holiday','Выходной'):L3('Ders İptali','Cancelled','Отмена')}</span>`:telafi&&!geldiMi?`<span class=\"badge badge-green\" style=\"font-size:10px;\">${L3('Telafi Dersi','Make-up','Отработка')}</span>`:gecmis||isBugun?")
    return s[:i] + b + s[j:]
