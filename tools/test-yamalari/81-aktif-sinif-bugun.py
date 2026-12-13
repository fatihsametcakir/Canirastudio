"""Ana Sayfa 'Aktif Sınıf' kartı (Fatih 13 Aralık): 'N kapalı' satırı kalktı; yerine hap içinde 'Bugün: N sınıf'
ve altında hap içinde 'Bugün: N özel ders' (takvimde bugüne planlı özel ders sayısı). Yalnızca gösterim."""
ESKI = """    if(sd)sd.innerHTML='<div><span style="opacity:.6;">○</span> '+sKapali+' '+t('kapali_kisa')+'</div>'
      +'<div>📅 '+t('bugun')+': <b style="color:var(--text2);font-weight:600;">'+bugunDers+' '+t('sinif_kucuk_ders')+'</b></div>';"""
YENI = """    const bugunOzel=(S.ozelSeanslar||[]).filter(x=>x.tarih===bugunTarih()&&x.saat!=null).length;
    const _bh=(cls,metin)=>'<div style="display:flex;justify-content:flex-end;margin-bottom:4px;"><span class="bil-hap '+cls+'" style="white-space:nowrap;max-width:100%;">'+metin+'</span></div>';
    if(sd)sd.innerHTML='<div style="text-align:right;margin-bottom:4px;font-size:10.5px;font-weight:600;color:var(--text2);">📅 '+t('bugun')+'</div>'
      +_bh('bil-donem','<b style="font-weight:600;">'+bugunDers+' '+t('sinif_kucuk_ders')+'</b>')
      +_bh('bil-manuel','🎓 <b style="font-weight:600;">'+bugunOzel+' '+L3('özel ders','private','частных')+'</b>');"""
CSS = """<style id="aktif-sinif-kucuk">
:root:root:root:root #anasayfa-stats-row .stat-card.s2>#st-sinif-detay{grid-row:1/3;align-self:start;line-height:1.2!important}
:root:root:root:root #anasayfa-stats-row .stat-card.s2>.stat-label{grid-column:1;grid-row:1}
:root:root:root:root #anasayfa-stats-row .stat-card.s2>.stat-val{grid-row:2}
#st-sinif-detay .bil-hap{min-height:0!important;height:18px!important;padding:0 7px!important;font-size:10.5px!important;line-height:18px!important}
#st-sinif-detay>div{margin-bottom:3px!important}
#st-sinif-detay>div:first-child{margin-bottom:2px!important;font-size:10px!important}
</style>
"""
def uygula(s):
    assert s.count(ESKI)==1, s.count(ESKI)
    s=s.replace(ESKI,YENI)
    return s.replace('</head>', CSS + '</head>', 1)
