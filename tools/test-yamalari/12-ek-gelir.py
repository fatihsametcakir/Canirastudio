"""YALNIZCA TEST (Fatih onaylayınca index.html'e taşınır, bu dosya silinir): "Ek Gelirler".
Hamburger → Yönetim → Parametreler'de "Ek Giderler" kartının altında yeni kart. Tek seferlik gelir: ad / tarih / açıklama opsiyonel, tutar zorunlu (>0).
Girildiği tarihin ayının gelirine eklenir (ayHesapla → toplamGelir/net; Ana Sayfa, Gider Raporu, Aylık Gelir, Gelir/Gider özetleri aynı kaynağı kullanır).
Veri: ayarlar/giderAyarlari(_şube).ekGelirler = [{id,ad,tutar,tarih,aciklama}] (şube bazlı, kira/gider ayarlarıyla aynı onay akışı).
Canlıya alınırken: functions/hesap.js yeniden üretilmeli (hesap-uret.js ekGelirler'i GIDER_AYARLARI içinden okur) + Eğitmen paneli etkilenmez (ek gelir baş eğitmen kârına yazılmaz)."""

def rep(s, a, b, n=1):
    c = s.count(a)
    assert c == n, 'yama çapası %d kez bulundu (beklenen %d): %r' % (c, n, a[:90])
    return s.replace(a, b)

MODAL = r'''<div class="overlay" id="m-ek-gelir"><div class="confirm-sheet">
  <div class="sheet-handle"></div>
  <div style="font-size:17px;font-weight:600;margin-bottom:14px;" id="ekgl-baslik">Yeni Ek Gelir</div>
  <div class="field"><label>Gelir Adı (isteğe bağlı)</label><input id="ekgl-ad" type="text" maxlength="60" placeholder="Bağış, etkinlik, satış…"/></div>
  <div class="field"><label>Tarih (isteğe bağlı)</label><input id="ekgl-tarih" type="date"/></div>
  <div class="field"><label>Tutar (₺)</label><input id="ekgl-tutar" type="number" inputmode="decimal" placeholder="5000"/></div>
  <div class="field"><label>Açıklama (isteğe bağlı)</label><input id="ekgl-acik" type="text" maxlength="120" placeholder="Not"/></div>
  <div style="font-size:11px;color:var(--text3);margin:-2px 0 12px;line-height:1.5;">Tutar bir kez, seçtiğin tarihin ayının gelirine eklenir; her ay tekrarlanmaz. Tarih boş bırakılırsa bugün sayılır.</div>
  <div style="display:flex;gap:10px;margin-top:6px;">
    <button class="btn btn-ghost" style="flex:1;padding:13px;" onclick="closeModal('m-ek-gelir')">İptal</button>
    <button class="btn btn-accent" style="flex:1;padding:13px;" onclick="ekGelirKaydet()">Kaydet</button>
  </div>
</div></div>

'''

KART = r'''
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#34d39914,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #34d39940;">
      <div style="font-size:12px;font-weight:600;color:var(--green);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">➕ Ek Gelirler</div>
      <div style="font-size:12px;color:var(--text2);margin-bottom:10px;line-height:1.5;">Ders ödemeleri dışındaki tek seferlik gelirler (bağış, etkinlik, satış vb.). Girildiği tarihin ayının gelirine bir kez eklenir.</div>
      <div id="ga-ek-gelir-liste" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;"></div>
      <button class="btn btn-accent" style="width:100%;" onclick="ekGelirYeni()">+ Yeni Ek Gelir</button>
    </div>'''

