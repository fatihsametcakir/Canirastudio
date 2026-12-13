"""Ana Sayfa 'Aktif Sınıf' kartı (Fatih 13 Aralık): 'N kapalı' satırı kalktı; yerine hap içinde 'Bugün: N sınıf'
ve altında hap içinde 'Bugün: N özel ders' (takvimde bugüne planlı özel ders sayısı). Yalnızca gösterim."""
ESKI = """    if(sd)sd.innerHTML='<div><span style="opacity:.6;">○</span> '+sKapali+' '+t('kapali_kisa')+'</div>'
      +'<div>📅 '+t('bugun')+': <b style="color:var(--text2);font-weight:600;">'+bugunDers+' '+t('sinif_kucuk_ders')+'</b></div>';"""
YENI = """    const bugunOzel=(S.ozelSeanslar||[]).filter(x=>x.tarih===bugunTarih()&&x.saat!=null).length;
    const _bh=(cls,metin)=>'<div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><span class="bil-hap '+cls+'" style="white-space:nowrap;max-width:100%;">'+metin+'</span></div>';
    if(sd)sd.innerHTML='<div style="text-align:right;margin-bottom:4px;font-size:10.5px;font-weight:600;color:var(--text2);">📅 '+t('bugun')+'</div>'
      +_bh('bil-donem','<b style="font-weight:600;">'+bugunDers+' '+t('sinif_kucuk_ders')+'</b>')
      +_bh('bil-manuel','🎓 <b style="font-weight:600;">'+bugunOzel+' '+L3('özel ders','private','частных')+'</b>');"""
def uygula(s):
    assert s.count(ESKI)==1, s.count(ESKI)
    return s.replace(ESKI,YENI)
