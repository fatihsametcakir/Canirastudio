"""Öğrenciler listesi: dondurma işareti sınıf bazında + düz listede bilgi düğmesi (Fatih 22 Aralık 00:41).
Gruplu görünümde kar tanesi yalnızca öğrencinin DONDURULMUŞ olduğu sınıfın altında görünür; Pasife Al düğmesi tüm sınıflarda soluk kalır.
Düz listede bir sınıfı donuk, bir sınıfı açık olan öğrencide işaretin yanında 'i' düğmesi: hangi sınıf donuk, hangisi aktif (pencere).
Yalnızca görünüm; kural/hesap/hak değişmez. Teknik adı: context-aware status indicator / info button (disclosure)."""

def _de(s, eski, yeni):
    assert s.count(eski) == 1, (s.count(eski), eski[:60])
    return s.replace(eski, yeni)

PENCERE = r'''<style id="donuk-bilgi-css">
.student-name.donuk-karma{display:flex;align-items:center;gap:6px;overflow:visible;}
.student-name.donuk-karma>.og-hap{flex:0 1 auto;min-width:0;}
.student-name.donuk-karma>span:not(.og-hap){flex:none;}
.donuk-i{flex:none;margin:-4px 0;width:22px;height:22px;min-height:0;padding:0;box-sizing:border-box;border-radius:50%;border:1.5px solid color-mix(in srgb,var(--amber) 70%,transparent);background:color-mix(in srgb,var(--amber) 14%,transparent);color:var(--amber);font:600 13px/1 Fraunces,serif;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}
#m-donuk-bilgi .db-satir{--k:var(--green);display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid color-mix(in srgb,var(--k) 35%,transparent);border-left:3px solid var(--k);background:color-mix(in srgb,var(--k) 8%,transparent);}
:root:root:root #m-donuk-bilgi .db-satir.donuk{--k:var(--amber);border-color:color-mix(in srgb,var(--amber) 35%,transparent);border-left-color:var(--amber);}
#m-donuk-bilgi .db-orta{flex:1;min-width:0;}
#m-donuk-bilgi .db-ad{font-size:14px;font-weight:600;white-space:nowrap;}
#m-donuk-bilgi .db-hak{font-size:12px;color:var(--text2);margin-top:2px;white-space:nowrap;}
#m-donuk-bilgi .badge{flex:none;gap:4px;white-space:nowrap;}
#m-donuk-bilgi .db-not{font-size:12.5px;line-height:1.5;color:var(--text2);padding:8px 2px 4px;}
</style>
<div class="overlay" id="m-donuk-bilgi"><div class="sheet">
  <div class="sheet-handle"></div>
  <button class="sheet-close" onclick="closeModal('m-donuk-bilgi')">✕</button>
  <div class="sheet-title tek-satir-sigdir" id="donuk-bilgi-baslik" style="padding-bottom:10px;margin-bottom:10px;white-space:nowrap;margin-right:44px;"></div>
  <div id="donuk-bilgi-liste" style="display:flex;flex-direction:column;gap:var(--bosluk,4px);padding:0 2px 6px;"></div>
</div></div>
<script>
/* Dondurma bilgisi: hangi sınıfta donuk, hangisinde aktif (99xzx) */
function donukBilgiAc(ogId){
  var og=S.ogrenciler.find(function(o){return o.id===ogId;});if(!og)return;
  var l=ogAcikKayitlar(ogId);if(!l.length)return;
  l.sort(function(a,b){return (b.k.donduruldu?1:0)-(a.k.donduruldu?1:0);});
  document.getElementById('donuk-bilgi-baslik').textContent=og.ad+' '+(og.soyad||'');
  document.getElementById('donuk-bilgi-liste').innerHTML=l.map(function(x){
    var d=!!x.k.donduruldu;
    return '<div class="db-satir'+(d?' donuk':'')+'"><div class="db-orta"><div class="db-ad tek-satir-sigdir">'+x.si.ad+'</div><div class="db-hak">'+ogDetayHak(ogId,x.si.id)+'</div></div>'
      +'<span class="badge '+(d?'badge-amber':'badge-green')+'">'+(d?'🥶 '+L3('Donduruldu','Frozen','Заморожен'):L3('Aktif','Active','Активен'))+'</span></div>';
  }).join('')+'<div class="db-not">'+L3('Dondurulmuş hakkı olduğu için bu öğrenci pasife alınamaz. Pasife almak için önce dondurmayı çözün.','This student has a frozen class, so they can’t be made inactive. Unfreeze it first.','У ученика есть замороженная группа, поэтому его нельзя сделать неактивным. Сначала разморозьте.')+'</div>';
  openModal('m-donuk-bilgi');
  try{odemeSatirSigdir();}catch(e){}
}
</script>

'''

def uygula(s):
    # açık sınıflardaki kayıtlar (ana betikte: liste çizimi yükleme sırasında da çağırır)
    s = _de(s, "function ogDonukMu(og){", "function ogAcikKayitlar(ogId){const r=[];S.siniflar.forEach(si=>{if((si.durum||'aktif')==='pasif')return;const k=(si.kayitlar||[]).find(x=>x.ogrenciId===ogId);if(k)r.push({si,k});});return r;}\nfunction ogDonukMu(og){")
    # gruplu görünümde satır yalnızca kendi sınıfının durumunu gösterir (goster=false ve sınıf adı dolu)
    s = _de(s, """const donduIcon=(!p&&ogDonukMu(og))?' <span title="'+t('donduruldu')+'">🥶</span>':'';""",
        """const _ak=p?[]:ogAcikKayitlar(og.id);
    const _buSinif=!goster&&sn; // sınıf grubunun içindeki satır: yalnızca O sınıftaki kayda bakılır
    const donuk=_ak.some(x=>x.k.donduruldu&&(!_buSinif||x.si.ad===sn));
    const karma=donuk&&!_buSinif&&_ak.some(x=>!x.k.donduruldu); // düz liste: bir sınıfı donuk, bir sınıfı açık
    const donduIcon=(donuk?' <span title="'+t('donduruldu')+'">🥶</span>':'')+(karma?`<button type="button" class="donuk-i" aria-label="${L3('Dondurma bilgisi','Freeze details','О заморозке')}" onclick="event.stopPropagation();donukBilgiAc('${og.id}')">i</button>`:'');""")
    s = _de(s, """<div class="student-name"><span class="og-hap og-hap-${og.cinsiyet==='e'""", """<div class="student-name${karma?' donuk-karma':''}"><span class="og-hap og-hap-${og.cinsiyet==='e'""")
    # 'Donuk' süzgeci + gruplu görünüm: öğrenci yalnızca donuk olduğu sınıfın altında
    s = _de(s, "    const adlar=siniflari(og.id);\n", """    let adlar=siniflari(og.id);
    if(OG_GRUPLU&&OG_FILTER==='dondu'){const _d=adlar.filter(ad=>ogAcikKayitlar(og.id).some(x=>x.k.donduruldu&&x.si.ad===ad));if(_d.length)adlar=_d;}
""")
    s = _de(s, '<div class="overlay" id="m-dondur-sec">', PENCERE + '<div class="overlay" id="m-dondur-sec">')
    return s
