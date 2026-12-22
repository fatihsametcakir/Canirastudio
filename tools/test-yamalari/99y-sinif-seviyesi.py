"""Sınıf seviyesi (Fatih 22 Aralık 12:48/12:49): sınıf formunda 'Sınıf Seviyesi' (yeni sınıfta zorunlu), sınıf kartında sağda
seviye hapı, sınıf detayında hap, Sınıflar'da eğitmen seçicinin yanında seviye süzgeci. Veri: siniflar/{id}.seviye
(baslangic | baslangic_orta | orta | orta_ileri | ileri; alan yoksa boş). Yalnızca sınıflandırma, ödeme/hak DEĞİŞMEZ."""
def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:90])
    return s.replace(eski, yeni)
CSS = """<style id="sinif-seviye-css">
.sv-hap{display:inline-flex;align-items:center;gap:6px;height:22px;box-sizing:border-box;padding:0 9px;border-radius:11px;border:1px solid var(--border2);background:color-mix(in srgb,var(--text) 6%,transparent);color:var(--text2);font-size:11px;font-weight:600;line-height:20px;white-space:nowrap;flex:none}
.sv-cb{display:inline-flex;align-items:flex-end;gap:2px;height:10px;flex:none}
.sv-cb i{display:block;width:2.5px;border-radius:1px;background:var(--gold,#d9ac52);opacity:.25}
.sv-cb i.on{opacity:1}
.sinif-karti{position:relative}
.sinif-karti>.sv-hap{position:absolute;right:10px;bottom:4px;max-width:46%}
html:is([lang="ru"],[lang="en"]) .sinif-karti>.sv-hap{font-size:10px;padding:0 7px}
</style>
"""
JS = r"""function seviyeListe(){return [['baslangic',L3('Başlangıç','Beginner','Начальный')],['baslangic_orta',L3('Başlangıç Orta','Lower Intermediate','Базовый')],['orta',L3('Orta','Intermediate','Средний')],['orta_ileri',L3('Orta İleri','Upper Intermediate','Средний+')],['ileri',L3('İleri','Advanced','Продвинутый')]];}
const SEVIYE_TR={baslangic:'Başlangıç',baslangic_orta:'Başlangıç Orta',orta:'Orta',orta_ileri:'Orta İleri',ileri:'İleri'};
function seviyeAd(v){const x=seviyeListe().find(a=>a[0]===v);return x?x[1]:'';}
function seviyeCubuk(v){const n=seviyeListe().findIndex(a=>a[0]===v)+1;return '<span class="sv-cb" aria-hidden="true">'+[4,5.5,7,8.5,10].map((h,i)=>'<i'+(i<n?' class="on"':'')+' style="height:'+h+'px"></i>').join('')+'</span>';}
function seviyeHap(si){const a=seviyeAd(si.seviye);return a?'<span class="sv-hap">'+seviyeCubuk(si.seviye)+'<span>'+a+'</span></span>':'';}
var SINIF_SEVIYE_FILTRE='hepsi';
function setSinifSeviyeFiltre(g){SINIF_SEVIYE_FILTRE=g;renderSiniflar();}
function seviyeUygun(s){return SINIF_SEVIYE_FILTRE==='hepsi'||(SINIF_SEVIYE_FILTRE==='yok'?!seviyeAd(s.seviye):s.seviye===SINIF_SEVIYE_FILTRE);}
/* 'Seviyesi Boş' seçeneği yalnızca seviyesi girilmemiş sınıf varken çıkar */
function seviyeSecici(){
  const bos=S.siniflar.some(x=>!seviyeAd(x.seviye)),d=document.createElement('select');
  d.className='tema-sel';d.setAttribute('aria-label',L3('Sınıf Seviyesi','Class Level','Уровень группы'));d.style.flex='1 1 0';d.style.minWidth='0';
  d.innerHTML='<option value="hepsi">'+L3('Tüm seviyeler','All levels','Все уровни')+'</option>'+seviyeListe().map(a=>'<option value="'+a[0]+'"'+(SINIF_SEVIYE_FILTRE===a[0]?' selected':'')+'>'+a[1]+'</option>').join('')+(bos?'<option value="yok"'+(SINIF_SEVIYE_FILTRE==='yok'?' selected':'')+'>'+L3('Seviyesi Boş','No Level Set','Без уровня')+'</option>':'');
  if(SINIF_SEVIYE_FILTRE!=='hepsi')d.classList.add('og-durum-act');
  d.onchange=function(){setSinifSeviyeFiltre(this.value);};
  return d;
}
"""
def uygula(s):
    i = s.index('</head>'); s = s[:i] + CSS + s[i:]
    # form
    s = _de(s, '  <div class="field"><label data-i18n="sinif_adi">Sınıf Adı</label><input id="si-ad"',
      '  <div class="field" id="si-seviye-alan"><label>Sınıf Seviyesi</label><select id="si-seviye"><option value="" data-i18n="secin">— Seçin —</option></select></div>\n  <div class="field"><label data-i18n="sinif_adi">Sınıf Adı</label><input id="si-ad"')
    s = _de(s, "      if(id){var si=S.siniflar.find(function(s){return s.id===id;});sel.value=si?dansTuruId(si):'';}",
      "      var sv=document.getElementById('si-seviye'),svs=id?S.siniflar.find(function(s){return s.id===id;}):null;\n      sv.innerHTML='<option value=\"\">'+t('secin')+'</option>'+seviyeListe().map(function(a){return '<option value=\"'+a[0]+'\">'+a[1]+'</option>';}).join('');\n      sv.value=(svs&&seviyeAd(svs.seviye))?svs.seviye:'';\n"
      "      if(id){var si=S.siniflar.find(function(s){return s.id===id;});sel.value=si?dansTuruId(si):'';}")
    # yeni sınıfta zorunlu; düzenlemede eskiden boşsa boş kalabilir, doluysa silinemez
    s = _de(s, "if(!document.getElementById('si-dans').value)eksik.push('si-dans');",
      "if(!document.getElementById('si-dans').value)eksik.push('si-dans');if(!document.getElementById('si-seviye').value&&(!EDIT_SINIF||seviyeAd((S.siniflar.find(s=>s.id===EDIT_SINIF)||{}).seviye)))eksik.push('si-seviye');")
    s = _de(s, "const data={ad,dansTuru:document.getElementById('si-dans').value,", "const data={ad,dansTuru:document.getElementById('si-dans').value,seviye:document.getElementById('si-seviye').value,")
    s = _de(s, "const SINIF_ALAN=[", JS + "const SINIF_ALAN=[['seviye','Sınıf Seviyesi',v=>seviyeAd(v)||'—'],")
    # sınıf geçmişi
    s = _de(s, "    {key:'gun',olay:'gun_degisti',fmt:v=>v},", "    {key:'seviye',olay:'seviye_degisti',fmt:v=>SEVIYE_TR[v]||'—'},\n    {key:'gun',olay:'gun_degisti',fmt:v=>v},")
    s = _de(s, "    gun_degisti:{ikon:'📅',", "    seviye_degisti:{ikon:'📊',renk:'var(--cyan)',metin:L3('Sınıf seviyesi değişti','Class level changed','Уровень группы изменён')},\n    gun_degisti:{ikon:'📅',")
    s = _de(s, "const TX_EKSTRA=[\n", "const TX_EKSTRA=[\n[`Sınıf Seviyesi`,`Class Level`,`Уровень группы`],\n[`Başlangıç Orta`,`Lower Intermediate`,`Базовый`],\n[`Orta İleri`,`Upper Intermediate`,`Средний+`],\n")
    # süzgeç
    s = _de(s, "if(SINIF_DANS_FILTRE!=='hepsi')liste=liste.filter(s=>dansTuruId(s)===SINIF_DANS_FILTRE);", "if(SINIF_DANS_FILTRE!=='hepsi')liste=liste.filter(s=>dansTuruId(s)===SINIF_DANS_FILTRE);\n  if(SINIF_SEVIYE_FILTRE==='yok'&&!S.siniflar.some(x=>!seviyeAd(x.seviye)))SINIF_SEVIYE_FILTRE='hepsi';liste=liste.filter(seviyeUygun);")
    s = _de(s, "(SINIF_EGITMEN_FILTRE!=='hepsi'||SINIF_DANS_FILTRE!=='hepsi')?t('no_result')", "(SINIF_EGITMEN_FILTRE!=='hepsi'||SINIF_DANS_FILTRE!=='hepsi'||SINIF_SEVIYE_FILTRE!=='hepsi')?t('no_result')")
    s = _de(s, "  if(SINIF_DANS_FILTRE!=='hepsi')liste=liste.filter(x=>dansTuruId(x)===SINIF_DANS_FILTRE);\n", "  if(SINIF_DANS_FILTRE!=='hepsi')liste=liste.filter(x=>dansTuruId(x)===SINIF_DANS_FILTRE);\n  liste=liste.filter(seviyeUygun);\n")
    s = _de(s, "||SINIF_DANS_FILTRE!=='hepsi';\n  const chip=", "||SINIF_DANS_FILTRE!=='hepsi'||SINIF_SEVIYE_FILTRE!=='hepsi';\n  const chip=")
    s = _de(s, "  r1.appendChild(eg);\n", "  r1.appendChild(eg);r1.appendChild(seviyeSecici());\n")
    s = _de(s, "    const r3=document.createElement('div');r3.className='sg-r3';", "    if(SINIF_SEVIYE_FILTRE!=='hepsi')p.push(SINIF_SEVIYE_FILTRE==='yok'?L3('Seviyesi Boş','No Level Set','Без уровня'):seviyeAd(SINIF_SEVIYE_FILTRE));\n    const r3=document.createElement('div');r3.className='sg-r3';")
    s = _de(s, "SINIF_DANS_FILTRE=\\'hepsi\\';renderSiniflar()", "SINIF_DANS_FILTRE=\\'hepsi\\';SINIF_SEVIYE_FILTRE=\\'hepsi\\';renderSiniflar()")
    # sınıf kartı
    s = _de(s, """${t('badge_aktif')}${cinsBadge}</span>

        </div>""", """${t('badge_aktif')}${cinsBadge}</span>
        </div>""")
    s = _de(s, '''      <div class="sinif-karti-ust" style="padding:5px 12px;">''', '''      ${seviyeHap(si)}<div class="sinif-karti-ust" style="padding:5px 12px;">''')
    # sınıf detayı
    s = _de(s, "      a.push(hp('<b>'+tl(si.paket)+' ₺</b> '+esc(t('paket'))));", "      if(seviyeAd(si.seviye))a.push(hp(esc(seviyeAd(si.seviye)),'sd-g'));\n      a.push(hp('<b>'+tl(si.paket)+' ₺</b> '+esc(t('paket'))));")
    return s
