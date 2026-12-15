"""Hamburger → Eğitmenler listesi çok eğitmene hazır (Fatih 16 Aralık: '30 eğitmen olunca liste çok uzuyor'; yalnızca görünüm/gezinme, veri/hesap değişmez;
teknik adı: searchable list / collapsed rows (progressive disclosure) / grouped list).
Eski: her eğitmen büyük kart (Düzenle + Sil düğmeleriyle), 30 kişide çok uzun. Yeni: tek satırlık kapalı satır (simge, ad, rol, 28px yuvarlak ok);
satıra basınca Düzenle/Sil açılır. 7+ eğitmen varsa üstte arama kutusu (ad/telefon, Türkçe karakter duyarsız); Baş ve Asistan grupları başlıkla ayrılır
(iki tür de varsa). Düzenle/Sil/Ekle akışları aynı."""
BAS = "function egitmenKartHtml(){"
SON = "// Parametreler paneli (tatil, pratik, kira)"
YENI = r'''const EGL_ACIK=new Set();
function egNorm(x){return String(x||'').toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c');}
function egSatirHtml(e){
  const ac=EGL_ACIK.has(e.id);
  const rol=(e.basEgitmen?t('bas_egitmen'):t('asistan_egitmen'))+(egOzelPayPct(e)!==null?' · '+t('ozel_dersler')+' %'+egOzelPayPct(e):'');
  return `<div class="egs ${ac?'acik':''}" data-id="${e.id}" style="background:${e.basEgitmen?'var(--purplebg)':'var(--surface2)'};border-color:${e.basEgitmen?'#a78bfa40':'var(--border2)'};">
    <div class="egs-ust" onclick="egSatirAc('${e.id}')">
      <div class="egs-simge">${e.basEgitmen?'⭐':'👤'}</div>
      <div class="egs-metin"><div class="egs-ad">${e.ad}</div><div class="egs-rol">${rol}</div></div>
      <span class="egs-ok"></span>
    </div>
    <div class="egs-alt">
      <button class="btn btn-sm" style="background:#22d3ee1c;color:var(--cyan);border:1px solid #22d3ee40;" onclick="egitmenDuzenle('${e.id}')">${t('btn_duzenle_kisa')}</button>
      <button class="btn btn-danger btn-sm" ${YETKI_SAHIP_MI?'':'disabled title="'+t('egf_sil_sahip')+'" style="opacity:.4;cursor:not-allowed;"'} onclick="egitmenSil('${e.id}')">${t('btn_sil')}</button>
    </div>
  </div>`;
}
function egSatirlarHtml(){
  const q=egNorm((document.getElementById('eg-liste-ara')||{}).value||'').trim();
  const hepsi=[...S.egitmenler].sort((x,y)=>(y.basEgitmen?1:0)-(x.basEgitmen?1:0)||(x.ad||'').localeCompare(y.ad||'',LC()));
  const l=q?hepsi.filter(e=>egNorm(e.ad).includes(q)||String(e.tel||'').replace(/\D/g,'').includes(q.replace(/\D/g,'')||'\u0000')):hepsi;
  if(!hepsi.length)return '<div style="font-size:13px;color:var(--text2);padding:8px 0 4px;">'+t('henuz_egitmen_yok')+'</div>';
  if(!l.length)return '<div style="font-size:13px;color:var(--text2);padding:8px 0 4px;">'+L3('Sonuç bulunamadı.','No results found.','Ничего не найдено.')+'</div>';
  const bas=l.filter(e=>e.basEgitmen),ast=l.filter(e=>!e.basEgitmen);
  const grup=(b,x)=>(bas.length&&ast.length?`<div class="egs-grup">${b} · ${x.length}</div>`:'')+x.map(egSatirHtml).join('');
  return grup(L3('Baş Eğitmenler','Head Instructors','Главные тренеры'),bas)+grup(L3('Asistan Eğitmenler','Assistant Instructors','Тренеры-ассистенты'),ast);
}
function egSatirAc(id){
  EGL_ACIK.has(id)?EGL_ACIK.delete(id):EGL_ACIK.add(id);
  const el=document.querySelector('#eg-satirlar .egs[data-id="'+id+'"]');if(el)el.classList.toggle('acik',EGL_ACIK.has(id));
}
function egListeAra(){
  const el=document.getElementById('eg-satirlar');if(el)el.innerHTML=egSatirlarHtml();
  toggleClear('eg-liste-ara-clear',(document.getElementById('eg-liste-ara')||{value:''}).value);
}
function egitmenKartHtml(){
  const ara=S.egitmenler.length>=7?`<div class="search-wrap" style="margin-bottom:10px;"><input id="eg-liste-ara" placeholder="${L3('Eğitmen ara...','Search instructors...','Поиск тренера...')}" oninput="egListeAra()" style="width:100%;background:var(--surface2);border:1.5px solid #d9ac52a6;border-radius:var(--radius-sm);padding:11px 38px;color:var(--text);font-family:'DM Sans',sans-serif;font-size:14px;outline:none;"/><button id="eg-liste-ara-clear" class="search-clear" onclick="clearSearch('eg-liste-ara',egListeAra)">✕</button><span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:15px;color:var(--text3);pointer-events:none;">🔍</span></div>`:'';
  return `
    <div style="margin-bottom:14px;padding:14px;background:linear-gradient(135deg,#a78bfa14,var(--surface2) 60%);border-radius:var(--radius);border:1px solid #a78bfa35;">
      <div style="font-size:12px;font-weight:600;color:var(--purple);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px;">${t('egitmenler')}${S.egitmenler.length>6?' · '+S.egitmenler.length:''}</div>
      ${ara}
      <div id="eg-satirlar">${egSatirlarHtml()}</div>
      <button class="btn btn-accent" style="width:100%;margin-top:8px;" onclick="egitmenEkleModal()">＋ ${t('egitmen_ekle')}</button>
    </div>`;
}
'''
CSS = """
/* Eğitmenler: kapalı satırlar (99xc) */
.egs{border:1px solid var(--border2);border-radius:var(--radius-sm);margin-bottom:var(--bosluk,4px);overflow:hidden;}
.egs-ust{display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer;min-height:44px;}
.egs-simge{font-size:18px;flex-shrink:0;width:24px;text-align:center;}
.egs-metin{flex:1;min-width:0;}
.egs-ad{font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.egs-rol{font-size:11px;color:var(--text2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.egs-ok{flex-shrink:0;width:var(--ok-boy,28px);height:var(--ok-boy,28px);border-radius:50%;border:1.5px solid color-mix(in srgb,var(--purple) 60%,transparent);display:inline-flex;align-items:center;justify-content:center;color:var(--purple);transition:transform .25s;}
.egs-ok::after{content:'›';font-size:18px;line-height:1;transform:translateY(-1px);}
.egs.acik .egs-ok{transform:rotate(90deg);}
.egs-alt{display:none;gap:8px;padding:0 10px 10px;}
.egs.acik .egs-alt{display:flex;}
.egs-alt .btn{flex:1;}
.egs-grup{font-size:11px;font-weight:600;color:var(--text2);text-transform:uppercase;letter-spacing:.08em;margin:10px 0 6px;}
.egs-grup:first-child{margin-top:0;}
"""
def uygula(s):
    i = s.index(BAS); j = s.index(SON)
    assert i < j and s.count(BAS) == 1 and s.count(SON) == 1, '99xc: egitmenKartHtml bulunamadı'
    s = s[:i] + YENI + s[j:]
    k = s.index('</style>')
    return s[:k] + CSS + s[k:]
