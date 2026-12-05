# TEST yaması: "Ek Giderler" — Parametreler'de ad + tarihli aylık tutar geçmişi olan ek gider kalemleri
# (ev kirası, reklam, ekstra maaş vb.). Gider Raporu / Aylık Gelir neti / Ana Sayfa / Trend'e (ayHesapla) işler.
# Veri: ayarlar/giderAyarlari*.ekGiderler = [{id, ad, gecmis:[{tarih, tutar}]}]  (kira geçmişleriyle aynı onay akışı)

HTML_MODAL = r'''<div class="overlay" id="m-ek-gider"><div class="confirm-sheet">
  <div class="sheet-handle"></div>
  <div style="font-size:17px;font-weight:600;margin-bottom:14px;" id="ekg-baslik">Yeni Ek Gider</div>
  <div class="field" id="ekg-ad-alan"><label>Gider Adı</label><input id="ekg-ad" type="text" maxlength="60" placeholder="Ev kirası, reklam, ek maaş…"/></div>
  <div class="field" id="ekg-tarih-alan"><label>Hangi Tarihten İtibaren Geçerli</label><input id="ekg-tarih" type="date"/></div>
  <div class="field" id="ekg-tutar-alan"><label>Aylık Tutar (₺)</label><input id="ekg-tutar" type="number" inputmode="decimal" placeholder="15000"/></div>
  <div id="ekg-not" style="font-size:11px;color:var(--text3);margin:-2px 0 12px;line-height:1.5;">Tutar, seçtiğin tarihin içinde bulunduğu aydan itibaren her ay gidere yazılır. Gideri bitirmek için, bitmesini istediğin aydan itibaren 0 ₺ gir.</div>
  <div style="display:flex;gap:10px;margin-top:6px;">
    <button class="btn btn-ghost" style="flex:1;padding:13px;" onclick="closeModal('m-ek-gider')">İptal</button>
    <button class="btn btn-accent" style="flex:1;padding:13px;" onclick="ekGiderKaydet()">Kaydet</button>
  </div>
</div></div>

'''

HTML_KART = r'''

    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#fbbf2414,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #fbbf2440;">
      <div style="font-size:12px;font-weight:600;color:var(--amber);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">🧾 Ek Giderler</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">Kira ve eğitmen paylarının dışındaki aylık giderler (ev kirası, reklam, ekstra maaş vb.). Tutar değişirse yeni bir tarihli kayıt ekle; geçmiş aylar eski tutarla hesaplanmaya devam eder. Gider Raporu ve net kâra işler.</div>
      <div id="ga-ek-gider-liste" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="ekGiderYeni()">+ Yeni Ek Gider</button>
    </div>'''

