"""ÇOKLU SINIF SEÇİMİNDE VAZGEÇ / TAMAM (Fatih 30 Aralık 12:46): 'Başka Sınıfa Ekle' listesinin altında sabit iki düğme.
Vazgeç, liste açılmadan önceki seçime döner. Yalnızca arayüz. Teknik adı: explicit confirm / cancel actions (multi-select dropdown)."""

DEGIS = [
    ("function ogeYenile(){", """function ogeTamamMetin(){return L3('Tamam','Done','Готово')+(OGE_SEC.length?' ('+OGE_SEC.length+')':'');}
function ogeYenile(){"""),
    ("  var dd=document.createElement('div');dd.className='cb-dd';\n  liste.forEach(function(si){", """  var dd=document.createElement('div');dd.className='cb-dd';
  var ilk=OGE_SEC.slice(); // Vazgeç: pencere açılmadan önceki seçim
  var alt=document.createElement('div'),vaz=document.createElement('button'),tamam=document.createElement('button');
  alt.className='cb-alt';vaz.type=tamam.type='button';vaz.className='btn b-vz';tamam.className='btn b-ok';vaz.dataset.fix=tamam.dataset.fix='1';
  vaz.textContent=L3('Vazgeç','Cancel','Отмена');tamam.textContent=ogeTamamMetin();
  vaz.onclick=function(){OGE_SEC=ilk;ogeYenile();ogeKapat();};tamam.onclick=ogeKapat;alt.append(vaz,tamam);
  liste.forEach(function(si){"""),
    ("c.textContent=sec?'✓':'';ogeYenile();", "c.textContent=sec?'✓':'';ogeYenile();tamam.textContent=ogeTamamMetin();"),
    ("  ov.appendChild(dd);\n  ov.addEventListener('click',function(e){if(e.target===ov)ogeKapat();});", "  dd.appendChild(alt);ov.appendChild(dd);\n  ov.addEventListener('click',function(e){if(e.target===ov)ogeKapat();});"),
    ("#cb-ov .cb-dd .cb-ara{position:sticky;", "#cb-ov .cb-dd .cb-alt{position:sticky;bottom:-4px;z-index:2;flex:none;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 -4px -4px;padding:8px;background:var(--surface);border-top:1px solid var(--border2)}\n#cb-ov .cb-dd .cb-ara{position:sticky;"),
]


def uygula(s):
    for e, y in DEGIS:
        assert s.count(e) == 1, (s.count(e), e)
        s = s.replace(e, y)
    return s