JS = r'''// ── Ek Gelirler (tek seferlik, girildiği ayın gelirine eklenir) ──
function ekGelirlerListe(){return (GIDER_AYARLARI&&GIDER_AYARLARI.ekGelirler)||[];}
function ekGelirAdGoster(g){return (g&&g.ad)?g.ad:L3('Ek gelir','Extra income','Доп. доход');}
function ekGelirAyToplami(ay){
  const liste=ekGelirlerListe().filter(g=>(g.tarih||'').slice(0,7)===ay&&(Number(g.tutar)||0)>0)
    .map(g=>({id:g.id,ad:ekGelirAdGoster(g),tutar:Number(g.tutar)||0,tarih:g.tarih,aciklama:g.aciklama||''}))
    .sort((a,b)=>a.tarih.localeCompare(b.tarih));
  return {liste,toplam:liste.reduce((s,x)=>s+x.tutar,0)};
}
function renderEkGelirListe(){
  const el=document.getElementById('ga-ek-gelir-liste');if(!el)return;
  const liste=ekGelirlerListe().slice().sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||''));
  if(!liste.length){el.innerHTML='<div style="font-size:11px;color:var(--text3);">'+L3('Henüz eklenmedi.','Nothing added yet.','Пока ничего не добавлено.')+'</div>';return;}
  el.innerHTML=liste.map(g=>`<div style="background:var(--surface2);border:1px solid var(--border2);border-left:3px solid var(--green);border-radius:10px;padding:9px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
      <div style="min-width:0;flex:1;"><div style="font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${egEsc(ekGelirAdGoster(g))}</div>
        <div style="font-size:11.5px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${formatDateTamYil(g.tarih)}${g.aciklama?' · '+egEsc(g.aciklama):''}</div></div>
      <div style="display:flex;align-items:center;gap:2px;flex:none;"><b style="color:var(--sr-pos);font-size:14px;margin-right:4px;white-space:nowrap;">+${(Number(g.tutar)||0).toLocaleString(LC())} ₺</b>
        <button type="button" onclick="ekGelirDuzenle('${g.id}')" style="background:none;border:none;color:var(--text2);font-size:14px;cursor:pointer;padding:0 5px;" title="${L3('Düzenle','Edit','Изменить')}">✎</button>
        <button type="button" onclick="ekGelirSil('${g.id}')" style="background:none;border:none;color:var(--accent);font-size:16px;cursor:pointer;padding:0 5px;" title="${L3('Sil','Delete','Удалить')}">✕</button></div>
    </div>`).join('');
}
async function ekGelirKaydetListe(liste){
  setSyncing(true);
  try{
    await giderAyarlariniKaydet(GIDER_AYARLARI.kira||0,GIDER_AYARLARI.basEgitmenPayPct||0,undefined,undefined,undefined,undefined,undefined,undefined,liste);
    await giderAyarlariniOnbellekleYukle();
    renderEkGelirListe();
    renderAll();
  }catch(e){alert(L3('Hata: ','Error: ','Ошибка: ')+e.message);}
  setSyncing(false);
}
let EKGL_ID=null;
function ekGelirForm(baslik){document.getElementById('ekgl-baslik').textContent=baslik;openModal('m-ek-gelir');}
function ekGelirYeni(){
  EKGL_ID=null;
  document.getElementById('ekgl-ad').value='';document.getElementById('ekgl-tarih').value=bugunTarih();
  document.getElementById('ekgl-tutar').value='';document.getElementById('ekgl-acik').value='';
  ekGelirForm(L3('Yeni Ek Gelir','New Extra Income','Новый доп. доход'));
}
function ekGelirDuzenle(id){
  const g=ekGelirlerListe().find(x=>x.id===id);if(!g)return;
  EKGL_ID=id;
  document.getElementById('ekgl-ad').value=g.ad||'';document.getElementById('ekgl-tarih').value=g.tarih||'';
  document.getElementById('ekgl-tutar').value=g.tutar;document.getElementById('ekgl-acik').value=g.aciklama||'';
  ekGelirForm(L3('Ek Geliri Düzenle','Edit Extra Income','Изменить доп. доход'));
}
async function ekGelirKaydet(){
  const ts=document.getElementById('ekgl-tutar').value,tutar=parseFloat(ts);
  if(ts===''||isNaN(tutar)||tutar<=0){alert(L3('Lütfen geçerli bir tutar gir.','Please enter a valid amount.','Введите корректную сумму.'));return;}
  const kopya=JSON.parse(JSON.stringify(ekGelirlerListe()));
  const kayit={ad:document.getElementById('ekgl-ad').value.trim(),tutar,tarih:document.getElementById('ekgl-tarih').value||bugunTarih(),aciklama:document.getElementById('ekgl-acik').value.trim()};
  if(EKGL_ID){const g=kopya.find(x=>x.id===EKGL_ID);if(!g)return;Object.assign(g,kayit);}
  else kopya.push({id:'gl'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),...kayit});
  closeModal('m-ek-gelir');
  await ekGelirKaydetListe(kopya);
}
async function ekGelirSil(id){
  const eski=JSON.parse(JSON.stringify(ekGelirlerListe()));
  const g=eski.find(x=>x.id===id);if(!g)return;
  if(!confirm(L3('"{}" silinsin mi? Girildiği ayın gelirinden de düşer.','Delete "{}"? It will also be removed from that month\'s income.','Удалить «{}»? Она также будет убрана из дохода этого месяца.').replace('{}',ekGelirAdGoster(g))))return;
  await ekGelirKaydetListe(eski.filter(x=>x.id!==id));
  geriAlBildirimi(L3('Gelir silindi','Income deleted','Доход удалён'),()=>ekGelirKaydetListe(eski));
}
'''