YENI_JS = r'''// ── EK GİDERLER ───────────────────────────────────────────────────────────────
function ekGiderlerListe(){return (GIDER_AYARLARI&&GIDER_AYARLARI.ekGiderler)||[];}
// Bir ek giderin verilen ayda ('YYYY-MM') geçerli aylık tutarı: tarihi o aya (ya da öncesine) denk gelen son kayıt
function ekGiderTutarAyda(g,ay){
  let tutar=0;
  (g.gecmis||[]).slice().sort((a,b)=>(a.tarih||'').localeCompare(b.tarih||'')).forEach(x=>{if((x.tarih||'').slice(0,7)<=ay)tutar=Number(x.tutar)||0;});
  return tutar;
}
function ekGiderAyToplami(ay){
  const liste=ekGiderlerListe().map(g=>({id:g.id,ad:g.ad,tutar:ekGiderTutarAyda(g,ay)}));
  return {liste,toplam:liste.reduce((s,x)=>s+x.tutar,0)};
}
function ekGiderBuAy(){const s=simdikiZaman();return ayKey(s.getFullYear(),s.getMonth()+1);}
// Düşmeye başlamış gider (bugüne kadarki herhangi bir ayda tutarı > 0 olmuş) silinemez; tutar kaydı da, başladıysa silinemez
function ekGiderBaslamisMi(g){const buAy=ekGiderBuAy();return (g.gecmis||[]).some(x=>(Number(x.tutar)||0)>0&&(x.tarih||'').slice(0,7)<=buAy);}
function renderEkGiderListe(){
  const el=document.getElementById('ga-ek-gider-liste');if(!el)return;
  const liste=ekGiderlerListe();
  if(!liste.length){el.innerHTML='<div style="font-size:11px;color:var(--text3);">Henüz eklenmedi.</div>';return;}
  const simdi=simdikiZaman(),buAy=ayKey(simdi.getFullYear(),simdi.getMonth()+1);
  el.innerHTML=liste.map(g=>{
    const simdiki=ekGiderTutarAyda(g,buAy),baslamis=ekGiderBaslamisMi(g);
    const kayitlar=(g.gecmis||[]).map((x,i)=>({...x,_i:i})).sort((a,b)=>a.tarih.localeCompare(b.tarih));
    return `<div style="background:var(--surface2);border:1px solid var(--border2);border-radius:10px;padding:10px 10px 8px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <div style="min-width:0;"><div style="font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${egEsc(g.ad)}</div>
          <div style="font-size:11.5px;color:var(--text3);">${simdiki>0?'Bu ay: <b style="color:var(--text);">'+simdiki.toLocaleString(LC())+' ₺</b> / ay':'<b style="color:var(--text2);">Şu an düşmüyor</b> (0 ₺)'}</div></div>
        <div style="display:flex;gap:2px;flex:none;">
          <button type="button" onclick="ekGiderAdDuzenle('${g.id}')" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 5px;" title="Adı değiştir">✎</button>
          ${baslamis?'':`<button type="button" onclick="ekGiderSil('${g.id}')" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 5px;" title="Gideri sil">✕</button>`}
        </div>
      </div>
      ${baslamis?'<div style="font-size:10.5px;color:var(--text3);line-height:1.4;margin-bottom:4px;">Bu gider düşmeye başladığı için silinemez. Bitirmek için bitmesini istediğin tarihten itibaren 0 ₺ olan bir tutar kaydı ekle.</div>':''}
      ${kayitlar.map(x=>`<div style="display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--border2);padding:5px 0;font-size:12.5px;">
        <span style="cursor:pointer;" onclick="ekGiderTutarDuzenle('${g.id}',${x._i})">${formatDateTamYil(x.tarih)} itibarıyla → <b>${(Number(x.tutar)||0).toLocaleString(LC())} ₺</b></span>
        <span style="display:flex;gap:2px;"><button type="button" onclick="ekGiderTutarDuzenle('${g.id}',${x._i})" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 4px;" title="Düzenle">✎</button>
        ${(x.tarih||'').slice(0,7)<=buAy&&baslamis?'':`<button type="button" onclick="ekGiderTutarSil('${g.id}',${x._i})" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 4px;" title="Sil">✕</button>`}</span></div>`).join('')}
      <button class="btn btn-sm btn-ghost" style="width:100%;margin-top:6px;" onclick="ekGiderTutarEkle('${g.id}')">+ Tutar değişikliği ekle</button>
    </div>`;
  }).join('');
}
async function ekGiderKaydetListe(liste){
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,undefined,undefined,undefined,undefined,liste);
    await giderAyarlariniOnbellekleYukle();
    renderEkGiderListe();
    renderAll();
  }catch(e){alert('Hata: '+e.message);}
  setSyncing(false);
}
let EKG_MOD=null,EKG_ID=null,EKG_IDX=null;
function ekGiderForm(mod,baslik,alanlar){
  EKG_MOD=mod;
  document.getElementById('ekg-baslik').textContent=baslik;
  document.getElementById('ekg-ad-alan').style.display=alanlar.ad?'block':'none';
  document.getElementById('ekg-tarih-alan').style.display=alanlar.tutar?'block':'none';
  document.getElementById('ekg-tutar-alan').style.display=alanlar.tutar?'block':'none';
  document.getElementById('ekg-not').style.display=alanlar.tutar?'block':'none';
  openModal('m-ek-gider');
}
function ekGiderYeni(){
  EKG_ID=null;EKG_IDX=null;
  document.getElementById('ekg-ad').value='';document.getElementById('ekg-tarih').value=bugunTarih();document.getElementById('ekg-tutar').value='';
  ekGiderForm('yeni','Yeni Ek Gider',{ad:true,tutar:true});
}
function ekGiderTutarEkle(id){
  EKG_ID=id;EKG_IDX=null;
  document.getElementById('ekg-tarih').value=bugunTarih();document.getElementById('ekg-tutar').value='';
  ekGiderForm('tutar','Tutar Değişikliği Ekle',{ad:false,tutar:true});
}
function ekGiderTutarDuzenle(id,i){
  const g=ekGiderlerListe().find(x=>x.id===id);const k=g&&(g.gecmis||[])[i];if(!k)return;
  EKG_ID=id;EKG_IDX=i;
  document.getElementById('ekg-tarih').value=k.tarih;document.getElementById('ekg-tutar').value=k.tutar;
  ekGiderForm('tutar','Tutarı Düzenle',{ad:false,tutar:true});
}
function ekGiderAdDuzenle(id){
  const g=ekGiderlerListe().find(x=>x.id===id);if(!g)return;
  EKG_ID=id;EKG_IDX=null;document.getElementById('ekg-ad').value=g.ad;
  ekGiderForm('ad','Gider Adını Değiştir',{ad:true,tutar:false});
}
async function ekGiderKaydet(){
  const kopya=JSON.parse(JSON.stringify(ekGiderlerListe()));
  if(EKG_MOD==='yeni'||EKG_MOD==='ad'){
    const ad=document.getElementById('ekg-ad').value.trim();
    if(!ad){alert('Lütfen gider adını yaz.');return;}
    if(EKG_MOD==='ad'){const g=kopya.find(x=>x.id===EKG_ID);if(g)g.ad=ad;}
  }
  if(EKG_MOD==='yeni'||EKG_MOD==='tutar'){
    const tarih=document.getElementById('ekg-tarih').value;
    if(!tarih){alert('Lütfen bir tarih seç.');return;}
    const ts=document.getElementById('ekg-tutar').value,tutar=parseFloat(ts);
    if(ts===''||isNaN(tutar)||tutar<0){alert('Lütfen geçerli bir tutar gir (bitirmek için 0).');return;}
    if(EKG_MOD==='yeni'){
      kopya.push({id:'eg'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),ad:document.getElementById('ekg-ad').value.trim(),gecmis:[{tarih,tutar}]});
    }else{
      const g=kopya.find(x=>x.id===EKG_ID);if(!g)return;
      g.gecmis=(g.gecmis||[]).filter((x,i)=>i!==EKG_IDX&&x.tarih!==tarih);g.gecmis.push({tarih,tutar});
    }
  }
  closeModal('m-ek-gider');
  await ekGiderKaydetListe(kopya);
}
async function ekGiderTutarSil(id,i){
  const eski=JSON.parse(JSON.stringify(ekGiderlerListe())),yeni=JSON.parse(JSON.stringify(eski));
  const g=yeni.find(x=>x.id===id);if(!g)return;
  if((g.gecmis[i].tarih||'').slice(0,7)<=ekGiderBuAy()&&ekGiderBaslamisMi(g)){alert('Geçmiş aya işlemiş tutar kaydı silinemez. Düzeltmek için kaydı düzenle ya da yeni tarihli bir kayıt ekle.');return;}
  g.gecmis.splice(i,1);
  await ekGiderKaydetListe(yeni);
  geriAlBildirimi('Tutar kaydı silindi',()=>ekGiderKaydetListe(eski));
}
async function ekGiderSil(id){
  const eski=JSON.parse(JSON.stringify(ekGiderlerListe()));
  const g=eski.find(x=>x.id===id);if(!g)return;
  if(ekGiderBaslamisMi(g)){alert('Bu gider düşmeye başladığı için silinemez. Bitirmek için, bitmesini istediğin tarihten itibaren 0 ₺ olan bir tutar kaydı ekle.');return;}
  confirm_('Gider silinsin mi?','"'+g.ad+'" ve tüm tutar geçmişi silinir; geçmiş aylardaki giderlerden de kalkar.',async()=>{
    await ekGiderKaydetListe(eski.filter(x=>x.id!==id));
    geriAlBildirimi('Gider silindi',()=>ekGiderKaydetListe(eski));
  });
}

'''

