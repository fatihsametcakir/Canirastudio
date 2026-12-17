"""Özel ders paket listesi zaman çizelgesi (Fatih 17 Aralık 18:44, ekran görüntüsüyle: 'Burayı da timeline yap';
teknik adı: vertical timeline / activity feed; yalnızca görünüm, hesap/veri değişmez):
`ozelPaketleriAc` (Özel Dersler → öğrenci → paketler penceresi, `#m-odeme-detay`) paket kartları yerine Ödeme/Öğrenci/Sınıf Geçmişi ile AYNI `.zc` düzeninde:
dikey çizgi, renkli çerçeveli 🎓 noktası (aktif cyan, son 1 saat amber, tamamlandı gri), ay başlığı hapı (paketin tarihine göre), satırda paket adı + durum rozeti,
'N/M saat yapıldı' hapı, ödenen / toplam tutar + 'Kalan' ya da 'Ödendi', 'Ödemeler' düğmesi (aynı işlev), altta küçük gri tam tarih.
Sıra: paket tarihine göre yeni → eski (zaman çizelgesi gereği; eski sıra: başlamış → başlamamış → bitmiş). Yeni metin yok (mevcut `t()` anahtarları)."""
ESKI_BAS = "  el.innerHTML=liste.map(p=>{\n    const od=ozelPaketOdenen(p),ek=ozelPaketEksikTutar(p),tp=Number(p.tutar)||0;"
ESKI_SON = "  openModal('m-odeme-detay');\n}\nfunction toggleOzelOgAcik(id){"

YENI = r"""  let _zcAy='';
  const _sirali=[...liste].sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||'')||(b.olusturma||0)-(a.olusturma||0));
  el.innerHTML='<div class="zc odz">'+_sirali.map(p=>{
    const od=ozelPaketOdenen(p),ek=ozelPaketEksikTutar(p),tp=Number(p.tutar)||0;
    const kalan=Math.round(ozelPaketKalan(p)*10)/10,bitti=kalan<=0.0001;
    const renk=bitti?'var(--text2)':kalan<=1?'var(--amber)':'var(--cyan)';
    const dObj=p.tarih?new Date(p.tarih+'T00:00:00'):null;
    let _ayBas='';const _ayk=String(p.tarih||'').slice(0,7);
    if(dObj&&!isNaN(dObj)&&_ayk!==_zcAy){_zcAy=_ayk;_ayBas='<div class="zc-ay">'+dObj.toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}
    return _ayBas+'<div class="zc-olay">'
     +'<div style="width:26px;height:26px;border-radius:50%;background:'+renk+'22;color:'+renk+';display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">🎓</div>'
     +'<div class="gk-orta" style="flex:1;min-width:0;">'
     +'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;"><div class="gk-tutar tek-satir-sigdir" style="min-width:0;font-size:17px;">'+fmtSaat(Number(p.toplamSaat)||0)+' '+t('saatlik_paket')+'</div>'
     +'<span class="badge '+(bitti?'badge-gray':kalan<=1?'badge-amber':'badge-cyan')+'" style="flex-shrink:0;">'+(bitti?t('tamamlandi'):fmtSaat(kalan)+' '+t('saat_kaldi'))+'</span></div>'
     +'<div class="gk-meta"><span class="gk-donem">'+fmtSaat(Number(p.yapilanSaat)||0)+'/'+fmtSaat(Number(p.toplamSaat)||0)+' '+t('saat_yapildi')+'</span></div>'
     +'<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">'
     +'<div><span style="color:var(--green);font-size:14px;font-weight:600;white-space:nowrap;">'+od.toLocaleString(LC())+' / '+tp.toLocaleString(LC())+' ₺</span>'
     +(ek>0?'<div style="font-size:11px;color:var(--accent);font-weight:600;">'+t('kalan_tl').replace('{n}',ek.toLocaleString(LC()))+'</div>':'<div style="font-size:11px;color:var(--green);">'+t('odendi')+'</div>')+'</div>'
     +'<button class="btn btn-sm gk-ode" style="background:var(--greenbg);color:var(--green);border:1px solid #34d39950;flex-shrink:0;" onclick="closeModal(\'m-odeme-detay\');openOzelOdemeModal(\''+p.id+'\')">💰 Ödemeler</button></div>'
     +'<div style="font-size:11px;color:var(--text3);margin-top:4px;">'+formatDateTamYil(p.tarih)+'</div>'
     +'</div></div>';}).join('')+'</div>';
"""

CSS = """<style id="odz-paket-css">
#m-odeme-detay .odz .gk-ode{min-height:26px!important;line-height:1.2}
</style>
"""

def uygula(s):
    assert s.count(ESKI_BAS) == 1 and s.count(ESKI_SON) == 1
    a = s.index(ESKI_BAS)
    b = s.index(ESKI_SON)
    s = s[:a] + YENI + s[b:]
    assert s.count('<style id="odz-paket-css">') == 0
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
