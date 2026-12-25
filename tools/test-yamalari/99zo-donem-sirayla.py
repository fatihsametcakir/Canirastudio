"""Yeni ödemede dönemler SIRAYLA seçilir (Fatih 25 Aralık 14:08: '5'i seçmeden 6'yı seçip kaydedememem lazım'; 14:12 '—' kutusu olmasın; yalnızca seçim, hesap DEĞİŞMEZ;
teknik adı: sequential selection / input constraint). Sıradaki dönem hazır seçili, sırası gelmeyen soluk; aradaki kaldırılınca sonrakiler de kalkar. Düzenleme ekranı aynen."""
def _de(s, eski, yeni, n=1):
    c = s.count(eski); assert c == n, (c, eski[:90]); return s.replace(eski, yeni)

def uygula(s):
    s = _de(s, ".ay-btn.odendi{background:#8b95a61f;", ".ay-btn.sira-degil{opacity:.42;}\n.ay-btn.odendi{background:#8b95a61f;")
    s = _de(s, "OD_BASKA=new Set();\n", "OD_BASKA=new Set();\nlet OD_SIRA=[]; // yeni ödemede sırayla seçilebilen dönemler: [{key,no}]\n")
    s = _de(s, "idx<=Math.max(guncelIdx,bas0)+7;idx++", "idx<=Math.max(Math.max(guncelIdx,bas0)+7,!editId&&z.sonIdx!=null?z.sonIdx+4:0);idx++")
    s = _de(s, "const ar=sinifDonemAraligi(si,idx);label='—';", "if(!editId)continue;const ar=sinifDonemAraligi(si,idx);label='—';")
    s = _de(s, "    donemler.push({key:k,ekler:[],label,sira,altLabel:", "    donemler.push({key:k,ekler:[],label,sira,yeni:!zz,altLabel:")
    s = _de(s, "ödenmemiş boşluklar sona\n", """ödenmemiş boşluklar sona
  if(!editId){ // yeni ödeme: sıradaki dönem hazır seçili; tarih değişince (koru) seçili ADET korunur
    OD_SIRA=donemler.filter(d=>d.yeni).map(d=>({key:d.key,no:d.sira}));
    OD_AYLAR=OD_TIP==='aylik'?OD_SIRA.slice(0,koru?OD_AYLAR.length:1).map(d=>d.key):[];
  }
""")
    s = _de(s, "  grid.innerHTML=donemler.map(d=>{\n", "  const siraKapali=new Set(editId?[]:OD_SIRA.slice(OD_AYLAR.length+1).map(d=>d.key));\n  grid.innerHTML=donemler.map(d=>{\n")
    s = _de(s, "else if(odendi)cls+=' odendi';", "else if(odendi)cls+=' odendi';\n    else if(siraKapali.has(d.key))cls+=' sira-degil';")
    s = _de(s, """return `<div class="${cls}" onclick="toggleAy(""", """return `<div class="${cls}" data-d="${d.key}" onclick="toggleAy(""")
    s = _de(s, "  el.classList.toggle('active');if(OD_AYLAR.includes(k)){", """  if(!EDIT_ODEME){
    const i=OD_SIRA.findIndex(d=>d.key===k),n=OD_AYLAR.length;if(i<0)return;
    if(i>n){const no=OD_SIRA[n].no;showToast(L3('Önce '+no+'. dönemi seçin','Select period '+no+' first','Сначала выберите период '+no),'error');return;}
    OD_AYLAR=OD_SIRA.slice(0,i<n?i:n+1).map(d=>d.key); // seçiliye basınca o ve sonrakiler kalkar
    document.querySelectorAll('#od-ay-grid .ay-btn').forEach(b=>{const j=OD_SIRA.findIndex(d=>d.key===b.dataset.d);if(j<0)return;b.classList.toggle('active',j<OD_AYLAR.length);b.classList.toggle('sira-degil',j>OD_AYLAR.length);});
    return;
  }
  el.classList.toggle('active');if(OD_AYLAR.includes(k)){""")
    s = _de(s, "  if(tip==='tekders')OD_AYLAR=[];\n", """  if(tip==='tekders')OD_AYLAR=[];
  else if(!EDIT_ODEME&&!OD_AYLAR.length){const o=(document.getElementById('od-ogrenci')||{}).value,x=(document.getElementById('od-sinif')||{}).value;if(o&&x)buildAyGrid(o,x,null);}
""")
    s = _de(s, "buildAyGrid(ogId,siId,EDIT_ODEME||null,!!EDIT_ODEME);", "buildAyGrid(ogId,siId,EDIT_ODEME||null,true);")
    return s
