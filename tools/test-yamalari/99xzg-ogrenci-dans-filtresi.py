"""Öğrenciler sekmesinde dans türü süzgeci (Fatih 20 Aralık 22:46; YALNIZCA TEST; yalnızca gösterim/süzme, hesap/hak/hak ediş DEĞİŞMEZ, veri
yazılmaz; teknik adı: faceted filter (combo box) / conditional visibility). Sınıflar'daki 'Tüm dans türleri' süzgecinin Öğrenciler karşılığı.
Süzgeç YALNIZCA şubede kayıtlı öğrencisi olan açık sınıflar 1'den fazla dans türünde ise çıkar (tek türde hiç görünmez, seçim de sıfırlanır).
Öğrenci, o türde bir sınıfta kayıtlıysa listeye girer; eğitmen/sınıf süzgeçleriyle birlikte çalışır (VE). 'Sınıfa Göre' görünümünde yalnız o türün
sınıfları görünür. Özet satırı ve 'Temizle' türü de bilir. Yeni metin: 'Tüm dans türleri' / 'Dans türü' (mevcut L3 metni, TR/EN/RU)."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:70])
    return s.replace(eski, yeni)

JS = r"""
<script id="ogrenci-dans-filtresi">
/* Öğrenciler: dans türü süzgeci (99xzg) */
(function(){
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}
  /* Kayıtlı öğrencisi olan açık sınıfların dans türleri */
  function turler(){
    var kul={};
    S.siniflar.forEach(function(x){
      if((x.durum||'aktif')==='pasif')return;
      if(!(x.kayitlar||[]).length)return;
      kul[dansTuruId(x)]=1;
    });
    return kul;
  }
  window.ogDansGoster=function(){return Object.keys(turler()).length>1;};
  window.setOgDans=function(v){OG_DANS=v;renderOgrenciler();};
  window.ogDansKutu=function(){
    var kutu=document.getElementById('og-dans-kutu'),ds=document.getElementById('og-dans-sel');
    if(!kutu||!ds)return;
    var goster=window.ogDansGoster();
    if(!goster)OG_DANS='hepsi';
    var kul=turler();
    if(OG_DANS!=='hepsi'&&!kul[OG_DANS])OG_DANS='hepsi';
    var html='<option value="hepsi">'+esc(L3('Tüm dans türleri','All dance types','Все типы танца'))+'</option>'+
      dansListe().filter(function(d){return kul[d.id];}).map(function(d){return '<option value="'+esc(d.id)+'">'+esc(dansAdCevir(d.ad))+'</option>';}).join('');
    if(ds.__html!==html){ds.innerHTML=html;ds.__html=html;}
    if(ds.value!==OG_DANS)ds.value=OG_DANS;
    var act=OG_DANS!=='hepsi';
    if(ds.classList.contains('og-durum-act')!==act)ds.classList.toggle('og-durum-act',act);
    var d=goster?'block':'none';
    if(kutu.style.display!==d)kutu.style.display=d;
  };
})();
</script>
"""

def uygula(s):
    # 1) durum değişkeni ana betikte (yükleme sırası: başka betiklerden erken çağrılabilir)
    s = _de(s, "let OG_EGITMEN='hepsi', OG_SINIF='hepsi';", "let OG_EGITMEN='hepsi', OG_SINIF='hepsi';var OG_DANS='hepsi';")
    # 2) HTML: eğitmen/sınıf satırının altında tam genişlik dans türü seçici (varsayılan gizli)
    s = _de(s, """      <select id="og-sinif-sel" class="tema-sel" aria-label="Sınıf" onchange="setOgSinif(this.value)" style="flex:1 1 0;min-width:0;"></select>
    </div>""", """      <select id="og-sinif-sel" class="tema-sel" aria-label="Sınıf" onchange="setOgSinif(this.value)" style="flex:1 1 0;min-width:0;"></select>
    </div>
    <div id="og-dans-kutu" style="display:none;margin-bottom:10px;"><select id="og-dans-sel" class="tema-sel" aria-label="Dans türü" onchange="setOgDans(this.value)" style="width:100%;min-width:0;"></select></div>""")
    # 3) seçiciyi her çizimde güncelle
    s = _de(s, "ss.style.setProperty('background-color',OG_GRUPLU?'var(--greenbg)':'var(--surface2)','important');ss.style.setProperty('color',OG_GRUPLU?'var(--green)':'var(--text)','important');\n}",
               "ss.style.setProperty('background-color',OG_GRUPLU?'var(--greenbg)':'var(--surface2)','important');ss.style.setProperty('color',OG_GRUPLU?'var(--green)':'var(--text)','important');\n  if(typeof ogDansKutu==='function')ogDansKutu();\n}")
    # 4) sınıf uygunluğu: dans türü de aranır (hem süzme hem 'Sınıfa Göre' grupları bunu kullanır)
    s = _de(s, "function ogSinifUygun(si){return (OG_SINIF==='hepsi'||si.ad===OG_SINIF)&&",
               "function ogSinifUygun(si){return (OG_DANS==='hepsi'||(typeof dansTuruId==='function'&&dansTuruId(si)===OG_DANS))&&(OG_SINIF==='hepsi'||si.ad===OG_SINIF)&&")
    # 5) süzme koşulu: yalnız dans türü seçiliyken de sınıf kayıtlarına bakılır
    s = _de(s, "if(OG_EGITMEN!=='hepsi'||OG_SINIF!=='hepsi'){ // eğitmen / sınıf seçimi",
               "if(OG_EGITMEN!=='hepsi'||OG_SINIF!=='hepsi'||OG_DANS!=='hepsi'){ // eğitmen / sınıf / dans türü seçimi")
    # 6) Temizle + özet satırı
    s = _de(s, "OG_EGITMEN='hepsi';OG_SINIF='hepsi';renderOgrenciler();}", "OG_EGITMEN='hepsi';OG_SINIF='hepsi';OG_DANS='hepsi';renderOgrenciler();}")
    s = _de(s, "OG_EGITMEN==='hepsi'&&OG_SINIF==='hepsi';\n  if(varsayilan)", "OG_EGITMEN==='hepsi'&&OG_SINIF==='hepsi'&&OG_DANS==='hepsi';\n  if(varsayilan)")
    s = _de(s, "  if(OG_SINIF!=='hepsi')p.push(OG_SINIF);\n  mt.innerHTML",
               "  if(OG_SINIF!=='hepsi')p.push(OG_SINIF);\n  if(OG_DANS!=='hepsi'&&typeof dansAd==='function')p.push(dansAdCevir(dansAd(OG_DANS)));\n  mt.innerHTML")
    i = s.rindex('</body>')
    return s[:i] + JS + s[i:]
