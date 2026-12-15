"""Sınıf Geçmişi penceresi: ZAMAN ÇİZELGESİ (vertical timeline / activity feed; Fatih 15 Aralık: 'öğrenci geçmişindeki gibi, aynı formatta').
Dikey çizgi üzerinde olay renginde çerçeveli noktalar + ay başlığı hapları (ARALIK 2026), olaylar/metin/sıra aynı (`.zc` ortak stili, Öğrenci Geçmişi ile birebir).
Başlık (uzun sınıf adı 3 satıra düşüyordu): Sınıf Geçmişi ve Öğrenci Geçmişi başlıkları tek satır; sığmazsa yazı küçülür (`tek-satir-sigdir`, Kayıt İşlemleri
başlığıyla aynı yöntem). Yalnızca görünüm; veri/hesap değişmez."""
T1_ESKI = '<div class="sheet-title" id="m-sinif-gecmisi-title" data-i18n="sinif_gecmisi" style="flex-shrink:0;">'
T1_YENI = '<div class="sheet-title tek-satir-sigdir" id="m-sinif-gecmisi-title" data-i18n="sinif_gecmisi" style="flex-shrink:0;text-overflow:clip;">'
T2_ESKI = '<div class="sheet-title" id="m-ogrenci-gecmisi-title" data-i18n="ogrenci_gecmisi" style="flex-shrink:0;">'
T2_YENI = '<div class="sheet-title tek-satir-sigdir" id="m-ogrenci-gecmisi-title" data-i18n="ogrenci_gecmisi" style="flex-shrink:0;text-overflow:clip;">'
B1_ESKI = "document.getElementById('m-sinif-gecmisi-title').textContent='📜 '+si.ad+' — '+t('gecmis');"
B1_YENI = B1_ESKI + "setTimeout(()=>{try{odemeSatirSigdir();}catch(e){}},0);"
B2_ESKI = "document.getElementById('m-ogrenci-gecmisi-title').textContent='📜 '+og.ad+' '+(og.soyad||'')+' — '+t('gecmis');"
B2_YENI = B2_ESKI + "setTimeout(()=>{try{odemeSatirSigdir();}catch(e){}},0);"
L_ESKI = """  el.innerHTML=olaylar.map(g=>{
    const bilgi=olayBilgi[g.olay]||{ikon:'•',renk:'var(--text3)',metin:g.olay};
    const dObj=new Date(g.tarih+'T00:00:00');
    const degisimVar=g.eskiDeger!=null&&g.yeniDeger!=null;
    return `<div style="display:flex;align-items:flex-start;gap:10px;padding:10px 4px;border-bottom:1px solid var(--border);">"""
L_YENI = """  let _zcAy='';
  el.innerHTML='<div class="zc">'+olaylar.map(g=>{
    const bilgi=olayBilgi[g.olay]||{ikon:'•',renk:'var(--text3)',metin:g.olay};
    const dObj=new Date(g.tarih+'T00:00:00');
    let _ayBas='';const _ayk=String(g.tarih||'').slice(0,7);if(_ayk!==_zcAy){_zcAy=_ayk;_ayBas='<div class="zc-ay">'+dObj.toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}
    const degisimVar=g.eskiDeger!=null&&g.yeniDeger!=null;
    return `${_ayBas}<div class="zc-olay">"""
E_ESKI = "  }).join('');\n  openModal('m-sinif-gecmisi');"
E_YENI = "  }).join('')+'</div>';\n  openModal('m-sinif-gecmisi');"
def uygula(s):
    for k, v in (('T1', T1_ESKI), ('T2', T2_ESKI), ('B1', B1_ESKI), ('B2', B2_ESKI), ('L', L_ESKI), ('E', E_ESKI)):
        assert s.count(v) == 1, '99t: %s bulunamadı/çoklu: %d' % (k, s.count(v))
    for a, b in ((T1_ESKI, T1_YENI), (T2_ESKI, T2_YENI), (B1_ESKI, B1_YENI), (B2_ESKI, B2_YENI), (L_ESKI, L_YENI), (E_ESKI, E_YENI)):
        s = s.replace(a, b, 1)
    return s