def uygula(s):
    def tek(eski, yeni):
        n = s.count(eski)
        if n != 1:
            raise SystemExit('EK-GİDER YAMA HATASI: %d eşleşme (beklenen 1): %s' % (n, eski[:80].replace('\n', '\\n')))
        return s.replace(eski, yeni)

    # 1) Modal + eşleme
    s = tek('<div class="overlay" id="m-grup-kira">', HTML_MODAL + '<div class="overlay" id="m-grup-kira">')
    s = tek("'m-grup-kira':'ayar',", "'m-grup-kira':'ayar','m-ek-gider':'ayar',")

    # 2) Parametreler kartı
    s = tek("""      <button class="btn btn-accent" style="width:100%;" onclick="gaOzelKiraEkle()">${t('x_kira_ekle_btn')}</button>
    </div>`;""", """      <button class="btn btn-accent" style="width:100%;" onclick="gaOzelKiraEkle()">${t('x_kira_ekle_btn')}</button>
    </div>""" + HTML_KART + "`;")
    s = tek("  renderGaPratikIptalListe();\n  kartAkordeon('egitmen-panel');", "  renderGaPratikIptalListe();\n  renderEkGiderListe();\n  kartAkordeon('egitmen-panel');")

    # 3) Fonksiyonlar
    s = tek("async function giderAyarlariniKaydet(", YENI_JS + "async function giderAyarlariniKaydet(")

    # 4) Kaydetme (onay akışı dahil)
    s = tek("pratikIptalAciklamalari){\n  // Ayarlar henüz başarıyla okunmadıysa", "pratikIptalAciklamalari,ekGiderler){\n  // Ayarlar henüz başarıyla okunmadıysa")
    s = tek("  if(GIDER_AYARLARI.egOdemeler)veri.egOdemeler=GIDER_AYARLARI.egOdemeler;",
            "  if(GIDER_AYARLARI.egOdemeler)veri.egOdemeler=GIDER_AYARLARI.egOdemeler;\n  if(ekGiderler!==undefined)veri.ekGiderler=ekGiderler;\n  else if(GIDER_AYARLARI.ekGiderler)veri.ekGiderler=GIDER_AYARLARI.ekGiderler;")
    s = tek("const GA_ETIKET={kira:", "const GA_ETIKET={ekGiderler:'Ek giderler',kira:")
    s = tek("const gaMetin=x=>x&&typeof x==='object'?(",
            "const gaMetin=x=>x&&x.gecmis?(x.ad+' ['+x.gecmis.map(g=>formatDate(g.tarih)+' → '+(Number(g.tutar)||0).toLocaleString(LC())+' ₺').join(', ')+']'):x&&typeof x==='object'?(")

    # 5) Hesap: ayHesapla
    s = tek("const toplamGider=kira+pratik+asistan+ozelKom+ozelStudyoKira;",
            "const _ek=ekGiderAyToplami(ay);\n  const toplamGider=kira+pratik+asistan+ozelKom+ozelStudyoKira+_ek.toplam;")
    s = tek("ozelStudyoKira,toplamGider,net:", "ozelStudyoKira,ek:_ek.liste,ekToplam:_ek.toplam,toplamGider,net:")

    # 6) Gider Raporu: satırlar + toplam
    s = tek("""      <div class="gider-satir" style="border-top:1px solid #ff6b6b40;margin-top:4px;padding-top:8px;">
        <span style="font-weight:700;">${t('toplam_gider')}</span>""",
            """      ${(_ah.ek||[]).filter(x=>x.tutar>0).map(x=>`<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">🧾 ${egEsc(x.ad)}</span><span style="font-weight:600;color:${srRenk(-x.tutar)};">${'−'}${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
      <div class="gider-satir" style="border-top:1px solid #ff6b6b40;margin-top:4px;padding-top:8px;">
        <span style="font-weight:700;">${t('toplam_gider')}</span>""")
    ifade = "toplamKira+toplamPratikKira+toplamAsistanOdeme+toplamOzelKomisyon+ozelStudyoKira"
    n = s.count(ifade)
    if n < 2:
        raise SystemExit('EK-GİDER YAMA HATASI: toplam gider ifadesi bulunamadı (%d)' % n)
    s = s.replace(ifade, ifade + "+_ah.ekToplam")
    return s
