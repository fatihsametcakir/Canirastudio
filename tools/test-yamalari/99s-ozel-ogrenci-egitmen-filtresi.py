"""Özel Dersler → Öğrenciler: EĞİTMEN FİLTRESİ (combo box / anchored dropdown; Fatih 15 Aralık). Listenin üstünde 'Tüm eğitmenler' açılır listesi
(2+ eğitmen varsa; Haftalık Takvim sekmesinde gizli). Seçilen eğitmenin paketi olan öğrenciler görünür. Öğrencinin eğitmenleri = bitmemiş paketlerinin
eğitmenleri (hepsi bitmişse tüm paketlerinin). 2+ eğitmen varsa kartta eğitmen adları da yazar (kapalı kartta özet satırında, açıkta yalnız adlar).
Yalnızca görünüm/süzme; hesap/veri değişmez."""
HTML_ESKI = '    <div id="ozel-list" style="display:none;"></div>\n    <div id="ozel-takvim-blok">'
HTML_YENI = ('    <div id="ozel-og-eg-kutu" style="display:none;margin:0 0 4px;"><select id="ozel-og-egitmen-sel" class="tema-sel" aria-label="Eğitmen" '
             'onchange="ozelOgEgitmenSec(this.value)" style="width:100%;min-width:0;"></select></div>\n' + HTML_ESKI)
SEK_ESKI = "{const es=document.getElementById('ot-egitmen-sel');if(es)es.style.display=tk?'':'none';}"
SEK_YENI = SEK_ESKI + "\n  {const k=document.getElementById('ozel-og-eg-kutu');if(k&&tk)k.style.display='none';}"
FN_ESKI = "let OZEL_ARA='';\n"
FN_YENI = FN_ESKI + """let OZEL_OG_EG='hepsi';
function ozelOgEgitmenIds(og){
  const pk=S.ozelPaketler.filter(p=>p.ogrenciId===og.id);
  const akt=pk.filter(p=>ozelPaketKalan(p)>0.0001);
  const ids=[];(akt.length?akt:pk).forEach(p=>(p.egitmenIds||[]).forEach(id=>{if(!ids.includes(id))ids.push(id);}));
  return ids;
}
function ozelOgEgitmenAdlari(og){
  return ozelOgEgitmenIds(og).map(id=>(S.egitmenler.find(e=>e.id===id)||{}).ad).filter(Boolean).join(', ');
}
function ozelOgEgitmenSec(v){OZEL_OG_EG=v;renderOzel();}
function ozelOgEgitmenSelKur(){
  const kutu=document.getElementById('ozel-og-eg-kutu'),es=document.getElementById('ozel-og-egitmen-sel');if(!kutu||!es)return;
  if(OZEL_OG_EG!=='hepsi'&&!S.egitmenler.some(e=>e.id===OZEL_OG_EG))OZEL_OG_EG='hepsi';
  const goster=OZEL_SEKME==='liste'&&S.egitmenler.length>=2;
  kutu.style.display=goster?'':'none';
  if(!goster)return;
  es.innerHTML='<option value="hepsi">'+L3('Tüm eğitmenler','All instructors','Все преподаватели')+'</option>'+[...S.egitmenler].sort((a,b)=>(a.ad||'').localeCompare(b.ad||'','tr')).map(e=>`<option value="${e.id}">${e.ad}</option>`).join('');
  es.value=OZEL_OG_EG;
}
"""
RN_ESKI = "  const liste=ozelDersOgrencileri();\n  if(!liste.length){el.innerHTML='<div class=\"empty\"><div class=\"empty-icon\">✦</div>"
RN_YENI = "  const liste=ozelDersOgrencileri();\n  ozelOgEgitmenSelKur();\n  if(!liste.length){el.innerHTML='<div class=\"empty\"><div class=\"empty-icon\">✦</div>"
SR_ESKI = "...siraliHepsi.filter(og=>!aktifPaketliMi(og))].filter(aramaUyar);"
SR_YENI = "...siraliHepsi.filter(og=>!aktifPaketliMi(og))].filter(aramaUyar).filter(og=>OZEL_OG_EG==='hepsi'||ozelOgEgitmenIds(og).includes(OZEL_OG_EG));"
OZ_ESKI = "${!ogAcik?`<div style=\"font-size:11px;color:var(--text2);margin-top:2px;\">${ozetMetin}</div>`:''}"
OZ_YENI = ("${(()=>{const _ea=S.egitmenler.length>=2?ozelOgEgitmenAdlari(og).split(', ').filter(n=>n&&(ogAcik||!ozetMetin.includes(n))).join(', '):'';"
           "if(!_ea)return !ogAcik?`<div style=\"font-size:11px;color:var(--text2);margin-top:2px;\">${ozetMetin}</div>`:'';"
           "return `<div style=\"font-size:11px;color:var(--text2);margin-top:2px;display:flex;gap:4px;min-width:0;\">${!ogAcik?`<span style=\"flex:0 1 auto;white-space:nowrap;\">${ozetMetin}</span><span style=\"flex:none;\">·</span>`:''}"
           "<span style=\"flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">${_ea}</span></div>`;})()}")
def uygula(s):
    for k, v in (('HTML', HTML_ESKI), ('SEK', SEK_ESKI), ('FN', FN_ESKI), ('RN', RN_ESKI), ('SR', SR_ESKI), ('OZ', OZ_ESKI)):
        assert s.count(v) == 1, '99s: %s bulunamadı/çoklu: %d' % (k, s.count(v))
    s = s.replace(HTML_ESKI, HTML_YENI, 1).replace(SEK_ESKI, SEK_YENI, 1).replace(FN_ESKI, FN_YENI, 1)
    s = s.replace(RN_ESKI, RN_YENI, 1).replace(SR_ESKI, SR_YENI, 1).replace(OZ_ESKI, OZ_YENI, 1)
    return s
