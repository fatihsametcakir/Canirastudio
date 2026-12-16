"""Ödeme Geçmişi (öğrenci + sınıf) zaman çizelgesi (Fatih 16 Aralık 21:35: 'öğrenci geçmişi ve sınıf geçmişinde yaptığımız gibi timeline yapalım, aynı olsun';
teknik adı: vertical timeline / activity feed; yalnızca görünüm, hesap/veri değişmez):
`openOdemeDetay` (Öğrenci Detayı → sınıf → ödemeler, 'Toplam Ödenen' penceresi) ödeme kartları yerine Öğrenci/Sınıf Geçmişi ile AYNI `.zc` düzenini kullanır:
dikey çizgi, renkli çerçeveli nokta (ödeme 💳 yeşil, iadeli ödeme ↩ amber), ay başlığı hapı (ARALIK 2026), satırda tutar + hap hâlinde yöntem ve dönem,
iade satırı, not, 'Taşıma bilgisi', altta küçük gri tam tarih; sağda ✎ düzenle düğmesi (aynı). Üstteki 'Toplam Ödenen' özet kartı aynen kalır.
Sıra: ödeme tarihine göre yeni → eski (aynı günde girilme sırası). İade satırı ve 'Taşıma bilgisi' düğmesi (eskiden RU'da Türkçe kalıyordu) `L3`/`t('ders')` ile TR/EN/RU; düğme 40 → 26px. Başka yeni metin yok."""
ESKI_BAS = "  el.innerHTML=ozet+list.map(od=>{\n    const _sonrasiYok="
ESKI_SON = "  }).join('');\n  openModal('m-odeme-detay');\n}\n\n// ── ÖZEL DERSE ÖĞRENCİ EKLE"

YENI_GOVDE = r"""  let _zcAy='';
  const _sirali=[...list].sort((a,b)=>(b.tarih||'').localeCompare(a.tarih||'')||(b.olusturma||0)-(a.olusturma||0));
  el.innerHTML=ozet+'<div class="zc odz">'+_sirali.map(od=>{
    const _sonrasiYok=!list.some(x=>x.id!==od.id&&((x.olusturma||0)>(od.olusturma||0)||(x.tarih||'')>(od.tarih||'')));
    const tasima=_sonrasiYok&&(((od.not||'').indexOf('Sınıf değişikliği')>=0&&si&&(od.not||'').indexOf('→ '+si.ad)>=0)||(od.id===_ilkOdId&&ogTasinmisMi(ogId,siId)));
    const dn=(od.aylar&&od.aylar.length)?[...new Set(od.aylar.map(a=>ogDonemNoG(a,ogId,siId)))].map(x=>'<span class="gk-donem">'+x+'</span>').join(''):'';
    const dObj=od.tarih?new Date(od.tarih+'T00:00:00'):null;
    let _ayBas='';const _ayk=String(od.tarih||'').slice(0,7);
    if(dObj&&!isNaN(dObj)&&_ayk!==_zcAy){_zcAy=_ayk;_ayBas='<div class="zc-ay">'+dObj.toLocaleDateString(LC(),{month:'long',year:'numeric'})+'</div>';}
    const renk=od.iade?'var(--amber)':'var(--green)',ikon=od.iade?'↩':'💳';
    return _ayBas+'<div class="zc-olay">'
     +'<div style="width:26px;height:26px;border-radius:50%;background:'+renk+'22;color:'+renk+';display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;">'+ikon+'</div>'
     +'<div class="gk-orta" style="flex:1;min-width:0;"><div class="gk-tutar" style="color:'+renk+'">'+odTutarMetni(od)+'</div>'
     +'<div class="gk-meta"><span>'+(yontemAd[od.yontem]||od.yontem||'—')+'</span>'+dn+'</div>'
     +(od.iade?'<div class="gk-iade">↩ '+L3('İade','Refund','Возврат')+': −'+tl(od.iade.tutar)+' · '+od.iade.ders+' '+t('ders')+' · '+formatDate(od.iade.tarih)+'</div>':'')
     +(od.not?'<div class="gk-not">'+waHtmlEsc(od.not)+'</div>':'')
     +(tasima?'<button class="btn btn-sm btn-ghost gk-tas" onclick="tasimaBilgiAc(\''+od.id+'\')">ℹ '+L3('Taşıma bilgisi','Transfer info','Информация о переносе')+'</button>':'')
     +'<div style="font-size:11px;color:var(--text3);margin-top:3px;">'+formatDateTamYil(od.tarih)+'</div>'
     +'</div>'
     +'<button class="btn btn-ghost gk-duz" aria-label="Düzenle" title="Düzenle" onclick="closeModal(\'m-odeme-detay\');openOdemeModal(\''+ogId+'\',\''+siId+'\',\''+od.id+'\')">✎</button>'
     +'</div>';
  }).join('')+'</div>';
  openModal('m-odeme-detay');
}

// ── ÖZEL DERSE ÖĞRENCİ EKLE"""

CSS = """<style id="odz-css">
#m-odeme-detay .odz{margin-top:10px}
#m-odeme-detay .odz .zc-olay{align-items:flex-start}
#m-odeme-detay .odz .gk-tutar{font-size:19px}
#m-odeme-detay .odz .gk-duz{flex-shrink:0}
#m-odeme-detay .odz .gk-tas{min-height:26px!important;line-height:1.2}
</style>
"""

def uygula(s):
    a = s.index(ESKI_BAS)
    assert s.count(ESKI_BAS) == 1 and s.count(ESKI_SON) == 1
    b = s.index(ESKI_SON) + len(ESKI_SON)
    s = s[:a] + YENI_GOVDE + s[b:]
    assert s.count('<style id="odz-css">') == 0
    i = s.rindex('</body>')
    return s[:i] + CSS + s[i:]
