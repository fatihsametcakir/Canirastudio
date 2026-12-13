"""TEST: Çan (Bildirimler) ilk açılışı: (1) 'Tümü' sekmesi: yeni ödeme + yeni öğrenci + pasife/aktife alma + dondurma hareketleri TEK listede,
en yenisi üstte; çan açılınca yeni hareket varsa ilk bu sekme açılır (önceden yalnızca ilk bulunan tür, örn. sadece ödemeler görünüyordu).
Üstteki Ödemeler / Öğrenciler düğmeleri ayrı ayrı filtre olarak kalır. (2) 'Aktife alma' da bildirim olur (eksikti). (3) Sekme düğmeleri küçüldü.
Yalnızca bildirim gösterimi; hesap/veri değişmez."""
def _r(s, a, b):
    assert s.count(a) == 1, a[:60]
    return s.replace(a, b, 1)

def uygula(s):
    # aktife alma hareketi bildirime girer
    s = _r(s, "ogrenci:['ogrenci_eklendi','pasif','dondur']}", "ogrenci:['ogrenci_eklendi','pasif','aktif','dondur']}")
    # liste: 'tumu' = ödeme + öğrenci hareketleri birlikte, her olay kendi türünün 'görüldü' eşiğine göre yeni sayılır
    s = _r(s, "const g0=bildirimGoruldu(tab),liste=bildirimOlaylari(tab);",
           "const _tm=tab==='tumu',g0=_tm?0:bildirimGoruldu(tab),liste=_tm?bildirimOlaylari('odeme').concat(bildirimOlaylari('ogrenci')).sort((a,b)=>(b.olusturma||0)-(a.olusturma||0)).slice(0,60):bildirimOlaylari(tab);")
    s = _r(s, "dondur:['🥶',t('olay_dondur'),'var(--amber)']};\n  return liste.map(g=>{",
           "dondur:['🥶',t('olay_dondur'),'var(--amber)'],aktif:['✅',t('olay_genel_aktif'),'var(--green)']};\n  return liste.map(g=>{")
    s = _r(s, "yeni=(g.olusturma||0)>g0;",
           "yeni=(g.olusturma||0)>(_tm?bildirimGoruldu(g.olay.indexOf('odeme')>=0?'odeme':'ogrenci'):g0);")
    # öğrenci olayı ayrıntısı: aktife alındı
    s = _r(s, "dondur:['🥶','Kayıt donduruldu','var(--cyan)']}[g.olay]",
           "dondur:['🥶','Kayıt donduruldu','var(--cyan)'],aktif:['✅',t('olay_genel_aktif'),'var(--green)']}[g.olay]")
    # çan açılışı: yeni hareket varsa önce 'Tümü'
    s = _r(s, "  let tab='notlar';\n  if(_NOTIF_N+_NOTIF_B>0)tab='notlar';",
           "  let tab='notlar';\n  if(bildirimYeniSayi('odeme')+bildirimYeniSayi('ogrenci')>0)tab='tumu';\n  else if(_NOTIF_N+_NOTIF_B>0)tab='notlar';")
    # görüldü işareti: 'Tümü' ikisini de işaretler
    s = _r(s, "if(BILDIRIM_TAB==='odeme'||BILDIRIM_TAB==='ogrenci'){icerik=bildirimHareketHtml(BILDIRIM_TAB);}",
           "if(BILDIRIM_TAB==='odeme'||BILDIRIM_TAB==='ogrenci'||BILDIRIM_TAB==='tumu'){icerik=bildirimHareketHtml(BILDIRIM_TAB);}")
    s = _r(s, "if(BILDIRIM_TAB==='odeme'||BILDIRIM_TAB==='ogrenci'){bildirimGoruldu_isaretle(BILDIRIM_TAB);notifBadgeGuncelle();}",
           "if(BILDIRIM_TAB==='odeme'||BILDIRIM_TAB==='ogrenci'){bildirimGoruldu_isaretle(BILDIRIM_TAB);notifBadgeGuncelle();}\n  if(BILDIRIM_TAB==='tumu'){bildirimGoruldu_isaretle('odeme');bildirimGoruldu_isaretle('ogrenci');notifBadgeGuncelle();}")
    # sekme satırları: 1. satır Tümü | Ödemeler | Öğrenciler, 2. satır Notlar | Onay, 3. satır Bekleyenlerim | Geçmiş
    a = s.index("  const sekmeler=`<div style=\"display:flex;gap:4px;flex-wrap:wrap;margin-bottom:12px;\">")
    b = s.index("\n", a)
    yeni = ("  const sekmeler=`<div class=\"bld-sekmeler\" style=\"display:flex;gap:4px;flex-wrap:wrap;margin-bottom:12px;\">"
            "<div style=\"display:flex;gap:4px;flex:1 1 100%;\">${sekme('tumu',L3('Tümü','All','Все'),bildirimYeniSayi('odeme')+bildirimYeniSayi('ogrenci'))}${sekme('odeme',t('bld_odemeler'),bildirimYeniSayi('odeme'))}${sekme('ogrenci',t('bld_ogrenciler'),bildirimYeniSayi('ogrenci'))}</div>"
            "<div style=\"display:flex;gap:4px;flex:1 1 100%;\">${sekme('notlar',t('ogrenci_notlari'),_NOTIF_N+_NOTIF_B)}${sekme('onay',t('onay_bildirimleri'),_NOTIF_O)}</div>"
            "<div style=\"display:flex;gap:4px;flex:1 1 100%;\">${sekme('bekleyenlerim',t('onay_bekleyenler'),ONAY_LISTE.filter(x=>x.durum==='bekliyor'&&x.talepEden===onayKendiEposta()).length)}${sekme('onaygecmis',t('onay_gecmisi'),0)}</div></div>`;")
    s = s[:a] + yeni + s[b:]
    # küçük düğmeler
    css = """<style id="can-sekme-kucuk">
#bildirimler-sayfa-content .bld-sekmeler .btn{height:32px!important;min-height:32px!important;padding:0 8px!important;font-size:12px!important;gap:5px;line-height:1.1}
#bildirimler-sayfa-content .bld-sekmeler .bld-n{min-width:18px;height:18px;padding:0 5px;font-size:11px}
</style>
"""
    i = s.rfind('</body>')
    return s[:i] + css + s[i:]