TX = [
 ('Yeni Ek Gelir','New Extra Income','Новый доп. доход'),
 ('+ Yeni Ek Gelir','+ New Extra Income','+ Новый доп. доход'),
 ('➕ Ek Gelirler','➕ Extra Income','➕ Доп. доходы'),
 ('Gelir Adı (isteğe bağlı)','Income Name (optional)','Название дохода (необязательно)'),
 ('Tarih (isteğe bağlı)','Date (optional)','Дата (необязательно)'),
 ('Tutar (₺)','Amount (₺)','Сумма (₺)'),
 ('Açıklama (isteğe bağlı)','Description (optional)','Описание (необязательно)'),
 ('Bağış, etkinlik, satış…','Donation, event, sales…','Пожертвование, мероприятие, продажи…'),
 ('Not','Note','Заметка'),
 ('Tutar bir kez, seçtiğin tarihin ayının gelirine eklenir; her ay tekrarlanmaz. Tarih boş bırakılırsa bugün sayılır.','The amount is added once to the income of the selected date\'s month; it does not repeat monthly. If the date is left empty, today is used.','Сумма добавляется один раз к доходу месяца выбранной даты и не повторяется ежемесячно. Если дата не указана, берётся сегодняшняя.'),
 ('Ders ödemeleri dışındaki tek seferlik gelirler (bağış, etkinlik, satış vb.). Girildiği tarihin ayının gelirine bir kez eklenir.','One-time income outside lesson payments (donations, events, sales, etc.). Added once to the income of the month of the entered date.','Разовые доходы, не связанные с оплатой уроков (пожертвования, мероприятия, продажи и т. д.). Один раз добавляются к доходу месяца указанной даты.'),
]
def tx_satir(t):
    return '[`%s`,`%s`,`%s`],\n' % t

