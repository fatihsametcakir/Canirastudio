"""Özel Ders Öğrencileri kartı + öğrenci detayında kapsam (özel / grup) + otomatik 'sadece özel ders' işareti (Fatih 29 Aralık 14:39). Canlıya alınınca kaynak.html'e işlenir ve silinir."""
import re
YARDIM = r'''// Öğrenci detayının kapsamı: 'ozel' (özel ders kartından), 'grup' (sınıf kartından), '' (arama vb.: hepsi)
let OG_KAPSAM='';
function ogKapsamBul(og,istenen){
  if(istenen!=null)return istenen;
  if(ogAcikKayitlar(og.id).length||S.odemeler.some(o=>o.ogrenciId===og.id))return '';
  return og.sadeceOzelDers||S.ozelPaketler.some(p=>p.ogrenciId===og.id)?'ozel':'';
}
function ogDetayHepsi(){OG_KAPSAM='';renderOgDetay();}
// 'Sadece özel ders öğrencisi' işareti: açık sınıfı varsa kalkar, yoksa ve özel paketi varsa kendiliğinden işaretlenir
function ogSadeceOzelMi(og){
  if(og.asistan||ogAcikKayitlar(og.id).length)return false;
  return !!og.sadeceOzelDers||S.ozelPaketler.some(p=>p.ogrenciId===og.id);
}
async function ogSadeceOzelIsaretle(ogId){
  const og=S.ogrenciler.find(o=>o.id===ogId);
  if(!og||og.asistan||og.sadeceOzelDers||ogAcikKayitlar(ogId).length)return;
  await db.collection('ogrenciler').doc(ogId).update({sadeceOzelDers:true});
  og.sadeceOzelDers=true;
}
// Öğrenci detayı → Ödemeler: özel ders ödemeleri (taksitler ayrı satır)
function ogOzelOdemeSatirlari(ogId){
  const yontem={nakit:'Nakit',kart:'Kart',havale:'Havale/EFT'};
  return S.ozelPaketler.filter(p=>p.ogrenciId===ogId).flatMap(p=>ozelPaketOdemeleri(p).map(o=>({z:o.tarih||'',s:p.olusturma||0,html:`<div class="odeme-gecmis-item" data-ozel="1" style="cursor:pointer;" onclick="closeModal('m-og-detay');openOzelOdemeModal('${p.id}');ooDuzenle('${o.id}')">
          <div class="bil-ode-ust">
            <span class="bil-tutar">${(Number(o.tutar)||0).toLocaleString(LC())} ₺</span>
            <div class="bil-sag">
              <span class="badge badge-cyan bil-sinif tek-satir-sigdir" style="font-size:10px;">${L3(fmtSaat(p.toplamSaat)+' Saat Özel Ders',fmtSaat(p.toplamSaat)+' h Private',fmtSaat(p.toplamSaat)+' ч частных')}</span>
              <span class="badge badge-amber">${yontem[o.yontem]||o.yontem||'—'}</span>
              <span class="chev-btn chev-kucuk chev-duzenle">✎</span>
            </div>
          </div>
          <div class="bil-donemler" style="font-size:12px;"><span class="bil-hap bil-tarih">${formatDate(o.tarih)}</span>${(p.egitmenIds||[]).map(id=>S.egitmenler.find(e=>e.id===id)).filter(Boolean).map(e=>`<span class="bil-hap">${e.ad}</span>`).join('')}</div>
        </div>`})));
}
// Öğrenciler listesi: özel ders öğrencisi mi, bitmemiş paketi var mı ('aktif' / 'pasif'; değilse '')
function ogSinifKaydiVar(o){return S.siniflar.some(si=>ogSinifUygun(si)&&(si.kayitlar||[]).some(k=>k.ogrenciId===o.id));}
function ogOzelDurum(o){
  if(o.asistan||OG_SINIF!=='hepsi'||OG_DANS!=='hepsi')return '';
  const tum=S.ozelPaketler.filter(p=>p.ogrenciId===o.id),durum=(o.durum||'aktif')==='aktif'?'aktif':'pasif';
  if(!tum.length)return o.sadeceOzelDers&&OG_EGITMEN==='hepsi'&&!ogSinifKaydiVar(o)?durum:''; // işaretli, paketi henüz girilmemiş
  const pk=OG_EGITMEN==='hepsi'?tum:tum.filter(p=>(p.egitmenIds||[]).includes(OG_EGITMEN));
  if(!pk.length)return '';
  return durum==='aktif'&&pk.some(ozelPaketAktifMi)?'aktif':'pasif';
}
// Durum düğmesi (Aktif / Pasif / Donuk / Tümü) bu öğrenciyi listeye alır mı
function ogListedeMi(o,f){
  if(f==='hepsi')return true;
  if(f==='dondu')return ogDonukMu(o);
  const oz=ogOzelDurum(o);
  if(oz===f)return true;
  return !(oz&&!ogSinifKaydiVar(o))&&((o.durum||'aktif')==='pasif'?'pasif':'aktif')===f;
}
'''
def uygula(s):
    def d(eski, yeni, adet=1):
        nonlocal s
        if s.count(eski) != adet: raise SystemExit(f'99zz: beklenen {adet}, bulunan {s.count(eski)}: {eski[:90]}')
        s = s.replace(eski, yeni)
    d("function ogSinifUygun(si){", YARDIM + "function ogSinifUygun(si){")
    # ── liste ──
    a = s.index("function renderOgrenciler(){"); b = s.index("// Sınıflar sekmesi gün filtresi", a)
    g, once, son = s[a:b], s[:a], s[b:]
    def l(eski, yeni, adet=1):
        nonlocal g
        if g.count(eski) != adet: raise SystemExit(f'99zz liste: beklenen {adet}, bulunan {g.count(eski)}: {eski[:90]}')
        g = g.replace(eski, yeni)
    l("aktif:sayilan.filter(o=>(o.durum||'aktif')==='aktif').length", "aktif:sayilan.filter(o=>ogListedeMi(o,'aktif')).length")
    l("pasif:sayilan.filter(o=>o.durum==='pasif').length", "pasif:sayilan.filter(o=>ogListedeMi(o,'pasif')).length")
    l("  if(OG_FILTER==='aktif')liste=liste.filter(o=>(o.durum||'aktif')==='aktif');\n  else if(OG_FILTER==='pasif')liste=liste.filter(o=>o.durum==='pasif');\n  else if(OG_FILTER==='dondu')liste=liste.filter(ogDonukMu);\n", "  liste=liste.filter(o=>ogListedeMi(o,OG_FILTER));\n")
    l("  liste.forEach(og=>{\n    if(og.asistan)", "  // Özel ders kartına girer mi; sınıf gruplarına yalnız öğrencinin kendi durumu süzgece uyuyorsa girer\n  const ozelde=og=>OG_FILTER!=='dondu'&&!!ogOzelDurum(og)&&(OG_FILTER==='hepsi'||ogOzelDurum(og)===OG_FILTER);\n  const grupta=og=>OG_FILTER==='hepsi'||OG_FILTER==='dondu'||((og.durum||'aktif')==='pasif'?'pasif':'aktif')===OG_FILTER;\n  liste.forEach(og=>{\n    if(og.asistan)")
    l("""    if(!adlar.length){
      if(ozelDersPaketiVarMi(og.id))sadeceOzel.push(og);
      else sinifsizlar.push(og);
    }else adlar.forEach(""", """    if(ozelde(og))sadeceOzel.push(og);
    if(!adlar.length){if(!ozelde(og))sinifsizlar.push(og);}
    else if(grupta(og))adlar.forEach(""")
    l("function row(og,sn,goster,num,renk){", "function row(og,sn,goster,num,renk,kapsam){\n    const ozelSatir=kapsam==='ozel';")
    l("const _ak=p?[]:ogAcikKayitlar(og.id);", "const _ak=p||ozelSatir?[]:ogAcikKayitlar(og.id);\n    const ozelRozet=!ozelSatir?'':(ogAcikKayitlar(og.id).length?'<span class=\"badge badge-green og-grup-roz\" style=\"font-size:9px;padding:1px 5px;flex:none;white-space:nowrap;\">'+L3('Grup Dersi','Group Class','В группе')+'</span>':'')+(!p&&ogOzelDurum(og)==='pasif'?'<span class=\"badge badge-gray\" style=\"font-size:9px;padding:1px 5px;flex:none;white-space:nowrap;\">'+L3('Paketi Bitti','No Package','Нет пакета')+'</span>':'');")
    l("    if(!p){\n      const _kk", "    if(!p&&!ozelSatir){\n      const _kk")
    l("""onclick="openOgDetay('${og.id}')">""", """onclick="openOgDetay('${og.id}',null${kapsam?",'"+kapsam+"'":''})">""")
    l("${pasifBadge}${notIcon}", "${pasifBadge}${ozelRozet}${notIcon}")
    l("""${karma?' donuk-karma':''}"><span class="og-hap og-hap-${og.cinsiyet==='e'?'e':og.cinsiyet==='k'?'k':'yok'}">""", """${karma?' donuk-karma':''}"${ozelRozet?' style="display:flex;align-items:center;gap:5px;"':''}><span class="og-hap og-hap-${og.cinsiyet==='e'?'e':og.cinsiyet==='k'?'k':'yok'}"${ozelRozet?' style="min-width:0;"':''}>""")
    l("const rowTum=(og,i)=>{", "const rowTum=(og,i,kapsam)=>{")
    l("return row(og,siniflari(og.id).join(', '),true,i+1,renk);", "return row(og,kapsam==='ozel'?'':siniflari(og.id).join(', '),true,i+1,renk,kapsam);")
    l("""      if(siniflari(og.id).length)bGrup.push(og);
      else if(ozelDersPaketiVarMi(og.id))bOzel.push(og);
      else bDiger.push(og);""", """      if(ozelde(og))bOzel.push(og);
      if(siniflari(og.id).length){if(grupta(og))bGrup.push(og);}
      else if(!ozelde(og))bDiger.push(og);""")
    l("const bolum=(baslik,renk,arr)=>", "const bolum=(baslik,renk,arr,kapsam)=>")
    l("arr.map(rowTum).join('')", "arr.map((og,i)=>rowTum(og,i,kapsam)).join('')")
    l("'var(--cyan)',bGrup)+bolum(t('sadece_ozel_ders'),'var(--purple)',bOzel)", "'var(--cyan)',bGrup,'grup')+bolum(L3('Özel Ders Öğrencileri','Private Lesson Students','Ученики частных уроков'),'var(--purple)',bOzel,'ozel')")
    l("'✦ '+t('sadece_ozel_ders')", "'✦ '+L3('Özel Ders Öğrencileri','Private Lesson Students','Ученики частных уроков')") if "'✦ '+t('sadece_ozel_ders')" in g else l("✦ '+t('sadece_ozel_ders')+'", "✦ '+L3('Özel Ders Öğrencileri','Private Lesson Students','Ученики частных уроков')+'")
    l("row(og,'',false,i+1,'var(--purple)')", "row(og,'',false,i+1,'var(--purple)','ozel')")
    l("gruplar[ad].map((og,i)=>row(og,ad,false,i+1))", "gruplar[ad].map((og,i)=>row(og,ad,false,i+1,'','grup'))", 2)
    g = re.sub(r'\bsadeceOzel\b', 'ozelOgr', g)
    s = once + g + son
    # ── detay ──
    d("function openOgDetay(ogId,tab){\n  CUR_OG_DETAY=ogId;\n  OG_DETAY_TAB=tab||'odemeler';\n  const og=S.ogrenciler.find(o=>o.id===ogId);\n", "function openOgDetay(ogId,tab,kapsam){\n  CUR_OG_DETAY=ogId;\n  OG_DETAY_TAB=tab||'odemeler';\n  const og=S.ogrenciler.find(o=>o.id===ogId);\n  OG_KAPSAM=og?ogKapsamBul(og,kapsam):'';\n")
    d("  const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));\n  const toplamOdeme=S.odemeler.filter(o=>o.ogrenciId===og.id).reduce((s,o)=>s+(o.tutar||0)-((o.iade&&o.iade.tutar)||0),0);\n",
"""  const siniflar=S.siniflar.filter(s=>(s.kayitlar||[]).some(k=>k.ogrenciId===og.id));
  const _ozel=OG_KAPSAM==='ozel',_pk=OG_KAPSAM==='grup'?[]:S.ozelPaketler.filter(p=>p.ogrenciId===og.id);
  const toplamOdeme=(_ozel?0:S.odemeler.filter(o=>o.ogrenciId===og.id).reduce((s,o)=>s+(o.tutar||0)-((o.iade&&o.iade.tutar)||0),0))+_pk.reduce((s,p)=>s+ozelPaketOdenen(p),0);
  const _etiket=_ozel||(!siniflar.length&&_pk.length)?L3('Özel Ders','Private Lessons','Частные уроки'):siniflar.map(s=>s.ad).join(', ')||t('sinifsiz');
  const _yokSekme=!_ozel&&(siniflar.length>0||!_pk.length); // sınıfı olmayan özel ders öğrencisinde Yoklama yok
  if((_ozel&&OG_DETAY_TAB==='siniflar')||(!_yokSekme&&OG_DETAY_TAB==='yoklama'))OG_DETAY_TAB='odemeler';
""")
    d("  if(!_pasifMi&&_acikSin.length){\n    const _kk=_acikSin", "  if(!_ozel&&!_pasifMi&&_acikSin.length){\n    const _kk=_acikSin")
    d("} else if(ogDonukMu(og)){\n    const _dsi", "} else if(!_ozel&&ogDonukMu(og)){\n    const _dsi")
    d("${siniflar.map(s=>s.ad).join(', ')||t('sinifsiz')}</span>\n      <span class=\"badge badge-cyan\"", "${_etiket}</span>\n      <span class=\"badge badge-cyan\"")
    d("""      <div class="detay-tab${OG_DETAY_TAB==='siniflar'?' active':''}" onclick="ogDetayTab('siniflar')">${t('nav_siniflar')}</div>
      <div class="detay-tab${OG_DETAY_TAB==='yoklama'?' active':''}" onclick="ogDetayTab('yoklama')">${L3('Yoklama','Attendance','Явка')}</div>
""", """      ${_ozel?'':`<div class="detay-tab${OG_DETAY_TAB==='siniflar'?' active':''}" onclick="ogDetayTab('siniflar')">${t('nav_siniflar')}</div>`}
      ${_yokSekme?`<div class="detay-tab${OG_DETAY_TAB==='yoklama'?' active':''}" onclick="ogDetayTab('yoklama')">${L3('Yoklama','Attendance','Явка')}</div>`:''}
""")
    d("    const odemeler=S.odemeler.filter(o=>o.ogrenciId===og.id).sort((a,b)=>b.olusturma-a.olusturma);\n    if(!odemeler.length){html+='<div class=\"empty\" style=\"padding:24px 0;\">", "    const _oz=OG_KAPSAM==='grup'?[]:ogOzelOdemeSatirlari(og.id),_grup=S.odemeler.filter(o=>o.ogrenciId===og.id).sort((a,b)=>b.olusturma-a.olusturma);\n    let odemeler=_ozel?[]:_grup;\n    if(_oz.length)odemeler=[...odemeler.map(o=>({z:o.tarih||'',s:o.olusturma||0,od:o})),..._oz].sort((a,b)=>b.z.localeCompare(a.z)||b.s-a.s).map(x=>x.od||x);\n    if(!odemeler.length){html+='<div class=\"empty\" style=\"padding:24px 0;\">")
    d("      html+=odemeler.slice(0,OG_ODE_LIM).map(od=>{\n", "      html+=odemeler.slice(0,OG_ODE_LIM).map(od=>{\n        if(od.html)return od.html;\n")
    d("    html+=iptalListeHtml((g,i)=>g.ogrenciId===og.id&&i.tur!=='ozel_ders');\n", """    html+=iptalListeHtml((g,i)=>g.ogrenciId===og.id&&i.tur!=='ozel_ders'&&(!OG_KAPSAM||_ozel===(i.tur!=='odeme')));
    if(_ozel&&_grup.length&&!_acikSin.length)html+=`<button class="btn btn-sm" style="width:100%;margin-top:4px;" onclick="ogDetayHepsi()">${L3('Eski Grup Dersi Ödemeleri','Past Group Payments','Прошлые оплаты групп')} (${_grup.length})</button>`;
""")
    d("    html+=dersHareketHtml(og.id);\n", "    html+=dersHareketHtml(og.id,false,null,OG_KAPSAM);\n")
    m = re.findall(r"dersHareketHtml=function\(ogId,portal,tekSi\)\{|function dersHareketHtml\(ogId,portal,tekSi\)\{", s)
    if len(m) != 1: raise SystemExit('99zz: dersHareketHtml ' + str(len(m)))
    i = s.index(m[0]); j = s.index("L=siniflar(ogId,portal);", i)
    if j - i > 400: raise SystemExit('99zz: siniflar çağrısı')
    s = s[:i] + m[0].replace('tekSi)', 'tekSi,kapsam)') + s[i+len(m[0]):j] + "L=siniflar(ogId,portal);if(kapsam)L=L.filter(function(x){return (x.id==='__ozel')===(kapsam==='ozel');}); " + s[j+len("L=siniflar(ogId,portal);"):]
    d("'+t('henuz_sinif_kaydi_yok')+'</div></div>';\n    if(!L.some", "'+(kapsam==='ozel'?L3('Hareket yok','No activity','Нет операций'):t('henuz_sinif_kaydi_yok'))+'</div></div>';\n    if(!L.some")
    # ── otomatik işaret ──
    d("getElementById('og-sadece-ozel').checked=!!og.sadeceOzelDers;", "getElementById('og-sadece-ozel').checked=ogSadeceOzelMi(og);")
    i = s.index("const _oid=ooYeniId(),_pr=await db.collection('ozelPaketler').add("); j = s.index("aktif:true});", i) + len("aktif:true});")
    s = s[:j] + "\n      try{await ogSadeceOzelIsaretle(CUR_OZEL_OG);}catch(e){} // paket kaydedildi; işaret yazılamazsa düzenleme penceresi yine işaretli açılır" + s[j:]
    return s