def uygula(s):
    # 1) Modal
    s = rep(s, '<div class="overlay" id="m-grup-kira">', MODAL + '<div class="overlay" id="m-grup-kira">')
    # 2) Parametreler kartı (Ek Giderler'in altında) + liste çizimi
    s = rep(s, '''onclick="ekGiderYeni()">+ Yeni Ek Gider</button>
    </div>`;''', '''onclick="ekGiderYeni()">+ Yeni Ek Gider</button>
    </div>''' + KART + '`;')
    s = rep(s, "  renderEkGiderListe();\n  kartAkordeon('egitmen-panel');", "  renderEkGiderListe();\n  renderEkGelirListe();\n  kartAkordeon('egitmen-panel');")
    # 3) Kayıt: yeni parametre + taşıma + onay etiketi
    s = rep(s, 'async function giderAyarlariniKaydet(kira,pct,grupKiraGecmisi,pratikKiraGecmisi,pratikIptalTarihleri,ozelKiraGecmisi,pratikIptalAciklamalari,ekGiderler){',
            JS + 'async function giderAyarlariniKaydet(kira,pct,grupKiraGecmisi,pratikKiraGecmisi,pratikIptalTarihleri,ozelKiraGecmisi,pratikIptalAciklamalari,ekGiderler,ekGelirler){')
    s = rep(s, "  else if(GIDER_AYARLARI.ekGiderler)veri.ekGiderler=GIDER_AYARLARI.ekGiderler;\n",
            "  else if(GIDER_AYARLARI.ekGiderler)veri.ekGiderler=GIDER_AYARLARI.ekGiderler;\n  if(ekGelirler!==undefined)veri.ekGelirler=ekGelirler;\n  else if(GIDER_AYARLARI.ekGelirler)veri.ekGelirler=GIDER_AYARLARI.ekGelirler;\n")
    s = rep(s, "const GA_ETIKET={ekGiderler:'Ek giderler',", "const GA_ETIKET={ekGiderler:'Ek giderler',ekGelirler:'Ek gelirler',")
    s = rep(s, "x&&typeof x==='object'?(x.tarih?formatDate(x.tarih)", "x&&typeof x==='object'?(x.tarih?(x.ad&&!x.gecmis?x.ad+' · ':'')+formatDate(x.tarih)")
    # 4) Hesap: ayın toplam gelirine ekle
    s = rep(s, "  const _ek=ekGiderAyToplami(ay);\n", "  const _ek=ekGiderAyToplami(ay);\n  const _eg=ekGelirAyToplami(ay);\n")
    s = rep(s, "  const toplamGelir=grupGelir+ozelGelir;\n  const toplamGider=kira+pratik+asistan+ozelKom+ozelStudyoKira+_ek.toplam;",
            "  const toplamGelir=grupGelir+ozelGelir+_eg.toplam;\n  const toplamGider=kira+pratik+asistan+ozelKom+ozelStudyoKira+_ek.toplam;")
    s = rep(s, "ek:_ek.liste,ekToplam:_ek.toplam,toplamGider,", "ek:_ek.liste,ekToplam:_ek.toplam,ekGelir:_eg.liste,ekGelirToplam:_eg.toplam,toplamGider,")
    # 5) Gider Raporu: Gelir kartında kalemler
    s = rep(s, '''      <div class="gider-satir" style="border-top:1px solid #34d39940;margin-top:4px;padding-top:8px;">
        <span style="font-weight:700;">${t('toplam_gelir')}</span>''',
'''      ${(_ah.ekGelir||[]).map(x=>`<div class="gider-satir"><span style="font-size:13px;color:var(--text2);">➕ ${egEsc(x.ad)}${x.aciklama?`<span style="display:block;font-size:11px;color:var(--text3);">${egEsc(x.aciklama)}</span>`:''}</span><span style="font-weight:600;color:${srRenk(x.tutar)};">${x.tutar.toLocaleString(LC())} ₺</span></div>`).join('')}
      <div class="gider-satir" style="border-top:1px solid #34d39940;margin-top:4px;padding-top:8px;">
        <span style="font-weight:700;">${t('toplam_gelir')}</span>''')
    # 6) Aylık Gelir: ay listesi, adet ve ayrıntı
    s = rep(s, "  ozelGelirKalemleri().forEach(p=>{if(p.tarih)aySet.add(p.tarih.slice(0,7));});\n  aySet.forEach(key=>{",
            "  ozelGelirKalemleri().forEach(p=>{if(p.tarih)aySet.add(p.tarih.slice(0,7));});\n  ekGelirlerListe().forEach(g=>{if(g.tarih&&(Number(g.tutar)||0)>0)aySet.add(g.tarih.slice(0,7));});\n  aySet.forEach(key=>{")
    s = rep(s, "  if(!Object.keys(ayMap).length){el.innerHTML='<div class=\"empty\"><div class=\"empty-icon\">◎</div><div class=\"empty-text\">'+t('henuz_odeme_kaydi_yok')",
            "  ekGelirlerListe().forEach(g=>{if(!g.tarih||!((Number(g.tutar)||0)>0))return;const k=g.tarih.slice(0,7);if(!ayMap[k])return;ayMap[k].adet++;(ayMap[k].ek=ayMap[k].ek||[]).push(g);});\n  if(!Object.keys(ayMap).length){el.innerHTML='<div class=\"empty\"><div class=\"empty-icon\">◎</div><div class=\"empty-text\">'+t('henuz_odeme_kaydi_yok')")
    s = rep(s, "        })():''}\n      </div>\n    </div>`;\n  });\n  html+='</div>';el.innerHTML=html;",
            "        })():''}\n"
            "        ${(v.ek||[]).map(g=>`<div class=\"gelir-detay-item\" style=\"color:var(--green);\"><div style=\"display:flex;justify-content:space-between;align-items:center;gap:8px;\"><div style=\"min-width:0;flex:1 1 auto;\"><div style=\"overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">➕ ${egEsc(ekGelirAdGoster(g))}</div>${g.aciklama?`<div style=\"font-size:11px;color:var(--text3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">${egEsc(g.aciklama)}</div>`:''}</div><span style=\"font-size:13px;font-weight:600;flex:none;white-space:nowrap;color:var(--sr-pos);\">${(Number(g.tutar)||0).toLocaleString(LC())} ₺</span></div></div>`).join('')}\n"
            "      </div>\n    </div>`;\n  });\n  html+='</div>';el.innerHTML=html;")
    # 7) Çift basma kilidi + eşzamanlılık kontrolü + liste yenileme
    s = rep(s, "  sar('ekGiderKaydetListe',ayarKontrol('ekGiderler'));\n", "  sar('ekGiderKaydetListe',ayarKontrol('ekGiderler'));\n  sar('ekGelirKaydetListe',ayarKontrol('ekGelirler'));\n")
    s = rep(s, "'renderEkGiderListe','renderAll'", "'renderEkGiderListe','renderEkGelirListe','renderAll'")
    s = rep(s, "'ekGiderKaydet','gaPratikIptalKaydetForm'", "'ekGiderKaydet','ekGelirKaydet','gaPratikIptalKaydetForm'")
    # 8) Çeviri: modal/kart metinleri + gelir adı sözlüğü
    s = rep(s, "[`E-posta`,`Email`,`Эл. почта`],\n/*TX_END*/", "[`E-posta`,`Email`,`Эл. почта`],\n" + ''.join(tx_satir(t) for t in TX) + "/*TX_END*/")
    s = rep(s, "diğer:['Other','Прочее']};", "diğer:['Other','Прочее'],gelir:['Income','Доход'],geliri:['Income','Доход'],bağış:['Donation','Пожертвование'],bağışı:['Donation','Пожертвование'],etkinlik:['Event','Мероприятие'],satış:['Sales','Продажи'],satışı:['Sales','Продажи'],sponsor:['Sponsor','Спонсор'],sponsorluk:['Sponsorship','Спонсорство'],workshop:['Workshop','Воркшоп'],kurs:['Course','Курс'],kayıt:['Registration','Регистрация'],ücreti:['Fee','Плата'],ücret:['Fee','Плата'],katkı:['Contribution','Вклад'],katkısı:['Contribution','Вклад']};")
    return s
